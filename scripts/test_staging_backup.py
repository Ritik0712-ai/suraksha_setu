"""Focused safety tests for the staging backup lease, with no real Atlas access."""

import importlib.util
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "backup", Path(__file__).with_name("staging-backup.py")
)
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)


class FakeAtlas:
    def __init__(self, mode="success", initial=None):
        self.mode = mode
        self.initial = initial or []
        self.lease = None
        self.deleted = False

    def entries(self):
        return self.initial

    def entry(self, _suffix):
        return self.lease

    def call(self, suffix="", method="GET", body=None):
        if method == "POST":
            self.lease = body[0]
            if self.mode == "lost-response":
                raise OSError("lost response")
            if self.mode == "foreign":
                self.lease = dict(self.lease, comment="unrelated-entry")
            return {}
        if method == "DELETE":
            self.lease = None
            self.deleted = True
            return {}
        if suffix.endswith("/status"):
            return {"STATUS": "FAILED" if self.mode == "failed-status" else "ACTIVE"}
        raise AssertionError("Unexpected request")


class StagingLeaseTests(unittest.TestCase):
    def run_lease(self, atlas, callback=lambda: None):
        with patch.object(backup.time, "sleep"):
            backup.lease_and_backup(
                atlas, backup.public_ipv4("8.8.8.8"), "123-1", callback
            )

    def test_success_and_failure_cleanup(self):
        atlas = FakeAtlas()
        self.run_lease(atlas)
        self.assertTrue(atlas.deleted)
        atlas = FakeAtlas()

        def fail():
            raise RuntimeError("dump failed")

        with self.assertRaises(RuntimeError):
            self.run_lease(atlas, fail)
        self.assertTrue(atlas.deleted)

    def test_lost_create_response_cleanup(self):
        atlas = FakeAtlas(mode="lost-response")
        with self.assertRaises(OSError):
            self.run_lease(atlas)
        self.assertTrue(atlas.deleted)

    def test_rejected_lease_cleanup(self):
        atlas = FakeAtlas(mode="failed-status")
        with self.assertRaises(RuntimeError):
            self.run_lease(atlas)
        self.assertTrue(atlas.deleted)

    def test_foreign_entry_preserved(self):
        atlas = FakeAtlas(mode="foreign")
        with self.assertRaises(RuntimeError):
            self.run_lease(atlas)
        self.assertFalse(atlas.deleted)
        self.assertEqual(atlas.lease["comment"], "unrelated-entry")

    def test_existing_cidr_preserved(self):
        atlas = FakeAtlas(initial=[{"cidrBlock": "8.8.8.0/24"}])
        with self.assertRaises(RuntimeError):
            self.run_lease(atlas)
        self.assertIsNone(atlas.lease)
        self.assertFalse(atlas.deleted)

    def test_staging_uri_guard(self):
        uri = "mongodb+srv://staging-backup:p@suraksha-staging.ibcnodh.mongodb.net/suraksha_staging"
        backup.validate_uri(uri + "?authSource=admin")
        for invalid in (
            uri.replace("suraksha_staging", "suraksha_setu"),
            uri.replace("suraksha-staging.ibcnodh.mongodb.net", "wrong.example"),
            uri + "?tls=false",
            uri + "?srvServiceName=unexpected",
        ):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                backup.validate_uri(invalid)

    def test_private_addresses_rejected(self):
        for addr in ("127.0.0.1", "192.168.1.1", "::1"):
            with self.subTest(addr=addr), self.assertRaises(ValueError):
                backup.public_ipv4(addr)


production_spec = importlib.util.spec_from_file_location(
    "production_backup", Path(__file__).with_name("production-backup.py")
)
production = importlib.util.module_from_spec(production_spec)
production_spec.loader.exec_module(production)


class ProductionBackupTests(unittest.TestCase):
    def test_wrong_branch_and_database_fail_before_dump(self):
        with patch.dict(os.environ, {"GITHUB_REF": "refs/heads/integration/coordinated-release"}, clear=True):
            with self.assertRaises(ValueError):
                production.main()
        with patch.dict(os.environ, {"GITHUB_REF": "refs/heads/main", "MONGODB_URI_BACKUP": "mongodb+srv://backup-ro:p@suraksha-staging.ibcnodh.mongodb.net/suraksha_staging"}, clear=True):
            with self.assertRaises(ValueError):
                production.main()

    def test_default_preserves_direct_backup_and_no_atlas_token(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict(os.environ, {"GITHUB_REF": "refs/heads/main", "MONGODB_URI_BACKUP": "mongodb+srv://backup-ro:p@cluster0.yqe1bhg.mongodb.net/suraksha_setu", "BACKUP_PASSPHRASE": "synthetic", "GITHUB_ENV": str(Path(directory) / "env")}, clear=True), patch.object(production.backup, "dump_encrypted") as dump, patch.object(production.backup, "atlas_token") as token, patch.object(production.Path, "mkdir"):
                production.main()
                dump.assert_called_once()
                token.assert_not_called()
                self.assertIn("NAME=suraksha-setu-", (Path(directory) / "env").read_text())


if __name__ == "__main__":
    unittest.main()
