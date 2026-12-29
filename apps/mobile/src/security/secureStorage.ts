import * as SecureStore from "expo-secure-store";

// OS-backed Android Keystore / iOS Keychain storage for native auth refresh credentials ONLY.
// Access tokens stay strictly in memory (Zustand) and NEVER touch persistent storage.
// Non-sensitive preferences live in AsyncStorage; auth secrets NEVER touch AsyncStorage.

const CREDENTIALS_KEY = "ss_native_credentials_v2";
const REFRESH_TOKEN_KEY = "ss_native_refresh_token_v1";
const FAMILY_ID_KEY = "ss_native_family_id_v1";
const REFRESH_EXPIRES_KEY = "ss_native_refresh_exp_v1";

export interface StoredNativeCredentials {
  refreshToken: string;
  familyId: string;
  refreshExpiresAt: string;
}

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function saveNativeCredentials(creds: StoredNativeCredentials): Promise<void> {
  // One OS-backed record makes each rotated credential/family replacement atomic.
  await SecureStore.setItemAsync(CREDENTIALS_KEY, JSON.stringify(creds), STORE_OPTIONS);
  await clearLegacyCredentials();
}

export async function loadNativeCredentials(): Promise<StoredNativeCredentials | null> {
  const stored = await SecureStore.getItemAsync(CREDENTIALS_KEY, STORE_OPTIONS);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as StoredNativeCredentials;
      if (parsed.refreshToken && parsed.familyId) return parsed;
    } catch {
      /* An invalid record cannot authorize a session. */
    }
    return null;
  }
  // A beta.1 installation may still have the three legacy keys. Upgrade on the next rotation.
  const [refreshToken, familyId, refreshExpiresAt] = await Promise.all([
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY, STORE_OPTIONS),
    SecureStore.getItemAsync(FAMILY_ID_KEY, STORE_OPTIONS),
    SecureStore.getItemAsync(REFRESH_EXPIRES_KEY, STORE_OPTIONS),
  ]);
  if (!refreshToken) return null;
  return {
    refreshToken,
    familyId: familyId ?? "",
    refreshExpiresAt: refreshExpiresAt ?? "",
  };
}

export async function clearNativeCredentials(): Promise<void> {
  await SecureStore.deleteItemAsync(CREDENTIALS_KEY, STORE_OPTIONS).catch(() => {});
  await clearLegacyCredentials();
}

async function clearLegacyCredentials(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, STORE_OPTIONS).catch(() => {}),
    SecureStore.deleteItemAsync(FAMILY_ID_KEY, STORE_OPTIONS).catch(() => {}),
    SecureStore.deleteItemAsync(REFRESH_EXPIRES_KEY, STORE_OPTIONS).catch(() => {}),
  ]);
}
