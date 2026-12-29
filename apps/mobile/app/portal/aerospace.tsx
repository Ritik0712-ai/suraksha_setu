import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { NativeOsmMap } from "@/components/NativeOsmMap";
import { Screen } from "@/components/Screen";
import { env } from "@/config/env";
import {
  computeSurveySimulation,
  DEFAULT_MAHODIYA_SURVEY,
  surveyToCsv,
  surveyToGeoJson,
} from "@/security/aerospaceMath";
import { colors, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { shareTextNative } from "@/utils/device";

export default function PortalAerospaceScreen() {
  const { t } = useTranslation(["mobile"]);
  const typo = useScaledTypography();

  const [altitude, setAltitude] = useState(String(DEFAULT_MAHODIYA_SURVEY.altitudeAglM));
  const [sideOverlap, setSideOverlap] = useState(String(DEFAULT_MAHODIYA_SURVEY.sideOverlapPct));
  const [windSpeed, setWindSpeed] = useState(String(DEFAULT_MAHODIYA_SURVEY.windSpeedMs));

  const result = useMemo(
    () =>
      computeSurveySimulation({
        ...DEFAULT_MAHODIYA_SURVEY,
        altitudeAglM: Number(altitude) || 60,
        sideOverlapPct: Number(sideOverlap) || 70,
        windSpeedMs: Number(windSpeed) || 0,
      }),
    [altitude, sideOverlap, windSpeed],
  );

  return (
    <Screen
      title={t("portalMobile.aerospace.title", { ns: "mobile" })}
      subtitle={t("portalMobile.aerospace.subtitle", { ns: "mobile" })}
      showBack
    >
      <Notice kind="warning" body={t("portalMobile.aerospace.disclaimer", { ns: "mobile" })} />
      {!env.flags.aerospaceApi ? (
        <Notice kind="info" body={t("portalMobile.aerospace.apiPending", { ns: "mobile" })} />
      ) : null}

      <Card>
        <Text style={[typo.bodyStrong, { color: colors.navy900 }]}>
          {t("portalMobile.aerospace.areaLabel", { ns: "mobile" })}
        </Text>
        <View style={styles.inputRow}>
          <View style={{ flex: 1 }}>
            <Input
              label={t("portalMobile.aerospace.altitude", { ns: "mobile" })}
              value={altitude}
              onChangeText={setAltitude}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label={t("portalMobile.aerospace.sideOverlap", { ns: "mobile" })}
              value={sideOverlap}
              onChangeText={setSideOverlap}
              keyboardType="numeric"
            />
          </View>
        </View>
        <Input
          label={t("portalMobile.aerospace.windSpeed", { ns: "mobile" })}
          value={windSpeed}
          onChangeText={setWindSpeed}
          keyboardType="numeric"
        />
      </Card>

      {/* Native OSM Map displaying simulated survey polygon & lawnmower coverage track */}
      <NativeOsmMap
        center={{ lat: DEFAULT_MAHODIYA_SURVEY.centerLat, lng: DEFAULT_MAHODIYA_SURVEY.centerLng }}
        polygon={result.polygon}
        polyline={result.waypoints}
        zoom={15}
        height={240}
        title="Mahodiya Survey Simulation (Nadir Flat-Terrain)"
      />

      {/* Engineering Photogrammetry & Endurance Outputs */}
      <Card>
        <View style={styles.rowBetween}>
          <StatusBadge
            tone={result.feasibleWithinReserve ? "green" : "red"}
            label={
              result.feasibleWithinReserve
                ? "Within battery reserve"
                : "Exceeds usable endurance"
            }
          />
          <StatusBadge tone="navy" label={`${result.waypoints.length} waypoints`} />
        </View>

        <MetricLine
          label={t("portalMobile.aerospace.outputs.footprint", { ns: "mobile" })}
          value={`${result.footprintWidthM} m × ${result.footprintHeightM} m`}
        />
        <MetricLine
          label={t("portalMobile.aerospace.outputs.gsd", { ns: "mobile" })}
          value={`${result.gsdCmPerPx} cm/px`}
        />
        <MetricLine
          label={t("portalMobile.aerospace.outputs.lineSpacing", { ns: "mobile" })}
          value={`${result.lineSpacingM} m (${result.lineCount} lines)`}
        />
        <MetricLine
          label={t("portalMobile.aerospace.outputs.routeLength", { ns: "mobile" })}
          value={`${result.routeLengthM} m (turns +${result.turnAllowanceM} m, transit +${result.transitAllowanceM} m)`}
        />
        <MetricLine
          label={t("portalMobile.aerospace.outputs.surveyTime", { ns: "mobile" })}
          value={`${result.estimatedFlightMin} min @ ${result.effectiveGroundSpeedMs} m/s`}
        />
        <MetricLine
          label={t("portalMobile.aerospace.outputs.reserve", { ns: "mobile" })}
          value={`${result.batteryReserveMin} min reserve (${result.usableEnduranceMin} min usable)`}
        />

        <View style={styles.rowBtns}>
          <Button
            label={t("portalMobile.aerospace.exportGeoJson", { ns: "mobile" })}
            variant="outlined"
            compact
            onPress={() => shareTextNative(surveyToGeoJson(result), "mahodiya_survey.geojson")}
            style={{ flex: 1 }}
          />
          <Button
            label={t("portalMobile.aerospace.exportCsv", { ns: "mobile" })}
            variant="outlined"
            compact
            onPress={() => shareTextNative(surveyToCsv(result), "mahodiya_waypoints.csv")}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {/* Satellite & Environmental Monitoring Sample Card */}
      <Card>
        <Text style={[typo.h3, { color: colors.navy900 }]}>
          {t("portalMobile.aerospace.satelliteTitle", { ns: "mobile" })}
        </Text>
        <Text style={[typo.bodySmall, { color: colors.ink600 }]}>
          {t("portalMobile.aerospace.satelliteNote", { ns: "mobile" })}
        </Text>
        <MetricLine label="Scene Date (Sample)" value="2026-12-18 · Sentinel-2 L2A" />
        <MetricLine label="Spatial Resolution / Cloud Mask" value="10 m · 6.2% cloud cover" />
        <MetricLine label="Mean NDVI (Vegetation, Sample)" value="0.46 ± 0.04" />
        <MetricLine label="Mean NDWI (Surface Water, Sample)" value="0.18 ± 0.03" />
      </Card>
    </Screen>
  );
}

function MetricLine({ label, value }: { label: string; value: string }) {
  const typo = useScaledTypography();
  return (
    <View style={styles.metricRow}>
      <Text style={[typo.bodySmall, { color: colors.ink600, flex: 1, minWidth: 110 }]}>{label}</Text>
      <Text
        style={[
          typo.bodySmall,
          { color: colors.navy900, fontWeight: "700", flexShrink: 1, maxWidth: "60%", textAlign: "right" },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.xs,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
    gap: spacing.sm,
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
