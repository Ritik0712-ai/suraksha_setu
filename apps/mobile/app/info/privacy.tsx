import { MaterialIcons } from "@expo/vector-icons";
import { Camera } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, AppState, Linking, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import {
  clearSafeCaches,
  formatStorageBytes,
  inspectLocalStorageSummary,
  type LocalStorageSummary,
} from "@/utils/safeCache";

type PermState = "granted" | "denied" | "undetermined" | "unknown";

function mapStatus(s?: string): PermState {
  if (s === "granted") return "granted";
  if (s === "denied") return "denied";
  if (s === "undetermined") return "undetermined";
  return "unknown";
}

export default function PrivacyCentreScreen() {
  const { t } = useTranslation(["info", "common", "mobile"]);
  const router = useRouter();
  const queryClient = useQueryClient();
  const typo = useScaledTypography();
  const c = useThemeColors();

  const [cameraPerm, setCameraPerm] = useState<PermState>("unknown");
  const [locationPerm, setLocationPerm] = useState<PermState>("unknown");
  const [galleryPerm, setGalleryPerm] = useState<PermState>("unknown");
  const [summary, setSummary] = useState<LocalStorageSummary | null>(null);
  const [clearing, setClearing] = useState(false);

  const refreshAll = useCallback(async () => {
    try {
      const [cam, loc, gal] = await Promise.all([
        Camera.getCameraPermissionsAsync().catch(() => null),
        Location.getForegroundPermissionsAsync().catch(() => null),
        ImagePicker.getMediaLibraryPermissionsAsync().catch(() => null),
      ]);
      setCameraPerm(mapStatus(cam?.status));
      setLocationPerm(mapStatus(loc?.status));
      setGalleryPerm(mapStatus(gal?.status));
    } catch {
      // Leave statuses as unknown
    }
    const localSummary = await inspectLocalStorageSummary();
    setSummary(localSummary);
  }, []);

  useEffect(() => {
    refreshAll();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshAll();
    });
    return () => sub.remove();
  }, [refreshAll]);

  const badgeFor = (state: PermState) => {
    if (state === "granted") return { tone: "green" as const, label: t("privacyCentre.permGranted", { ns: "mobile" }) };
    if (state === "denied") return { tone: "amber" as const, label: t("privacyCentre.permDenied", { ns: "mobile" }) };
    if (state === "undetermined") return { tone: "neutral" as const, label: t("privacyCentre.permNotAsked", { ns: "mobile" }) };
    return { tone: "neutral" as const, label: t("privacyCentre.permUnknown", { ns: "mobile" }) };
  };

  const handleClearCaches = () => {
    Alert.alert(
      t("privacyCentre.clearConfirmTitle", { ns: "mobile" }),
      t("privacyCentre.clearConfirmBody", { ns: "mobile" }),
      [
        { text: t("actions.cancel", { ns: "common" }), style: "cancel" },
        {
          text: t("privacyCentre.clearBtn", { ns: "mobile" }),
          onPress: async () => {
            setClearing(true);
            try {
              await clearSafeCaches(queryClient);
              await refreshAll();
              showToast(t("privacyCentre.clearedToast", { ns: "mobile" }), "success");
            } finally {
              setClearing(false);
            }
          },
        },
      ],
    );
  };

  const permRows: Array<{
    key: string;
    icon: keyof typeof MaterialIcons.glyphMap;
    title: string;
    desc: string;
    state: PermState;
  }> = [
    {
      key: "camera",
      icon: "photo-camera",
      title: t("privacyCentre.perms.cameraTitle", { ns: "mobile" }),
      desc: t("privacyCentre.perms.cameraDesc", { ns: "mobile" }),
      state: cameraPerm,
    },
    {
      key: "location",
      icon: "location-on",
      title: t("privacyCentre.perms.locationTitle", { ns: "mobile" }),
      desc: t("privacyCentre.perms.locationDesc", { ns: "mobile" }),
      state: locationPerm,
    },
    {
      key: "gallery",
      icon: "photo-library",
      title: t("privacyCentre.perms.galleryTitle", { ns: "mobile" }),
      desc: t("privacyCentre.perms.galleryDesc", { ns: "mobile" }),
      state: galleryPerm,
    },
  ];

  return (
    <Screen
      title={t("privacyCentre.title", { ns: "mobile" })}
      subtitle={t("privacyCentre.subtitle", { ns: "mobile" })}
      showBack
    >
      {/* Live Permissions */}
      <Card>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {t("privacyCentre.permissionsTitle", { ns: "mobile" })}
        </Text>
        {permRows.map((row) => {
          const b = badgeFor(row.state);
          return (
            <View key={row.key} style={[styles.permRow, { borderTopColor: c.lineSoft }]}>
              <MaterialIcons name={row.icon} size={22} color={c.navy700} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typo.bodyStrong, { color: c.ink900 }]}>{row.title}</Text>
                <Text style={[typo.caption, { color: c.ink600 }]}>{row.desc}</Text>
              </View>
              <StatusBadge tone={b.tone} label={b.label} />
            </View>
          );
        })}

        <Button
          label={t("permissions.openSettings", { ns: "mobile" })}
          variant="outlined"
          compact
          icon={<MaterialIcons name="settings" size={18} color={c.navy700} />}
          onPress={() => Linking.openSettings().catch(() => {})}
        />

        <Notice
          kind="info"
          title={t("privacyCentre.neverRequestedTitle", { ns: "mobile" })}
          body={t("privacyCentre.neverRequestedBody", { ns: "mobile" })}
        />
      </Card>

      {/* Local Storage & Retention */}
      <Card>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {t("privacyCentre.storageTitle", { ns: "mobile" })}
        </Text>
        <Text style={[typo.bodySmall, { color: c.ink900 }]}>
          {t("privacyCentre.storageBody", { ns: "mobile" })}
        </Text>
      </Card>

      {/* Safe Cache Management */}
      <Card>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {t("privacyCentre.cacheTitle", { ns: "mobile" })}
        </Text>
        <Text style={[typo.bodySmall, { color: c.ink600 }]}>
          {t("privacyCentre.cacheDesc", { ns: "mobile" })}
        </Text>

        {summary ? (
          <View style={styles.statsBlock}>
            <Text style={[typo.bodySmall, { color: c.ink900 }]}>
              {t("privacyCentre.cacheSize", {
                ns: "mobile",
                size: formatStorageBytes(summary.safeCacheBytes),
                count: summary.safeCacheKeyCount,
              })}
            </Text>
            <Text style={[typo.caption, { color: c.green700 }]}>
              {t("privacyCentre.protectedSummary", {
                ns: "mobile",
                complaints: summary.pendingComplaintsCount,
                sos: summary.hasPendingSos ? t("privacyCentre.yes", { ns: "mobile" }) : t("privacyCentre.no", { ns: "mobile" }),
                session: summary.isSignedIn ? t("privacyCentre.yes", { ns: "mobile" }) : t("privacyCentre.no", { ns: "mobile" }),
              })}
            </Text>
          </View>
        ) : null}

        <Button
          label={t("privacyCentre.clearBtn", { ns: "mobile" })}
          variant="outlined"
          loading={clearing}
          compact
          icon={<MaterialIcons name="cleaning-services" size={18} color={c.navy700} />}
          onPress={handleClearCaches}
        />

        <Button
          label={t("privacyCentre.accountControlsBtn", { ns: "mobile" })}
          variant="ghost"
          compact
          onPress={() => router.push("/(tabs)/profile")}
        />
      </Card>

      {/* Existing Server Privacy Policy Summary */}
      <Card>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {t("privacy.title", { ns: "info" })}
        </Text>
        <Text style={[typo.body, { color: c.ink900 }]}>
          {`${t("privacy.intro", { ns: "info" })}\n\n• ${t("privacy.collect1", { ns: "info" })}\n• ${t("privacy.collect2", { ns: "info" })}\n• ${t("privacy.collect3", { ns: "info" })}\n• ${t("privacy.collect4", { ns: "info" })}\n\n• ${t("privacy.see1", { ns: "info" })}\n• ${t("privacy.see2", { ns: "info" })}\n• ${t("privacy.see3", { ns: "info" })}\n\n${t("privacy.deleteBody", { ns: "info" })}`}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  permRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  statsBlock: {
    gap: 4,
    paddingVertical: spacing.xs,
  },
});
