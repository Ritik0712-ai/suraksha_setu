// Deterministic local heuristics. No network, reputation provider, or calibrated probability.
export const CYBER_RULE_VERSION = "1.0.0";
export const MAX_CYBER_INPUT = 4000;
export const CYBER_VERDICTS = ["suspicious", "unknown", "lower_risk"];
const brands = new Map([
  ["sbi", ["sbi.co.in", "onlinesbi.sbi"]],
  ["paytm", ["paytm.com"]],
  ["phonepe", ["phonepe.com"]],
  ["uidai", ["uidai.gov.in"]],
  ["google", ["google.com"]],
]);
const isDomain = (host, domain) => host === domain || host.endsWith(`.${domain}`);
const urlPattern = /(?:https?:\/\/|www\.)[^\s<>"']+/giu;

export function analyzeCyberInput({ kind, text }) {
  if (
    !["link", "message", "qr"].includes(kind) ||
    typeof text !== "string" ||
    !text.trim() ||
    text.length > MAX_CYBER_INPUT
  )
    throw new RangeError("invalid cyber input");
  const signals = new Map();
  const mark = (id, weight) => signals.set(id, weight);
  const normalized = text.normalize("NFKC").toLowerCase();
  const urls = kind === "link" ? [text.trim()] : (text.match(urlPattern) ?? []).slice(0, 10);
  if (kind === "qr" && /^(upi|intent|tel|sms|market|javascript|data):/i.test(text.trim()))
    mark("action_payload", 4);
  if (/[\u202a-\u202e\u2066-\u2069\u200b-\u200f]/u.test(text)) mark("invisible_characters", 4);
  if (
    /(?:otp|one.time.password|ओटीपी|pin|पिन|पासवर्ड|password|cvv)/iu.test(normalized) &&
    /(?:share|send|enter|provide|verify|बताएं|भेज|डाल|साझा|दें|सत्यापित)/iu.test(normalized)
  )
    mark("credential_request", 5);
  if (/(?:kyc|केवाईसी|account blocked|खाता बंद|खाता ब्लॉक|verify account)/iu.test(normalized))
    mark("identity_pressure", 3);
  if (/(?:urgent|immediately|expire|within \d+|तुरंत|अभी|आज ही|जल्दी|समाप्त)/iu.test(normalized))
    mark("urgency", 2);
  if (/(?:lottery|prize|cashback|reward|लॉटरी|इनाम|जीत|मुफ्त)/iu.test(normalized))
    mark("reward", 2);
  if (
    /(?:pay|payment|transfer|upi|refund|fee|scan|भुगतान|पैसे|रिफंड|स्कैन|शुल्क)/iu.test(
      normalized,
    ) &&
    /(?:send|request|receive|scan|fee|pay|भेज|प्राप्त|स्कैन|शुल्क)/iu.test(normalized)
  )
    mark("payment_request", 3);
  const hosts = [];
  for (const raw of urls) {
    let parsed;
    try {
      parsed = new globalThis.URL(raw.startsWith("www.") ? `https://${raw}` : raw);
    } catch {
      mark("unparseable", 1);
      continue;
    }
    if (!["https:", "http:"].includes(parsed.protocol)) {
      mark("unsupported_scheme", 4);
      continue;
    }
    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    hosts.push(host);
    if (parsed.protocol === "http:") mark("http", 2);
    if (parsed.username || parsed.password) mark("userinfo", 5);
    if (host.includes("xn--")) mark("internationalized_domain", 3);
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/u.test(host) || host.startsWith("[")) mark("ip_address", 3);
    if (host.split(".").length > 4) mark("many_subdomains", 2);
    if (parsed.port && !["80", "443"].includes(parsed.port)) mark("unusual_port", 2);
    if (["bit.ly", "tinyurl.com", "t.co", "cutt.ly"].includes(host)) mark("shortener", 2);
    for (const [brand, domains] of brands)
      if (host.includes(brand) && !domains.some((d) => isDomain(host, d)))
        mark("brand_lookalike", 4);
  }
  const score = [...signals.values()].reduce((sum, v) => sum + v, 0);
  const verdict =
    score >= 4 ? "suspicious" : score === 0 && hosts.length > 0 ? "lower_risk" : "unknown";
  return {
    version: CYBER_RULE_VERSION,
    verdict,
    indicatorScore: score,
    confidence:
      score >= 7 ? "strong_indicators" : score >= 4 ? "moderate_indicators" : "limited_indicators",
    signals: [...signals].map(([id, weight]) => ({ id, weight })),
    normalizedHosts: [...new Set(hosts)],
    reputationChecked: false,
  };
}
