# Suraksha Setu — Native Android Architecture

**Current baseline:** Integrated beta.6 production release and contract 1.1.0-expansion. See [shared architecture](../../../docs/architecture.md), [production outcome](../../../docs/production-cutover/outcome.md) and [Android installation](../README.md). Earlier development architecture descriptions remain historical.

## 1. System Boundary

Suraksha Setu uses **one backend, one database, one AI service, and one identity model**:

```
Android Native App (apps/mobile — React Native + Expo + TypeScript)
   ├── HTTPS JSON + Multipart ──▶ apps/api (/api/v1/*)
   └── Socket.IO (auth.token) ──▶ apps/api (/socket.io)
                                      ├── MongoDB (server only)
                                      ├── Cloudinary / Uploads (server only)
                                      └── apps/ai (internal key, server only)
```

`apps/mobile` never communicates directly with MongoDB, `apps/ai`, or third-party cloud secrets. Release builds enforce HTTPS-only endpoints and reject `localhost`, `127.0.0.1`, `10.0.2.2`, and RFC1918 LAN URLs at runtime and via literal `__DEV__` dead-code elimination (`src/config/env.ts`, `src/api/endpoints.ts`, `app/auth/login.tsx`).

## 2. Shared Source of Truth

- **Enums & reference data**: Imported directly from `../../shared/constants.json` via Metro `watchFolders` (`metro.config.js`), covering roles, complaint categories/statuses, SOS statuses, blood compatibility, helplines, scheme categories/documents, and Sahayak emergency keywords.
- **Visual Design Tokens**: Mirrors `docs/04_UI_UX_Design_Brief.md` and `apps/web/src/theme/tokens.css`:
  - Primary Navy `#003366` (`#00264D` dark, `#E8EEF6` tint)
  - Saffron Accent `#C2410C` (`#FFF4E5` tint)
  - SOS Emergency Red `#C62828` (`#FDECEC` tint) — reserved strictly for SOS/emergency/blood cues
  - Success Green `#0B6E0B`, Warning Amber `#B45309`, Text Ink `#1A1A1A` / `#4B5563`
  - Minimum touch targets: `48dp` (`56dp` for primary buttons and inputs)
  - User-controlled text scaling: `A-` (`0.89x`), `A` (`1.0x`), `A+` (`1.18x`) applied across typography components
  - Adaptive Dark Mode (`src/theme/tokens.ts`, `src/stores/preferences.ts`): persisted `system` / `light` / `dark` preference (`userInterfaceStyle: "automatic"`) exposing reactive `useThemeColors()` tokens (`#0B1220` dark canvas, `#141F33` dark cards, WCAG AA contrast, vivid SOS red preserved)
- **Bilingual i18n**: Hindi (`hi`) default + English (`en`) toggle available at all times. Reuses all 15 web locale namespaces plus mobile, Cyber Centre, SOC, and Aerospace namespaces.

## 3. Navigation & Screen Map (Expo Router)

Root `<Stack>` explicitly sets `presentation: "card"` as the default; only `sos/index`, `sos/[id]`, and `fake-call` use `presentation: "fullScreenModal"`. Transitions leaving a modal to a standard route use `router.replace`.

| Route | Screen ID | Access | Module / Purpose |
| --- | --- | --- | --- |
| `/welcome` | S-01 | Public | First-run Hindi/English language picker |
| `/tour` | S-01b | Public | 3-card picture tour with Read Aloud (`expo-speech`) |
| `/(tabs)/index` | S-02 | Public / Citizen | Home: greeting, guest auth buttons, active SOS banner, Big Red SOS card, module tiles, scheme doc reminders |
| `/(tabs)/schemes` | S-14 | Public | Government schemes catalog, search, category/level filters, offline cache |
| `/(tabs)/sos-tab` | S-06 trigger | Public / Citizen | Quick center-tab launcher to full-screen `/sos` |
| `/(tabs)/sahayak` | S-24 | Citizen | Sahayak bilingual hub: scheme Q&A, Panchayat letters, session list |
| `/(tabs)/profile` | S-27 | Public / Auth | Account profile, emergency contacts, saved schemes, blood donor, language/text size, native sessions (matched by `familyId`), staff MFA enrollment card, staff portal switch |
| `/auth/login`, `/auth/register`, `/auth/forgot`, `/auth/reset` | S-03–S-05b | Guest | Phone + password auth, `mfaCode` support (`401 MFA_REQUIRED`), quick citizen-only account switcher ("Who is using the phone?"), village picker, consent |
| `/sos`, `/sos/[id]`, `/sos/done`, `/sos/practice` | S-06–S-08, S-PRAC | Public (Guest) / Citizen | 5s countdown, GPS + accuracy/fallback, offline retry, user-initiated SMS/call/WhatsApp intents, live tracking link, Socket.IO/polling acknowledgement, "I am safe"; isolated `/sos/practice` 5-step simulation (zero API/SMS/Socket imports) |
| `/fake-call` | S-09 | Public (Offline) | Preset caller, delay, full-screen incoming ring + vibration, in-call screen + Hindi TTS voice line |
| `/emergency` | S-19–S-20 | Public (Offline helplines) | One-tap 112/108/100/101/1091/181/1098/1930 helplines + nearby curated services + native OSM map & GNSS accuracy |
| `/schemes/[slug]`, `/schemes/check`, `/schemes/results`, `/schemes/saved` | S-15–S-18 | Public / Citizen | Scheme detail + verification trust banner, document checklist, Read Aloud, WhatsApp share, eligibility wizard |
| `/complaints`, `/complaints/new`, `/complaints/success`, `/complaints/[id]` | S-10–S-13 | Citizen | Camera/gallery upload (resized ≤1280px), AI suggestion (`suggestion` DTO normalized) + manual fallback, nearby "Me too" duplicate hints, route preview, idempotent `clientRequestId` offline queue (with persisted `uploadId`), detail timeline, reopen |
| `/blood`, `/blood/donor` | S-21–S-23 | Citizen | Compatible blood donor search (masked phones, audited 10/day reveal) + donor consent/availability profile |
| `/sahayak/[sessionId]`, `/sahayak/letter` | S-25–S-26 | Citizen | Chat with client+server emergency keyword pre-check, `ChatSendResponse` incremental merge, scheme cards, A4 letter editor/printer (`expo-print`)/WhatsApp share |
| `/cyber` | C-01 | Public / Citizen | Cyber Suraksha Centre: URL/SMS/QR local bounded analyzer + consented `POST /cyber/analyze` & citizen `POST /cyber/feedback` + decode-only QR camera scanner + gallery QR decode (`ImagePicker` + native ML Kit `Camera.scanFromURLAsync`) + 1930/cybercrime.gov.in official guidance |
| `/safety-guides` | C-GUIDE | Public (Offline) | Offline Safety Knowledge Centre: 10 reviewed bilingual guides citing official `.gov.in`/`.nic.in`/`.org.in` portals, search, category filters, persisted bookmarks (`ss_mobile_safety_bookmarks_v1`), medical disclaimer |
| `/updates` | C-UPD | Public | GitHub Update Centre: SemVer check against official `Ritik0712-ai/suraksha_setu` Releases API, beta/stable channel toggle, asset host validation, manual + bounded 24h startup check (no silent installs) |
| `/contacts`, `/notifications`, `/info/about`, `/info/privacy` | S-28, S-29 | Auth / Public | Emergency contacts CRUD (max 5), notifications inbox, disclaimers; upgraded Privacy Centre with live permission status (`AppState` refresh), Android Settings link, storage/retention explanation, and safe cache cleanup (`src/utils/safeCache.ts`) |
| `/portal`, `/portal/complaints`, `/portal/complaint/[id]`, `/portal/sos`, `/portal/analytics`, `/portal/soc`, `/portal/aerospace` | A-01–A-06, S-SOC, A-AERO | Authority / Admin | Mobile staff operations: scoped KPIs, complaint workflow (valid next transitions only) + resolution photo + audited reveal, live SOS map + ack/close, analytics, admin-only SOC incidents + live `POST /security/integrity/verify`, Aerospace `/aerial/{plan,surveys,gnss,satellite}` + GeoJSON/CSV share |

## 4. Security, Session, Signing & Offline Policy

1. **Native Auth Lifecycle** (Codex contract `1.1.0-expansion`):
   - In-memory Zustand `accessToken` (15 min TTL).
   - `expo-secure-store` (Android Keystore) stores ONLY `refreshToken`, `familyId`, and `refreshExpiresAt`.
   - Concurrency-safe `refreshNativeSession()` mutex serializes parallel `401 TOKEN_EXPIRED` retries so rotated tokens are never reused by racing requests.
   - `POST /auth/native/logout` revokes the active device family; `POST /auth/logout-all` revokes all devices and wipes `SecureStore`, in-memory token, cached citizen profile/contacts, offline complaint queue, and React Query cache.
   - Staff accounts (`authority`/`admin`) support TOTP enrollment/confirmation and recovery codes via `/security/mfa/*`.
2. **Release Hardening & Signing**:
   - `src/config/env.ts` forces `useMocks = false` and rejects non-HTTPS/loopback/emulator/RFC1918 URLs in release builds.
   - `src/api/endpoints.ts` loads `mockAdapter` lazily only inside literal `__DEV__` branches; `app/auth/login.tsx` gates demo shortcuts behind literal `__DEV__`.
   - `app.config.ts` (`withReleaseSigning`) reads `SURAKSHA_UPLOAD_*` credentials strictly from user-local Gradle properties or environment variables and throws a `GradleException` if missing on release tasks (never falling back to `debug.keystore`). See [SIGNING_AND_RECOVERY.md](SIGNING_AND_RECOVERY.md).
   - `app.config.ts` also registers `withReleaseOptimizations` (persisting `reactNativeArchitectures=armeabi-v7a,arm64-v8a`, `android.enableMinifyInReleaseBuilds=true`, `android.enableShrinkResourcesInReleaseBuilds=true`, `expo.gif.enabled=false`, and `expo.useLegacyPackaging=false` in `android/gradle.properties`), `withAndroidShortcuts` (4 static bilingual long-press launcher shortcuts: SOS confirmation-only, Fake Call, Cyber Check, Emergency Directory), blocks `SYSTEM_ALERT_WINDOW` and `REQUEST_INSTALL_PACKAGES`, and applies `withR8KeepRules` (`expo.modules.haptics.arguments.**` enum classes).
   - `app/_layout.tsx` sets `refetchOnWindowFocus: false` on React Query to avoid redundant network traffic during foreground switches.
   - Versioning convention: `versionName` = semantic beta/release string (`1.0.0-beta.3`), `versionCode` = `MAJOR*10000 + MINOR*100 + PATCH` (`10003`).
3. **Offline Resilience**:
   - Helplines (`shared/constants.json`), Fake Call, Cyber local heuristic analyzer, and cached published schemes work completely offline.
   - Known citizens retain minimal SOS fallback metadata (name + emergency contacts, wiped on logout) so user-initiated SOS SMS and 112 calling work without network.
   - Offline complaint drafts are bound to `userId`, persist `idempotencyKey` (`clientRequestId`) and `uploadId`, and automatically synchronize on reconnect with zero duplicates.
4. **Maps Without Paid Keys or WebView**:
   - `NativeOsmMap` renders OpenStreetMap tiles natively with `react-native-svg` vector overlays (pins, GPS accuracy radius ring, SOS trail, Aerospace survey polygon and flight lines), falling back to a structured coordinate + accuracy card offline, with one-tap Android `geo:` / Google Maps directions intent.
