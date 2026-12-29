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
- **Physical Device Verification (`SM-S931B`, Android 17 / API 37, `arm64-v8a`, `1080×2340` @ `480 dpi` = `360dp` width, Development Mock Mode)**:
  - **Cold Start, Language Gate, Tour, & Persistence**: `/welcome` renders cleanly with dark status bar icons, Hindi/English buttons, stacked centered `112` button, and disclaimer; `/tour` steps cleanly with TTS Read Aloud (no crash); Home renders Big Red SOS above fold with live `HI` ↔ `EN` toggle; force-stop/relaunch persists English and skips `/welcome`.
  - **Edge-to-Edge & 360dp Text Scaling (`A-` / `A` / `A+`)**: Fixed dark-red/navy top inset behind status bar icons (`Screen.tsx`), explicit `<StatusBar>` contrast on light/dark screens (`welcome.tsx`, `tour.tsx`, `sos/index.tsx`, `fake-call.tsx`), and dynamic `useSafeAreaInsets().bottom` tab bar height/padding (`(tabs)/_layout.tsx`) so the Android gesture pill never overlaps the `SOS` label; verified legible at `A+` on 360dp width.
  - **SOS, GPS, OS Intents, & Emergency Directory**: Location permission grant activates live GNSS fix and native OpenStreetMap tiles with accuracy ring; 5s SOS countdown/cancel and active SOS verified; **Send SMS** opens Google Messages under user control (not sent); **Call 112** opens Android Dialer chooser under user control (not dialed); **I am safe** confirmation transitions cleanly to `/sos/done`; `/emergency` displays all 8 helplines and nearby services. (No device coordinates recorded.)
  - **Fake Call & Cyber Suraksha Centre**: Fake Call setup → incoming ring → answer → active call timer/TTS → end verified; Cyber Centre analyzes synthetic scam sample locally with disclaimer and 1930 guidance (zero auto-navigation); real rear camera opens cleanly in decode-only QR tab (`CameraView` errorCode `null`).
  - **Citizen Flows & Complaints**: Demo citizen login (`9800000001`), Schemes list/detail/saved/eligibility wizard (fixed bilingual `check.a.*` labels), Blood Donors (masked phone notice & donor consent profile), Sahayak hub & Panchayat letter form, Profile, Contacts, Notifications (fixed template keys), About, Privacy, and Complaints list/new (with nearby duplicate "Me too" card) verified with zero fatal/JS errors in PID-scoped `logcat`. Brief Wi-Fi/mobile-data toggle verified and immediately restored; offline complaint sync with live API remains covered by unit tests and pending backend mode.
  - **Staff Portal, SOC, & Aerospace**: Citizen logout preserves "Who is using the phone?" switcher on `/auth/login`; officer login (`9800000099`) lands on `/portal` with new header Profile icon button; verified `/portal/complaints`, `/portal/sos` (OSM map + fixed 360dp badge wrap), `/portal/analytics`, `/portal/soc` (hash-chain checkpoint + emergency availability rule), and `/portal/aerospace` (simulation disclaimer, fixed 360dp metric wrapping, GeoJSON/CSV share buttons, satellite indicators).
  - **Fixes Verified in Mock Walkthrough**: Status bar contrast & edge-to-edge safe-area insets; bottom tab bar gesture-pill clearance; all 36 mismatched/missing i18n keys + `mobile.mfaCode` + static `t()` resolution regression test; portal header Profile button; welcome `112` button wrapping; login greeting toast (`Namaste, <firstName>`); Portal Live SOS status badge clipping & label localization; notification `templateKey` normalization & status localization; Aerospace `MetricLine` 360dp wrapping; `useSegments`/`useSafeAreaInsets` Jest mocks.

## 4. Phase B–E Live Integration, Hardening & Standalone Release Verification (2026-12-29)

- **Phase B — Isolated Real Backend (`1.1.0-expansion`) & Cross-Client Integration (`code/e2e/stack.js` + `@suraksha/web` preview)**:
  - Stack: Express API (`127.0.0.1:5055`, contract `1.1`, all 4 flags `true`), Django AI (`127.0.0.1:8055`), `MongoMemoryReplSet`, and Web proxy (`127.0.0.1:4173`), wired to physical Galaxy S25 (`SM-S931B`) via `adb reverse tcp:5055` (no `10.0.2.2`).
  - **42 / 42 automated live flows verified**: `features 1.1`, jurisdictions (5), `auth/native/{register,login,refresh,sessions,revoke,logout}` (43-char rotation + `401` reuse block), AI classify (`201`, `civic_cnn_test`), complaint create (`SS-2026-000001`), idempotent `clientRequestId` replay (`sameId=true`) & `409` conflict, schemes (20, eligibility, save), donors (register, search, audited phone reveal), Sahayak (`mode=general`, `LLM_PROVIDER=fake`), Cyber API (`suspicious`, score `16`) + feedback, Web cookie login, Android→Web complaint & SOS visibility, Web `SUBMITTED→VERIFIED` update visible on Android, real Socket.IO `sos:new`/`sos:acknowledged`/`notification:new`, Authority `403` on `/security/incidents`, Admin SOC (3 incidents, ack, `POST /security/integrity/verify` `valid:true`), Aerial plan/save (cross-client visible on Web)/GNSS/satellite, and Staff MFA (`enroll`, RFC 6238 TOTP `confirm` returning 8 recovery codes & revoking sessions, `401 MFA_REQUIRED`, recovery-code login).
  - Live S25 UI walkthrough verified citizen login, Notification badge `3` (`SS-2026-000001 · VERIFIED`, `sos_acknowledged`), live Cyber server check (`SUSPICIOUS · score 16`), live Sahayak AI reply + emergency false-alarm bypass, Profile active native sessions (`This phone`), logout & citizen-only switcher, Admin login, Staff Portal SOC (`Verified 3 ledger entries · seq #3`), and Aerospace (`181828 m²`, `ΔNDVI: 0.111 · ΔNDWI: -0.050`). All background servers stopped after verification.
- **Phase C — Physical-Device Resilience (`SM-S931B`, Android 17 / API 37, synthetic data only)**:
  - **Cold restart**: `am force-stop` + relaunch silently restored citizen session via Android Keystore `/auth/native/refresh`.
  - **Permission denial & recovery**: Revoked `CAMERA`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` (`pm revoke --user 0`) → Cyber QR showed camera-denied recovery UI; re-granted (`pm grant --user 0`) → live `SurfaceView` `CameraView` + scan frame mounted cleanly. *(Physical lens aiming against an external printed QR target remains an optional manual QA check.)*
  - **Live GPS**: Verified GNSS fix with accuracy indicator (`±100 m`; exact coordinates redacted from logs/docs).
  - **Network interruption & idempotent offline queue**: Dropped `adb reverse tcp:5055` → submitted `OfflineQueueTest` → offline banner & `Waiting to send (offline) (1)` card shown → restored `tcp:5055` & relaunched → Keystore restored session and auto-synced once (`SS-2026-000002`, zero duplicates).
  - **Safe emergency intents**: `Call 112` opened Android `ResolverActivity` (not dialed); SOS `Send SMS` opened Google Messages for synthetic test contact (dismissed without sending, SOS resolved `200`).
  - **Device state & Logcat**: `wifi_on=1`, `mobile_data=1` preserved; PID-scoped `logcat` had zero fatal/JS/unhandled errors.
- **Phase D — Branding, Navigation & Security Hardening**:
  - Replaced default Expo wireframe assets (`splash-icon.png`, `icon.png`, `android-icon-foreground.png`) with 4× supersampled Suraksha Setu shield graphics.
  - Fixed modal presentation warning (`presentation: "card"` default in `app/_layout.tsx`, `router.replace("/contacts")` in `app/sos/[id].tsx`).
  - Gated demo login shortcuts & `mockAdapter` behind literal `__DEV__`, moved dev defaults to `src/config/devDefaults.ts`, enforced structural HTTPS-only endpoint validation in `src/config/env.ts`, and blocked `SYSTEM_ALERT_WINDOW` in `app.config.ts`.
  - Remediated mobile dependencies in `apps/mobile/package.json` (`overrides` only; root lockfile untouched): `npm audit --omit=dev` dropped from 7 advisories to **0 vulnerabilities** (`13` dev-only Jest/jsdom advisories remain outside the APK).
  - Automated regression: `npm run typecheck` (0 errors) and `npm test -- --watchAll=false` (**10 / 10 suites, 33 / 33 tests passed**).
- **Phase E — Signed Standalone Release APK & In-Place Upgrade Retention (`SM-S931B`)**:
  - Artifact: `apps/mobile/dist/suraksha-setu-v1.0.0-beta.1-android-signed.apk` (`com.surakshasetu.app`, `versionName=1.0.0-beta.1`, `versionCode=10001`, 60 MB, R8 + Hermes, `arm64-v8a` + `armeabi-v7a`, APK Signature Scheme v2).
  - Checksum (`shasum -a 256 -c`): **`OK`** (`59a1a640df94616e91008a173e9e472a1aca33f1acae875b6c917d37ee79a37d`).
  - Signing cert SHA-256: `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284` (externally stored PKCS12 keystore, never committed).
  - Binary permissions (`aapt2 dump permissions`): Zero `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, or `SYSTEM_ALERT_WINDOW`.
  - Hermes bundle `strings` scan: **`0` hits** across all 10 forbidden strings (`DemoPass123`, `9800000099`, `9800000001`, `mockAdapter`, `mock-citizen-001`, `SURAKSHA_UPLOAD`, `10.0.2.2`, `10.0.3.2`, `127.0.0.1`, `localhost:5000`); production HTTPS host count `1`.
  - **Standalone Launch & Upgrade Retention (`10000 → 10001`, Metro OFF, `adb reverse` empty)**: Uninstalled debug APK → installed `1.0.0-beta.0` (`versionCode=10000`, `firstInstallTime=2026-12-29 19:58:31`) → selected **English**, skipped tour, set **`A+` (Larger text)** on Profile → upgraded in place via `adb install -r` to `1.0.0-beta.1` (`versionCode=10001`, same `firstInstallTime=2026-12-29 19:58:31`, newer `lastUpdateTime=2026-12-29 19:59:46`).
  - Confirmed standalone cold launch **skipped `/welcome`**, retained **English** and **`A+`** text scale, displayed **zero demo login shortcuts** on `/auth/login`, rendered all 8 offline **Emergency numbers**, ran purely local **Cyber Centre** synthetic scam check (`95%`, `sbi-kyc-verify-update.xyz`, zero auto-navigation), opened **Fake call** preset screen, opened **Guest SOS** safely (without posting SOS or dialing), and fetched real published schemes read-only (`GET /schemes` → `Mukhyamantri Laadli Behna Yojana`) from live Render HTTPS.
  - PID-scoped Logcat (`PID=31423`): **Zero** `FATAL EXCEPTION`, `AndroidRuntime`, uncaught `ReactNativeJS`, or `fullScreenModal` warnings (`wifi_on=1`, `mobile_data=1`). Minor non-blocking `ExpoModulesV2` R8 enum warnings (3 obfuscated enums) noted for a future keep-rule pass.
  - Temporary `suraksha-setu-v1.0.0-beta.0-upgrade-test.apk` deleted after test.
  - **Read-only Production Check**: Live Render (`suraksha-setu-api-jrcl.onrender.com`) currently reports `1.0-baseline` (`GET /api/v1/features` → `404`), so Codex's `1.1.0-expansion` backend rollout with `EXPANSION_ENABLED=1` is required before public beta publication.

## 5. M7 Verification Record (`v1.0.0-beta.2`, 2026-12-29)

- **Automated Checks & Dependency Audit**:
  - `npm run typecheck`: **0 errors** (`tsc --noEmit`).
  - `npm test -- --watchAll=false`: **14 / 14 suites passed, 46 / 46 tests passed** (added `githubUpdates.test.ts`, `practiceSos.test.tsx`, `safetyGuidesAndPrivacy.test.tsx`, and `themeAndShortcuts.test.tsx`).
  - `npm audit` and `npm audit --omit=dev`: **`found 0 vulnerabilities`** across all mobile packages (scoped `apps/mobile/package.json` overrides only; root lockfile untouched).
- **Signed Release Artifact & Static Security Checks**:
  - Artifact: `apps/mobile/dist/suraksha-setu-v1.0.0-beta.2-android-signed.apk` (`com.surakshasetu.app`, `versionName=1.0.0-beta.2`, `versionCode=10002`, 118 MB universal ABIs, Hermes + R8).
  - Checksum (`shasum -a 256 -c`): **`OK`** (`ce9d06100a56345c046e3409d8f67c277516cc59f414ed2b06f666f907f05465`).
  - Signature (`apksigner verify --verbose --print-certs`): APK Signature Scheme v2 verified; identical RSA 2048 certificate SHA-256 (`f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`).
  - Permissions (`aapt2 dump permissions`): Zero `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, or `REQUEST_INSTALL_PACKAGES`.
  - Hermes bundle `strings` scan: **`0` hits** across all 10 forbidden strings (`DemoPass123`, `9800000099`, `9800000001`, `mockAdapter`, `mock-citizen-001`, `SURAKSHA_UPLOAD`, `10.0.2.2`, `10.0.3.2`, `127.0.0.1`, `localhost:5000`); production HTTPS host count `1`.
- **Physical Samsung Galaxy S25 (`SM-S931B`, Android 17 / API 37) Standalone Verification** (Metro OFF, `adb reverse` empty):
  - **In-place upgrade (`10001 → 10002`)**: `firstInstallTime=2026-12-29 19:58:31` preserved identically; `lastUpdateTime=2026-12-29 22:22:08`; skipped `/welcome` and retained **English** and **`A+`**.
  - **Cold start (`am start -W`, `LaunchState: COLD`)**: Run 1 **`TotalTime: 379 ms` (`WaitTime: 381 ms`)**; Run 2 **`TotalTime: 397 ms` (`WaitTime: 401 ms`)**.
  - **Memory (`dumpsys meminfo com.surakshasetu.app`)**: **`TOTAL PSS: 166,538 KB` (~162.6 MB)** (`Java Heap: 24,512 KB`, `Native Heap: 38,540 KB`, `Code: 24,656 KB`, `Graphics: 51,364 KB`, `Stack: 1,212 KB`, `Private Other: 16,348 KB`, `System: 9,906 KB`; `RSS: 278,300 KB`).
  - **Android Launcher Shortcuts (`dumpsys shortcut`)**: All 4 static bilingual shortcuts registered with vector icons (`rank=0` `shortcut_sos`, `rank=1` `shortcut_fake_call`, `rank=2` `shortcut_cyber`, `rank=3` `shortcut_emergency`). Safe deep links (`surakshasetu://sos` confirmation-only with zero auto-trigger, `fake-call`, `emergency`, `safety-guides`, `updates`, `info/privacy`, `cyber`) verified.
  - **Emergency Practice Mode**: Verified persistent `SIMULATION MODE` banner, countdown → Step 3 synthetic preview (`Meera Devi`, `Mahodiya Village Centre ±25 m`) → Step 4 `Acknowledged (Simulation Example)` → Step 5 `I am safe (Practice)`, zero real GPS/SMS/API traffic.
  - **Offline Safety Knowledge Centre**: Verified `10 guides`, `Works 100% offline`, medical disclaimer, search `"UPI"` filtering to 2 guides, and bookmarking `UPI PIN, OTP & QR Code Safety Rules`.
  - **GitHub Update Centre**: Bounded 24h startup check executed cleanly (`Last checked: 29/12/2026, 10:22:10 pm`), displayed `v1.0.0-beta.2 (10002)` and `No releases yet` (`No official release has been published on GitHub yet.`).
  - **Privacy Centre & Safe Cache Cleanup**: Live statuses (`Camera: Not asked`, `Location (GPS): Allowed`, `Photos / Gallery: Allowed`), `Open Settings` link, protected summary (`0 pending complaints · Pending SOS: No · Signed in: No`); confirmed clear reduced regenerable cache from **`559 B (2 items)` → `0 B (0 items)`** while retaining theme, language, text size, and bookmarks.
  - **Dark Mode & Persistence**: Switched Appearance to `Dark` (`#0B1220` background, `#141F33` cards, WCAG AA contrast, bold red SOS preserved); force-stop + cold restart retained Dark Mode, English, and `A+`.
  - **Native ML Kit On-Device QR Decoding**: Decoded a synthetic CoreImage QR PNG (`http://sbi-kyc-verify-update.xyz/otp?id=1234`) via the Android photo picker and `Camera.scanFromURLAsync` with Camera permission **OFF**; displayed decoded payload without auto-opening and ran `Check safely (no link opened)` → `Suspicious indicators found` (`Confidence: 95% (Local bounded analyzer)`). Temporary test image folder removed and media store rescanned.
  - **Logcat & Device Hygiene**: PID-scoped Logcat had zero `FATAL EXCEPTION`, `AndroidRuntime`, uncaught `ReactNativeJS`, or `fullScreenModal` warnings (`wifi_on=1`, `mobile_data=1`). Non-blocking `ExpoModulesV2` startup warnings remain due to upstream `expo-haptics` Kotlin enums not implementing `Enumerable` (de-obfuscated to `NotificationType`, `ImpactStyle`, `HapticType` with enum entries preserved).

## 6. Release Optimization Verification (`v1.0.0-beta.3`, 2026-12-30)

- **Clean Jest Exit & Automated Checks**:
  - `npm run typecheck`: **0 errors** (`tsc --noEmit`).
  - `npm test -- --watchAll=false`: **14 / 14 suites passed, 46 / 46 tests passed** (`9.485 s`, exit `0`, **zero** open-handle / force-exit warnings).
  - `./node_modules/.bin/jest --watchAll=false --runInBand --detectOpenHandles --openHandlesTimeout=1000`: **14 / 14 suites passed, 46 / 46 tests passed** (`7.856 s`, exit `0`, **zero** open handles).
  - `npm audit` and `npm audit --omit=dev`: **`found 0 vulnerabilities`** across all mobile packages.
- **Optimized Signed APK & Static Security Verification**:
  - Artifact: `apps/mobile/dist/suraksha-setu-v1.0.0-beta.3-android-signed.apk` (`com.surakshasetu.app`, `versionName=1.0.0-beta.3`, `versionCode=10003`, **`58.63 MB` / `61,481,053` bytes** — down **`50.4%`** from `118.28 MB` in `beta.2`).
  - ABI breakdown (`lib/` = `45.58 MB`): **`arm64-v8a` (`27.03 MB`)** and **`armeabi-v7a` (`18.55 MB`)** only; **zero `x86` / `x86_64`** (`native-code: 'arm64-v8a' 'armeabi-v7a'`). `assets/` = `5.40 MB`, `(root)` = `4.63 MB`, `res/` = `2.34 MB` (R8 minify + `enableShrinkResourcesInReleaseBuilds=true` + `expo.gif.enabled=false` + `expo.useLegacyPackaging=false`).
  - Checksum (`shasum -a 256 -c`): **`OK`** (`3015b19acc1174096376c55c48c3ad0d0e5ac606b0966f01945eb6a78d99949b`).
  - Signature (`apksigner verify --verbose --print-certs`): APK Signature Scheme v2 verified; identical RSA 2048 certificate SHA-256 (`f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`), SHA-1 (`aa467f6810e4a1650da4355bb5dc0d64c1ef9f64`).
  - Permissions (`aapt2 dump permissions`): Zero `SEND_SMS`, `CALL_PHONE`, `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, or `REQUEST_INSTALL_PACKAGES`.
  - Hermes bundle scan: **`0` hits** across all 10 forbidden dev/mock/loopback/secret strings; production HTTPS host count `1`.
- **Physical Samsung Galaxy S25 (`SM-S931B`, Android 17 / API 37, Metro OFF, no `adb reverse`)**:
  - **In-place upgrade (`10002 → 10003`)**: `firstInstallTime=2026-12-29 19:58:31` preserved identically; `lastUpdateTime=2026-12-30 03:50:01`; skipped `/welcome`, retained **English**, **`A+`**, **Dark Mode**, and **`Saved (1)`** safety-guide bookmark.
  - **Cold start (unlocked, `LaunchState: COLD`)**: Run 1 **`TotalTime: 276 ms` (`WaitTime: 277 ms`)**; Run 2 **`TotalTime: 250 ms` (`WaitTime: 253 ms`)**.
  - **Memory (`dumpsys meminfo com.surakshasetu.app`)**: **`TOTAL PSS: 157,052 KB` (~`153.4 MB`)**, **`TOTAL RSS: 275,152 KB`**.
  - **Static Shortcuts (`dumpsys shortcut` under `shrinkResources=true`)**: All 4 static shortcuts registered with intact labels and vector drawables (`shortcut_sos` `rank=0`, `shortcut_fake_call` `rank=1`, `shortcut_cyber` `rank=2`, `shortcut_emergency` `rank=3`).
  - **Critical Deep Links**: Verified `surakshasetu://sos` (guest/confirmation only, zero auto-trigger), `sos/practice` (`SIMULATION MODE`), `safety-guides` (`10 guides`, `Saved (1)`), `updates` (`v1.0.0-beta.3 (10003)`), `info/privacy` (live permissions), and `emergency` (8 offline helplines).
  - **Real Physical Camera QR Scan**: Displayed a CoreImage-generated `800×800` synthetic phishing QR (`http://sbi-kyc-verify-update.xyz/otp?id=1234`) externally on the MacBook screen; live Galaxy S25 rear camera (`CameraId-0`, `CAMERA_STATE_OPEN → CAMERA_STATE_ACTIVE`) decoded the payload in ~1 second, displayed **`Decoded QR payload (not opened)`** with zero auto-navigation (`topResumedActivity=com.surakshasetu.app/.MainActivity`), and **`Check safely (no link opened)`** returned **`Suspicious indicators found`** (`Confidence: 95% (Local bounded analyzer (works offline))`, `sbi-kyc-verify-update.xyz`).
  - **Logcat & Connectivity**: Zero `FATAL EXCEPTION`, `AndroidRuntime`, uncaught `ReactNativeJS`, or missing-resource errors (`wifi_on=1`, `mobile_data=1`). Reviewed benign startup notices: upstream `expo-haptics@58.0.8` / `ExpoModulesV2` non-`Enumerable` enums, Fabric `ViewManagerPropertyUpdater`, intentional `enableOnBackInvokedCallback="false"`, and vendor Qualcomm/Samsung lines (`Adreno-AppProfiles`, `libpenguin.so`).
