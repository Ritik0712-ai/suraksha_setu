import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { chatApi } from "@/api/endpoints";
import type { ChatMessageItem } from "@/api/types";
import { Button } from "@/components/Button";
import { Card, Notice } from "@/components/Card";
import { FeedbackBar } from "@/components/FeedbackBar";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { pickLocalized } from "@/i18n";
import { isEmergencyMessage } from "@/security/emergencyCheck";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer, speakAloud, stopSpeaking } from "@/utils/device";

export default function SahayakChatScreen() {
  const { t } = useTranslation(["sahayak", "common", "sos"]);
  const router = useRouter();
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [localEmergencyDraft, setLocalEmergencyDraft] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["chat", "session", sessionId],
    queryFn: () => chatApi.get(sessionId!),
    enabled: Boolean(sessionId),
  });

  useEffect(() => () => stopSpeaking(), []);

  const session = query.data;

  const sendMessage = async (text: string, skipEmergencyCheck = false) => {
    const clean = text.trim();
    if (!clean || !sessionId) return;

    // Instant client-side emergency pre-check (exact parity with shared/emergencyCheck.js)
    if (!skipEmergencyCheck && isEmergencyMessage(clean)) {
      setLocalEmergencyDraft(clean);
      setDraft("");
      return;
    }

    setLocalEmergencyDraft(null);
    setDraft("");
    setSending(true);
    try {
      const res = await chatApi.send(sessionId, { text: clean, skipEmergencyCheck });
      qc.setQueryData(["chat", "session", sessionId], (prev: typeof session) => {
        if (Array.isArray(res.messages)) {
          return res;
        }
        const appended = [res.userMessage, res.notice, res.reply].filter(Boolean) as ChatMessageItem[];
        const base = res.session ?? prev;
        if (!base) return prev;
        return {
          ...base,
          messages: [...(prev?.messages ?? []), ...appended],
          remainingToday: res.remainingToday,
        };
      });
    } catch (err) {
      const e = normalizeApiError(err);
      showToast(e.message || t("states.networkError", { ns: "common" }), "error");
      setDraft(clean);
    } finally {
      setSending(false);
    }
  };

  const toggleSpeak = (m: ChatMessageItem) => {
    if (speakingId === m.id) {
      stopSpeaking();
      setSpeakingId(null);
    } else {
      setSpeakingId(m.id);
      speakAloud(m.text, lang, () => setSpeakingId(null));
    }
  };

  return (
    <Screen title={session?.title || t("modules.sahayak", { ns: "common" })} showBack>
      {/* Instant Emergency Interception Card (never calls LLM before offering SOS/112) */}
      {localEmergencyDraft ? (
        <Notice
          kind="error"
          title={lang === "hi" ? "क्या आप ख़तरे में हैं?" : "Are you in danger right now?"}
          body={
            lang === "hi"
              ? "सहायक चैट आपात सेवा नहीं है। तुरंत नीचे SOS खोलें या 112 पर कॉल करें।"
              : "Sahayak chat cannot dispatch emergency aid. Open SOS or call 112 right away."
          }
          action={
            <View style={{ gap: spacing.xs }}>
              <Button
                label={t("call112", { ns: "sos" })}
                variant="danger"
                compact
                onPress={() => openDialer("112")}
              />
              <Button
                label="SOS"
                variant="dangerOutlined"
                compact
                onPress={() => router.push("/sos")}
              />
              <Button
                label={
                  lang === "hi"
                    ? "नहीं, मैं सुरक्षित हूँ — यह संदेश सहायक को भेजें"
                    : "No, I'm not in danger — send message to Sahayak"
                }
                variant="ghost"
                compact
                onPress={() => sendMessage(localEmergencyDraft, true)}
              />
            </View>
          }
        />
      ) : null}

      {/* Messages */}
      <View style={{ gap: spacing.md }}>
        {(session?.messages ?? []).map((m) => {
          const isUser = m.role === "user";
          const letter = m.letterEdited ?? m.letter;
          return (
            <View
              key={m.id}
              style={[styles.bubble, isUser ? [styles.userBubble, { backgroundColor: tc.primaryBtnBg }] : [styles.assistantBubble, { backgroundColor: tc.card, borderColor: tc.lineSoft }]]}
            >
              <Text style={[typo.body, { color: isUser ? tc.white : tc.ink900 }]}>
                {m.text}
              </Text>

              {!isUser ? (
                <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
                  {m.intent === "emergency" ? (
                    <Button
                      label={t("call112", { ns: "sos" })}
                      variant="danger"
                      compact
                      onPress={() => openDialer("112")}
                    />
                  ) : null}

                  {m.cards.map((card) => (
                    <Pressable
                      key={card.slug}
                      onPress={() => router.push(`/schemes/${card.slug}`)}
                      style={[styles.schemeCard, { backgroundColor: tc.saffron50, borderColor: tc.saffron700 }]}
                    >
                      <Text style={[typo.bodyStrong, { color: tc.navy900 }]}>
                        {pickLocalized(card.name, lang)}
                      </Text>
                      <Text style={[typo.caption, { color: tc.ink600 }]}>
                        {pickLocalized(card.benefitShort, lang)}
                      </Text>
                    </Pressable>
                  ))}

                  {letter ? (
                    <Button
                      label={lang === "hi" ? "पत्र देखें / बदलें / प्रिंट करें" : "View / Edit / Print letter"}
                      variant="secondary"
                      compact
                      onPress={() =>
                        router.push({
                          pathname: "/sahayak/letter",
                          params: {
                            sessionId: sessionId!,
                            messageId: m.id,
                            letterJson: JSON.stringify(letter),
                          },
                        })
                      }
                    />
                  ) : null}

                  <View style={styles.msgActions}>
                    <Button
                      label={
                        speakingId === m.id
                          ? t("speech.stop", { ns: "common" })
                          : `🔊 ${t("speech.listen", { ns: "common" })}`
                      }
                      variant="ghost"
                      compact
                      onPress={() => toggleSpeak(m)}
                    />
                  </View>
                  <FeedbackBar target="sahayak_reply" targetId={m.id} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Composer */}
      <Card>
        <Input
          label={lang === "hi" ? "अपना सवाल लिखें" : "Type your message"}
          value={draft}
          onChangeText={setDraft}
          maxLength={1000}
          multiline
          placeholder={lang === "hi" ? "यहाँ लिखें…" : "Write here…"}
        />
        <Button
          label={sending ? t("states.slow", { ns: "common" }) : lang === "hi" ? "भेजें" : "Send"}
          loading={sending}
          disabled={!draft.trim()}
          onPress={() => sendMessage(draft)}
        />
        {session ? (
          <Text style={[typo.caption, { color: tc.ink500, textAlign: "center" }]}>
            {lang === "hi"
              ? `आज शेष संदेश: ${session.remainingToday}`
              : `Remaining messages today: ${session.remainingToday}`}
          </Text>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bubble: {
    padding: spacing.md,
    borderRadius: radii.md,
    maxWidth: "94%",
  },
  userBubble: {
    alignSelf: "flex-end",
      },
  assistantBubble: {
    alignSelf: "flex-start",
        borderWidth: 1,
      },
  schemeCard: {
    padding: spacing.sm,
    borderRadius: radii.sm,
        borderWidth: 1,
      },
  msgActions: {
    flexDirection: "row",
    alignItems: "center",
  },
});
