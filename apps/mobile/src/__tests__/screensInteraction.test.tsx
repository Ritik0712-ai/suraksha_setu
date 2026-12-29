import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render } from "@testing-library/react-native";
import React from "react";
import * as Linking from "expo-linking";
import i18n from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { useToast } from "@/stores/toast";
import CyberCentreScreen from "../../app/cyber/index";
import FakeCallScreen from "../../app/fake-call";
import PortalAerospaceScreen from "../../app/portal/aerospace";

jest.mock("@/api/endpoints", () => ({
  aerialApi: { surveys: jest.fn(async () => []) },
  cyberApi: { analyze: jest.fn(), feedback: jest.fn() },
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useSegments: () => [],
}));

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

let mockCameraGranted = false;
let mockLastOnBarcodeScanned: ((ev: { data: string }) => void) | null = null;
jest.mock("expo-camera", () => {
  const ReactLib = require("react");
  const { View } = require("react-native");
  return {
    CameraView: (props: { onBarcodeScanned?: (ev: { data: string }) => void }) => {
      mockLastOnBarcodeScanned = props.onBarcodeScanned ?? null;
      return ReactLib.createElement(View, { testID: "mock-camera-view" });
    },
    useCameraPermissions: () => [{ granted: mockCameraGranted }, jest.fn()],
  };
});

jest.mock("expo-linking", () => ({
  openURL: jest.fn(async () => true),
}));

jest.mock("expo-sms", () => ({
  isAvailableAsync: jest.fn(async () => false),
  sendSMSAsync: jest.fn(async () => ({ result: "sent" })),
}));

jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(async () => {}),
}));

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Medium: 1 },
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  setItem: jest.fn(async () => {}),
  getItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => {}),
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

describe("End-to-end screen interactions (Cyber Centre, Fake Call, Aerospace)", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await usePreferences.getState().setLanguage("en", true);
    expect(i18n.resolvedLanguage).toBe("en");
  });

  afterEach(() => {
    useToast.getState().clear();
  });

  test("Cyber Suraksha Centre analyzes synthetic phishing SMS without opening any URL", async () => {
    const { getByText } = await render(<CyberCentreScreen />);
    await fireEvent.press(getByText("Try synthetic scam sample"));

    expect(getByText("Suspicious indicators found")).toBeTruthy();
    expect(getByText("sbi-kyc-verify-update.xyz")).toBeTruthy();
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  test("Cyber Suraksha Centre decodes synthetic QR payload safely and never auto-opens URL", async () => {
    mockCameraGranted = true;
    const { getByText } = await render(<CyberCentreScreen />);
    await fireEvent.press(getByText("Scan QR"));
    expect(mockLastOnBarcodeScanned).toBeTruthy();

    const { act } = require("@testing-library/react-native");
    await act(async () => {
      mockLastOnBarcodeScanned?.({ data: "http://sbi-kyc-verify-update.xyz/otp?id=9999" });
    });

    expect(getByText("Decoded QR payload (not opened)")).toBeTruthy();
    expect(Linking.openURL).not.toHaveBeenCalled();

    await fireEvent.press(getByText("Check safely (no link opened)"));
    expect(getByText("Suspicious indicators found")).toBeTruthy();
    expect(Linking.openURL).not.toHaveBeenCalled();
    mockCameraGranted = false;
  });

  test("Fake Call transitions from setup to incoming call and active call screen offline", async () => {
    const { getByText, unmount } = await render(<FakeCallScreen />);
    try {
      await fireEvent.press(getByText("Start"));
      expect(getByText("Incoming call")).toBeTruthy();

      await fireEvent.press(getByText("Answer"));
      expect(getByText("00:00")).toBeTruthy();
      expect(getByText("End call")).toBeTruthy();
    } finally {
      await unmount();
    }
  });

  test("Aerospace Monitoring renders simulation disclaimer and photogrammetry outputs", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    const { getByText, unmount } = await render(
      <QueryClientProvider client={qc}>
        <PortalAerospaceScreen />
      </QueryClientProvider>,
    );
    try {
      expect(getByText(/NOT UAV flight control/i)).toBeTruthy();
      expect(getByText("1.64 cm/px")).toBeTruthy();
      expect(getByText("90 m × 60 m")).toBeTruthy();
    } finally {
      await unmount();
      qc.clear();
    }
  });
});
