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
    <Screen title={t("privacy.title", { ns: "info", defaultValue: "Privacy & Data Safety" })} showBack>
      <Card>
        <Text style={[typo.body, { color: colors.ink900 }]}>
          {t("privacy.body", {
            ns: "info",
            defaultValue:
              "• Access tokens stay in memory only; refresh credentials use Android Keystore (expo-secure-store).\n• Phone numbers for blood donors and SOS/complaints remain masked and are revealed only through audited server requests.\n• Emergency calls and SMS open your phone's system apps with your confirmation — never sent silently.\n• Cyber Suraksha Centre never opens or fetches suspicious URLs automatically.\n• You can delete your account anytime from Profile.",
          })}
        </Text>
      </Card>
    </Screen>
  );
}
