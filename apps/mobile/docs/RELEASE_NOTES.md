# Suraksha Setu Android — Release Notes (`v1.0.0-beta.5-staging` Candidate & `v1.0.0-beta.4` Baseline)

## Latest production beta.6

Version 1.0.0-beta.6 / 10006. Signed production APK, in-place Galaxy S25 upgrade, citizen and staff MFA, Cloudinary evidence, cross-client complaint closure, bilingual manual categorisation and contract 1.1.0-expansion verified. CNN deferred. Distribution via [GitHub Releases](https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.6). See the [coordinated production outcome](../../../docs/production-cutover/outcome.md) for checksums and evidence. Earlier beta notes follow.

## Release Summary (`v1.0.0-beta.5-staging` Candidate)

- **Version Name**: `1.0.0-beta.5-staging` (branch default bumped to `1.0.0-beta.5`; private production-targeted `v1.0.0-beta.5` APK built and independently verified from coordinated source)
- **Version Code**: `10005` (`MAJOR * 10000 + MINOR * 100 + PATCH`)
- **Application ID**: `com.surakshasetu.app`
- **SDK Levels**: `minSdk = 24` (Android 7.0) · `targetSdk = 36` · `compileSdk = 37`
- **Architecture**: **ARM-only (`arm64-v8a`, `armeabi-v7a`)** — `x86` and `x86_64` emulator ABIs permanently excluded via `withReleaseOptimizations` in `app.config.ts`
- **Optimization**: Hermes bytecode + R8 minification (`enableMinifyInReleaseBuilds=true`) + resource shrinking (`enableShrinkResourcesInReleaseBuilds=true`) + unused Fresco GIF decoder disabled (`expo.gif.enabled=false`) + 16 KB page-aligned JNI packaging (`expo.useLegacyPackaging=false`)
- **Distribution Channel**: **GitHub Releases exclusively** (no Google Play Store registration, publication, or paid EAS builds)
- **Fix Branch / Base Commit**: `fix/android-staff-acceptance` branched from `integration/coordinated-release` (`03f0f9d2b478d6da3eb6cc3aea77c3ea42b8a997`); `apps/mobile/`-only diff
- **Backend API Contract**: `1.1.0-expansion` (zero backend, API, web, AI, shared, or root lockfile changes)

> **Release Gate — HOLD (Do Not Publish Publicly Yet)**
>
> Live Render production (`https://suraksha-setu-api-jrcl.onrender.com/api/v1`) and `main` remain at `7bddbe5` (`1.0-baseline`). Release status stays **HOLD** until: (1) the coordinated beta.5 candidate is approved for promotion (merge and private build completed at `2119722`), (2) owner approval of the joint promotion, (3) production preflight (encrypted backup + restore, independent expansion encryption/integrity keys, runtime DB role, providers, bootstrap disabled), and (4) remaining ML/security/CNN release gates documented in `docs/production-cutover/`.

## Artifact & Signing Details

### Hosted Staging Verification Candidate APK (`v1.0.0-beta.5-staging`, Internal Test Only)

| Field | Value |
| --- | --- |
| **APK Filename** | `suraksha-setu-v1.0.0-beta.5-staging-android-signed.apk` |
| **Version / Code** | `1.0.0-beta.5-staging` / `10005` (`assets/app.config` verified `1.0.0-beta.5-staging` / `10005`) |
| **Size** | **58.64 MB** (`61,492,393` bytes) |
| **Native ABIs (`lib/`)** | `arm64-v8a` (`27.03 MB`) · `armeabi-v7a` (`18.55 MB`) · zero `x86` / `x86_64` |
| **Alignment** | `zipalign -c -P 16 4` passed (16 KB page-size ready) |
| **Signature Scheme** | APK Signature Scheme v2 (RSA 2048, locally held PKCS12 keystore outside git) |
| **APK SHA-256** | `0452e0625934c694ab2d7fe0fea8154e292874cd6ab718f582b78db905775304` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` (same cert as `beta.1`–`beta.4`) |
| **Signing Cert SHA-1** | `aa467f6810e4a1650da4355bb5dc0d64c1ef9f64` |
| **Target Endpoints / Hygiene** | Hosted HTTPS staging API/Socket.IO & Vercel preview origin only; `0` hits for `10.0.2.2`, `localhost:5000`, `localhost:5055`, demo/mock credentials, or private credential filenames |

### Private Production-Targeted Candidate (`v1.0.0-beta.5`, unpublished)

| Field | Value |
| --- | --- |
| Coordinated source | `21197220cdc23ebf56ebe720dad4fceec529f8a5` |
| Filename | `suraksha-setu-v1.0.0-beta.5-android-signed.apk` |
| Version / code | `1.0.0-beta.5` / `10005` (native manifest and packaged Expo config independently verified) |
| Size | 61,492,277 bytes |
| Signing | APK Signature Scheme v2, one signer, unchanged certificate SHA-256 `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` |
| APK SHA-256 | `dc12b33ab5ba50ca0b1ebfa520f6b6ff08444dab844158f3786f694706ee427c` |
| Native packaging | ARM64-v8a and ARMv7 only; zipalign 16 KB check passed |
| Endpoints | Embedded production HTTPS API, socket and website URLs independently confirmed; no staged/local endpoint strings |
| Storage | Private project SSD integration `apps/mobile/dist/`, alongside relative checksum file |

Built from both development tracks with the existing signing key and explicit version/production environment for both Expo prebuild and Gradle assembleRelease. No production API calls or device installation were performed for this private build. The separately signed beta.5-staging APK passed physical in-place upgrade and all focused staff tests. Publication remains blocked until explicit coordinated approval.

### What Changed from `v1.0.0-beta.4` to `v1.0.0-beta.5-staging` (3 Staff Acceptance Fixes)

1. **Complaint rejection reason & validation (`app/portal/complaint/[id].tsx`, `src/i18n/locales/{en,hi}/mobile.json`)**:
   - Selecting `REJECTED` renders a `ChipGroup<RejectionReason>` backed by `CONSTANTS.rejectionReasons` and localized `complaints:rejection.*` labels plus an explanation input (`maxLength={300}`, required when reason is `other`).
   - Client-side validation blocks missing reason, blank `other` text, and text over 300 characters before submitting the API-compliant `rejection: { code, text }` payload in `complaintsApi.setStatus()`.
   - Rejected complaint detail displays the recorded rejection reason in a `<Notice>` banner.
2. **MFA recovery codes retained in memory until acknowledged (`app/(tabs)/profile.tsx`, `src/i18n/locales/{en,hi}/mobile.json`)**:
   - On `handleConfirmMfa()`, `res.recoveryCodes` is held strictly in React component state (never persisted to `AsyncStorage`, `SecureStore`, Zustand, or logs).
   - Session revocation remains immediate (`clearOffline()` + `setGuest({ endedByUser: false })`), and an explicit `mfaReauthSignedOut` guard prevents the post-signout cleanup effect from clearing codes prematurely during sign-out transition.
   - A top-level Recovery Codes card stays visible outside `{!signedIn}` / `{showMfaCard}` with selectable monospace lines, an accessible acknowledgement checkbox (`accessibilityRole="checkbox"` + `accessibilityLabel`), and a disabled-until-checked button that clears codes from state and routes to `/auth/login`.
   - Recovery codes also clear automatically on component unmount or subsequent sign-in.
3. **`MFA Enabled` / `MFA चालू` badge wrapping at `A+` scaling (`src/components/Card.tsx`, `app/(tabs)/profile.tsx`)**:
   - Added `maxWidth: "100%"` and `flexShrink: 1` inside `StatusBadge`, plus `flexWrap: "wrap"` on `styles.rowBetween` and flexible wrapping constraints on the MFA card title so both English and Hindi badges stay cleanly within card bounds at `A+` text scaling.
4. **Version bump & regression coverage (`app.config.ts`, `src/__tests__/themeAndShortcuts.test.tsx`, `src/__tests__/staffAcceptanceFixes.test.tsx`)**:
   - Default `APP_VERSION_NAME` bumped to `1.0.0-beta.5` and `APP_VERSION_CODE` to `10005`.
   - Added 3 focused regression tests covering rejection validation/payloads, in-memory recovery-code lifecycle + zero persistence, and `A+` EN/HI MFA header/badge wrapping.

### `v1.0.0-beta.5-staging` Physical-Device Verification (31 Dec 2026 — Galaxy S25 `SM-S931B`, Android 17 / API 37)

- **Automated checks**: `npm run typecheck` (`0` errors), Jest `15/15` suites (`52/52` tests, `0` open handles), `npm audit` & `npm audit --omit=dev` (`0` vulnerabilities).
- **In-place upgrade (`10004 → 10005`)**: Metro OFF, `adb reverse` empty; `adb install -r` succeeded; `versionCode=10005`, `versionName=1.0.0-beta.5-staging`, preserved `firstInstallTime=2026-12-29 19:58:31`, `lastUpdateTime=2026-12-31 03:30:11`; cold launch `362 ms` (`WaitTime: 366 ms`); `/updates` displayed `v1.0.0-beta.5-staging (10005)`.
- **Defect 1 — Complaint rejection & Web sync (`SS-2026-000007`)**: Web Citizen (`ss_rt` cookie) created `SS-2026-000007`; on S25 Authority, missing-reason and blank-`other` validation errors blocked submission; valid `other` rejection succeeded, badge & reason notice rendered on S25, and Web Citizen (`ss_rt`) confirmed `status=REJECTED` with the exact `rejection: { code, text }` payload.
- **Defect 2 — MFA rotation, recovery codes & single-use consumption**: Authority rotated MFA secret on S25; session revoked immediately (portal/sign-out-all rows unmounted); 8 recovery codes shown in memory with continue button disabled until ack checkbox toggled; ack cleared codes from UI and navigated to `/auth/login`; recovery code #1 signed in once (`200`), subsequent reuse was rejected (`401 MFA_REQUIRED`), fresh TOTP from the rotated secret signed in, and `Sign out all devices` revoked all sessions. *(Rotated synthetic Authority secret and 7 remaining recovery codes stored privately outside git.)*
- **Defect 3 — `A+` MFA badge accessibility**: Under `A+` scaling, EN title `(99, 1060, 616, 1228)` / `MFA Enabled` badge `(679, 1075, 942, 1141)` and HI title `(99, 925, 688, 1009)` / `MFA चालू` badge `(751, 934, 942, 1000)` both fit cleanly inside the card right edge (`981 px`) with zero clipping. Language restored to EN.
- **Post-test cleanup & hygiene**: Login picker clean (zero staff entries), Privacy Centre safe cache cleared (`Regenerable cache: 0 B (0 items)`, `Protected: 0 pending complaints · Pending SOS: No · Signed in: No`), `adb reverse` empty, Logcat `*:E` shows zero app/JS/runtime crashes.

### Prior Baseline Artifacts (`v1.0.0-beta.4`, `10004`, Unpublished)

| Field | Value |
| --- | --- |
| **Production Candidate APK** | `suraksha-setu-v1.0.0-beta.4-android-signed.apk` |
| **Size** | **58.64 MB** (`61,487,065` bytes) · ARM64 + ARMv7 only · 16 KB aligned |
| **APK SHA-256** | `64ffa83db78b57ab3c5846c876e16bf84d113e7d8ef0c58fc2806e04917c8a3a` |
| **Signing Cert SHA-256** | `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` |
| **Staging Verification APK** | `suraksha-setu-v1.0.0-beta.4-staging-android-signed.apk` (`61,487,017` bytes, SHA-256 `b8a4c2e2ba80cc91c589bf6d299b185c594f43ed306da41f5fbbfde60377e3bd`) |

> **Release Build Note**: Always export `APP_VERSION_NAME` and `APP_VERSION_CODE` during `./gradlew assembleRelease` as well as `expo prebuild`. The earlier `beta.4-staging` build only exported them during `expo prebuild`, whereas `beta.5-staging` exported both and verified `v1.0.0-beta.5-staging (10005)` accurately on `/updates`.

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
- **Resolved in `v1.0.0-beta.5-staging` (no backend defects found)**: The 3 non-blocking mobile UI/UX items recorded during `beta.4` acceptance (rejection-reason picker/validation on `portal/complaint/[id].tsx`, in-memory MFA recovery-code retention + ack before reauth on `profile.tsx`, and `A+` `MFA Enabled` / `MFA चालू` badge wrapping) are fixed and verified on Galaxy S25.
- **Render free-tier AI cold start**: Staging AI sleeps when idle and can exceed initial Sahayak request timeout before warming; Android handles this cleanly and restores draft text (warm response `0.275 s`).
- **Build-env reminder**: Export `APP_VERSION_NAME` and `APP_VERSION_CODE` during Gradle `assembleRelease` as well as `expo prebuild` for future builds.
- **ARM-only release APK**: Intentional (`58.64 MB`); use debug builds for x86 emulators if ever needed.

## Historical Milestone: `v1.0.0-beta.3` (`10003`)

Built from `feat/android-mobile` (`933b5fce6f0a27edafe365d8822d5f3cd3b0f032`), `61,481,053` bytes (`58.63 MB`, ARM64+ARMv7 only), SHA-256 `3015b19acc1174096376c55c48c3ad0d0e5ac606b0966f01945eb6a78d99949b`, introducing persistent ARM-only release optimizations, R8 resource shrinking, GIF disabled, Jest open-handle cleanup (`46/46` tests), and real rear-camera QR verification. Replaced by `v1.0.0-beta.4` (`10004`).

*Disclaimer: VIT Bhopal EPICS independent student project — not a government service. In real emergencies, always call **112**.*

## Coordinated production-targeted v1.0.0-beta.6 (10006)

Owner-approved initial beta scope: citizens select one of the seven complaint categories manually, with the classifier unavailable notice in Hindi and English. Photos remain attachable, and an incomplete upload is retried at submission. The API capability is backward-compatible with the established 1.1.0-expansion contract and does not affect Sahayak. The previously accepted staff fixes, ARM-only packaging, 16 KB native alignment, Hermes, R8 and resource shrinking are preserved. Exact source `360fb1c`. The production-targeted package remains private pending coordinated approval; the previous physical beta.5 staff acceptance is retained and the new manual-category flow has focused automated coverage.

Private APK verification completed: versionCode 10006; 61,493,521 bytes; applicationId `com.surakshasetu.app`; established certificate SHA-256 `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`; APK SHA-256 `310a401cae1039b0b80eada8da64f8910b5bbfac8632f2f3f339af404cbbf0aa`. APK v2 signature, ARM64/ARMv7, Hermes, 16 KB alignment and production endpoints verified. [Combined CI](https://github.com/Ritik0712-ai/suraksha_setu/actions/runs/52906969587) passed Android 53/53 tests and both mobile audits. The phone was left untouched and no APK was published.
