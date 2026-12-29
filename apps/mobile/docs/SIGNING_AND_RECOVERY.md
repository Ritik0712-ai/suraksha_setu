# Release Signing Key Backup & Recovery Guide

This document describes how Suraksha Setu Android release APKs are signed, verified, backed up, and recovered **without exposing private keys, paths, or passwords**.

> **Security Rule**: Never commit `.jks`, `.keystore`, `.p12`, `gradle.properties`, or signing passwords to Git, GitHub Releases, chat logs, CI artifacts, or shared drives without strong client-side encryption.

## 1. Signing Configuration Architecture

- Android release builds (`assembleRelease`) are configured via the `withReleaseSigning` Expo config plugin in `apps/mobile/app.config.ts`.
- Credentials are read strictly at build time from **user-local** Gradle properties or environment variables:
  - `SURAKSHA_UPLOAD_STORE_FILE`
  - `SURAKSHA_UPLOAD_STORE_PASSWORD`
  - `SURAKSHA_UPLOAD_KEY_ALIAS`
  - `SURAKSHA_UPLOAD_KEY_PASSWORD`
- **Fail-closed safeguard**: If any variable is missing during a release task, Gradle throws a `GradleException` and refuses to fall back to `debug.keystore`.
- Official signing certificate fingerprint (public, safe to share for verification):
  - **SHA-256**: `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`
  - **SHA-1**: `aa467f6810e4a1650da4355bb5dc0d64c1ef9f64`
  - **Algorithm**: RSA 2048-bit, PKCS12 keystore, APK Signature Scheme v2

## 2. Recommended 3-2-1 Encrypted Backup Procedure

Because Suraksha Setu distributes directly via **GitHub Releases** (no Google Play App Signing escrow), **losing the release keystore breaks in-place upgrades** for existing users.

1. **Primary Copy**: Kept in a restricted user-owned local directory (`chmod 600` on the keystore and local `gradle.properties`), outside all Git repositories.
2. **Offline Secondary Copy**: Store an encrypted copy of the `.jks` file inside a password-protected archive (e.g., AES-256 encrypted disk image or `gpg -c --cipher-algo AES256`) on an offline USB drive kept in a physically secure location.
3. **Separate Credential Storage**: Save the keystore password, key password, and key alias inside a **password manager vault** (separate from the USB drive holding the `.jks` file).
4. **Checksum Manifest**: Record the SHA-256 hash of the `.jks` file itself inside the password manager so you can verify backup integrity after a restore.

## 3. Verifying a Backup or Built APK

Verify an APK matches the official public certificate fingerprint before uploading to GitHub Releases:

```bash
apksigner verify --verbose --print-certs suraksha-setu-v<VERSION>-android-signed.apk
shasum -a 256 -c suraksha-setu-v<VERSION>-android-signed.apk.sha256
```

Confirm the printed **Signer #1 certificate SHA-256 digest** equals:
`f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`

Test a backup keystore copy periodically (read-only) without overwriting the live key:

```bash
keytool -list -v -keystore <restored-copy.jks> -alias <key-alias>
```

## 4. Recovery & Key Rotation Procedures

### Case A — Keystore Lost (Unrecoverable)
- Existing devices **cannot** perform an in-place `install -r` upgrade signed by a different key (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`).
- Generate a new PKCS12 RSA 2048+ (or 3072/4096) keystore using the exact same naming conventions and store credentials outside Git.
- Publish the new certificate fingerprint prominently in `RELEASE_NOTES.md` and the GitHub Release body.
- Instruct beta users to **uninstall** the previous APK once, install the newly signed APK, and sign in again (cloud complaints, schemes, and accounts remain intact on the backend; remind users to sync any offline pending complaints before uninstalling).

### Case B — Keystore Suspected Compromised
1. Immediately stop publishing builds signed with the compromised key.
2. Mark affected GitHub Releases as deprecated / compromised in their release notes (do not hide the incident).
3. Generate a fresh release key outside Git using strong random passwords (`>= 24` chars) stored in a password manager.
4. Publish a security advisory release with the new APK SHA-256 and certificate fingerprint, and coordinate backend session revocation (`POST /auth/logout-all` or admin revocation) if abuse is suspected.
5. Update `apps/mobile/docs/RELEASE_NOTES.md` and this document with the new official public fingerprint.
