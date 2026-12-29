// Strictly DEVELOPMENT-ONLY mock adapter with synthetic Mahodiya pilot fixtures.
// Never contains real participant data, never fabricates external threat-intel or live flights.
// Automatically disabled in release builds (src/config/env.ts).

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
import { CONSTANTS, MAHODIYA_CENTROID } from "@/config/constants";
import { isEmergencyMessage } from "@/security/emergencyCheck";

const nowIso = () => new Date().toISOString();

const MOCK_CITIZEN: UserProfile = {
  id: "mock-citizen-001",
  name: "Sunita Verma (Demo)",
  phone: "+919800000001",
  email: "sunita.demo@example.invalid",
  role: "citizen",
  status: "active",
  language: "hi",
  textSize: "md",
  gender: "female",
  jurisdictionId: "jur-mahodiya",
  villageOther: null,
  emergencyContactCount: 2,
  authority: null,
  mustChangePassword: false,
  createdAt: "2026-09-15T10:00:00.000Z",
};

const MOCK_AUTHORITY: UserProfile = {
  id: "mock-authority-001",
  name: "Rakesh Patel (Officer Demo)",
  phone: "+919800000099",
  email: "officer.demo@example.invalid",
  role: "authority",
  status: "active",
  language: "hi",
  textSize: "md",
  gender: "male",
  jurisdictionId: "jur-sehore",
  villageOther: null,
  emergencyContactCount: 0,
  authority: {
    title: "Block Development Officer (Demo)",
    jurisdictionIds: ["jur-sehore", "jur-mahodiya"],
    departmentId: null,
  },
  mustChangePassword: false,
  createdAt: "2026-09-01T10:00:00.000Z",
};

let activeMockUser: UserProfile = MOCK_CITIZEN;

let mockContacts: EmergencyContact[] = [
  {
    id: "ct-1",
    name: "Rekha Verma (Synthetic)",
    relation: "mother",
    phone: "+919800000011",
    email: null,
  },
  {
    id: "ct-2",
    name: "Mohan Verma (Synthetic)",
    relation: "brother",
    phone: "+919800000012",
    email: "mohan.demo@example.invalid",
  },
];

export const MOCK_JURISDICTIONS: JurisdictionOption[] = [
  { id: "jur-mahodiya", name: { hi: "महोदिया", en: "Mahodiya" }, type: "village", parentId: "jur-gp-mahodiya" },
  { id: "jur-ashta", name: { hi: "आष्टा", en: "Ashta" }, type: "village", parentId: "jur-sehore" },
  { id: "jur-bilkisganj", name: { hi: "बिलकिसगंज", en: "Bilkisganj" }, type: "village", parentId: "jur-sehore" },
  { id: "jur-sehore", name: { hi: "सीहोर", en: "Sehore" }, type: "district", parentId: null },
];

export const MOCK_SCHEMES: SchemeDetail[] = [
  {
    id: "sch-ladli-behna",
    slug: "mp-ladli-behna-yojana",
    name: { hi: "मुख्यमंत्री लाड़ली बहना योजना", en: "Mukhyamantri Ladli Behna Yojana" },
    benefitShort: {
      hi: "पात्र महिलाओं को मासिक आर्थिक सहायता (आधिकारिक पोर्टल पर वर्तमान राशि जाँचें)",
      en: "Monthly financial assistance for eligible women (verify current amount on official portal)",
    },
    categories: ["women", "financial_inclusion"],
    level: "state",
    state: "Madhya Pradesh",
    summary: {
      hi: "मध्य प्रदेश की पात्र महिलाओं के आर्थिक स्वावलंबन और परिवार के पोषण स्तर में सुधार हेतु योजना।",
      en: "State assistance programme supporting financial independence and family nutrition for eligible women in Madhya Pradesh.",
    },
    benefits: {
      hi: "आधार-लिंक्ड DBT बैंक खाते में मासिक सहायता राशि।",
      en: "Direct Benefit Transfer (DBT) monthly assistance into Aadhaar-seeded bank account.",
    },
    eligibilityText: {
      hi: "मध्य प्रदेश की स्थानीय निवासी, विवाहित/विधवा/परित्यक्ता महिलाएँ। अंतिम पात्रता ग्राम पंचायत या आधिकारिक पोर्टल पर सत्यापित करें।",
      en: "Resident women of Madhya Pradesh meeting age and income norms. Always confirm latest rules at Gram Panchayat or official portal.",
    },
    documents: [
      { key: "aadhaar", label: { hi: "आधार कार्ड", en: "Aadhaar card" }, icon: "badge" },
      { key: "samagra_id", label: { hi: "समग्र आईडी", en: "Samagra ID" }, icon: "family" },
      { key: "bank_passbook", label: { hi: "बैंक पासबुक", en: "Bank passbook" }, icon: "bank" },
      { key: "mobile_number", label: { hi: "मोबाइल नंबर", en: "Mobile number" }, icon: "phone" },
    ],
    howToApply: {
      hi: "ग्राम पंचायत कार्यालय, आँगनवाड़ी केंद्र या विशेष शिविर में समग्र ई-केवाईसी के साथ आवेदन।",
      en: "Apply at Gram Panchayat office, Anganwadi centre, or camp with Samagra e-KYC.",
    },
    whereToApply: { hi: "ग्राम पंचायत / वार्ड कार्यालय", en: "Gram Panchayat / Ward Office" },
    officialUrl: "https://cmladlibahna.mp.gov.in",
    sourceName: { hi: "मध्य प्रदेश शासन (आधिकारिक पोर्टल)", en: "Government of Madhya Pradesh" },
    helpline: "181",
    lastVerifiedAt: "2026-11-20T00:00:00.000Z",
    publishedAt: "2026-10-01T00:00:00.000Z",
    version: 2,
    saved: { checkedDocuments: ["aadhaar", "mobile_number"] },
  },
  {
    id: "sch-pm-kisan",
    slug: "pm-kisan-samman-nidhi",
    name: { hi: "पीएम किसान सम्मान निधि", en: "PM-KISAN Samman Nidhi" },
    benefitShort: {
      hi: "पात्र किसान परिवारों को तीन किस्तों में वार्षिक आय सहायता",
      en: "Annual income support in three instalments to eligible landholding farmer families",
    },
    categories: ["farmers"],
    level: "central",
    state: null,
    summary: {
      hi: "छोटे और पात्र भूमिधारक किसान परिवारों की कृषि आवश्यकताओं हेतु केंद्र सरकार की DBT सहायता।",
      en: "Central government DBT support helping eligible farmer families meet agricultural input needs.",
    },
    benefits: {
      hi: "बैंक खाते में सीधे DBT किस्तें (e-KYC व भू-सत्यापन आवश्यक)।",
      en: "Direct bank instalments subject to e-KYC and land-record verification.",
    },
    eligibilityText: {
      hi: "खेती योग्य भूमि वाले पात्र किसान परिवार (संस्थागत व आयकरदाता बाहर)।",
      en: "Eligible landholding farmer families (subject to statutory exclusion criteria).",
    },
    documents: [
      { key: "aadhaar", label: { hi: "आधार कार्ड", en: "Aadhaar card" }, icon: "badge" },
      { key: "land_record", label: { hi: "ज़मीन के कागज़ (खसरा/B1)", en: "Land records (khasra/B1)" }, icon: "land" },
      { key: "bank_passbook", label: { hi: "बैंक पासबुक", en: "Bank passbook" }, icon: "bank" },
    ],
    howToApply: {
      hi: "CSC केंद्र, पटवारी/राजस्व अधिकारी या pmkisan.gov.in पर पंजीकरण।",
      en: "Register via CSC centre, Patwari/revenue office, or pmkisan.gov.in.",
    },
    whereToApply: { hi: "CSC / ग्राम पंचायत / pmkisan.gov.in", en: "CSC / Gram Panchayat / pmkisan.gov.in" },
    officialUrl: "https://pmkisan.gov.in",
    sourceName: { hi: "कृषि एवं किसान कल्याण मंत्रालय", en: "Ministry of Agriculture & Farmers Welfare" },
    helpline: "155261",
    lastVerifiedAt: "2026-12-01T00:00:00.000Z",
    publishedAt: "2026-10-01T00:00:00.000Z",
    version: 1,
    saved: null,
  },
  {
    id: "sch-ayushman",
    slug: "ayushman-bharat-pmjay",
    name: { hi: "आयुष्मान भारत (PM-JAY)", en: "Ayushman Bharat (PM-JAY)" },
    benefitShort: {
      hi: "सूचीबद्ध अस्पतालों में कैशलेस स्वास्थ्य सुरक्षा",
      en: "Cashless secondary and tertiary hospitalisation cover at empanelled hospitals",
    },
    categories: ["health"],
    level: "central",
    state: null,
    summary: {
      hi: "पात्र परिवारों को सूचीबद्ध सरकारी व निजी अस्पतालों में कैशलेस इलाज की सुविधा।",
      en: "Health assurance cover for eligible households at empanelled public and private hospitals.",
    },
    benefits: {
      hi: "पात्रता अनुसार परिवार प्रति वर्ष कैशलेस उपचार सुरक्षा।",
      en: "Cashless inpatient cover per eligible family per year as per scheme norms.",
    },
    eligibilityText: {
      hi: "SECC सूची, संबल/खाद्य सुरक्षा पर्ची या वरिष्ठ नागरिक पात्रता के अनुसार।",
      en: "Based on SECC criteria, eligible ration/Sambal categories, or senior citizen provisions.",
    },
    documents: [
      { key: "aadhaar", label: { hi: "आधार कार्ड", en: "Aadhaar card" }, icon: "badge" },
      { key: "ration_card", label: { hi: "राशन कार्ड", en: "Ration card" }, icon: "receipt" },
      { key: "samagra_id", label: { hi: "समग्र आईडी", en: "Samagra ID" }, icon: "family" },
    ],
    howToApply: {
      hi: "नज़दीकी आयुष्मान मित्र, PHC/CHC या CSC केंद्र पर आयुष्मान कार्ड बनवाएँ।",
      en: "Generate Ayushman card via Ayushman Mitra at PHC/CHC or CSC centre.",
    },
    whereToApply: { hi: "PHC / CHC / CSC केंद्र", en: "PHC / CHC / CSC Centre" },
    officialUrl: "https://pmjay.gov.in",
    sourceName: { hi: "राष्ट्रीय स्वास्थ्य प्राधिकरण (NHA)", en: "National Health Authority" },
    helpline: "14555",
    lastVerifiedAt: "2026-12-05T00:00:00.000Z",
    publishedAt: "2026-10-01T00:00:00.000Z",
    version: 1,
    saved: null,
  },
];

let savedSchemeMap: Record<string, string[]> = {
  "sch-ladli-behna": ["aadhaar", "mobile_number"],
};

let mockComplaints: ComplaintDetail[] = [
  {
    id: "cmp-001",
    complaintNo: "SS-2026-000104",
    category: "water_supply",
    categorySource: "ai_accepted",
    status: "IN_PROGRESS",
    imageUrl: null,
    description: "Handpump near primary school lane has broken handle since 4 days.",
    landmark: "Primary School Chowk, Mahodiya",
    location: { lat: 23.2039, lng: 77.0851 },
    locationAccuracyM: 14,
    village: { hi: "महोदिया", en: "Mahodiya" },
    department: { id: "dept-phe", name: { hi: "लोक स्वास्थ्य यांत्रिकी (जल)", en: "Public Health Engineering (Water)" } },
    onBehalfOf: null,
    supporterCount: 3,
    statusChangedAt: "2026-12-27T09:00:00.000Z",
    resolutionImageUrl: null,
    rejection: null,
    reopenCount: 0,
    resolvedAt: null,
    canReopen: false,
    createdAt: "2026-12-24T08:30:00.000Z",
    updatedAt: "2026-12-27T09:00:00.000Z",
    citizen: { name: "Sunita Verma (Demo)", maskedPhone: "98XXXXXX01" },
    assignee: { id: "mock-authority-001", name: "Rakesh Patel (Officer Demo)" },
    timeline: [
      {
        type: "created",
        fromStatus: null,
        toStatus: "SUBMITTED",
        text: null,
        visibility: "public",
        actorRole: "citizen",
        at: "2026-12-24T08:30:00.000Z",
      },
      {
        type: "status_change",
        fromStatus: "SUBMITTED",
        toStatus: "IN_PROGRESS",
        text: "Technician assigned to inspect handpump assembly.",
        visibility: "public",
        actorRole: "authority",
        actorName: "Rakesh Patel (Officer Demo)",
        at: "2026-12-27T09:00:00.000Z",
      },
    ],
  },
  {
    id: "cmp-002",
    complaintNo: "SS-2026-000091",
    category: "road_damage",
    categorySource: "user_selected",
    status: "SUBMITTED",
    imageUrl: null,
    description: "Deep pothole near bus stand culvert filling with water.",
    landmark: "Mahodiya Bus Stand",
    location: { lat: 23.2015, lng: 77.0825 },
    locationAccuracyM: 18,
    village: { hi: "महोदिया", en: "Mahodiya" },
    department: { id: "dept-pwd", name: { hi: "लोक निर्माण विभाग (सड़क)", en: "Public Works Department (Roads)" } },
    onBehalfOf: null,
    supporterCount: 5,
    statusChangedAt: "2026-12-26T11:00:00.000Z",
    resolutionImageUrl: null,
    rejection: null,
    reopenCount: 0,
    resolvedAt: null,
    canReopen: false,
    createdAt: "2026-12-26T11:00:00.000Z",
    updatedAt: "2026-12-26T11:00:00.000Z",
    citizen: { name: "Sunita Verma (Demo)", maskedPhone: "98XXXXXX01" },
    assignee: null,
    timeline: [
      {
        type: "created",
        fromStatus: null,
        toStatus: "SUBMITTED",
        text: null,
        visibility: "public",
        actorRole: "citizen",
        at: "2026-12-26T11:00:00.000Z",
      },
    ],
  },
];

let mockActiveSos: SosOwnerView | null = null;

let mockDonorProfile: BloodDonorProfile | null = null;

const MOCK_DONORS: BloodDonorSearchResult[] = [
  {
    id: "dnr-1",
    displayName: "Amit S. (Demo)",
    bloodGroup: "O+",
    exactMatch: true,
    distanceM: 1400,
    village: { hi: "महोदिया", en: "Mahodiya" },
    maskedPhone: "98XXXXXX21",
  },
  {
    id: "dnr-2",
    displayName: "Kavita R. (Demo)",
    bloodGroup: "B+",
    exactMatch: false,
    distanceM: 4200,
    village: { hi: "सीहोर", en: "Sehore" },
    maskedPhone: "98XXXXXX34",
  },
];

const MOCK_SERVICES: EmergencyServiceItem[] = [
  {
    id: "srv-phc-1",
    source: "curated",
    type: "phc_chc",
    name: { hi: "प्राथमिक स्वास्थ्य केंद्र, महोदिया (डेमो)", en: "Primary Health Centre, Mahodiya (Demo)" },
    address: { hi: "मुख्य मार्ग, महोदिया, सीहोर", en: "Main Road, Mahodiya, Sehore" },
    phones: ["108"],
    lat: 23.2045,
    lng: 77.0862,
    distanceM: 420,
    is24x7: true,
    notes: { hi: "24x7 आपातकालीन प्राथमिक चिकित्सा", en: "24x7 emergency first aid" },
    verifiedAt: "2026-11-15T00:00:00.000Z",
  },
  {
    id: "srv-pol-1",
    source: "curated",
    type: "police",
    name: { hi: "थाना सीहोर कोतवाली (डेमो)", en: "Sehore Kotwali Police Station (Demo)" },
    address: { hi: "कोतवाली रोड, सीहोर", en: "Kotwali Road, Sehore" },
    phones: ["100", "112"],
    lat: 23.2008,
    lng: 77.0801,
    distanceM: 980,
    is24x7: true,
    notes: { hi: "महिला हेल्प डेस्क उपलब्ध", en: "Women help desk available" },
    verifiedAt: "2026-11-15T00:00:00.000Z",
  },
  {
    id: "srv-hosp-1",
    source: "curated",
    type: "hospital",
    name: { hi: "जिला चिकित्सालय, सीहोर (डेमो)", en: "District Hospital, Sehore (Demo)" },
    address: { hi: "अस्पताल रोड, सीहोर", en: "Hospital Road, Sehore" },
    phones: ["108"],
    lat: 23.1972,
    lng: 77.0785,
    distanceM: 1850,
    is24x7: true,
    notes: { hi: "ब्लड बैंक व ट्रॉमा यूनिट", en: "Blood bank & trauma unit" },
    verifiedAt: "2026-11-15T00:00:00.000Z",
  },
];

let mockSessions: Record<string, ChatSessionDetail> = {
  "chat-1": {
    id: "chat-1",
    mode: "general",
    letterType: null,
    schemeId: null,
    title: "सरकारी योजनाओं की जानकारी",
    messageCount: 1,
    lastMessageAt: nowIso(),
    remainingToday: 29,
    messages: [
      {
        id: "msg-1",
        role: "assistant",
        text: "नमस्ते! मैं सहायक हूँ। सरकारी योजनाओं या पंचायत पत्र के बारे में पूछें। (डेवलपमेंट मॉक मोड)",
        intent: "answer",
        cards: [
          {
            slug: MOCK_SCHEMES[0].slug,
            name: MOCK_SCHEMES[0].name,
            benefitShort: MOCK_SCHEMES[0].benefitShort,
          },
        ],
        letter: null,
        letterEdited: null,
        createdAt: nowIso(),
      },
    ],
  },
};

let mockNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    type: "complaint_status",
    templateKey: "complaint_status",
    params: { complaintNo: "SS-2026-000104", status: "IN_PROGRESS" },
    link: "/complaints/cmp-001",
    read: false,
    createdAt: "2026-12-27T09:05:00.000Z",
  },
  {
    id: "notif-2",
    type: "scheme_updated",
    templateKey: "scheme_updated",
    params: { scheme: "Mukhyamantri Ladli Behna Yojana" },
    link: "/schemes/mp-ladli-behna-yojana",
    read: true,
    createdAt: "2026-12-20T12:00:00.000Z",
  },
];

let mockSocEvents: SocEventPreview[] = [
  {
    id: "soc-syn-1",
    eventType: "auth.failed_burst",
    severity: "high",
    status: "open",
    summary: {
      en: "Synthetic test: 7 repeated failed logins on redacted account +91XXXXXX0099",
      hi: "सिंथेटिक परीक्षण: छिपाए गए खाते +91XXXXXX0099 पर 7 असफल लॉगिन प्रयास",
    },
    count: 7,
    redactedActor: "ip:198.51.100.x",
    detectedAt: "2026-12-29T04:20:00.000Z",
    synthetic: true,
  },
  {
    id: "soc-syn-2",
    eventType: "scope.violation_blocked",
    severity: "medium",
    status: "acknowledged",
    summary: {
      en: "Synthetic test: Out-of-jurisdiction complaint access blocked by API RBAC",
      hi: "सिंथेटिक परीक्षण: कार्यक्षेत्र के बाहर शिकायत पहुँच API द्वारा रोकी गई",
    },
    count: 2,
    redactedActor: "staff:redacted-04",
    detectedAt: "2026-12-28T16:10:00.000Z",
    synthetic: true,
  },
];

export const mockApi = {
  async login(phone: string): Promise<AuthSessionResponse> {
    const clean = phone.replace(/\D/g, "").slice(-10);
    activeMockUser = clean === "9800000099" ? { ...MOCK_AUTHORITY } : { ...MOCK_CITIZEN, phone: `+91${clean}` };
    return {
      accessToken: `mock-access-${Date.now()}`,
      expiresIn: 900,
      user: activeMockUser,
      refreshToken: "mock_native_refresh_token_43_chars_00000001",
      refreshExpiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      familyId: "00000000-0000-4000-8000-000000000001",
    };
  },

  async register(body: { name: string; phone: string; jurisdictionId?: string; villageOther?: string }): Promise<AuthSessionResponse> {
    activeMockUser = {
      ...MOCK_CITIZEN,
      id: `mock-citizen-${Date.now()}`,
      name: body.name,
      phone: body.phone.startsWith("+91") ? body.phone : `+91${body.phone.replace(/\D/g, "").slice(-10)}`,
      jurisdictionId: body.jurisdictionId ?? "jur-mahodiya",
      villageOther: body.villageOther ?? null,
      emergencyContactCount: 0,
    };
    mockContacts = [];
    return {
      accessToken: `mock-access-${Date.now()}`,
      expiresIn: 900,
      user: activeMockUser,
      refreshToken: "mock_native_refresh_token_43_chars_00000002",
      refreshExpiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      familyId: "00000000-0000-4000-8000-000000000002",
    };
  },

  async me(): Promise<UserProfile> {
    return { ...activeMockUser, emergencyContactCount: mockContacts.length };
  },

  async nativeSessions(): Promise<NativeDeviceSession[]> {
    return [
      {
        familyId: "00000000-0000-4000-8000-000000000001",
        deviceLabel: "Android Emulator / Native Device (Demo)",
        createdAt: "2026-12-29T05:00:00.000Z",
        lastUsedAt: nowIso(),
        current: true,
      },
    ];
  },

  async contacts(): Promise<EmergencyContact[]> {
    return [...mockContacts];
  },

  async addContact(body: Omit<EmergencyContact, "id">): Promise<EmergencyContact> {
    const item: EmergencyContact = { ...body, id: `ct-${Date.now()}` };
    mockContacts = [...mockContacts, item];
    activeMockUser = { ...activeMockUser, emergencyContactCount: mockContacts.length };
    return item;
  },

  async removeContact(id: string): Promise<{ ok: true }> {
    mockContacts = mockContacts.filter((c) => c.id !== id);
    activeMockUser = { ...activeMockUser, emergencyContactCount: mockContacts.length };
    return { ok: true };
  },

  async jurisdictions(q?: string): Promise<JurisdictionOption[]> {
    const needle = (q ?? "").trim().toLowerCase();
    if (!needle) return MOCK_JURISDICTIONS;
    return MOCK_JURISDICTIONS.filter(
      (j) => j.name.en.toLowerCase().includes(needle) || j.name.hi.includes(needle),
    );
  },

  async schemes(params?: { category?: string; level?: string; q?: string }): Promise<SchemeCard[]> {
    return MOCK_SCHEMES.filter((s) => {
      if (params?.category && !s.categories.includes(params.category as never)) return false;
      if (params?.level && s.level !== params.level) return false;
      if (params?.q) {
        const q = params.q.toLowerCase();
        return s.name.en.toLowerCase().includes(q) || s.name.hi.includes(params.q);
      }
      return true;
    });
  },

  async schemeDetail(slug: string): Promise<SchemeDetail> {
    const found = MOCK_SCHEMES.find((s) => s.slug === slug) ?? MOCK_SCHEMES[0];
    const checked = savedSchemeMap[found.id];
    return { ...found, saved: checked ? { checkedDocuments: checked } : null };
  },

  async eligibility(answers: Record<string, string | undefined>): Promise<{
    results: EligibilityResultItem[];
    counts: { likely: number; maybe: number; no: number };
  }> {
    const results: EligibilityResultItem[] = MOCK_SCHEMES.map((s) => {
      let result: "likely" | "maybe" | "no" = "maybe";
      if (s.slug.includes("ladli") && answers.gender === "male") result = "no";
      else if (s.slug.includes("ladli") && answers.gender === "female") result = "likely";
      else if (s.slug.includes("kisan") && answers.occupation === "farmer_own_land") result = "likely";
      else if (s.slug.includes("ayushman") && answers.rationCard === "bpl_antyodaya") result = "likely";
      return {
        ...s,
        schemeId: s.id,
        result,
        reasons: ["Confirm final criteria at Gram Panchayat / official portal."],
      };
    });
    const counts = {
      likely: results.filter((r) => r.result === "likely").length,
      maybe: results.filter((r) => r.result === "maybe").length,
      no: results.filter((r) => r.result === "no").length,
    };
    return { results, counts };
  },

  async savedSchemes(): Promise<SavedSchemeItem[]> {
    const out: SavedSchemeItem[] = [];
    for (const [id, checked] of Object.entries(savedSchemeMap)) {
      const s = MOCK_SCHEMES.find((x) => x.id === id);
      if (!s) continue;
      out.push({
        id: s.id,
        slug: s.slug,
        name: s.name,
        benefitShort: s.benefitShort,
        categories: s.categories,
        level: s.level,
        state: s.state,
        documentsTotal: s.documents.length,
        documentsReady: checked.length,
        checkedDocuments: checked,
        missingDocuments: s.documents
          .filter((d) => !checked.includes(d.key))
          .map((d) => ({ key: d.key, label: d.label })),
        updated: false,
      });
    }
    return out;
  },

  async saveScheme(schemeId: string, checkedDocuments?: string[]) {
    savedSchemeMap[schemeId] = checkedDocuments ?? savedSchemeMap[schemeId] ?? [];
    return { schemeId, checkedDocuments: savedSchemeMap[schemeId] };
  },

  async unsaveScheme(schemeId: string) {
    delete savedSchemeMap[schemeId];
    return { removed: true };
  },

  async nearbyEmergency(type: string, lat?: number, lng?: number) {
    const filtered = MOCK_SERVICES.filter((s) =>
      type === "hospital" ? s.type === "hospital" || s.type === "phc_chc" : s.type === type,
    );
    return {
      services: filtered.length ? filtered : MOCK_SERVICES,
      placesUsed: false,
      from: { lat: lat ?? MAHODIYA_CENTROID.lat, lng: lng ?? MAHODIYA_CENTROID.lng },
      approximate: lat === undefined,
    };
  },

  async triggerSos(body: { lat?: number; lng?: number; accuracyM?: number; source: SosOwnerView["locationSource"] }): Promise<SosOwnerView> {
    if (mockActiveSos && (mockActiveSos.status === "ACTIVE" || mockActiveSos.status === "ACKNOWLEDGED")) {
      return { ...mockActiveSos, existing: true };
    }
    const loc =
      body.lat !== undefined && body.lng !== undefined
        ? { lat: body.lat, lng: body.lng }
        : MAHODIYA_CENTROID;
    const approx = body.source !== "gps" || (body.accuracyM ?? 0) > 100;
    const trackUrl = `https://suraksha-setu-zeta.vercel.app/track/mock_synthetic_token_${Date.now()}`;
    mockActiveSos = {
      id: `sos-${Date.now()}`,
      status: "ACTIVE",
      existing: false,
      triggeredAt: nowIso(),
      lastUpdateAt: nowIso(),
      locationSource: body.source,
      approximate: approx,
      lastLocation: loc,
      lastAccuracyM: body.accuracyM ?? null,
      trackUrl,
      smsRecipients: mockContacts.map((c) => c.phone),
      smsBody: `${activeMockUser.name} needs help! Live location: ${trackUrl} — Suraksha Setu (Demo)`,
      contacts: mockContacts.map((c) => ({
        name: c.name,
        relation: c.relation,
        phone: c.phone,
        emailed: Boolean(c.email),
      })),
      emailTargets: mockContacts.filter((c) => c.email).length,
      emailedCount: mockContacts.filter((c) => c.email).length,
      acknowledgedBy: null,
      acknowledgedAt: null,
      resolvedAt: null,
      closeOutcome: null,
    };
    return mockActiveSos;
  },

  async activeMineSos(): Promise<SosOwnerView[]> {
    return mockActiveSos && (mockActiveSos.status === "ACTIVE" || mockActiveSos.status === "ACKNOWLEDGED")
      ? [mockActiveSos]
      : [];
  },

  async getSos(id: string): Promise<SosOwnerView> {
    if (mockActiveSos && mockActiveSos.id === id) return mockActiveSos;
    throw { status: 404, code: "NOT_FOUND", message: "SOS not found", details: [] };
  },

  async resolveSos(): Promise<SosOwnerView> {
    if (mockActiveSos) {
      mockActiveSos = { ...mockActiveSos, status: "RESOLVED_SAFE", resolvedAt: nowIso() };
      return mockActiveSos;
    }
    throw { status: 404, code: "NOT_FOUND", details: [] };
  },

  async classifyPhoto(): Promise<ClassifyResult> {
    return {
      uploadId: `upl-${Date.now()}`,
      aiSuggestion: { category: "road_damage", confidence: 0.84, confident: true },
    };
  },

  async routePreview(category: string): Promise<ComplaintRoutePreview> {
    const deptName =
      category === "water_supply" || category === "waterlogging"
        ? { hi: "लोक स्वास्थ्य यांत्रिकी (जल)", en: "Public Health Engineering (Water)" }
        : { hi: "ग्राम पंचायत / लोक निर्माण विभाग", en: "Gram Panchayat / Public Works" };
    return {
      village: { hi: "महोदिया", en: "Mahodiya" },
      department: { id: "dept-demo", name: deptName },
    };
  },

  async nearbyComplaints(category: string): Promise<NearbyComplaintHint[]> {
    return mockComplaints
      .filter((c) => c.category === category && c.status !== "RESOLVED" && c.status !== "REJECTED")
      .map((c) => ({
        id: c.id,
        complaintNo: c.complaintNo,
        category: c.category,
        status: c.status,
        landmark: c.landmark,
        distanceM: 180,
        supporterCount: c.supporterCount,
        supportedByMe: false,
        createdAt: c.createdAt,
      }));
  },

  async createComplaint(body: {
    category: ComplaintDetail["category"];
    description?: string;
    landmark?: string;
    location?: { lat: number; lng: number; accuracyM?: number };
  }): Promise<ComplaintDetail> {
    const item: ComplaintDetail = {
      id: `cmp-${Date.now()}`,
      complaintNo: `SS-2026-00${Math.floor(110 + Math.random() * 880)}`,
      category: body.category,
      categorySource: "user_selected",
      status: "SUBMITTED",
      imageUrl: null,
      description: body.description ?? null,
      landmark: body.landmark ?? null,
      location: body.location ?? MAHODIYA_CENTROID,
      locationAccuracyM: body.location?.accuracyM ?? null,
      village: { hi: "महोदिया", en: "Mahodiya" },
      department: { id: "dept-gp", name: { hi: "ग्राम पंचायत महोदिया", en: "Gram Panchayat Mahodiya" } },
      onBehalfOf: null,
      supporterCount: 0,
      statusChangedAt: nowIso(),
      resolutionImageUrl: null,
      rejection: null,
      reopenCount: 0,
      resolvedAt: null,
      canReopen: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      timeline: [
        {
          type: "created",
          fromStatus: null,
          toStatus: "SUBMITTED",
          text: null,
          visibility: "public",
          actorRole: "citizen",
          at: nowIso(),
        },
      ],
    };
    mockComplaints = [item, ...mockComplaints];
    return item;
  },

  async myComplaints(status?: string): Promise<{ items: ComplaintListItem[]; nextPage: number | null }> {
    const items = mockComplaints.filter((c) => {
      if (status === "resolved") return c.status === "RESOLVED";
      if (status === "rejected") return c.status === "REJECTED";
      if (status === "open") return c.status !== "RESOLVED" && c.status !== "REJECTED";
      return true;
    });
    return {
      items: items.map((c) => ({
        ...c,
        department: c.department?.name ?? null,
      })),
      nextPage: null,
    };
  },

  async complaintDetail(id: string): Promise<ComplaintDetail> {
    const found = mockComplaints.find((c) => c.id === id);
    if (!found) throw { status: 404, code: "NOT_FOUND", details: [] };
    return found;
  },

  async donorMe(): Promise<BloodDonorProfile> {
    if (!mockDonorProfile) throw { status: 404, code: "NOT_FOUND", details: [] };
    return mockDonorProfile;
  },

  async saveDonor(body: { bloodGroup: BloodDonorProfile["bloodGroup"]; available: boolean }): Promise<BloodDonorProfile> {
    mockDonorProfile = {
      id: "dnr-me",
      bloodGroup: body.bloodGroup,
      lastDonatedAt: null,
      eligibleFrom: nowIso(),
      eligibleNow: true,
      available: body.available,
      location: MAHODIYA_CENTROID,
      village: { hi: "महोदिया", en: "Mahodiya" },
      displayName: activeMockUser.name.split(" ")[0] + ".",
      consentAt: nowIso(),
      viewsThisMonth: 0,
    };
    return mockDonorProfile;
  },

  async searchDonors(bloodGroup: string, includeCompatible: boolean): Promise<{ donors: BloodDonorSearchResult[]; remainingRevealsToday: number }> {
    const compatible = includeCompatible
      ? CONSTANTS.bloodCompatibility[bloodGroup as keyof typeof CONSTANTS.bloodCompatibility] ?? [bloodGroup]
      : [bloodGroup];
    return {
      donors: MOCK_DONORS.filter((d) => compatible.includes(d.bloodGroup)).map((d) => ({
        ...d,
        exactMatch: d.bloodGroup === bloodGroup,
      })),
      remainingRevealsToday: 10,
    };
  },

  async chatSessions(): Promise<ChatSessionSummary[]> {
    return Object.values(mockSessions);
  },

  async startChatSession(mode: ChatSessionDetail["mode"], letterType?: ChatSessionDetail["letterType"]): Promise<ChatSessionDetail> {
    const id = `chat-${Date.now()}`;
    const openerText =
      mode === "letter"
        ? "मैं आपके लिए पंचायत या अधिकारी को पत्र लिखने में मदद करूँगा। कृपया आवेदक का नाम और समस्या बताएं।"
        : "नमस्ते! सरकारी योजनाओं के बारे में अपना सवाल लिखें।";
    const s: ChatSessionDetail = {
      id,
      mode,
      letterType: letterType ?? null,
      schemeId: null,
      title: mode === "letter" ? "पंचायत आवेदन पत्र" : "नई बातचीत",
      messageCount: 1,
      lastMessageAt: nowIso(),
      remainingToday: 29,
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: "assistant",
          text: openerText,
          intent: "need_info",
          cards: [],
          letter: null,
          letterEdited: null,
          createdAt: nowIso(),
        },
      ],
    };
    mockSessions[id] = s;
    return s;
  },

  async sendChatMessage(sessionId: string, text: string, skipEmergencyCheck = false): Promise<ChatSessionDetail> {
    const s = mockSessions[sessionId];
    if (!s) throw { status: 404, code: "NOT_FOUND", details: [] };
    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user" as const,
      text,
      intent: null,
      cards: [],
      letter: null,
      letterEdited: null,
      createdAt: nowIso(),
    };
    const emergency = !skipEmergencyCheck && isEmergencyMessage(text);
    const reply = emergency
      ? {
          id: `a-${Date.now() + 1}`,
          role: "notice" as const,
          text: "यह आपातकाल लग रहा है। तुरंत नीचे SOS खोलें या 112 पर कॉल करें।",
          intent: "emergency",
          cards: [],
          letter: null,
          letterEdited: null,
          createdAt: nowIso(),
        }
      : s.mode === "letter"
        ? {
            id: `a-${Date.now() + 1}`,
            role: "assistant" as const,
            text: "आपका आवेदन पत्र तैयार है। नीचे दबाकर जाँचें, बदलें या प्रिंट करें।",
            intent: "letter_ready",
            cards: [],
            letter: {
              to: "सरपंच / सचिव महोदय,\nग्राम पंचायत महोदिया, जिला सीहोर (म.प्र.)",
              subject: "गाँव की नागरिक समस्या के समाधान हेतु निवेदन",
              body: `महोदय,\n\nसविनय निवेदन है कि मैं ग्राम महोदिया का/की निवासी हूँ। ${text}\n\nअतः आपसे निवेदन है कि कृपया शीघ्र आवश्यक कार्यवाही करने की कृपा करें।`,
              place: "महोदिया, सीहोर",
              date: "29/12/2026",
              applicantName: activeMockUser.name,
              mobile: "",
            },
            letterEdited: null,
            createdAt: nowIso(),
          }
        : {
            id: `a-${Date.now() + 1}`,
            role: "assistant" as const,
            text: "यहाँ प्रकाशित योजना कार्ड दिया गया है। अंतिम पात्रता व दस्तावेज़ हमेशा ग्राम पंचायत या आधिकारिक पोर्टल पर सत्यापित करें।",
            intent: "answer",
            cards: [
              {
                slug: MOCK_SCHEMES[0].slug,
                name: MOCK_SCHEMES[0].name,
                benefitShort: MOCK_SCHEMES[0].benefitShort,
              },
            ],
            letter: null,
            letterEdited: null,
            createdAt: nowIso(),
          };
    s.messages = [...s.messages, userMsg, reply];
    s.messageCount = s.messages.length;
    s.lastMessageAt = nowIso();
    s.remainingToday = Math.max(0, s.remainingToday - 1);
    return { ...s };
  },

  async notifications(): Promise<{ items: NotificationItem[]; nextPage: number | null; unread: number }> {
    return {
      items: mockNotifications,
      nextPage: null,
      unread: mockNotifications.filter((n) => !n.read).length,
    };
  },

  async markNotificationsRead(all?: boolean, ids?: string[]) {
    mockNotifications = mockNotifications.map((n) =>
      all || ids?.includes(n.id) ? { ...n, read: true } : n,
    );
    return { marked: 1, unread: mockNotifications.filter((n) => !n.read).length };
  },

  async portalOverview(): Promise<PortalOverview> {
    return {
      scope: [{ hi: "सीहोर ब्लॉक / महोदिया", en: "Sehore Block / Mahodiya" }],
      kpis: {
        openComplaints: mockComplaints.filter((c) => c.status !== "RESOLVED" && c.status !== "REJECTED").length,
        resolvedThisWeek: 4,
        activeSos: mockActiveSos && mockActiveSos.status === "ACTIVE" ? 1 : 0,
        avgResolutionDays: 2.8,
      },
      activeSos: mockActiveSos
        ? [
            {
              id: mockActiveSos.id,
              status: mockActiveSos.status,
              name: activeMockUser.name,
              village: { hi: "महोदिया", en: "Mahodiya" },
              triggeredAt: mockActiveSos.triggeredAt,
              lastLocation: mockActiveSos.lastLocation,
            },
          ]
        : [],
      needsAction: mockComplaints.slice(0, 5).map((c) => ({
        id: c.id,
        complaintNo: c.complaintNo,
        category: c.category,
        status: c.status,
        village: c.village,
        landmark: c.landmark,
        ageDays: 2,
      })),
      activity: [],
    };
  },

  async portalSosActive(): Promise<SosAuthorityView[]> {
    const list: SosAuthorityView[] = [];
    if (mockActiveSos) {
      list.push({
        id: mockActiveSos.id,
        status: mockActiveSos.status,
        user: { name: activeMockUser.name, maskedPhone: "98XXXXXX01" },
        village: { hi: "महोदिया", en: "Mahodiya" },
        jurisdictionId: "jur-mahodiya",
        triggeredAt: mockActiveSos.triggeredAt,
        lastUpdateAt: mockActiveSos.lastUpdateAt,
        lastLocation: mockActiveSos.lastLocation,
        lastAccuracyM: mockActiveSos.lastAccuracyM,
        locationSource: mockActiveSos.locationSource,
        approximate: mockActiveSos.approximate,
        flaggedForReview: false,
        acknowledgedAt: mockActiveSos.acknowledgedAt,
        resolvedAt: mockActiveSos.resolvedAt,
        closeOutcome: mockActiveSos.closeOutcome,
      });
    }
    return list;
  },

  async portalAnalytics(): Promise<PortalAnalytics> {
    return {
      from: "2026-12-01",
      to: "2026-12-29",
      byCategory: CONSTANTS.complaintCategories.map((c, idx) => ({
        category: c,
        count: idx === 0 ? 6 : idx === 4 ? 5 : 2,
      })),
      funnel: [
        { status: "SUBMITTED", count: 18 },
        { status: "VERIFIED", count: 14 },
        { status: "ASSIGNED", count: 11 },
        { status: "IN_PROGRESS", count: 9 },
        { status: "RESOLVED", count: 7 },
      ],
      sosAvgAckMinutes: 3.4,
      schemes: {
        checks: 24,
        topViewed: [
          { slug: "mp-ladli-behna-yojana", views: 31 },
          { slug: "pm-kisan-samman-nidhi", views: 22 },
        ],
      },
      ai: { withSuggestion: 15, acceptedPct: 80, correctedPct: 13.3 },
      sahayak: {
        userMessages: 64,
        llmReplies: 58,
        letters: 12,
        emergencies: 2,
        users: 19,
        tokensInPer100: 42000,
        tokensOutPer100: 14500,
        avgLatencyMs: 1850,
      },
      feedback: { total: 22, helpful: 19, helpfulPct: 86.4 },
    };
  },

  async socEvents(): Promise<SocEventPreview[]> {
    return [...mockSocEvents];
  },

  async updateSocEvent(id: string, status: SocEventPreview["status"]): Promise<SocEventPreview[]> {
    mockSocEvents = mockSocEvents.map((e) => (e.id === id ? { ...e, status } : e));
    return [...mockSocEvents];
  },
};
