"""Isolated Atlas backup rehearsal. The production project and database are excluded."""

import argparse
import base64
import ipaddress
import json
import os
import re
import signal
import subprocess
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qsl, quote, urlsplit
from urllib.request import Request, urlopen

PROJECT = "6b343611a9cdf0896a708361"
DB = "suraksha_staging"
HOST = "suraksha-staging.ibcnodh.mongodb.net"
BASE = f"https://cloud.mongodb.com/api/atlas/v2/groups/{PROJECT}/accessList"
MEDIA = "application/vnd.atlas.2023-01-01+json"


def request(url, method="GET", headers=None, data=None):
    with urlopen(
        Request(url, data=data, headers=headers or {}, method=method), timeout=25
    ) as response:
        body = response.read()
        return json.loads(body) if body else None


def atlas_token(prefix="STAGING"):
    auth = base64.b64encode(
        f"{os.environ[f'{prefix}_ATLAS_CLIENT_ID']}:{os.environ[f'{prefix}_ATLAS_CLIENT_SECRET']}".encode()
    ).decode()
    return request(
        "https://cloud.mongodb.com/api/oauth/token",
        "POST",
        {
            "Authorization": f"Basic {auth}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        b"grant_type=client_credentials",
    )["access_token"]


class AtlasAccess:
    def __init__(self, token, project=PROJECT):
        self.base = (
            f"https://cloud.mongodb.com/api/atlas/v2/groups/{project}/accessList"
        )
        self.headers = {
            "Authorization": f"Bearer {token}",
            "Accept": MEDIA,
            "Content-Type": "application/json",
        }

    def call(self, suffix="", method="GET", body=None):
        return request(
            self.base + suffix,
            method,
            self.headers,
            json.dumps(body).encode() if body is not None else None,
        )

    def entry(self, suffix):
        try:
            return self.call(suffix)
        except HTTPError as err:
            if err.code == 404:
                return None
            raise

    def entries(self):
        page = 1
        while True:
            result = self.call(f"?itemsPerPage=100&pageNum={page}")
            yield from result["results"]
            if page * 100 >= result["totalCount"]:
                return
            page += 1


def validate_uri(uri, *, host=HOST, database=DB, username="staging-backup"):
    parsed = urlsplit(uri)
    if (
        parsed.scheme != "mongodb+srv"
        or parsed.hostname != host
        or parsed.path != f"/{database}"
        or parsed.username != username
        or not parsed.password
        or parsed.port is not None
        or parsed.fragment
    ):
        raise ValueError(
            "Backup URI must identify the scoped backup user, cluster and database"
        )
    options = dict(parse_qsl(parsed.query, strict_parsing=True))
    allowed = {"authSource", "retryWrites", "w", "appName", "tls"}
    if set(options) - allowed or options.get("tls", "true").lower() != "true":
        raise ValueError("Unexpected MongoDB connection option")
    if options.get("authSource", "admin") != "admin":
        raise ValueError("Unexpected MongoDB authentication database")


def public_ipv4(value):
    ip = ipaddress.IPv4Address(value.strip())
    if not ip.is_global:
        raise ValueError("Expected a globally routable IPv4 address")
    return ip


def covered(address, entries):
    for entry in entries:
        network = entry.get("cidrBlock") or entry.get("ipAddress")
        if network and address in ipaddress.ip_network(network, strict=False):
            return True
    return False


def dump_encrypted(uri, passphrase, target):
    # The unencrypted logical archive travels only through a pipe.
    read_fd, write_fd = os.pipe()
    try:
        os.write(write_fd, (passphrase + "\n").encode())
    finally:
        os.close(write_fd)
    env = dict(os.environ, URI=uri)
    # Only the URI is passed into the database container.
    dump = subprocess.Popen(
        [
            "docker",
            "run",
            "--rm",
            "-e",
            "URI",
            "mongo:8",
            "sh",
            "-c",
            'mongodump --uri="$URI" --archive --gzip',
        ],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )
    try:
        encrypt = subprocess.run(
            [
                "gpg",
                "--batch",
                "--yes",
                "--pinentry-mode",
                "loopback",
                "--passphrase-fd",
                str(read_fd),
                "--symmetric",
                "--cipher-algo",
                "AES256",
                "--output",
                str(target),
            ],
            check=False,
            stdin=dump.stdout,
            pass_fds=(read_fd,),
            stderr=subprocess.DEVNULL,
        )
    finally:
        os.close(read_fd)
        dump.stdout.close()
        if dump.poll() is None:
            # Waiting is bounded by the workflow timeout; cancellation closes the pipe.
            dump.wait()
    if (
        dump.returncode
        or encrypt.returncode
        or not target.is_file()
        or target.stat().st_size == 0
    ):
        target.unlink(missing_ok=True)
        raise RuntimeError("Encrypted database dump failed")
    target.chmod(0o600)


def lease_and_backup(atlas, address, run_id, backup, *, prefix="staging-backup-"):
    if not re.fullmatch(r"[A-Za-z0-9-]{1,60}", run_id):
        raise ValueError("Invalid run identifier")
    comment = prefix + run_id
    suffix = "/" + quote(f"{address}/32", safe="")
    if covered(address, atlas.entries()):
        raise RuntimeError(
            "Runner IP already covered by an existing entry; no changes made"
        )
    expires = (
        (datetime.now(UTC) + timedelta(minutes=45))
        .isoformat(timespec="seconds")
        .replace("+00:00", "Z")
    )
    # A failed or interrupted POST can still have succeeded server-side. Cleanup
    # checks ownership even when the POST response was lost.
    try:
        atlas.call(
            method="POST",
            body=[
                {
                    "cidrBlock": f"{address}/32",
                    "comment": comment,
                    "deleteAfterDate": expires,
                }
            ],
        )
        for _ in range(60):
            entry = atlas.entry(suffix)
            if entry and (
                entry.get("comment") != comment
                or entry.get("cidrBlock") != f"{address}/32"
            ):
                raise RuntimeError("IP entry ownership changed")
            if entry and entry.get("deleteAfterDate"):
                actual_expiry = datetime.fromisoformat(
                    entry["deleteAfterDate"].replace("Z", "+00:00")
                )
                if (
                    not datetime.now(UTC)
                    < actual_expiry
                    <= datetime.now(UTC) + timedelta(minutes=45)
                ):
                    raise RuntimeError("Received an unexpected lease expiration")
                status = atlas.call(suffix + "/status")
                state = status.get("STATUS")
                if state == "FAILED":
                    raise RuntimeError("Atlas rejected the temporary IP entry")
                if state == "ACTIVE":
                    print("Temporary /32 is ACTIVE with bounded expiry", flush=True)
                    backup()
                    return
            time.sleep(5)
        raise RuntimeError("Temporary backup IP was not confirmed ACTIVE")
    finally:
        entry = atlas.entry(suffix)
        if (
            entry
            and entry.get("comment") == comment
            and entry.get("cidrBlock") == f"{address}/32"
        ):
            atlas.call(suffix, "DELETE")
            for _ in range(12):
                if atlas.entry(suffix) is None:
                    print("Owned temporary /32 removed", flush=True)
                    break
                time.sleep(5)
            else:
                raise RuntimeError(
                    "Temporary entry deletion not confirmed; expiry remains configured"
                )
        elif entry is not None:
            raise RuntimeError(
                "Unrelated entry preserved; lease ownership could not be verified"
            )


class DeliberateStagingFailure(RuntimeError):
    """Exercise cleanup after a confirmed ACTIVE lease."""


def fail_after_lease():
    raise DeliberateStagingFailure("Intentional isolated staging drill")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--failure-drill", action="store_true")
    args = parser.parse_args()
    uri = os.environ["STAGING_MONGODB_URI_BACKUP"]
    validate_uri(uri)
    secret = os.environ["STAGING_BACKUP_PASSPHRASE"]
    if not secret or "\n" in secret or len(secret.encode()) > 1024:
        raise ValueError("Invalid backup passphrase")
    # HTTPS, IPv4-specific endpoint. The actual database connection proves egress.
    with urlopen("https://api.ipify.org", timeout=15) as response:
        address = public_ipv4(response.read(64).decode())
    run_id = f"{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"
    if args.failure_drill:
        try:
            lease_and_backup(
                AtlasAccess(atlas_token()), address, run_id + "-drill", fail_after_lease
            )
        except DeliberateStagingFailure:
            print(
                "Intentional post-ACTIVE failure and owned-entry cleanup verified",
                flush=True,
            )
            return
        raise RuntimeError("Failure drill did not reach the intended state")
    target = Path("backup/staging.archive.gz.gpg")
    target.parent.mkdir(mode=0o700, exist_ok=True)
    target.unlink(missing_ok=True)
    lease_and_backup(
        AtlasAccess(atlas_token()),
        address,
        run_id,
        lambda: dump_encrypted(uri, secret, target),
    )
    print("Encrypted staging archive created", flush=True)


if __name__ == "__main__":

    def interrupted(_sig, _frame):
        raise KeyboardInterrupt("Canceled; attempting lease cleanup")

    signal.signal(signal.SIGTERM, interrupted)
    try:
        main()
    except HTTPError as err:
        raise SystemExit(f"Atlas or egress HTTP request failed ({err.code})") from None
    except (ValueError, RuntimeError, OSError, KeyError, KeyboardInterrupt):
        # Avoid logging URLs, credentials, response bodies or exception locals.
        raise SystemExit(
            "Staging backup failed; verify configuration and temporary entry expiry"
        ) from None
