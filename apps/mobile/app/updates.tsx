import { MaterialIcons } from "@expo/vector-icons";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Linking, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { useUpdateCentre } from "@/stores/updateCentre";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import {
  formatBytesMb,
  getInstalledAppVersion,
  isTrustedOfficialReleaseAssetUrl,
  isTrustedOfficialReleasePageUrl,
  OFFICIAL_RELEASES_PAGE,
} from "@/utils/githubUpdates";

export default function UpdateCentreScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const typo = useScaledTypography();
  const c = useThemeColors();

  const installed = getInstalledAppVersion();
  const checking = useUpdateCentre((s) => s.checking);
  const hydrated = useUpdateCentre((s) => s.hydrated);
  const includePrereleases = useUpdateCentre((s) => s.includePrereleases);
  const outcome = useUpdateCentre((s) => s.outcome);
  const hydrate = useUpdateCentre((s) => s.hydrate);
  const setIncludePrereleases = useUpdateCentre((s) => s.setIncludePrereleases);
  const checkNow = useUpdateCentre((s) => s.checkNow);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  const status = checking ? "checking" : outcome?.status ?? "idle";
  const release = outcome?.latestRelease ?? null;
  const hasTrustedApk = isTrustedOfficialReleaseAssetUrl(release?.apkUrl, ".apk");
  const hasTrustedChecksum = isTrustedOfficialReleaseAssetUrl(release?.checksumUrl, ".sha256");
  const releasePageUrl = isTrustedOfficialReleasePageUrl(release?.releaseUrl)
    ? release!.releaseUrl
    : OFFICIAL_RELEASES_PAGE;

  const badgeTone = {
    idle: "neutral" as const,
    checking: "navy" as const,
    update_available: "saffron" as const,
    up_to_date: "green" as const,
    no_releases: "neutral" as const,
    missing_asset: "amber" as const,
    rate_limited: "amber" as const,
    offline: "amber" as const,
    error: "red" as const,
  }[status];

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <Screen
      title={t("updates.title", { ns: "mobile" })}
      subtitle={t("updates.subtitle", { ns: "mobile" })}
      showBack
    >
      <Notice kind="info" body={t("updates.safetyNote", { ns: "mobile" })} />

      <Card>
        <View style={styles.rowBetween}>
          <Text style={[typo.h3, { color: c.navy900, flex: 1 }]}>
            {t("updates.installedTitle", { ns: "mobile" })}
          </Text>
          <StatusBadge tone={badgeTone} label={t(`updates.status.${status}`, { ns: "mobile" })} />
        </View>
        <Text style={[typo.bodyStrong, { color: c.ink900 }]}>
          {`v${installed.version}${installed.versionCode ? ` (${installed.versionCode})` : ""}`}
        </Text>
        <Text style={[typo.caption, { color: c.ink600 }]}>{installed.packageName}</Text>
        {outcome?.checkedAt ? (
          <Text style={[typo.caption, { color: c.ink500 }]}>
            {t("updates.lastChecked", {
              ns: "mobile",
              at: new Date(outcome.checkedAt).toLocaleString(),
            })}
          </Text>
        ) : null}

        <View style={styles.channelRow}>
          <Button
            label={
              includePrereleases
                ? t("updates.channelBetaOn", { ns: "mobile" })
                : t("updates.channelStableOnly", { ns: "mobile" })
            }
            variant="outlined"
            compact
            onPress={() => setIncludePrereleases(!includePrereleases)}
            style={{ flex: 1 }}
          />
        </View>

        <Button
          label={
            checking
              ? t("updates.checkingBtn", { ns: "mobile" })
              : t("updates.checkBtn", { ns: "mobile" })
          }
          loading={checking}
          icon={<MaterialIcons name="system-update" size={20} color={c.white} />}
          onPress={() => checkNow()}
        />
      </Card>

      {checking ? (
        <Card style={{ alignItems: "center", paddingVertical: spacing.xl }}>
          <ActivityIndicator color={c.navy700} size="large" />
          <Text style={[typo.bodySmall, { color: c.ink600 }]}>
            {t("updates.checkingBtn", { ns: "mobile" })}
          </Text>
        </Card>
      ) : null}

      {status === "offline" ? (
        <Notice kind="warning" body={t("updates.offlineNotice", { ns: "mobile" })} />
      ) : null}

      {status === "rate_limited" ? (
        <Notice
          kind="warning"
          body={t("updates.rateLimitedNotice", {
            ns: "mobile",
            reset: outcome?.rateLimitResetAt
              ? new Date(outcome.rateLimitResetAt).toLocaleTimeString()
              : "—",
          })}
        />
      ) : null}

      {status === "no_releases" ? (
        <Notice kind="info" body={t("updates.noReleasesNotice", { ns: "mobile" })} />
      ) : null}

      {status === "missing_asset" ? (
        <Notice kind="warning" body={t("updates.missingAssetNotice", { ns: "mobile" })} />
      ) : null}

      {status === "error" ? (
        <Notice
          kind="error"
          body={
            outcome?.errorMessage
              ? `${t("updates.errorNotice", { ns: "mobile" })} (${outcome.errorMessage})`
              : t("updates.errorNotice", { ns: "mobile" })
          }
        />
      ) : null}

      {release ? (
        <Card>
          <View style={styles.rowBetween}>
            <Text style={[typo.h3, { color: c.navy900, flex: 1 }]}>
              {t("updates.latestTitle", { ns: "mobile" })}: {release.tagName}
            </Text>
            <StatusBadge
              tone={release.prerelease ? "saffron" : "green"}
              label={
                release.prerelease
                  ? t("updates.betaBadge", { ns: "mobile" })
                  : t("updates.stableBadge", { ns: "mobile" })
              }
            />
          </View>
          {release.publishedAt ? (
            <Text style={[typo.caption, { color: c.ink600 }]}>
              {new Date(release.publishedAt).toLocaleDateString()}
            </Text>
          ) : null}
          {release.notes ? (
            <Text style={[typo.bodySmall, { color: c.ink900 }]}>{release.notes}</Text>
          ) : null}

          {hasTrustedApk ? (
            <Button
              label={`${t("updates.downloadBtn", { ns: "mobile" })}${
                formatBytesMb(release.apkSizeBytes) ? ` (${formatBytesMb(release.apkSizeBytes)})` : ""
              }`}
              variant="secondary"
              icon={<MaterialIcons name="download" size={20} color={c.white} />}
              onPress={() => openUrl(release.apkUrl!)}
            />
          ) : null}

          {hasTrustedChecksum ? (
            <Button
              label={t("updates.checksumBtn", { ns: "mobile" })}
              variant="outlined"
              compact
              onPress={() => openUrl(release.checksumUrl!)}
            />
          ) : null}

          <Text style={[typo.caption, { color: c.ink600 }]}>
            {t("updates.verifyHint", { ns: "mobile" })}
          </Text>
        </Card>
      ) : null}

      <Card>
        <Text style={[typo.bodySmall, { color: c.ink600 }]}>
          {t("updates.repoNote", { ns: "mobile" })}
        </Text>
        <Button
          label={t("updates.openRepoBtn", { ns: "mobile" })}
          variant="outlined"
          compact
          icon={<MaterialIcons name="open-in-new" size={18} color={c.navy700} />}
          onPress={() => openUrl(releasePageUrl)}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  channelRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
