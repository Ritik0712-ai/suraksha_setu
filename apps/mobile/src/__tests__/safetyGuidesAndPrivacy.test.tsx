import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient } from "@tanstack/react-query";
import { filterSafetyGuides, SAFETY_GUIDES } from "@/data/safetyGuides";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { SAFETY_BOOKMARKS_KEY, useSafetyGuides } from "@/stores/safetyGuides";
import { useSession } from "@/stores/session";
import { UPDATE_CACHE_KEY } from "@/stores/updateCentre";
import { clearSafeCaches, inspectLocalStorageSummary, SAFE_CACHE_KEYS } from "@/utils/safeCache";

jest.mock("@react-native-async-storage/async-storage", () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => store.get(k) ?? null),
      setItem: jest.fn(async (k: string, v: string) => {
        store.set(k, v);
      }),
      removeItem: jest.fn(async (k: string) => {
        store.delete(k);
      }),
      multiGet: jest.fn(async (keys: string[]) => keys.map((k) => [k, store.get(k) ?? null])),
      multiRemove: jest.fn(async (keys: string[]) => {
        keys.forEach((k) => store.delete(k));
      }),
      clear: jest.fn(async () => {
        store.clear();
      }),
    },
  };
});

describe("Offline Safety Knowledge Centre & Privacy safe caches", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useSafetyGuides.setState({ hydrated: false, bookmarkedIds: [] });
    useOfflineQueue.setState({ drafts: [], pendingSos: null, syncing: false });
  });

  test("all safety guides have bilingual content, verified dates, and official HTTPS sources", () => {
    expect(SAFETY_GUIDES.length).toBeGreaterThanOrEqual(8);
    for (const guide of SAFETY_GUIDES) {
      expect(guide.title.en.length).toBeGreaterThan(5);
      expect(guide.title.hi.length).toBeGreaterThan(5);
      expect(guide.steps.en.length).toBeGreaterThanOrEqual(3);
      expect(guide.steps.hi.length).toBeGreaterThanOrEqual(3);
      expect(guide.sourceUrl).toMatch(/^https:\/\/.+\.(gov\.in|nic\.in|org\.in)$/);
      expect(guide.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  test("filters guides by Hindi/English query, category, and persisted bookmarks", async () => {
    const upiResults = filterSafetyGuides({
      guides: SAFETY_GUIDES,
      category: "all",
      query: "UPI",
      bookmarkedIds: [],
      lang: "en",
    });
    expect(upiResults.some((g) => g.id === "upi-qr-safety")).toBe(true);

    const hiResults = filterSafetyGuides({
      guides: SAFETY_GUIDES,
      category: "disaster_weather",
      query: "बिजली",
      bookmarkedIds: [],
      lang: "hi",
    });
    expect(hiResults.some((g) => g.id === "flood-lightning-prep")).toBe(true);

    await useSafetyGuides.getState().toggleBookmark("upi-qr-safety");
    expect(useSafetyGuides.getState().isBookmarked("upi-qr-safety")).toBe(true);

    useSafetyGuides.setState({ hydrated: false, bookmarkedIds: [] });
    await useSafetyGuides.getState().hydrate();
    expect(useSafetyGuides.getState().bookmarkedIds).toEqual(["upi-qr-safety"]);

    const saved = filterSafetyGuides({
      guides: SAFETY_GUIDES,
      category: "saved",
      query: "",
      bookmarkedIds: useSafetyGuides.getState().bookmarkedIds,
      lang: "en",
    });
    expect(saved.map((g) => g.id)).toEqual(["upi-qr-safety"]);
  });

  test("clearSafeCaches removes only regenerable caches and preserves pending complaints, SOS, session & bookmarks", async () => {
    await AsyncStorage.setItem("ss_mobile_schemes_cache_v1", JSON.stringify([{ id: "s1" }]));
    await AsyncStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify({ status: "no_releases" }));
    await AsyncStorage.setItem("ss_mobile_offline_complaints_v1", JSON.stringify([{ localId: "d1" }]));
    await AsyncStorage.setItem("ss_mobile_prefs_v1", JSON.stringify({ language: "en", themeMode: "dark" }));
    await AsyncStorage.setItem(SAFETY_BOOKMARKS_KEY, JSON.stringify(["erss-112"]));

    useOfflineQueue.setState({
      drafts: [
        {
          localId: "d1",
          userId: "u1",
          idempotencyKey: "req-1",
          category: "water_supply",
          createdAt: "2026-12-29T00:00:00Z",
          attempts: 0,
        },
      ],
      pendingSos: {
        userId: "u1",
        payload: { source: "village", triggeredAt: "2026-12-29T00:00:00Z", createdVia: "offline_retry" },
        smsRecipients: [],
        smsBody: "test",
        permissionDenied: false,
        startedAt: Date.now(),
      },
      syncing: false,
    });
    useSession.setState({ status: "authed", accessToken: "mem-only-token" });

    const qc = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    try {
      qc.setQueryData(["schemes", "list"], [{ id: "s1" }]);
      qc.setQueryData(["complaints", "mine"], [{ id: "c1" }]);

      const before = await inspectLocalStorageSummary();
      expect(before.safeCacheKeyCount).toBe(2);
      expect(before.pendingComplaintsCount).toBe(1);
      expect(before.hasPendingSos).toBe(true);
      expect(before.isSignedIn).toBe(true);

      const result = await clearSafeCaches(qc);
      expect(result.removedKeys).toEqual(SAFE_CACHE_KEYS);

      // Safe caches cleared
      expect(await AsyncStorage.getItem("ss_mobile_schemes_cache_v1")).toBeNull();
      expect(await AsyncStorage.getItem(UPDATE_CACHE_KEY)).toBeNull();
      expect(qc.getQueryData(["schemes", "list"])).toBeUndefined();

      // Protected state untouched
      expect(await AsyncStorage.getItem("ss_mobile_offline_complaints_v1")).not.toBeNull();
      expect(await AsyncStorage.getItem("ss_mobile_prefs_v1")).not.toBeNull();
      expect(await AsyncStorage.getItem(SAFETY_BOOKMARKS_KEY)).not.toBeNull();
      expect(useOfflineQueue.getState().drafts).toHaveLength(1);
      expect(useOfflineQueue.getState().pendingSos).not.toBeNull();
      expect(useSession.getState().status).toBe("authed");
      expect(useSession.getState().accessToken).toBe("mem-only-token");
      expect(qc.getQueryData(["complaints", "mine"])).toEqual([{ id: "c1" }]);
    } finally {
      qc.clear();
    }
  });
});
