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
  Role,
  SchemeCategory,
  SchemeLevel,
  ServiceType,
  SosCloseOutcome,
  SosLocationSource,
  SosStatus,
  TextSize,
} from "@/config/constants";

export interface LocalizedText {
  hi: string;
  en: string;
}

export interface ApiErrorDetail {
  field?: string;
  issue?: string;
}

export interface NormalizedApiError {
  network: boolean;
  status: number;
  code: string;
  message?: string;
  details: ApiErrorDetail[];
}

export interface UserAuthority {
  title: string | null;
  jurisdictionIds: string[];
  departmentId: string | null;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: Role;
  status: "active" | "inactive" | "deleted";
  language: Language;
  textSize: TextSize;
  gender: Gender | null;
  jurisdictionId: string | null;
  villageOther: string | null;
  emergencyContactCount: number;
  authority: UserAuthority | null;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresIn: number;
  user: UserProfile;
  // Returned by /auth/native/* (Codex contract 1.0-baseline)
  refreshToken?: string;
  refreshExpiresAt?: string;
  familyId?: string;
}

export interface NativeDeviceSession {
  familyId: string;
  deviceLabel?: string | null;
  createdAt?: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  current?: boolean;
}

export interface MfaStatusResponse {
  enabled: boolean;
  configured: boolean;
}

export interface MfaEnrollResponse {
  secret: string;
  expiresIn: number;
}

export interface MfaConfirmResponse {
  recoveryCodes: string[];
  reauthenticate: boolean;
}

export interface AuditIntegrityResult {
  valid: boolean;
  checked: number;
  checkpoint: { seq: number; hash: string } | null;
  issue: { at: number; reason: string } | null;
}

export type ServerCyberVerdict = "suspicious" | "unknown" | "lower_risk";

export interface ServerCyberAnalysis {
  version: string;
  verdict: ServerCyberVerdict;
  indicatorScore: number;
  confidence: "strong_indicators" | "moderate_indicators" | "limited_indicators";
  signals: Array<{ id: string; weight: number }>;
  normalizedHosts: string[];
  reputationChecked: boolean;
}

export interface SurveyApiPoint {
  lat: number;
  lng: number;
}

export interface SurveyApiInput {
  polygon: SurveyApiPoint[];
  altitudeM: number;
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
  sideOverlap: number;
  forwardOverlap: number;
  speedMps: number;
  enduranceMin: number;
  reservePercent: number;
  turnSeconds: number;
  transitM: number;
  windEastMps: number;
  windNorthMps: number;
}

export interface AerialPlanResponse {
  areaM2: number;
  footprintWidthM: number;
  footprintHeightM: number;
  gsdCmPx: number;
  gsdHeightCmPx: number;
  lineSpacingM: number;
  photoSpacingM: number;
  estimatedImages: number;
  surveyM: number;
  connectorM: number;
  transitM: number;
  routeM: number;
  calmMin: number | null;
  windMin: number | null;
  usableMin: number;
  reserveMin: number;
  withinReserve: boolean;
  turnCount: number;
  polygon: SurveyApiPoint[];
  waypoints: SurveyApiPoint[];
  assumptions: string[];
  issues?: Array<{
    id: string;
    complaintNo: string;
    category: string;
    status: string;
    location: unknown;
  }>;
}

export interface AerialSurveySummary {
  _id: string;
  name: string;
  createdAt: string;
  plan?: { areaM2?: number };
}

export interface AerialGnssResponse {
  quality: "missing" | "uncertain" | "recent";
  accuracyM: number | null;
  ageS: number | null;
  services: Array<{
    id: string;
    name: LocalizedText;
    type: ServiceType;
    distanceM: number;
    minM: number | null;
    maxM: number | null;
  }>;
  distanceType: string;
  routeVerified: boolean;
}

export interface AerialSatellitePixel {
  red: number;
  green: number;
  nir: number;
  cloud: boolean;
}

export interface AerialSatelliteSample {
  date: string;
  resolutionM: number;
  attribution: string;
  source: "synthetic" | "authorized_import";
  pixels: AerialSatellitePixel[];
}

export interface AerialSatelliteResponse {
  before: {
    validPixels: number;
    cloudFraction: number;
    ndvi: number | null;
    ndwi: number | null;
    totalPixels: number;
  };
  after: {
    validPixels: number;
    cloudFraction: number;
    ndvi: number | null;
    ndwi: number | null;
    totalPixels: number;
  };
  comparable: boolean;
  deltaNdvi: number | null;
  deltaNdwi: number | null;
  assumption: string;
  simulation: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: ContactRelation;
  phone: string;
  email: string | null;
}

export interface JurisdictionOption {
  id: string;
  name: LocalizedText;
  type: "state" | "district" | "block" | "gram_panchayat" | "village";
  parentId: string | null;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface SosContactSnapshot {
  name: string;
  relation: ContactRelation;
  phone: string;
  emailed: boolean;
}

export interface SosHistoryItem {
  id: string;
  status: SosStatus;
  triggeredAt: string;
  resolvedAt: string | null;
  durationSec?: number | null;
}

export interface SosOwnerView {
  id: string;
  status: SosStatus;
  existing?: boolean;
  triggeredAt: string;
  lastUpdateAt: string;
  locationSource: SosLocationSource;
  approximate: boolean;
  lastLocation: LatLng | null;
  lastAccuracyM: number | null;
  trackUrl: string;
  smsRecipients: string[];
  smsBody: string;
  contacts: SosContactSnapshot[];
  emailTargets: number;
  emailedCount: number;
  acknowledgedBy: { name: string } | null;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  closeOutcome: SosCloseOutcome | null;
}

export interface SosAuthorityView {
  id: string;
  status: SosStatus;
  user: { name: string; maskedPhone: string | null };
  village: LocalizedText | null;
  jurisdictionId: string;
  triggeredAt: string;
  lastUpdateAt: string;
  lastLocation: LatLng | null;
  lastAccuracyM: number | null;
  locationSource: SosLocationSource;
  approximate: boolean;
  flaggedForReview: boolean;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  closeOutcome: SosCloseOutcome | null;
  trail?: Array<LatLng & { accuracyM: number | null; at: string }>;
  contacts?: Array<{ index: number; name: string; relation: ContactRelation }>;
  acknowledgedBy?: { name: string } | null;
  closedBy?: { name: string } | null;
  closeNote?: string | null;
  createdVia?: "online" | "offline_retry";
}

export interface ClassifyResult {
  uploadId: string;
  imageUrl?: string;
  aiSuggestion: {
    category: ComplaintCategory;
    confidence: number;
    confident: boolean;
  } | null;
  suggestion?: {
    category: ComplaintCategory;
    confidence: number;
    top3?: Array<{ category: ComplaintCategory; confidence: number }>;
    modelVersion?: string;
  } | null;
  aiUnavailable?: boolean;
  classificationEnabled?: boolean;
}

export interface ComplaintRoutePreview {
  village: LocalizedText | null;
  department: { id: string; name: LocalizedText } | null;
}

export interface NearbyComplaintHint {
  id: string;
  complaintNo: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  landmark: string | null;
  distanceM: number;
  supporterCount: number;
  supportedByMe: boolean;
  createdAt: string;
}

export interface ComplaintListItem {
  id: string;
  complaintNo: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  imageUrl: string | null;
  landmark: string | null;
  village: LocalizedText | null;
  department: LocalizedText | null;
  supporterCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintTimelineEvent {
  type: string;
  fromStatus: ComplaintStatus | null;
  toStatus: ComplaintStatus | null;
  text: string | null;
  visibility: "public" | "internal";
  actorRole: "citizen" | "authority" | "admin" | "system";
  actorName?: string | null;
  at: string;
}

export interface ComplaintDetail extends Omit<ComplaintListItem, "department"> {
  categorySource: "ai_accepted" | "user_selected" | "authority_corrected";
  description: string | null;
  location: LatLng | null;
  locationAccuracyM: number | null;
  onBehalfOf: { name: string; maskedPhone?: string | null } | null;
  department: { id: string; name: LocalizedText } | null;
  statusChangedAt: string;
  resolutionImageUrl: string | null;
  rejection: { code: RejectionReason; text?: string } | null;
  reopenCount: number;
  resolvedAt: string | null;
  canReopen: boolean;
  reopenBlockedReason?: string | null;
  timeline: ComplaintTimelineEvent[];
  // Staff-only fields
  citizen?: { name: string; maskedPhone: string | null } | null;
  assignee?: { id: string; name: string } | null;
  aiSuggestion?: { category: ComplaintCategory; confidence: number } | null;
  jurisdictionId?: string;
  departmentId?: string;
}

export interface SchemeCard {
  id: string;
  slug: string;
  name: LocalizedText;
  benefitShort: LocalizedText;
  categories: SchemeCategory[];
  level: SchemeLevel;
  state: string | null;
}

export interface SchemeDocument {
  key: string;
  label: LocalizedText;
  icon: string | null;
}

export interface SchemeDetail extends SchemeCard {
  summary: LocalizedText;
  benefits: LocalizedText;
  eligibilityText: LocalizedText;
  documents: SchemeDocument[];
  howToApply: LocalizedText;
  whereToApply: LocalizedText;
  officialUrl: string;
  sourceName: LocalizedText | string;
  helpline: string | null;
  lastVerifiedAt: string | null;
  publishedAt: string | null;
  version: number;
  saved: { checkedDocuments: string[] } | null;
}

export interface SavedSchemeItem extends SchemeCard {
  documentsTotal: number;
  documentsReady: number;
  checkedDocuments: string[];
  missingDocuments: Array<{ key: string; label: LocalizedText }>;
  updated: boolean;
}

export interface EligibilityResultItem extends SchemeCard {
  schemeId: string;
  result: "likely" | "maybe" | "no";
  reasons: string[];
  unverifiedNote?: boolean;
}

export interface EmergencyServiceItem {
  id: string;
  source: "curated" | "google";
  type: ServiceType;
  name: LocalizedText;
  address: LocalizedText;
  phones: string[];
  lat: number;
  lng: number;
  distanceM: number | null;
  is24x7: boolean | null;
  notes: LocalizedText | null;
  verifiedAt: string | null;
}

export interface BloodDonorProfile {
  id: string;
  bloodGroup: BloodGroup;
  lastDonatedAt: string | null;
  eligibleFrom: string;
  eligibleNow: boolean;
  available: boolean;
  location: LatLng;
  village: LocalizedText | null;
  displayName: string;
  consentAt: string;
  viewsThisMonth: number;
}

export interface BloodDonorSearchResult {
  id: string;
  displayName: string;
  bloodGroup: BloodGroup;
  exactMatch: boolean;
  distanceM: number;
  village: LocalizedText | null;
  maskedPhone: string | null;
  revealedPhone?: string | null;
}

export interface LetterDraft {
  to: string;
  subject: string;
  body: string;
  place?: string;
  date?: string;
  applicantName: string;
  mobile?: string;
}

export interface ChatSchemeCard {
  slug: string;
  name: LocalizedText;
  benefitShort: LocalizedText;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant" | "notice";
  text: string;
  intent: string | null;
  cards: ChatSchemeCard[];
  letter: LetterDraft | null;
  letterEdited: LetterDraft | null;
  chips?: string[];
  createdAt: string;
}

export interface ChatSessionSummary {
  id: string;
  mode: ChatMode;
  letterType: LetterType | null;
  schemeId: string | null;
  title: string;
  messageCount: number;
  lastMessageAt: string;
}

export interface ChatSessionDetail extends ChatSessionSummary {
  messages: ChatMessageItem[];
  remainingToday: number;
}

export interface ChatSendResponse {
  session?: ChatSessionSummary;
  userMessage?: ChatMessageItem;
  reply?: ChatMessageItem;
  notice?: ChatMessageItem;
  remainingToday: number;
  // Mock mode returns full ChatSessionDetail directly
  messages?: ChatMessageItem[];
}

export interface NotificationItem {
  id: string;
  type: string;
  templateKey: string;
  params: Record<string, string | number>;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface PortalOverview {
  scope: LocalizedText[] | null;
  kpis: {
    openComplaints: number;
    resolvedThisWeek: number;
    activeSos: number;
    avgResolutionDays: number | null;
  };
  activeSos: Array<{
    id: string;
    status: SosStatus;
    name: string;
    village: LocalizedText | null;
    triggeredAt: string;
    lastLocation: LatLng | null;
  }>;
  needsAction: Array<{
    id: string;
    complaintNo: string;
    category: ComplaintCategory;
    status: ComplaintStatus;
    village: LocalizedText | null;
    landmark: string | null;
    ageDays: number;
  }>;
  activity: Array<{
    kind: string;
    complaintId?: string;
    complaintNo?: string;
    sosId?: string;
    category?: ComplaintCategory;
    status?: string | null;
    village?: LocalizedText | null;
    actorName?: string | null;
    at: string;
  }>;
}

export interface PortalAnalytics {
  from: string;
  to: string;
  byCategory: Array<{ category: ComplaintCategory; count: number }>;
  funnel: Array<{ status: ComplaintStatus; count: number }>;
  sosAvgAckMinutes: number | null;
  schemes: {
    checks: number;
    topViewed: Array<{ slug: string; views: number }>;
  };
  ai: {
    withSuggestion: number;
    acceptedPct: number | null;
    correctedPct: number | null;
  };
  sahayak: {
    userMessages: number;
    llmReplies: number;
    letters: number;
    emergencies: number;
    users: number;
    tokensInPer100: number | null;
    tokensOutPer100: number | null;
    avgLatencyMs: number | null;
  } | null;
  feedback: {
    total: number;
    helpful: number;
    helpfulPct: number | null;
  } | null;
}

export interface SocEventPreview {
  id: string;
  eventType: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "acknowledged" | "resolved";
  summary: { en: string; hi: string };
  count: number;
  redactedActor: string;
  detectedAt: string;
  synthetic: boolean;
}
