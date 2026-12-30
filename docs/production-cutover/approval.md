# Production cutover approval packet

Status: HOLD. These are proposed changes for owner approval. The existing production deployment, database contents, runtime users and network rules have not been changed by this preparation. The earlier explicitly approved backup identity and encrypted recovery remain in place.

## Exact Atlas permissions

Create the two custom roles using the adjacent Atlas API payloads [API runtime](api-runtime-role.json) and [AI runtime](ai-runtime-role.json). The roles have no inherited roles and target only database `suraksha_setu`. Create new SCRAM identities rather than changing credentials used by the live deployment.

| Proposed identity | Role | Cluster restriction |
| --- | --- | --- |
| `app-v1` | `surakshaProdAppV1` at admin | Cluster0 |
| `ai-ro-v1` | `surakshaProdAiV1` at admin | Cluster0 |
| `release-maintenance` | `readWrite` and `dbAdmin`, both on suraksha_setu, temporary six-hour access | Cluster0 |
| Existing `backup-ro` | Existing `read` on suraksha_setu | Cluster0 |

The API role allows FIND/INSERT on exactly 24 application collections; UPDATE on 20 and REMOVE on 11. Audit logs and integrity entries are append-only. Complaint, SOS, survey and audit deletion remain excluded while retention is disabled. The AI role allows FIND only on schemes. Maintenance manages indexes and migrations separately; runtime identities have no administrative DDL rights. A local isolated synthetic MongoDB replica-set rehearsal verified all 24 collection privileges and their denied update/delete operations, cross-database and runtime DDL denials, AI schemes-only reads, backup read-only, maintenance scoped DDL and the actual audit transaction/checkpoint. Atlas role creation and hosted validation must occur in the approved window.

## Network and backup continuity

Both production Render services' dashboard Connect panels currently list Singapore outbound ranges **74.220.52.0/24** and **74.220.60.0/24**. Add these before removing the existing `0.0.0.0/0` access entry. These are shared Render regional ranges. Confirm the candidate API and AI can connect using their new identities. See [Render outbound ranges](https://render.com/docs/outbound-ip-addresses) and [Atlas access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

The successful [encrypted backup and restore run](https://github.com/Ritik0712-ai/suraksha_setu/actions/runs/52788998672) used the currently permissive network. Ordinary GitHub-hosted runners have changing egress. Preserve backup availability while closing public database access.

Preferred unattended option, demonstrated in isolated staging and subject to specific production approval:

1. Create a project-scoped Atlas service account with `GROUP_NETWORK_ACCESS_MANAGER` only, no database roles. Confirm existing organization API access policy permits the control-plane calls without relaxing it.
2. The isolated hosted backup and expiry drills passed. Determine and validate the runner's actual IPv4, create only that /32 with a unique run ID comment and expiration of at most 60 minutes, and poll for ACTIVE before connecting. Refuse nonpublic or invalid addresses and refuse to overwrite pre-existing entries.
3. Run the database-scoped encrypted dump with existing backup secrets. Verify the artifact and failure behavior. In cleanup remove only the originating run's matching entry; expiration covers cancellation. Verify success and expiration, including a failure drill.
4. During the approved cutover, create a separate production service account with only Project Network Access Manager on the production project, preferably a 90-day rotation with owner reminder. Install independent `PRODUCTION_ATLAS_CLIENT_ID` and `PRODUCTION_ATLAS_CLIENT_SECRET` in the production backup workflow; retain the existing read-only `MONGODB_URI_BACKUP` and `BACKUP_PASSPHRASE`. Adapt the staging lease code to hard-code the production project, Cluster0 host, `backup-ro` and `suraksha_setu`, and use a distinct production workflow concurrency group. Keep the 20-minute job timeout and 45-minute lease. Test the service account control-plane read while the old network rule remains. Do not permit it to change any other project.
5. In the approved window, add both permanent Render CIDRs, take and verify a fresh encrypted write-quiesced backup under the existing connectivity, and pre-verify scoped runtime credentials. Then remove the old blanket rule and immediately run the actual production backup lease and isolated restore. The lease script correctly refuses an address already covered by a broad rule, so the full production runner proof occurs after narrowing. If it fails, stop activation and restore the previous approved network access and backup path during the rollback window. Verify routine nightly success after cutover and remove obsolete broad credentials after rollback readiness.

If organization API access rules prevent this, use an owner-controlled encrypted backup from the FileVault-protected Mac with its actual /32 temporarily added through Atlas. The owner must explicitly accept that this alternative requires an available device and manual access windows; it does not provide verified unattended nightly backup. Keep the existing backup mechanism until a working approved replacement is established. Do not replace it with a permanent broad GitHub runner range list. No paid egress service is planned. Sources: [GitHub hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), [Atlas project roles](https://www.mongodb.com/docs/atlas/reference/user-roles/).

## Configuration to approve

- API: change `MONGODB_URI` to the new app-v1 identity; AI: change `MONGODB_URI_READONLY` to ai-ro-v1; preserve database and existing JWT, refresh and AI shared credentials.
- API: install `DATA_ENCRYPTION_KEYS`, `DATA_ENCRYPTION_ACTIVE_KEY` and `AUDIT_INTEGRITY_KEY` from the owner-only, already validated local key material. Back up the keys separately from the encrypted database archive. Never paste values into Git or logs. Verify key continuity during rollback.
- Set/verify `APP_ENV=production`, `NODE_ENV=production`, `DB_BOOTSTRAP=0`; remove the obsolete `BOOTSTRAP_ADMINS` entry. Initially set `EXPANSION_ENABLED=0`, `STAFF_MFA_REQUIRED=0`, `DATA_RETENTION_ENABLED=0`, `AUDIT_RETENTION_ENABLED=0`, `PLACES_DAILY_LIMIT=0`.
- Keep Cloudinary credential and Gemini credential/configuration stable. Confirm free-tier quota before allowing live inference. No model URL may point to the synthetic test fixture. A real validated artifact is still blocked; a manual-category launch requires separate explicit scope acceptance.

## Genuine provider acceptance

Production inventory confirms a Gemini provider and configured key, matching API/AI internal shared credentials, Cloudinary credential structure and HTTPS durable object metadata (HTTP 200). These are configuration and reachability checks. Full provider inference and a new durable photo write require the approved cutover window. The prior public AI wake returned HTTP 200; local direct requests encountered Cloudflare 429.

1. Verify authenticated AI `GET /internal/health` with `X-Internal-Key` via the approved operator path. Expect `status=ok`, `llmProvider=gemini`, `llmConfigured=true`, `groundingConfigured=true`. Check `modelReady` and version independently; require the genuine artifact if classification is in launch scope.
2. With no personal information and within confirmed free quota, call authenticated `POST /internal/sahayak/reply` once with `{"language":"en","mode":"general","message":"How can I describe a damaged road in a complaint?"}`. Require HTTP 200, nonempty relevant text and genuine `llm.provider=gemini` metadata; verify the reported configured model, reasonable timing and no credential leakage. Repeat through the website/API as a synthetic citizen only if needed to establish end-to-end wiring. Verify grounded scheme response using authorized synthetic/approved public scheme data.
3. Once authorized, submit a single synthetic complaint image through the normal authenticated upload flow. Verify the production Cloudinary HTTPS object, allowed host, image size and metadata stripping, stored evidence-byte digest, citizen/authorized staff visibility, denial for unrelated users, and persistence after service restart if required. Record the synthetic ID, object ID, and approved cleanup. No actual SOS, notifications or external contact.
4. If any check fails, stop expansion activation, preserve evidence and follow rollback. Do not count a mock or fallback response as a live provider pass.

## Coordinated sequence

1. Resolve the model and Pillow release decisions. Review the completed Android staff acceptance and obtain focused evidence for the reported rejection-reason and MFA recovery-code defects before activating mandatory staff MFA. Obtain explicit authorization for the production configuration window, separately from merge/deployment and APK publication.
2. Pause production auto-deploys before any approved merge. Preserve existing Render/Vercel deployment IDs, current credentials and independent encryption escrow. Provision scoped identities, prove backup connectivity, and verify network changes in sequence. Quiesce writes and take a fresh encrypted pre-migration backup; test recovery to an isolated target. Previous isolated recovery preserved 21 collections, 114 documents and 79 indexes. The candidate index diff was 13 additions and zero drops; rerun the dry-run on the fresh snapshot.
3. Perform approved migration and index changes only with the maintenance identity. Deploy compatible AI first, then API with expansion disabled, verify baseline compatibility and providers, initialize an external audit checkpoint, then activate expansion. Enroll staff and test recovery before mandatory MFA. Promote the website after safe cross-client smoke.
4. Verify production APK identity, endpoint, version and checksum against the existing coordinated release evidence. Publish through GitHub Releases only after the explicit final approval. Preserve current draft PR histories with a normal coordinated merge and no force-push.
5. Before publication, on failure stop activation and restore previous compatible deploys, keep keys and database contents, assess any intervening writes before considering recovery. Keep legacy credentials available only during the explicitly approved rollback window, then remove broad identities and temporary maintenance access. After APK publication retain mobile-compatible API and use a signed monotonically versioned forward fix.

See [coordinated release evidence](../coordinated-release.md), [runbook](../runbook.md), and [Android handoff](android-staff-acceptance.md).

## Updated gate review (31 Dec 2026)

The [staging-only temporary-IP rehearsal](staging-backup-rehearsal.md) passed real hosted encrypted backup, network-isolated restoration of 163 documents across 24 collections, intentional post-ACTIVE failure cleanup and actual automatic lease expiry. Existing permanent staging Render ranges were preserved. Production authorization remains required; the demonstrated approach is now the proposed free production backup connectivity path.

Pillow: PyPI and official releases still list 13.0.0; current pip-audit still reports CVE-2026-137940 (exit 1, no fixed published version). The official source fix is [upstream commit f1d7ae1](https://github.com/python-pillow/Pillow/commit/f1d7ae17507a9131ee5f7599dd045a6ef4d40e08). Both the private Mac source build and the [isolated Linux source rehearsal](https://github.com/Ritik0712-ai/suraksha_setu/actions/runs/52850128246) used the verified PyPI release sdist (SHA-256 `cdcd1ba258178f7356d74170c9a81ba4eab6a5d55748bc402a5a2a6fe6be3510`) and the exact official C patch. Linux verified the vulnerable integer division/modulo cases, all three production codecs (JPEG, PNG, WebP), TIFF rejection and **72/72 AI tests**. The active unmodified audit still reports the 13.0.0 package version, so the official code-level remediation is technically verified but the release dependency gate is open. No dependency version metadata was changed and no patched wheel was published or installed in the release candidate. Prefer the official vetted patched wheel when released; if the owner explicitly accepts a documented source-backport decision, keep the active audit result visible and verify the exact deployed artifact. Existing application code excludes the vulnerable ImageMath path and rejects TIFF. [Maintainer advisory](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9), [GitHub advisory database](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9).

The seven-class CNN remains unqualified (see [data readiness](cnn-data-readiness.md)). A manual-category beta could preserve complaint submission, photo evidence storage, staff workflows and the separately verified Gemini Sahayak feature, while visibly disclosing that photo category suggestions are unavailable. This requires explicit owner acceptance of the limited scope, clearance or explicit risk acceptance of the active Pillow gate, verified production configuration/providers and final coordinated approval. No production model asset should be uploaded until genuine metrics are obtained.

The [Android fixes](android-staff-acceptance.md) are integrated from AntiGravity's `95c114a` with physical beta.5-staging acceptance evidence. Build and independently verify the new private signed production-targeted beta.5 before publication approval.
