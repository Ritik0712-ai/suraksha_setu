import fs from "node:fs";
import path from "node:path";
import { CONSTANTS, HELPLINES } from "@/config/constants";
import { resources } from "@/i18n";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

describe("Shared constants & bilingual i18n parity", () => {
  test("imports authoritative enums and helplines directly from shared/constants.json", () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, "../../../../shared/constants.json"), "utf8"),
    );
    expect(CONSTANTS.roles).toEqual(raw.roles);
    expect(CONSTANTS.complaintCategories).toEqual(raw.complaintCategories);
    expect(CONSTANTS.sosStatus).toEqual(raw.sosStatus);
    expect(CONSTANTS.bloodCompatibility).toEqual(raw.bloodCompatibility);
    expect(HELPLINES.length).toBe(8);
    expect(HELPLINES.map((h) => h.number)).toContain("112");
    expect(HELPLINES.map((h) => h.number)).toContain("1930");
  });

  test("every mobile and shared translation namespace has matching Hindi and English keys", () => {
    const hiNamespaces = Object.keys(resources.hi).sort();
    const enNamespaces = Object.keys(resources.en).sort();
    expect(hiNamespaces).toEqual(enNamespaces);

    for (const ns of hiNamespaces) {
      const hiKeys = flattenKeys(resources.hi[ns as keyof typeof resources.hi] as unknown as Record<string, unknown>);
      const enKeys = flattenKeys(resources.en[ns as keyof typeof resources.en] as unknown as Record<string, unknown>);
      expect(hiKeys).toEqual(enKeys);
    }
  });
});
