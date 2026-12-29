# Suraksha Setu Android — Release Notes (`v1.0.0-beta.2`)

## Release Summary

- **Version Name**: `1.0.0-beta.2`
- **Version Code**: `10002` (`MAJOR * 10000 + MINOR * 100 + PATCH`)
- **Application ID**: `com.surakshasetu.app`
- **SDK Levels**: `minSdk = 24` (Android 7.0) · `targetSdk = 36` · `compileSdk = 37`
- **Architecture**: Universal (`arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`) — Hermes bytecode + R8 minification
- **Distribution Channel**: **GitHub Releases exclusively** (no Google Play Store registration, publication, or paid EAS builds)
- **Backend API Contract**: `1.1.0-expansion` (Codex `feat/multidisciplinary-expansion`, commit `d873d8e632fc24d1d5332147e5c27aab67be97eb`)

> **Release Gate — Do Not Publish Publicly Yet**
>
> Live Render production (`https://suraksha-setu-api-jrcl.onrender.com/api/v1`) is currently running **`1.0-baseline`** (`GET /api/v1/features` returns `404 NOT_FOUND`). Because this signed beta ships with all four `1.1.0-expansion` feature flags enabled, Codex's `feat/multidisciplinary-expansion` branch must be deployed with `EXPANSION_ENABLED=1` and approved by the project owner before publishing a public GitHub Release or merging into `main`.

## Artifact & Signing Details

| Field | Value |
| --- | --- |
| **APK Filename** | `suraksha-setu-v1.0.0-beta.2-android-signed.apk` |
| **Size** | 118 MB (universal ABIs; locally built & signed) |
| **Signature Scheme** | APK Signature Scheme v2 (RSA 2048, locally held PKCS12 keystore outside git) |
| **APK SHA-256** | `ce9d06100a56345c046e3409d8f67c277516cc59f414ed2b06f666f907f05465` |
| **Checksum File** | `suraksha-setu-v1.0.0-beta.2-android-signed.apk.sha256` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` |
| **Signing Cert SHA-1** | `aa467f6810e4a1650da4355bb5dc0d64c1ef9f64` |

See [SIGNING_AND_RECOVERY.md](SIGNING_AND_RECOVERY.md) for keystore backup, verification, and rotation procedures (no credentials or private paths stored in git).

## What's New in `v1.0.0-beta.2` (Phase M7)

- **GitHub Update Centre (`/updates`)**:
  - Checks only the official `Ritik0712-ai/suraksha_setu` GitHub Releases API for newer SemVer 2.0.0 builds with beta/stable channel toggle.
  - Displays installed vs. latest version, release notes, checksum/download links, and clear handling for no releases yet, missing or untrusted assets, rate limits, and offline mode.
  - Supports manual checks and a bounded 24-hour background startup check; never silently installs APKs (`REQUEST_INSTALL_PACKAGES` is explicitly blocked).
- **Emergency Practice Mode (`/sos/practice`)**:
  - Isolated 5-step bilingual simulation demonstrating countdown, cancellation, synthetic location/SMS preview, acknowledgement, and safe resolution.
  - Displays a persistent `SIMULATION MODE` banner on every step and imports zero SOS API, SMS composer, offline queue, or Socket.IO modules. Keeps real **Call 112** and real **SOS** access clearly available.
- **Android Application Shortcuts**:
  - Four static bilingual long-press launcher shortcuts with vector icons: **SOS** (opens confirmation workflow only, never auto-triggers), **Fake Call**, **Cyber Check**, and **Emergency Directory**.
- **Offline Safety Knowledge Centre (`/safety-guides`)**:
  - 10 reviewed bilingual (Hindi/English) safety and cyber-awareness guides citing official `.gov.in`, `.nic.in`, and `.org.in` portals (`112.gov.in`, `wcd.gov.in`, `ncw.nic.in`, `cybercrime.gov.in`, `rbi.org.in`, `cert-in.org.in`, `ndma.gov.in`, `india.gov.in`), with verification dates (`2026-12-29`), search, category filters, persisted bookmarks, and medical disclaimer. Works 100% offline.
- **Upgraded Privacy Centre (`/info/privacy`)**:
  - Shows live Camera, Location, and Photos/Gallery permission statuses refreshed on app foreground, direct link to Android App Settings, never-requested permissions disclosure, and clear local storage/retention details.
  - Safe cache cleanup clears only regenerable cache while protecting pending offline complaints, active/pending SOS state, authenticated session, user preferences, and safety bookmarks. Existing server-side account controls remain unchanged.
- **Dark Mode & UI Polish**:
  - Persisted `System` / `Light` / `Dark` theme preference (`userInterfaceStyle: "automatic"`) with reactive WCAG AA contrast across citizen, staff, and portal screens while preserving bold red SOS prominence.
  - Disabled unnecessary window-focus refetches (`refetchOnWindowFocus: false`).
- **On-Device Gallery QR Decoding & Engineering Hardening**:
  - Added gallery QR image selection (`ImagePicker`) decoded locally via native ML Kit `Camera.scanFromURLAsync` (decode-only, no auto-navigation, works even when Camera permission is off) and verified on Galaxy S25 with a synthetic phishing QR image.
  - Added `withR8KeepRules` for `expo.modules.haptics.arguments.**` enum classes (de-obfuscating class names and preserving enum entries).
  - Remediated remaining development-only npm advisories via scoped `apps/mobile/package.json` overrides (`parse5` and `test-exclude.glob`) — **`0` total vulnerabilities** across production and dev packages (root lockfile untouched).
  - Expanded Jest test suite from `10/10` (`33` tests) to **`14/14` suites (`46` tests)**.

### Included from `v1.0.0-beta.1`

- Full `1.1.0-expansion` API reconciliation (native refresh rotation & session revocation by `familyId`, staff MFA TOTP, idempotent `clientRequestId` complaint uploads, HTTP `201` AI classify `suggestion` DTO, Sahayak incremental `ChatSendResponse` merge, complaint status transition guards, Cyber `/cyber/analyze` + `/cyber/feedback`, admin SOC integrity verification, and Aerospace `/aerial/*` APIs).
- Custom Suraksha Setu shield branding/splash icons, navigation modal fixes, literal `__DEV__` dead-code elimination of mock/demo shortcuts, structural HTTPS-only endpoint enforcement, and fail-closed `withReleaseSigning`.

## Permissions Summary (`aapt2 dump permissions`)

Least-privilege permissions only: `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA` (optional QR scan & complaint photo), `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` (optional SOS / complaint / nearby services), `VIBRATE`, and Android Keystore biometric hooks.

**Explicitly absent / blocked**: `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, and `REQUEST_INSTALL_PACKAGES`. All emergency calls, SMS alerts, and APK downloads hand off to Android OS apps under explicit user control.

## Dependency Audit

- **Production runtime (`npm audit --omit=dev`)**: **0 vulnerabilities** (0 critical, 0 high, 0 moderate, 0 low).
- **Full workspace incl. dev/test tooling (`npm audit`)**: **0 vulnerabilities** across all mobile packages (root lockfile untouched).

## Installation & Upgrade Instructions

1. Download `suraksha-setu-v1.0.0-beta.2-android-signed.apk` and `suraksha-setu-v1.0.0-beta.2-android-signed.apk.sha256` from the GitHub Release page.
2. Verify file integrity before installing:
   ```bash
   shasum -a 256 -c suraksha-setu-v1.0.0-beta.2-android-signed.apk.sha256
   # Expected: suraksha-setu-v1.0.0-beta.2-android-signed.apk: OK
   ```
3. Optional: Verify APK signature certificate matches the official fingerprint above:
   ```bash
   apksigner verify --print-certs suraksha-setu-v1.0.0-beta.2-android-signed.apk
   ```
4. **Upgrade in place from `v1.0.0-beta.1` (`10001` → `10002`) or fresh install**:
   ```bash
   adb install -r suraksha-setu-v1.0.0-beta.2-android-signed.apk
   ```
   Or open the downloaded APK directly on Android and tap **Update** / **Install**. Verified in place on Galaxy S25 (`SM-S931B`): `firstInstallTime`, selected language, and `A+` text scale were preserved cleanly.
   *(If upgrading from a local `app-debug.apk`, uninstall the debug build once first because debug and release signing certificates differ.)*

## Known Notes

- **Joint backend rollout**: Deploy `feat/multidisciplinary-expansion` (`1.1.0-expansion`) with `EXPANSION_ENABLED=1` before enabling full citizen/staff beta traffic on Render.
- **APK size (118 MB vs. 60 MB in `beta.1`)**: Clean `expo prebuild --clean` packaged universal native ABIs (`arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`). A future release can restrict `reactNativeArchitectures` to `arm64-v8a,armeabi-v7a` (or use ABI splits) to shrink downloads back to ~60 MB for low-bandwidth rural users.
- **Upstream `expo-haptics` / `ExpoModulesV2` startup warning**: `withR8KeepRules` successfully de-obfuscated `NotificationType`, `ImpactStyle`, and `HapticType` and preserved their enum members/entries. `ExpoModulesV2` still logs 3 non-blocking startup warnings because upstream Expo SDK 58 `expo-haptics` Kotlin enums do not implement `io.github.expo.modules.v2.Enumerable`; zero runtime errors or crashes occur.
- **Disclaimer**: VIT Bhopal EPICS independent student project — **not a government service**. In real emergencies, always call **112**.
