import { fireEvent, render } from "@testing-library/react-native";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import SosPracticeScreen from "../../app/sos/practice";
import { usePreferences } from "@/stores/preferences";
import i18n from "@/i18n";

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => {}),
    removeItem: jest.fn(async () => {}),
  },
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack, canGoBack: () => true }),
  useSegments: () => ["sos", "practice"],
}));

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("@/utils/device", () => ({
  vibratePulse: jest.fn(),
  openDialer: jest.fn(),
}));

const wrap = (node: React.ReactElement) => (
  <SafeAreaProvider>{node}</SafeAreaProvider>
);

describe("Emergency Practice Mode isolation & flow", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    usePreferences.setState({ language: "en", textSize: "md", themeMode: "light" });
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  test("source file strictly forbids real SOS API, SMS, socket, or offline queue imports", () => {
    const src = fs.readFileSync(path.resolve(__dirname, "../../app/sos/practice.tsx"), "utf8");
    const importLines = src
      .split("\n")
      .filter((line) => /^\s*import\s/.test(line))
      .join("\n");
    expect(importLines).not.toContain("sosApi");
    expect(importLines).not.toContain("endpoints");
    expect(importLines).not.toContain("openSmsComposer");
    expect(importLines).not.toContain("useOfflineQueue");
    expect(importLines).not.toContain("socket");
  });

  test("walks through countdown -> cancel -> location preview -> ack -> safe resolution with simulation banner", async () => {
    const { getByText, getAllByText, unmount } = await render(wrap(<SosPracticeScreen />));
    try {
      expect(getByText(/SIMULATION MODE/i)).toBeTruthy();

      await fireEvent.press(getByText("Start Practice Countdown"));
      expect(getByText(/Cancel \(Practice\)/)).toBeTruthy();

      // Cancel during countdown -> Step 2
      await fireEvent.press(getByText("Cancel (Practice)"));
      expect(getByText(/Practice countdown cancelled/i)).toBeTruthy();
      expect(getByText(/SIMULATION MODE/i)).toBeTruthy();

      // Advance -> Step 3 (synthetic location & SMS preview)
      await fireEvent.press(getByText("Continue"));
      expect(getAllByText(/Mahodiya Village Centre/i).length).toBeGreaterThanOrEqual(2);
      expect(getByText(/never sent/i)).toBeTruthy();

      // Advance -> Step 4 (simulated ack)
      await fireEvent.press(getByText("Continue"));
      await fireEvent.press(getByText("Simulate responder acknowledgement"));
      expect(getByText(/Acknowledged \(Simulation Example\)/i)).toBeTruthy();

      // Advance -> Step 5 (I am safe)
      await fireEvent.press(getByText("Continue"));
      await fireEvent.press(getByText("I am safe (Practice)"));
      expect(getByText(/Practice completed/i)).toBeTruthy();
      expect(getByText(/Open REAL SOS screen/i)).toBeTruthy();
    } finally {
      await unmount();
    }
  });

  test("renders bilingual Hindi simulation labels when switched to Hindi", async () => {
    await i18n.changeLanguage("hi");
    usePreferences.setState({ language: "hi" });
    const { getByText, unmount } = await render(wrap(<SosPracticeScreen />));
    try {
      expect(getByText(/सिमुलेशन मोड/)).toBeTruthy();
    } finally {
      await unmount();
    }
  });
});
