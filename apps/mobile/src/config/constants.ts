// Single source of truth: imported directly from repository root shared/constants.json.
// Metro watchFolders (metro.config.js) & Jest moduleNameMapper resolve @shared/*.
import constantsJson from "@shared/constants.json";

type TypedConstantsOverrides = {
  roles: readonly Role[];
  languages: readonly Language[];
  textSizes: readonly TextSize[];
  genders: readonly Gender[];
  contactRelations: readonly ContactRelation[];
  complaintCategories: readonly ComplaintCategory[];
  complaintStatus: readonly ComplaintStatus[];
  sosStatus: readonly SosStatus[];
  sosLocationSource: readonly SosLocationSource[];
  sosCloseOutcomes: readonly SosCloseOutcome[];
  bloodGroups: readonly BloodGroup[];
  serviceTypes: readonly ServiceType[];
  schemeCategories: readonly SchemeCategory[];
  schemeLevels: readonly SchemeLevel[];
  chatModes: readonly ChatMode[];
  letterTypes: readonly LetterType[];
  rejectionReasons: readonly RejectionReason[];
};

export const CONSTANTS = constantsJson as Omit<
  typeof constantsJson,
  keyof TypedConstantsOverrides
> &
  TypedConstantsOverrides;

export type Role = "citizen" | "authority" | "admin";
export type Language = "hi" | "en";
export type TextSize = "sm" | "md" | "lg";
export type Gender = "female" | "male" | "other" | "undisclosed";
export type ContactRelation =
  | "mother"
  | "father"
  | "husband"
  | "wife"
  | "brother"
  | "sister"
  | "son"
  | "daughter"
  | "friend"
  | "other";
export type ComplaintCategory =
  | "road_damage"
  | "garbage"
  | "streetlight"
  | "waterlogging"
  | "water_supply"
  | "encroachment"
  | "other";
export type ComplaintStatus =
  | "SUBMITTED"
  | "VERIFIED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "REJECTED";
export type SosStatus =
  | "ACTIVE"
  | "ACKNOWLEDGED"
  | "RESOLVED_SAFE"
  | "RESOLVED_BY_AUTHORITY"
  | "FALSE_ALARM"
  | "AUTO_CLOSED";
export type SosLocationSource = "gps" | "last_known" | "village";
export type SosCloseOutcome =
  | "citizen_safe_confirmed"
  | "responder_reached"
  | "false_alarm"
  | "could_not_reach";
export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type ServiceType =
  | "hospital"
  | "phc_chc"
  | "police"
  | "ambulance"
  | "fire"
  | "pharmacy"
  | "blood_bank";
export type SchemeCategory =
  | "women"
  | "farmers"
  | "health"
  | "housing"
  | "education"
  | "pension"
  | "employment"
  | "social_security"
  | "financial_inclusion";
export type SchemeLevel = "central" | "state";
export type ChatMode = "general" | "scheme_help" | "letter";
export type LetterType =
  | "panchayat_complaint"
  | "bdo_application"
  | "certificate_application"
  | "general_application";
export type RejectionReason =
  | "duplicate"
  | "not_civic_issue"
  | "outside_area"
  | "inappropriate"
  | "other";

export interface HelplineItem {
  number: string;
  key: string;
  icon: string;
  name: { hi: string; en: string };
}

export const HELPLINES: readonly HelplineItem[] = CONSTANTS.helplines;

// Mahodiya, Sehore district, Madhya Pradesh pilot reference centroid (fallback only when GPS off)
export const MAHODIYA_CENTROID = {
  lat: 23.2032,
  lng: 77.0844,
};
