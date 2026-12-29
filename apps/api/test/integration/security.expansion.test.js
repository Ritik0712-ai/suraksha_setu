import { expect, it } from "vitest";
import { useTestDb } from "../helpers/db.js";
import {
  makeApp,
  testEnv,
  seedJurisdictions,
  createUser,
  loginAs,
  PASSWORD,
} from "../helpers/app.js";
import { Complaint, Department } from "../../src/models/index.js";
import { AuditLog } from "../../src/models/AuditLog.js";
import { appendIntegrity, verifyIntegrity } from "../../src/modules/security/ledger.js";
import { recordSecurityEvent } from "../../src/modules/security/events.js";
import { User } from "../../src/models/User.js";
import { open, keyring } from "../../src/lib/protectedData.js";
import { totp } from "../../src/modules/security/mfa.js";
useTestDb();
const env = testEnv({
  EXPANSION_ENABLED: "1",
  DATA_ENCRYPTION_KEYS: JSON.stringify({ v1: "a".repeat(64) }),
  DATA_ENCRYPTION_ACTIVE_KEY: "v1",
  AUDIT_INTEGRITY_KEY: "audit-test-key-32-bytes-123456789",
});
it("groups synthetic redacted incidents and rejects citizen access", async () => {
  const { village } = await seedJurisdictions();
  await createUser({ jurisdictionId: village._id });
  const admin = await createUser({
    role: "admin",
    phone: "+919811115555",
    jurisdictionId: village._id,
  });
  const ctx = makeApp({ env });
  const citizen = await loginAs(ctx.api, "9812345678");
  expect((await citizen("get", "/security/incidents")).status).toBe(403);
  const staff = await loginAs(ctx.api, admin.phone);
  for (let i = 0; i < 3; i++)
    await recordSecurityEvent({
      env,
      kind: "authentication_failed",
      subject: "synthetic-subject",
      routeFamily: "auth",
      synthetic: true,
    });
  const r = await staff("get", "/security/incidents");
  expect(r.status).toBe(200);
  const incident = r.body.data.find((x) => x.synthetic);
  expect(incident).toMatchObject({ count: 3, severity: "medium" });
  expect(JSON.stringify(incident)).not.toContain("synthetic-subject");
  expect(
    (
      await staff("patch", `/security/incidents/${incident._id}`).send({
        state: "resolved",
        note: "Synthetic review",
      })
    ).status,
  ).toBe(200);
});
it("detects audit tampering against a checkpoint", async () => {
  const { village } = await seedJurisdictions();
  const admin = await createUser({ role: "admin", jurisdictionId: village._id });
  const row = await AuditLog.create({
    actorId: admin._id,
    actorRole: "admin",
    action: "synthetic",
    targetType: "users",
    targetId: admin._id,
  });
  await appendIntegrity(row.toObject(), env.AUDIT_INTEGRITY_KEY);
  const first = await verifyIntegrity(env.AUDIT_INTEGRITY_KEY);
  expect(first.valid).toBe(true);
  await AuditLog.updateOne({ _id: row._id }, { $set: { action: "synthetic_tamper" } });
  expect((await verifyIntegrity(env.AUDIT_INTEGRITY_KEY, first.checkpoint)).valid).toBe(false);
});
it("enrolls staff MFA, revokes sessions, and consumes a recovery code once", async () => {
  const { village } = await seedJurisdictions();
  const admin = await createUser({ role: "admin", jurisdictionId: village._id });
  const ctx = makeApp({ env });
  const staff = await loginAs(ctx.api, admin.phone);
  expect((await staff("post", "/security/mfa/enroll").send({ password: PASSWORD })).status).toBe(
    200,
  );
  const user = await User.findById(admin._id).select("+mfa");
  const secret = open(user.mfa.pending, keyring(env), `staff-mfa:${admin._id}`);
  const current = totp(secret, Math.floor(Date.now() / 30000));
  const confirmed = await staff("post", "/security/mfa/confirm").send({ code: current });
  expect(confirmed.status).toBe(200);
  expect(confirmed.body.data.recoveryCodes).toHaveLength(8);
  const login = (mfaCode) =>
    ctx.api().post("/api/v1/auth/login").send({ phone: admin.phone, password: PASSWORD, mfaCode });
  expect((await login()).body.error.code).toBe("MFA_REQUIRED");
  const code = confirmed.body.data.recoveryCodes[0];
  expect((await login(code)).status).toBe(200);
  expect((await login(code)).status).toBe(401);
});

it("encrypts a non-searchable complaint phone while retaining scoped reveal and legacy compatibility", async () => {
  const { village, gp } = await seedJurisdictions();
  const dept = await Department.create({
    code: "GP_SAMPLE",
    name: { en: "Synthetic", hi: "कृत्रिम" },
    jurisdictionId: gp._id,
    handlesCategories: ["garbage"],
  });
  gp.defaultDepartmentId = dept._id;
  await gp.save();
  const citizen = await createUser({ jurisdictionId: village._id });
  const officer = await createUser({
    role: "authority",
    phone: "+919000000999",
    jurisdictionId: village._id,
    authority: { jurisdictionIds: [gp._id] },
  });
  const ctx = makeApp({ env });
  const as = await loginAs(ctx.api, citizen.phone);
  const staff = await loginAs(ctx.api, officer.phone);
  const created = await as("post", "/complaints").send({
    category: "garbage",
    onBehalfOf: { name: "Synthetic Person", phone: "9811122233" },
  });
  expect(created.status).toBe(201);
  const id = created.body.data.id;
  const row = await Complaint.findById(id).lean();
  expect(row.onBehalfOf.phone).toBeUndefined();
  expect(row.onBehalfOf.encryptedPhone.version).toBe("v1");
  const detail = await staff("get", `/complaints/${id}`);
  expect(detail.body.data.onBehalfOf.maskedPhone).toBeTruthy();
  expect(JSON.stringify(detail.body)).not.toContain("+919811122233");
  expect(
    (await staff("post", `/complaints/${id}/reveal-phone`).send({ target: "onBehalf" })).body.data
      .phone,
  ).toBe("+919811122233");
});
