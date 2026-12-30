# Android staff/MFA and cross-client acceptance

AntiGravity completed focused physical Galaxy S25 staff checks in [release evidence](../../apps/mobile/docs/RELEASE_NOTES.md), committed at `496975a883d257813c44f1c11c5543ff2b166b2a`. Signed staging beta.4, runtime source `9eecac0`, API contract 1.1.0-expansion. The owner asked AntiGravity to retain device control; no device action or concurrent staff login was performed in this preparation.

| Case | Evidence |
| --- | --- |
| Authority MFA and scope | PASS — missing TOTP rejected, live TOTP accepted, SOC deep link denied for authority. |
| Admin portal and audit | PASS — overview, live SOC ledger, incident acknowledgement, aerospace plan, saved survey, GNSS and satellite sample. |
| Cross-client status | PASS — browser cookie-auth channel created a synthetic complaint; S25 verified it; web channel observed the change and rejected it with a reason; mobile reflected rejection. Browser HTML shell was SSO-protected, so cross-client comparison used its cookie-auth API contract. |
| Synthetic SOS | PASS — zero emergency contacts and external alerts, live acknowledgement and resolution. |
| Admin MFA and session revocation | PASS — enrolled, reauthenticated via TOTP, and signed out all devices. |
| Device cleanup and production APK upgrade | PASS — safe-cache cleanup, guest isolation, in-place restore to signed production beta.4 and standalone launch. |

AntiGravity reported three mobile follow-ups. Keep the server's validated API contract unchanged and address these in the Android development track:

1. **Functional**: the mobile rejection action must collect and send the required `rejection: { code, text }` payload. Current mobile rejection returns HTTP 400. Retest the actual Android rejection path and web synchronization.
2. **MFA recovery**: preserve the single-use recovery codes on screen until staff have acknowledged saving them, then clear them and finish the required sign-out/reauthentication. Current UI signs the user out before they can read the codes. Treat this as an operational recovery gate before requiring staff MFA. Retest enrollment, recovery-code visibility, single use and logout using isolated credentials.
3. **Accessibility**: wrap/shrink the MFA badge at A+ text scaling and verify both languages.

The completed broad physical acceptance does not need repetition. After the Android fixes, return the successor commit and focused case evidence for integration and rebuild/sign a higher-versionCode candidate if mobile runtime changes. The synthetic admin is now enrolled; do not reuse the original temporary TOTP material or reset its MFA unexpectedly. Any fresh test credential creation/reset must be coordinated with AntiGravity. Never log or commit secrets.
