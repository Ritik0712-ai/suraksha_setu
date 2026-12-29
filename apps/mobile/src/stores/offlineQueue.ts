import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { LatLng } from "@/api/types";
import type { ComplaintCategory, SosLocationSource } from "@/config/constants";

// Account-bound offline complaint drafts & SOS offline retry state.
// Cleared completely on logout or account switch to protect user privacy on shared rural phones.

const QUEUE_KEY = "ss_mobile_offline_complaints_v1";

export interface OfflineComplaintDraft {
  localId: string;
  userId: string;
  idempotencyKey: string;
  uploadId?: string;
  category: ComplaintCategory;
  description?: string;
  landmark?: string;
  location?: LatLng & { accuracyM?: number };
  photoUri?: string;
  onBehalfOf?: { name: string; phone?: string } | null;
  createdAt: string;
  attempts: number;
  lastError?: string | null;
}

export interface PendingOfflineSos {
  userId: string;
  payload: {
    lat?: number;
    lng?: number;
    accuracyM?: number;
    source: SosLocationSource;
    triggeredAt: string;
    createdVia: "offline_retry";
  };
  smsRecipients: string[];
  smsBody: string;
  permissionDenied: boolean;
  startedAt: number;
}

interface OfflineQueueState {
  drafts: OfflineComplaintDraft[];
  pendingSos: PendingOfflineSos | null;
  syncing: boolean;
  hydrateForUser: (userId: string | null) => Promise<void>;
  enqueueComplaint: (draft: Omit<OfflineComplaintDraft, "localId" | "attempts" | "createdAt">) => Promise<OfflineComplaintDraft>;
  updateDraftUploadId: (localId: string, uploadId: string) => Promise<void>;
  removeDraft: (localId: string) => Promise<void>;
  markDraftError: (localId: string, error: string) => Promise<void>;
  setPendingSos: (sos: PendingOfflineSos | null) => void;
  setSyncing: (syncing: boolean) => void;
  clearAllForLogout: () => Promise<void>;
}

async function persistDrafts(drafts: OfflineComplaintDraft[]) {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(drafts)).catch(() => {});
}

export const useOfflineQueue = create<OfflineQueueState>((set, get) => ({
  drafts: [],
  pendingSos: null,
  syncing: false,

  async hydrateForUser(userId) {
    if (!userId) {
      set({ drafts: [], pendingSos: null });
      return;
    }
    try {
      const raw = await AsyncStorage.getItem(QUEUE_KEY);
      const parsed = raw ? (JSON.parse(raw) as OfflineComplaintDraft[]) : [];
      // Strictly filter drafts belonging to this account only
      const own = parsed.filter((d) => d.userId === userId);
      if (own.length !== parsed.length) await persistDrafts(own);
      set({ drafts: own });
    } catch {
      set({ drafts: [] });
    }
  },

  async enqueueComplaint(input) {
    const draft: OfflineComplaintDraft = {
      ...input,
      localId: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      attempts: 0,
      lastError: null,
    };
    const next = [draft, ...get().drafts];
    set({ drafts: next });
    await persistDrafts(next);
    return draft;
  },

  async updateDraftUploadId(localId, uploadId) {
    const next = get().drafts.map((d) => (d.localId === localId ? { ...d, uploadId } : d));
    set({ drafts: next });
    await persistDrafts(next);
  },

  async removeDraft(localId) {
    const next = get().drafts.filter((d) => d.localId !== localId);
    set({ drafts: next });
    await persistDrafts(next);
  },

  async markDraftError(localId, error) {
    const next = get().drafts.map((d) =>
      d.localId === localId ? { ...d, attempts: d.attempts + 1, lastError: error } : d,
    );
    set({ drafts: next });
    await persistDrafts(next);
  },

  setPendingSos(pendingSos) {
    set({ pendingSos });
  },

  setSyncing(syncing) {
    set({ syncing });
  },

  async clearAllForLogout() {
    await AsyncStorage.removeItem(QUEUE_KEY).catch(() => {});
    set({ drafts: [], pendingSos: null, syncing: false });
  },
}));
