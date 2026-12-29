import { createHmac } from "node:crypto";
import { SecurityIncident } from "../../models/SecurityIncident.js";
import { ipPrefix } from "../../lib/request.js";
import { logger } from "../../lib/logger.js";
const families = new Set([
  "auth",
  "users",
  "admin",
  "sos",
  "complaints",
  "schemes",
  "donors",
  "emergency",
  "chat",
  "security",
  "cyber",
  "aerial",
  "track",
  "notifications",
]);
const statuses = {
  401: "authentication_failed",
  403: "authorization_denied",
  429: "policy_blocked",
};
const hmac = (secret, text) => createHmac("sha256", secret).update(text).digest("hex");
export function eventSeverity(kind, count) {
  return kind === "session_reuse" || kind === "privileged_change" || count >= 10
    ? "high"
    : count >= 3 || kind === "authorization_denied"
      ? "medium"
      : "low";
}
export async function recordSecurityEvent({ env, kind, subject, routeFamily, synthetic = false }) {
  const now = new Date();
  const masked = hmac(env.REFRESH_TOKEN_PEPPER, `soc-subject:${subject}`).slice(0, 20);
  const bucket = now.toISOString().slice(0, 13);
  const groupKey = hmac(
    env.REFRESH_TOKEN_PEPPER,
    `${kind}:${masked}:${routeFamily}:${bucket}:${synthetic}`,
  );
  const record = await SecurityIncident.findOneAndUpdate(
    { groupKey },
    {
      $setOnInsert: { kind, subject: masked, routeFamily, firstSeenAt: now, synthetic },
      $set: { lastSeenAt: now },
      $inc: { count: 1 },
    },
    { upsert: true, new: true },
  );
  const severity = eventSeverity(kind, record.count);
  if (record.state === "resolved")
    await SecurityIncident.updateOne(
      { _id: record._id, state: "resolved", count: record.count },
      { $set: { state: "open" } },
    );
  if (record.severity !== severity)
    await SecurityIncident.updateOne(
      { _id: record._id, count: record.count },
      { $set: { severity } },
    );
  return record._id;
}
export function securityObserver(env) {
  return (req, res, next) => {
    req.security = { env };
    res.once("finish", () => {
      const first = req.path.split("/").filter(Boolean)[2];
      const family = families.has(first) ? first : "other";
      let kind = statuses[res.statusCode];
      if (req.security.reuse) kind = "session_reuse";
      if (
        !kind &&
        res.statusCode < 400 &&
        req.user?.role === "admin" &&
        family === "admin" &&
        ["POST", "PATCH", "PUT", "DELETE"].includes(req.method)
      )
        kind = "privileged_change";
      if (!kind) return;
      const subject = req.user?._id ? String(req.user._id) : (ipPrefix(req.ip) ?? "unknown");
      recordSecurityEvent({ env, kind, subject, routeFamily: family }).catch(() =>
        logger.warn("security event not persisted"),
      );
    });
    next();
  };
}
