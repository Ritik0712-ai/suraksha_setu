import { Platform } from "react-native";

const boolFlag = (v: string | undefined, fallback = false): boolean => {
  if (v === undefined) return fallback;
  return v.toLowerCase() === "true" || v === "1";
};

const defaultApiBase =
  Platform.OS === "android" ? "http://10.0.2.2:5000/api/v1" : "http://localhost:5000/api/v1";

const defaultSocketUrl =
  Platform.OS === "android" ? "http://10.0.2.2:5000" : "http://localhost:5000";

const rawMocks = boolFlag(process.env.EXPO_PUBLIC_USE_MOCKS, false);

export const env = {
  apiBase: (process.env.EXPO_PUBLIC_API_BASE || defaultApiBase).replace(/\/+$/, ""),
  socketUrl: (process.env.EXPO_PUBLIC_SOCKET_URL || defaultSocketUrl).replace(/\/+$/, ""),
  webUrl: (process.env.EXPO_PUBLIC_WEB_URL || "https://suraksha-setu-zeta.vercel.app").replace(
    /\/+$/,
    "",
  ),
  // Strictly dev-only: release builds cannot accidentally ship with mock fixtures active.
  useMocks: (typeof __DEV__ === "undefined" || __DEV__) ? rawMocks : false,
  flags: {
    nativeAuth: boolFlag(process.env.EXPO_PUBLIC_FF_NATIVE_AUTH, false),
    cyberApi: boolFlag(process.env.EXPO_PUBLIC_FF_CYBER_API, false),
    socApi: boolFlag(process.env.EXPO_PUBLIC_FF_SOC_API, false),
    aerospaceApi: boolFlag(process.env.EXPO_PUBLIC_FF_AEROSPACE_API, false),
  },
} as const;
