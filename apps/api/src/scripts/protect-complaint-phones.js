// Explicitly target one database. Dry-run is the default; no contact data or key material is printed.
import { parseArgs } from "node:util";
import mongoose from "mongoose";
import { keyring, complaintPhonePatch, open, seal } from "../lib/protectedData.js";
import { Complaint } from "../models/Complaint.js";
import { User } from "../models/User.js";

const { values } = parseArgs({
  options: {
    database: { type: "string" },
    direction: { type: "string" },
    apply: { type: "boolean" },
  },
});
const { database, direction, apply = false } = values;
if (
  !database ||
  !["encrypt", "decrypt", "rotate"].includes(direction) ||
  !process.env.MONGODB_URI
) {
  console.error(
    "Specify MONGODB_URI, --database NAME and --direction encrypt|decrypt|rotate; add --apply to write.",
  );
  process.exit(1);
}

try {
  const ring = keyring(process.env);
  if (!ring) throw new Error("missing keyring");
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });
  if (mongoose.connection.name !== database) throw new Error("database mismatch");
  const summary = { candidates: 0, changed: 0, conflicts: 0 };
  async function update(collection, filter, patch) {
    summary.candidates++;
    if (apply) {
      const result = await collection.updateOne(filter, patch);
      summary.changed += result.modifiedCount;
      summary.conflicts += 1 - result.matchedCount;
    }
  }
  for await (const row of Complaint.collection.find(
    { onBehalfOf: { $ne: null } },
    { projection: { onBehalfOf: 1, complaintNo: 1 } },
  )) {
    const contact = row.onBehalfOf;
    if (!contact) continue;
    let patch;
    if (direction === "rotate") {
      if (!contact.encryptedPhone || contact.encryptedPhone.version === ring.active) continue;
      const context = `complaint-phone:${row.complaintNo}`;
      patch = {
        $set: {
          "onBehalfOf.encryptedPhone": seal(
            open(contact.encryptedPhone, ring, context),
            ring,
            context,
          ),
        },
      };
    } else patch = complaintPhonePatch(row, ring, direction);
    if (patch) await update(Complaint.collection, { _id: row._id, onBehalfOf: contact }, patch);
  }
  // MFA secrets and pending enrollments use the same keyring. Preserve counters/recovery codes.
  if (direction === "rotate") {
    for await (const row of User.collection.find(
      { mfa: { $ne: null } },
      { projection: { mfa: 1 } },
    )) {
      for (const field of ["secret", "pending"]) {
        const envelope = row.mfa?.[field];
        if (!envelope || envelope.version === ring.active) continue;
        const context = `staff-mfa:${row._id}`;
        const path = `mfa.${field}`;
        await update(
          User.collection,
          { _id: row._id, [path]: envelope },
          { $set: { [path]: seal(open(envelope, ring, context), ring, context) } },
        );
      }
    }
  }
  console.log(JSON.stringify({ database, direction, applied: apply, ...summary }));
  if (summary.conflicts) process.exitCode = 1;
} catch {
  console.error(
    "Protection migration failed. Verify target database, permissions and all key versions before retrying.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
