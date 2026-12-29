import { createHmac } from "node:crypto";
import mongoose from "mongoose";
import { IntegrityEntry } from "../../models/IntegrityEntry.js";
import { AuditLog } from "../../models/AuditLog.js";
import { Counter } from "../../models/Counter.js";
const genesis = "0".repeat(64);
const canonical = (v) => {
  if (v == null || typeof v !== "object") return JSON.stringify(v);
  if (v instanceof Date || v._bsontype === "ObjectId") return JSON.stringify(String(v));
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  return `{${Object.keys(v)
    .sort()
    .filter((k) => v[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`)
    .join(",")}}`;
};
const mac = (key, value) => createHmac("sha256", key).update(value).digest("hex");
export const auditDigest = (row, key) =>
  mac(
    key,
    canonical({
      id: row._id,
      actorId: row.actorId,
      actorRole: row.actorRole,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      changes: row.changes,
      ipPrefix: row.ipPrefix,
      integrityExpected: row.integrityExpected ?? false,
      createdAt: row.createdAt,
    }),
  );
export const chainHash = (key, seq, prev, digest) => mac(key, `${seq}:${prev}:${digest}`);
// Transactions serialize the counter and entry; no unsafe standalone fallback.
export async function appendIntegrity(audit, key, session) {
  if (!session) {
    return mongoose.connection.transaction((transaction) =>
      appendIntegrity(audit, key, transaction),
    );
  }
  const counter = await Counter.findOneAndUpdate(
    { _id: "audit-integrity" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session },
  );
  const seq = counter.seq;
  const last =
    seq === 1
      ? null
      : await IntegrityEntry.findOne({ seq: seq - 1 })
          .session(session)
          .lean();
  if (seq > 1 && !last) throw new Error("integrity gap");
  const prev = last?.hash ?? genesis;
  const digest = auditDigest(audit, key);
  await IntegrityEntry.create(
    [{ seq, auditId: audit._id, prev, digest, hash: chainHash(key, seq, prev, digest) }],
    { session },
  );
}
export async function verifyIntegrity(key, checkpoint) {
  // Read a consistent snapshot, so audit writes concurrent with verification do not look like tampering.
  return mongoose.connection.transaction((session) => verifySnapshot(key, checkpoint, session), {
    readConcern: { level: "snapshot" },
  });
}
async function verifySnapshot(key, checkpoint, session) {
  const count = await Counter.findById("audit-integrity").session(session).lean();
  let seq = 0,
    prev = genesis,
    checkpointMatched = !checkpoint;
  let issue = null;
  for await (const row of IntegrityEntry.find().sort({ seq: 1 }).session(session).lean().cursor()) {
    const audit = await AuditLog.findById(row.auditId).session(session).lean();
    seq++;
    if (
      row.seq !== seq ||
      row.prev !== prev ||
      row.hash !== chainHash(key, row.seq, row.prev, row.digest) ||
      !audit ||
      row.digest !== auditDigest(audit, key)
    ) {
      issue = { at: seq, reason: !audit ? "missing_audit" : "integrity_mismatch" };
      break;
    }
    prev = row.hash;
    if (checkpoint?.seq === seq) checkpointMatched = checkpoint.hash === prev;
  }
  if (!issue) {
    const unlinked = await AuditLog.aggregate([
      { $match: { integrityExpected: true } },
      {
        $lookup: {
          from: "integrity_entries",
          localField: "_id",
          foreignField: "auditId",
          as: "entry",
        },
      },
      { $match: { entry: { $size: 0 } } },
      { $limit: 1 },
    ]).session(session);
    if (unlinked.length) issue = { at: seq, reason: "unlinked_audit" };
  }
  if (!issue && (count?.seq ?? 0) !== seq) issue = { at: seq, reason: "counter_mismatch" };
  if (!issue && !checkpointMatched) issue = { at: checkpoint.seq, reason: "checkpoint_mismatch" };
  return { valid: !issue, checked: seq, checkpoint: { seq, hash: prev }, issue };
}
