# Suraksha Setu Android — Release Notes (`v1.0.0-beta.3`)

## Release Summary

- **Version Name**: `1.0.0-beta.3`
- **Version Code**: `10003` (`MAJOR * 10000 + MINOR * 100 + PATCH`)
- **Application ID**: `com.surakshasetu.app`
- **SDK Levels**: `minSdk = 24` (Android 7.0) · `targetSdk = 36` · `compileSdk = 37`
- **Architecture**: **ARM-only (`arm64-v8a`, `armeabi-v7a`)** — `x86` and `x86_64` emulator ABIs permanently excluded via `withReleaseOptimizations` in `app.config.ts`
- **Optimization**: Hermes bytecode + R8 minification (`enableMinifyInReleaseBuilds=true`) + resource shrinking (`enableShrinkResourcesInReleaseBuilds=true`) + unused Fresco GIF decoder disabled (`expo.gif.enabled=false`) + 16 KB page-aligned JNI packaging (`expo.useLegacyPackaging=false`)
- **Distribution Channel**: **GitHub Releases exclusively** (no Google Play Store registration, publication, or paid EAS builds)
- **Backend API Contract**: `1.1.0-expansion` (Codex `feat/multidisciplinary-expansion`, commit `d873d8e632fc24d1d5332147e5c27aab67be97eb`)

> **Release Gate — Do Not Publish Publicly Yet**
>
> Live Render production (`https://suraksha-setu-api-jrcl.onrender.com/api/v1`) is currently running **`1.0-baseline`** (`GET /api/v1/features` returns `404 NOT_FOUND`). Because this signed beta ships with all four `1.1.0-expansion` feature flags enabled, Codex's `feat/multidisciplinary-expansion` branch must be deployed with `EXPANSION_ENABLED=1` and approved by the project owner before publishing a public GitHub Release or merging into `main`.

## Artifact & Signing Details

| Field | Value |
| --- | --- |
| **APK Filename** | `suraksha-setu-v1.0.0-beta.3-android-signed.apk` |
| **Size** | **58.63 MB** (`61,481,053` bytes — down from `118.28 MB` in `beta.2`, **−50.4%**, and `59.86 MB` in `beta.1`) |
| **Native ABIs (`lib/`)** | `arm64-v8a` (`27.03 MB`) · `armeabi-v7a` (`18.55 MB`) · zero `x86` / `x86_64` |
| **Signature Scheme** | APK Signature Scheme v2 (RSA 2048, locally held PKCS12 keystore outside git) |
| **APK SHA-256** | `3015b19acc1174096376c55c48c3ad0d0e5ac606b0966f01945eb6a78d99949b` |
| **Checksum File** | `suraksha-setu-v1.0.0-beta.3-android-signed.apk.sha256` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` |
| **Signing Cert SHA-1** | `aa467f6810e4a1650da4355bb5dc0d64c1ef9f64` |

See [SIGNING_AND_RECOVERY.md](SIGNING_AND_RECOVERY.md) for keystore backup, verification, and rotation procedures (no credentials or private paths stored in git).

## What Changed in `v1.0.0-beta.3` (Release Optimization Only — Zero New Features)

- **Persistent ARM64 + ARMv7 Release Configuration (`app.config.ts`)**:
  - Added `withReleaseOptimizations` Expo config plugin writing `reactNativeArchitectures=armeabi-v7a,arm64-v8a`, `android.enableMinifyInReleaseBuilds=true`, `android.enableShrinkResourcesInReleaseBuilds=true`, `expo.gif.enabled=false`, and `expo.useLegacyPackaging=false` persistently into `android/gradle.properties` across clean `expo prebuild --clean` runs.
  - Cut APK size from **`118.28 MB`** (`beta.2`) to **`58.63 MB`** (`beta.3`), with `res/` trimmed (`2.44 MB → 2.34 MB`) and dex/root trimmed (`5.31 MB → 4.63 MB`).
  - Improved unlocked cold start on Galaxy S25 from `379 ms / 397 ms` (`beta.2`) to **`276 ms / 250 ms`** (`beta.3`) and PSS memory from `166,538 KB` to **`157,052 KB`**.
- **Jest Open-Handle Warnings Eliminated**:
  - Cleared and `unref()`'d the auto-dismiss timer in `src/stores/toast.ts`.
  - Cleared `QueryClient` instances (`gcTime: Infinity` + `qc.clear()`) in `safetyGuidesAndPrivacy.test.tsx` and `screensInteraction.test.tsx`, mocked `@/api/endpoints` in `screensInteraction.test.tsx`, removed `useFakeTimers()` in `practiceSos.test.tsx`, and added `unmount()` cleanup in `finally` blocks.
  - Both `npm test -- --watchAll=false` and `jest --runInBand --detectOpenHandles --openHandlesTimeout=1000` exit cleanly with code `0`, **`14 / 14` suites, `46 / 46` tests passed**, and **zero open-handle / force-exit warnings**.
- **Real Physical Camera QR Scan Verified**:
  - Galaxy S25 rear camera (`CameraId-0`, `CAMERA_STATE_OPEN → CAMERA_STATE_ACTIVE`) decoded an externally displayed synthetic `800×800` phishing QR code (`http://sbi-kyc-verify-update.xyz/otp?id=1234`) in ~1 second, displayed **`Decoded QR payload (not opened)`** with zero auto-navigation, and flagged **`Suspicious indicators found`** (`95%`, local bounded analyzer).
- **Non-Blocking Startup Warnings Reviewed (No Fragile Upstream Patches)**:
  - `ExpoModulesV2` (`NotificationType`, `ImpactStyle`, `HapticType` not implementing `Enumerable`): upstream `expo-haptics@58.0.8` limitation; enum classes and entries are preserved by `withR8KeepRules` with zero runtime failures.
  - `ViewManagerPropertyUpdater` (`Could not find generated setter...`): benign React Native Fabric/New Architecture reflection fallback across `rnscreens`, `safe-area-context`, `reanimated`, and core view managers.
  - `WindowOnBackDispatcher` (`enableOnBackInvokedCallback="false"`): intentional Expo default to preserve React Navigation / Expo Router back handling compatibility.
  - Vendor Qualcomm/Samsung lines (`Adreno-AppProfiles`, `libpenguin.so`): device-ROM noise outside app code.

### Included from `v1.0.0-beta.2` (Phase M7) & `v1.0.0-beta.1`

- GitHub Update Centre (`/updates`), Emergency Practice Mode (`/sos/practice`), 4 static bilingual Android launcher shortcuts (verified intact under `enableShrinkResourcesInReleaseBuilds=true`), Offline Safety Knowledge Centre (`/safety-guides`, 10 verified guides + persisted bookmarks), upgraded Privacy Centre (`/info/privacy`), persisted Dark Mode (`system` / `light` / `dark`), gallery QR decode (`Camera.scanFromURLAsync`), and `SIGNING_AND_RECOVERY.md`.
- Full `1.1.0-expansion` API reconciliation (native refresh rotation & revocation, staff MFA TOTP, idempotent `clientRequestId` offline complaint queue, HTTP `201` AI classify DTO, Sahayak incremental merge, Cyber Centre API, admin SOC integrity verify, Aerospace `/aerial/*`), custom shield branding, `__DEV__` DCE, HTTPS-only enforcement, and fail-closed `withReleaseSigning`.

## Permissions Summary (`aapt2 dump permissions`)

Least-privilege permissions only: `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `CAMERA` (optional QR scan & complaint photo), `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` (optional SOS / complaint / nearby services), `VIBRATE`, `USE_BIOMETRIC` / `USE_FINGERPRINT`, and legacy storage capped at `maxSdkVersion=32`.

**Explicitly absent / blocked**: `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, and `REQUEST_INSTALL_PACKAGES`.

## Dependency Audit

- **Production runtime (`npm audit --omit=dev`)**: **0 vulnerabilities**
- **Full workspace incl. dev/test tooling (`npm audit`)**: **0 vulnerabilities** across all mobile packages (root lockfile untouched)

## Installation & Upgrade Instructions

1. Download `suraksha-setu-v1.0.0-beta.3-android-signed.apk` and `suraksha-setu-v1.0.0-beta.3-android-signed.apk.sha256` from the GitHub Release page.
2. Verify integrity:
   ```bash
   shasum -a 256 -c suraksha-setu-v1.0.0-beta.3-android-signed.apk.sha256
   # Expected: suraksha-setu-v1.0.0-beta.3-android-signed.apk: OK
   ```
3. Optional: Verify certificate matches `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`:
   ```bash
   apksigner verify --print-certs suraksha-setu-v1.0.0-beta.3-android-signed.apk
   ```
4. **Upgrade in place from `v1.0.0-beta.2` (`10002` → `10003`) or fresh install**:
   ```bash
   adb install -r suraksha-setu-v1.0.0-beta.3-android-signed.apk
   ```
   Verified in place on Galaxy S25 (`SM-S931B`): `firstInstallTime` (`2026-12-29 19:58:31`), English language, `A+` text scale, Dark Mode, and saved safety-guide bookmarks were all preserved.
   *(If upgrading from a local `app-debug.apk`, uninstall the debug build once first because debug and release signing certificates differ.)*

## Remaining Limitations

- **Joint backend rollout gate**: Live Render production still runs `1.0-baseline` (`GET /api/v1/features` → `404`). Deploy `feat/multidisciplinary-expansion` (`1.1.0-expansion`) with `EXPANSION_ENABLED=1` before enabling full beta traffic or publishing publicly.
- **No x86/x86_64 binaries in release APK**: Intentional for rural download size (`58.63 MB`); ARM64 and ARMv7 cover virtually all physical Android phones (use debug builds for x86 emulators if ever needed).
- **Benign startup Logcat notices**: Upstream `expo-haptics` / `ExpoModulesV2`, Fabric `ViewManagerPropertyUpdater`, and intentional `enableOnBackInvokedCallback="false"` notices remain without patching `node_modules`.
- **Disclaimer**: VIT Bhopal EPICS independent student project — **not a government service**. In real emergencies, always call **112**.
