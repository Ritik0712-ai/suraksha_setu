# Suraksha Setu Android — Release Notes (`v1.0.0-beta.4`)

## Release Summary

- **Version Name**: `1.0.0-beta.4`
- **Version Code**: `10004` (`MAJOR * 10000 + MINOR * 100 + PATCH`)
- **Application ID**: `com.surakshasetu.app`
- **SDK Levels**: `minSdk = 24` (Android 7.0) · `targetSdk = 36` · `compileSdk = 37`
- **Architecture**: **ARM-only (`arm64-v8a`, `armeabi-v7a`)** — `x86` and `x86_64` emulator ABIs permanently excluded via `withReleaseOptimizations` in `app.config.ts`
- **Optimization**: Hermes bytecode + R8 minification (`enableMinifyInReleaseBuilds=true`) + resource shrinking (`enableShrinkResourcesInReleaseBuilds=true`) + unused Fresco GIF decoder disabled (`expo.gif.enabled=false`) + 16 KB page-aligned JNI packaging (`expo.useLegacyPackaging=false`)
- **Distribution Channel**: **GitHub Releases exclusively** (no Google Play Store registration, publication, or paid EAS builds)
- **Branch / Runtime Candidate SHA**: `integration/coordinated-release` · `9eecac050b24395537d95ee396a6857ea5fdee08` (docs checkpoint `726c2751156fcf9e82451337ae7fd19f5ec84f27`; empty `apps/mobile/` diff between `9eecac05` and `726c2751`)
- **Backend API Contract**: `1.1.0-expansion`

> **Release Gate — HOLD (Do Not Publish Publicly Yet)**
>
> Live Render production (`https://suraksha-setu-api-jrcl.onrender.com/api/v1`) and `main` remain at `7bddbe5` (`1.0-baseline`). Release status stays **HOLD** until: (1) owner approval of the joint promotion, (2) production preflight (encrypted backup + restore, independent expansion encryption/integrity keys, runtime DB role, providers, bootstrap disabled), (3) Pillow `13.1.0` (`CVE-2026-137940`) resolution or explicit owner risk acceptance, and (4) optional physical-device Staff/Admin + Staging Web cross-client pass if staging Admin credentials and Vercel SSO access are supplied.

## Artifact & Signing Details

### Production-Targeted Candidate APK (Unpublished)

| Field | Value |
| --- | --- |
| **APK Filename** | `suraksha-setu-v1.0.0-beta.4-android-signed.apk` |
| **Size** | **58.64 MB** (`61,487,065` bytes) |
| **Native ABIs (`lib/`)** | `arm64-v8a` (`27.03 MB`) · `armeabi-v7a` (`18.55 MB`) · zero `x86` / `x86_64` |
| **Alignment** | `zipalign -c -P 16 4` passed (16 KB page-size ready) |
| **Signature Scheme** | APK Signature Scheme v2 (RSA 2048, locally held PKCS12 keystore outside git) |
| **APK SHA-256** | `64ffa83db78b57ab3c5846c876e16bf84d113e7d8ef0c58fc2806e04917c8a3a` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` |
| **Signing Cert SHA-1** | `aa467f6810e4a1650da4355bb5dc0d64c1ef9f64` |
| **Embedded Endpoints / Hygiene** | Production HTTPS API host only; `0` hits across forbidden dev/mock/loopback/secret strings; `assets/app.config` version verified as `1.0.0-beta.4` |

### Separate Hosted Staging Verification APK (Internal Test Only)

| Field | Value |
| --- | --- |
| **APK Filename** | `suraksha-setu-v1.0.0-beta.4-staging-android-signed.apk` |
| **Size** | **58.64 MB** (`61,487,017` bytes) · ARM64 + ARMv7 only |
| **APK SHA-256** | `b8a4c2e2ba80cc91c589bf6d299b185c594f43ed306da41f5fbbfde60377e3bd` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` (same cert) |
| **Target Endpoints** | `https://suraksha-setu-staging-api.onrender.com/api/v1` (API + Socket.IO prefix), protected Vercel preview web URL, all 4 expansion flags enabled |

> **Release Build Note**: Always export `APP_VERSION_NAME` and `APP_VERSION_CODE` during `./gradlew assembleRelease` as well as `expo prebuild`. The internal staging build only exported them during `expo prebuild`, so its `assets/app.config` baked `1.0.0-beta.3` (causing `/updates` to show `v1.0.0-beta.3 (10003)` even though native `PackageInfo` was `1.0.0-beta.4-staging` / `10004`). The production-targeted `beta.4` APK verified `v1.0.0-beta.4 (10004)` accurately on `/updates`.

See [SIGNING_AND_RECOVERY.md](SIGNING_AND_RECOVERY.md) for keystore backup, verification, and rotation procedures (no credentials or private paths stored in git).

## What Changed from `v1.0.0-beta.3` to `v1.0.0-beta.4`

Integrated security and contract-hardening updates across 9 mobile files (`933b5fc..9eecac0`, `335` insertions / `108` deletions):

- **Atomic native credential storage (`src/security/secureStorage.ts`)**: Single Keystore entry `ss_native_credentials_v2` with legacy-read upgrade support.
- **Session epoch guards (`src/stores/session.ts`, `src/api/client.ts`)**: Requests and token refresh rotation are bound to the active account epoch so delayed responses cannot overwrite state after logout or account switch.
- **Server-initiated Socket.IO disconnect reauthentication (`src/api/socket.ts`, `app/_layout.tsx`)**: Explicit fresh authentication and data refetch on `io server disconnect`; revoked native families wipe credentials cleanly and return to Guest state.
- **Contract DTO alignment (`src/api/endpoints.ts`, `src/api/types.ts`, `app/portal/soc.tsx`)**: `GET /sos/mine` uses the `SosHistoryItem[]` DTO; SOC integrity verification preserves structured `issue` (`{ at, reason } | null`) and checkpoint fields without fabricating valid states.
- **Regression coverage (`src/__tests__/authSessionSecurity.test.ts`)**: **`14 / 14` Jest suites, `49 / 49` tests passing**, zero open handles, zero TypeScript errors.

## Physical-Device Acceptance Summary (30 Dec 2026 — Samsung Galaxy S25 `SM-S931B`, Android 17 / API 37)

- **Automated baseline (`code-staging-acceptance/apps/mobile`)**: `npm run typecheck` (`0` errors), Jest `14/14` suites (`49/49` tests, `0` open handles), `npm audit` & `npm audit --omit=dev` (`0` vulnerabilities).
- **Citizen & security acceptance (`1.0.0-beta.4-staging` vs hosted Render HTTPS staging — ALL PASS, zero runtime defects)**:
  - Standalone cold start `405 ms / 313 ms` (Metro OFF, `adb reverse` empty); 4 static shortcuts (`Version: 10004`); HI/EN toggle; Dark → Light → Dark Appearance toggle; SOS practice mode (`SIMULATION MODE`); 10 offline safety guides / `Saved (1)`; Privacy Centre permissions (`Allowed`) and safe cache cleanup (`271 B → 0 B`, protected items untouched).
  - Live citizen registration, active session persistence and silent Keystore refresh rotation across `am force-stop`.
  - Photo complaint `SS-2026-000004` uploaded and verified (`HTTP/2 200` JPEG evidence) + direct `POST /complaints/classify` byte-exact SHA-256 match.
  - Offline complaint queue (Wi-Fi + mobile data disabled) auto-synced once as `SS-2026-000005` on reconnect (zero duplicates).
  - Live rear-camera synthetic phishing QR decode without auto-navigation + `POST /cyber/analyze` (`SUSPICIOUS`, score `14`) + `POST /cyber/feedback`.
  - Warm Sahayak AI reply (free-tier cold-start timeout handled gracefully with draft preserved) + instant emergency keyword interception without placing calls or sending SOS.
  - Account switch isolation to a second synthetic citizen (zero leaked complaints, RBAC `403` on `/security/incidents` and `/aerial/surveys`), remote `logout-all` → `401` refresh/me + WSS `io server disconnect` + Keystore wipe on cold restart.
- **Focused staff/admin & cross-client acceptance (`1.0.0-beta.4-staging` vs hosted Render HTTPS staging — ALL PASS, zero blocking defects)**:
  - **Authority MFA & RBAC**: Login without MFA returned `401 MFA_REQUIRED` (`"Enter a valid authenticator or recovery code."`) and revealed `Staff MFA / recovery code`; live RFC 6238 SHA-1 TOTP login landed on `/portal` (`SOC` hidden); direct `surakshasetu://portal/soc` deep-link rendered `"Security Operations (SOC) requires an Admin account."`; Profile displayed `MFA Enabled`; logged out cleanly.
  - **Admin Overview, SOC & Aerospace**: Admin login landed on `/portal` with KPI grid (`5` open complaints, `0` active SOS) and all 5 modules incl. `SOC` and `Aerial Survey`. `/portal/soc` loaded live API mode (`3` `LOW` incidents), verified **`2` ledger entries (`seq #2`)**, and transitioned an open incident `OPEN → ACKNOWLEDGED`. `/portal/aerospace` loaded live API mode, computed server plan (`199,598 m²`), saved `"S25 Staging Acceptance Survey"` (confirmed via Web Admin API), returned GNSS quality `RECENT` (`0` nearby services, `straight_line`), and verified synthetic satellite sample (`ΔNDVI: 0.111 · ΔNDWI: -0.050`).
  - **Complaint management & bidirectional Web ↔ App sync**: Web cookie-auth channel (`Origin` = staging Vercel preview, `ss_rt` cookie confirmed) created `SS-2026-000006` (`SUBMITTED`); Admin S25 listed it, confirmed allowed transition chips (`Verified`, `Rejected`), verified audited phone reveal (no call placed), and saved `VERIFIED` with public note `"Verified on Galaxy S25 Admin portal"`; Web Citizen and Web Admin (`ss_rt`) both saw `VERIFIED` + public note and `"S25 Staging Acceptance Survey"` (`199,598 m²`); Web Admin updated `SS-2026-000006` to `REJECTED` (with required `rejection` reason); Admin S25 immediately reflected `Rejected` (reverse sync verified). *(Note: the Vercel preview HTML wrapper is SSO-protected; Web channel verification exercised the same `Origin` + `ss_rt` cookie REST contract against the shared staging API/DB.)*
  - **Synthetic SOS live acknowledgement**: With `emergencyContactCount == 0` verified first (`emailedCount == 0`, zero external alerts/calls/SMS), synthetic village SOS `6b3536b36105b8c1cf5e3ab9` arrived on Admin S25 `/portal/sos` within `2 s` (`ACTIVE`), tapped **Acknowledge** → Citizen `GET /sos/:id` confirmed `ACKNOWLEDGED` (`acknowledgedBy` set), tapped **Close (reached)** → empty active list & `RESOLVED_BY_AUTHORITY` (`responder_reached`).
  - **Admin MFA hardware enrollment & re-login**: Confirmed `MFA Off` → enrolled via `/security/mfa/enroll` → activated with live TOTP (`reauthenticate: true` signed out to Guest) → re-login without MFA returned `401 MFA_REQUIRED` → TOTP re-login landed on `/portal` with `SOC` visible → Profile showed MFA active (`Rotate MFA secret`) → **Sign out all devices** revoked all Admin staging sessions. *(Synthetic staging Admin is now MFA-enrolled; temporary secret removed.)*
  - **Non-blocking mobile UI/UX notes (no backend defects found)**: (1) `portal/complaint/[id].tsx` lacks a `rejection: { code, text }` reason picker required by `PATCH /complaints/:id/status` when choosing `REJECTED` (`400 VALIDATION_ERROR` if rejecting from mobile); (2) `profile.tsx` `MFA Enabled` badge clips slightly at the right edge under `A+` text scaling (`rowBetween` lacks `flexWrap`/`flexShrink`); (3) `profile.tsx` `handleConfirmMfa` calls `setGuest()` immediately when `reauthenticate: true`, unmounting `showMfaCard` before staff can read/copy the single-use recovery codes.
- **Production-targeted `beta.4` cutover & continuity (`10003 → 10004-staging → 10004`, read-only — NO production writes)**:
  - In-place upgrade succeeded with `firstInstallTime=2026-12-29 19:58:31` preserved (`lastUpdateTime=2026-12-30 22:25:16` after final restore).
  - Synthetic picker cleared (`0` staff persisted), Privacy Centre safe cache cleared (`0 B / 0 items`), Guest isolation confirmed (`Protected: 0 pending complaints · Pending SOS: No · Signed in: No`), standalone cold launch OK (`adb reverse` empty, no Metro), **`/updates` displayed `v1.0.0-beta.4 (10004)`**, prior steady-state `356 ms / 285 ms` cold start & `154.7 MB` PSS recorded, zero fatal/JS Logcat errors.

## Permissions & Dependency Audit

- **Permissions (`aapt2 dump permissions`)**: Least-privilege only (`INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `CAMERA`, `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`, `VIBRATE`, `USE_BIOMETRIC` / `USE_FINGERPRINT`, legacy storage capped at `maxSdkVersion=32`). Zero `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, or `REQUEST_INSTALL_PACKAGES`.
- **Dependencies**: `npm audit --omit=dev`: **0 vulnerabilities**; `npm audit`: **0 vulnerabilities**.

## Installation & Upgrade Instructions

1. Download `suraksha-setu-v1.0.0-beta.4-android-signed.apk` and its `.sha256` checksum file from the GitHub Release page (once published after owner approval).
2. Verify checksum:
   ```bash
   shasum -a 256 -c suraksha-setu-v1.0.0-beta.4-android-signed.apk.sha256
   # Expected: suraksha-setu-v1.0.0-beta.4-android-signed.apk: OK
   ```
3. Optional: Verify certificate matches `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`:
   ```bash
   apksigner verify --print-certs suraksha-setu-v1.0.0-beta.4-android-signed.apk
   ```
4. Upgrade in place from `v1.0.0-beta.3` (`10003` → `10004`) or fresh install:
   ```bash
   adb install -r suraksha-setu-v1.0.0-beta.4-android-signed.apk
   ```

## Remaining Limitations & Release Gates

- **Joint backend & production preflight gate (`HOLD`)**: Production `main` remains at `7bddbe5` (`1.0-baseline`). Do not publish publicly until owner approves promotion and preflight completes.
- **Pillow `CVE-2026-137940`**: `pip-audit` still flags Pillow `13.0.0`; `13.1.0` not yet on PyPI. Requires patched package or explicit owner risk acceptance.
- **Non-blocking mobile UI/UX polish items**: Rejection-reason picker on `portal/complaint/[id].tsx`, `MFA Enabled` badge wrapping under `A+` scale on `profile.tsx`, and keeping recovery codes visible before `reauthenticate: true` signs staff out on `profile.tsx`.
- **Render free-tier AI cold start**: Staging AI sleeps when idle and can exceed initial Sahayak request timeout before warming; Android handles this cleanly and restores draft text (warm response `0.275 s`).
- **Build-env reminder**: Export `APP_VERSION_NAME` and `APP_VERSION_CODE` during Gradle `assembleRelease` as well as `expo prebuild` for future builds.
- **ARM-only release APK**: Intentional (`58.64 MB`); use debug builds for x86 emulators if ever needed.

## Historical Milestone: `v1.0.0-beta.3` (`10003`)

Built from `feat/android-mobile` (`933b5fce6f0a27edafe365d8822d5f3cd3b0f032`), `61,481,053` bytes (`58.63 MB`, ARM64+ARMv7 only), SHA-256 `3015b19acc1174096376c55c48c3ad0d0e5ac606b0966f01945eb6a78d99949b`, introducing persistent ARM-only release optimizations, R8 resource shrinking, GIF disabled, Jest open-handle cleanup (`46/46` tests), and real rear-camera QR verification. Replaced by `v1.0.0-beta.4` (`10004`).

*Disclaimer: VIT Bhopal EPICS independent student project — not a government service. In real emergencies, always call **112**.*
