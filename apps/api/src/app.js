import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import { pinoHttp } from "pino-http";
import { logger, serializeRequest } from "./lib/logger.js";
import { createMailer } from "./lib/mailer.js";
import { createAuthLimiters } from "./middleware/rateLimits.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { createAuthService } from "./modules/auth/service.js";
import { aerialRouter } from "./modules/aerial/routes.js";
import { securityObserver } from "./modules/security/events.js";
import { securityRouter } from "./modules/security/routes.js";
import { mfaRouter } from "./modules/security/mfaRoutes.js";
import { cyberRouter } from "./modules/cyber/routes.js";
import { nativeAuthRouter } from "./modules/auth/native.js";
import { authRouter } from "./modules/auth/routes.js";
import { usersRouter } from "./modules/users/routes.js";
import { adminRouter } from "./modules/admin/routes.js";
import { savedSchemesRouter, schemesRouter } from "./modules/schemes/routes.js";
import { emergencyRouter } from "./modules/emergency/routes.js";
import { donorsRouter } from "./modules/donors/routes.js";
import { jurisdictionsRouter } from "./modules/jurisdictions/routes.js";
import { createSosService } from "./modules/sos/service.js";
import { sosRouter, trackRouter } from "./modules/sos/routes.js";
import { createComplaintService } from "./modules/complaints/service.js";
import { complaintsRouter, filesRouter } from "./modules/complaints/routes.js";
import { createComplaintManager } from "./modules/complaints/manage.js";
import { notificationsRouter } from "./modules/notifications/routes.js";
import { eventsRouter } from "./modules/events/routes.js";
import { chatRouter } from "./modules/chat/routes.js";
import { feedbackRouter } from "./modules/feedback/routes.js";
import { createAiClient } from "./lib/aiClient.js";
import { noopRealtime } from "./lib/realtime.js";
import { createStorage } from "./lib/storage.js";
import { healthRouter } from "./routes/health.js";

/**
 * @param deps.env         parsed env (config/env.js)
 * @param deps.fetchImpl   injectable fetch (health check)
 * @param deps.mailer      injectable mailer ({ send(to, subject, text) })
 * @param deps.realtime    Socket.IO emitter (lib/realtime.js); a no-op when omitted
 * @param deps.rateLimits  false disables auth rate limits (tests of other behaviour)
 * @param deps.storage     photo storage (lib/storage.js); from env when omitted
 * @param deps.ai          AI service client (lib/aiClient.js); from env when omitted
 */
export function createApp({
  env,
  fetchImpl,
  mailer,
  realtime = noopRealtime,
  rateLimits = true,
  storage = createStorage(env, { fetchImpl }),
  ai = createAiClient({ env, fetchImpl }),
} = {}) {
  const app = express();
  const mail = mailer ?? createMailer(env);
  const auth = createAuthService({ env, mailer: mail });
  const sos = createSosService({ env, mailer: mail, realtime });
  const complaints = createComplaintService({ realtime, storage, ai, env });
  const manager = createComplaintManager({ realtime, storage, mailer: mail, env });
  const limiters = createAuthLimiters(rateLimits, env);

  app.disable("x-powered-by");
  app.set("trust proxy", 1); // Render / Vercel sit in front of us
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.CORS_ORIGINS.includes(origin)),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  app.use(pinoHttp({ logger, serializers: { req: serializeRequest } }));

  if (env.EXPANSION_ENABLED) app.use(securityObserver(env));
  const v1 = express.Router();
  // API payloads can include access credentials, precise locations or personal details.
  // Prevent browser/shared proxy persistence, including public SOS tracking responses.
  v1.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  v1.use("/health", healthRouter({ env, fetchImpl }));
  // Emergency actions must remain available even when other API calls exhaust the budget.
  v1.use("/sos", sosRouter({ env, sos }));
  v1.use(limiters.general);
  v1.get("/features", (_req, res) =>
    res.json({
      data: {
        contractVersion: "1.1",
        nativeAuth: env.EXPANSION_ENABLED,
        cyberCentre: env.EXPANSION_ENABLED,
        securityOperations: env.EXPANSION_ENABLED,
        aerialMonitoring: env.EXPANSION_ENABLED,
      },
    }),
  );
  if (env.EXPANSION_ENABLED) v1.use("/auth/native", nativeAuthRouter({ env, auth, limiters }));
  if (env.EXPANSION_ENABLED) {
    v1.use("/security/mfa", mfaRouter({ env, auth, limiters }));
    v1.use("/security", securityRouter({ env }));
    v1.use("/cyber", cyberRouter({ env }));
    v1.use("/aerial", aerialRouter({ env, storage }));
  }
  v1.use("/auth", authRouter({ env, auth, limiters }));
  v1.use("/users/me/saved-schemes", savedSchemesRouter({ env }));
  v1.use("/users", usersRouter({ env, auth }));
  v1.use("/admin", adminRouter({ env, auth, realtime }));
  v1.use("/schemes", schemesRouter({ env }));
  v1.use("/donors", donorsRouter({ env }));
  v1.use("/emergency", emergencyRouter({ env, fetchImpl, limiter: limiters.nearby }));
  v1.use("/jurisdictions", jurisdictionsRouter());
  v1.use("/track", trackRouter({ sos, limiter: limiters.track }));
  v1.use("/complaints", complaintsRouter({ env, complaints, manager, ai }));
  v1.use("/notifications", notificationsRouter({ env }));
  v1.use("/chat", chatRouter({ env, ai }));
  v1.use("/feedback", feedbackRouter({ env }));
  v1.use(eventsRouter({ env, limiter: limiters.events }));
  v1.use("/files", filesRouter({ storage }));
  app.use("/api/v1", v1);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
