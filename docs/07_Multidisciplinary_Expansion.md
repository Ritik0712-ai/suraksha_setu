# Multidisciplinary expansion

Approved 29 December 2026. Baseline `7bddbe5` (web, API, AI). The expansion is developed on `feat/multidisciplinary-expansion` with isolated synthetic test data. Main and production are release-gated.

| ID | Discipline | Deliverable |
| --- | --- | --- |
| W1-A | CS Core architecture | Versioned shared contract, native device authentication, backwards-compatible sessions, dependency remediation |
| W1-P | Cybersecurity 3 | Threat model, protected data, MFA, evidence provenance and audit integrity |
| W2-C | Cybersecurity 1 | Bilingual cyber analysis of links, messages and QR, education and evaluation |
| W3-S | Cybersecurity 2 | Redacted SOC events, detection, incidents, scope, synthetic scenarios |
| W4-A | Aerospace | Metric survey plans and exports, observations, satellite sample/authorized data, GNSS uncertainty |
| W5-C | CS Core algorithms | Duplicate hints, priority, safe offline idempotency and verified service distance, evaluated analytics |
| W6-I | All | Regression, accessibility, synthetic staging demos, mobile integration and release gates |

The six contributors can independently demonstrate their domain with design decisions, tests and quantitative evidence. The second CS Core contributor owns the classifier/Sahayak and algorithms. The mobile app is owned by AntiGravity. Reuse one identity and database, with no direct mobile access to the AI service or database.

## Threat model and acceptance

Assets: identity and credentials, contact details, SOS and complaint coordinates, evidence, staff sessions, audit and security events. Trust boundaries: browser/native client → API; API → MongoDB/storage/email; API → AI; public tracking token → limited active SOS view. Treat user inputs, forwarded messages, QR payloads, uploaded files, and externally supplied imagery metadata as untrusted. Scope every staff query and mutation by role/jurisdiction. Authenticate native devices using rotating opaque refresh credentials in OS-backed secure storage; access tokens remain in memory. Never log raw secrets, QR/message/URL bodies or coordinates. Field encryption must use versioned AEAD keys, separate from JWT/refresh secrets; preserve search/routing fields and plan gradual migration and key rotation. Evidence hashes attest to bytes received, not authenticity or scene truth. Audit verification requires independent trusted checkpoints, and retention must preserve those checkpoints. MFA enrollment and recovery must be verified before enforcement for staff.

Do not fetch arbitrary suspect URLs, claim a link is safe, automatically transmit fraud reports, block legitimate SOS solely on scores, or execute real flights. Plans and satellite analysis quantify assumptions and uncertainty and distinguish samples from live observations. Production data, real emergency delivery and secrets are excluded from tests. Preserve existing Hindi/English UX, privacy and free hosting constraints. See [feature-status](feature-status.md), [mobile integration](mobile-integration.md) and [API contract](api-contract.openapi.yaml).
