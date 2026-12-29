import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/Button";
import { Card, ChipGroup } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { colors, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { speakAloud, stopSpeaking, stopVibration, vibratePulse } from "@/utils/device";

const PRESETS = ["mom", "papa", "bhaiya", "office"] as const;
const DELAYS = [0, 10, 30] as const;

export default function FakeCallScreen() {
  const { t } = useTranslation(["sos", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();

  const [callerName, setCallerName] = useState(() => t("fake.presets.mom", { ns: "sos" }));
  const [delay, setDelay] = useState<number>(0);
  const [phase, setPhase] = useState<"setup" | "waiting" | "ringing" | "call">("setup");
  const [left, setLeft] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [toggles, setToggles] = useState({ mute: false, speaker: false, keypad: false });

  useEffect(() => {
    if (phase !== "waiting") return;
    if (left <= 0) {
      setPhase("ringing");
      return;
    }
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, left]);

  useEffect(() => {
    if (phase !== "ringing") return;
    vibratePulse([0, 800, 400, 800, 1800]);
    const buzz = setInterval(() => vibratePulse([0, 800, 400, 800, 1800]), 3800);
    const timeout = setTimeout(() => setPhase("setup"), 45_000);
    return () => {
      clearInterval(buzz);
      clearTimeout(timeout);
      stopVibration();
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "call") return;
    setSeconds(0);
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    const speakTimer = setTimeout(() => {
      speakAloud(t("fake.voice", { ns: "sos" }), "hi");
    }, 1500);
    return () => {
      clearInterval(id);
      clearTimeout(speakTimer);
      stopSpeaking();
    };
  }, [phase, t]);

  if (phase === "ringing") {
    const initial = Array.from(callerName.trim())[0] ?? "?";
    return (
      <SafeAreaView style={styles.callScreen}>
        <StatusBar style="light" />
        <View style={styles.callTop}>
          <Text style={styles.callMeta}>{t("fake.incoming", { ns: "sos" })}</Text>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.callerTitle}>{callerName}</Text>
          <Text style={styles.callMeta}>{t("fake.mobile", { ns: "sos" })}</Text>
        </View>

        <View style={styles.ringActions}>
          <RoundCallAction
            bg="#D32F2F"
            icon="call-end"
            label={t("fake.decline", { ns: "sos" })}
            onPress={() => setPhase("setup")}
          />
          <RoundCallAction
            bg="#2E7D32"
            icon="call"
            label={t("fake.answer", { ns: "sos" })}
            onPress={() => setPhase("call")}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (phase === "call") {
    const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
    const ss = String(seconds % 60).padStart(2, "0");
    const toggle = (k: keyof typeof toggles) => setToggles((s) => ({ ...s, [k]: !s[k] }));
    return (
      <SafeAreaView style={styles.callScreen}>
        <StatusBar style="light" />
        <View style={styles.callTop}>
          <Text style={styles.callerTitle}>{callerName}</Text>
          <Text style={styles.callTimer}>
            {mm}:{ss}
          </Text>
        </View>

        <View style={styles.inCallGrid}>
          <RoundCallAction
            bg={toggles.mute ? colors.white : "rgba(255,255,255,0.18)"}
            fg={toggles.mute ? "#111" : colors.white}
            icon="mic-off"
            label={t("fake.mute", { ns: "sos" })}
            onPress={() => toggle("mute")}
          />
          <RoundCallAction
            bg={toggles.speaker ? colors.white : "rgba(255,255,255,0.18)"}
            fg={toggles.speaker ? "#111" : colors.white}
            icon="volume-up"
            label={t("fake.speaker", { ns: "sos" })}
            onPress={() => toggle("speaker")}
          />
          <RoundCallAction
            bg={toggles.keypad ? colors.white : "rgba(255,255,255,0.18)"}
            fg={toggles.keypad ? "#111" : colors.white}
            icon="dialpad"
            label={t("fake.keypad", { ns: "sos" })}
            onPress={() => toggle("keypad")}
          />
        </View>

        <RoundCallAction
          bg="#D32F2F"
          icon="call-end"
          label={t("fake.end", { ns: "sos" })}
          onPress={() => {
            stopSpeaking();
            router.replace("/(tabs)");
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <Screen
      title={t("fake.title", { ns: "sos" })}
      subtitle={t("fake.intro", { ns: "sos" })}
      showBack
    >
      <Card>
        <Input
          label={t("fake.caller", { ns: "sos" })}
          value={callerName}
          onChangeText={setCallerName}
          maxLength={30}
        />
        <ChipGroup
          value={PRESETS.find((p) => t(`fake.presets.${p}`, { ns: "sos" }) === callerName) ?? ""}
          onChange={(p) => setCallerName(t(`fake.presets.${p}`, { ns: "sos" }))}
          options={PRESETS.map((p) => ({
            value: p,
            label: t(`fake.presets.${p}`, { ns: "sos" }),
          }))}
        />
        <ChipGroup
          label={t("fake.when", { ns: "sos" })}
          value={delay}
          onChange={setDelay}
          options={DELAYS.map((d) => ({
            value: d,
            label: d === 0 ? t("fake.now", { ns: "sos" }) : t(`fake.in${d}`, { ns: "sos" }),
          }))}
        />

        {phase === "waiting" ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typo.h3, { color: colors.navy900, textAlign: "center" }]}>
              {t("fake.waiting", { ns: "sos", n: left })}
            </Text>
            <Button
              label={t("actions.cancel", { ns: "common" })}
              variant="outlined"
              onPress={() => setPhase("setup")}
            />
          </View>
        ) : (
          <Button
            label={t("fake.start", { ns: "sos" })}
            disabled={!callerName.trim()}
            onPress={() => {
              setLeft(delay);
              setPhase(delay > 0 ? "waiting" : "ringing");
            }}
          />
        )}
      </Card>
    </Screen>
  );
}

function RoundCallAction({
  bg,
  fg = colors.white,
  icon,
  label,
  onPress,
}: {
  bg: string;
  fg?: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={{ alignItems: "center", gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={[styles.roundBtn, { backgroundColor: bg }]}
      >
        <MaterialIcons name={icon} size={32} color={fg} />
      </Pressable>
      <Text style={{ color: colors.white, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  callScreen: {
    flex: 1,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 56,
    paddingHorizontal: spacing.xl,
  },
  callTop: {
    alignItems: "center",
    gap: spacing.md,
  },
  callMeta: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 16,
  },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.white,
    fontSize: 48,
    fontWeight: "600",
  },
  callerTitle: {
    color: colors.white,
    fontSize: 32,
    fontWeight: "600",
  },
  callTimer: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 20,
    fontVariant: ["tabular-nums"],
  },
  ringActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
  },
  inCallGrid: {
    flexDirection: "row",
    gap: spacing.xl,
  },
  roundBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});
