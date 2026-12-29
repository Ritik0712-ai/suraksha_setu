import { io, type Socket } from "socket.io-client";
import { env } from "@/config/env";
import { useSession } from "@/stores/session";

// Real-time Socket.IO client matching apps/api/src/lib/realtime.js:
// path /socket.io, auth: { token: accessToken }, transports: ["websocket", "polling"].
// Clients never emit writes in v1; all mutations go through REST.

let socket: Socket | null = null;
let currentToken: string | null = null;

export function connectRealtime(): Socket | null {
  if (env.useMocks) return null;
  const token = useSession.getState().accessToken;
  if (!token) return null;

  if (socket && currentToken === token) {
    if (!socket.connected) socket.connect();
    return socket;
  }

  disconnectRealtime();
  currentToken = token;
  socket = io(env.socketUrl, {
    path: "/socket.io",
    transports: ["websocket", "polling"],
    auth: { token },
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 15000,
    timeout: 15000,
  });

  return socket;
}

export function getRealtimeSocket(): Socket | null {
  return socket;
}

export function disconnectRealtime(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  currentToken = null;
}
