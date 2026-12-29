import * as Print from "expo-print";
import { useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { chatApi } from "@/api/endpoints";
import type { LetterDraft } from "@/api/types";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { spacing } from "@/theme/tokens";
import { copyToClipboard, openWhatsAppShare, shareTextNative } from "@/utils/device";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br/>");
}

export default function SahayakLetterScreen() {
  const { t } = useTranslation(["sahayak", "common"]);
  const lang = usePreferences((s) => s.language);
  const { sessionId, messageId, letterJson } = useLocalSearchParams<{
    sessionId?: string;
    messageId?: string;
    letterJson?: string;
  }>();

  const initial = useMemo<LetterDraft>(() => {
    try {
      return letterJson
        ? (JSON.parse(letterJson) as LetterDraft)
        : { to: "", subject: "", body: "", applicantName: "" };
    } catch {
      return { to: "", subject: "", body: "", applicantName: "" };
    }
  }, [letterJson]);

  const [to, setTo] = useState(initial.to);
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [applicantName, setApplicantName] = useState(initial.applicantName);
  const [place, setPlace] = useState(initial.place ?? "");
  const [date, setDate] = useState(initial.date ?? "");
  const [mobile, setMobile] = useState(initial.mobile ?? "");
  const [saving, setSaving] = useState(false);

  const plainLetter = `${to}\n\n${lang === "hi" ? "विषय" : "Subject"}: ${subject}\n\n${body}\n\n${lang === "hi" ? "भवदीय / आवेदक" : "Applicant"}: ${applicantName}${place ? `\n${place}` : ""}${date ? `\n${date}` : ""}${mobile ? `\n${mobile}` : ""}`;

  const save = async () => {
    if (!sessionId || !messageId) return;
    setSaving(true);
    try {
      await chatApi.saveLetter(sessionId, messageId, {
        to,
        subject,
        body,
        place,
        date,
        applicantName,
        mobile,
      });
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch {
      showToast(t("states.networkError", { ns: "common" }), "error");
    } finally {
      setSaving(false);
    }
  };

  const printA4 = async () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
      @page { size: A4; margin: 20mm; }
      body { font-family: "Noto Sans Devanagari", sans-serif; font-size: 14pt; line-height: 1.65; color: #111; }
      .meta { text-align: right; margin-bottom: 16px; }
      .subject { font-weight: 700; margin: 18px 0; }
      .sig { margin-top: 32px; }
    </style></head><body>
      <div class="meta">${escapeHtml(place)}<br/>${escapeHtml(date)}</div>
      <div>${escapeHtml(to)}</div>
      <div class="subject">${lang === "hi" ? "विषय" : "Subject"}: ${escapeHtml(subject)}</div>
      <div>${escapeHtml(body)}</div>
      <div class="sig">${lang === "hi" ? "भवदीय / आवेदक" : "Applicant"},<br/><strong>${escapeHtml(applicantName)}</strong>${mobile ? `<br/>${escapeHtml(mobile)}` : ""}</div>
    </body></html>`;
    await Print.printAsync({ html }).catch(() => {});
  };

  return (
    <Screen title={lang === "hi" ? "आवेदन पत्र" : "Application letter"} showBack>
      <Card>
        <Input label={lang === "hi" ? "सेवा में (To)" : "To"} value={to} onChangeText={setTo} multiline />
        <Input label={lang === "hi" ? "विषय" : "Subject"} value={subject} onChangeText={setSubject} />
        <Input label={lang === "hi" ? "मुख्य विवरण" : "Body"} value={body} onChangeText={setBody} multiline />
        <Input label={lang === "hi" ? "आवेदक का नाम" : "Applicant name"} value={applicantName} onChangeText={setApplicantName} />
        <Input label={lang === "hi" ? "स्थान" : "Place"} value={place} onChangeText={setPlace} />
        <Input label={lang === "hi" ? "दिनांक" : "Date"} value={date} onChangeText={setDate} />
        <Input label={lang === "hi" ? "मोबाइल (वैकल्पिक)" : "Mobile (optional)"} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />

        <Button label={t("actions.save", { ns: "common" })} loading={saving} onPress={save} />
        <View style={styles.rowBtns}>
          <Button
            label={lang === "hi" ? "प्रिंट / PDF (A4)" : "Print / PDF (A4)"}
            variant="secondary"
            compact
            onPress={printA4}
            style={{ flex: 1 }}
          />
          <Button
            label={t("share.whatsapp", { ns: "common" })}
            variant="outlined"
            compact
            onPress={() => openWhatsAppShare(plainLetter)}
            style={{ flex: 1 }}
          />
        </View>
        <View style={styles.rowBtns}>
          <Button
            label={lang === "hi" ? "कॉपी करें" : "Copy"}
            variant="ghost"
            compact
            onPress={async () => {
              await copyToClipboard(plainLetter);
              showToast(t("toast.saved", { ns: "common" }), "success");
            }}
            style={{ flex: 1 }}
          />
          <Button
            label={lang === "hi" ? "शेयर करें" : "Share"}
            variant="ghost"
            compact
            onPress={() => shareTextNative(plainLetter, subject)}
            style={{ flex: 1 }}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
