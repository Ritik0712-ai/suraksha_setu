// One-time synthetic hosted staging setup. Refuses every host/database other than the
// dedicated Atlas rehearsal cluster; credentials are supplied externally and never logged.
import assert from "node:assert/strict";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { verifyIntegrity } from "../apps/api/src/modules/security/ledger.js";
import { keyring, open } from "../apps/api/src/lib/protectedData.js";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import C from "../apps/api/src/config/constants.js";
import { hashPassword } from "../apps/api/src/lib/password.js";
import "../apps/api/src/models/index.js";
import { Jurisdiction } from "../apps/api/src/models/Jurisdiction.js";
import { Scheme } from "../apps/api/src/models/Scheme.js";
import { User } from "../apps/api/src/models/User.js";
import { seedDepartments } from "../apps/api/src/scripts/seedDepartments.js";
import { seedJurisdictionTree } from "../apps/api/src/scripts/seedJurisdictions.js";
import { seedSchemes } from "../apps/api/src/scripts/seedSchemes.js";
import { ACCOUNTS } from "./accounts.js";

const requireApi = createRequire(new URL("../apps/api/package.json", import.meta.url));
const mongoose = requireApi("mongoose");
const { MongoClient, ObjectId, BSON } = requireApi("mongodb");
const db = "suraksha_staging";
const host = "suraksha-staging.ibcnodh.mongodb.net";
function checkedUri(key) {
  const url = new URL(process.env[key] || "");
  assert.equal(url.protocol, "mongodb+srv:");
  assert.equal(url.hostname, host);
  assert.equal(url.pathname, "/" + db);
  assert.ok(url.username && url.password);
  return url.toString();
}
const maintenance = checkedUri("STAGING_MAINTENANCE_URI");
const runtime = checkedUri("MONGODB_URI");
const ai = checkedUri("STAGING_AI_URI");
const backup = checkedUri("STAGING_BACKUP_URI");
const password = process.env.STAGING_TEST_PASSWORD;
assert.equal(process.env.APP_ENV, "preview");
assert.ok(password && password.length >= 16);
const seed = async (name) =>
  JSON.parse(await readFile(new URL(`../apps/api/seed/${name}`, import.meta.url), "utf8"));

try {
  await mongoose.connect(maintenance, { autoIndex: false, autoCreate: false });
  for (const model of Object.values(mongoose.models)) await model.syncIndexes();
  await seedJurisdictionTree((await seed("jurisdictions.json")).tree);
  await seedDepartments(await seed("departments.json"));
  const village = await Jurisdiction.findOne({ type: "village" }).lean();
  const gp = await Jurisdiction.findOne({ type: "gram_panchayat" }).lean();
  const passwordHash = await hashPassword(password, 12);
  const consent = { version: C.consentVersion, acceptedAt: new Date() };
  for (const role of ["admin", "authority", "citizen"]) {
    const account = ACCOUNTS[role];
    const fields = { ...account, role, passwordHash, jurisdictionId: village._id, consent };
    if (role === "authority") fields.authority = { jurisdictionIds: [gp._id], departmentId: null };
    const existing = await User.findOne({ phone: account.phone });
    if (existing) {
      Object.assign(existing, fields);
      await existing.save();
    } else {
      await User.create(fields);
    }
  }
  const admin = await User.findOne({ phone: ACCOUNTS.admin.phone });
  await seedSchemes(await seed("schemes.json"));
  await Scheme.updateMany(
    {},
    {
      status: "published",
      publishedAt: new Date(),
      lastVerifiedAt: new Date(),
      verifiedBy: admin._id,
    },
  );
  console.log("PASS hosted staging indexes and synthetic accounts/catalogue");
} finally {
  await mongoose.disconnect();
}

const clients = [runtime, ai, backup].map((uri) => new MongoClient(uri));
try {
  await Promise.all(clients.map((client) => client.connect()));
  const [appDb, aiDb, backupDb] = clients.map((client) => client.db(db));
  await appDb.collection("users").findOne({ phone: ACCOUNTS.citizen.phone });
  await aiDb.collection("schemes").findOne({});
  await backupDb.collection("users").findOne({ phone: ACCOUNTS.citizen.phone });
  // Atlas reports managed-service authorization denials as AtlasError 8000.
  const denied = (action) =>
    assert.rejects(
      action,
      (error) =>
        error.code === 13 ||
        (error.code === 8000 &&
          error.codeName === "AtlasError" &&
          /user is not allowed to do action/.test(error.message)),
    );
  await denied(() => appDb.collection("audit_logs").deleteMany({ _id: null }));
  await denied(() =>
    appDb.collection("integrity_entries").updateOne({ _id: null }, { $set: { seq: -1 } }),
  );
  await denied(() => clients[0].db("another_database").collection("users").findOne({}));
  await denied(() => aiDb.collection("users").findOne({}));
  await denied(() =>
    aiDb.collection("schemes").updateOne({ _id: null }, { $set: { synthetic: true } }),
  );
  await denied(() =>
    backupDb.collection("users").updateOne({ _id: null }, { $set: { synthetic: true } }),
  );
  console.log("PASS hosted API/AI/backup scoped permissions and append-only audit denials");
} finally {
  await Promise.all(clients.map((client) => client.close()));
}

// Hosted recovery uses temporary collections in the dedicated synthetic database. The
// separate CI job verifies the production mongodump/GPG/mongorestore archive procedure.
const operator = new MongoClient(maintenance);
const reader = new MongoClient(backup);
const restoredCollections = [];
const probeId = new ObjectId();
const complaintNo = `SS-STAGE-${probeId}`;
const phone = "+919000000000";
const prefix = `restore_${randomBytes(8).toString("hex")}_`;
const names = Object.values(mongoose.models).map((model) => model.collection.collectionName);
try {
  await Promise.all([operator.connect(), reader.connect()]);
  const source = operator.db(db);
  const complaints = source.collection("complaints");
  const cli = fileURLToPath(
    new URL("../apps/api/src/scripts/protect-complaint-phones.js", import.meta.url),
  );
  async function migrate(apply) {
    const result = await promisify(execFile)(
      process.execPath,
      [cli, "--database", db, "--direction", "encrypt", ...(apply ? ["--apply"] : [])],
      {
        env: { ...process.env, MONGODB_URI: maintenance },
        timeout: 60_000,
      },
    );
    return JSON.parse(result.stdout);
  }
  assert.equal((await migrate(false)).candidates, 0);
  await complaints.insertOne({
    _id: probeId,
    complaintNo,
    onBehalfOf: { name: "Synthetic", phone },
  });
  assert.equal((await migrate(false)).candidates, 1);
  assert.equal((await migrate(true)).changed, 1);
  assert.equal((await migrate(true)).changed, 0);
  const row = await complaints.findOne({ _id: probeId });
  assert.equal(row.onBehalfOf.phone, undefined);
  assert.equal(
    open(row.onBehalfOf.encryptedPhone, keyring(process.env), `complaint-phone:${complaintNo}`),
    phone,
  );
  await complaints.deleteOne({ _id: probeId });
  console.log("PASS hosted legacy contact dry-run, encryption, retry and decryption verification");

  await mongoose.connect(runtime, { autoIndex: false, autoCreate: false });
  const checkpoint = await verifyIntegrity(process.env.AUDIT_INTEGRITY_KEY);
  assert.equal(checkpoint.valid, true);
  assert.ok(checkpoint.checked > 0);
  await mongoose.disconnect();
  const snapshot = {};
  const session = reader.startSession();
  try {
    await session.withTransaction(
      async () => {
        for (const name of names) {
          snapshot[name] = await reader
            .db(db)
            .collection(name)
            .find({}, { session })
            .sort({ _id: 1 })
            .toArray();
        }
      },
      { readConcern: { level: "snapshot" } },
    );
  } finally {
    await session.endSession();
  }
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const archive = Buffer.concat([
    cipher.update(BSON.EJSON.stringify(snapshot, { relaxed: false })),
    cipher.final(),
  ]);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(cipher.getAuthTag());
  const restored = BSON.EJSON.parse(
    Buffer.concat([decipher.update(archive), decipher.final()]).toString(),
    { relaxed: false },
  );
  for (const name of names) {
    const collection = await source.createCollection(prefix + name);
    restoredCollections.push(collection);
    if (restored[name].length) await collection.insertMany(restored[name]);
    const recovered = await collection.find().sort({ _id: 1 }).toArray();
    assert.equal(
      BSON.EJSON.stringify(recovered, { relaxed: false }),
      BSON.EJSON.stringify(snapshot[name], { relaxed: false }),
    );
  }
  const ledger = restored.integrity_entries.find(
    (entry) => Number(entry.seq) === checkpoint.checkpoint.seq,
  );
  assert.equal(ledger?.hash, checkpoint.checkpoint.hash);
  console.log(
    `PASS hosted encrypted logical snapshot, restoration of ${names.length} collections and checkpoint equality`,
  );
} finally {
  await mongoose.disconnect();
  await operator.db(db).collection("complaints").deleteOne({ _id: probeId });
  for (const collection of restoredCollections) await collection.drop();
  await Promise.all([operator.close(), reader.close()]);
}
