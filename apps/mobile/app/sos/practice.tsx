import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { vibratePulse } from "@/utils/device";

// HARD SAFETY INVARIANT:
// This screen is a pure local simulation tutorial. It MUST NEVER import sosApi,
// openSmsComposer, useOfflineQueue, or connectRealtime / Socket.IO.

type PracticeStep = 1 | 2 | 3 | 4 | 5;
const PRACTICE_COUNTDOWN_SECONDS = 5;

export default function SosPracticeScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();

  const [step, setStep] = useState<PracticeStep>(1);
  const [counting, setCounting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(PRACTICE_COUNTDOWN_SECONDS);
  const [cancelledInDemo, setCancelledInDemo] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [resolved, setResolved] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stopTimer(), []);

  const startPracticeCountdown = () => {
    stopTimer();
    setCancelledInDemo(false);
    setCounting(true);
    setSecondsLeft(PRACTICE_COUNTDOWN_SECONDS);
    vibratePulse(140);

    let left = PRACTICE_COUNTDOWN_SECONDS;
    timerRef.current = setInterval(() => {
      left -= 1;
      setSecondsLeft(left);
      if (left <= 0) {
        stopTimer();
        setCounting(false);
        setStep(3);
      } else {
        vibratePulse(100);
      }
    }, 1000);
  };

  const cancelPracticeCountdown = () => {
    stopTimer();
    setCounting(false);
    setSecondsLeft(PRACTICE_COUNTDOWN_SECONDS);
    setCancelledInDemo(true);
    setStep(2);
  };

  const resetAll = () => {
    stopTimer();
    setStep(1);
    setCounting(false);
    setSecondsLeft(PRACTICE_COUNTDOWN_SECONDS);
    setCancelledInDemo(false);
    setAcknowledged(false);
    setResolved(false);
  };

  return (
    <Screen
      title={t("practice.title", { ns: "mobile" })}
      subtitle={t("practice.subtitle", { ns: "mobile" })}
      showBack
    >
      {/* Persistent Simulation Banner visible on every step */}
      <View
        accessibilityRole="alert"
        style={[
          styles.simBanner,
          { backgroundColor: c.amber50, borderColor: c.amber700 },
        ]}
      >
        <MaterialIcons name="science" size={22} color={c.amber700} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[typo.bodyStrong, { color: c.isDark ? c.amber700 : c.ink900 }]}>
            {t("practice.bannerTitle", { ns: "mobile" })}
          </Text>
          <Text style={[typo.caption, { color: c.ink900 }]}>
            {t("practice.bannerBody", { ns: "mobile" })}
          </Text>
        </View>
      </View>

      {/* Progress Indicator */}
      <View style={styles.stepRow}>
        {([1, 2, 3, 4, 5] as PracticeStep[]).map((n) => (
          <View
            key={n}
            style={[
              styles.stepPill,
              {
                backgroundColor: n <= step ? c.primaryBtnBg : c.card,
                borderColor: n <= step ? c.primaryBtnBg : c.lineSoft,
              },
            ]}
          >
            <Text style={[typo.caption, { color: n <= step ? c.white : c.ink600, fontWeight: "700" }]}>
              {n}
            </Text>
          </View>
        ))}
      </View>

      {step === 1 ? (
        <Card>
          <StatusBadge tone="amber" label={t("practice.stepLabel", { ns: "mobile", n: 1 })} />
          <Text style={[typo.h3, { color: c.navy900 }]}>
            {t("practice.step1.title", { ns: "mobile" })}
          </Text>
          <Text style={[typo.bodySmall, { color: c.ink900 }]}>
            {t("practice.step1.body", { ns: "mobile" })}
          </Text>

          {!counting ? (
            <View style={{ alignItems: "center", paddingVertical: spacing.md, gap: spacing.md }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("practice.step1.startBtn", { ns: "mobile" })}
                onPress={startPracticeCountdown}
                style={[styles.simCircle, { backgroundColor: c.amber700, borderColor: c.white }]}
              >
                <Text style={[typo.h2, { color: c.white }]}>SIM</Text>
                <Text style={[typo.caption, { color: c.white, fontWeight: "700" }]}>SOS</Text>
              </Pressable>
              <Button
                label={t("practice.step1.startBtn", { ns: "mobile" })}
                variant="secondary"
                onPress={startPracticeCountdown}
                style={{ width: "100%" }}
              />
            </View>
          ) : (
            <View style={{ alignItems: "center", paddingVertical: spacing.md, gap: spacing.md }}>
              <View style={[styles.simCircle, { backgroundColor: c.sosDark, borderColor: c.white }]}>
                <Text style={[styles.countdownNum, { color: c.white }]}>{secondsLeft}</Text>
              </View>
              <Text style={[typo.bodyStrong, { color: c.ink900, textAlign: "center" }]}>
                {t("practice.step1.counting", { ns: "mobile", s: secondsLeft })}
              </Text>
              <Button
                label={t("practice.step1.cancelBtn", { ns: "mobile" })}
                variant="outlined"
                onPress={cancelPracticeCountdown}
                style={{ width: "100%" }}
              />
            </View>
          )}
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <StatusBadge tone="green" label={t("practice.stepLabel", { ns: "mobile", n: 2 })} />
          <Text style={[typo.h3, { color: c.navy900 }]}>
            {t("practice.step2.title", { ns: "mobile" })}
          </Text>
          <Notice
            kind="success"
            title={
              cancelledInDemo
                ? t("practice.step2.cancelledTitle", { ns: "mobile" })
                : undefined
            }
            body={t("practice.step2.body", { ns: "mobile" })}
          />
          <View style={styles.rowBtns}>
            <Button
              label={t("practice.step2.retryBtn", { ns: "mobile" })}
              variant="outlined"
              compact
              onPress={() => setStep(1)}
              style={{ flex: 1 }}
            />
            <Button
              label={t("practice.nextBtn", { ns: "mobile" })}
              compact
              onPress={() => setStep(3)}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <StatusBadge tone="navy" label={t("practice.stepLabel", { ns: "mobile", n: 3 })} />
          <Text style={[typo.h3, { color: c.navy900 }]}>
            {t("practice.step3.title", { ns: "mobile" })}
          </Text>
          <Text style={[typo.bodySmall, { color: c.ink900 }]}>
            {t("practice.step3.body", { ns: "mobile" })}
          </Text>

          <View style={[styles.previewBox, { backgroundColor: c.canvas, borderColor: c.lineSoft }]}>
            <Text style={[typo.caption, { color: c.ink600, fontWeight: "700" }]}>
              {t("practice.step3.contactLabel", { ns: "mobile" })}
            </Text>
            <Text style={[typo.bodySmall, { color: c.ink900 }]}>
              {t("practice.step3.contactValue", { ns: "mobile" })}
            </Text>
            <Text style={[typo.caption, { color: c.ink600, fontWeight: "700", marginTop: spacing.xs }]}>
              {t("practice.step3.locationLabel", { ns: "mobile" })}
            </Text>
            <Text style={[typo.bodySmall, { color: c.ink900 }]}>
              {t("practice.step3.locationValue", { ns: "mobile" })}
            </Text>
            <Text style={[typo.caption, { color: c.ink600, fontWeight: "700", marginTop: spacing.xs }]}>
              {t("practice.step3.smsLabel", { ns: "mobile" })}
            </Text>
            <Text style={[typo.bodySmall, { color: c.ink900 }]}>
              {t("practice.step3.smsPreview", { ns: "mobile" })}
            </Text>
          </View>

          <Notice kind="info" body={t("practice.step3.noSmsNote", { ns: "mobile" })} />

          <Button
            label={t("practice.nextBtn", { ns: "mobile" })}
            onPress={() => setStep(4)}
          />
        </Card>
      ) : null}

      {step === 4 ? (
        <Card>
          <StatusBadge tone="navy" label={t("practice.stepLabel", { ns: "mobile", n: 4 })} />
          <Text style={[typo.h3, { color: c.navy900 }]}>
            {t("practice.step4.title", { ns: "mobile" })}
          </Text>
          <Text style={[typo.bodySmall, { color: c.ink900 }]}>
            {t("practice.step4.body", { ns: "mobile" })}
          </Text>

          {!acknowledged ? (
            <Button
              label={t("practice.step4.simulateAckBtn", { ns: "mobile" })}
              variant="secondary"
              onPress={() => setAcknowledged(true)}
            />
          ) : (
            <Notice
              kind="success"
              title={t("practice.step4.ackTitle", { ns: "mobile" })}
              body={t("practice.step4.ackBody", { ns: "mobile" })}
            />
          )}

          <Button
            label={t("practice.nextBtn", { ns: "mobile" })}
            onPress={() => setStep(5)}
          />
        </Card>
      ) : null}

      {step === 5 ? (
        <Card>
          <StatusBadge tone="green" label={t("practice.stepLabel", { ns: "mobile", n: 5 })} />
          <Text style={[typo.h3, { color: c.navy900 }]}>
            {t("practice.step5.title", { ns: "mobile" })}
          </Text>
          <Text style={[typo.bodySmall, { color: c.ink900 }]}>
            {t("practice.step5.body", { ns: "mobile" })}
          </Text>

          {!resolved ? (
            <Button
              label={t("practice.step5.safeBtn", { ns: "mobile" })}
              variant="primary"
              icon={<MaterialIcons name="check-circle" size={20} color={c.white} />}
              onPress={() => setResolved(true)}
            />
          ) : (
            <Notice
              kind="success"
              title={t("practice.step5.doneTitle", { ns: "mobile" })}
              body={t("practice.step5.doneBody", { ns: "mobile" })}
            />
          )}

          <View style={styles.rowBtns}>
            <Button
              label={t("practice.restartBtn", { ns: "mobile" })}
              variant="outlined"
              compact
              onPress={resetAll}
              style={{ flex: 1 }}
            />
            <Button
              label={t("practice.homeBtn", { ns: "mobile" })}
              compact
              onPress={() => router.replace("/(tabs)")}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : null}

      {/* Always-available escape hatch to REAL emergency screen */}
      <Card>
        <Text style={[typo.caption, { color: c.ink600 }]}>
          {t("practice.realEmergencyNote", { ns: "mobile" })}
        </Text>
        <Button
          label={t("practice.openRealSosBtn", { ns: "mobile" })}
          variant="dangerOutlined"
          compact
          icon={<MaterialIcons name="sos" size={20} color={c.sosText} />}
          onPress={() => router.push("/sos")}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  simBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 2,
  },
  stepRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  stepPill: {
    flex: 1,
    minHeight: 36,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  simCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  countdownNum: {
    fontSize: 44,
    fontWeight: "800",
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: 4,
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
