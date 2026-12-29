# Suraksha Setu Android — Release Notes (`v1.0.0-beta.1`)

## Release Summary

- **Version Name**: `1.0.0-beta.1`
- **Version Code**: `10001` (`MAJOR * 10000 + MINOR * 100 + PATCH`)
- **Application ID**: `com.surakshasetu.app`
- **SDK Levels**: `minSdk = 24` (Android 7.0) · `targetSdk = 36` · `compileSdk = 37`
- **Architecture**: `arm64-v8a` and `armeabi-v7a` (Hermes bytecode + R8 minification)
- **Distribution Channel**: **GitHub Releases exclusively** (no Google Play Store registration, publication, or paid EAS builds)
- **Backend API Contract**: `1.1.0-expansion` (Codex `feat/multidisciplinary-expansion`, commit `d873d8e632fc24d1d5332147e5c27aab67be97eb`)

> **Release Gate — Do Not Publish Publicly Yet**
>
> Live Render production (`https://suraksha-setu-api-jrcl.onrender.com/api/v1`) is currently running **`1.0-baseline`** (`GET /api/v1/features` returns `404 NOT_FOUND`). Because this signed beta ships with all four `1.1.0-expansion` feature flags enabled, Codex's `feat/multidisciplinary-expansion` branch must be deployed with `EXPANSION_ENABLED=1` and approved by the project owner before publishing a public GitHub Release or merging into `main`.

## Artifact & Signing Details

| Field | Value |
| --- | --- |
| **APK Filename** | `suraksha-setu-v1.0.0-beta.1-android-signed.apk` |
| **Size** | ~60 MB (locally built & signed) |
| **Signature Scheme** | APK Signature Scheme v2 (RSA 2048, locally held PKCS12 keystore outside git) |
| **APK SHA-256** | `59a1a640df94616e91008a173e9e472a1aca33f1acae875b6c917d37ee79a37d` |
| **Checksum File** | `suraksha-setu-v1.0.0-beta.1-android-signed.apk.sha256` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` |
| **Signing Cert SHA-1** | `aa467f6810e4a1650da4355bb5dc0d64c1ef9f64` |

## What's New in `v1.0.0-beta.1`

- **Contract `1.1.0-expansion` Reconciliation**:
  - Native auth rotation, session listing/revocation matched against `familyId` + `lastUsedAt`, and Staff MFA TOTP enrollment/confirmation/recovery (`POST /security/mfa/*`).
  - Idempotent complaint submissions sending `clientRequestId` in JSON body with persisted `uploadId` on offline queue drafts; normalized HTTP `201` AI classify `data.suggestion` DTO.
  - Incremental `ChatSendResponse` merge for Sahayak messages (`{ session, userMessage, reply, remainingToday }`).
  - Valid complaint status transition guard (`SUBMITTED → VERIFIED/REJECTED`, `ASSIGNED → IN_PROGRESS`, `IN_PROGRESS → RESOLVED`).
  - Consented `POST /cyber/analyze` and citizen `POST /cyber/feedback` with strict verdict enum mapping.
  - Admin-only SOC dashboard (`GET /security/incidents` exact field mapping + live `POST /security/integrity/verify`).
  - Aerospace survey planning/saving/GNSS/satellite APIs (`/aerial/plan`, `/aerial/surveys`, `/aerial/gnss`, `/aerial/satellite`).
- **Branding & Polish**:
  - Replaced default Expo wireframe splash and app icons with 4× supersampled Suraksha Setu shield graphics (`#003366`, white bridge/rim, `#FF6600` keystone).
  - Fixed navigation modal presentation warnings (`presentation: "card"` default in root `<Stack>`, `router.replace("/contacts")` leaving SOS modal).
- **Security Hardening**:
  - Removed all dev/mock shortcuts and default credentials from release bundles via literal `__DEV__` dead-code elimination (`src/config/devDefaults.ts`, lazy `devMock()` in `src/api/endpoints.ts`, gated buttons in `app/auth/login.tsx`).
  - Structural HTTPS-only public endpoint validator in `src/config/env.ts` (zero loopback, emulator, or private RFC1918 URL literals in release bundle).
  - Verified Hermes bundle scan: `0` hits across all 10 forbidden dev/mock/loopback/secret strings.
  - Remediated all 7 mobile production dependency advisories via scoped `apps/mobile/package.json` overrides (`npm audit --omit=dev`: **`0` vulnerabilities**; root lockfile untouched).
  - Blocked `android.permission.SYSTEM_ALERT_WINDOW` in `apps/mobile/app.config.ts`.
- **Signed Standalone Build & Upgrade Continuity**:
  - Fail-closed `withReleaseSigning` Gradle plugin in `apps/mobile/app.config.ts` (refuses to fall back to `debug.keystore`).
  - Verified standalone launch (no Metro, no USB reverse tunnel) and in-place upgrade retention (`10000 → 10001`, preserving language & `A+` text scale preferences) on physical Samsung Galaxy S25 (`SM-S931B`, Android 17 / API 37).

## Permissions Summary (`aapt2 dump permissions`)

Least-privilege permissions only: `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA` (optional QR scan & complaint photo), `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` (optional SOS / complaint / nearby services), `VIBRATE`, and Android Keystore biometric hooks.

**Explicitly absent**: `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, and `SYSTEM_ALERT_WINDOW`. All emergency calls and SMS alerts hand off to the Android Dialer and Messages apps under explicit user control.

## Dependency Audit

- **Production runtime (`npm audit --omit=dev`)**: **0 vulnerabilities** (0 critical, 0 high, 0 moderate, 0 low).
- **Dev-only test tooling (`npm audit`)**: 13 advisories (`5` high, `8` moderate, `0` critical) strictly in Jest / `jest-expo` / `jsdom` / `parse5` test-runner packages — not bundled in the Android APK.

## Installation & Verification Instructions

1. Download `suraksha-setu-v1.0.0-beta.1-android-signed.apk` and `suraksha-setu-v1.0.0-beta.1-android-signed.apk.sha256` from the GitHub Release page.
2. Verify file integrity before installing:
   ```bash
   shasum -a 256 -c suraksha-setu-v1.0.0-beta.1-android-signed.apk.sha256
   # Expected: suraksha-setu-v1.0.0-beta.1-android-signed.apk: OK
   ```
3. Optional: Verify APK signature certificate matches the official fingerprint above:
   ```bash
   apksigner verify --print-certs suraksha-setu-v1.0.0-beta.1-android-signed.apk
   ```
4. **Via ADB**:
   ```bash
   adb install -r suraksha-setu-v1.0.0-beta.1-android-signed.apk
   ```
   **Or directly on Android**: Open the downloaded APK, allow *Install unknown apps* for your browser/file manager if prompted, and tap **Install** (or **Update**). Future releases signed with the same key upgrade in place and preserve app data.
   *(If upgrading from a local `app-debug.apk`, uninstall the debug build once first because debug and release signing certificates differ.)*

## Known Notes

- **Joint backend rollout**: Deploy `feat/multidisciplinary-expansion` (`1.1.0-expansion`) with `EXPANSION_ENABLED=1` before enabling full citizen/staff beta traffic on Render.
- **Disclaimer**: VIT Bhopal EPICS independent student project — **not a government service**. In real emergencies, always call **112**.
- **Minor non-blocking Logcat warning**: `ExpoModulesV2` logs 3 obfuscated R8 enum warnings on startup; zero runtime errors or crashes observed on Galaxy S25. Tracked for a future ProGuard/R8 keep-rule refinement.
- **QR camera aiming**: Live `CameraView` mount, camera-denied recovery, and decode-only pipeline are verified; physical camera aiming against an external printed QR target remains an optional manual QA check.
