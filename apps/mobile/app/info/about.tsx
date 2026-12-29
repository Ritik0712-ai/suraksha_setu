import React from "react";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";
import { Card, Notice } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { colors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function AboutScreen() {
  const { t } = useTranslation(["info", "common"]);
  const typo = useScaledTypography();

  return (
    <Screen title={t("about.title", { ns: "info" })} showBack>
      <Notice kind="warning" body={t("about.notGov", { ns: "info" })} />
      <Card>
        <Text style={[typo.body, { color: colors.ink900 }]}>
          {`${t("about.what", { ns: "info" })}\n\n${t("about.pilot", { ns: "info" })} ${t("about.project", { ns: "info" })}\n\n${t("about.helplines", { ns: "info" })}`}
        </Text>
      </Card>
    </Screen>
  );
}
