import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { User } from "../../models/User.js";
import { startEnrollment, confirmEnrollment } from "./mfa.js";
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
export function mfaRouter({ env, auth, limiters }) {
  const router = Router();
  router.use(requireAuth(env), requireRole("authority", "admin"));
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.get(
    "/",
    wrap(async (req, res) => {
      const user = await User.findById(req.user._id).select("+mfa");
      res.json({
        data: {
          enabled: Boolean(user.mfa?.enabled),
          configured: Boolean(env.DATA_ENCRYPTION_KEYS && env.DATA_ENCRYPTION_ACTIVE_KEY),
        },
      });
    }),
  );
  router.post(
    "/enroll",
    limiters.passwordReset,
    validate({
      body: z
        .object({
          password: z.string().min(1).max(200),
          code: z.string().min(6).max(32).optional(),
        })
        .strict(),
    }),
    wrap(async (req, res) =>
      res.json({ data: await startEnrollment(req.user._id, req.body, env) }),
    ),
  );
  router.post(
    "/confirm",
    limiters.login,
    validate({ body: z.object({ code: z.string().regex(/^\d{6}$/) }).strict() }),
    wrap(async (req, res) => {
      const recoveryCodes = await confirmEnrollment(req.user._id, req.body.code, env);
      await auth.logoutAll(req.user._id);
      res.json({ data: { recoveryCodes, reauthenticate: true } });
    }),
  );
  return router;
}
