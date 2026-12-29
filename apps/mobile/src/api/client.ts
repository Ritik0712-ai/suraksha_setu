import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import type { AuthSessionResponse, NormalizedApiError } from "@/api/types";
import { env } from "@/config/env";
import i18n from "@/i18n";
import { clearNativeCredentials, loadNativeCredentials } from "@/security/secureStorage";
import { useNetwork } from "@/stores/network";
import { useSession } from "@/stores/session";

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

export const http: AxiosInstance = axios.create({
  baseURL: env.apiBase,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
  },
});

const activeLanguage = () => i18n.resolvedLanguage || "hi";

http.interceptors.request.use((config) => {
  const token = useSession.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers["Accept-Language"] = activeLanguage();
  return config;
});

// Concurrency-safe single-flight refresh mutex:
// Simultaneous 401 TOKEN_EXPIRED responses share ONE /auth/native/refresh call
// so rotating refresh tokens are never reused by racing requests.
let inflightRefresh: Promise<AuthSessionResponse> | null = null;

export async function refreshNativeSession(): Promise<AuthSessionResponse> {
  if (!inflightRefresh) {
    inflightRefresh = (async () => {
      const creds = await loadNativeCredentials();
      if (!creds?.refreshToken) {
        throw new Error("NO_REFRESH_CREDENTIAL");
      }
      const res = await axios.post<{ data: AuthSessionResponse }>(
        `${env.apiBase}/auth/native/refresh`,
        { refreshToken: creds.refreshToken },
        {
          timeout: 15_000,
          headers: {
            "Accept-Language": activeLanguage(),
            "Content-Type": "application/json",
          },
        },
      );
      const sessionData = res.data.data;
      await useSession.getState().setSession(sessionData);
      return sessionData;
    })().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

http.interceptors.response.use(
  (response) => {
    useNetwork.getState().requestOk();
    return response;
  },
  async (error: AxiosError<{ error?: { code?: string; message?: string; details?: unknown[] } }>) => {
    const config = error.config as RetriableConfig | undefined;
    const { response } = error;

    if (!response) {
      if (!axios.isCancel(error)) {
        useNetwork.getState().requestFailed();
      }
      throw error;
    }

    useNetwork.getState().requestOk();

    const code = response.data?.error?.code;
    const url = config?.url ?? "";
    const isAuthCall = url.startsWith("/auth/") && !url.startsWith("/auth/me");

    if (response.status === 401 && config && !isAuthCall) {
      if (code === "TOKEN_EXPIRED" && !config._retried && env.flags.nativeAuth) {
        config._retried = true;
        try {
          const refreshed = await refreshNativeSession();
          config.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return http(config);
        } catch (refreshErr) {
          // On 401 / reuse detection, wipe local native refresh credentials immediately
          const refreshStatus = (refreshErr as AxiosError)?.response?.status;
          if (refreshStatus === 401 || refreshStatus === 403) {
            await clearNativeCredentials();
          }
          useSession.getState().expire();
          throw error;
        }
      }
      if (config.headers?.Authorization) {
        useSession.getState().expire();
      }
    }

    throw error;
  },
);

export function normalizeApiError(err: unknown): NormalizedApiError {
  if (!err || typeof err !== "object") {
    return { network: true, status: 0, code: "NETWORK", details: [] };
  }
  const maybeAxios = err as AxiosError<{
    error?: { code?: string; message?: string; details?: Array<{ field?: string; issue?: string }> };
  }>;
  if (!maybeAxios.response) {
    // Could also be a synthetic mock error thrown directly
    const direct = err as Partial<NormalizedApiError>;
    if (typeof direct.status === "number" && direct.code) {
      return {
        network: Boolean(direct.network),
        status: direct.status,
        code: direct.code,
        message: direct.message,
        details: direct.details ?? [],
      };
    }
    return { network: true, status: 0, code: "NETWORK", details: [] };
  }
  const payload = maybeAxios.response.data?.error ?? {};
  return {
    network: false,
    status: maybeAxios.response.status,
    code: payload.code ?? "INTERNAL",
    message: payload.message,
    details: payload.details ?? [],
  };
}
