import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import React from "react";
import { StyleSheet } from "react-native";
import i18n from "@/i18n";
import { clearNativeCredentials } from "@/security/secureStorage";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { useToast } from "@/stores/toast";
import PortalComplaintManageScreen from "../../app/portal/complaint/[id]";
import ProfileScreen from "../../app/(tabs)/profile";

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockSetStatus = jest.fn();
const mockGetComplaint = jest.fn();
const mockMfaStatus = jest.fn();
const mockMfaEnroll = jest.fn();
const mockMfaConfirm = jest.fn();
const mockNativeSessions = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({ id: "c-test-1" }),
  useSegments: () => [],
}));

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

jest.mock("@/config/env", () => ({
  env: {
    apiBase: "https://suraksha-setu-staging-api.onrender.com/api/v1",
    socketUrl: "https://suraksha-setu-staging-api.onrender.com",
    webUrl: "https://suraksha-setu-git-integration-co-244a2d-ritik-agarwals-projects.vercel.app",
    useMocks: false,
    flags: {
      nativeAuth: true,
      cyberApi: true,
      socApi: true,
      aerospaceApi: true,
    },
  },
}));

jest.mock("@/security/secureStorage", () => ({
  saveNativeCredentials: jest.fn(async () => {}),
  loadNativeCredentials: jest.fn(async () => null),
  clearNativeCredentials: jest.fn(async () => {}),
}));

jest.mock("@/api/endpoints", () => ({
  complaintsApi: {
    get: (...args: unknown[]) => mockGetComplaint(...args),
    setStatus: (...args: unknown[]) => mockSetStatus(...args),
    revealPhone: jest.fn(),
    resolutionPhoto: jest.fn(),
  },
  authApi: {
    nativeSessions: (...args: unknown[]) => mockNativeSessions(...args),
    logout: jest.fn(async () => {}),
    logoutAll: jest.fn(async () => {}),
    revokeNativeSession: jest.fn(async () => {}),
  },
  mfaApi: {
    status: (...args: unknown[]) => mockMfaStatus(...args),
    enroll: (...args: unknown[]) => mockMfaEnroll(...args),
    confirm: (...args: unknown[]) => mockMfaConfirm(...args),
  },
  usersApi: {
    update: jest.fn(),
    remove: jest.fn(),
  },
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  setItem: jest.fn(async () => {}),
  getItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => {}),
  multiRemove: jest.fn(async () => {}),
  multiGet: jest.fn(async () => []),
}));

jest.mock("react-native-safe-area-context", () => {
  const { View } = require("react-native");
  return {
    SafeAreaView: View,
    SafeAreaProvider: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock("react-native-svg", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: View,
    Circle: View,
    Polygon: View,
    Polyline: View,
  };
});

const SAMPLE_COMPLAINT = {
  id: "c-test-1",
  complaintNo: "SS-2026-009999",
  category: "water_supply",
  status: "SUBMITTED",
  description: "Synthetic water supply complaint",
  landmark: "Mahodiya Ward 2",
  village: { hi: "महोदिया", en: "Mahodiya" },
  location: null,
  locationAccuracyM: null,
  imageUrl: null,
  resolutionImageUrl: null,
  aiSuggestion: null,
  rejection: null,
  department: null,
  citizen: null,
  timeline: [],
  createdAt: "2026-12-30T10:00:00.000Z",
  updatedAt: "2026-12-30T10:00:00.000Z",
};

const SAMPLE_STAFF_USER = {
  id: "staff-1",
  name: "Test Officer",
  phone: "+919000000000",
  email: null,
  role: "authority" as const,
  status: "active" as const,
  language: "en" as const,
  textSize: "lg" as const,
  gender: null,
  jurisdictionId: null,
  villageOther: null,
  emergencyContactCount: 0,
  authority: { title: "GP Secretary", jurisdictionIds: [], departmentId: null },
  mustChangePassword: false,
  createdAt: "2026-12-30T10:00:00.000Z",
};

function makeQc() {
  return new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
}

describe("Staff acceptance defect regressions (beta.5)", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await usePreferences.getState().setLanguage("en", true);
    await usePreferences.getState().setTextSize("lg");
    expect(i18n.resolvedLanguage).toBe("en");
    mockGetComplaint.mockResolvedValue({ ...SAMPLE_COMPLAINT });
    mockSetStatus.mockResolvedValue({ ...SAMPLE_COMPLAINT, status: "REJECTED" });
    mockNativeSessions.mockResolvedValue([]);
    mockMfaStatus.mockResolvedValue({ enabled: false, configured: true });
    mockMfaEnroll.mockResolvedValue({ secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", expiresIn: 600 });
    useSession.setState({
      status: "authed",
      accessToken: "in-memory-token",
      familyId: "fam-1",
      user: SAMPLE_STAFF_USER,
      offlineContacts: [],
      knownAccounts: [],
      endedByUser: false,
      epoch: 1,
    });
  });

  afterEach(() => {
    useToast.getState().clear();
  });

  test("validates required rejection code and 'other' explanation, and submits compliant rejection payload", async () => {
    const qc = makeQc();
    const { getByText, getByLabelText, queryByText, unmount } = await render(
      <QueryClientProvider client={qc}>
        <PortalComplaintManageScreen />
      </QueryClientProvider>,
    );
    try {
      await waitFor(() => expect(getByText("SS-2026-009999")).toBeTruthy());

      // Selecting Rejected without a reason blocks submission client-side.
      await fireEvent.press(getByText("Rejected"));
      await fireEvent.press(getByText("Save"));
      expect(getByText("Select a rejection reason before saving.")).toBeTruthy();
      expect(mockSetStatus).not.toHaveBeenCalled();

      // Selecting Other without explanation blocks submission client-side.
      await fireEvent.press(getByText("Other"));
      await fireEvent.press(getByText("Save"));
      expect(getByText("Please explain the rejection reason when 'Other' is selected.")).toBeTruthy();
      expect(mockSetStatus).not.toHaveBeenCalled();

      // Selecting a non-other reason submits code without requiring explanation text.
      await fireEvent.press(getByText("Already reported"));
      await fireEvent.press(getByText("Save"));
      await waitFor(() =>
        expect(mockSetStatus).toHaveBeenCalledWith("c-test-1", {
          status: "REJECTED",
          publicNote: undefined,
          internalNote: undefined,
          rejection: { code: "duplicate" },
        }),
      );

      // Selecting Other with explanation submits both code and trimmed text.
      mockSetStatus.mockClear();
      await fireEvent.press(getByText("Rejected"));
      await fireEvent.press(getByText("Other"));
      await fireEvent.changeText(
        getByLabelText("Explain (shown to the citizen)"),
        "  Duplicate report from ward 2  ",
      );
      await fireEvent.press(getByText("Save"));
      await waitFor(() =>
        expect(mockSetStatus).toHaveBeenCalledWith("c-test-1", {
          status: "REJECTED",
          publicNote: undefined,
          internalNote: undefined,
          rejection: { code: "other", text: "Duplicate report from ward 2" },
        }),
      );

      // Switching to Verified sends no rejection payload.
      mockSetStatus.mockClear();
      await fireEvent.press(getByText("Verified"));
      expect(queryByText("Reason")).toBeNull();
      await fireEvent.press(getByText("Save"));
      await waitFor(() =>
        expect(mockSetStatus).toHaveBeenCalledWith("c-test-1", {
          status: "VERIFIED",
          publicNote: undefined,
          internalNote: undefined,
        }),
      );
    } finally {
      await unmount();
      qc.clear();
    }
  });

  test("keeps single-use MFA recovery codes visible in memory after reauth logout until acknowledged, then clears & routes to login", async () => {
    const recoveryCodes = Array.from({ length: 8 }, (_, i) => `synth-rec-${i + 1}-abcd`);
    mockMfaConfirm.mockResolvedValue({ recoveryCodes, reauthenticate: true });

    const qc = makeQc();
    const { getByText, getByLabelText, getByTestId, queryByTestId, unmount } = await render(
      <QueryClientProvider client={qc}>
        <ProfileScreen />
      </QueryClientProvider>,
    );
    try {
      await waitFor(() => expect(getByText("Enable MFA")).toBeTruthy());

      await fireEvent.changeText(getByLabelText("Password"), "SyntheticTestPass123!");
      await fireEvent.press(getByText("Enable MFA"));
      await waitFor(() => expect(getByText("Confirm & activate MFA")).toBeTruthy());

      await fireEvent.changeText(getByLabelText("6-digit authenticator code"), "123456");
      await fireEvent.press(getByText("Confirm & activate MFA"));

      // Server-side revocation is mirrored locally immediately while codes stay visible in memory.
      await waitFor(() => expect(useSession.getState().status).toBe("guest"));
      expect(clearNativeCredentials).toHaveBeenCalled();
      expect(getByTestId("mfa-recovery-codes-box")).toBeTruthy();
      for (const code of recoveryCodes) {
        expect(getByText(new RegExp(code))).toBeTruthy();
      }

      // Ensure recovery codes were never persisted to AsyncStorage.
      const setItemCalls = JSON.stringify((AsyncStorage.setItem as jest.Mock).mock.calls);
      for (const code of recoveryCodes) {
        expect(setItemCalls).not.toContain(code);
      }

      // Continue button stays disabled until acknowledgement checkbox is checked.
      const continueBtn = getByLabelText("Clear codes & sign in again");
      expect(continueBtn.props.accessibilityState?.disabled).toBe(true);
      await fireEvent.press(continueBtn);
      expect(mockReplace).not.toHaveBeenCalled();
      expect(getByTestId("mfa-recovery-codes-box")).toBeTruthy();

      // Acknowledge saving codes -> clears codes from UI and navigates to login.
      await fireEvent.press(getByLabelText("I have saved all single-use recovery codes safely"));
      expect(continueBtn.props.accessibilityState?.disabled).toBe(false);
      await fireEvent.press(continueBtn);

      expect(queryByTestId("mfa-recovery-codes-box")).toBeNull();
      expect(mockReplace).toHaveBeenCalledWith("/auth/login");
    } finally {
      await unmount();
      qc.clear();
    }
  });

  test("wraps MFA header row and constrains badge width at A+ text scale in both English and Hindi", async () => {
    mockMfaStatus.mockResolvedValue({ enabled: true, configured: true });

    const cases: Array<{ lang: "en" | "hi"; title: string; badge: string }> = [
      { lang: "en", title: "Two-factor security (MFA)", badge: "MFA Enabled" },
      { lang: "hi", title: "द्वि-चरणीय सुरक्षा (MFA)", badge: "MFA चालू" },
    ];

    for (const tc of cases) {
      await usePreferences.getState().setLanguage(tc.lang, true);
      await usePreferences.getState().setTextSize("lg");
      const qc = makeQc();
      const { getByText, getByTestId, unmount } = await render(
        <QueryClientProvider client={qc}>
          <ProfileScreen />
        </QueryClientProvider>,
      );
      try {
        await waitFor(() => expect(getByText(tc.badge)).toBeTruthy());
        expect(getByText(tc.title)).toBeTruthy();

        const headerStyle = StyleSheet.flatten(getByTestId("mfa-header-row").props.style);
        expect(headerStyle.flexWrap).toBe("wrap");

        const badgeText = getByText(tc.badge);
        const badgeContainerStyle = StyleSheet.flatten(badgeText.parent?.props.style);
        expect(badgeContainerStyle.maxWidth).toBe("100%");
      } finally {
        await unmount();
        qc.clear();
      }
    }
  });
});
