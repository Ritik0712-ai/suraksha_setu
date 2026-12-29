import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { isOfflineNow, useNetwork } from "@/stores/network";
import {
  fetchGitHubUpdate,
  getInstalledAppVersion,
  shouldRunBackgroundUpdateCheck,
  type UpdateCheckOutcome,
} from "@/utils/githubUpdates";

export const UPDATE_CACHE_KEY = "ss_mobile_update_cache_v1";

interface PersistedUpdateCache {
  includePrereleases: boolean;
  lastOutcome: UpdateCheckOutcome | null;
}

interface UpdateCentreState {
  hydrated: boolean;
  checking: boolean;
  includePrereleases: boolean;
  outcome: UpdateCheckOutcome | null;
  hydrate: () => Promise<void>;
  setIncludePrereleases: (include: boolean) => Promise<void>;
  checkNow: (opts?: { fetchImpl?: typeof fetch; forceOffline?: boolean }) => Promise<UpdateCheckOutcome>;
  checkIfDue: (opts?: { fetchImpl?: typeof fetch }) => Promise<void>;
  clearCachedCheck: () => Promise<void>;
}

const installed = getInstalledAppVersion();
const defaultIncludeBeta = installed.version.includes("-");

async function persist(data: PersistedUpdateCache) {
  await AsyncStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(data)).catch(() => {});
}

export const useUpdateCentre = create<UpdateCentreState>((set, get) => ({
  hydrated: false,
  checking: false,
  includePrereleases: defaultIncludeBeta,
  outcome: null,

  async hydrate() {
    try {
      const raw = await AsyncStorage.getItem(UPDATE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedUpdateCache>;
        set({
          includePrereleases:
            typeof parsed.includePrereleases === "boolean"
              ? parsed.includePrereleases
              : defaultIncludeBeta,
          outcome: parsed.lastOutcome ?? null,
          hydrated: true,
        });
        return;
      }
    } catch {
      // Ignore corrupt cache and start clean
    }
    set({ hydrated: true });
  },

  async setIncludePrereleases(include) {
    set({ includePrereleases: include });
    await persist({ includePrereleases: include, lastOutcome: get().outcome });
  },

  async checkNow(opts) {
    const info = getInstalledAppVersion();
    const offline = opts?.forceOffline ?? isOfflineNow(useNetwork.getState());
    if (offline) {
      const prev = get().outcome;
      const offlineOutcome: UpdateCheckOutcome = {
        status: "offline",
        checkedAt: prev?.checkedAt ?? new Date().toISOString(),
        installedVersion: info.version,
        installedVersionCode: info.versionCode,
        latestRelease: prev?.latestRelease ?? null,
        latestStable: prev?.latestStable ?? null,
        latestBeta: prev?.latestBeta ?? null,
        rateLimitResetAt: null,
        errorMessage: null,
      };
      set({ outcome: offlineOutcome, checking: false });
      return offlineOutcome;
    }

    set({ checking: true });
    const next = await fetchGitHubUpdate({
      currentVersion: info.version,
      installedVersionCode: info.versionCode,
      includePrereleases: get().includePrereleases,
      fetchImpl: opts?.fetchImpl,
    });
    set({ checking: false, outcome: next });
    await persist({ includePrereleases: get().includePrereleases, lastOutcome: next });
    return next;
  },

  async checkIfDue(opts) {
    if (get().checking) return;
    if (isOfflineNow(useNetwork.getState())) return;
    const lastCheckedAt = get().outcome?.checkedAt ?? null;
    if (!shouldRunBackgroundUpdateCheck(lastCheckedAt)) return;
    await get().checkNow({ fetchImpl: opts?.fetchImpl });
  },

  async clearCachedCheck() {
    set({ outcome: null });
    await AsyncStorage.removeItem(UPDATE_CACHE_KEY).catch(() => {});
  },
}));
