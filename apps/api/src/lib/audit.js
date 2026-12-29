import mongoose from "mongoose";
import { appendIntegrity } from "../modules/security/ledger.js";
import { logger } from "./logger.js";
import { AuditLog } from "../models/AuditLog.js";
import { ipPrefix } from "./request.js";

/** Insert-only audit record for every authority/admin write (docs/02 SEC-15, docs/05 §5.17). */
export async function audit(req, { action, targetType, targetId, changes }) {
  const key = req.security?.env?.AUDIT_INTEGRITY_KEY;
  const fields = {
    actorId: req.user._id,
    actorRole: req.user.role,
    action,
    targetType,
    targetId,
    changes,
    ipPrefix: ipPrefix(req.ip),
    integrityExpected: Boolean(key),
  };
  if (!key) return AuditLog.create(fields);
  try {
    // Persist the audit and its chain entry together. Verification never observes an in-flight gap.
    return await mongoose.connection.transaction(async (session) => {
      const [row] = await AuditLog.create([fields], { session });
      await appendIntegrity(row.toObject(), key, session);
      return row;
    });
  } catch {
    // Preserve a detectable unlinked audit record if the integrity transaction is unavailable.
    logger.warn("audit integrity append failed");
    return AuditLog.create(fields);
  }
}
