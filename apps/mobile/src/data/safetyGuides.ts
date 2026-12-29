import type { Language } from "@/config/constants";

export type SafetyGuideCategory =
  | "women_safety"
  | "cyber_fraud"
  | "emergency_prep"
  | "disaster_weather"
  | "citizen_rights";

export interface SafetyGuide {
  id: string;
  category: SafetyGuideCategory;
  title: Record<Language, string>;
  summary: Record<Language, string>;
  steps: Record<Language, string[]>;
  helpline?: string;
  sourceName: string;
  sourceUrl: string;
  verifiedAt: string;
}

export const SAFETY_GUIDE_CATEGORIES: SafetyGuideCategory[] = [
  "women_safety",
  "cyber_fraud",
  "emergency_prep",
  "disaster_weather",
  "citizen_rights",
];

// Curated offline civic & safety reference guides citing official Indian public portals.
// Deliberately excludes unverified medical treatment advice — always directs medical emergencies to 108/112.
export const SAFETY_GUIDES: SafetyGuide[] = [
  {
    id: "erss-112",
    category: "emergency_prep",
    title: {
      en: "Using 112 (Emergency Response Support System)",
      hi: "112 (आपातकालीन सहायता प्रणाली) का सही उपयोग",
    },
    summary: {
      en: "Single national number for police, ambulance, and fire emergencies across India.",
      hi: "पुलिस, एम्बुलेंस और दमकल के लिए पूरे भारत का एक ही आपातकालीन नंबर।",
    },
    steps: {
      en: [
        "Dial 112 directly from your phone dialer — it works even when your mobile data is off.",
        "State your village/ward name, nearest landmark, and type of emergency clearly.",
        "Stay on the line until the operator confirms help is dispatched.",
        "For medical emergencies, you can also dial 108 directly and follow operator instructions — avoid unverified home remedies.",
      ],
      hi: [
        "अपने फ़ोन डायलर से सीधे 112 लगाएँ — इंटरनेट बंद होने पर भी यह काम करता है।",
        "अपना गाँव/वार्ड, नज़दीकी पहचान (मंदिर, स्कूल, चौक) और समस्या स्पष्ट बताएँ।",
        "ऑपरेटर द्वारा सहायता भेजने की पुष्टि करने तक कॉल पर बने रहें।",
        "चिकित्सा आपातकाल में सीधे 108 भी लगा सकते हैं और ऑपरेटर के निर्देश मानें — असत्यापित घरेलू उपाय न अपनाएँ।",
      ],
    },
    helpline: "112",
    sourceName: "ERSS India (Ministry of Home Affairs)",
    sourceUrl: "https://112.gov.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "women-helpline-181",
    category: "women_safety",
    title: {
      en: "Women Safety & Support Helplines (181 & 1091)",
      hi: "महिला सुरक्षा व सहायता हेल्पलाइन (181 व 1091)",
    },
    summary: {
      en: "24x7 toll-free support for women in distress, domestic abuse, or unsafe travel.",
      hi: "संकट, घरेलू हिंसा या असुरक्षित सफ़र में महिलाओं के लिए 24x7 निःशुल्क सहायता।",
    },
    steps: {
      en: [
        "In immediate physical danger, call 112 first or trigger SOS to alert trusted family.",
        "For confidential counselling, shelter, or One Stop Centre support, call 181 (MP & national women helpline).",
        "For police women-safety desk assistance, dial 1091.",
        "Keep 2 to 5 trusted family contacts saved on your phone and practice SOS mode calmly when safe.",
      ],
      hi: [
        "तत्काल खतरे में पहले 112 पर कॉल करें या SOS से परिवार को सूचना भेजें।",
        "गोपनीय परामर्श, आश्रय या वन स्टॉप सेंटर सहायता के लिए 181 पर कॉल करें।",
        "महिला पुलिस डेस्क सहायता के लिए 1091 डायल करें।",
        "फ़ोन में 2 से 5 विश्वसनीय परिवारजनों के नंबर सेव रखें और सुरक्षित समय में अभ्यास मोड से तैयारी रखें।",
      ],
    },
    helpline: "181",
    sourceName: "Ministry of Women & Child Development",
    sourceUrl: "https://wcd.gov.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "safe-commute-tips",
    category: "women_safety",
    title: {
      en: "Personal Safety During Rural Travel",
      hi: "सफ़र और आते-जाते समय व्यक्तिगत सुरक्षा",
    },
    summary: {
      en: "Simple preventive habits for evening travel, bus stands, and unfamiliar routes.",
      hi: "शाम के सफ़र, बस स्टैंड और अनजान रास्तों पर आसान सुरक्षा आदतें।",
    },
    steps: {
      en: [
        "Share your planned route and expected arrival time with a family member before leaving.",
        "Prefer well-lit main roads and busy stops; note vehicle numbers before boarding shared transport.",
        "Use Suraksha Setu's Fake Call tool to step away politely from uncomfortable situations.",
        "Keep phone battery above 20% and emergency contacts accessible before long trips.",
      ],
      hi: [
        "निकलने से पहले अपना रास्ता और पहुँचने का समय परिवार में किसी को बताएँ।",
        "रोशनी वाले मुख्य मार्ग और भीड़भाड़ वाले स्टॉप चुनें; वाहन का नंबर पहले देख लें।",
        "असहज स्थिति से सुरक्षित निकलने के लिए सुरक्षा सेतु की फ़ेक कॉल सुविधा का उपयोग करें।",
        "लंबी यात्रा से पहले फ़ोन की बैटरी चार्ज रखें और आपात नंबर तैयार रखें।",
      ],
    },
    helpline: "1091",
    sourceName: "National Commission for Women",
    sourceUrl: "https://ncw.nic.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "cyber-golden-hour",
    category: "cyber_fraud",
    title: {
      en: "Cyber Financial Fraud: Call 1930 Immediately",
      hi: "ऑनलाइन ठगी: तुरंत 1930 पर रिपोर्ट करें",
    },
    summary: {
      en: "Fast reporting helps banks attempt to freeze stolen funds before withdrawal.",
      hi: "जल्दी शिकायत करने से बैंक चोरी हुई राशि को निकालने से पहले रोकने की कोशिश कर सकते हैं।",
    },
    steps: {
      en: [
        "Immediately dial 1930 (National Cyber Crime Helpline) — every minute matters.",
        "Keep transaction ID / UTR, date, amount, sender phone number, and screenshots ready.",
        "File your official report at cybercrime.gov.in manually (never pay anyone promising recovery).",
        "Inform your bank branch or official bank helpline to block compromised cards or UPI access.",
      ],
      hi: [
        "तुरंत 1930 (राष्ट्रीय साइबर अपराध हेल्पलाइन) पर कॉल करें — हर मिनट महत्वपूर्ण है।",
        "ट्रांज़ैक्शन आईडी/UTR, तारीख़, राशि, ठग का नंबर और स्क्रीनशॉट तैयार रखें।",
        "आधिकारिक पोर्टल cybercrime.gov.in पर शिकायत दर्ज करें (पैसा वापस दिलाने का वादा करने वालों को पैसे न दें)।",
        "अपने बैंक की शाखा या आधिकारिक हेल्पलाइन को सूचित कर कार्ड/UPI तुरंत ब्लॉक कराएँ।",
      ],
    },
    helpline: "1930",
    sourceName: "National Cyber Crime Reporting Portal",
    sourceUrl: "https://cybercrime.gov.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "upi-qr-safety",
    category: "cyber_fraud",
    title: {
      en: "UPI PIN, OTP & QR Code Safety Rules",
      hi: "UPI पिन, OTP और QR कोड सुरक्षा नियम",
    },
    summary: {
      en: "Remember: UPI PIN and QR scans are for sending money, never for receiving money.",
      hi: "याद रखें: UPI पिन और QR स्कैन पैसे भेजने के लिए होते हैं, पैसे पाने के लिए नहीं।",
    },
    steps: {
      en: [
        "Never enter your UPI PIN to receive a refund, lottery prize, PM scheme benefit, or buyer payment.",
        "Never share OTPs, ATM PINs, CVV numbers, or Aadhaar/bank passwords over phone calls.",
        "Check suspicious QR codes in Suraksha Setu's Cyber Centre (decode-only — never opens links).",
        "Beware fake customer-care numbers copied from unverified search ads; use only official bank apps or card backs.",
      ],
      hi: [
        "रिफ़ंड, इनाम, सरकारी योजना राशि या ख़रीदार का पैसा पाने के लिए कभी भी UPI पिन न डालें।",
        "फ़ोन कॉल पर कभी OTP, ATM पिन, CVV या बैंक पासवर्ड किसी को न बताएँ।",
        "संदिग्ध QR कोड सुरक्षा सेतु के साइबर केंद्र में जाँचें (यह लिंक अपने-आप नहीं खोलता)।",
        "इंटरनेट सर्च के अनजान कस्टमर-केयर नंबर से बचें; केवल बैंक ऐप या कार्ड पर लिखा आधिकारिक नंबर इस्तेमाल करें।",
      ],
    },
    helpline: "1930",
    sourceName: "RBI Kehta Hai (Reserve Bank of India)",
    sourceUrl: "https://rbi.org.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "phishing-kyc-apk",
    category: "cyber_fraud",
    title: {
      en: "Spot Fake KYC SMS & Malicious APK Files",
      hi: "फ़र्ज़ी KYC संदेश और ख़तरनाक APK फ़ाइलें पहचानें",
    },
    summary: {
      en: "Avoid installing unknown APK files sent on WhatsApp or SMS claiming to update KYC/bills.",
      hi: "WhatsApp या SMS पर आई अनजान APK फ़ाइलें (KYC/बिजली बिल के नाम पर) कभी इंस्टॉल न करें।",
    },
    steps: {
      en: [
        "Ignore urgent threats claiming your SIM, bank account, or electricity connection will be cut in 2 hours.",
        "Check the domain carefully: Indian government portals generally end in .gov.in or .nic.in.",
        "Never install remote-access or APK files sent by strangers over messaging apps.",
        "Verify KYC status directly inside your official bank branch or official portal only.",
      ],
      hi: [
        "2 घंटे में SIM, बैंक खाता या बिजली कटने की धमकी वाले संदेशों से घबराएँ नहीं।",
        "वेबसाइट का पता ध्यान से देखें: भारत सरकार के आधिकारिक पोर्टल सामान्यतः .gov.in या .nic.in पर समाप्त होते हैं।",
        "मैसेजिंग ऐप पर अनजान लोगों द्वारा भेजी गई APK या स्क्रीन-शेयरिंग फ़ाइलें इंस्टॉल न करें।",
        "KYC स्थिति केवल अपने बैंक की शाखा या आधिकारिक ऐप पर ही जाँचें।",
      ],
    },
    helpline: "1930",
    sourceName: "CERT-In (Govt. of India)",
    sourceUrl: "https://www.cert-in.org.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "child-helpline-1098",
    category: "citizen_rights",
    title: {
      en: "Child Protection & Missing Child Helpline (1098)",
      hi: "बाल सुरक्षा व सहायता हेल्पलाइन (1098)",
    },
    summary: {
      en: "24x7 emergency helpline for children needing care, protection, or rescue.",
      hi: "सुरक्षा और सहायता की ज़रूरत वाले बच्चों के लिए 24x7 आपात हेल्पलाइन।",
    },
    steps: {
      en: [
        "Call 1098 (CHILDLINE) free of charge from any phone if a child is in distress, lost, or facing abuse.",
        "For immediate life-threatening emergencies, dial 112 alongside notifying local authorities.",
        "Report missing or found children officially on the Ministry's TrackChild portal or nearest police station.",
        "Teach children their parent's name, village, and the numbers 112 and 1098.",
      ],
      hi: [
        "यदि कोई बच्चा संकट में है, गुम है या असुरक्षित है तो किसी भी फ़ोन से 1098 पर निःशुल्क कॉल करें।",
        "गंभीर या तत्काल खतरे में तुरंत 112 पर कॉल करें।",
        "गुम या मिले बच्चे की जानकारी नज़दीकी थाने या TrackChild पोर्टल पर दर्ज कराएँ।",
        "बच्चों को माता-पिता का नाम, गाँव का नाम और 112 व 1098 नंबर याद कराएँ।",
      ],
    },
    helpline: "1098",
    sourceName: "Ministry of Women & Child Development",
    sourceUrl: "https://wcd.gov.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "flood-lightning-prep",
    category: "disaster_weather",
    title: {
      en: "Monsoon Flood & Lightning Safety (NDMA)",
      hi: "बाढ़ और आकाशीय बिजली से सुरक्षा (NDMA)",
    },
    summary: {
      en: "Official precautionary steps before and during heavy rain, flooding, or thunderstorms.",
      hi: "भारी बारिश, बाढ़ या बिजली गिरने के दौरान आधिकारिक सुरक्षा सावधानियाँ।",
    },
    steps: {
      en: [
        "Monitor official IMD/NDMA weather alerts on radio, TV, or official government channels.",
        "During lightning, stay indoors away from open fields, tall isolated trees, metal poles, and water bodies.",
        "Do not walk, cycle, or drive across flooded roads or fast-flowing culverts (rapta).",
        "Keep torches, dry food, drinking water, and copies of ID documents in a waterproof pouch.",
      ],
      hi: [
        "आधिकारिक IMD/NDMA मौसम चेतावनियों पर रेडियो, टीवी या सरकारी माध्यम से ध्यान रखें।",
        "बिजली चमकते समय खुले मैदान, अकेले ऊँचे पेड़ों, धातु के खंभों और पानी से दूर घर के अंदर रहें।",
        "भरे पानी वाली सड़क या बहते रपटे को पैदल या वाहन से पार करने की कोशिश न करें।",
        "टॉर्च, सूखा भोजन, पीने का पानी और जरूरी काग़ज़ात की कॉपी वाटरप्रूफ़ थैली में रखें।",
      ],
    },
    helpline: "112",
    sourceName: "National Disaster Management Authority (NDMA)",
    sourceUrl: "https://ndma.gov.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "heatwave-safety",
    category: "disaster_weather",
    title: {
      en: "Summer Heatwave Precautions (NDMA)",
      hi: "लू (हीटवेव) से बचाव के आधिकारिक निर्देश (NDMA)",
    },
    summary: {
      en: "General preventive steps to reduce heat-related risk during peak summer afternoons.",
      hi: "तेज़ गर्मी की दोपहर में लू के जोखिम से बचने के सामान्य सुरक्षा उपाय।",
    },
    steps: {
      en: [
        "Avoid heavy outdoor work during peak afternoon heat whenever possible; take shaded breaks.",
        "Wear light, loose cotton clothing and cover your head outdoors.",
        "Drink safe drinking water regularly even before feeling thirsty.",
        "If someone looks confused, faints, or has severe symptoms, call 108/112 immediately for professional medical care.",
      ],
      hi: [
        "जहाँ तक संभव हो, दोपहर की तेज़ धूप में भारी बाहरी काम टालें और छाया में आराम करें।",
        "हल्के, ढीले सूती कपड़े पहनें और बाहर निकलते समय सिर ढँककर रखें।",
        "प्यास लगने का इंतज़ार किए बिना नियमित रूप से साफ़ पानी पीते रहें।",
        "यदि किसी व्यक्ति को चक्कर, भ्रम या बेहोशी दिखे तो तुरंत 108/112 पर कॉल कर चिकित्सकीय सहायता लें।",
      ],
    },
    helpline: "108",
    sourceName: "National Disaster Management Authority (NDMA)",
    sourceUrl: "https://ndma.gov.in",
    verifiedAt: "2026-12-29",
  },
  {
    id: "civic-records-rights",
    category: "citizen_rights",
    title: {
      en: "Documenting Civic Issues & Tracking Complaints",
      hi: "गाँव की समस्या दर्ज करने व ट्रैक करने के अधिकार",
    },
    summary: {
      en: "How clear photos, landmarks, and tracking IDs help Panchayats resolve complaints faster.",
      hi: "साफ़ फ़ोटो, पहचान चिह्न और ट्रैकिंग आईडी से शिकायतों के त्वरित समाधान में मदद।",
    },
    steps: {
      en: [
        "Take a clear daylight photo of the civic issue (water, road, streetlight, drainage) safely from the roadside.",
        "Include a landmark (school, handpump, ward number) so field workers locate it quickly.",
        "Keep your tracking ID (e.g. SS-YYYY-NNNNNN) to monitor status updates or reopen if unresolved.",
        "If a government scheme application requires documents, verify official requirements on the portal before paying any agent.",
      ],
      hi: [
        "सड़क/नाली/पानी/लाइट की समस्या की दिन में सुरक्षित जगह से साफ़ फ़ोटो लें।",
        "नज़दीकी पहचान (स्कूल, हैंडपंप, वार्ड नंबर) ज़रूर लिखें ताकि कर्मचारी सही जगह पहुँच सकें।",
        "स्टेटस देखने या दोबारा खोलने के लिए अपना ट्रैकिंग नंबर (जैसे SS-YYYY-NNNNNN) सहेज कर रखें।",
        "किसी भी योजना के लिए एजेंट को पैसे देने से पहले आधिकारिक पोर्टल पर ज़रूरी दस्तावेज़ जाँच लें।",
      ],
    },
    sourceName: "Digital India Citizen Portal",
    sourceUrl: "https://www.india.gov.in",
    verifiedAt: "2026-12-29",
  },
];

export function filterSafetyGuides(opts: {
  guides: SafetyGuide[];
  category: SafetyGuideCategory | "all" | "saved";
  query: string;
  bookmarkedIds: string[];
  lang: Language;
}): SafetyGuide[] {
  const q = opts.query.trim().toLowerCase();
  return opts.guides.filter((g) => {
    if (opts.category === "saved" && !opts.bookmarkedIds.includes(g.id)) return false;
    if (opts.category !== "all" && opts.category !== "saved" && g.category !== opts.category) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      g.title.en,
      g.title.hi,
      g.summary.en,
      g.summary.hi,
      g.sourceName,
      g.helpline ?? "",
      ...g.steps.en,
      ...g.steps.hi,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
