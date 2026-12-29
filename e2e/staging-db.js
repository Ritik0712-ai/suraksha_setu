// Standalone, disposable staging database permission/migration/checkpoint rehearsal.
// No environment/database credentials are read. All users and records are generated here.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import "../apps/api/src/models/index.js";
import { audit } from "../apps/api/src/lib/audit.js";
import { verifyIntegrity } from "../apps/api/src/modules/security/ledger.js";
import { loadEnv } from "../apps/api/src/config/env.js";
import { keyring, open } from "../apps/api/src/lib/protectedData.js";

const execute = promisify(execFile);
const fromApi = createRequire(new URL("../apps/api/package.json", import.meta.url));
const mongoose = fromApi("mongoose");
const { MongoClient, ObjectId } = fromApi("mongodb");
const { MongoMemoryReplSet } = fromApi("mongodb-memory-server");
const dbName = "suraksha_staging_synthetic";
const rootPassword = randomBytes(24).toString("hex");
const appPassword = randomBytes(24).toString("hex");
const aiPassword = randomBytes(24).toString("hex");
const backupPassword = randomBytes(24).toString("hex");
const encryption = { v1: randomBytes(32).toString("hex"), v2: randomBytes(32).toString("hex") };
const auditKey = randomBytes(32).toString("hex");
const repl = await MongoMemoryReplSet.create({
  replSet: {
    count: 1,
    auth: { enable: true, customRootName: "stage_root", customRootPwd: rootPassword },
  },
  instanceOpts: [{ launchTimeout: 60000 }],
});
const clients = [];
function uri(user, password, database = dbName) {
  const url = new URL(repl.getUri(database));
  url.username = user;
  url.password = password;
  url.searchParams.set("authSource", user === "stage_root" ? "admin" : dbName);
  return url.toString();
}
async function connect(user, password) {
  const client = new MongoClient(uri(user, password));
  clients.push(client);
  await client.connect();
  return client;
}
const denied = (action) => assert.rejects(action, (error) => error.code === 13);
try {
  const root = await connect("stage_root", rootPassword);
  const db = root.db(dbName);
  await mongoose.connect(uri("stage_root", rootPassword));
  for (const model of Object.values(mongoose.models)) await model.syncIndexes();
  await mongoose.disconnect();
  const names = Object.values(mongoose.models).map((model) => model.collection.collectionName);
  await db.command({
    createRole: "stageApp",
    roles: [],
    privileges: names.map((collection) => ({
      resource: { db: dbName, collection },
      actions: [
        "find",
        "insert",
        ...(["audit_logs", "integrity_entries"].includes(collection) ? [] : ["update", "remove"]),
      ],
    })),
  });
  await db.command({
    createRole: "stageAi",
    roles: [],
    privileges: [{ resource: { db: dbName, collection: "schemes" }, actions: ["find"] }],
  });
  await db.command({
    createUser: "stage_app",
    pwd: appPassword,
    roles: [{ role: "stageApp", db: dbName }],
  });
  await db.command({
    createUser: "stage_ai",
    pwd: aiPassword,
    roles: [{ role: "stageAi", db: dbName }],
  });
  await db.command({
    createUser: "stage_backup",
    pwd: backupPassword,
    roles: [{ role: "read", db: dbName }],
  });
  const app = await connect("stage_app", appPassword);
  const ai = await connect("stage_ai", aiPassword);
  const backup = await connect("stage_backup", backupPassword);
  await ai.db(dbName).collection("schemes").findOne({});
  await denied(() => ai.db(dbName).collection("users").findOne({}));
  await denied(() => ai.db(dbName).collection("schemes").insertOne({ synthetic: true }));
  await denied(() => app.db("another_database").collection("users").findOne({}));
  await denied(() => backup.db(dbName).collection("users").insertOne({ synthetic: true }));
  const env = loadEnv({
    NODE_ENV: "production",
    APP_ENV: "preview",
    MONGODB_URI: uri("stage_app", appPassword),
    JWT_ACCESS_SECRET: randomBytes(32).toString("hex"),
    REFRESH_TOKEN_PEPPER: randomBytes(32).toString("hex"),
    AI_INTERNAL_KEY: randomBytes(32).toString("hex"),
    EXPANSION_ENABLED: "1",
    DATA_ENCRYPTION_KEYS: JSON.stringify(encryption),
    DATA_ENCRYPTION_ACTIVE_KEY: "v1",
    AUDIT_INTEGRITY_KEY: auditKey,
    AUDIT_RETENTION_ENABLED: "0",
    PLACES_DAILY_LIMIT: "0",
  });
  await mongoose.connect(env.MONGODB_URI, { autoIndex: false, autoCreate: false });
  const actor = new ObjectId();
  await audit(
    { user: { _id: actor, role: "admin" }, security: { env }, ip: "127.0.0.1" },
    { action: "synthetic.staging", targetType: "users", targetId: actor },
  );
  const checkpoint = await verifyIntegrity(auditKey);
  assert.equal(checkpoint.valid, true);
  assert.equal(checkpoint.checked, 1);
  await denied(() => app.db(dbName).collection("audit_logs").deleteMany({}));
  await denied(() =>
    app
      .db(dbName)
      .collection("integrity_entries")
      .updateOne({}, { $set: { seq: 9 } }),
  );
  const complaint = {
    _id: new ObjectId(),
    complaintNo: "SS-2026-999999",
    onBehalfOf: { name: "Synthetic", phone: "+919000000000" },
  };
  await db.collection("complaints").insertOne(complaint);
  const cli = fileURLToPath(
    new URL("../apps/api/src/scripts/protect-complaint-phones.js", import.meta.url),
  );
  async function migrate(direction, active, apply = true) {
    const result = await execute(
      process.execPath,
      [cli, "--database", dbName, "--direction", direction, ...(apply ? ["--apply"] : [])],
      {
        env: {
          ...process.env,
          MONGODB_URI: env.MONGODB_URI,
          DATA_ENCRYPTION_KEYS: JSON.stringify(encryption),
          DATA_ENCRYPTION_ACTIVE_KEY: active,
        },
        encoding: "utf8",
        timeout: 30_000,
        killSignal: "SIGKILL",
      },
    );
    return JSON.parse(result.stdout);
  }
  assert.equal((await migrate("encrypt", "v1", false)).candidates, 1);
  assert.equal((await migrate("encrypt", "v1")).changed, 1);
  assert.equal((await migrate("encrypt", "v1")).changed, 0);
  assert.equal((await migrate("rotate", "v2")).changed, 1);
  const protectedRow = await db.collection("complaints").findOne({ _id: complaint._id });
  assert.equal(protectedRow.onBehalfOf.phone, undefined);
  assert.equal(protectedRow.onBehalfOf.encryptedPhone.version, "v2");
  assert.equal(
    open(
      protectedRow.onBehalfOf.encryptedPhone,
      keyring({
        DATA_ENCRYPTION_KEYS: JSON.stringify(encryption),
        DATA_ENCRYPTION_ACTIVE_KEY: "v2",
      }),
      `complaint-phone:${complaint.complaintNo}`,
    ),
    complaint.onBehalfOf.phone,
  );
  assert.equal((await migrate("decrypt", "v2")).changed, 1);
  assert.equal(
    (await db.collection("complaints").findOne({ _id: complaint._id })).onBehalfOf.phone,
    complaint.onBehalfOf.phone,
  );
  assert.equal((await verifyIntegrity(auditKey, checkpoint.checkpoint)).valid, true);
  console.log("PASS: scoped database roles and reversible protection migration");
  // Verify recovery from a snapshot in another isolated database. CI also rehearses the
  // exact mongodump → GPG → mongorestore archive path used by the nightly backup job.
  const restored = root.db(`${dbName}_restored`);
  if (process.env.STAGING_ARCHIVE === "1") {
    const temp = mkdtempSync(join(tmpdir(), "ss-stage-backup-"));
    const home = join(temp, "gpg");
    mkdirSync(home, { mode: 0o700 });
    const pass = `${randomBytes(32).toString("hex")}\n`;
    const plain = join(temp, "dump.archive.gz");
    const encrypted = join(temp, "dump.archive.gz.gpg");
    // Keep the event loop available while the separate MongoDB process writes its logs.
    const run = async (command, args, input) => {
      try {
        const task = execute(command, args, {
          encoding: "utf8",
          timeout: 90_000,
          killSignal: "SIGKILL",
        });
        task.child.stdin.on("error", () => {});
        task.child.stdin.end(input);
        await task;
      } catch (error) {
        const details = String(error.stderr || error.code || "command failed")
          .replace(/mongodb(?:\+srv)?:\/\/[^\s"']+/g, "[synthetic database URI]")
          .replaceAll(rootPassword, "[redacted]")
          .replaceAll(backupPassword, "[redacted]");
        throw new Error(`${command} failed: ${details}`);
      }
    };
    const gpg = (args) =>
      run(
        "gpg",
        [
          "--homedir",
          home,
          "--batch",
          "--yes",
          "--pinentry-mode",
          "loopback",
          "--passphrase-fd",
          "0",
          ...args,
        ],
        pass,
      );
    try {
      console.log("Staging archive: dumping synthetic database");
      await run("mongodump", [
        `--uri=${uri("stage_backup", backupPassword)}&serverSelectionTimeoutMS=10000`,
        `--db=${dbName}`,
        `--archive=${plain}`,
        "--gzip",
      ]);
      console.log("Staging archive: encrypting and decrypting");
      await gpg(["--symmetric", "--cipher-algo", "AES256", "--output", encrypted, plain]);
      rmSync(plain);
      await gpg(["--decrypt", "--output", plain, encrypted]);
      console.log("Staging archive: restoring into a separate synthetic database");
      const restoreUri = new URL(uri("stage_root", rootPassword));
      restoreUri.pathname = "/";
      await run("mongorestore", [
        `--uri=${restoreUri}&serverSelectionTimeoutMS=10000`,
        `--archive=${plain}`,
        "--gzip",
        `--nsInclude=${dbName}.*`,
        `--nsFrom=${dbName}.*`,
        `--nsTo=${restored.databaseName}.*`,
      ]);
      console.log("PASS: nightly GPG encrypted archive and mongorestore rehearsal");
    } finally {
      await run("gpgconf", ["--homedir", home, "--kill", "all"]).catch(() => {});
      rmSync(temp, { recursive: true, force: true });
    }
  } else {
    for (const name of ["complaints", "audit_logs", "integrity_entries", "counters"]) {
      const docs = await backup.db(dbName).collection(name).find({}).toArray();
      if (docs.length) await restored.collection(name).insertMany(docs);
    }
  }
  for (const name of ["complaints", "audit_logs", "integrity_entries", "counters"]) {
    assert.equal(
      await restored.collection(name).countDocuments(),
      await backup.db(dbName).collection(name).countDocuments(),
    );
  }
  await mongoose.disconnect();
  await mongoose.connect(uri("stage_root", rootPassword, restored.databaseName), {
    autoIndex: false,
    autoCreate: false,
  });
  assert.equal((await verifyIntegrity(auditKey, checkpoint.checkpoint)).valid, true);
  console.log(
    "PASS: isolated production config, scoped database roles, append-only ledger, migration dry-run/encrypt/retry/rotate/decrypt, snapshot restore and checkpoint verification",
  );
} finally {
  await mongoose.disconnect();
  await Promise.all(clients.map((client) => client.close()));
  await repl.stop();
}
