import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { notificationsApi, schemesApi, sosApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { pickLocalized } from "@/i18n";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { usePreferences } from "@/stores/preferences";
import { isSignedInStatus, isStaffUser, useSession } from "@/stores/session";
import { radii, spacing, touchTargets, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

interface TileDef {
  route: string;
  labelKey: string;
  ns?: "common" | "mobile";
  icon: keyof typeof MaterialIcons.glyphMap;
  tint: "navy" | "saffron" | "red" | "green";
  requiresAuth?: boolean;
}

export default function HomeScreen() {
  const { t } = useTranslation(["home", "common", "sos", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const reminderSnoozedUntil = usePreferences((s) => s.reminderSnoozedUntil);
  const snoozeReminders = usePreferences((s) => s.snoozeReminders);

  const status = useSession((s) => s.status);
  const user = useSession((s) => s.user);
  const signedIn = isSignedInStatus(status);
  const isCitizen = status === "authed" && user?.role === "citizen";
  const staff = isStaffUser(user);
  const pendingDrafts = useOfflineQueue((s) => s.drafts);

  const openSosQuery = useQuery({
    queryKey: ["sos", "mine", "open"],
    queryFn: () => sosApi.mine({ open: 1 }),
    enabled: isCitizen,
  });
  const openSos = openSosQuery.data?.[0];

  const savedSchemesQuery = useQuery({
    queryKey: ["schemes", "saved"],
    queryFn: () => schemesApi.saved(),
    enabled: isCitizen,
  });

  const notifQuery = useQuery({
    queryKey: ["notifications", "badge"],
    queryFn: () => notificationsApi.list({ page: 1 }),
    enabled: status === "authed",
  });
  const unreadCount = notifQuery.data?.unread ?? 0;

  const missingDocScheme = (savedSchemesQuery.data ?? []).find(
    (s) => s.missingDocuments.length > 0,
  );
  const showReminder =
    Boolean(missingDocScheme) &&
    (!reminderSnoozedUntil || Date.now() > reminderSnoozedUntil);

  const firstName = user?.name?.split(/\s+/)[0] ?? "";

  const tiles: TileDef[] = [
    {
      route: "/complaints/new",
      labelKey: "modules.report",
      icon: "photo-camera",
      tint: "navy",
      requiresAuth: true,
    },
    ...(signedIn
      ? [
          {
            route: "/complaints",
            labelKey: "modules.myComplaints",
            icon: "assignment" as const,
            tint: "navy" as const,
          },
        ]
      : []),
    { route: "/(tabs)/schemes", labelKey: "modules.schemes", icon: "volunteer-activism", tint: "saffron" },
    { route: "/schemes/check", labelKey: "modules.check", icon: "fact-check", tint: "saffron" },
    { route: "/emergency", labelKey: "modules.emergency", icon: "local-hospital", tint: "navy" },
    {
      route: "/cyber",
      labelKey: "cyber.title",
      ns: "mobile",
      icon: "verified-user",
      tint: "green",
    },
    {
      route: "/safety-guides",
      labelKey: "guides.shortBtn",
      ns: "mobile",
      icon: "menu-book",
      tint: "green",
    },
    {
      route: "/sos/practice",
      labelKey: "practice.shortBtn",
      ns: "mobile",
      icon: "science",
      tint: "saffron",
    },
    {
      route: "/blood",
      labelKey: "modules.blood",
      icon: "bloodtype",
      tint: "red",
      requiresAuth: true,
    },
    {
      route: "/(tabs)/sahayak",
      labelKey: "modules.sahayak",
      icon: "chat",
      tint: "navy",
      requiresAuth: true,
    },
    { route: "/fake-call", labelKey: "modules.fakeCall", icon: "call", tint: "navy" },
  ];

  const openTile = (tile: TileDef) => {
    if (tile.requiresAuth && !signedIn) {
      router.push({ pathname: "/auth/login", params: { next: tile.route } });
      return;
    }
    router.push(tile.route as never);
  };

  return (
    <Screen
      rightAction={
        status === "authed" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("header.notifications", { ns: "common" })}
            onPress={() => router.push("/notifications")}
            style={styles.bellBtn}
          >
            <MaterialIcons name="notifications" size={22} color={c.white} />
            {unreadCount > 0 ? (
              <View style={[styles.badgeDot, { backgroundColor: c.saffron500 }]}>
                <Text style={[styles.badgeText, { color: c.white }]}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : undefined
      }
    >
      {/* Greeting + Guest Register / Login */}
      <View style={styles.greetingBlock}>
        <Text style={[typo.h1, { color: c.navy900 }]}>
          {signedIn
            ? t("greetingName", { ns: "home", name: firstName })
            : t("greeting", { ns: "home" })}
        </Text>
        <Text style={[typo.bodySmall, { color: c.ink600 }]}>
          {t("tagline", { ns: "common" })}
        </Text>

        {!signedIn && status !== "loading" ? (
          <View style={styles.guestCta}>
            <Text style={[typo.bodySmall, { color: c.ink900 }]}>
              {t("account.text", { ns: "home" })}
            </Text>
            <View style={styles.rowBtns}>
              <Button
                label={t("actions.register", { ns: "common" })}
                onPress={() => router.push("/auth/register")}
                style={{ flex: 1 }}
              />
              <Button
                label={t("actions.logIn", { ns: "common" })}
                variant="outlined"
                onPress={() => router.push("/auth/login")}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}
      </View>

      {/* Staff Portal Shortcut */}
      {staff ? (
        <Notice
          kind="info"
          title={t("portalMobile.title", { ns: "mobile" })}
          action={
            <Button
              label={t("portalMobile.tabs.overview", { ns: "mobile" })}
              compact
              onPress={() => router.push("/portal")}
            />
          }
        />
      ) : null}

      {/* Active SOS Alert Banner */}
      {openSos ? (
        <Notice
          kind="error"
          title={t("banner.title", { ns: "sos" })}
          action={
            <Button
              label={t("banner.open", { ns: "sos" })}
              variant="danger"
              compact
              onPress={() => router.push(`/sos/${openSos.id}`)}
            />
          }
        />
      ) : null}

      {/* Missing Emergency Contacts Prompt */}
      {signedIn && user?.role === "citizen" && user.emergencyContactCount === 0 ? (
        <Notice
          kind="warning"
          title={t("setup.title", { ns: "home" })}
          action={
            <Button
              label={t("setup.button", { ns: "home" })}
              compact
              onPress={() => router.push("/contacts")}
            />
          }
        />
      ) : null}

      {/* Offline Drafts Queue Indicator */}
      {pendingDrafts.length > 0 ? (
        <Notice
          kind="warning"
          title={`${t("offlineQueue.title", { ns: "mobile" })} (${pendingDrafts.length})`}
          body={t("offlineQueue.subtitle", { ns: "mobile" })}
          action={
            <Button
              label={t("modules.myComplaints", { ns: "common" })}
              variant="outlined"
              compact
              onPress={() => router.push("/complaints")}
            />
          }
        />
      ) : null}

      {/* Big Red SOS Card — Most Prominent Element Above the Fold (docs/04 §5.3) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t("sosCard.title", { ns: "home" })} - ${t("sosCard.button", { ns: "home" })}`}
        onPress={() => router.push("/sos")}
        style={({ pressed }) => [
          styles.sosCard,
          { backgroundColor: c.sos },
          pressed ? { opacity: 0.9 } : null,
        ]}
      >
        <View style={[styles.sosCircle, { borderColor: c.white }]}>
          <Text style={[styles.sosCircleText, { color: c.white }]}>SOS</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typo.h2, { color: c.white }]}>
            {t("sosCard.title", { ns: "home" })}
          </Text>
          <Text style={[typo.bodyStrong, { color: c.white }]}>
            {t("sosCard.button", { ns: "home" })}
          </Text>
          <Text style={[typo.bodySmall, { color: "rgba(255,255,255,0.92)" }]}>
            {t("sosCard.hint", { ns: "home" })}
          </Text>
        </View>
      </Pressable>

      {/* 2-Column Accessible Service Module Grid */}
      <View style={styles.grid}>
        {tiles.map((tile) => {
          const tintPalette = {
            navy: { bg: c.navy100, fg: c.navy700 },
            saffron: { bg: c.saffron50, fg: c.saffron700 },
            red: { bg: c.sos50, fg: c.sosText },
            green: { bg: c.green50, fg: c.green700 },
          }[tile.tint];

          const label = t(tile.labelKey, { ns: tile.ns ?? "common" });

          return (
            <Pressable
              key={tile.route}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => openTile(tile)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: c.card, borderColor: c.lineSoft },
                pressed ? { opacity: 0.85 } : null,
              ]}
            >
              <View style={[styles.tileIconWrap, { backgroundColor: tintPalette.bg }]}>
                <MaterialIcons name={tile.icon} size={28} color={tintPalette.fg} />
              </View>
              <Text style={[typo.bodyStrong, { color: c.ink900 }]} numberOfLines={2}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Scheme Document Reminder Card */}
      {showReminder && missingDocScheme ? (
        <Card>
          <Text style={[typo.bodyStrong, { color: c.navy900 }]}>
            {t("reminders.title", { ns: "home" })}
          </Text>
          <Text style={[typo.body, { color: c.ink900 }]}>
            {pickLocalized(missingDocScheme.name, lang)}
          </Text>
          <Text style={[typo.bodySmall, { color: c.ink600 }]}>
            {t("reminders.ready", {
              ns: "home",
              ready: missingDocScheme.documentsReady,
              total: missingDocScheme.documentsTotal,
            })}
          </Text>
          <Text style={[typo.bodySmall, { color: c.saffron700 }]}>
            {t("reminders.need", {
              ns: "home",
              list: missingDocScheme.missingDocuments
                .map((d) => pickLocalized(d.label, lang))
                .join(", "),
            })}
          </Text>
          <View style={styles.rowBtns}>
            <Button
              label={t("reminders.tick", { ns: "home" })}
              compact
              onPress={() => router.push(`/schemes/${missingDocScheme.slug}`)}
              style={{ flex: 1 }}
            />
            <Button
              label={t("reminders.later", { ns: "home" })}
              variant="outlined"
              compact
              onPress={() => snoozeReminders(7)}
            />
          </View>
        </Card>
      ) : null}

      {/* How to use + Info Footer */}
      <View style={styles.footerBlock}>
        <Button
          label={t("howToUse", { ns: "home" })}
          variant="ghost"
          compact
          icon={<MaterialIcons name="help-outline" size={20} color={c.navy700} />}
          onPress={() => router.push("/tour")}
        />
        <View style={styles.infoLinks}>
          <Pressable onPress={() => router.push("/info/about")} style={styles.infoLinkBtn}>
            <Text style={[typo.caption, { color: c.navy700, textDecorationLine: "underline" }]}>
              {t("footer.about", { ns: "common" })}
            </Text>
          </Pressable>
          <Pressable onPress={() => router.push("/info/privacy")} style={styles.infoLinkBtn}>
            <Text style={[typo.caption, { color: c.navy700, textDecorationLine: "underline" }]}>
              {t("footer.privacy", { ns: "common" })}
            </Text>
          </Pressable>
        </View>
        <Text style={[typo.caption, { color: c.ink500, textAlign: "center" }]}>
          {t("footer.disclaimer", { ns: "common" })}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greetingBlock: {
    gap: 6,
  },
  guestCta: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  bellBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badgeDot: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  sosCard: {
    minHeight: touchTargets.sosCard,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    elevation: 3,
  },
  sosCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 3.5,
    alignItems: "center",
    justifyContent: "center",
  },
  sosCircleText: {
    fontSize: 22,
    fontWeight: "800",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  tile: {
    width: "47.8%",
    minHeight: 118,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  tileIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  footerBlock: {
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  infoLinks: {
    flexDirection: "row",
    gap: spacing.xl,
  },
  infoLinkBtn: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
});
