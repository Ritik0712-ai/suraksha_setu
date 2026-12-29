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

  test("all static t() keys used in app/, components/, and utils/ resolve in both Hindi and English", () => {
    const mobileRoot = path.resolve(__dirname, "../..");
    const getPath = (obj: unknown, key: string): unknown =>
      key.split(".").reduce((acc: unknown, k) => {
        if (acc && typeof acc === "object" && Object.prototype.hasOwnProperty.call(acc, k)) {
          return (acc as Record<string, unknown>)[k];
        }
        return undefined;
      }, obj);

    const walk = (dir: string, out: string[] = []): string[] => {
      if (!fs.existsSync(dir)) return out;
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx)$/.test(ent.name)) out.push(p);
      }
      return out;
    };

    const files = [
      ...walk(path.join(mobileRoot, "app")),
      ...walk(path.join(mobileRoot, "src/components")),
      ...walk(path.join(mobileRoot, "src/utils")),
    ];

    const missing: string[] = [];
    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      const ut = src.match(/useTranslation\(\s*(\[[^\]]*\]|"[^"]+"|'[^']+')/);
      const defaultNs = ut
        ? [...ut[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])[0] ?? "common"
        : "common";
      const re = /\bt\(\s*["']([a-zA-Z0-9_.-]+)["'](?:\s*,\s*\{([\s\S]*?)\})?\s*\)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(src))) {
        const key = m[1];
        const opts = m[2] || "";
        const nsM = opts.match(/ns\s*:\s*["']([^"']+)["']/);
        const ns = (nsM ? nsM[1] : defaultNs) as keyof typeof resources.en;
        const hasEn = getPath(resources.en[ns], key) !== undefined;
        const hasHi = getPath(resources.hi[ns], key) !== undefined;
        if (!hasEn || !hasHi) {
          missing.push(`${path.relative(mobileRoot, file)} -> ${ns}:${key} (en=${hasEn}, hi=${hasHi})`);
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
