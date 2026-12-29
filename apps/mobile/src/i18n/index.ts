import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enAuth from "./locales/en/auth.json";
import enBlood from "./locales/en/blood.json";
import enCommon from "./locales/en/common.json";
import enComplaints from "./locales/en/complaints.json";
import enContacts from "./locales/en/contacts.json";
import enEmergency from "./locales/en/emergency.json";
import enHome from "./locales/en/home.json";
import enInfo from "./locales/en/info.json";
import enMobile from "./locales/en/mobile.json";
import enNotifications from "./locales/en/notifications.json";
import enPortal from "./locales/en/portal.json";
import enProfile from "./locales/en/profile.json";
import enSahayak from "./locales/en/sahayak.json";
import enSchemes from "./locales/en/schemes.json";
import enSos from "./locales/en/sos.json";
import enSystem from "./locales/en/system.json";

import hiAuth from "./locales/hi/auth.json";
import hiBlood from "./locales/hi/blood.json";
import hiCommon from "./locales/hi/common.json";
import hiComplaints from "./locales/hi/complaints.json";
import hiContacts from "./locales/hi/contacts.json";
import hiEmergency from "./locales/hi/emergency.json";
import hiHome from "./locales/hi/home.json";
import hiInfo from "./locales/hi/info.json";
import hiMobile from "./locales/hi/mobile.json";
import hiNotifications from "./locales/hi/notifications.json";
import hiPortal from "./locales/hi/portal.json";
import hiProfile from "./locales/hi/profile.json";
import hiSahayak from "./locales/hi/sahayak.json";
import hiSchemes from "./locales/hi/schemes.json";
import hiSos from "./locales/hi/sos.json";
import hiSystem from "./locales/hi/system.json";

export const resources = {
  hi: {
    auth: hiAuth,
    blood: hiBlood,
    common: hiCommon,
    complaints: hiComplaints,
    contacts: hiContacts,
    emergency: hiEmergency,
    home: hiHome,
    info: hiInfo,
    mobile: hiMobile,
    notifications: hiNotifications,
    portal: hiPortal,
    profile: hiProfile,
    sahayak: hiSahayak,
    schemes: hiSchemes,
    sos: hiSos,
    system: hiSystem,
  },
  en: {
    auth: enAuth,
    blood: enBlood,
    common: enCommon,
    complaints: enComplaints,
    contacts: enContacts,
    emergency: enEmergency,
    home: enHome,
    info: enInfo,
    mobile: enMobile,
    notifications: enNotifications,
    portal: enPortal,
    profile: enProfile,
    sahayak: enSahayak,
    schemes: enSchemes,
    sos: enSos,
    system: enSystem,
  },
} as const;

export type AppLanguage = "hi" | "en";

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: "hi",
    fallbackLng: "hi",
    defaultNS: "common",
    ns: Object.keys(resources.hi),
    interpolation: {
      escapeValue: false,
    },
  });
}

export function pickLocalized(
  value: { hi?: string | null; en?: string | null } | string | null | undefined,
  lang?: string,
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  const active = (lang || i18n.resolvedLanguage || "hi") as AppLanguage;
  return value[active] || value.hi || value.en || "";
}

export default i18n;
