import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { useSession } from "@/stores/session";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openSmsIntent } from "@/utils/device";

export default function SosDoneScreen() {
  const { t } = useTranslation(["sos", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const user = useSession((s) => s.user);
  const { recipients } = useLocalSearchParams<{ recipients?: string }>();

  const phones = (recipients ?? "").split(",").filter(Boolean);
  const safeBody = t("done.safeSms", { ns: "sos", name: user?.name ?? "" });

  return (
    <Screen title={t("done.title", { ns: "sos" })}>
      <Card>
        <View style={styles.center}>
          <MaterialIcons name="check-circle" size={64} color={c.green700} />
          <Text style={[typo.h2, { color: c.green700, textAlign: "center" }]}>
            {t("done.title", { ns: "sos" })}
          </Text>
          <Text style={[typo.body, { color: c.ink600, textAlign: "center" }]}>
            {t("done.tellContacts", { ns: "sos" })}
          </Text>
        </View>

        {phones.length > 0 ? (
          <Button
            label={t("done.sendSms", { ns: "sos" })}
            variant="secondary"
            onPress={() => openSmsIntent(phones, safeBody)}
          />
        ) : null}

        <Button
          label={t("actions.goHome", { ns: "common" })}
          onPress={() => router.replace("/(tabs)")}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
