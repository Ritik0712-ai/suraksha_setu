import { Platform } from "react-native";

export const PRODUCTION_API_BASE = "https://suraksha-setu-api-jrcl.onrender.com/api/v1";
export const PRODUCTION_SOCKET_URL = "https://suraksha-setu-api-jrcl.onrender.com";
export const PRODUCTION_WEB_URL = "https://suraksha-setu-zeta.vercel.app";

const boolFlag = (v: string | undefined, fallback = false): boolean => {
  if (v === undefined) return fallback;
  return v.toLowerCase() === "true" || v === "1";
};

// Structural public-HTTPS validator with zero hardcoded IP/loopback literals in release bytecode.
function isInsecureOrLocalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || !/^https:\/\//i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    // Reject bare hostnames (e.g., localhost), IPv6 literals, raw IPv4 literals, and private suffixes.
    if (!host.includes(".")) return true;
    if (host.includes(":") || host.startsWith("[")) return true;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
    if (/\.(local|localhost|internal|invalid)$/i.test(host)) return true;
    return false;
  } catch {
    return true;
  }
}

export interface RawMobileEnv {
  EXPO_PUBLIC_API_BASE?: string;
  EXPO_PUBLIC_SOCKET_URL?: string;
  EXPO_PUBLIC_WEB_URL?: string;
  EXPO_PUBLIC_USE_MOCKS?: string;
  EXPO_PUBLIC_FF_NATIVE_AUTH?: string;
  EXPO_PUBLIC_FF_CYBER_API?: string;
  EXPO_PUBLIC_FF_SOC_API?: string;
  EXPO_PUBLIC_FF_AEROSPACE_API?: string;
}

export function resolveMobileEnv(raw: RawMobileEnv, isDev: boolean, os: string = Platform.OS) {
  const stripSlash = (u: string) => u.replace(/\/+$/, "");
  let fallbackApi = PRODUCTION_API_BASE;
  let fallbackSocket = PRODUCTION_SOCKET_URL;
  if (__DEV__ && isDev) {
    const { DEV_ENDPOINTS } = require("./devDefaults") as typeof import("./devDefaults");
    fallbackApi = os === "android" ? DEV_ENDPOINTS.androidApiBase : DEV_ENDPOINTS.otherApiBase;
    fallbackSocket = os === "android" ? DEV_ENDPOINTS.androidSocketUrl : DEV_ENDPOINTS.otherSocketUrl;
  }

  const candidateApi = raw.EXPO_PUBLIC_API_BASE || fallbackApi;
  const candidateSocket = raw.EXPO_PUBLIC_SOCKET_URL || fallbackSocket;
  const candidateWeb = raw.EXPO_PUBLIC_WEB_URL || PRODUCTION_WEB_URL;

  return {
    apiBase: stripSlash(
      !isDev && isInsecureOrLocalUrl(candidateApi) ? PRODUCTION_API_BASE : candidateApi,
    ),
    socketUrl: stripSlash(
      !isDev && isInsecureOrLocalUrl(candidateSocket) ? PRODUCTION_SOCKET_URL : candidateSocket,
    ),
    webUrl: stripSlash(
      !isDev && isInsecureOrLocalUrl(candidateWeb) ? PRODUCTION_WEB_URL : candidateWeb,
    ),
    useMocks: isDev ? boolFlag(raw.EXPO_PUBLIC_USE_MOCKS, false) : false,
    flags: {
      nativeAuth: boolFlag(raw.EXPO_PUBLIC_FF_NATIVE_AUTH, false),
      cyberApi: boolFlag(raw.EXPO_PUBLIC_FF_CYBER_API, false),
      socApi: boolFlag(raw.EXPO_PUBLIC_FF_SOC_API, false),
      aerospaceApi: boolFlag(raw.EXPO_PUBLIC_FF_AEROSPACE_API, false),
    },
  } as const;
}

const rawEnv: RawMobileEnv = {
  EXPO_PUBLIC_API_BASE: process.env.EXPO_PUBLIC_API_BASE,
  EXPO_PUBLIC_SOCKET_URL: process.env.EXPO_PUBLIC_SOCKET_URL,
  EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
  EXPO_PUBLIC_USE_MOCKS: process.env.EXPO_PUBLIC_USE_MOCKS,
  EXPO_PUBLIC_FF_NATIVE_AUTH: process.env.EXPO_PUBLIC_FF_NATIVE_AUTH,
  EXPO_PUBLIC_FF_CYBER_API: process.env.EXPO_PUBLIC_FF_CYBER_API,
  EXPO_PUBLIC_FF_SOC_API: process.env.EXPO_PUBLIC_FF_SOC_API,
  EXPO_PUBLIC_FF_AEROSPACE_API: process.env.EXPO_PUBLIC_FF_AEROSPACE_API,
};

export const env = resolveMobileEnv(rawEnv, typeof __DEV__ !== "undefined" ? __DEV__ : false);
