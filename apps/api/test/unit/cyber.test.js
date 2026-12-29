import { expect, it } from "vitest";
import { analyzeCyberInput } from "../../../../shared/cyberAnalysis.js";
const examples = [
  ["link", "https://example.test", false],
  ["link", "https://uidai.gov.in", false],
  ["message", "Meeting at noon tomorrow", false],
  ["message", "आपकी बैठक कल है", false],
  ["link", "https://sbi.verify-account.test", true],
  ["link", "https://sbi.co.in@other.test/login", true],
  ["message", "KYC expired, urgently share OTP", true],
  ["message", "ओटीपी तुरंत भेजें", true],
  ["qr", "upi://pay?pa=demo@example.test", true],
  ["link", "https://example.test/ordinary", false],
  ["message", "Lottery prize! pay fee", true],
  ["link", "https://unknown.test", true], // intentionally ambiguous false negative
];
it("evaluates labeled synthetic examples without claiming safety or opening a link", () => {
  let tp = 0,
    fp = 0,
    fn = 0;
  for (const [kind, text, label] of examples) {
    const r = analyzeCyberInput({ kind, text });
    const detected = r.verdict === "suspicious";
    if (detected && label) tp++;
    else if (detected) fp++;
    else if (label) fn++;
    expect(r.reputationChecked).toBe(false);
  }
  expect(tp / (tp + fp)).toBe(1);
  expect(tp / (tp + fn)).toBeCloseTo(6 / 7);
});
it("normalizes a deceptive host and never returns credentials or full URL", () => {
  const r = analyzeCyberInput({
    kind: "link",
    text: "https://sbi.co.in:secret@evil.test/?token=secret",
  });
  expect(r.normalizedHosts).toEqual(["evil.test"]);
  expect(JSON.stringify(r)).not.toContain("secret");
  expect(() => analyzeCyberInput({ kind: "link", text: "a".repeat(4001) })).toThrow();
});
