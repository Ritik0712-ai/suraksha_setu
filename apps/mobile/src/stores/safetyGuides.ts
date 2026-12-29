import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

export const SAFETY_BOOKMARKS_KEY = "ss_mobile_safety_bookmarks_v1";

interface SafetyGuidesState {
  hydrated: boolean;
  bookmarkedIds: string[];
  hydrate: () => Promise<void>;
  toggleBookmark: (guideId: string) => Promise<void>;
  isBookmarked: (guideId: string) => boolean;
}

async function persist(ids: string[]) {
  await AsyncStorage.setItem(SAFETY_BOOKMARKS_KEY, JSON.stringify(ids)).catch(() => {});
}

export const useSafetyGuides = create<SafetyGuidesState>((set, get) => ({
  hydrated: false,
  bookmarkedIds: [],

  async hydrate() {
    try {
      const raw = await AsyncStorage.getItem(SAFETY_BOOKMARKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          set({
            bookmarkedIds: parsed.filter((x): x is string => typeof x === "string"),
            hydrated: true,
          });
          return;
        }
      }
    } catch {
      // Ignore corrupt bookmark list
    }
    set({ hydrated: true });
  },

  async toggleBookmark(guideId) {
    const cur = get().bookmarkedIds;
    const next = cur.includes(guideId) ? cur.filter((id) => id !== guideId) : [...cur, guideId];
    set({ bookmarkedIds: next });
    await persist(next);
  },

  isBookmarked(guideId) {
    return get().bookmarkedIds.includes(guideId);
  },
}));
