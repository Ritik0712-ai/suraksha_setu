import { isEmergencyMessage } from "@/security/emergencyCheck";

describe("Sahayak emergency pre-check parity with shared/emergencyCheck.js", () => {
  test("detects strong Hindi, Hinglish, and English emergency phrases regardless of length", () => {
    expect(isEmergencyMessage("बचाओ कोई मेरा पीछा कर रहा है")).toBe(true);
    expect(isEmergencyMessage("उसने ज़हर खा लिया कृपया तुरंत मदद करें")).toBe(true);
    expect(isEmergencyMessage("जहर खा लिया है")).toBe(true); // without nukta
    expect(isEmergencyMessage("bachao please someone is attacking me near bus stand")).toBe(true);
    expect(isEmergencyMessage("There was a road accident on the highway")).toBe(true);
  });

  test("detects weak emergency keywords only in short messages (<= 4 words)", () => {
    expect(isEmergencyMessage("help")).toBe(true);
    expect(isEmergencyMessage("मदद करो")).toBe(true);
    expect(isEmergencyMessage("call police now")).toBe(true);
  });

  test("does NOT falsely trigger on normal scheme/letter requests containing weak words", () => {
    expect(isEmergencyMessage("Please help me write a letter to Gram Panchayat for road repair")).toBe(false);
    expect(isEmergencyMessage("मुझे पंचायत के लिए आवेदन लिखने में मदद चाहिए")).toBe(false);
    expect(isEmergencyMessage("What documents are needed for Ladli Behna Yojana?")).toBe(false);
  });
});
