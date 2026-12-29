import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Polygon, Polyline } from "react-native-svg";
import type { LatLng } from "@/api/types";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openGoogleMapsDirections } from "@/utils/device";

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  color?: string;
}

interface NativeOsmMapProps {
  center: LatLng;
  accuracyM?: number | null;
  markers?: MapMarker[];
  polyline?: LatLng[];
  polygon?: LatLng[];
  height?: number;
  zoom?: number;
  title?: string;
}

// 100% native OpenStreetMap tile + SVG vector overlay (zero paid map API keys, zero WebView).
// Gracefully degrades to a structured coordinate + accuracy card when offline.
function latLngToTileXY(lat: number, lng: number, zoom: number) {
  const n = 2 ** zoom;
  const xFloat = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const yFloat = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { xFloat, yFloat, x: Math.floor(xFloat), y: Math.floor(yFloat) };
}

export function NativeOsmMap({
  center,
  accuracyM,
  markers = [],
  polyline,
  polygon,
  height = 220,
  zoom = 15,
  title,
}: NativeOsmMapProps) {
  const { t } = useTranslation(["sos", "mobile"]);
  const typo = useScaledTypography();
  const [tileFailed, setTileFailed] = useState(false);

  const width = 340;
  const centerTile = latLngToTileXY(center.lat, center.lng, zoom);
  const tileSize = 256;

  // Map a LatLng to pixel coordinates within the SVG viewport centered on `center`
  const project = (pt: LatLng) => {
    const tPos = latLngToTileXY(pt.lat, pt.lng, zoom);
    const dx = (tPos.xFloat - centerTile.xFloat) * tileSize;
    const dy = (tPos.yFloat - centerTile.yFloat) * tileSize;
    return { x: width / 2 + dx, y: height / 2 + dy };
  };

  const metersPerPixel =
    (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) / 2 ** zoom;
  const accuracyRadiusPx =
    accuracyM && accuracyM > 0 ? Math.min(height * 0.42, Math.max(8, accuracyM / metersPerPixel)) : 0;

  const tileUrl = `https://tile.openstreetmap.org/${zoom}/${centerTile.x}/${centerTile.y}.png`;

  return (
    <View style={styles.container}>
      <View style={[styles.viewport, { height }]}>
        {!tileFailed ? (
          <Image
            source={{
              uri: tileUrl,
              headers: { "User-Agent": "SurakshaSetuAndroid/1.0 (EPICS VIT Bhopal)" },
            }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => setTileFailed(true)}
          />
        ) : (
          <View style={styles.offlineGrid}>
            <MaterialIcons name="map" size={28} color={colors.navy700} />
            <Text style={[typo.caption, { color: colors.ink600 }]}>
              {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
            </Text>
          </View>
        )}

        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          style={StyleSheet.absoluteFill}
        >
          {polygon && polygon.length >= 3 ? (
            <Polygon
              points={polygon
                .map((p) => {
                  const pt = project(p);
                  return `${pt.x},${pt.y}`;
                })
                .join(" ")}
              fill="rgba(0, 51, 102, 0.18)"
              stroke={colors.navy700}
              strokeWidth={2}
            />
          ) : null}

          {polyline && polyline.length >= 2 ? (
            <Polyline
              points={polyline
                .map((p) => {
                  const pt = project(p);
                  return `${pt.x},${pt.y}`;
                })
                .join(" ")}
              fill="none"
              stroke={colors.saffron700}
              strokeWidth={2.5}
              strokeDasharray="6,4"
            />
          ) : null}

          {accuracyRadiusPx > 0 ? (
            <Circle
              cx={width / 2}
              cy={height / 2}
              r={accuracyRadiusPx}
              fill="rgba(21, 101, 192, 0.18)"
              stroke={colors.info600}
              strokeWidth={1.5}
            />
          ) : null}

          <Circle
            cx={width / 2}
            cy={height / 2}
            r={7}
            fill={colors.sos}
            stroke={colors.white}
            strokeWidth={2.5}
          />

          {markers.map((m) => {
            const pt = project(m);
            return (
              <Circle
                key={m.id}
                cx={pt.x}
                cy={pt.y}
                r={6.5}
                fill={m.color ?? colors.navy700}
                stroke={colors.white}
                strokeWidth={2}
              />
            );
          })}
        </Svg>
      </View>

      <View style={styles.footer}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[typo.caption, { color: colors.ink900, fontWeight: "700" }]}>
            {title || `${center.lat.toFixed(5)}, ${center.lng.toFixed(5)}`}
          </Text>
          {accuracyM !== null && accuracyM !== undefined ? (
            <Text style={[typo.caption, { color: colors.ink600 }]}>
              {t("gnss.accuracyNote", { ns: "mobile", m: Math.round(accuracyM) })}
            </Text>
          ) : (
            <Text style={[typo.caption, { color: colors.ink600 }]}>© OpenStreetMap contributors</Text>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => openGoogleMapsDirections(center.lat, center.lng, title)}
          style={styles.mapsBtn}
        >
          <MaterialIcons name="directions" size={18} color={colors.navy700} />
          <Text style={[typo.caption, { color: colors.navy700, fontWeight: "700" }]}>
            {t("track.directions", { ns: "sos" })}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    overflow: "hidden",
    backgroundColor: colors.white,
  },
  viewport: {
    width: "100%",
    backgroundColor: colors.navy100,
    position: "relative",
  },
  offlineGrid: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.white,
  },
  mapsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.navy100,
  },
});
