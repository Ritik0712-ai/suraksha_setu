import { appendIntegrity } from "../modules/security/ledger.js";
import { logger } from "./logger.js";
import { AuditLog } from "../models/AuditLog.js";
import { ipPrefix } from "./request.js";

/** Insert-only audit record for every authority/admin write (docs/02 SEC-15, docs/05 §5.17). */
export async function audit(req, { action, targetType, targetId, changes }) {
  const key = req.security?.env?.AUDIT_INTEGRITY_KEY;
  const row = await AuditLog.create({
    actorId: req.user._id,
    actorRole: req.user.role,
    action,
    targetType,
    targetId,
    changes,
    ipPrefix: ipPrefix(req.ip),
    integrityExpected: Boolean(key),
  });
  if (key)
    await appendIntegrity(row.toObject(), key).catch(() =>
      logger.warn("audit integrity append failed"),
    );
  return row;
}
