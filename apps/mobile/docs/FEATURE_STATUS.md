# Mobile Feature Status & Contract Coordination Tracker

- **Branch**: `feat/android-mobile` (separate git worktree `code-mobile/`)
- **Synced Backend Contract**: `1.1` (reconciled against Codex `feat/multidisciplinary-expansion`: `GET /api/v1/features`, `/auth/native/*`, `/cyber/*`, `/security/*`, `/aerial/*`)
- **Base Commit**: `7bddbe5f63dc2c1b7738775e703b7f73c993fc3d`

## Milestone Status

| Milestone | Scope | Status | Notes / Verification |
| --- | --- | --- | --- |
| **M0** | Architecture, bilingual design system, Expo Router navigation, typed client + dev mock adapter, config, docs, public screens & Home | Completed | Standalone `apps/mobile` (`package.json` + `package-lock.json`); zero edits to root lockfile or web/api/ai |
| **M1** | Public schemes/eligibility, emergency directories, language, auth (login/register/forgot/reset + staff MFA field), native session storage/rotation/revocation, profile & contacts | Completed | Aligned to Codex `/auth/native/*` + `mfaCode` (`1.1`); Android Keystore `expo-secure-store` & concurrency-safe refresh mutex unit-tested |
| **M2** | Women's safety SOS: 5s countdown/cancel, GPS accuracy & village fallback, offline retry, user-initiated SMS/call/WhatsApp intents, Socket.IO/polling ack, safe resolution, fake call | Completed | Strict user-gesture SMS/call (no `SEND_SMS`/`CALL_PHONE` permissions); synthetic contacts only |
| **M3** | Civic complaints (camera/gallery, resize ≤1280px, AI classify + fallback, nearby "Me too", offline queue, detail/reopen), saved schemes, blood donor search/masking/reveal, Sahayak chat + emergency check + A4 printable letters | Completed | Reuses `shared/constants.json` & exact `shared/emergencyCheck.js` rules |
| **M4** | Cyber Suraksha Centre (URL/SMS/QR local+API analysis, decode-only QR scanner, awareness & 1930 guidance), duplicate hints, GNSS accuracy display | Completed | Local bounded safety engine works offline and never auto-opens links; wired to `/cyber/analyze` & `/cyber/feedback` behind `EXPO_PUBLIC_FF_CYBER_API` |
| **M5** | Mobile Staff/Authority/Admin portal: overview KPIs, scoped complaints & evidence/resolution photo, live SOS map/ack/close, analytics, SOC dashboard, Aerospace survey & satellite/GNSS viewer | Completed | Wired to Codex `/security/incidents`, `/security/integrity/verify`, `/aerial/plan`, `/aerial/surveys`, `/aerial/gnss` behind feature flags; desktop-heavy bulk CSV/scheme rule authoring documented as web-preferred |
| **M6** | Automated unit/component/contract tests, Metro bundle export, native Android prebuild & debug APK build, rollout/rollback docs | Completed (Build & Automated Verified; Physical Device Smoke Pending Hardware) | `tsc --noEmit` (0 errors), 9 Jest suites / 27 tests passing, Metro Android Hermes bundle (2,102 modules), native `app-debug.apk` (87 MB, `arm64-v8a`) built cleanly & permissions verified via `aapt2`; physical Android device smoke remains to be run on connected hardware |

## Contract Alignment Summary with Codex (`feat/multidisciplinary-expansion`)

| ID | Topic | Contract v1.1 Endpoint | Status |
| --- | --- | --- | --- |
| **CR-01** | Native device sessions & rotation | `POST /auth/native/{register,login,refresh,logout}`, `GET /auth/native/sessions`, `DELETE /auth/native/sessions/:familyId`, `PUT /auth/native/password` | Aligned in `src/api/client.ts` & `src/api/endpoints.ts` (`EXPO_PUBLIC_FF_NATIVE_AUTH`) |
| **CR-02** | Privileged MFA on staff login | Optional `mfaCode` on login body; `GET/POST /security/mfa/*` | Aligned in `app/auth/login.tsx` & `authApi.login` |
| **CR-03** | Feature discovery | `GET /api/v1/features` (`contractVersion: "1.1"`) | Aligned via `featuresApi.get()` |
| **CR-04** | Cyber Suraksha Centre | `POST /cyber/analyze` (`{ kind, text }`), `POST /cyber/feedback` | Aligned in `cyberApi` (`EXPO_PUBLIC_FF_CYBER_API`) + offline local engine |
| **CR-05** | SOC Dashboard & Audit Integrity | `GET /security/incidents`, `PATCH /security/incidents/:id`, `POST /security/integrity/verify` | Aligned in `portalApi` (`EXPO_PUBLIC_FF_SOC_API`) |
| **CR-06** | Aerial Infrastructure Monitoring | `POST /aerial/plan`, `GET/POST /aerial/surveys`, `POST /aerial/gnss`, `POST /aerial/satellite` | Aligned in `aerialApi` (`EXPO_PUBLIC_FF_AEROSPACE_API`) + local metric simulation preview |
| **CR-07** | Complaint Idempotency Key | `Idempotency-Key` header on `POST /complaints` | Sent automatically per complaint draft via `expo-crypto` UUID |

## Deferred Desktop-Only Workflows (M5 Scope Note)

Full bulk CSV emergency-directory editing, multi-rule JSON scheme eligibility rule authoring, and full jurisdiction tree restructuring remain optimized for the desktop web portal (`apps/web/portal/admin/*`). Mobile staff portal delivers operational parity for field officers and admins: Overview KPIs, scoped complaint triage/status/notes/resolution photo/audited phone reveal, Live SOS map/acknowledge/close/phone reveal, Analytics, SOC alerts/incidents/audit integrity, and Aerospace survey review/export.
