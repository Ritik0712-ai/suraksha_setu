import { analyzeCyberInput, MAX_CYBER_INPUT_LENGTH } from "@/security/cyberAnalyzer";

describe("Cyber Suraksha Centre local bounded analyzer", () => {
  test("flags KYC/OTP phishing SMS with lookalike bank domain as high_risk", () => {
    const res = analyzeCyberInput(
      "URGENT: Your SBI KYC expired! Account will be blocked today. Visit http://sbi-kyc-update.xyz/login and enter OTP immediately.",
    );
    expect(res.verdict).toBe("high_risk");
    expect(res.normalizedDomain).toBe("sbi-kyc-update.xyz");
    const codes = res.findings.map((f) => f.code);
    expect(codes).toContain("otp_pin_request");
    expect(codes).toContain("kyc_account_block_urgency");
    expect(codes).toContain("brand_gov_impersonation");
    expect(codes).toContain("suspicious_tld");
    expect(codes).toContain("insecure_http");
  });

  test("flags punycode/Unicode homographs, raw IP URLs, and @ obfuscation", () => {
    const puny = analyzeCyberInput("https://xn--pmksan-9za.com/claim");
    expect(puny.verdict).toBe("high_risk");
    expect(puny.findings.some((f) => f.code === "unicode_homograph")).toBe(true);

    const ip = analyzeCyberInput("http://198.51.100.42/aadhaar");
    expect(ip.verdict).toBe("high_risk");
    expect(ip.findings.some((f) => f.code === "raw_ip_url")).toBe(true);

    const atSign = analyzeCyberInput("https://pmkisan.gov.in@evil.top/login");
    expect(atSign.verdict).toBe("high_risk");
    expect(atSign.findings.some((f) => f.code === "at_sign_obfuscation")).toBe(true);
  });

  test("warns citizens when scanning a UPI payment QR code", () => {
    const res = analyzeCyberInput("upi://pay?pa=scammer@okaxis&pn=RefundAgent&am=5000");
    expect(res.inputKind).toBe("upi_qr");
    expect(res.verdict).toBe("caution");
    expect(res.findings.some((f) => f.code === "upi_payment_request")).toBe(true);
  });

  test("classifies official .gov.in portal as lower_risk while preserving safety disclaimer", () => {
    const res = analyzeCyberInput("https://pmkisan.gov.in/");
    expect(res.verdict).toBe("lower_risk");
    expect(res.normalizedDomain).toBe("pmkisan.gov.in");
    expect(res.findings).toHaveLength(0);
    expect(res.disclaimer.en.toLowerCase()).toContain("guarantee");
  });

  test("enforces strict input length limit and handles empty input gracefully", () => {
    const empty = analyzeCyberInput("   ");
    expect(empty.verdict).toBe("unknown");
    const huge = "a".repeat(MAX_CYBER_INPUT_LENGTH + 5000);
    const res = analyzeCyberInput(huge);
    expect(res.source).toBe("local");
  });
});
