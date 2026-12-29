import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { portalApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { env } from "@/config/env";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { isStaffUser, useSession } from "@/stores/session";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function PortalOverviewScreen() {
  const { t } = useTranslation(["portal", "mobile", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const user = useSession((s) => s.user);
  const staff = isStaffUser(user);

  const query = useQuery({
    queryKey: ["portal", "overview"],
    queryFn: () => portalApi.overview(),
    enabled: staff,
    refetchInterval: 30_000,
  });

  if (!staff) {
    return (
      <Screen title={t("portalMobile.title", { ns: "mobile" })} showBack>
        <Notice
          kind="error"
          body={
            lang === "hi"
              ? "यह पोर्टल केवल अधिकृत अधिकारियों और एडमिन के लिए है।"
              : "This portal is restricted to authorized authorities and admins."
          }
          action={
            <Button
              label={t("actions.goHome", { ns: "common" })}
              onPress={() => router.replace("/(tabs)")}
            />
          }
        />
      </Screen>
    );
  }

  const ov = query.data;

  return (
    <Screen
      title={t("portalMobile.title", { ns: "mobile" })}
      subtitle={
        ov?.scope
          ? ov.scope.map((s) => pickLocalized(s, lang)).join(", ")
          : user?.authority?.title || user?.role
      }
      showBack
      rightAction={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("header.profile", { ns: "common" })}
          onPress={() => router.push("/(tabs)/profile")}
          style={styles.headerProfileBtn}
        >
          <MaterialIcons name="person" size={20} color={tc.white} />
        </Pressable>
      }
    >
      {/* Active SOS Alert Banner */}
      {(ov?.kpis.activeSos ?? 0) > 0 ? (
        <Notice
          kind="error"
          title={`${ov?.kpis.activeSos} ${lang === "hi" ? "सक्रिय SOS अलर्ट!" : "Active SOS alert(s)!"}`}
          action={
            <Button
              label={t("portalMobile.tabs.sos", { ns: "mobile" })}
              variant="danger"
              compact
              onPress={() => router.push("/portal/sos")}
            />
          }
        />
      ) : null}

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <KpiBox
          label={lang === "hi" ? "खुली शिकायतें" : "Open complaints"}
          value={String(ov?.kpis.openComplaints ?? "—")}
          color={tc.navy700}
        />
        <KpiBox
          label={lang === "hi" ? "सक्रिय SOS" : "Active SOS"}
          value={String(ov?.kpis.activeSos ?? "—")}
          color={tc.sos}
        />
        <KpiBox
          label={lang === "hi" ? "इस सप्ताह हल" : "Resolved (7d)"}
          value={String(ov?.kpis.resolvedThisWeek ?? "—")}
          color={tc.green700}
        />
        <KpiBox
          label={lang === "hi" ? "औसत समय (दिन)" : "Avg days"}
          value={ov?.kpis.avgResolutionDays != null ? String(ov.kpis.avgResolutionDays) : "—"}
          color={tc.saffron700}
        />
      </View>

      {/* Staff Module Navigation */}
      <Card>
        <View style={styles.navGrid}>
          <Button
            label={t("portalMobile.tabs.complaints", { ns: "mobile" })}
            compact
            onPress={() => router.push("/portal/complaints")}
            style={styles.navBtn}
          />
          <Button
            label={t("portalMobile.tabs.sos", { ns: "mobile" })}
            variant="danger"
            compact
            onPress={() => router.push("/portal/sos")}
            style={styles.navBtn}
          />
          <Button
            label={t("portalMobile.tabs.analytics", { ns: "mobile" })}
            variant="outlined"
            compact
            onPress={() => router.push("/portal/analytics")}
            style={styles.navBtn}
          />
          {user?.role === "admin" || env.useMocks ? (
            <Button
              label={t("portalMobile.tabs.soc", { ns: "mobile" })}
              variant="secondary"
              compact
              onPress={() => router.push("/portal/soc")}
              style={styles.navBtn}
            />
          ) : null}
          <Button
            label={t("portalMobile.tabs.aerospace", { ns: "mobile" })}
            variant="outlined"
            compact
            onPress={() => router.push("/portal/aerospace")}
            style={{ width: "100%" }}
          />
        </View>
      </Card>

      {/* Oldest waiting complaints */}
      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {lang === "hi" ? "तुरंत कार्यवाही हेतु शिकायतें" : "Oldest waiting complaints"}
        </Text>
        {(ov?.needsAction ?? []).length === 0 ? (
          <Text style={[typo.bodySmall, { color: tc.ink600 }]}>
            {lang === "hi" ? "कोई लंबित शिकायत नहीं।" : "No waiting complaints in scope."}
          </Text>
        ) : (
          (ov?.needsAction ?? []).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/portal/complaint/${item.id}`)}
              style={[styles.waitRow, { borderTopColor: tc.lineSoft }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typo.bodyStrong, { color: tc.navy900 }]}>
                  {item.complaintNo} · {item.category.replace(/_/g, " ")}
                </Text>
                <Text style={[typo.caption, { color: tc.ink600 }]}>
                  {pickLocalized(item.village, lang)} {item.landmark ? `· ${item.landmark}` : ""}
                </Text>
              </View>
              <StatusBadge tone="amber" label={`${item.ageDays}d`} />
            </Pressable>
          ))
        )}
      </Card>

      <Notice kind="info" body={t("portalMobile.desktopNote", { ns: "mobile" })} />
    </Screen>
  );
}

function KpiBox({ label, value, color }: { label: string; value: string; color: string }) {
  const typo = useScaledTypography();
  const tc = useThemeColors();
  return (
    <View style={[styles.kpiBox, { backgroundColor: tc.card, borderColor: tc.lineSoft }]}>
      <Text style={[typo.h1, { color }]}>{value}</Text>
      <Text style={[typo.caption, { color: tc.ink600 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  kpiBox: {
    width: "48%",
        borderWidth: 1,
        borderRadius: radii.md,
    padding: spacing.md,
    gap: 4,
  },
  navGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  navBtn: {
    width: "48%",
  },
  waitRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
        gap: spacing.sm,
  },
  headerProfileBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
