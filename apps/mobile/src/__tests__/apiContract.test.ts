jest.mock("@react-native-async-storage/async-storage", () => ({
  setItem: jest.fn(async () => {}),
  getItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => {}),
  multiRemove: jest.fn(async () => {}),
  multiGet: jest.fn(async () => []),
}));

jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  setItemAsync: jest.fn(async () => {}),
  getItemAsync: jest.fn(async () => null),
  deleteItemAsync: jest.fn(async () => {}),
}));

import { normalizeApiError } from "@/api/client";
import { mockApi } from "@/api/mockAdapter";

describe("API error contract & dev-only mock fixture contract", () => {
  test("normalizes backend error envelopes and network failures consistently", () => {
    const netErr = normalizeApiError(new Error("Network Error"));
    expect(netErr).toEqual({ network: true, status: 0, code: "NETWORK", details: [] });

    const validationErr = normalizeApiError({
      response: {
        status: 400,
        data: {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid mobile number",
            details: [{ field: "phone", issue: "invalid_phone" }],
          },
        },
      },
    });
    expect(validationErr).toEqual({
      network: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid mobile number",
      details: [{ field: "phone", issue: "invalid_phone" }],
    });

    const expiredErr = normalizeApiError({
      response: { status: 401, data: { error: { code: "TOKEN_EXPIRED", message: "Expired" } } },
    });
    expect(expiredErr.code).toBe("TOKEN_EXPIRED");
    expect(expiredErr.status).toBe(401);
  });

  test("mock adapter returns valid NativeTokens, SOS, Complaint, Eligibility, Sahayak, and SOC DTOs", async () => {
    const citizenLogin = await mockApi.login("9800000001");
    expect(citizenLogin.user.role).toBe("citizen");
    expect(citizenLogin.expiresIn).toBe(900);
    expect(citizenLogin.refreshToken).toBeTruthy();
    expect(citizenLogin.familyId).toBeTruthy();

    const officerLogin = await mockApi.login("9800000099");
    expect(officerLogin.user.role).toBe("authority");

    const sos = await mockApi.triggerSos({ source: "gps", lat: 23.2032, lng: 77.0844, accuracyM: 12 });
    expect(sos.status).toBe("ACTIVE");
    expect(sos.approximate).toBe(false);
    expect(sos.smsBody).toContain("Suraksha Setu");

    const resolved = await mockApi.resolveSos();
    expect(resolved.status).toBe("RESOLVED_SAFE");

    const elig = await mockApi.eligibility({ gender: "female", occupation: "farmer_own_land" });
    expect(elig.counts.likely).toBeGreaterThanOrEqual(1);

    const chat = await mockApi.startChatSession("letter", "panchayat_complaint");
    const updatedChat = await mockApi.sendChatMessage(chat.id, "Handpump broken near school");
    expect(updatedChat.messages.some((m) => Boolean(m.letter))).toBe(true);

    const emergencyChat = await mockApi.sendChatMessage(chat.id, "bachao someone attacking me");
    expect(emergencyChat.messages.at(-1)?.intent).toBe("emergency");

    const soc = await mockApi.socEvents();
    expect(soc.length).toBeGreaterThan(0);
    expect(soc.every((e) => e.synthetic)).toBe(true);
  });
});
