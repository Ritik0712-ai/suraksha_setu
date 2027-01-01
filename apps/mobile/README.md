# Suraksha Setu (सुरक्षा सेतु) — Native Android Client

## Production beta.6 — install the signed APK

[Download beta.6 APK](https://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0-beta.6/suraksha-setu-v1.0.0-beta.6-android-signed.apk) · [Release and checksum](https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.6).

Version 1.0.0-beta.6 / 10006, ARM-only signed standalone Android build (61,493,521 bytes). No Metro connection is required. The production API base is `https://suraksha-setu-api-jrcl.onrender.com/api/v1` ([health status](https://suraksha-setu-api-jrcl.onrender.com/api/v1/health)), and the shared contract is 1.1.0-expansion. Download the APK and its checksum from the same GitHub Release, verify with `shasum -a 256 -c suraksha-setu-v1.0.0-beta.6-android-signed.apk.sha256`, then open the APK on Android and allow installation from your chosen source if prompted. For ADB, use `adb install -r suraksha-setu-v1.0.0-beta.6-android-signed.apk` to upgrade without uninstalling.

Expected APK SHA-256: `310a401cae1039b0b80eada8da64f8910b5bbfac8632f2f3f339af404cbbf0aa`. Certificate SHA-256: `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`. Existing signed upgrades were verified on Galaxy S25. See [release evidence](../../docs/production-cutover/outcome.md).

Manual selection is required for all seven complaint categories; CNN classification is deferred. Native authentication, cyber, security operations and aerial monitoring are live. Staff MFA enrollment and recovery work; mandatory enforcement is pending existing staff onboarding. Android distribution is exclusively GitHub Releases. The remainder of this guide covers development and isolated testing.


Native Android mobile application for **Suraksha Setu**, built with **React Native + Expo + TypeScript** (`apps/mobile/`). It connects to the existing single backend (`/api/v1` and `/socket.io`), MongoDB database, AI service (through the API only), and unified identity model owned by Codex.

> Suraksha Setu is an **independent student project** of VIT Bhopal (DSN3099 — Engineering Projects in Community Service). It is **not** a government service.

## Quick Start

### Prerequisites

- Node.js 22+ and npm 10+
- JDK 21 (for Android Gradle builds; set `JAVA_HOME` if a newer JDK is default)
- Android SDK (API 36, Build Tools 36.1.0, Platform Tools / `adb`)

### Install Dependencies (Standalone)

`apps/mobile` is intentionally excluded from the root `package.json` workspaces so mobile dependencies never mutate the web/API lockfile.

```bash
cd apps/mobile
npm install
cp .env.example .env
```

### Run Unit, Security & Contract Tests

```bash
cd apps/mobile
npm run typecheck
npm test
```

### Run on Android Emulator or Physical Device

1. Start the local isolated API (`npm run dev:api` from the backend checkout) on port `5000`.
   - For Android Emulator: keep `EXPO_PUBLIC_API_BASE=http://10.0.2.2:5000/api/v1`.
   - For physical Android phone via USB: run `adb reverse tcp:5000 tcp:5000` and use `http://127.0.0.1:5000/api/v1`.
   - For offline/UI fixture walkthrough without a backend: set `EXPO_PUBLIC_USE_MOCKS=true` (strictly labeled **Development Mock Mode** in the UI; automatically disabled in release builds).
2. Generate native Android project & build debug APK:

```bash
export JAVA_HOME=/opt/homebrew/Cellar/openjdk@21/21.0.10/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME="/Volumes/RitikSSD 1/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export GRADLE_USER_HOME="/Volumes/RitikSSD 1/.gradle"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a --no-daemon
```

The installable debug APK is output at:
`apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`

Install on a connected device or running emulator:

```bash
adb install -r apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

## Documentation

- [Architecture & Screen Map](docs/ARCHITECTURE.md)
- [Feature Status & Codex Contract Tracker](docs/FEATURE_STATUS.md)
- [Android Test Plan & Verification Checklist](docs/TEST_PLAN.md)
- Shared backend contracts (owned by Codex on `feat/multidisciplinary-expansion`):
  - `docs/mobile-integration.md`
  - `docs/api-contract.openapi.yaml`
  - `docs/feature-status.md`

## Rollout, Rollback & Controlled Demo Notes (M6)

- **Isolated development distribution**: Install the debug/preview APK via `adb install -r` or direct signed internal test APK on verified pilot devices. Do **not** submit to Google Play Store or point automated tests at production (`https://suraksha-setu-api-jrcl.onrender.com/api/v1`).
- **Feature Flag Rollout (Contract `1.1`)**:
  - `EXPO_PUBLIC_FF_NATIVE_AUTH=true` enables `/auth/native/*` rotating Android Keystore sessions once Codex's `feat/multidisciplinary-expansion` API is deployed to staging.
  - `EXPO_PUBLIC_FF_CYBER_API=true`, `EXPO_PUBLIC_FF_SOC_API=true`, `EXPO_PUBLIC_FF_AEROSPACE_API=true` enable server-backed Cyber Centre (`/cyber/*`), SOC (`/security/*`), and Aerial Monitoring (`/aerial/*`) endpoints; when `false`, the app cleanly degrades to offline local safety analysis or honest preview/unavailable states.
- **Rollback Strategy**:
  1. Because the Android app shares the single `/api/v1` contract without schema-breaking client assumptions, rolling back the backend requires only disabling expansion flags (`EXPANSION_ENABLED=false`) on `apps/api`; citizens retain full baseline functionality.
  2. Rolling back a mobile build requires distributing the prior versioned APK (`versionCode` incremented for upgrade path) or revoking compromised native session families via `POST /auth/logout-all` / `DELETE /auth/native/sessions/:familyId`.
- **No Paid External Services**: Maps render native OpenStreetMap tiles with offline coordinate fallback (`NativeOsmMap`), TTS uses Android system `expo-speech`, printing uses Android `expo-print`, and SMS/calling use OS intents (`tel:` / `sms:`).

## Security and safety controls

- **Server credential boundary**: No MongoDB URI, AI internal key, Cloudinary secret, or privileged keys.
- **OS-backed Secure Storage**: Native refresh tokens (`refreshToken`, `familyId`) are stored exclusively in Android Keystore via `expo-secure-store`, never in unencrypted `AsyncStorage`. Access tokens live strictly in memory.
- **Concurrency-safe Refresh**: Single-flight refresh mutex prevents duplicate token rotation races and clears local credentials immediately on 401/reuse failure.
- **User-controlled Emergency Intents**: Calls (`tel:`) and prefilled SMS (`sms:`) open the Android system dialer/messaging app for explicit user confirmation. No silent SMS or automatic calling.
- **Safe Cyber Analysis**: QR scanning decodes payloads locally without opening links; URL/SMS analysis never fetches arbitrary untrusted links or claims a link is guaranteed safe.
- **Honest Simulation Labels**: Aerospace survey plans and satellite metrics are explicitly labeled as engineering analysis/simulations, never UAV flight controls.
