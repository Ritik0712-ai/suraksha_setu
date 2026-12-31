import { randomBytes } from "node:crypto";
import { z } from "zod";
import { keyring } from "../lib/protectedData.js";

const optional = z
  .string()
  .optional()
  .transform((v) => (v === "" ? undefined : v));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  API_BIND_HOST: optional,
  MONGODB_URI: optional,
  JWT_ACCESS_SECRET: optional,
  REFRESH_TOKEN_PEPPER: optional,
  CORS_ORIGINS: z
    .string()
    .prefault("http://localhost:5173")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  PUBLIC_APP_URL: z.string().default("http://localhost:5173"),
  // Optional override for waking the AI service from outside Render (lib/aiClient.js).
  AI_WAKE_URL: z.string().url().optional(),
  // Public URL of this API. Only used for photo URLs when photos are stored on local disk.
  API_PUBLIC_URL: optional,
  // Set by Render itself (the service's public https URL). The API pings it in the daytime to
  // stay awake on the free plan (src/jobs/keepAwake.js); unset locally, so nothing is pinged.
  RENDER_EXTERNAL_URL: optional,
  AUDIT_INTEGRITY_KEY: optional.refine((v) => !v || v.length >= 32, "use at least 32 characters"),
  DATA_ENCRYPTION_KEYS: optional,
  DATA_ENCRYPTION_ACTIVE_KEY: optional,
  STAFF_MFA_REQUIRED: z
    .enum(["0", "1"])
    .default("0")
    .transform((v) => v === "1"),
  EXPANSION_ENABLED: z
    .enum(["0", "1"])
    .default("0")
    .transform((v) => v === "1"),
  DATA_RETENTION_ENABLED: z
    .enum(["0", "1"])
    .default("0")
    .transform((value) => value === "1"),
  AUDIT_RETENTION_ENABLED: z
    .enum(["0", "1"])
    .default("1")
    .transform((value) => value === "1"),
  CLOUDINARY_URL: optional,
  // Temporary synthetic photo storage for an isolated hosted preview only.
  PREVIEW_EPHEMERAL_STORAGE: z
    .enum(["0", "1"])
    .default("0")
    .transform((v) => v === "1"),
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optional,
  SMTP_PASS: optional,
  MAIL_FROM: optional,
  // Backup SMTP (e.g. Brevo), used only when the primary fails (docs/02 §4.1).
  SMTP_FALLBACK_HOST: optional,
  SMTP_FALLBACK_PORT: z.coerce.number().int().positive().default(587),
  SMTP_FALLBACK_USER: optional,
  SMTP_FALLBACK_PASS: optional,
  // Brevo's HTTPS email API (free: 300 emails/day). Tried first when set: Render's free plan
  // blocks outbound SMTP ports, so SMTP only works locally or on other hosts.
  BREVO_API_KEY: optional,
  // Free Gmail relay (Google Apps Script web app, apps/api/mail-relay/Code.gs), tried before
  // Brevo: sends from the team's Gmail over HTTPS, no domain needed. Both must be set.
  MAIL_RELAY_URL: optional.refine((v) => !v || v.startsWith("https://"), "must be an https URL"),
  MAIL_RELAY_SECRET: optional.refine((v) => !v || v.length >= 24, "use at least 24 characters"),
  COMPLAINT_CLASSIFICATION_ENABLED: z
    .enum(["0", "1"])
    .default("1")
    .transform((v) => v === "1"),
  AI_BASE_URL: optional,
  AI_INTERNAL_KEY: optional,
  GOOGLE_PLACES_KEY: optional,
  // Hard cap on billed Places calls per IST day, per API instance (docs/02 §7.5 cost control).
  PLACES_DAILY_LIMIT: z.coerce.number().int().min(0).default(300),
  // development | preview | production — separates Cloudinary folders (docs/06 task 5.1).
  // Defaults to NODE_ENV, so a Vercel/Render preview can set "preview".
  APP_ENV: optional,
  // bcrypt cost (docs/02 SEC-02). Only tests may lower it.
  BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(12),
});

/** Parse and validate environment variables. Throws with a readable list of problems. */
export function loadEnv(source = process.env) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  const env = parsed.data;
  if (
    env.PREVIEW_EPHEMERAL_STORAGE &&
    (env.APP_ENV !== "preview" || !env.API_PUBLIC_URL?.startsWith("https://"))
  )
    throw new Error(
      "Preview ephemeral storage requires APP_ENV=preview and an HTTPS API_PUBLIC_URL",
    );
  if (Boolean(env.DATA_ENCRYPTION_KEYS) !== Boolean(env.DATA_ENCRYPTION_ACTIVE_KEY))
    throw new Error("Configure both DATA_ENCRYPTION_KEYS and DATA_ENCRYPTION_ACTIVE_KEY");
  try {
    keyring(env);
  } catch {
    throw new Error("Invalid data encryption key configuration");
  }
  if (env.STAFF_MFA_REQUIRED && !env.DATA_ENCRYPTION_KEYS)
    throw new Error("STAFF_MFA_REQUIRED needs a data encryption keyring");
  if (env.NODE_ENV === "production") {
    if (env.EXPANSION_ENABLED && (!env.DATA_ENCRYPTION_KEYS || !env.AUDIT_INTEGRITY_KEY))
      throw new Error("Production expansion requires encryption and audit integrity keys");
    const required = [
      "MONGODB_URI",
      "JWT_ACCESS_SECRET",
      "REFRESH_TOKEN_PEPPER",
      "AI_INTERNAL_KEY",
    ];
    const missing = required.filter((k) => !env[k]);
    if (missing.length)
      throw new Error(`Missing required env in production: ${missing.join(", ")}`);
    if (env.BCRYPT_COST < 12) throw new Error("BCRYPT_COST must be at least 12 in production");
  } else {
    // Outside production, missing secrets get a random per-process value so the API still boots.
    // Every restart then logs everyone out, which is fine for local development.
    for (const k of ["JWT_ACCESS_SECRET", "REFRESH_TOKEN_PEPPER"]) {
      if (!env[k]) env[k] = randomBytes(32).toString("base64url");
    }
  }
  return env;
}
