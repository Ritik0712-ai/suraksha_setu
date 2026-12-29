import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import type { AuthSessionResponse, NormalizedApiError } from "@/api/types";
import { env } from "@/config/env";
import i18n from "@/i18n";
import { loadNativeCredentials } from "@/security/secureStorage";
import { useNetwork } from "@/stores/network";
import { useSession } from "@/stores/session";

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
  _sessionEpoch?: number;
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
  const session = useSession.getState();
  const bound = config as RetriableConfig;
  if (bound._sessionEpoch !== undefined && bound._sessionEpoch !== session.epoch)
    throw new axios.CanceledError("session changed");
  const token = session.accessToken;
  if (token) bound._sessionEpoch ??= session.epoch;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  config.headers["Accept-Language"] = activeLanguage();
  return config;
});

// Concurrency-safe single-flight refresh mutex:
// Simultaneous 401 TOKEN_EXPIRED responses share ONE /auth/native/refresh call
// so rotating refresh tokens are never reused by racing requests.
let inflightRefresh: { epoch: number; promise: Promise<AuthSessionResponse> } | null = null;

export function refreshNativeSession(): Promise<AuthSessionResponse> {
  const before = useSession.getState();
  if (inflightRefresh?.epoch === before.epoch) return inflightRefresh.promise;
  const promise = (async () => {
    const creds = await loadNativeCredentials();
    if (useSession.getState().epoch !== before.epoch)
      throw new axios.CanceledError("session changed");
    if (!creds?.refreshToken) throw new Error("NO_REFRESH_CREDENTIAL");
    try {
      const res = await axios.post<{ data: AuthSessionResponse }>(
        `${env.apiBase}/auth/native/refresh`,
        { refreshToken: creds.refreshToken },
        {
          timeout: 15_000,
          headers: { "Accept-Language": activeLanguage(), "Content-Type": "application/json" },
        },
      );
      const data = res.data.data;
      if (
        useSession.getState().epoch !== before.epoch ||
        (before.user?.id && before.user.id !== data.user.id) ||
        (creds.familyId && creds.familyId !== data.familyId)
      )
        throw new axios.CanceledError("session changed");
      await useSession.getState().setSession(data, before.epoch);
      return data;
    } catch (error) {
      const status = (error as AxiosError)?.response?.status;
      if (useSession.getState().epoch === before.epoch && (status === 401 || status === 403))
        await useSession.getState().setGuest();
      throw error;
    }
  })().finally(() => {
    if (inflightRefresh?.promise === promise) inflightRefresh = null;
  });
  inflightRefresh = { epoch: before.epoch, promise };
  return promise;
}

http.interceptors.response.use(
  (response) => {
    const epoch = (response.config as RetriableConfig)._sessionEpoch;
    if (epoch !== undefined && useSession.getState().epoch !== epoch)
      throw new axios.CanceledError("session changed");
    useNetwork.getState().requestOk();
    return response;
  },
  async (
    error: AxiosError<{ error?: { code?: string; message?: string; details?: unknown[] } }>,
  ) => {
    const config = error.config as RetriableConfig | undefined;
    const { response } = error;
    if (config?._sessionEpoch !== undefined && config._sessionEpoch !== useSession.getState().epoch)
      throw new axios.CanceledError("session changed");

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
          if (!axios.isCancel(refreshErr) && config._sessionEpoch === useSession.getState().epoch)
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
    error?: {
      code?: string;
      message?: string;
      details?: Array<{ field?: string; issue?: string }>;
    };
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
