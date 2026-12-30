"""Release dataset validation shared by training, evaluation and export."""

import hashlib
import json
from pathlib import Path

from PIL import Image

from common import CLASSES

MIN_PER_CLASS = 300
SPLITS = ("train", "val", "test")


def validate_release_dataset(data: Path) -> dict:
    manifest = json.loads((data / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("classes") != CLASSES or manifest.get("grouped") is not True:
        raise ValueError("Release dataset requires reviewed capture groups and the seven classes")
    tracked = {}
    group_splits = {}
    seen_hashes = set()
    perceptual_splits = {}
    counts = {cls: dict.fromkeys(SPLITS, 0) for cls in CLASSES}
    for item in manifest["files"]:
        path = Path(item["file"])
        parts = path.parts
        if len(parts) != 3 or parts[0] not in SPLITS or parts[1] not in CLASSES:
            raise ValueError("Invalid release image path")
        split, cls, _ = parts
        group = item["group"]
        if not isinstance(group, str) or not group.strip():
            raise ValueError("Missing capture group")
        if group_splits.setdefault(group, split) != split:
            raise ValueError("A capture group crosses dataset partitions")
        image = data / path
        digest = hashlib.sha256(image.read_bytes()).hexdigest()
        if digest != item["sha256"] or digest in seen_hashes or path in tracked:
            raise ValueError("Image digest mismatch or duplicate image")
        # A repeated perceptual hash crossing partitions is also leakage.
        with Image.open(image) as photo:
            pixels = list(photo.convert("L").resize((8, 8), Image.Resampling.BILINEAR).getdata())
        mean = sum(pixels) / len(pixels)
        perceptual = tuple(pixel > mean for pixel in pixels)
        if perceptual_splits.setdefault(perceptual, split) != split:
            raise ValueError("Perceptual duplicate crosses dataset partitions")
        tracked[path] = digest
        seen_hashes.add(digest)
        counts[cls][split] += 1
    actual = {
        path.relative_to(data)
        for split in SPLITS
        for path in (data / split).rglob("*")
        if path.is_file()
    }
    if actual != set(tracked) or counts != manifest["counts"]:
        raise ValueError("Dataset files and manifest counts differ")
    for cls, splits in counts.items():
        total = sum(splits.values())
        if total < MIN_PER_CLASS or min(splits.values()) < max(1, round(total * 0.10)):
            raise ValueError(f"{cls} has insufficient qualified images or split coverage: {splits}")
    return manifest


def validate_smoke_dataset(data: Path) -> None:
    manifest = json.loads((data / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("datasetVersion") != "smoke":
        raise ValueError("Smoke-test mode requires the explicitly marked test-only dataset")
