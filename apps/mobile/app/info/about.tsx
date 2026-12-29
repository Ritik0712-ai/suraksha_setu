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
    <Screen title={t("about.title", { ns: "info", defaultValue: "About Suraksha Setu" })} showBack>
      <Notice kind="warning" body={t("footer.disclaimer", { ns: "common" })} />
      <Card>
        <Text style={[typo.body, { color: colors.ink900 }]}>
          {t("about.body", {
            ns: "info",
            defaultValue:
              "Suraksha Setu (सुरक्षा सेतु) is a bilingual Hindi/English rural safety and civic-service platform developed as a VIT Bhopal EPICS community-service project for the Mahodiya pilot village in Sehore district, Madhya Pradesh.",
          })}
        </Text>
      </Card>
    </Screen>
  );
}
