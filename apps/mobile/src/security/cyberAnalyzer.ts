// Bounded local safety pre-analyzer for Cyber Suraksha Centre (M4).
// Security invariants:
// 1. Strict input length cap (2000 chars) to prevent ReDoS/memory exhaustion.
// 2. NEVER fetches arbitrary URLs or opens links automatically.
// 3. NEVER claims any link/message is "guaranteed safe".
// 4. Detects URL normalization issues, Unicode/homograph/punycode spoofing,
//    URL shorteners, IP hosts, non-HTTPS login/payment links, UPI/OTP/KYC/impersonation patterns.

export type CyberVerdict = "high_risk" | "caution" | "lower_risk" | "unknown";

export interface CyberFinding {
  code: string;
  severity: "high" | "medium" | "low";
  title: { en: string; hi: string };
  detail: { en: string; hi: string };
}

export interface CyberAnalysisResult {
  verdict: CyberVerdict;
  confidencePct: number;
  source: "local" | "api";
  inputKind: "url" | "upi_qr" | "message" | "empty";
  normalizedDomain: string | null;
  extractedUrls: string[];
  findings: CyberFinding[];
  disclaimer: { en: string; hi: string };
}

export const MAX_CYBER_INPUT_LENGTH = 2000;

const SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "goo.gl",
  "shorturl.at",
  "is.gd",
  "ow.ly",
  "tiny.cc",
]);

const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "buzz",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "loan",
  "work",
  "zip",
  "mov",
]);

const GOV_IMPERSONATION_KEYWORDS = [
  "pmkisan",
  "pm-kisan",
  "aadhaar",
  "uidai",
  "ladlibehna",
  "samagra",
  "epfo",
  "incometax",
  "sbi",
  "hdfc",
  "icici",
  "paytm",
  "phonepe",
  "gpay",
  "kisan",
  "yojana",
  "parivahan",
  "echallan",
];

const OFFICIAL_SAFE_SUFFIXES = [".gov.in", ".nic.in", ".org.in", ".edu.in", ".ac.in"];

const SCAM_PATTERNS: Array<{
  code: string;
  severity: "high" | "medium";
  rx: RegExp;
  title: { en: string; hi: string };
  detail: { en: string; hi: string };
}> = [
  {
    code: "otp_pin_request",
    severity: "high",
    rx: /\b(otp|upi\s*pin|mpin|cvv|atm\s*pin)\b|ओटीपी|यूपीआई\s*पिन|एटीएम\s*पिन/i,
    title: {
      en: "Asks for OTP, UPI PIN, or card secret",
      hi: "OTP, UPI पिन या कार्ड गोपनीय नंबर मांगा जा रहा है",
    },
    detail: {
      en: "Legitimate banks and government schemes never ask for OTP or UPI PIN to credit money or update records.",
      hi: "असली बैंक या सरकारी योजना कभी पैसे भेजने या KYC के लिए OTP या UPI पिन नहीं मांगती।",
    },
  },
  {
    code: "kyc_account_block_urgency",
    severity: "high",
    rx: /\b(kyc|account\s*(will\s*be\s*)?(blocked|suspended|frozen)|sim\s*(will\s*be\s*)?blocked|electricity\s*(will\s*be\s*)?disconnected|verify\s*immediately|urgent\s*action)\b|केवाईसी|खाता\s*बंद|सिम\s*बंद|बिजली\s*कनेक्शन\s*कट/i,
    title: {
      en: "Urgent KYC / account suspension threat",
      hi: "तुरंत KYC या खाता/सिम बंद होने की धमकी",
    },
    detail: {
      en: "Scammers create artificial panic claiming your bank account, SIM, or electricity will be disconnected within hours.",
      hi: "ठग डर दिखाते हैं कि आपका बैंक खाता, सिम या बिजली आज बंद हो जाएगी। हमेशा आधिकारिक कार्यालय या ऐप में जाँचें।",
    },
  },
  {
    code: "prize_refund_lure",
    severity: "medium",
    rx: /\b(lottery|won\s*(rs|₹|inr)?\s*\d+|cashback|claim\s*prize|free\s*recharge|receive\s*money\s*via\s*qr|subsidy\s*approved)\b|लॉटरी|इनाम|मुफ़्त\s*रिचार्ज|कैशबैक/i,
    title: {
      en: "Unrealistic prize, lottery, or instant subsidy lure",
      hi: "लॉटरी, इनाम या तुरंत पैसे मिलने का लालच",
    },
    detail: {
      en: "Unexpected prizes or requests to click links/scan QR to receive money are classic social-engineering traps.",
      hi: "अचानक इनाम या पैसे पाने के लिए लिंक/QR स्कैन करना ठगी का आम तरीका है।",
    },
  },
  {
    code: "remote_access_apk",
    severity: "high",
    rx: /\b(anydesk|teamviewer|quicksupport|rustdesk|\.apk\b|download\s*app\s*from\s*link)\b/i,
    title: {
      en: "Remote-screen app or direct APK download requested",
      hi: "स्क्रीन-शेयर ऐप या सीधे APK डाउनलोड करने को कहा गया",
    },
    detail: {
      en: "Installing unknown APKs or remote-control apps lets fraudsters view your screen and steal banking OTPs.",
      hi: "अज्ञात APK या स्क्रीन-कंट्रोल ऐप इंस्टॉल करने से ठग आपके फ़ोन और बैंक OTP देख सकते हैं।",
    },
  },
];

function extractUrls(text: string): string[] {
  const matches = text.match(/(?:https?:\/\/|upi:\/\/)[^\s<>"{}|\\^`[\]]{3,500}/gi) ?? [];
  // Also catch bare domains if input looks like a single URL/domain
  if (matches.length === 0) {
    const trimmed = text.trim();
    if (/^[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(trimmed) && !trimmed.includes(" ")) {
      return [`https://${trimmed}`];
    }
  }
  return [...new Set(matches.slice(0, 5))];
}

function parseSafeUrl(raw: string): {
  protocol: string;
  hostname: string;
  hasAtSign: boolean;
  hasNonAsciiHost: boolean;
  isIpHost: boolean;
  isPunycode: boolean;
  tld: string;
  pathAndQuery: string;
} | null {
  try {
    const u = new URL(raw);
    const hostname = u.hostname.toLowerCase();
    const parts = hostname.split(".");
    const tld = parts.length > 1 ? parts[parts.length - 1] : "";
    const isIpHost = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.startsWith("[");
    const isPunycode = hostname.includes("xn--");
    const hasNonAsciiHost = /[^\x20-\x7E]/.test(raw.split("/")[2] ?? "");
    const hasAtSign = raw.includes("@") && raw.indexOf("@") < raw.indexOf(hostname);
    return {
      protocol: u.protocol.toLowerCase(),
      hostname,
      hasAtSign,
      hasNonAsciiHost,
      isIpHost,
      isPunycode,
      tld,
      pathAndQuery: `${u.pathname}${u.search}`,
    };
  } catch {
    return null;
  }
}

export function analyzeCyberInput(rawInput: string): CyberAnalysisResult {
  const bounded = String(rawInput ?? "")
    .slice(0, MAX_CYBER_INPUT_LENGTH)
    .trim();

  const disclaimer = {
    en: "Heuristic check only. No tool can guarantee a link or message is safe. Never share OTP or UPI PIN.",
    hi: "यह केवल प्रारंभिक जाँच है। कोई भी टूल लिंक के 100% सुरक्षित होने की गारंटी नहीं दे सकता। OTP या UPI पिन कभी न दें।",
  };

  if (!bounded) {
    return {
      verdict: "unknown",
      confidencePct: 0,
      source: "local",
      inputKind: "empty",
      normalizedDomain: null,
      extractedUrls: [],
      findings: [],
      disclaimer,
    };
  }

  const findings: CyberFinding[] = [];
  const extractedUrls = extractUrls(bounded);
  let normalizedDomain: string | null = null;
  let inputKind: CyberAnalysisResult["inputKind"] = "message";

  // Detect UPI payment QR payload explicitly
  if (/^upi:\/\/pay/i.test(bounded)) {
    inputKind = "upi_qr";
    try {
      const upi = new URL(bounded);
      const pa = upi.searchParams.get("pa") ?? "";
      const pn = upi.searchParams.get("pn") ?? "";
      const am = upi.searchParams.get("am") ?? "";
      normalizedDomain = pa ? `UPI ID: ${pa}` : "upi://pay";
      findings.push({
        code: "upi_payment_request",
        severity: "medium",
        title: {
          en: "This QR/link requests a UPI payment OUT of your account",
          hi: "यह QR/लिंक आपके खाते से पैसे भेजने (भुगतान) के लिए है",
        },
        detail: {
          en: `Payee: ${pn || "Unknown"} (${pa || "missing VPA"})${am ? `, Amount: ₹${am}` : ""}. Remember: scanning a QR NEVER credits money into your bank.`,
          hi: `प्राप्तकर्ता: ${pn || "अज्ञात"} (${pa || "VPA नहीं"})${am ? `, राशि: ₹${am}` : ""}। याद रखें: QR स्कैन करने से पैसे कटते हैं, आते नहीं।`,
        },
      });
    } catch {
      findings.push({
        code: "malformed_upi_qr",
        severity: "high",
        title: { en: "Malformed UPI QR payload", hi: "असामान्य या टूटा हुआ UPI QR" },
        detail: {
          en: "Do not proceed with payment on an unverified QR code.",
          hi: "असत्यापित QR कोड पर भुगतान न करें।",
        },
      });
    }
  } else if (extractedUrls.length > 0) {
    inputKind = extractedUrls.length === 1 && bounded.length < 260 ? "url" : "message";
    for (const urlStr of extractedUrls) {
      if (urlStr.toLowerCase().startsWith("upi://")) continue;
      const parsed = parseSafeUrl(urlStr);
      if (!parsed) continue;
      if (!normalizedDomain) normalizedDomain = parsed.hostname;

      if (parsed.isPunycode || parsed.hasNonAsciiHost) {
        findings.push({
          code: "unicode_homograph",
          severity: "high",
          title: {
            en: "Misleading internationalized / punycode domain",
            hi: "भ्रामक यूनीकोड / पनीकोड डोमेन नाम",
          },
          detail: {
            en: `Domain "${parsed.hostname}" uses punycode or non-ASCII characters often used to spoof trusted brands.`,
            hi: `डोमेन "${parsed.hostname}" में असामान्य अक्षर हैं जो असली वेबसाइट की नकल के लिए इस्तेमाल होते हैं।`,
          },
        });
      }

      if (parsed.isIpHost) {
        findings.push({
          code: "raw_ip_url",
          severity: "high",
          title: {
            en: "Link points directly to a raw IP address",
            hi: "लिंक सीधे IP नंबर पर ले जाता है",
          },
          detail: {
            en: "Official banks and government portals use registered domain names, not raw numeric IP addresses.",
            hi: "आधिकारिक बैंक और सरकारी वेबसाइट नाम (डोमेन) का उपयोग करती हैं, सीधे IP नंबर का नहीं।",
          },
        });
      }

      if (parsed.hasAtSign) {
        findings.push({
          code: "at_sign_obfuscation",
          severity: "high",
          title: {
            en: "Deceptive '@' symbol before domain",
            hi: "डोमेन से पहले भ्रामक '@' चिह्न",
          },
          detail: {
            en: "Browsers ignore text before '@' in URLs, which scammers use to disguise the true destination.",
            hi: "लिंक में '@' से पहले का भाग दिखावटी हो सकता है — असली वेबसाइट उसके बाद वाली होती है।",
          },
        });
      }

      if (SHORTENERS.has(parsed.hostname)) {
        findings.push({
          code: "url_shortener",
          severity: "medium",
          title: {
            en: "Shortened link hides the real website",
            hi: "छोटा किया गया लिंक असली वेबसाइट छिपाता है",
          },
          detail: {
            en: `"${parsed.hostname}" redirects elsewhere. Do not open shortened links from unknown senders.`,
            hi: `"${parsed.hostname}" आपको किसी अन्य वेबसाइट पर भेजता है। अनजान व्यक्ति के शॉर्ट लिंक न खोलें।`,
          },
        });
      }

      if (parsed.protocol === "http:") {
        findings.push({
          code: "insecure_http",
          severity: "medium",
          title: {
            en: "Unencrypted HTTP link (not HTTPS)",
            hi: "असुरक्षित HTTP लिंक (HTTPS नहीं)",
          },
          detail: {
            en: "Never enter passwords, Aadhaar, or bank details on an unencrypted http:// page.",
            hi: "http:// वेबसाइट पर पासवर्ड, आधार या बैंक जानकारी कभी न भरें।",
          },
        });
      }

      if (SUSPICIOUS_TLDS.has(parsed.tld)) {
        findings.push({
          code: "suspicious_tld",
          severity: "medium",
          title: {
            en: `High-abuse domain ending (.${parsed.tld})`,
            hi: `असत्यापित/संदिग्ध डोमेन अंत (.${parsed.tld})`,
          },
          detail: {
            en: "Many phishing campaigns use low-cost domains like .xyz, .top, .click, or .tk.",
            hi: "ठगी की कई वेबसाइट .xyz, .top, .click या .tk जैसे डोमेन पर बनाई जाती हैं।",
          },
        });
      }

      const isOfficialGov = OFFICIAL_SAFE_SUFFIXES.some((suf) => parsed.hostname.endsWith(suf));
      const matchedBrand = GOV_IMPERSONATION_KEYWORDS.find((kw) =>
        parsed.hostname.replace(/[-.]/g, "").includes(kw.replace(/-/g, "")),
      );
      if (matchedBrand && !isOfficialGov) {
        findings.push({
          code: "brand_gov_impersonation",
          severity: "high",
          title: {
            en: `Possible government or bank impersonation ("${matchedBrand}")`,
            hi: `सरकारी योजना या बैंक की नकल का संदेह ("${matchedBrand}")`,
          },
          detail: {
            en: `Domain "${parsed.hostname}" mentions "${matchedBrand}" but is NOT an official .gov.in or .nic.in domain.`,
            hi: `डोमेन "${parsed.hostname}" में "${matchedBrand}" लिखा है, लेकिन यह आधिकारिक .gov.in या .nic.in वेबसाइट नहीं है।`,
          },
        });
      }
    }
  }

  // Message text social-engineering heuristics
  for (const rule of SCAM_PATTERNS) {
    if (rule.rx.test(bounded)) {
      findings.push({
        code: rule.code,
        severity: rule.severity,
        title: rule.title,
        detail: rule.detail,
      });
    }
  }

  // Dedupe findings by code
  const uniqueFindings = Array.from(new Map(findings.map((f) => [f.code, f])).values());

  const highCount = uniqueFindings.filter((f) => f.severity === "high").length;
  const medCount = uniqueFindings.filter((f) => f.severity === "medium").length;

  let verdict: CyberVerdict = "lower_risk";
  let confidencePct = 55;

  if (highCount >= 1 || medCount >= 2) {
    verdict = "high_risk";
    confidencePct = Math.min(95, 70 + highCount * 12 + medCount * 5);
  } else if (medCount === 1) {
    verdict = "caution";
    confidencePct = 68;
  } else if (extractedUrls.length === 0 && bounded.length < 12) {
    verdict = "unknown";
    confidencePct = 35;
  } else {
    const isGov =
      normalizedDomain !== null &&
      OFFICIAL_SAFE_SUFFIXES.some((suf) => normalizedDomain!.endsWith(suf));
    verdict = "lower_risk";
    confidencePct = isGov ? 78 : 58;
  }

  return {
    verdict,
    confidencePct,
    source: "local",
    inputKind,
    normalizedDomain,
    extractedUrls,
    findings: uniqueFindings,
    disclaimer,
  };
}
