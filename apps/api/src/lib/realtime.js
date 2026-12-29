import { Server } from "socket.io";
import { logger } from "./logger.js";
import { verifyAccessToken } from "./tokens.js";
import { assertNativeSession, loadUser, onUserInvalidated } from "../middleware/auth.js";

// Rooms (docs/02 §7.4, docs/05 §7.6):
//   user:<id>  every logged-in user          → notification:new, sos:acknowledged, sos:updated
//   jur:<id>   authority, per jurisdiction    → sos:new, sos:location, sos:updated, complaint:new
//   admin      admins                         → everything
// Clients never send events in v1: all writes go through REST (one validation path).

const ids = (list) => (list ?? []).map(String);

/** Emitter interface used by services. `createRealtime` and `createRealtimeRecorder` implement it. */
function emitterFor(io) {
  return {
    /** To every officer whose jurisdiction is in the document's ancestors, plus admins. */
    toScope(doc, event, payload) {
      const rooms = ["admin"];
      for (const id of ids(doc.jurisdictionAncestors)) {
        if (event.startsWith("complaint:")) {
          rooms.push(`jur:${id}:all`);
          if (doc.departmentId) rooms.push(`jur:${id}:dept:${doc.departmentId}`);
        } else rooms.push(`jur:${id}`);
      }
      io.to(rooms).emit(event, payload);
    },
    toUser(userId, event, payload) {
      io.to(`user:${userId}`).emit(event, payload);
    },
  };
}

export function createRealtime(httpServer, env) {
  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: { origin: env.CORS_ORIGINS, credentials: true },
    // Long-polling fallback matters on weak rural networks (docs/02 ADR-10).
    transports: ["websocket", "polling"],
  });

  // Revoke sensitive room membership immediately on local account/role/session changes.
  // The periodic check remains a backstop for database changes outside this process.
  const unsubscribe = onUserInvalidated((id) => io.in(`user:${id}`).disconnectSockets(true));
  httpServer.once("close", unsubscribe);

  // Handshake auth: same checks as requireAuth (docs/05 §7.4, §7.6).
  io.use(async (socket, next) => {
    try {
      const payload = verifyAccessToken(socket.handshake.auth?.token, env.JWT_ACCESS_SECRET);
      const user = await loadUser(payload.sub);
      if (!user || user.status !== "active" || user.tokenVersion !== payload.ver)
        return next(new Error("UNAUTHENTICATED"));
      await assertNativeSession(payload);
      socket.data.user = user;
      socket.data.auth = payload;
      next();
    } catch (err) {
      next(new Error(err.code ?? "UNAUTHENTICATED"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;
    socket.join(`user:${user._id}`);
    if (user.role === "admin") socket.join("admin");
    if (user.role === "authority") {
      for (const j of ids(user.authority?.jurisdictionIds)) {
        socket.join(`jur:${j}`);
        socket.join(
          user.authority?.departmentId
            ? `jur:${j}:dept:${user.authority.departmentId}`
            : `jur:${j}:all`,
        );
      }
    }
    const token = socket.data.auth;
    const expiry = setTimeout(
      () => socket.disconnect(true),
      Math.max(0, token.exp * 1000 - Date.now()),
    );
    const check = setInterval(async () => {
      try {
        const fresh = await loadUser(token.sub);
        if (
          !fresh ||
          fresh.status !== "active" ||
          fresh.tokenVersion !== token.ver ||
          fresh.role !== user.role ||
          JSON.stringify(fresh.authority) !== JSON.stringify(user.authority)
        ) {
          socket.disconnect(true);
          return;
        }
        await assertNativeSession(token);
      } catch {
        socket.disconnect(true);
      }
    }, 15_000);
    expiry.unref?.();
    check.unref?.();
    socket.once("disconnect", () => {
      clearTimeout(expiry);
      clearInterval(check);
    });
    logger.debug({ role: user.role }, "socket connected");
  });

  return { io, ...emitterFor(io) };
}

/** In-memory stand-in for tests and scripts: records every emit. */
export function createRealtimeRecorder() {
  const events = [];
  return {
    events,
    toScope(doc, event, payload) {
      events.push({ to: "scope", rooms: ids(doc.jurisdictionAncestors), event, payload });
    },
    toUser(userId, event, payload) {
      events.push({ to: "user", userId: String(userId), event, payload });
    },
  };
}

export const noopRealtime = { toScope() {}, toUser() {} };
