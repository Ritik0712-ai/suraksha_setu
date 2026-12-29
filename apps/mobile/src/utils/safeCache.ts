import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QueryClient } from "@tanstack/react-query";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { useSession } from "@/stores/session";
import { UPDATE_CACHE_KEY, useUpdateCentre } from "@/stores/updateCentre";

// Regenerable, non-sensitive caches that can be cleared safely at any time.
export const SAFE_CACHE_KEYS = [
  "ss_mobile_schemes_cache_v1",
  UPDATE_CACHE_KEY,
] as const;

// Protected local keys — NEVER wiped by safe cache cleanup.
export const PROTECTED_LOCAL_KEYS = [
  "ss_mobile_offline_complaints_v1",
  "ss_mobile_offline_profile_v1",
  "ss_mobile_offline_contacts_v1",
  "ss_mobile_known_accounts_v1",
  "ss_mobile_prefs_v1",
  "ss_mobile_safety_bookmarks_v1",
] as const;

export interface LocalStorageSummary {
  safeCacheKeyCount: number;
  safeCacheBytes: number;
  pendingComplaintsCount: number;
  hasPendingSos: boolean;
  isSignedIn: boolean;
}

export async function inspectLocalStorageSummary(): Promise<LocalStorageSummary> {
  let safeCacheKeyCount = 0;
  let safeCacheBytes = 0;

  try {
    const entries = await AsyncStorage.multiGet([...SAFE_CACHE_KEYS]);
    for (const [, val] of entries) {
      if (val !== null) {
        safeCacheKeyCount += 1;
        safeCacheBytes += val.length;
      }
    }
  } catch {
    // Non-fatal; report zero bytes
  }

  const queue = useOfflineQueue.getState();
  const session = useSession.getState();
  return {
    safeCacheKeyCount,
    safeCacheBytes,
    pendingComplaintsCount: queue.drafts.length,
    hasPendingSos: Boolean(queue.pendingSos),
    isSignedIn: session.status === "authed" || session.status === "offline",
  };
}

// Clears ONLY regenerable public caches (schemes snapshot, GitHub update check cache, public queries).
// Strictly preserves: pending offline complaints, active/pending SOS, Keystore credentials,
// authenticated session, language/text/theme preferences, and safety guide bookmarks.
export async function clearSafeCaches(queryClient?: QueryClient): Promise<{
  removedKeys: readonly string[];
}> {
  await AsyncStorage.multiRemove([...SAFE_CACHE_KEYS]);
  useUpdateCentre.setState({ outcome: null });

  if (queryClient) {
    queryClient.removeQueries({ queryKey: ["schemes", "list"] });
    queryClient.removeQueries({ queryKey: ["schemes", "detail"] });
    queryClient.removeQueries({ queryKey: ["emergency", "nearby"] });
  }

  return { removedKeys: SAFE_CACHE_KEYS };
}

export function formatStorageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
