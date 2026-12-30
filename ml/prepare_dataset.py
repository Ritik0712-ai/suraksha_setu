"""Builds the train/val/test folders for the complaint CNN (doc 06 task 4B.1).

Input: one or more source folders laid out as <source>/<class>/<images>, e.g.
    raw/rdd2022_india/road_damage/*.jpg
    raw/open_images/garbage/*.jpg
    raw/field_visit_1/water_supply/*.jpg        (handpumps, taken with consent)
Class folder names must be one of shared/constants.json complaintCategories.

Output: <out>/{train,val,test}/<class>/*.jpg (70/15/15, stratified, seeded) plus
<out>/manifest.json with counts per class and split, sources and a dataset version.

Cleaning: unreadable files, images smaller than 128 px and near-duplicates (average hash) are
dropped, and every image is re-encoded as RGB JPEG with metadata removed (no GPS in the data).

    python ml/prepare_dataset.py --sources raw/rdd2022_india raw/field_visit_1 --out data/v1
"""

import argparse
import hashlib
import json
import random
import shutil
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

from common import CLASSES, SEED

EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MIN_SIDE = 128
SPLITS = (("train", 0.70), ("val", 0.15), ("test", 0.15))


def average_hash(img: Image.Image, size: int = 8) -> str:
    """64-bit perceptual hash: catches the same photo saved twice at different sizes."""
    small = img.convert("L").resize((size, size), Image.Resampling.BILINEAR)
    pixels = list(small.getdata())
    mean = sum(pixels) / len(pixels)
    bits = "".join("1" if p > mean else "0" for p in pixels)
    return f"{int(bits, 2):016x}"


def load_clean(path: Path) -> Image.Image | None:
    try:
        with Image.open(path) as im:
            im = ImageOps.exif_transpose(im)  # respect phone orientation, then drop EXIF
            im = im.convert("RGB")
            if min(im.size) < MIN_SIDE:
                return None
            return im.copy()
    except (UnidentifiedImageError, OSError):
        return None


def collect(
    sources: list[Path],
) -> tuple[dict[str, list[tuple[Path, Image.Image]]], dict]:
    by_class: dict[str, list] = defaultdict(list)
    seen: set[str] = set()
    stats = {"unreadable_or_small": 0, "duplicates": 0, "unknown_class_dirs": []}
    for source in sources:
        for class_dir in sorted(p for p in source.iterdir() if p.is_dir()):
            if class_dir.name not in CLASSES:
                stats["unknown_class_dirs"].append(str(class_dir))
                continue
            for f in sorted(class_dir.rglob("*")):
                if f.suffix.lower() not in EXTENSIONS:
                    continue
                img = load_clean(f)
                if img is None:
                    stats["unreadable_or_small"] += 1
                    continue
                h = average_hash(img)
                if h in seen:
                    stats["duplicates"] += 1
                    continue
                seen.add(h)
                by_class[class_dir.name].append((f, img))
    return by_class, stats


def split(items: list, rng: random.Random) -> dict[str, list]:
    items = items[:]
    rng.shuffle(items)
    n = len(items)
    n_train = round(n * SPLITS[0][1])
    n_val = round(n * SPLITS[1][1])
    return {
        "train": items[:n_train],
        "val": items[n_train : n_train + n_val],
        "test": items[n_train + n_val :],
    }


def grouped_split(by_class, groups: dict[str, str], rng: random.Random) -> dict:
    """Keep each reviewed capture/site/route group in one split, across all classes."""
    by_group = defaultdict(list)
    for cls, items in by_class.items():
        for src, img in items:
            group = groups.get(str(src.resolve()))
            if not isinstance(group, str) or not group.strip():
                raise ValueError(f"Missing reviewed group for {src}")
            by_group[group].append((cls, src, img))
    group_ids = sorted(by_group)
    rng.shuffle(group_ids)
    output = {cls: {name: [] for name, _ in SPLITS} for cls in CLASSES}
    for group in group_ids:
        members = by_group[group]
        split_name, _ = max(
            SPLITS,
            key=lambda part: sum(
                part[1] - len(output[cls][part[0]]) / len(by_class[cls]) for cls, _, _ in members
            ),
        )
        for cls, src, img in members:
            output[cls][split_name].append((src, img))
    return output


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("--sources", nargs="+", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--version", default=None, help="dataset version label (default: date)")
    ap.add_argument(
        "--reviewed-groups",
        type=Path,
        help="JSON mapping absolute input paths to manually reviewed capture/site/route group IDs",
    )
    args = ap.parse_args()

    groups = (
        json.loads(args.reviewed_groups.read_text(encoding="utf-8"))
        if args.reviewed_groups
        else None
    )
    rng = random.Random(SEED)
    by_class, stats = collect(args.sources)
    if groups is not None:
        grouped = grouped_split(by_class, groups, rng)
    else:
        grouped = {cls: split(by_class.get(cls, []), rng) for cls in CLASSES}

    if args.out.exists():
        shutil.rmtree(args.out)
    counts: dict[str, dict[str, int]] = {}
    files = []
    for cls in CLASSES:
        parts = grouped[cls]
        counts[cls] = {}
        for split_name, items in parts.items():
            target = args.out / split_name / cls
            target.mkdir(parents=True, exist_ok=True)
            for src, img in items:
                name = hashlib.sha1(str(src).encode()).hexdigest()[:16] + ".jpg"
                saved = target / name
                img.save(saved, "JPEG", quality=90)  # no EXIF written
                if groups is not None:
                    files.append(
                        {
                            "file": str(saved.relative_to(args.out)),
                            "group": groups[str(src.resolve())],
                            "source": str(src.resolve()),
                            "sha256": hashlib.sha256(saved.read_bytes()).hexdigest(),
                        }
                    )
            counts[cls][split_name] = len(items)

    manifest = {
        "datasetVersion": args.version or datetime.now(UTC).strftime("%Y-%m-%d"),
        "classes": CLASSES,
        "sources": [str(s) for s in args.sources],
        "counts": counts,
        "grouped": groups is not None,
        "files": files,
        "dropped": stats,
        "createdAt": datetime.now(UTC).isoformat(),
    }
    (args.out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(counts, indent=2))
    low = [c for c, v in counts.items() if sum(v.values()) < 300]
    if low:
        print(f"WARNING: fewer than 300 images (doc 06 target) for: {', '.join(low)}")


if __name__ == "__main__":
    main()
