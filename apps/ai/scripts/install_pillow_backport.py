"""Build the exact Pillow 13.0.0 maintainer security backport and verify codecs.

CVE-2026-137940, upstream f1d7ae17507a9131ee5f7599dd045a6ef4d40e08.
Package metadata remains 13.0.0; the unmodified advisory audit remains visible.
"""

import argparse
import hashlib
import io
import json
import subprocess
import sys
import tarfile
import tempfile
import venv
from pathlib import Path
from urllib.request import urlopen

VERSION = "13.0.0"
SDIST_SHA = "cdcd1ba258178f7356d74170c9a81ba4eab6a5d55748bc402a5a2a6fe6be3510"
PATCH_SHA = "2e588440fe12636b5d6b1f4d9cf8e5755c2a0bd3835d132b798f51b5b09282f1"
PATCH = Path(__file__).with_name("pillow-13.0.0-cve-2026-137940.patch")
BUILD_TOOLS = ["setuptools==84.2.1", "pybind11==3.1.0", "wheel==0.48.0", "packaging==26.4"]


def require_hash(data: bytes, expected: str) -> None:
    if hashlib.sha256(data).hexdigest() != expected:
        raise RuntimeError("Backport input SHA-256 mismatch")


def verify_installation() -> None:
    from PIL import Image, ImageMath, ImageOps, __version__

    if __version__ != VERSION:
        raise RuntimeError("Unexpected Pillow release")
    image = Image.new("I", (1, 1), -2147483648)
    minus = Image.new("I", (1, 1), -1)
    if (
        ImageMath.lambda_eval(lambda x: x["a"] / x["b"], a=image, b=minus).getpixel((0, 0))
        != -2147483648
    ):
        raise RuntimeError("Integer division fix verification failed")
    if ImageMath.lambda_eval(lambda x: x["a"] % x["b"], a=image, b=minus).getpixel((0, 0)) != 0:
        raise RuntimeError("Integer modulo fix verification failed")
    for fmt in ("JPEG", "PNG", "WEBP"):
        sample = io.BytesIO()
        Image.new("RGB", (128, 160), "green").save(sample, fmt)
        with Image.open(io.BytesIO(sample.getvalue()), formats=("JPEG", "PNG", "WEBP")) as decoded:
            decoded.load()
            if ImageOps.exif_transpose(decoded).convert("RGB").resize((224, 224)).size != (
                224,
                224,
            ):
                raise RuntimeError(f"Codec verification failed: {fmt}")
    print("Verified maintainer overflow fix and JPEG/PNG/WebP codecs", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    if args.verify_only:
        verify_installation()
        return
    require_hash(PATCH.read_bytes(), PATCH_SHA)
    with tempfile.TemporaryDirectory(prefix="suraksha-pillow-backport-") as directory:
        root = Path(directory)
        with urlopen(f"https://pypi.org/pypi/Pillow/{VERSION}/json", timeout=30) as response:
            metadata = json.load(response)
        release = next(f for f in metadata["urls"] if f["packagetype"] == "sdist")
        with urlopen(release["url"], timeout=120) as response:
            data = response.read(50_000_000)
        require_hash(data, SDIST_SHA)
        archive = root / "pillow.tar.gz"
        archive.write_bytes(data)
        with tarfile.open(archive) as source_archive:
            source_archive.extractall(root, filter="data")
        source = root / f"pillow-{VERSION}"
        subprocess.run(["git", "apply", str(PATCH)], cwd=source, check=True)
        # Temporary build tooling is pinned and never added to the application runtime.
        venv.EnvBuilder(with_pip=True).create(root / "build-env")
        builder = root / "build-env" / "bin" / "python"
        subprocess.run([str(builder), "-m", "pip", "install", *BUILD_TOOLS], check=True)
        subprocess.run(
            [
                str(builder),
                "-m",
                "pip",
                "wheel",
                "--no-deps",
                "--no-build-isolation",
                "--wheel-dir",
                str(root),
                str(source),
            ],
            check=True,
        )
        wheel = next(root.glob("pillow-13.0.0-*.whl"))
        print(
            f"Patched wheel SHA-256: {hashlib.sha256(wheel.read_bytes()).hexdigest()}", flush=True
        )
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "--force-reinstall", "--no-deps", str(wheel)],
            check=True,
        )
    subprocess.run([sys.executable, __file__, "--verify-only"], check=True)


if __name__ == "__main__":
    main()
