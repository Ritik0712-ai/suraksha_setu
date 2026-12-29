"""Fetches a complaint photo by URL for classification (docs/02 §7.3).

Only hosts on AI_ALLOWED_IMAGE_HOSTS may be fetched (Cloudinary in production), so the service
can't be used to reach other machines (SSRF). Size and pixel count are capped, and only JPEG, PNG
and WebP are decoded.
"""

import io
import ipaddress
import urllib.request
from urllib.parse import urlparse

from django.conf import settings
from PIL import Image, UnidentifiedImageError

MAX_BYTES = 5 * 1024 * 1024  # docs/02 §7.3
MAX_PIXELS = 40_000_000  # decompression-bomb guard
ALLOWED_FORMATS = ("JPEG", "PNG", "WEBP")
TIMEOUT_S = 5


class ImageRejected(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


def _check_url(url: str) -> None:
    try:
        parsed = urlparse(url)
        host = (parsed.hostname or "").lower()
        port = parsed.port
    except ValueError as err:
        raise ImageRejected("INSECURE_URL", "invalid image URL") from err
    allowed = settings.AI_ALLOWED_IMAGE_HOSTS
    if host not in allowed:
        raise ImageRejected("HOST_NOT_ALLOWED", f"host {host!r} is not an allowed image host")
    # https everywhere except plain-http local development hosts.
    is_local = host == "localhost" or _is_loopback(host)
    if parsed.username or parsed.password or (not is_local and port not in (None, 443)):
        raise ImageRejected("INSECURE_URL", "image URL credentials or port are not allowed")
    if parsed.scheme != "https" and not (parsed.scheme == "http" and is_local):
        raise ImageRejected("INSECURE_URL", "image URL must use https")


def _is_loopback(host: str) -> bool:
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


class _AllowedRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _check_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _open_image(request, timeout):
    return urllib.request.build_opener(_AllowedRedirectHandler()).open(request, timeout=timeout)


def fetch_image(url: str) -> Image.Image:
    _check_url(url)
    req = urllib.request.Request(url, headers={"User-Agent": "suraksha-setu-ai/1"})
    try:
        with _open_image(req, timeout=TIMEOUT_S) as resp:
            data = resp.read(MAX_BYTES + 1)
    except OSError as err:
        raise ImageRejected("FETCH_FAILED", "could not download image") from err
    if len(data) > MAX_BYTES:
        raise ImageRejected("TOO_LARGE", "image is larger than 5 MB")
    return decode_image(data)


def decode_image(data: bytes) -> Image.Image:
    Image.MAX_IMAGE_PIXELS = MAX_PIXELS
    try:
        # Restrict Pillow's plugin dispatch before any untrusted image header is parsed.
        # In particular, TIFF and ImageMath are outside the classifier's input contract.
        if len(data) > MAX_BYTES:
            raise ImageRejected("TOO_LARGE", "image is larger than 5 MB")
        if data.startswith(
            (b"GIF87a", b"GIF89a", b"II\x2a\x00", b"MM\x00\x2a", b"II\x2b\x00", b"MM\x00\x2b")
        ):
            raise ImageRejected("BAD_FORMAT", "unsupported image format")
        img = Image.open(io.BytesIO(data), formats=ALLOWED_FORMATS)
        if img.width * img.height > MAX_PIXELS:
            raise ImageRejected("TOO_LARGE", "image dimensions exceed the pixel limit")
        img.load()
        return img
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as err:
        raise ImageRejected("BAD_IMAGE", "not a readable image") from err
