import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { AppError } from "../../lib/errors.js";
import { keyring, open, seal } from "../../lib/protectedData.js";
import { verifyPassword } from "../../lib/password.js";
import { User } from "../../models/User.js";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const base32 = (buff) => {
  let bits = 0,
    value = 0,
    result = "";
  for (const byte of buff) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      result += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits) result += alphabet[(value << (5 - bits)) & 31];
  return result;
};
export function totp(keyHex, counter) {
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", Buffer.from(keyHex, "hex")).update(bytes).digest();
  const at = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(at) & 0x7fffffff) % 1000000).padStart(6, "0");
}
const safeEqual = (a, b) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const counterNow = () => Math.floor(Date.now() / 30000);
const matchingCounter = (key, code) =>
  [counterNow(), counterNow() - 1, counterNow() + 1].find((n) => safeEqual(totp(key, n), code));
const context = (id) => `staff-mfa:${id}`;
const recoveryHash = (env, id, code) =>
  createHmac("sha256", env.REFRESH_TOKEN_PEPPER).update(`mfa-recovery:${id}:${code}`).digest("hex");
const invalid = () => new AppError("MFA_REQUIRED", "mfa_required");
function ringFor(env) {
  const ring = keyring(env);
  if (!ring) throw new AppError("FORBIDDEN", "mfa_unavailable");
  return ring;
}

export async function verifyMfa(user, code, env) {
  if (!user.mfa?.enabled) return;
  if (!code) throw invalid();
  if (/^\d{6}$/.test(code)) {
    const counter = matchingCounter(open(user.mfa.secret, ringFor(env), context(user._id)), code);
    if (counter === undefined) throw invalid();
    const result = await User.updateOne(
      { _id: user._id, "mfa.enabled": true, "mfa.lastCounter": { $lt: counter } },
      { $set: { "mfa.lastCounter": counter } },
    );
    if (!result.modifiedCount) throw invalid();
    return;
  }
  const hashed = recoveryHash(env, user._id, code);
  const result = await User.updateOne(
    { _id: user._id, "mfa.enabled": true, "mfa.recoveryHashes": hashed },
    { $pull: { "mfa.recoveryHashes": hashed } },
  );
  if (!result.modifiedCount) throw invalid();
}
export async function startEnrollment(id, { password, code }, env) {
  const user = await User.findById(id).select("+passwordHash +mfa");
  if (!user || user.role === "citizen" || !(await verifyPassword(password, user.passwordHash)))
    throw new AppError("FORBIDDEN");
  if (user.mfa?.enabled) await verifyMfa(user, code, env);
  const ring = ringFor(env);
  const secret = randomBytes(20);
  const sealed = seal(secret.toString("hex"), ring, context(id));
  const pending = { pending: sealed, pendingExpiresAt: new Date(Date.now() + 10 * 60000) };
  const update = user.mfa
    ? { $set: { "mfa.pending": pending.pending, "mfa.pendingExpiresAt": pending.pendingExpiresAt } }
    : { $set: { mfa: pending } };
  await User.updateOne({ _id: id }, update);
  return { secret: base32(secret), expiresIn: 600 };
}
export async function confirmEnrollment(id, code, env) {
  const user = await User.findById(id).select("+mfa");
  if (!user?.mfa?.pending || user.mfa.pendingExpiresAt <= new Date() || user.role === "citizen")
    throw invalid();
  const counter = matchingCounter(open(user.mfa.pending, ringFor(env), context(id)), code);
  if (counter === undefined) throw invalid();
  const recoveryCodes = Array.from({ length: 8 }, () => randomBytes(12).toString("base64url"));
  const update = await User.updateOne(
    {
      _id: id,
      "mfa.pending.ciphertext": user.mfa.pending.ciphertext,
      "mfa.pendingExpiresAt": { $gt: new Date() },
    },
    {
      $set: {
        mfa: {
          enabled: true,
          secret: user.mfa.pending,
          lastCounter: counter,
          recoveryHashes: recoveryCodes.map((c) => recoveryHash(env, id, c)),
        },
      },
    },
  );
  if (!update.modifiedCount) throw invalid();
  return recoveryCodes;
}
