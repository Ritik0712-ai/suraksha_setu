import {
  PRODUCTION_API_BASE,
  PRODUCTION_SOCKET_URL,
  PRODUCTION_WEB_URL,
  resolveMobileEnv,
} from "@/config/env";

describe("Release build security hardening", () => {
  test("forces useMocks=false in release even when EXPO_PUBLIC_USE_MOCKS=true", () => {
    const resolved = resolveMobileEnv(
      {
        EXPO_PUBLIC_USE_MOCKS: "true",
        EXPO_PUBLIC_API_BASE: PRODUCTION_API_BASE,
        EXPO_PUBLIC_SOCKET_URL: PRODUCTION_SOCKET_URL,
      },
      false,
    );
    expect(resolved.useMocks).toBe(false);
    expect(resolved.apiBase).toBe(PRODUCTION_API_BASE);
    expect(resolved.socketUrl).toBe(PRODUCTION_SOCKET_URL);
  });

  test("rejects HTTP, localhost, emulator loopback, and RFC1918 LAN endpoints in release", () => {
    const badEndpoints = [
      "http://suraksha-setu-api-jrcl.onrender.com/api/v1",
      "http://10.0.2.2:5000/api/v1",
      "https://10.0.2.2:5055/api/v1",
      "http://127.0.0.1:5055/api/v1",
      "https://127.0.0.1:5055/api/v1",
      "http://localhost:5055/api/v1",
      "https://localhost:5055/api/v1",
      "https://192.168.1.42:5055/api/v1",
      "https://10.20.30.40:5055/api/v1",
      "https://172.16.0.10:5055/api/v1",
      "not-a-url",
    ];
    for (const bad of badEndpoints) {
      const resolved = resolveMobileEnv(
        {
          EXPO_PUBLIC_API_BASE: bad,
          EXPO_PUBLIC_SOCKET_URL: bad,
          EXPO_PUBLIC_WEB_URL: bad,
        },
        false,
      );
      expect(resolved.apiBase).toBe(PRODUCTION_API_BASE);
      expect(resolved.socketUrl).toBe(PRODUCTION_SOCKET_URL);
      expect(resolved.webUrl).toBe(PRODUCTION_WEB_URL);
    }
  });

  test("accepts valid HTTPS staging/production endpoints in release", () => {
    const resolved = resolveMobileEnv(
      {
        EXPO_PUBLIC_API_BASE: "https://staging.example.org/api/v1/",
        EXPO_PUBLIC_SOCKET_URL: "https://staging.example.org/",
        EXPO_PUBLIC_WEB_URL: "https://web.example.org/",
        EXPO_PUBLIC_FF_NATIVE_AUTH: "true",
      },
      false,
    );
    expect(resolved.apiBase).toBe("https://staging.example.org/api/v1");
    expect(resolved.socketUrl).toBe("https://staging.example.org");
    expect(resolved.webUrl).toBe("https://web.example.org");
    expect(resolved.flags.nativeAuth).toBe(true);
  });

  test("allows dev mock mode and loopback endpoints only when isDev=true", () => {
    const resolved = resolveMobileEnv(
      {
        EXPO_PUBLIC_USE_MOCKS: "true",
        EXPO_PUBLIC_API_BASE: "http://127.0.0.1:5055/api/v1",
        EXPO_PUBLIC_SOCKET_URL: "http://127.0.0.1:5055",
      },
      true,
    );
    expect(resolved.useMocks).toBe(true);
    expect(resolved.apiBase).toBe("http://127.0.0.1:5055/api/v1");
    expect(resolved.socketUrl).toBe("http://127.0.0.1:5055");
  });
});
