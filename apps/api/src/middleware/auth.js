import { AppError } from "../lib/errors.js";
import { verifyAccessToken } from "../lib/tokens.js";
import { Session } from "../models/Session.js";
import { User } from "../models/User.js";

// docs/05 §7.4: verify the access token, then load { _id, role, status, tokenVersion, authority }
// for the user, cached for 60 s. Anything that changes those fields must call invalidateUser().
const CACHE_TTL_MS = 60_000;
const cache = new Map();
const invalidationListeners = new Set();

export function onUserInvalidated(listener) {
  invalidationListeners.add(listener);
  return () => invalidationListeners.delete(listener);
}

export function invalidateUser(userId) {
  const id = String(userId);
  cache.delete(id);
  for (const listener of invalidationListeners) listener(id);
}

/** Cached user lookup shared by REST auth and the Socket.IO handshake. */
export async function loadUser(id) {
  const hit = cache.get(id);
  if (hit && hit.expires > Date.now()) return hit.user;
  const user = await User.findById(id)
    .select("_id role status tokenVersion authority jurisdictionId")
    .lean();
  if (user) {
    // A bounded cache for long-lived servers; expired/missing users never authorize requests.
    if (cache.size >= 5000) cache.delete(cache.keys().next().value);
    cache.set(id, { user, expires: Date.now() + CACHE_TTL_MS });
  }
  return user;
}

export function readAccessToken(req, env) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new AppError("UNAUTHENTICATED");
  return verifyAccessToken(token, env.JWT_ACCESS_SECRET);
}

export async function assertNativeSession(payload) {
  if (!payload.nativeFamilyId) return;
  const active = await Session.exists({
    userId: payload.sub,
    familyId: payload.nativeFamilyId,
    channel: "native",
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!active) throw new AppError("UNAUTHENTICATED");
}

export function requireAuth(env) {
  return async (req, _res, next) => {
    try {
      const payload = readAccessToken(req, env);
      const user = await loadUser(payload.sub);
      if (!user || user.status !== "active" || user.tokenVersion !== payload.ver)
        throw new AppError("UNAUTHENTICATED");

      await assertNativeSession(payload);
      req.auth = payload;
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** requireRole("authority", "admin") — use after requireAuth. */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new AppError("FORBIDDEN"));
    next();
  };
}

/**
 * Like requireAuth, but anonymous requests go through (req.user stays undefined). A bad or
 * expired token is treated as anonymous too: public endpoints never fail because of it.
 */
export function optionalAuth(env) {
  const strict = requireAuth(env);
  return (req, res, next) => {
    if (!req.headers.authorization) return next();
    strict(req, res, (err) => {
      if (err) req.user = undefined;
      next();
    });
  };
}
