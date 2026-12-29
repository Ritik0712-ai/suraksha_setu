import * as Location from "expo-location";
import { Alert, Linking } from "react-native";
import type { LatLng } from "@/api/types";
import type { SosLocationSource } from "@/config/constants";
import { MAHODIYA_CENTROID } from "@/config/constants";
import i18n from "@/i18n";

export interface GeoFix {
  lat: number;
  lng: number;
  accuracyM: number | null;
  source: SosLocationSource;
  approximate: boolean;
  permissionDenied: boolean;
  timestampMs: number;
}

// India rough bounding box matching apps/api/src/models/common.js
export function isInsideIndia(lat: number, lng: number): boolean {
  return lat >= 6 && lat <= 38 && lng >= 67 && lng <= 98;
}

export function haversineDistanceM(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function formatDistance(meters: number | null | undefined, lang: "hi" | "en" = "hi"): string {
  if (meters === null || meters === undefined) return "";
  if (meters < 1000) return lang === "hi" ? `${Math.round(meters)} मी` : `${Math.round(meters)} m`;
  const km = (meters / 1000).toFixed(1);
  return lang === "hi" ? `${km} किमी` : `${km} km`;
}

export function googleMapsLink(point: LatLng): string {
  return `https://maps.google.com/?q=${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
}

async function askLocationRationale(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      i18n.t("permissions.locationTitle", { ns: "mobile" }),
      i18n.t("permissions.locationBody", { ns: "mobile" }),
      [
        { text: i18n.t("permissions.notNow", { ns: "mobile" }), style: "cancel", onPress: () => resolve(false) },
        { text: i18n.t("permissions.allow", { ns: "mobile" }), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/**
 * Captures foreground GPS with explicit rationale if needed, falling back cleanly
 * to last-known fix or village centroid so SOS / emergency features NEVER hang or block.
 */
export async function captureLocation(options?: {
  skipRationale?: boolean;
  timeoutMs?: number;
}): Promise<GeoFix> {
  const fallback = (permissionDenied: boolean): GeoFix => ({
    lat: MAHODIYA_CENTROID.lat,
    lng: MAHODIYA_CENTROID.lng,
    accuracyM: null,
    source: "village",
    approximate: true,
    permissionDenied,
    timestampMs: Date.now(),
  });

  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== "granted") {
      if (!options?.skipRationale && perm.canAskAgain) {
        const proceed = await askLocationRationale();
        if (!proceed) return fallback(true);
      }
      perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        return fallback(true);
      }
    }

    const timeoutMs = options?.timeoutMs ?? 8000;
    const posPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const pos = await Promise.race([
      posPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);

    if (pos && isInsideIndia(pos.coords.latitude, pos.coords.longitude)) {
      const accuracyM =
        typeof pos.coords.accuracy === "number" ? Math.round(pos.coords.accuracy) : null;
      return {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracyM,
        source: "gps",
        approximate: (accuracyM ?? 0) > 100,
        permissionDenied: false,
        timestampMs: pos.timestamp || Date.now(),
      };
    }

    // Try last known position if current fix timed out or emulator is outside India
    const last = await Location.getLastKnownPositionAsync();
    if (last && isInsideIndia(last.coords.latitude, last.coords.longitude)) {
      const accuracyM =
        typeof last.coords.accuracy === "number" ? Math.round(last.coords.accuracy) : null;
      return {
        lat: last.coords.latitude,
        lng: last.coords.longitude,
        accuracyM,
        source: "last_known",
        approximate: true,
        permissionDenied: false,
        timestampMs: last.timestamp || Date.now(),
      };
    }

    // Fallback to pilot village centroid (also handles emulators whose default GPS is Mountain View)
    return fallback(false);
  } catch {
    return fallback(false);
  }
}

export function openAppSettings(): void {
  Linking.openSettings().catch(() => {});
}
