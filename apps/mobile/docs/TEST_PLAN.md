# Suraksha Setu — Android Test Plan & Verification Checklist

## 1. Automated Test Suites (`npm test` & `npm run typecheck`)

1. **Contract & DTO Alignment Tests**
   - `shared/constants.json` parity (all enums, 8 helplines, 7 complaint categories, 8 blood groups + compatibility map, Sahayak emergency keywords).
   - API error normalizer (`VALIDATION_ERROR`, `TOKEN_EXPIRED`, `UNAUTHENTICATED`, `FORBIDDEN`, `ACCOUNT_LOCKED`, `RATE_LIMITED`, `AI_UNAVAILABLE`, network failure).
   - Native auth client lifecycle: in-memory access token only, refresh token persisted strictly in `SecureStore`, concurrency-safe single-flight refresh rotation (simultaneous 401s trigger only ONE `/auth/native/refresh`), token clear on refresh 401, logout clears secure storage + profile + offline queue.
2. **Safety & Security Tests**
   - Sahayak emergency pre-check parity with `shared/emergencyCheck.js` (Hindi Devanagari with/without nukta, Hinglish, English strong phrases, weak phrases ≤ 4 words, false-alarm non-emergency sentences like "help me write a letter").
   - Cyber Suraksha Centre analyzer: normalizes URLs safely, detects punycode/IDN homographs, suspicious TLDs, IP hostnames, UPI/OTP/KYC social-engineering patterns, decodes QR payloads without ever triggering navigation or network fetches, never outputs "guaranteed safe".
   - SOS payload builder & offline SMS formatter: GPS vs approximate (>100m) vs village fallback, India bounding-box validation, never auto-sends SMS silently, synthetic test contacts only.
   - Aerospace metric survey preview math sanity checks (footprint width, GSD, line spacing, reserve margin — labeled simulation only).
3. **Component & Bilingual UI Tests**
   - Hindi default & live switch to English; zero missing keys between `hi` and `en`.
   - Home screen renders SOS card above the fold, guest Register/Log in actions, module tiles.
   - Fake Call flow (setup → waiting → ringing → answered → ended).
   - Cyber Centre screen refuses automatic navigation on scanned/pasted URLs and displays official 1930 helpline.

## 2. Native Android Build & Emulator/Device Smoke Checklist

| Check | Requirement | Expected Result |
| --- | --- | --- |
| Android APK Build | `npx expo prebuild --platform android` + `./gradlew assembleDebug` with JDK 21 & SDK 36 | Reproducible `app-debug.apk` built with zero fatal errors |
| Cold Start & Language Gate | Fresh install launch | Opens `/welcome` in Hindi/English, persists selection across restarts |
| Small Screen & Text Scaling | 360dp width viewport + `A-` / `A` / `A+` | No overlapping text, readable Devanagari, ≥ 48dp touch targets |
| Runtime Permissions | Location, Camera, Photo Library denied & granted | Bilingual rationale shown before prompt; denied location falls back to village centroid without blocking SOS or complaints |
| Emergency Intents | Call 112 & SOS SMS button | Opens Android Dialer (`tel:112`) and Messages (`sms:` with prefilled body) under user control |
| Offline Mode | Airplane mode / disconnected API | Offline banner shown; helplines, Fake Call, Cyber analyzer, cached schemes work; complaint saved to "Waiting to send" queue and syncs on reconnect; SOS falls back to SMS + retry |
| Native Session & Revocation | Login, token expiry, background/foreground resume, logout | Access token refreshes transparently; logout wipes `SecureStore` and cached user data |
| Cross-Client Shared Data | Isolated local API + test DB shared with web | Citizen registered on web logs in on Android; complaint filed on Android appears in web authority portal; staff SOS acknowledge updates Android via Socket.IO/polling |

> **Safety Rule**: Never run automated tests, SOS triggers, or SMS intents against production URLs or real emergency contacts. Use synthetic users and isolated local/staging databases only.

## 3. Executed Verification Record (2026-12-29)

- **TypeScript (`npm run typecheck`)**: Passed with 0 errors (`tsc --noEmit`).
- **Automated Jest Suites (`npm test -- --watchAll=false`)**: **9 / 9 suites passed, 27 / 27 tests passed**:
  - `constantsAndI18n.test.ts`: `shared/constants.json` parity + all 16 Hindi & English locale namespaces key-matched.
  - `emergencyCheck.test.ts`: Hindi/nukta/Hinglish/English strong & weak emergency phrase parity with `shared/emergencyCheck.js`.
  - `cyberAnalyzer.test.ts`: URL normalization, punycode/Unicode homographs, raw IP, `@` obfuscation, UPI QR warning, OTP/KYC scam patterns, bounded input length, disclaimer preserved.
  - `aerospaceMath.test.ts`: nadir footprint/GSD/spacing formulas, wind speed penalty, battery reserve feasibility, GeoJSON & CSV export validation.
  - `authSessionSecurity.test.ts`: `expo-secure-store` isolation (access token strictly in memory, never in AsyncStorage), concurrency-safe single-flight refresh mutex, full logout wipe of Keystore + profile + offline drafts.
  - `geoAndOffline.test.ts`: India bounding-box validation, Haversine distance, bilingual metric formatting.
  - `apiContract.test.ts`: OpenAPI error normalizer & synthetic dev-mock DTO contract checks.
  - `componentsAndUi.test.tsx` & `screensInteraction.test.tsx`: Accessible Button/Input/WelcomeScreen, Cyber Centre (verifies zero automatic `Linking.openURL` navigation), Fake Call (setup → incoming → answered), Aerospace simulation disclaimer & outputs.
- **Metro Android Bundle (`npx expo export --platform android`)**: Bundled 2,102 modules into Hermes bytecode `.hbc` (5.7 MB) with zero errors.
- **Native Android APK Build (`./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a --no-daemon`)**: **BUILD SUCCESSFUL** (517 Gradle tasks) with JDK 21, Android SDK Platform 37.0, Build Tools 37.0.0, and NDK 28.2.13676358.
  - Artifact: `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk` (87 MB, `com.surakshasetu.app`, `arm64-v8a`).
  - Binary manifest check (`aapt2 dump permissions`): Confirmed `SEND_SMS`, `CALL_PHONE`, and `RECORD_AUDIO` are **absent**; only least-privilege permissions (`CAMERA`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `VIBRATE`, `INTERNET`, `ACCESS_NETWORK_STATE`, Keystore biometric hooks) are declared.
- **Dependency Audit (`npm audit --omit=dev --audit-level=high`)**: 0 critical, 2 high (transitive `domutils` via `react-native-svg` CSS parser — untrusted SVG/CSS strings are never rendered), 5 moderate (`css-what` via `react-native-svg`, build-time `minimatch` via `@expo/fingerprint`). Tracked for upstream Expo/RN-SVG patch releases.
- **Physical Device / Emulator Scope**: No physical Android phone was attached via `adb` during this session, and interactive emulator UI smoke testing was not executed; physical-device verification (real GPS, camera/QR, Android Keystore persistence, OS SMS/dialer intents, offline airplane-mode recovery) is explicitly pending hardware testing before pilot rollout.
