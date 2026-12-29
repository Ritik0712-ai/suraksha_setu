import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { Language, TextSize } from "@/config/constants";
import i18n from "@/i18n";

// Strictly non-sensitive UI preferences (never tokens, passwords, or PII).
const PREFS_KEY = "ss_mobile_prefs_v1";

interface PersistedPrefs {
  language: Language;
  hasChosenLanguage: boolean;
  hasSeenTour: boolean;
  textSize: TextSize;
  reminderSnoozedUntil: number | null;
}

interface PreferencesState extends PersistedPrefs {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (lang: Language, markChosen?: boolean) => Promise<void>;
  setTextSize: (size: TextSize) => Promise<void>;
  markTourSeen: () => Promise<void>;
  snoozeReminders: (days?: number) => Promise<void>;
}

const DEFAULT_PREFS: PersistedPrefs = {
  language: "hi",
  hasChosenLanguage: false,
  hasSeenTour: false,
  textSize: "md",
  reminderSnoozedUntil: null,
};

async function persist(next: PersistedPrefs) {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {});
}

export const usePreferences = create<PreferencesState>((set, get) => ({
  ...DEFAULT_PREFS,
  hydrated: false,

  async hydrate() {
    try {
      const raw = await AsyncStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedPrefs>;
        const lang: Language = parsed.language === "en" ? "en" : "hi";
        const textSize: TextSize =
          parsed.textSize === "sm" || parsed.textSize === "lg" ? parsed.textSize : "md";
        await i18n.changeLanguage(lang);
        set({
          language: lang,
          hasChosenLanguage: Boolean(parsed.hasChosenLanguage),
          hasSeenTour: Boolean(parsed.hasSeenTour),
          textSize,
          reminderSnoozedUntil: parsed.reminderSnoozedUntil ?? null,
          hydrated: true,
        });
        return;
      }
    } catch {
      // Fall back to Hindi defaults
    }
    await i18n.changeLanguage("hi");
    set({ hydrated: true });
  },

  async setLanguage(language, markChosen = true) {
    await i18n.changeLanguage(language);
    const cur = get();
    const next: PersistedPrefs = {
      language,
      hasChosenLanguage: markChosen ? true : cur.hasChosenLanguage,
      hasSeenTour: cur.hasSeenTour,
      textSize: cur.textSize,
      reminderSnoozedUntil: cur.reminderSnoozedUntil,
    };
    set(next);
    await persist(next);
  },

  async setTextSize(textSize) {
    const cur = get();
    const next: PersistedPrefs = {
      language: cur.language,
      hasChosenLanguage: cur.hasChosenLanguage,
      hasSeenTour: cur.hasSeenTour,
      textSize,
      reminderSnoozedUntil: cur.reminderSnoozedUntil,
    };
    set(next);
    await persist(next);
  },

  async markTourSeen() {
    const cur = get();
    const next: PersistedPrefs = {
      language: cur.language,
      hasChosenLanguage: cur.hasChosenLanguage,
      hasSeenTour: true,
      textSize: cur.textSize,
      reminderSnoozedUntil: cur.reminderSnoozedUntil,
    };
    set(next);
    await persist(next);
  },

  async snoozeReminders(days = 7) {
    const cur = get();
    const next: PersistedPrefs = {
      language: cur.language,
      hasChosenLanguage: cur.hasChosenLanguage,
      hasSeenTour: cur.hasSeenTour,
      textSize: cur.textSize,
      reminderSnoozedUntil: Date.now() + days * 24 * 3600 * 1000,
    };
    set(next);
    await persist(next);
  },
}));
