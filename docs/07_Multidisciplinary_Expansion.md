# Multidisciplinary expansion

**Current status (beta.6):** The approved work packages are integrated and production verified, except the separately deferred seven-class CNN classifier and staff MFA enforcement pending enrollment. The original approval/scope below is preserved for academic traceability. See [production outcome](production-cutover/outcome.md) for live flags, provider verification and remaining milestones.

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

## Operational configuration, verification and rollback

Set `EXPANSION_ENABLED=1` in a synthetic staging environment only. `DATA_ENCRYPTION_KEYS` is a JSON keyring of version → 64 hexadecimal characters, `DATA_ENCRYPTION_ACTIVE_KEY` selects the write key. Keep old key versions for reads; rotate by adding a key and making it active before migrating records. The implementation encrypts staff TOTP secrets and optional, non-searchable on-behalf complaint phone numbers, preserving legacy plaintext reads and masked view. Phone, email, jurisdiction and coordinates used by directory, identity or geospatial search retain existing access controls. The isolated migration helper `complaintPhonePatch` produces reversible encrypt/decrypt patches; test in a restored sandbox, validate counts and keep old keys before any real migration. Never blindly roll back encrypted data to an older binary without reverse migration.

MFA enrollment uses a verified TOTP code and returns eight recovery credentials once. Enable `STAFF_MFA_REQUIRED` only after staff have enrolled and their old sessions have been revoked. The optional `AUDIT_INTEGRITY_KEY` is independent of the keyring. Audit entries marked as expected are checked for unlinked ledger records; retain trusted checkpoints outside the database. A missing legacy/retained audit is explicitly reported as an integrity gap, not silently validated. The app exposes no mutation of ledger entries. Production DB roles must restrict those collection writes and prevent privileged deletion. Ledger verification depends on the key and checkpoints remaining trusted; neither HMAC nor image hash proves an event or photo authentic. Rotate audit keys only with a deliberate checkpoint and chain version migration.

Evidence records distinguish original uploaded bytes from the stored transformed bytes. Storage retrieval is restricted to configured delivery hosts or local/memory file IDs. Existing photos without hashes remain available but unverifiable. Image uploads must be authorized; satellite imagery import uses user-provided aligned reflectance samples with explicit source and date. Synthetic examples do not measure real vegetation or water changes. Survey samples expire via retention; plans include a camera/flat-ground idealization, east-west flight lines, wind model, connector and transit allowance. Neither terrain clearance, obstacles, actual endurance nor permission is verified.

Release prerequisites: run full repository regression on isolated MongoDB; run dependency audits; confirm real-device Android storage, permissions, session refresh, upload and cross-client identity; review Hindi translations; test feature flags and data migrations/rollback in staging. Roll back by disabling expansion first and applying the reviewed reverse migration for encrypted fields before deploying old code. No production deploy, real messages, external fraud submission or flight is authorized by the repository work. Consult the progress tracker for exact test results.
