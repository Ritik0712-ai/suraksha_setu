import { Router } from "express";
import { z } from "zod";
import {
  analyzeCyberInput,
  CYBER_RULE_VERSION,
  CYBER_VERDICTS,
  MAX_CYBER_INPUT,
} from "../../../../../shared/cyberAnalysis.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { CyberFeedback } from "../../models/CyberFeedback.js";
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const analysis = z
  .object({
    kind: z.enum(["link", "message", "qr"]),
    text: z.string().trim().min(1).max(MAX_CYBER_INPUT),
  })
  .strict();
const feedback = z.object({ verdict: z.enum(CYBER_VERDICTS), helpful: z.boolean() }).strict();
export function cyberRouter({ env }) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.post("/analyze", validate({ body: analysis }), (req, res) =>
    res.json({ data: analyzeCyberInput(req.body) }),
  );
  router.post(
    "/feedback",
    requireAuth(env),
    requireRole("citizen"),
    validate({ body: feedback }),
    wrap(async (req, res) => {
      await CyberFeedback.updateOne(
        { userId: req.user._id, version: CYBER_RULE_VERSION, verdict: req.body.verdict },
        { $set: { helpful: req.body.helpful } },
        { upsert: true },
      );
      res.json({ data: { ok: true } });
    }),
  );
  return router;
}
