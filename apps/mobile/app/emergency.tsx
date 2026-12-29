import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { emergencyApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { NativeOsmMap } from "@/components/NativeOsmMap";
import { Screen } from "@/components/Screen";
import { HELPLINES, MAHODIYA_CENTROID, type ServiceType } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer, openGoogleMapsDirections } from "@/utils/device";
import { captureLocation, formatDistance, type GeoFix } from "@/utils/geo";

const SERVICE_TABS: Array<{ value: ServiceType; labelEn: string; labelHi: string }> = [
  { value: "hospital", labelEn: "Hospital / PHC", labelHi: "अस्पताल / PHC" },
  { value: "police", labelEn: "Police", labelHi: "पुलिस" },
  { value: "ambulance", labelEn: "Ambulance", labelHi: "एम्बुलेंस" },
  { value: "blood_bank", labelEn: "Blood bank", labelHi: "ब्लड बैंक" },
  { value: "pharmacy", labelEn: "Pharmacy", labelHi: "दवाखाना" },
  { value: "fire", labelEn: "Fire", labelHi: "दमकल" },
];

export default function EmergencyScreen() {
  const { t } = useTranslation(["emergency", "common", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const [serviceType, setServiceType] = useState<ServiceType>("hospital");
  const [fix, setFix] = useState<GeoFix | null>(null);
  const [showMap, setShowMap] = useState(false);

  const refreshGps = async (skipRationale = true) => {
    const pos = await captureLocation({ skipRationale, timeoutMs: 6000 });
    setFix(pos);
  };

  useEffect(() => {
    refreshGps(true);
  }, []);

  const nearbyQuery = useQuery({
    queryKey: ["emergency", "nearby", serviceType, fix?.lat, fix?.lng],
    queryFn: () =>
      emergencyApi.nearby({
        type: serviceType,
        lat: fix?.lat ?? MAHODIYA_CENTROID.lat,
        lng: fix?.lng ?? MAHODIYA_CENTROID.lng,
        radiusKm: 25,
      }),
  });

  const services = nearbyQuery.data?.services ?? [];
  const center = fix ?? {
    ...MAHODIYA_CENTROID,
    accuracyM: null,
    source: "village" as const,
    approximate: true,
    permissionDenied: false,
    timestampMs: Date.now(),
  };

  return (
    <Screen
      title={t("modules.emergency", { ns: "common" })}
      subtitle={t("helplines.title", { ns: "common" })}
      showBack
    >
      {/* Works 100% Offline: National & MP Emergency Helplines from shared/constants.json */}
      <Card>
        <Text style={[typo.h3, { color: c.sosText }]}>
          {t("helplines.title", { ns: "common" })}
        </Text>
        <View style={styles.helplineGrid}>
          {HELPLINES.map((h) => (
            <Pressable
              key={h.number}
              accessibilityRole="button"
              accessibilityLabel={`${h.name[lang]} ${h.number}`}
              onPress={() => openDialer(h.number)}
              style={({ pressed }) => [
                styles.helplineTile,
                { borderColor: c.sos, backgroundColor: c.sos50 },
                pressed ? { opacity: 0.85 } : null,
              ]}
            >
              <View style={styles.helplineTop}>
                <MaterialIcons name="call" size={18} color={c.sosText} />
                <Text style={[typo.h2, { color: c.sosText }]}>{h.number}</Text>
              </View>
              <Text style={[typo.caption, { color: c.ink900 }]} numberOfLines={2}>
                {h.name[lang]}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.actionRow}>
          <Button
            label={t("practice.shortBtn", { ns: "mobile" })}
            variant="outlined"
            compact
            icon={<MaterialIcons name="science" size={18} color={c.navy700} />}
            onPress={() => router.push("/sos/practice")}
            style={{ flex: 1 }}
          />
          <Button
            label={t("guides.shortBtn", { ns: "mobile" })}
            variant="outlined"
            compact
            icon={<MaterialIcons name="menu-book" size={18} color={c.navy700} />}
            onPress={() => router.push("/safety-guides" as never)}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {/* GNSS Navigation Quality & Nearby Services */}
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[typo.h3, { color: c.navy900, flex: 1 }]}>
            {t("nearby", { ns: "emergency" })}
          </Text>
          <Button
            label={showMap ? (lang === "hi" ? "सूची" : "List") : lang === "hi" ? "मैप" : "Map"}
            variant="outlined"
            compact
            onPress={() => setShowMap((v) => !v)}
          />
        </View>

        <View style={styles.gnssRow}>
          <StatusBadge
            tone={center.source === "gps" && !center.approximate ? "green" : "amber"}
            label={
              center.source === "gps" && center.accuracyM !== null
                ? center.approximate
                  ? t("gnss.approximate", { ns: "mobile", m: center.accuracyM })
                  : t("gnss.precise", { ns: "mobile", m: center.accuracyM })
                : t("gnss.villageFallback", { ns: "mobile" })
            }
          />
          <Pressable
            onPress={() => refreshGps(false)}
            style={[styles.refreshBtn, { backgroundColor: c.navy100 }]}
          >
            <MaterialIcons name="my-location" size={20} color={c.navy700} />
          </Pressable>
        </View>

        <ChipGroup
          value={serviceType}
          onChange={setServiceType}
          options={SERVICE_TABS.map((item) => ({
            value: item.value,
            label: lang === "hi" ? item.labelHi : item.labelEn,
          }))}
        />

        {showMap ? (
          <NativeOsmMap
            center={{ lat: center.lat, lng: center.lng }}
            accuracyM={center.accuracyM}
            markers={services.map((s) => ({
              id: s.id,
              lat: s.lat,
              lng: s.lng,
              label: pickLocalized(s.name, lang),
              color: s.type === "police" ? c.navy700 : c.green700,
            }))}
            zoom={13}
            height={240}
          />
        ) : null}

        {nearbyQuery.isError ? (
          <Notice kind="warning" body={t("states.networkError", { ns: "common" })} />
        ) : services.length === 0 && !nearbyQuery.isLoading ? (
          <Notice
            kind="info"
            body={t("empty", {
              ns: "emergency",
              type: t(`types.${serviceType}`, { ns: "emergency" }),
            })}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {services.map((srv) => (
              <View
                key={srv.id}
                style={[styles.serviceItem, { borderColor: c.lineSoft, backgroundColor: c.canvas }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[typo.bodyStrong, { color: c.navy900, flex: 1 }]}>
                    {pickLocalized(srv.name, lang)}
                  </Text>
                  {srv.distanceM !== null ? (
                    <StatusBadge tone="navy" label={formatDistance(srv.distanceM, lang)} />
                  ) : null}
                </View>
                <Text style={[typo.bodySmall, { color: c.ink600 }]}>
                  {pickLocalized(srv.address, lang)}
                </Text>
                <View style={styles.badgeRow}>
                  {srv.is24x7 ? <StatusBadge tone="green" label="24×7" /> : null}
                  {srv.source === "curated" && srv.verifiedAt ? (
                    <StatusBadge tone="navy" label={lang === "hi" ? "सत्यापित" : "Verified"} />
                  ) : null}
                </View>
                <View style={styles.actionRow}>
                  {srv.phones[0] ? (
                    <Button
                      label={t("actions.call", { ns: "common", number: srv.phones[0] })}
                      compact
                      onPress={() => openDialer(srv.phones[0])}
                      style={{ flex: 1 }}
                    />
                  ) : null}
                  <Button
                    label={lang === "hi" ? "रास्ता देखें" : "Directions"}
                    variant="outlined"
                    compact
                    onPress={() =>
                      openGoogleMapsDirections(srv.lat, srv.lng, pickLocalized(srv.name, lang))
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  helplineGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  helplineTile: {
    width: "48%",
    minHeight: 74,
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    justifyContent: "space-between",
  },
  helplineTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  gnssRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceItem: {
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
