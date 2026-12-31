"""Production-only encrypted database backup; the temporary lease is opt-in at cutover."""

import importlib.util
import os
import signal
from datetime import UTC, datetime
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen

spec = importlib.util.spec_from_file_location(
    "backup_lease", Path(__file__).with_name("staging-backup.py")
)
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)
PROJECT = "6ab8b12daeb8f6a94bd35853"
HOST = "cluster0.yqe1bhg.mongodb.net"
DATABASE = "suraksha_setu"
USERNAME = "backup-ro"


def main():
    # No production data path on feature or verification branches.
    if os.environ.get("GITHUB_REF") != "refs/heads/main":
        raise ValueError("Production backup must run on main")
    uri = os.environ["MONGODB_URI_BACKUP"]
    backup.validate_uri(uri, host=HOST, database=DATABASE, username=USERNAME)
    secret = os.environ["BACKUP_PASSPHRASE"]
    if not secret or "\n" in secret or len(secret.encode()) > 1024:
        raise ValueError("Invalid backup passphrase")
    mode = os.environ.get("PRODUCTION_BACKUP_LEASE_ENABLED", "0")
    if mode not in ("0", "1"):
        raise ValueError("Unexpected production backup mode")
    name = f"suraksha-setu-{datetime.now(UTC):%Y-%m-%dT%H%MZ}.archive.gz.gpg"
    target = Path("backup") / name
    target.parent.mkdir(mode=0o700, exist_ok=True)

    def encrypted_dump():
        backup.dump_encrypted(uri, secret, target)

    if mode == "1":
        with urlopen("https://api.ipify.org", timeout=15) as response:
            address = backup.public_ipv4(response.read(64).decode())
        run_id = f"{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"
        atlas = backup.AtlasAccess(backup.atlas_token("PRODUCTION"), project=PROJECT)
        backup.lease_and_backup(
            atlas, address, run_id, encrypted_dump, prefix="production-backup-"
        )
    else:
        # Preserve existing backup connectivity before the separately approved network cutover.
        encrypted_dump()
    with open(os.environ["GITHUB_ENV"], "a", encoding="utf-8") as env_file:
        env_file.write(f"NAME={name}\n")
    print("Verified encrypted production archive created")


if __name__ == "__main__":

    def interrupted(_sig, _frame):
        raise KeyboardInterrupt("Canceled; attempting lease cleanup")

    signal.signal(signal.SIGTERM, interrupted)
    try:
        main()
    except HTTPError as err:
        raise SystemExit(f"Atlas or egress HTTP request failed ({err.code})") from None
    except (ValueError, RuntimeError, OSError, KeyError, KeyboardInterrupt):
        raise SystemExit(
            "Production backup failed; check configured credentials and lease expiry"
        ) from None
