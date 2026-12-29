import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { AuthSessionResponse, EmergencyContact, UserProfile } from "@/api/types";
import { clearNativeCredentials, saveNativeCredentials } from "@/security/secureStorage";

// Security invariants:
// 1. `accessToken` is held STRICTLY IN MEMORY (never AsyncStorage or SecureStore).
// 2. Refresh token & familyId are persisted ONLY in Android Keystore via `expo-secure-store`.
// 3. Minimal citizen SOS fallback cache (id, name, role, emergency contacts) lets a known citizen
//    send user-initiated SOS SMS even when offline at app start — wiped completely on logout.
// 4. "Who is using the phone?" stores citizen names & phones ONLY (max 5, never staff, never tokens).

const OFFLINE_PROFILE_KEY = "ss_mobile_offline_profile_v1";
const OFFLINE_CONTACTS_KEY = "ss_mobile_offline_contacts_v1";
const KNOWN_ACCOUNTS_KEY = "ss_mobile_known_accounts_v1";

export type SessionStatus = "loading" | "guest" | "authed" | "expired" | "offline";

export interface KnownCitizenAccount {
  id: string;
  name: string;
  phone: string;
}

interface CachedOfflineProfile {
  id: string;
  name: string;
  role: UserProfile["role"];
  emergencyContactCount: number;
}

interface SessionState {
  status: SessionStatus;
  accessToken: string | null;
  familyId: string | null;
  user: UserProfile | null;
  offlineContacts: EmergencyContact[];
  knownAccounts: KnownCitizenAccount[];
  endedByUser: boolean;

  setSession: (payload: AuthSessionResponse) => Promise<void>;
  setUser: (user: UserProfile) => void;
  cacheContacts: (contacts: EmergencyContact[]) => Promise<void>;
  setOfflineFallback: (profile: CachedOfflineProfile, contacts: EmergencyContact[]) => void;
  setGuest: (opts?: { endedByUser?: boolean }) => Promise<void>;
  expire: () => void;
  loadKnownAccounts: () => Promise<void>;
  removeKnownAccount: (id: string) => Promise<void>;
  loadOfflineFallback: () => Promise<{
    profile: CachedOfflineProfile | null;
    contacts: EmergencyContact[];
  }>;
}

async function rememberCitizenAccount(user: UserProfile): Promise<KnownCitizenAccount[]> {
  if (user.role !== "citizen" || !user.phone) {
    const existing = await readKnownAccounts();
    return existing;
  }
  const list = await readKnownAccounts();
  const next: KnownCitizenAccount[] = [
    { id: user.id, name: user.name, phone: user.phone },
    ...list.filter((a) => a.id !== user.id && a.phone !== user.phone),
  ].slice(0, 5);
  await AsyncStorage.setItem(KNOWN_ACCOUNTS_KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

async function readKnownAccounts(): Promise<KnownCitizenAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(KNOWN_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as KnownCitizenAccount[]) : [];
  } catch {
    return [];
  }
}

export const useSession = create<SessionState>((set) => ({
  status: "loading",
  accessToken: null,
  familyId: null,
  user: null,
  offlineContacts: [],
  knownAccounts: [],
  endedByUser: false,

  async setSession(payload) {
    if (payload.refreshToken) {
      await saveNativeCredentials({
        refreshToken: payload.refreshToken,
        familyId: payload.familyId ?? "",
        refreshExpiresAt: payload.refreshExpiresAt ?? "",
      });
    }
    const { user } = payload;
    // Only cache minimal citizen fallback info — never cache staff/admin data on shared devices.
    if (user.role === "citizen") {
      const minimal: CachedOfflineProfile = {
        id: user.id,
        name: user.name,
        role: user.role,
        emergencyContactCount: user.emergencyContactCount,
      };
      await AsyncStorage.setItem(OFFLINE_PROFILE_KEY, JSON.stringify(minimal)).catch(() => {});
    } else {
      await AsyncStorage.multiRemove([OFFLINE_PROFILE_KEY, OFFLINE_CONTACTS_KEY]).catch(() => {});
    }
    const knownAccounts = await rememberCitizenAccount(user);
    set({
      status: "authed",
      accessToken: payload.accessToken,
      familyId: payload.familyId ?? null,
      user,
      knownAccounts,
      endedByUser: false,
    });
  },

  setUser(user) {
    set({ user });
  },

  async cacheContacts(contacts) {
    set({ offlineContacts: contacts });
    await AsyncStorage.setItem(OFFLINE_CONTACTS_KEY, JSON.stringify(contacts)).catch(() => {});
  },

  setOfflineFallback(profile, contacts) {
    set({
      status: "offline",
      accessToken: null,
      familyId: null,
      offlineContacts: contacts,
      user: {
        id: profile.id,
        name: profile.name,
        phone: null,
        email: null,
        role: profile.role,
        status: "active",
        language: "hi",
        textSize: "md",
        gender: null,
        jurisdictionId: null,
        villageOther: null,
        emergencyContactCount: contacts.length || profile.emergencyContactCount,
        authority: null,
        mustChangePassword: false,
        createdAt: new Date().toISOString(),
      },
      endedByUser: false,
    });
  },

  async setGuest({ endedByUser = false } = {}) {
    await clearNativeCredentials();
    await AsyncStorage.multiRemove([OFFLINE_PROFILE_KEY, OFFLINE_CONTACTS_KEY]).catch(() => {});
    set({
      status: "guest",
      accessToken: null,
      familyId: null,
      user: null,
      offlineContacts: [],
      endedByUser,
    });
  },

  expire() {
    set((s) => (s.status === "authed" ? { status: "expired", accessToken: null } : s));
  },

  async loadKnownAccounts() {
    const knownAccounts = await readKnownAccounts();
    set({ knownAccounts });
  },

  async removeKnownAccount(id) {
    const list = (await readKnownAccounts()).filter((a) => a.id !== id);
    await AsyncStorage.setItem(KNOWN_ACCOUNTS_KEY, JSON.stringify(list)).catch(() => {});
    set({ knownAccounts: list });
  },

  async loadOfflineFallback() {
    try {
      const [pRaw, cRaw] = await AsyncStorage.multiGet([OFFLINE_PROFILE_KEY, OFFLINE_CONTACTS_KEY]);
      const profile = pRaw[1] ? (JSON.parse(pRaw[1]) as CachedOfflineProfile) : null;
      const contacts = cRaw[1] ? (JSON.parse(cRaw[1]) as EmergencyContact[]) : [];
      return { profile, contacts };
    } catch {
      return { profile: null, contacts: [] };
    }
  },
}));

export const isStaffUser = (user: UserProfile | null | undefined): boolean =>
  user?.role === "authority" || user?.role === "admin";

export const isSignedInStatus = (status: SessionStatus): boolean =>
  status === "authed" || status === "offline";
