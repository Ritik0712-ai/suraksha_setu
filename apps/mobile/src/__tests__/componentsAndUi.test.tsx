import { fireEvent, render } from "@testing-library/react-native";
import React from "react";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import i18n from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import WelcomeScreen from "../../app/welcome";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}));

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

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
  };
});

describe("Bilingual accessible UI components & welcome screen", () => {
  test("Button invokes press handler and preserves accessible role/label", async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(<Button label="SOS दबाएं" variant="danger" onPress={onPress} />);
    const btn = getByRole("button", { name: "SOS दबाएं" });
    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test("Input renders above-field label and error alert text", async () => {
    const { getByText } = await render(
      <Card>
        <Input label="Mobile number" error="Enter a 10-digit mobile number." />
        <Notice kind="warning" title="Offline" body="Saved locally" />
        <StatusBadge tone="green" label="Resolved" />
      </Card>,
    );
    expect(getByText("Mobile number")).toBeTruthy();
    expect(getByText("Enter a 10-digit mobile number.")).toBeTruthy();
    expect(getByText("Offline")).toBeTruthy();
    expect(getByText("Resolved")).toBeTruthy();
  });

  test("Welcome screen renders bilingual Hindi/English choices and 112 emergency access", async () => {
    const { getByText } = await render(<WelcomeScreen />);
    expect(getByText("सुरक्षा सेतु")).toBeTruthy();
    expect(getByText("Suraksha Setu")).toBeTruthy();
    expect(getByText("हिन्दी")).toBeTruthy();
    expect(getByText("English")).toBeTruthy();
    expect(getByText(/112/)).toBeTruthy();

    // Switch language store to English and verify i18n switches live
    await usePreferences.getState().setLanguage("en", true);
    expect(i18n.resolvedLanguage).toBe("en");
    await usePreferences.getState().setLanguage("hi", true);
    expect(i18n.resolvedLanguage).toBe("hi");
  });
});
