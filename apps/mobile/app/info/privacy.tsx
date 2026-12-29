import React from "react";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";
import { Card } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { colors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function PrivacyScreen() {
  const { t } = useTranslation(["info", "common"]);
  const typo = useScaledTypography();

  return (
    <Screen title={t("privacy.title", { ns: "info" })} showBack>
      <Card>
        <Text style={[typo.body, { color: colors.ink900 }]}>
          {`${t("privacy.intro", { ns: "info" })}\n\n• ${t("privacy.collect1", { ns: "info" })}\n• ${t("privacy.collect2", { ns: "info" })}\n• ${t("privacy.collect3", { ns: "info" })}\n• ${t("privacy.collect4", { ns: "info" })}\n\n• ${t("privacy.see1", { ns: "info" })}\n• ${t("privacy.see2", { ns: "info" })}\n• ${t("privacy.see3", { ns: "info" })}\n\n${t("privacy.deleteBody", { ns: "info" })}`}
        </Text>
      </Card>
    </Screen>
  );
}
