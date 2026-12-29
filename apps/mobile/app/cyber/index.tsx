import { MaterialIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { cyberApi } from "@/api/endpoints";
import type { ServerCyberAnalysis, ServerCyberVerdict } from "@/api/types";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { env } from "@/config/env";
import {
  analyzeCyberInput,
  MAX_CYBER_INPUT_LENGTH,
  type CyberAnalysisResult,
} from "@/security/cyberAnalyzer";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer, openExternalUrlManually } from "@/utils/device";

const SYNTHETIC_SCAM_SAMPLE =
  "URGENT: Your SBI KYC is expired! Account will be blocked in 2 hours. Update now at http://sbi-kyc-verify-update.xyz/otp?id=1234 and share OTP immediately.";

const SYNTHETIC_BENIGN_SAMPLE = "https://pmkisan.gov.in/";

export default function CyberCentreScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const typo = useScaledTypography();
  const lang = usePreferences((s) => s.language);
  const user = useSession((s) => s.user);
  const canUseCyberApi = env.flags.cyberApi && !env.useMocks;

  const [tab, setTab] = useState<"check" | "qr" | "learn">("check");
  const [input, setInput] = useState("");
  const [inputKind, setInputKind] = useState<"link" | "message" | "qr">("message");
  const [result, setResult] = useState<CyberAnalysisResult | null>(null);
  const [serverResult, setServerResult] = useState<ServerCyberAnalysis | null>(null);
  const [checkingServer, setCheckingServer] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<boolean | null>(null);
  const [qrScanned, setQrScanned] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();

  const runAnalysis = (text: string, kind: "link" | "message" | "qr" = "message") => {
    const inferredKind =
      kind === "qr" ? "qr" : /^https?:\/\/\S+$/i.test(text.trim()) ? "link" : "message";
    setInputKind(inferredKind);
    setResult(analyzeCyberInput(text));
    setServerResult(null);
    setFeedbackSent(null);
  };

  const toServerVerdict = (v: CyberAnalysisResult["verdict"]): ServerCyberVerdict => {
    if (v === "high_risk" || v === "caution") return "suspicious";
    if (v === "lower_risk") return "lower_risk";
    return "unknown";
  };

  const verifyWithServer = async () => {
    if (!input.trim()) return;
    setCheckingServer(true);
    try {
      const apiRes = await cyberApi.analyze({ kind: inputKind, text: input.trim() });
      setServerResult(apiRes);
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.networkError", { ns: "common" }), "error");
    } finally {
      setCheckingServer(false);
    }
  };

  const sendFeedback = async (helpful: boolean) => {
    if (!result) return;
    try {
      const verdict = serverResult?.verdict ?? toServerVerdict(result.verdict);
      await cyberApi.feedback({ verdict, helpful });
      setFeedbackSent(helpful);
      showToast(t("cyber.feedbackThanks", { ns: "mobile" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  const verdictStyle = (v: CyberAnalysisResult["verdict"]) => {
    if (v === "high_risk") return { tone: "red" as const, notice: "error" as const };
    if (v === "caution") return { tone: "amber" as const, notice: "warning" as const };
    if (v === "lower_risk") return { tone: "green" as const, notice: "success" as const };
    return { tone: "neutral" as const, notice: "info" as const };
  };

  return (
    <Screen
      title={t("cyber.title", { ns: "mobile" })}
      subtitle={t("cyber.subtitle", { ns: "mobile" })}
      showBack
    >
      <Notice kind="warning" body={t("cyber.disclaimer", { ns: "mobile" })} />

      <ChipGroup
        value={tab}
        onChange={setTab}
        options={[
          { value: "check", label: t("cyber.tabs.check", { ns: "mobile" }) },
          { value: "qr", label: t("cyber.tabs.qr", { ns: "mobile" }) },
          { value: "learn", label: t("cyber.tabs.learn", { ns: "mobile" }) },
        ]}
      />

      {tab === "check" ? (
        <>
          <Card>
            <Input
              label={t("cyber.inputLabel", { ns: "mobile" })}
              value={input}
              onChangeText={setInput}
              placeholder={t("cyber.inputPlaceholder", { ns: "mobile" })}
              maxLength={MAX_CYBER_INPUT_LENGTH}
              multiline
            />
            <View style={styles.rowBtns}>
              <Button
                label={t("cyber.analyzeBtn", { ns: "mobile" })}
                onPress={() => runAnalysis(input)}
                disabled={!input.trim()}
                style={{ flex: 1 }}
              />
              {input ? (
                <Button
                  label={t("cyber.clearBtn", { ns: "mobile" })}
                  variant="outlined"
                  compact
                  onPress={() => {
                    setInput("");
                    setResult(null);
                  }}
                />
              ) : null}
            </View>

            <View style={styles.rowBtns}>
              <Button
                label={t("cyber.sampleScam", { ns: "mobile" })}
                variant="ghost"
                compact
                onPress={() => {
                  setInput(SYNTHETIC_SCAM_SAMPLE);
                  runAnalysis(SYNTHETIC_SCAM_SAMPLE);
                }}
                style={{ flex: 1 }}
              />
              <Button
                label={t("cyber.sampleBenign", { ns: "mobile" })}
                variant="ghost"
                compact
                onPress={() => {
                  setInput(SYNTHETIC_BENIGN_SAMPLE);
                  runAnalysis(SYNTHETIC_BENIGN_SAMPLE);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>

          {result ? (
            <Card>
              <View style={styles.rowBetween}>
                <StatusBadge
                  tone={verdictStyle(result.verdict).tone}
                  label={t(`cyber.verdict.${result.verdict}`, { ns: "mobile" })}
                />
                <Text style={[typo.caption, { color: colors.ink600 }]}>
                  {t("cyber.confidence", {
                    ns: "mobile",
                    pct: result.confidencePct,
                    mode:
                      result.source === "api"
                        ? t("cyber.modeApi", { ns: "mobile" })
                        : t("cyber.modeLocal", { ns: "mobile" }),
                  })}
                </Text>
              </View>

              {result.normalizedDomain ? (
                <View style={styles.domainBox}>
                  <Text style={[typo.caption, { color: colors.ink600 }]}>
                    {t("cyber.normalizedDomain", { ns: "mobile" })}
                  </Text>
                  <Text selectable style={[typo.bodyStrong, { color: colors.navy900 }]}>
                    {result.normalizedDomain}
                  </Text>
                </View>
              ) : null}

              <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>
                {t("cyber.findingsTitle", { ns: "mobile" })}
              </Text>
              {result.findings.length === 0 ? (
                <Text style={[typo.bodySmall, { color: colors.ink600 }]}>
                  {t("cyber.noFindings", { ns: "mobile" })}
                </Text>
              ) : (
                result.findings.map((f) => (
                  <Notice
                    key={f.code}
                    kind={f.severity === "high" ? "error" : "warning"}
                    title={f.title[lang]}
                    body={f.detail[lang]}
                  />
                ))
              )}

              <Text style={[typo.caption, { color: colors.ink500 }]}>
                {t("cyber.neverAutoOpen", { ns: "mobile" })}
              </Text>

              {canUseCyberApi ? (
                <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                  <Button
                    label={t("cyber.verifyServerBtn", { ns: "mobile" })}
                    variant="outlined"
                    compact
                    loading={checkingServer}
                    onPress={verifyWithServer}
                  />
                  {serverResult ? (
                    <Notice
                      kind={serverResult.verdict === "suspicious" ? "error" : serverResult.verdict === "lower_risk" ? "success" : "info"}
                      title={`${t("cyber.modeApi", { ns: "mobile" })} (v${serverResult.version})`}
                      body={`${serverResult.verdict.toUpperCase()} · score ${serverResult.indicatorScore} · ${serverResult.signals.map((s) => s.id).join(", ") || "no signals"}`}
                    />
                  ) : null}
                  {user?.role === "citizen" ? (
                    <View style={styles.rowBtns}>
                      <Button
                        label={t("cyber.helpfulYes", { ns: "mobile" })}
                        variant={feedbackSent === true ? "secondary" : "ghost"}
                        compact
                        onPress={() => sendFeedback(true)}
                        style={{ flex: 1 }}
                      />
                      <Button
                        label={t("cyber.helpfulNo", { ns: "mobile" })}
                        variant={feedbackSent === false ? "dangerOutlined" : "ghost"}
                        compact
                        onPress={() => sendFeedback(false)}
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </Card>
          ) : null}
        </>
      ) : null}

      {/* Decode-only Native QR Scanner — NEVER navigates or fetches scanned URLs */}
      {tab === "qr" ? (
        <Card>
          <Notice kind="info" body={t("cyber.qrHint", { ns: "mobile" })} />

          {!permission?.granted ? (
            <View style={{ gap: spacing.sm }}>
              <Text style={[typo.bodySmall, { color: colors.ink600 }]}>
                {t("cyber.qrCameraDenied", { ns: "mobile" })}
              </Text>
              <Button
                label={t("permissions.allow", { ns: "mobile" })}
                onPress={() => requestPermission()}
              />
            </View>
          ) : qrScanned ? (
            <View style={{ gap: spacing.sm }}>
              <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>
                {t("cyber.qrDecoded", { ns: "mobile" })}
              </Text>
              <View style={styles.domainBox}>
                <Text selectable style={[typo.bodySmall, { color: colors.ink900 }]}>
                  {qrScanned}
                </Text>
              </View>
              <View style={styles.rowBtns}>
                <Button
                  label={t("cyber.analyzeBtn", { ns: "mobile" })}
                  onPress={() => {
                    setInput(qrScanned);
                    runAnalysis(qrScanned, "qr");
                    setTab("check");
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  label={t("cyber.qrRescan", { ns: "mobile" })}
                  variant="outlined"
                  compact
                  onPress={() => setQrScanned(null)}
                />
              </View>
            </View>
          ) : (
            <View style={styles.cameraWrap}>
              <CameraView
                style={StyleSheet.absoluteFill}
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onBarcodeScanned={({ data }) => {
                  if (data && !qrScanned) {
                    setQrScanned(data.slice(0, MAX_CYBER_INPUT_LENGTH));
                  }
                }}
              />
              <View style={styles.qrFrame} />
            </View>
          )}
        </Card>
      ) : null}

      {/* Official Cyber Fraud Reporting & Rural Awareness Lessons */}
      {tab === "learn" ? (
        <>
          <Card>
            <Text style={[typo.h3, { color: colors.sos }]}>
              {t("cyber.reportTitle", { ns: "mobile" })}
            </Text>
            <Button
              label={t("cyber.report1930", { ns: "mobile" })}
              variant="danger"
              icon={<MaterialIcons name="call" size={22} color={colors.white} />}
              onPress={() => openDialer("1930")}
            />
            <Button
              label={t("cyber.reportPortal", { ns: "mobile" })}
              variant="outlined"
              compact
              onPress={() => openExternalUrlManually("https://cybercrime.gov.in")}
            />
            <Text style={[typo.caption, { color: colors.ink600 }]}>
              {t("cyber.reportNote", { ns: "mobile" })}
            </Text>
          </Card>

          <Card>
            <Text style={[typo.h3, { color: colors.navy900 }]}>
              {t("cyber.lessonsTitle", { ns: "mobile" })}
            </Text>
            {(["otp", "kyc", "qr", "lookalike"] as const).map((key) => (
              <View key={key} style={styles.lessonItem}>
                <Text style={[typo.bodyStrong, { color: colors.navy700 }]}>
                  {t(`cyber.lessons.${key}.title`, { ns: "mobile" })}
                </Text>
                <Text style={[typo.bodySmall, { color: colors.ink900 }]}>
                  {t(`cyber.lessons.${key}.body`, { ns: "mobile" })}
                </Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  domainBox: {
    padding: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  cameraWrap: {
    height: 260,
    borderRadius: radii.md,
    overflow: "hidden",
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  qrFrame: {
    width: 170,
    height: 170,
    borderWidth: 3,
    borderColor: colors.saffron500,
    borderRadius: radii.md,
  },
  lessonItem: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    gap: 4,
  },
});
