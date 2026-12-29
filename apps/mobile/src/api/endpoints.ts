import { http } from "@/api/client";
import { mockApi } from "@/api/mockAdapter";
import type {
  AuthSessionResponse,
  BloodDonorProfile,
  BloodDonorSearchResult,
  ChatSessionDetail,
  ChatSessionSummary,
  ClassifyResult,
  ComplaintDetail,
  ComplaintListItem,
  ComplaintRoutePreview,
  EligibilityResultItem,
  EmergencyContact,
  EmergencyServiceItem,
  JurisdictionOption,
  LetterDraft,
  NativeDeviceSession,
  NearbyComplaintHint,
  NotificationItem,
  PortalAnalytics,
  PortalOverview,
  SavedSchemeItem,
  SchemeCard,
  SchemeDetail,
  SocEventPreview,
  SosAuthorityView,
  SosOwnerView,
  UserProfile,
} from "@/api/types";
import type {
  BloodGroup,
  ChatMode,
  ComplaintCategory,
  ComplaintStatus,
  ContactRelation,
  Gender,
  Language,
  LetterType,
  RejectionReason,
  SosCloseOutcome,
  SosLocationSource,
  TextSize,
} from "@/config/constants";
import { env } from "@/config/env";

const unwrap = <T>(p: Promise<{ data: { data: T } }>): Promise<T> => p.then((r) => r.data.data);

export const healthApi = {
  get: async (): Promise<{ status: string; db?: string; ai?: string }> => {
    if (env.useMocks) return { status: "ok", db: "mock", ai: "mock" };
    const r = await http.get("/health", { validateStatus: () => true });
    return r.data;
  },
};

export interface ServerFeatureFlags {
  contractVersion: string;
  nativeAuth: boolean;
  cyberCentre: boolean;
  securityOperations: boolean;
  aerialMonitoring: boolean;
}

export const featuresApi = {
  get: async (): Promise<ServerFeatureFlags> => {
    if (env.useMocks) {
      return {
        contractVersion: "1.1-mock",
        nativeAuth: true,
        cyberCentre: true,
        securityOperations: true,
        aerialMonitoring: true,
      };
    }
    return unwrap<ServerFeatureFlags>(http.get("/features"));
  },
};

export const authApi = {
  login: async (body: {
    phone: string;
    password: string;
    mfaCode?: string;
  }): Promise<AuthSessionResponse> => {
    if (env.useMocks) return mockApi.login(body.phone);
    const path = env.flags.nativeAuth ? "/auth/native/login" : "/auth/login";
    return unwrap<AuthSessionResponse>(http.post(path, body));
  },

  register: async (body: {
    name: string;
    phone: string;
    password: string;
    jurisdictionId?: string;
    villageOther?: string;
    language?: Language;
    gender?: Gender;
    consent: true;
  }): Promise<AuthSessionResponse> => {
    if (env.useMocks) return mockApi.register(body);
    const path = env.flags.nativeAuth ? "/auth/native/register" : "/auth/register";
    return unwrap<AuthSessionResponse>(http.post(path, body));
  },

  logout: async (): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    if (env.flags.nativeAuth) {
      // Codex W1-A /auth/native/logout authenticates via Bearer nativeFamilyId (no body needed)
      return unwrap<{ ok: boolean }>(http.post("/auth/native/logout"));
    }
    return unwrap<{ ok: boolean }>(http.post("/auth/logout"));
  },

  logoutAll: async (): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap<{ ok: boolean }>(http.post("/auth/logout-all"));
  },

  forgot: async (body: { phone: string }): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap<{ ok: boolean }>(http.post("/auth/password/forgot", body));
  },

  reset: async (
    body: { token: string; password: string } | { phone: string; code: string; password: string },
  ): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap<{ ok: boolean }>(http.post("/auth/password/reset", body));
  },

  me: async (): Promise<UserProfile> => {
    if (env.useMocks) return mockApi.me();
    return unwrap<UserProfile>(http.get("/auth/me"));
  },

  nativeSessions: async (): Promise<NativeDeviceSession[] | null> => {
    if (env.useMocks) return mockApi.nativeSessions();
    if (!env.flags.nativeAuth) return null;
    return unwrap<NativeDeviceSession[]>(http.get("/auth/native/sessions"));
  },

  revokeNativeSession: async (familyId: string): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap<{ ok: boolean }>(http.delete(`/auth/native/sessions/${encodeURIComponent(familyId)}`));
  },
};

export const usersApi = {
  update: async (body: {
    name?: string;
    language?: Language;
    textSize?: TextSize;
    gender?: Gender | null;
    email?: string | null;
    jurisdictionId?: string;
    villageOther?: string;
  }): Promise<UserProfile> => {
    if (env.useMocks) {
      const cur = await mockApi.me();
      return { ...cur, ...body };
    }
    return unwrap<UserProfile>(http.patch("/users/me", body));
  },

  changePassword: async (body: {
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthSessionResponse> => {
    if (env.useMocks) return mockApi.login("9800000001");
    const path = env.flags.nativeAuth ? "/auth/native/password" : "/users/me/password";
    return unwrap<AuthSessionResponse>(http.put(path, body));
  },

  remove: async (body: { password: string }): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap<{ ok: boolean }>(http.delete("/users/me", { data: body }));
  },

  contacts: async (): Promise<EmergencyContact[]> => {
    if (env.useMocks) return mockApi.contacts();
    return unwrap<EmergencyContact[]>(http.get("/users/me/contacts"));
  },

  addContact: async (body: {
    name: string;
    relation: ContactRelation;
    phone: string;
    email?: string | null;
  }): Promise<EmergencyContact> => {
    if (env.useMocks) return mockApi.addContact({ ...body, email: body.email ?? null });
    return unwrap<EmergencyContact>(http.post("/users/me/contacts", body));
  },

  updateContact: async (
    id: string,
    body: Partial<{ name: string; relation: ContactRelation; phone: string; email: string | null }>,
  ): Promise<EmergencyContact> => {
    if (env.useMocks) {
      const list = await mockApi.contacts();
      const found = list.find((c) => c.id === id) ?? list[0];
      return { ...found, ...body };
    }
    return unwrap<EmergencyContact>(http.patch(`/users/me/contacts/${id}`, body));
  },

  removeContact: async (id: string): Promise<{ ok: boolean }> => {
    if (env.useMocks) return mockApi.removeContact(id);
    return unwrap<{ ok: boolean }>(http.delete(`/users/me/contacts/${id}`));
  },
};

export const jurisdictionsApi = {
  search: async (params?: { type?: string; q?: string }): Promise<JurisdictionOption[]> => {
    if (env.useMocks) return mockApi.jurisdictions(params?.q);
    return unwrap<JurisdictionOption[]>(http.get("/jurisdictions", { params }));
  },
};

export const sosApi = {
  trigger: async (body: {
    lat?: number;
    lng?: number;
    accuracyM?: number;
    source: SosLocationSource;
    triggeredAt?: string;
    createdVia?: "online" | "offline_retry";
  }): Promise<SosOwnerView> => {
    if (env.useMocks) return mockApi.triggerSos(body);
    return unwrap<SosOwnerView>(http.post("/sos", body));
  },

  get: async (id: string): Promise<SosOwnerView> => {
    if (env.useMocks) return mockApi.getSos(id);
    return unwrap<SosOwnerView>(http.get(`/sos/${id}`));
  },

  mine: async (params?: { open?: 1 | "1" | "true" }): Promise<SosOwnerView[]> => {
    if (env.useMocks) return mockApi.activeMineSos();
    return unwrap<SosOwnerView[]>(http.get("/sos/mine", { params }));
  },

  location: async (
    id: string,
    body: { lat: number; lng: number; accuracyM?: number; at?: string },
  ): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap<{ ok: boolean }>(http.post(`/sos/${id}/location`, body));
  },

  resolve: async (id: string): Promise<SosOwnerView> => {
    if (env.useMocks) return mockApi.resolveSos();
    return unwrap<SosOwnerView>(http.post(`/sos/${id}/resolve`));
  },
};

export const complaintsApi = {
  classify: async (uri: string, mimeType = "image/jpeg"): Promise<ClassifyResult> => {
    if (env.useMocks) return mockApi.classifyPhoto();
    const form = new FormData();
    form.append("image", {
      uri,
      name: "complaint.jpg",
      type: mimeType,
    } as unknown as Blob);
    return unwrap<ClassifyResult>(
      http.post("/complaints/classify", form, {
        timeout: 45_000,
        headers: { "Content-Type": "multipart/form-data" },
      }),
    );
  },

  warmup: async (): Promise<{ ai: string }> => {
    if (env.useMocks) return { ai: "mock" };
    return unwrap<{ ai: string }>(http.get("/complaints/classify/warmup"));
  },

  routePreview: async (params: {
    category: ComplaintCategory;
    lat?: number;
    lng?: number;
  }): Promise<ComplaintRoutePreview> => {
    if (env.useMocks) return mockApi.routePreview(params.category);
    return unwrap<ComplaintRoutePreview>(http.get("/complaints/route-preview", { params }));
  },

  nearby: async (params: {
    category: ComplaintCategory;
    lat?: number;
    lng?: number;
  }): Promise<NearbyComplaintHint[]> => {
    if (env.useMocks) return mockApi.nearbyComplaints(params.category);
    return unwrap<NearbyComplaintHint[]>(http.get("/complaints/nearby", { params }));
  },

  support: async (id: string): Promise<{ supporterCount: number; supportedByMe: boolean }> => {
    if (env.useMocks) return { supporterCount: 4, supportedByMe: true };
    return unwrap(http.post(`/complaints/${id}/support`));
  },

  unsupport: async (id: string): Promise<{ supporterCount: number; supportedByMe: boolean }> => {
    if (env.useMocks) return { supporterCount: 3, supportedByMe: false };
    return unwrap(http.delete(`/complaints/${id}/support`));
  },

  create: async (
    body: {
      uploadId?: string;
      category: ComplaintCategory;
      description?: string;
      landmark?: string;
      location?: { lat: number; lng: number; accuracyM?: number };
      onBehalfOf?: { name: string; phone?: string } | null;
    },
    idempotencyKey?: string,
  ): Promise<ComplaintDetail> => {
    if (env.useMocks) return mockApi.createComplaint(body);
    return unwrap<ComplaintDetail>(
      http.post("/complaints", body, {
        headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      }),
    );
  },

  mine: async (params?: {
    status?: "open" | "resolved" | "rejected";
    page?: number;
  }): Promise<{ items: ComplaintListItem[]; nextPage: number | null }> => {
    if (env.useMocks) return mockApi.myComplaints(params?.status);
    return unwrap(http.get("/complaints/mine", { params }));
  },

  get: async (id: string): Promise<ComplaintDetail> => {
    if (env.useMocks) return mockApi.complaintDetail(id);
    return unwrap<ComplaintDetail>(http.get(`/complaints/${id}`));
  },

  reopen: async (id: string, body: { reason: string }): Promise<ComplaintDetail> => {
    if (env.useMocks) return mockApi.complaintDetail(id);
    return unwrap<ComplaintDetail>(http.post(`/complaints/${id}/reopen`, body));
  },

  // Staff endpoints
  staffList: async (params?: {
    status?: string;
    category?: string;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: ComplaintListItem[]; total?: number; nextPage?: number | null }> => {
    if (env.useMocks) {
      const r = await mockApi.myComplaints();
      return { items: r.items, total: r.items.length, nextPage: null };
    }
    return unwrap(http.get("/complaints", { params }));
  },

  setStatus: async (
    id: string,
    body: {
      status: ComplaintStatus;
      publicNote?: string;
      internalNote?: string;
      rejection?: { code: RejectionReason; text?: string };
    },
  ): Promise<ComplaintDetail> => {
    if (env.useMocks) {
      const detail = await mockApi.complaintDetail(id);
      detail.status = body.status;
      return { ...detail };
    }
    return unwrap<ComplaintDetail>(http.patch(`/complaints/${id}/status`, body));
  },

  addNote: async (
    id: string,
    body: { visibility: "public" | "internal"; text: string },
  ): Promise<ComplaintDetail> => {
    if (env.useMocks) {
      const detail = await mockApi.complaintDetail(id);
      detail.timeline = [
        ...detail.timeline,
        {
          type: body.visibility === "public" ? "public_note" : "internal_note",
          fromStatus: null,
          toStatus: null,
          text: body.text,
          visibility: body.visibility,
          actorRole: "authority",
          at: new Date().toISOString(),
        },
      ];
      return { ...detail };
    }
    return unwrap<ComplaintDetail>(http.post(`/complaints/${id}/notes`, body));
  },

  resolutionPhoto: async (id: string, uri: string): Promise<ComplaintDetail> => {
    if (env.useMocks) return mockApi.complaintDetail(id);
    const form = new FormData();
    form.append("image", {
      uri,
      name: "resolution.jpg",
      type: "image/jpeg",
    } as unknown as Blob);
    return unwrap<ComplaintDetail>(
      http.post(`/complaints/${id}/resolution-photo`, form, {
        timeout: 45_000,
        headers: { "Content-Type": "multipart/form-data" },
      }),
    );
  },

  revealPhone: async (id: string, target: "citizen" | "onBehalf"): Promise<{ phone: string }> => {
    if (env.useMocks) return { phone: "+919800000001" };
    return unwrap<{ phone: string }>(http.post(`/complaints/${id}/reveal-phone`, { target }));
  },
};

export const schemesApi = {
  list: async (params?: { category?: string; level?: string; q?: string }): Promise<SchemeCard[]> => {
    if (env.useMocks) return mockApi.schemes(params);
    return unwrap<SchemeCard[]>(http.get("/schemes", { params }));
  },

  get: async (slug: string): Promise<SchemeDetail> => {
    if (env.useMocks) return mockApi.schemeDetail(slug);
    return unwrap<SchemeDetail>(http.get(`/schemes/${encodeURIComponent(slug)}`));
  },

  check: async (body: {
    answers: Record<string, string | undefined>;
    save?: boolean;
  }): Promise<{
    results: EligibilityResultItem[];
    counts: { likely: number; maybe: number; no: number };
  }> => {
    if (env.useMocks) return mockApi.eligibility(body.answers);
    return unwrap(http.post("/schemes/eligibility", body));
  },

  saved: async (): Promise<SavedSchemeItem[]> => {
    if (env.useMocks) return mockApi.savedSchemes();
    return unwrap<SavedSchemeItem[]>(http.get("/users/me/saved-schemes"));
  },

  save: async (
    schemeId: string,
    body: { checkedDocuments?: string[] } = {},
  ): Promise<{ schemeId: string; checkedDocuments: string[] }> => {
    if (env.useMocks) return mockApi.saveScheme(schemeId, body.checkedDocuments);
    return unwrap(http.put(`/users/me/saved-schemes/${schemeId}`, body));
  },

  unsave: async (schemeId: string): Promise<{ removed: boolean }> => {
    if (env.useMocks) return mockApi.unsaveScheme(schemeId);
    return unwrap(http.delete(`/users/me/saved-schemes/${schemeId}`));
  },
};

export const emergencyApi = {
  nearby: async (params: {
    type: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
  }): Promise<{
    services: EmergencyServiceItem[];
    placesUsed: boolean;
    from: { lat: number; lng: number };
    approximate: boolean;
  }> => {
    if (env.useMocks) return mockApi.nearbyEmergency(params.type, params.lat, params.lng);
    return unwrap(http.get("/emergency/nearby", { params }));
  },
};

export const donorsApi = {
  me: async (): Promise<BloodDonorProfile> => {
    if (env.useMocks) return mockApi.donorMe();
    return unwrap<BloodDonorProfile>(http.get("/donors/me"));
  },

  save: async (body: {
    bloodGroup: BloodGroup;
    lastDonatedAt: string | null;
    location: { lat: number; lng: number } | null;
    available: boolean;
    consent: true;
  }): Promise<BloodDonorProfile> => {
    if (env.useMocks) return mockApi.saveDonor(body);
    return unwrap<BloodDonorProfile>(http.put("/donors/me", body));
  },

  availability: async (available: boolean): Promise<BloodDonorProfile> => {
    if (env.useMocks) return mockApi.saveDonor({ bloodGroup: "O+", available });
    return unwrap<BloodDonorProfile>(http.patch("/donors/me/availability", { available }));
  },

  remove: async (): Promise<{ removed: boolean }> => {
    if (env.useMocks) return { removed: true };
    return unwrap(http.delete("/donors/me"));
  },

  search: async (params: {
    bloodGroup: BloodGroup;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    includeCompatible?: boolean;
  }): Promise<{ donors: BloodDonorSearchResult[]; remainingRevealsToday: number }> => {
    if (env.useMocks) return mockApi.searchDonors(params.bloodGroup, params.includeCompatible ?? true);
    return unwrap(http.get("/donors/search", { params }));
  },

  reveal: async (
    donorId: string,
    bloodGroupSearched: BloodGroup,
  ): Promise<{ phone: string; remainingRevealsToday?: number }> => {
    if (env.useMocks) return { phone: "+919800000021", remainingRevealsToday: 9 };
    return unwrap(http.post(`/donors/${donorId}/reveal`, { bloodGroupSearched }));
  },
};

export const chatApi = {
  warmup: async (): Promise<void> => {
    if (env.useMocks) return;
    await http.get("/chat/warmup").catch(() => {});
  },

  sessions: async (): Promise<ChatSessionSummary[]> => {
    if (env.useMocks) return mockApi.chatSessions();
    return unwrap<ChatSessionSummary[]>(http.get("/chat/sessions"));
  },

  start: async (body: {
    mode: ChatMode;
    schemeId?: string;
    letterType?: LetterType;
  }): Promise<ChatSessionDetail> => {
    if (env.useMocks) return mockApi.startChatSession(body.mode, body.letterType);
    return unwrap<ChatSessionDetail>(http.post("/chat/sessions", body));
  },

  get: async (id: string): Promise<ChatSessionDetail> => {
    if (env.useMocks) {
      const list = await mockApi.chatSessions();
      const first = list.find((x) => x.id === id) ?? list[0];
      return mockApi.sendChatMessage(first.id, "").catch(() => ({
        ...first,
        messages: [],
        remainingToday: 29,
      }));
    }
    return unwrap<ChatSessionDetail>(http.get(`/chat/sessions/${id}`));
  },

  send: async (
    id: string,
    body: { text: string; skipEmergencyCheck?: boolean },
  ): Promise<ChatSessionDetail> => {
    if (env.useMocks) return mockApi.sendChatMessage(id, body.text, body.skipEmergencyCheck);
    return unwrap<ChatSessionDetail>(
      http.post(`/chat/sessions/${id}/messages`, body, { timeout: 85_000 }),
    );
  },

  saveLetter: async (
    sessionId: string,
    messageId: string,
    body: LetterDraft,
  ): Promise<{ letterEdited: LetterDraft }> => {
    if (env.useMocks) return { letterEdited: body };
    return unwrap(http.put(`/chat/sessions/${sessionId}/messages/${messageId}/letter`, body));
  },

  remove: async (id: string): Promise<{ ok: boolean }> => {
    if (env.useMocks) return { ok: true };
    return unwrap(http.delete(`/chat/sessions/${id}`));
  },
};

export const feedbackApi = {
  vote: async (body: { target: "sahayak_reply" | "scheme"; targetId: string; helpful: boolean }) => {
    if (env.useMocks) return { ok: true };
    return unwrap(http.post("/feedback", body));
  },
};

export const notificationsApi = {
  list: async (params?: { page?: number }): Promise<{
    items: NotificationItem[];
    nextPage: number | null;
    unread: number;
  }> => {
    if (env.useMocks) return mockApi.notifications();
    return unwrap(http.get("/notifications", { params }));
  },

  read: async (body: { ids: string[] } | { all: true }): Promise<{ marked: number; unread: number }> => {
    if (env.useMocks) return mockApi.markNotificationsRead("all" in body, "ids" in body ? body.ids : undefined);
    return unwrap(http.post("/notifications/read", body));
  },
};

export const portalApi = {
  overview: async (): Promise<PortalOverview> => {
    if (env.useMocks) return mockApi.portalOverview();
    return unwrap<PortalOverview>(http.get("/admin/overview"));
  },

  analytics: async (params?: { from?: string; to?: string }): Promise<PortalAnalytics> => {
    if (env.useMocks) return mockApi.portalAnalytics();
    return unwrap<PortalAnalytics>(http.get("/admin/analytics", { params }));
  },

  sosActive: async (params?: { window?: "24h" }): Promise<SosAuthorityView[]> => {
    if (env.useMocks) return mockApi.portalSosActive();
    return unwrap<SosAuthorityView[]>(http.get("/sos/active", { params }));
  },

  sosAcknowledge: async (id: string): Promise<SosAuthorityView> => {
    if (env.useMocks) {
      const list = await mockApi.portalSosActive();
      return { ...list[0], status: "ACKNOWLEDGED", acknowledgedAt: new Date().toISOString() };
    }
    return unwrap<SosAuthorityView>(http.post(`/sos/${id}/acknowledge`));
  },

  sosClose: async (
    id: string,
    body: { outcome: SosCloseOutcome; note?: string },
  ): Promise<SosAuthorityView> => {
    if (env.useMocks) {
      const list = await mockApi.portalSosActive();
      return { ...list[0], status: "RESOLVED_BY_AUTHORITY", closeOutcome: body.outcome };
    }
    return unwrap<SosAuthorityView>(http.post(`/sos/${id}/close`, body));
  },

  sosRevealPhone: async (
    id: string,
    body: { target: "user" } | { target: "contact"; index: number },
  ): Promise<{ phone: string }> => {
    if (env.useMocks) return { phone: "+919800000001" };
    return unwrap<{ phone: string }>(http.post(`/sos/${id}/reveal-phone`, body));
  },

  // Feature-flagged SOC expansion adapter (Codex W3-S /security/*)
  socEvents: async (): Promise<{ mode: "api" | "preview"; events: SocEventPreview[] }> => {
    if (env.flags.socApi && !env.useMocks) {
      const rows = await unwrap<
        Array<{
          _id?: string;
          id?: string;
          kind?: string;
          severity?: SocEventPreview["severity"];
          state?: SocEventPreview["status"];
          summary?: string;
          count?: number;
          actorRedacted?: string;
          lastSeenAt?: string;
          synthetic?: boolean;
        }>
      >(http.get("/security/incidents"));
      const events: SocEventPreview[] = rows.map((r) => ({
        id: String(r.id ?? r._id ?? ""),
        eventType: r.kind ?? "security.event",
        severity: r.severity ?? "medium",
        status: r.state ?? "open",
        summary: { en: r.summary ?? r.kind ?? "Security incident", hi: r.summary ?? r.kind ?? "सुरक्षा घटना" },
        count: r.count ?? 1,
        redactedActor: r.actorRedacted ?? "redacted",
        detectedAt: r.lastSeenAt ?? new Date().toISOString(),
        synthetic: Boolean(r.synthetic),
      }));
      return { mode: "api", events };
    }
    return { mode: "preview", events: await mockApi.socEvents() };
  },

  updateSocEvent: async (id: string, state: "acknowledged" | "resolved", note?: string) => {
    if (env.flags.socApi && !env.useMocks) {
      return unwrap(http.patch(`/security/incidents/${id}`, { state, ...(note ? { note } : {}) }));
    }
    return mockApi.updateSocEvent(id, state);
  },

  verifyAuditIntegrity: async () => {
    if (env.flags.socApi && !env.useMocks) {
      return unwrap<{ ok: boolean; checked?: number }>(http.post("/security/integrity/verify", {}));
    }
    return { ok: true, checked: 0 };
  },
};

// Feature-flagged Cyber Suraksha Centre API (Codex W2-C /cyber/*)
export const cyberApi = {
  analyze: async (body: { kind: "link" | "message" | "qr"; text: string }) => {
    return unwrap<Record<string, unknown>>(http.post("/cyber/analyze", body));
  },
  feedback: async (body: { verdict: string; helpful: boolean }) => {
    if (env.useMocks || !env.flags.cyberApi) return { ok: true };
    return unwrap<{ ok: boolean }>(http.post("/cyber/feedback", body));
  },
};

// Feature-flagged Aerial Infrastructure Monitoring API (Codex W4-A /aerial/*)
export const aerialApi = {
  surveys: async () => {
    if (env.useMocks || !env.flags.aerospaceApi) return [];
    return unwrap<Array<{ _id: string; name: string; createdAt: string }>>(http.get("/aerial/surveys"));
  },
  plan: async (input: Record<string, unknown>) => {
    return unwrap<Record<string, unknown>>(http.post("/aerial/plan", input));
  },
  gnss: async (body: {
    fix: { lat: number; lng: number } | null;
    accuracyM?: number;
    at?: string;
    approximate?: boolean;
  }) => {
    return unwrap<Record<string, unknown>>(http.post("/aerial/gnss", body));
  },
};
