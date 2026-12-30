# Temporary staging IP and encrypted backup rehearsal

The separate staging project `6b343611a9cdf0896a708361` contains the free cluster `suraksha-staging` (Singapore, MongoDB 8). Its Atlas network list currently contains the two existing Render Singapore egress ranges and no blanket entry. The verified scoped `staging-backup` identity has only `read@suraksha_staging` on the staging cluster.

The isolated implementation is [staging-backup.py](../../scripts/staging-backup.py) and [staging-only GitHub workflow](../../.github/workflows/staging-backup.yml). Only the branch `verification/staging-backup` may run the hosted rehearsal. The production backup workflow and secrets are unchanged. The script fixes the staging project, SRV host, user and database, rejects unexpected URI options/nonpublic IPv4, refuses already covered addresses, and creates a uniquely identified /32 with 45-minute expiry. It polls Atlas status for ACTIVE before backing up. The dump is streamed into AES256 GPG encryption without a plaintext archive on disk. The cleanup validates ownership before deleting the entry and polls for absence. Expiration protects against abrupt cancellation. The hosted workflow restores into an isolated disposable MongoDB container with no external network and retains only the encrypted artifact for three days.

### Verified locally

The lease logic passed success, backup failure, lost create-response cleanup, unrelated-owner preservation, pre-existing covering-CIDR refusal, production/wrong-host URI refusal and nonpublic IPv4 refusal, using a local mocked Atlas API (7/7 focused tests passed). The staging network and scoped read-only account were independently inventoried via the actual Atlas connector. This is not hosted lease/connectivity evidence.

### Remaining hosted rehearsal

The Atlas browser session became available and the exact staging project's identity manager was reached; the service-account form was recovered, with only Project Network Access Manager selected and a 24-hour credential lifetime. GitHub secret settings in the in-app browser require sign-in, and native browser input was unreliable during device development. Service account creation is pending a secure credential destination; no additional network entry was made. Only the existing two Render CIDRs were verified.

1. In the staging project, create a service account with Project Network Access Manager only, and inspect the effective role and existing organization API access-list policy. Do not change organization-wide API access rules.
2. Securely install `STAGING_ATLAS_CLIENT_ID`, `STAGING_ATLAS_CLIENT_SECRET`, `STAGING_MONGODB_URI_BACKUP` for the staging-only read identity, and an independent `STAGING_BACKUP_PASSPHRASE` in GitHub Actions secrets. If the existing backup password cannot be recovered privately, coordinate rotation of only that read-only staging user. No production secrets may be used.
3. Push the tested integration source to `verification/staging-backup` to trigger the staging-only workflow. Verify authenticated creation, ACTIVE status, successful backup, cleanup, isolated restore and archive integrity. The workflow also deliberately raises an error after a second ACTIVE lease and verifies its cleanup. Verify both success and failure removal and the bounded expiry via Atlas. A hard-cancellation expiry check remains separate. Confirm the existing Render CIDRs are preserved and the production access list remains unchanged.
4. Confirm the control-plane service account cannot act in the production project or access database content. Never disable authorization or widen organization API access just to make the rehearsal pass.

The production cutover must retain the existing network/backup path until this real hosted rehearsal succeeds or the owner approves the separately documented manual backup alternative.

Sources: [Atlas authentication](https://www.mongodb.com/docs/api/doc/atlas-admin-api-v2/authentication), [create access entry](https://www.mongodb.com/docs/api/doc/atlas-admin-api-v2/2023-02-01/operation/operation-creategroupaccesslistentry), [access entry status](https://www.mongodb.com/docs/api/doc/atlas-admin-api-v2/2023-10-01/operation/operation-getgroupaccessliststatus), [delete access entry](https://www.mongodb.com/docs/api/doc/atlas-admin-api-v2/2025-02-19/operation/operation-deletegroupaccesslistentry).
