import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { SecurityIncident } from "../../models/SecurityIncident.js";
import { audit } from "../../lib/audit.js";
import { AppError } from "../../lib/errors.js";
import { objectId } from "../auth/schemas.js";
import { verifyIntegrity } from "./ledger.js";
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
export function securityRouter({ env }) {
  const r = Router();
  r.use(requireAuth(env), requireRole("admin"));
  r.get(
    "/incidents",
    wrap(async (_req, res) =>
      res.json({
        data: await SecurityIncident.find()
          .select("-groupKey -__v")
          .sort({ lastSeenAt: -1 })
          .limit(100)
          .lean(),
      }),
    ),
  );
  r.patch(
    "/incidents/:id",
    validate({
      params: z.object({ id: objectId }),
      body: z
        .object({
          state: z.enum(["acknowledged", "resolved"]),
          note: z.string().trim().max(400).optional(),
        })
        .strict(),
    }),
    wrap(async (req, res) => {
      const row = await SecurityIncident.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            state: req.body.state,
            note: req.body.note,
            reviewedBy: req.user._id,
            reviewedAt: new Date(),
          },
        },
        { new: true, runValidators: true },
      ).select("-groupKey -__v");
      if (!row) throw new AppError("NOT_FOUND");
      await audit(req, {
        action: "security.incident_reviewed",
        targetType: "security_incidents",
        targetId: row._id,
        changes: { state: req.body.state },
      });
      res.json({ data: row });
    }),
  );
  r.post(
    "/integrity/verify",
    validate({
      body: z
        .object({
          checkpoint: z
            .object({ seq: z.number().int().min(1), hash: z.string().regex(/^[a-f0-9]{64}$/) })
            .optional(),
        })
        .strict(),
    }),
    wrap(async (req, res) => {
      if (!env.AUDIT_INTEGRITY_KEY) throw new AppError("FORBIDDEN");
      res.json({ data: await verifyIntegrity(env.AUDIT_INTEGRITY_KEY, req.body.checkpoint) });
    }),
  );
  return r;
}
