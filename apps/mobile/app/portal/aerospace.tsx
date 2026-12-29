import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { aerialApi } from "@/api/endpoints";
import type {
  AerialGnssResponse,
  AerialPlanResponse,
  AerialSatelliteResponse,
  SurveyApiInput,
} from "@/api/types";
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
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { shareTextNative } from "@/utils/device";
import { captureLocation } from "@/utils/geo";

export default function PortalAerospaceScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const canUseApi = env.flags.aerospaceApi && !env.useMocks;

  const [altitude, setAltitude] = useState(String(DEFAULT_MAHODIYA_SURVEY.altitudeAglM));
  const [sideOverlap, setSideOverlap] = useState(String(DEFAULT_MAHODIYA_SURVEY.sideOverlapPct));
  const [windSpeed, setWindSpeed] = useState(String(DEFAULT_MAHODIYA_SURVEY.windSpeedMs));
  const [surveyName, setSurveyName] = useState("Mahodiya Pilot Corridor");

  const [apiBusy, setApiBusy] = useState(false);
  const [serverPlan, setServerPlan] = useState<AerialPlanResponse | null>(null);
  const [gnssRes, setGnssRes] = useState<AerialGnssResponse | null>(null);
  const [satRes, setSatRes] = useState<AerialSatelliteResponse | null>(null);

  const savedQuery = useQuery({
    queryKey: ["aerial", "surveys"],
    queryFn: () => aerialApi.surveys(),
    enabled: canUseApi,
  });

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

  const buildApiInput = (): SurveyApiInput => ({
    polygon: result.polygon,
    altitudeM: Math.max(10, Math.min(500, Number(altitude) || 60)),
    sensorWidthMm: DEFAULT_MAHODIYA_SURVEY.sensorWidthMm,
    sensorHeightMm: DEFAULT_MAHODIYA_SURVEY.sensorHeightMm,
    focalLengthMm: DEFAULT_MAHODIYA_SURVEY.focalLengthMm,
    imageWidthPx: DEFAULT_MAHODIYA_SURVEY.imageWidthPx,
    imageHeightPx: 3648,
    sideOverlap: Math.max(0, Math.min(0.95, (Number(sideOverlap) || 70) / 100)),
    forwardOverlap: Math.max(0, Math.min(0.95, DEFAULT_MAHODIYA_SURVEY.forwardOverlapPct / 100)),
    speedMps: DEFAULT_MAHODIYA_SURVEY.cruiseSpeedMs,
    enduranceMin: DEFAULT_MAHODIYA_SURVEY.batteryEnduranceMin,
    reservePercent: DEFAULT_MAHODIYA_SURVEY.reservePct,
    turnSeconds: 6,
    transitM: 200,
    windEastMps: Math.max(-50, Math.min(50, Number(windSpeed) || 0)),
    windNorthMps: 0,
  });

  const runServerPlan = async () => {
    setApiBusy(true);
    try {
      setServerPlan(await aerialApi.plan(buildApiInput()));
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setApiBusy(false);
    }
  };

  const saveServerSurvey = async () => {
    setApiBusy(true);
    try {
      await aerialApi.createSurvey({
        name: surveyName.trim() || "Mahodiya Survey",
        input: buildApiInput(),
      });
      qc.invalidateQueries({ queryKey: ["aerial", "surveys"] });
      showToast(t("portalMobile.aerospace.surveySaved", { ns: "mobile" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setApiBusy(false);
    }
  };

  const checkGnssOnServer = async () => {
    setApiBusy(true);
    try {
      const fix = await captureLocation({ skipRationale: true, timeoutMs: 4000 });
      const res = await aerialApi.gnss({
        fix: { lat: fix.lat, lng: fix.lng },
        accuracyM: fix.accuracyM ?? undefined,
        at: new Date().toISOString(),
        approximate: fix.approximate,
      });
      setGnssRes(res);
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setApiBusy(false);
    }
  };

  const verifySatelliteSample = async () => {
    setApiBusy(true);
    try {
      const res = await aerialApi.satellite({
        before: {
          date: "2026-11-18",
          resolutionM: 10,
          attribution: "Synthetic Sentinel-2 L2A sample",
          source: "synthetic",
          pixels: [
            { red: 0.08, green: 0.12, nir: 0.28, cloud: false },
            { red: 0.09, green: 0.11, nir: 0.25, cloud: false },
          ],
        },
        after: {
          date: "2026-12-18",
          resolutionM: 10,
          attribution: "Synthetic Sentinel-2 L2A sample",
          source: "synthetic",
          pixels: [
            { red: 0.07, green: 0.13, nir: 0.34, cloud: false },
            { red: 0.08, green: 0.12, nir: 0.31, cloud: false },
          ],
        },
      });
      setSatRes(res);
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setApiBusy(false);
    }
  };

  return (
    <Screen
      title={t("portalMobile.aerospace.title", { ns: "mobile" })}
      subtitle={t("portalMobile.aerospace.subtitle", { ns: "mobile" })}
      showBack
    >
      <Notice kind="warning" body={t("portalMobile.aerospace.disclaimer", { ns: "mobile" })} />
      {!canUseApi ? (
        <Notice kind="info" body={t("portalMobile.aerospace.apiPending", { ns: "mobile" })} />
      ) : null}

      <Card>
        <Text style={[typo.bodyStrong, { color: tc.navy900 }]}>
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
        {canUseApi ? (
          <Input
            label={t("portalMobile.aerospace.surveyNameLabel", { ns: "mobile" })}
            value={surveyName}
            onChangeText={setSurveyName}
            maxLength={80}
          />
        ) : null}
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

        {canUseApi ? (
          <View style={styles.rowBtns}>
            <Button
              label={t("portalMobile.aerospace.planServerBtn", { ns: "mobile" })}
              compact
              loading={apiBusy}
              onPress={runServerPlan}
              style={{ flex: 1 }}
            />
            <Button
              label={t("portalMobile.aerospace.saveSurveyBtn", { ns: "mobile" })}
              variant="secondary"
              compact
              loading={apiBusy}
              onPress={saveServerSurvey}
              style={{ flex: 1 }}
            />
          </View>
        ) : null}
      </Card>

      {canUseApi && serverPlan ? (
        <Card>
          <Text style={[typo.h3, { color: tc.navy900 }]}>
            {t("portalMobile.aerospace.serverPlanTitle", { ns: "mobile" })}
          </Text>
          <MetricLine label="Area" value={`${Math.round(serverPlan.areaM2)} m²`} />
          <MetricLine label="Estimated images" value={String(serverPlan.estimatedImages)} />
          <MetricLine label="Waypoints" value={String(serverPlan.waypoints.length)} />
          <MetricLine
            label="Feasible (wind)"
            value={serverPlan.withinReserve ? "Yes (within reserve)" : "No (exceeds reserve)"}
          />
          <MetricLine label="Complaints in area" value={String(serverPlan.issues?.length ?? 0)} />
        </Card>
      ) : null}

      {canUseApi ? (
        <Card>
          <Text style={[typo.h3, { color: tc.navy900 }]}>
            {t("portalMobile.aerospace.savedSurveysTitle", { ns: "mobile" })}
          </Text>
          {(savedQuery.data ?? []).length === 0 ? (
            <Text style={[typo.caption, { color: tc.ink600 }]}>
              {t("portalMobile.aerospace.noSavedSurveys", { ns: "mobile" })}
            </Text>
          ) : (
            (savedQuery.data ?? []).map((s) => (
              <MetricLine
                key={s._id}
                label={s.name}
                value={s.plan?.areaM2 ? `${Math.round(s.plan.areaM2)} m²` : "saved"}
              />
            ))
          )}
          <Button
            label={t("portalMobile.aerospace.gnssCheckBtn", { ns: "mobile" })}
            variant="outlined"
            compact
            loading={apiBusy}
            onPress={checkGnssOnServer}
          />
          {gnssRes ? (
            <Notice
              kind="info"
              body={`GNSS quality: ${gnssRes.quality.toUpperCase()} · ${gnssRes.services.length} nearby service(s) (${gnssRes.distanceType})`}
            />
          ) : null}
        </Card>
      ) : null}

      {/* Satellite & Environmental Monitoring Sample Card */}
      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {t("portalMobile.aerospace.satelliteTitle", { ns: "mobile" })}
        </Text>
        <Text style={[typo.bodySmall, { color: tc.ink600 }]}>
          {t("portalMobile.aerospace.satelliteNote", { ns: "mobile" })}
        </Text>
        <MetricLine label="Scene Date (Sample)" value="2026-12-18 · Sentinel-2 L2A" />
        <MetricLine label="Spatial Resolution / Cloud Mask" value="10 m · 6.2% cloud cover" />
        <MetricLine
          label="Mean NDVI (Vegetation, Sample)"
          value={satRes?.after.ndvi != null ? satRes.after.ndvi.toFixed(3) : "0.46 ± 0.04"}
        />
        <MetricLine
          label="Mean NDWI (Surface Water, Sample)"
          value={satRes?.after.ndwi != null ? satRes.after.ndwi.toFixed(3) : "0.18 ± 0.03"}
        />
        {satRes ? (
          <Notice
            kind="info"
            body={`ΔNDVI: ${satRes.deltaNdvi?.toFixed(3) ?? "n/a"} · ΔNDWI: ${satRes.deltaNdwi?.toFixed(3) ?? "n/a"} (synthetic server-computed)`}
          />
        ) : null}
        {canUseApi ? (
          <Button
            label={t("portalMobile.aerospace.verifySatBtn", { ns: "mobile" })}
            variant="outlined"
            compact
            loading={apiBusy}
            onPress={verifySatelliteSample}
          />
        ) : null}
      </Card>
    </Screen>
  );
}

function MetricLine({ label, value }: { label: string; value: string }) {
  const typo = useScaledTypography();
  const tc = useThemeColors();
  return (
    <View style={[styles.metricRow, { borderBottomColor: tc.lineSoft }]}>
      <Text style={[typo.bodySmall, { color: tc.ink600, flex: 1, minWidth: 110 }]}>{label}</Text>
      <Text
        style={[
          typo.bodySmall,
          { color: tc.navy900, fontWeight: "700", flexShrink: 1, maxWidth: "60%", textAlign: "right" },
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
    gap: spacing.sm,
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
