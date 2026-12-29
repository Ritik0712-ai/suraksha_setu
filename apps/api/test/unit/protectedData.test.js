import { expect, it } from "vitest";
import { keyring, seal, open } from "../../src/lib/protectedData.js";
import { totp } from "../../src/modules/security/mfa.js";
it("uses authenticated randomized encryption, context binding, and versioned keys", () => {
  const ring = keyring({
    DATA_ENCRYPTION_KEYS: JSON.stringify({ v1: "a".repeat(64), v2: "b".repeat(64) }),
    DATA_ENCRYPTION_ACTIVE_KEY: "v1",
  });
  const a = seal("private", ring, "user-a");
  const b = seal("private", ring, "user-a");
  expect(a.nonce).not.toBe(b.nonce);
  expect(open(a, ring, "user-a")).toBe("private");
  expect(() => open(a, ring, "user-b")).toThrow();
  expect(() => open({ ...a, tag: b.tag }, ring, "user-a")).toThrow();
  expect(open(a, { ...ring, active: "v2" }, "user-a")).toBe("private");
});
it("matches RFC 6238 SHA-1 test vector reduced to six digits", () =>
  expect(totp(Buffer.from("12345678901234567890").toString("hex"), 1)).toBe("287082"));

it("prepares reversible migration for a legacy non-searchable complaint phone", async () => {
  const { complaintPhonePatch } = await import("../../src/lib/protectedData.js");
  const ring = keyring({
    DATA_ENCRYPTION_KEYS: JSON.stringify({ v1: "a".repeat(64) }),
    DATA_ENCRYPTION_ACTIVE_KEY: "v1",
  });
  const row = {
    complaintNo: "SS-2026-000001",
    onBehalfOf: { name: "Synthetic", phone: "+919000000000" },
  };
  const patch = complaintPhonePatch(row, ring, "encrypt");
  expect(patch.$unset["onBehalfOf.phone"]).toBe(1);
  expect(JSON.stringify(patch)).not.toContain(row.onBehalfOf.phone);
  const inverse = complaintPhonePatch(
    { ...row, onBehalfOf: { encryptedPhone: patch.$set["onBehalfOf.encryptedPhone"] } },
    ring,
    "decrypt",
  );
  expect(inverse.$set["onBehalfOf.phone"]).toBe(row.onBehalfOf.phone);
});

it("rejects partially configured or invalid keyrings before starting the API", async () => {
  const { loadEnv } = await import("../../src/config/env.js");
  expect(() => loadEnv({ NODE_ENV: "test", DATA_ENCRYPTION_KEYS: "{}" })).toThrow(/Configure both/);
  expect(() =>
    loadEnv({ NODE_ENV: "test", DATA_ENCRYPTION_KEYS: "{}", DATA_ENCRYPTION_ACTIVE_KEY: "v1" }),
  ).toThrow(/Invalid data encryption/);
  expect(() => loadEnv({ NODE_ENV: "test", STAFF_MFA_REQUIRED: "1" })).toThrow(
    /needs a data encryption/,
  );
});
