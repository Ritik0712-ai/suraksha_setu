import AsyncStorage from "@react-native-async-storage/async-storage";
import configFactory, {
  RELEASE_ARCHITECTURES,
  RELEASE_GRADLE_PROPERTIES,
  SHORTCUT_DEFINITIONS,
} from "../../app.config";
import { usePreferences } from "@/stores/preferences";
import { darkColors, getThemeColors, lightColors, resolveTheme } from "@/theme/tokens";

jest.mock("@react-native-async-storage/async-storage", () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => store.get(k) ?? null),
      setItem: jest.fn(async (k: string, v: string) => {
        store.set(k, v);
      }),
    },
  };
});

describe("Theme persistence, dark contrast & Android launcher shortcuts", () => {
  beforeEach(async () => {
    const store = AsyncStorage.setItem as jest.Mock;
    store.mockClear();
    usePreferences.setState({
      language: "hi",
      hasChosenLanguage: false,
      hasSeenTour: false,
      textSize: "md",
      themeMode: "system",
      hydrated: false,
    });
  });

  test("resolves system, light, and dark modes accurately", () => {
    expect(resolveTheme("system", "dark")).toBe("dark");
    expect(resolveTheme("system", "light")).toBe("light");
    expect(resolveTheme("system", null)).toBe("light");
    expect(resolveTheme("light", "dark")).toBe("light");
    expect(resolveTheme("dark", "light")).toBe("dark");

    expect(getThemeColors("light").isDark).toBe(false);
    expect(getThemeColors("dark").isDark).toBe(true);
    expect(darkColors.canvas).not.toBe(lightColors.canvas);
    expect(darkColors.white).toBe("#FFFFFF");
    expect(lightColors.white).toBe("#FFFFFF");
  });

  test("persists and restores themeMode in usePreferences", async () => {
    await usePreferences.getState().setThemeMode("dark");
    expect(usePreferences.getState().themeMode).toBe("dark");

    usePreferences.setState({ themeMode: "system", hydrated: false });
    await usePreferences.getState().hydrate();
    expect(usePreferences.getState().themeMode).toBe("dark");
  });

  test("app.config.ts sets beta.6 versioning, ARM-only release optimizations, automatic theme, blocks install perm, and defines 4 safe shortcuts", () => {
    const cfg = configFactory({ config: {} as never, projectRoot: "", staticConfigPath: null, packageJsonPath: null });
    expect(cfg.version).toBe("1.0.0-beta.6");
    expect(cfg.android?.versionCode).toBe(10006);
    expect(cfg.userInterfaceStyle).toBe("automatic");
    expect(RELEASE_ARCHITECTURES).toBe("armeabi-v7a,arm64-v8a");
    expect(RELEASE_ARCHITECTURES).not.toContain("x86");
    expect(RELEASE_GRADLE_PROPERTIES).toEqual({
      reactNativeArchitectures: "armeabi-v7a,arm64-v8a",
      "android.enableMinifyInReleaseBuilds": "true",
      "android.enableShrinkResourcesInReleaseBuilds": "true",
      "expo.gif.enabled": "false",
      "expo.useLegacyPackaging": "false",
    });
    expect(cfg.android?.blockedPermissions).toContain("android.permission.REQUEST_INSTALL_PACKAGES");
    expect(cfg.android?.blockedPermissions).toContain("android.permission.SYSTEM_ALERT_WINDOW");
    expect(cfg.android?.blockedPermissions).toContain("android.permission.RECORD_AUDIO");

    expect(SHORTCUT_DEFINITIONS.map((s) => s.id)).toEqual([
      "shortcut_sos",
      "shortcut_fake_call",
      "shortcut_cyber",
      "shortcut_emergency",
    ]);
    // Ensure SOS shortcut opens the confirmation screen only (never an auto-trigger parameter).
    const sosShortcut = SHORTCUT_DEFINITIONS.find((s) => s.id === "shortcut_sos");
    expect(sosShortcut?.data).toBe("surakshasetu://sos");
    expect(sosShortcut?.data).not.toContain("trigger");
    expect(sosShortcut?.data).not.toContain("auto");
  });
});
