import { useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";
import { Button } from "@/components/Button";
import { Card, Notice } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { getInstalledAppVersion } from "@/utils/githubUpdates";

export default function AboutScreen() {
  const { t } = useTranslation(["info", "common", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const installed = getInstalledAppVersion();

  return (
    <Screen title={t("about.title", { ns: "info" })} showBack>
      <Notice kind="warning" body={t("about.notGov", { ns: "info" })} />
      <Card>
        <Text style={[typo.body, { color: c.ink900 }]}>
          {`${t("about.what", { ns: "info" })}\n\n${t("about.pilot", { ns: "info" })} ${t("about.project", { ns: "info" })}\n\n${t("about.helplines", { ns: "info" })}`}
        </Text>
        <Text style={[typo.caption, { color: c.ink600 }]}>
          {`v${installed.version}${installed.versionCode ? ` (${installed.versionCode})` : ""} · ${installed.packageName}`}
        </Text>
      </Card>
      <Card>
        <Button
          label={t("updates.title", { ns: "mobile" })}
          variant="outlined"
          compact
          onPress={() => router.push("/updates" as never)}
        />
        <Button
          label={t("privacyCentre.title", { ns: "mobile" })}
          variant="ghost"
          compact
          onPress={() => router.push("/info/privacy")}
        />
      </Card>
    </Screen>
  );
}
