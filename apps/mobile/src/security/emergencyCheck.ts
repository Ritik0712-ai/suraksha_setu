import { CONSTANTS } from "@/config/constants";

// Mirrors shared/emergencyCheck.js verbatim so mobile & backend apply identical pre-check rules.
const NUKTA = /़/g;

export function normalizeForCheck(text: string): string {
  const plain = String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(NUKTA, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
  return plain ? ` ${plain} ` : "";
}

const hit = (padded: string, phrase: string): boolean =>
  padded.includes(` ${normalizeForCheck(phrase).trim()}`);

export interface EmergencyCheckConfig {
  weakMaxWords?: number;
  emergencyKeywords?: {
    strong?: readonly string[];
    weak?: readonly string[];
  };
}

export function isEmergencyMessage(
  text: string,
  config: EmergencyCheckConfig = CONSTANTS.sahayak,
): boolean {
  const padded = normalizeForCheck(text);
  if (!padded) return false;
  const strong = config?.emergencyKeywords?.strong ?? [];
  const weak = config?.emergencyKeywords?.weak ?? [];
  if (strong.some((p) => hit(padded, p))) return true;
  const words = padded.trim().split(" ").length;
  return words <= (config?.weakMaxWords ?? 4) && weak.some((p) => hit(padded, p));
}
