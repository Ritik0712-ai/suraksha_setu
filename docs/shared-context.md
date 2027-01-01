# Shared engineering handoff | current production release

This is the common source of truth for Codex and AntiGravity following the owner-authorized production beta.6 release. The SSD project root also carries SURAKSHA_SETU_SHARED_CONTEXT.md, ANTIGRAVITY_ANDROID_PROMPT.md and CODEX_WEB_BACKEND_PROMPT.md. Earlier work packages are historical after the integrated release.

## Verified production state

- GitHub [main](https://github.com/Ritik0712-ai/suraksha_setu/tree/main) and [integration/coordinated-release](https://github.com/Ritik0712-ai/suraksha_setu/tree/integration/coordinated-release) contain both reviewed [PR #16](https://github.com/Ritik0712-ai/suraksha_setu/pull/16) and [PR #17](https://github.com/Ritik0712-ai/suraksha_setu/pull/17). Runtime release tag `v1.0.0-beta.6` is `4462b72` and production evidence commit `b1f4f9a` is the preceding deployed source. Documentation updates can advance main without modifying runtime source.
- Website https://suraksha-setu-zeta.vercel.app · REST root `https://suraksha-setu-api-jrcl.onrender.com/api/v1` ([health check](https://suraksha-setu-api-jrcl.onrender.com/api/v1/health)) · AI health https://suraksha-setu-ai.onrender.com/health.
- API and Android contract `1.1.0-expansion`; production features response contractVersion `1.1` and nativeAuth, cyberCentre, securityOperations, aerialMonitoring all true.
- [Signed Android release](https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.6) is public prerelease. Version name 1.0.0-beta.6, code 10006. APK SHA-256 `310a401cae1039b0b80eada8da64f8910b5bbfac8632f2f3f339af404cbbf0aa`. Signing certificate SHA-256 `f913f4a1aa3fb18ab11f1d2a0124077cfa76bd9b72b365e81105f472470f2284`.
- Native citizen/staff recovery MFA, S25 standalone upgrade, Cloudinary evidence and cross-client complaint status verified. Android branch `feat/android-mobile` at `933b5fc` and staff acceptance branch `fix/android-staff-acceptance` at `95c114a` are historical merged contributions. Start future work from current main, with separate branches and a scoped PR; preserve signing identity and increment version code for a subsequent release.
- 716 functional tests passed; production data protections, scoped database identities, restricted network, restore and trusted audit checkpoint verified. Manual category selection is the approved beta behavior. Sahayak genuine Gemini inference succeeded independently of CNN.
- No application changes, deployment configuration changes, production migrations or APK publication are authorized for the documentation update. Future production changes need owner review. Use synthetic data for screenshots and tests; no real emergency triggers or paid services.

## Remaining milestones

| Milestone | Owner / dependency |
| --- | --- |
| Licensed, individually verified seven-class dataset, leakage safeguards, held-out evaluation, TFLite compatibility and genuine model card | CS Core AI/Codex; Android integrates only after qualified contract and owner-approved enablement |
| Existing staff enrollment, session revocation and eventual MFA enforcement | Owner/staff onboarding, backend controls and Android acceptance |
| Official Pillow fixed release when available; keep scanner visible and verify genuine deployed patch until then | Codex |
| Root development-only advisories and audit canonical UTC portability | Codex; scoped focused regression |
| Field confirmation of local directory, scheme and routing information; genuine imagery if authorized | Team and community stakeholders |
| Keep the captured Android gallery current after future releases | Joint; beta.6 S25 screenshot gallery captured using an isolated demonstration build |
| Future beta release | Joint reviewed source, versionCode >10006, established signature, isolated integration, production authorization and GitHub Releases |

Read [production cutover](production-cutover/outcome.md), [API contract](api-contract.openapi.yaml), [mobile integration](mobile-integration.md), [feature tracker](feature-status.md), [Android release notes](../apps/mobile/docs/RELEASE_NOTES.md), and the [visual tour](visual-tour.md). This release record supersedes the earlier HOLD/PENDING entries.
