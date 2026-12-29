import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { http, refreshNativeSession } from "@/api/client";
import type { AuthSessionResponse } from "@/api/types";
import { loadNativeCredentials } from "@/security/secureStorage";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { useSession } from "@/stores/session";

const mockSecureMem = new Map<string, string>();
const mockAsyncMem = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockSecureMem.set(k, v);
  }),
  getItemAsync: jest.fn(async (k: string) => mockSecureMem.get(k) ?? null),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockSecureMem.delete(k);
  }),
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  setItem: jest.fn(async (k: string, v: string) => {
    mockAsyncMem.set(k, v);
  }),
  getItem: jest.fn(async (k: string) => mockAsyncMem.get(k) ?? null),
  removeItem: jest.fn(async (k: string) => {
    mockAsyncMem.delete(k);
  }),
  multiRemove: jest.fn(async (keys: string[]) => {
    keys.forEach((k) => mockAsyncMem.delete(k));
  }),
  multiGet: jest.fn(async (keys: string[]) => keys.map((k) => [k, mockAsyncMem.get(k) ?? null])),
}));

const SAMPLE_SESSION: AuthSessionResponse = {
  accessToken: "jwt-in-memory-access-token-1",
  expiresIn: 900,
  refreshToken: "opaque_native_refresh_token_43_chars_00001",
  refreshExpiresAt: "2027-01-28T00:00:00.000Z",
  familyId: "11111111-1111-4111-8111-111111111111",
  user: {
    id: "user-1",
    name: "Test Citizen",
    phone: "+919800000001",
    email: null,
    role: "citizen",
    status: "active",
    language: "hi",
    textSize: "md",
    gender: "female",
    jurisdictionId: "jur-mahodiya",
    villageOther: null,
    emergencyContactCount: 1,
    authority: null,
    mustChangePassword: false,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
};

describe("Native auth storage isolation & concurrency-safe refresh", () => {
  beforeEach(async () => {
    await useSession.getState().setGuest();
    await useOfflineQueue.getState().clearAllForLogout();
    mockSecureMem.clear();
    mockAsyncMem.clear();
    jest.clearAllMocks();
  });

  test("stores refresh token ONLY in OS SecureStore and keeps access token strictly in memory", async () => {
    await useSession.getState().setSession(SAMPLE_SESSION);

    expect(useSession.getState().accessToken).toBe("jwt-in-memory-access-token-1");
    const creds = await loadNativeCredentials();
    expect(creds?.refreshToken).toBe(SAMPLE_SESSION.refreshToken);
    expect(creds?.familyId).toBe(SAMPLE_SESSION.familyId);

    // Ensure neither accessToken nor refreshToken ever touched unencrypted AsyncStorage
    const allAsyncValues = [...mockAsyncMem.values()].join(" ");
    expect(allAsyncValues).not.toContain(SAMPLE_SESSION.accessToken);
    expect(allAsyncValues).not.toContain(SAMPLE_SESSION.refreshToken!);
    expect(SecureStore.setItemAsync).toHaveBeenCalled();
  });

  test("serializes concurrent refresh requests into a single /auth/native/refresh rotation call", async () => {
    await useSession.getState().setSession(SAMPLE_SESSION);
    const rotated: AuthSessionResponse = {
      ...SAMPLE_SESSION,
      accessToken: "jwt-rotated-access-2",
      refreshToken: "opaque_native_refresh_token_43_chars_00002",
    };

    const postSpy = jest
      .spyOn(axios, "post")
      .mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ data: { data: rotated } }), 25)),
      );

    const [r1, r2, r3] = await Promise.all([
      refreshNativeSession(),
      refreshNativeSession(),
      refreshNativeSession(),
    ]);

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(r1.accessToken).toBe("jwt-rotated-access-2");
    expect(r2.accessToken).toBe("jwt-rotated-access-2");
    expect(r3.accessToken).toBe("jwt-rotated-access-2");
    expect((await loadNativeCredentials())?.refreshToken).toBe(rotated.refreshToken);
    postSpy.mockRestore();
  });

  test("a delayed refresh cannot restore a logged-out account", async () => {
    await useSession.getState().setSession(SAMPLE_SESSION);
    let finish!: (value: { data: { data: AuthSessionResponse } }) => void;
    let started!: () => void;
    const requestStarted = new Promise<void>((resolve) => {
      started = resolve;
    });
    const postSpy = jest.spyOn(axios, "post").mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
          started();
        }),
    );
    try {
      const refresh = refreshNativeSession();
      const rejected = expect(refresh).rejects.toThrow("session changed");
      await requestStarted;
      await useSession.getState().setGuest({ endedByUser: true });
      finish({ data: { data: SAMPLE_SESSION } });
      await rejected;
      expect(useSession.getState().status).toBe("guest");
      expect(await loadNativeCredentials()).toBeNull();
    } finally {
      postSpy.mockRestore();
    }
  });

  test("a private response from the previous account is rejected", async () => {
    await useSession.getState().setSession(SAMPLE_SESSION);
    const originalAdapter = http.defaults.adapter;
    let finish!: () => void;
    let started!: () => void;
    const requestStarted = new Promise<void>((resolve) => {
      started = resolve;
    });
    http.defaults.adapter = (config) =>
      new Promise((resolve) => {
        finish = () =>
          resolve({ data: { private: true }, status: 200, statusText: "OK", headers: {}, config });
        started();
      });
    try {
      const request = http.get("/auth/me");
      const rejected = expect(request).rejects.toThrow("session changed");
      await requestStarted;
      await useSession.getState().setSession({
        ...SAMPLE_SESSION,
        user: { ...SAMPLE_SESSION.user, id: "user-2" },
      });
      finish();
      await rejected;
      expect(useSession.getState().user?.id).toBe("user-2");
    } finally {
      http.defaults.adapter = originalAdapter;
    }
  });

  test("legacy credentials migrate on rotation without storing the access token", async () => {
    mockSecureMem.set("ss_native_refresh_token_v1", SAMPLE_SESSION.refreshToken!);
    mockSecureMem.set("ss_native_family_id_v1", SAMPLE_SESSION.familyId!);
    mockSecureMem.set("ss_native_refresh_exp_v1", SAMPLE_SESSION.refreshExpiresAt!);
    expect((await loadNativeCredentials())?.refreshToken).toBe(SAMPLE_SESSION.refreshToken);
    await useSession.getState().setSession(SAMPLE_SESSION);
    expect(mockSecureMem.has("ss_native_credentials_v2")).toBe(true);
    expect(mockSecureMem.has("ss_native_refresh_token_v1")).toBe(false);
    expect([...mockSecureMem.values()].join(" ")).not.toContain(SAMPLE_SESSION.accessToken);
  });

  test("logout wipes SecureStore credentials, offline profile, and account-bound complaint drafts", async () => {
    await useSession.getState().setSession(SAMPLE_SESSION);
    await useOfflineQueue.getState().enqueueComplaint({
      userId: "user-1",
      idempotencyKey: "idem-1",
      category: "water_supply",
      landmark: "School handpump",
    });
    expect(useOfflineQueue.getState().drafts).toHaveLength(1);

    await useOfflineQueue.getState().clearAllForLogout();
    await useSession.getState().setGuest({ endedByUser: true });

    expect(useSession.getState().accessToken).toBeNull();
    expect(useSession.getState().status).toBe("guest");
    expect(await loadNativeCredentials()).toBeNull();
    expect(useOfflineQueue.getState().drafts).toHaveLength(0);
    expect(AsyncStorage.multiRemove).toHaveBeenCalled();
  });
});
