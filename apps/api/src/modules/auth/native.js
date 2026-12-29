import { Router } from "express";
import { z } from "zod";
import { AppError } from "../../lib/errors.js";
import { ACCESS_TOKEN_TTL_SEC } from "../../lib/tokens.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { changePasswordBody, loginBody, registerBody } from "./schemas.js";

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const refreshBody = z.object({ refreshToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }).strict();
const family = z.object({ familyId: z.uuid() });

export function nativeAuthRouter({ env, auth, limiters }) {
  const router = Router();
  const authed = requireAuth(env);
  const native = (req, _res, next) =>
    req.auth.nativeFamilyId ? next() : next(new AppError("FORBIDDEN"));
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  const send = (res, tokens, status = 200) =>
    res.status(status).json({
      data: {
        accessToken: tokens.accessToken,
        expiresIn: ACCESS_TOKEN_TTL_SEC,
        user: tokens.user.toSelfJSON(),
        refreshToken: tokens.refreshToken,
        refreshExpiresAt: tokens.refreshExpiresAt,
        familyId: tokens.familyId,
      },
    });
  router.post(
    "/register",
    limiters.register,
    validate({ body: registerBody }),
    wrap(async (req, res) => send(res, await auth.register(req.body, req, "native"), 201)),
  );
  router.post(
    "/login",
    limiters.login,
    validate({ body: loginBody }),
    wrap(async (req, res) => send(res, await auth.login(req.body, req, "native"))),
  );
  router.post(
    "/refresh",
    validate({ body: refreshBody }),
    wrap(async (req, res) => send(res, await auth.refresh(req.body.refreshToken, req, "native"))),
  );
  router.post(
    "/logout",
    authed,
    native,
    wrap(async (req, res) => {
      await auth.revokeNativeFamily(req.user._id, req.auth.nativeFamilyId);
      res.json({ data: { ok: true } });
    }),
  );
  router.get(
    "/sessions",
    authed,
    wrap(async (req, res) => res.json({ data: await auth.nativeSessions(req.user._id) })),
  );
  router.delete(
    "/sessions/:familyId",
    authed,
    validate({ params: family }),
    wrap(async (req, res) => {
      await auth.revokeNativeFamily(req.user._id, req.params.familyId);
      res.json({ data: { ok: true } });
    }),
  );
  router.put(
    "/password",
    authed,
    native,
    validate({ body: changePasswordBody }),
    wrap(async (req, res) =>
      send(res, await auth.changePassword(req.user._id, req.body, req, "native")),
    ),
  );
  return router;
}
