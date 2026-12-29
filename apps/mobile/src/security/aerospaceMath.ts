// Aerospace Engineering Survey Simulation Math (M5 preview aligned to SURAKSHA_SETU_SHARED_CONTEXT.md).
// DISCLAIMER: Engineering analysis & simulation ONLY — NOT UAV command/control or actual flight.
// Authoritative survey plans are persisted by Codex's backend API when W4-A is live.

export interface SurveyInput {
  areaWidthM: number;
  areaLengthM: number;
  altitudeAglM: number;
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  sideOverlapPct: number;
  forwardOverlapPct: number;
  cruiseSpeedMs: number;
  windSpeedMs: number;
  batteryEnduranceMin: number;
  reservePct: number;
  centerLat: number;
  centerLng: number;
}

export interface SurveyWaypoint {
  index: number;
  lat: number;
  lng: number;
  altitudeAglM: number;
  lineIndex: number;
}

export interface SurveyResult {
  footprintWidthM: number;
  footprintHeightM: number;
  gsdCmPerPx: number;
  lineSpacingM: number;
  triggerIntervalM: number;
  lineCount: number;
  routeLengthM: number;
  turnAllowanceM: number;
  transitAllowanceM: number;
  effectiveGroundSpeedMs: number;
  estimatedFlightMin: number;
  usableEnduranceMin: number;
  batteryReserveMin: number;
  feasibleWithinReserve: boolean;
  waypoints: SurveyWaypoint[];
  polygon: Array<{ lat: number; lng: number }>;
  assumptions: string[];
}

export const DEFAULT_MAHODIYA_SURVEY: SurveyInput = {
  areaWidthM: 400,
  areaLengthM: 500,
  altitudeAglM: 60,
  sensorWidthMm: 13.2,
  sensorHeightMm: 8.8,
  focalLengthMm: 8.8,
  imageWidthPx: 5472,
  sideOverlapPct: 70,
  forwardOverlapPct: 80,
  cruiseSpeedMs: 8,
  windSpeedMs: 3,
  batteryEnduranceMin: 28,
  reservePct: 25,
  centerLat: 23.2032,
  centerLng: 77.0844,
};

const METERS_PER_DEG_LAT = 111_320;

function offsetLatLng(
  originLat: number,
  originLng: number,
  eastM: number,
  northM: number,
): { lat: number; lng: number } {
  const lat = originLat + northM / METERS_PER_DEG_LAT;
  const metersPerDegLng = METERS_PER_DEG_LAT * Math.cos((originLat * Math.PI) / 180);
  const lng = originLng + eastM / Math.max(1, metersPerDegLng);
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

export function computeSurveySimulation(input: SurveyInput): SurveyResult {
  const alt = Math.max(10, Math.min(120, input.altitudeAglM));
  const sensorW = Math.max(2, input.sensorWidthMm);
  const sensorH = Math.max(2, input.sensorHeightMm);
  const focal = Math.max(2, input.focalLengthMm);
  const sideOv = Math.max(0.1, Math.min(0.9, input.sideOverlapPct / 100));
  const fwdOv = Math.max(0.1, Math.min(0.9, input.forwardOverlapPct / 100));
  const widthM = Math.max(50, Math.min(5000, input.areaWidthM));
  const lengthM = Math.max(50, Math.min(5000, input.areaLengthM));

  // Nadir flat-terrain idealization from shared context:
  // footprint width = altitude AGL * sensor width / focal length
  // GSD = footprint width / image width pixels
  // spacing = footprint width * (1 - side overlap)
  const footprintWidthM = (alt * sensorW) / focal;
  const footprintHeightM = (alt * sensorH) / focal;
  const gsdCmPerPx = (footprintWidthM / Math.max(100, input.imageWidthPx)) * 100;
  const lineSpacingM = Math.max(5, footprintWidthM * (1 - sideOv));
  const triggerIntervalM = Math.max(3, footprintHeightM * (1 - fwdOv));

  const lineCount = Math.max(2, Math.ceil(widthM / lineSpacingM) + 1);
  const scanLengthM = lineCount * lengthM;
  const turnAllowanceM = Math.max(0, lineCount - 1) * (lineSpacingM * 1.6);
  const transitAllowanceM = 200; // Takeoff/RTH transit allowance
  const routeLengthM = scanLengthM + turnAllowanceM + transitAllowanceM;

  // Conservative wind penalty: net ground speed reduced by wind drag factor
  const windPenalty = Math.min(input.cruiseSpeedMs * 0.65, Math.max(0, input.windSpeedMs) * 0.6);
  const effectiveGroundSpeedMs = Math.max(2, input.cruiseSpeedMs - windPenalty);
  const estimatedFlightMin = routeLengthM / effectiveGroundSpeedMs / 60;

  const batteryReserveMin = (input.batteryEnduranceMin * input.reservePct) / 100;
  const usableEnduranceMin = Math.max(1, input.batteryEnduranceMin - batteryReserveMin);
  const feasibleWithinReserve = estimatedFlightMin <= usableEnduranceMin;

  // Local tangent plane lawnmower waypoints centered on pilot area
  const halfW = widthM / 2;
  const halfL = lengthM / 2;
  const polygon = [
    offsetLatLng(input.centerLat, input.centerLng, -halfW, -halfL),
    offsetLatLng(input.centerLat, input.centerLng, halfW, -halfL),
    offsetLatLng(input.centerLat, input.centerLng, halfW, halfL),
    offsetLatLng(input.centerLat, input.centerLng, -halfW, halfL),
  ];

  const waypoints: SurveyWaypoint[] = [];
  let idx = 1;
  for (let i = 0; i < lineCount; i++) {
    const eastM = Math.min(halfW, -halfW + i * lineSpacingM);
    const startNorth = i % 2 === 0 ? -halfL : halfL;
    const endNorth = i % 2 === 0 ? halfL : -halfL;
    waypoints.push({
      index: idx++,
      ...offsetLatLng(input.centerLat, input.centerLng, eastM, startNorth),
      altitudeAglM: alt,
      lineIndex: i + 1,
    });
    waypoints.push({
      index: idx++,
      ...offsetLatLng(input.centerLat, input.centerLng, eastM, endNorth),
      altitudeAglM: alt,
      lineIndex: i + 1,
    });
  }

  return {
    footprintWidthM: Number(footprintWidthM.toFixed(1)),
    footprintHeightM: Number(footprintHeightM.toFixed(1)),
    gsdCmPerPx: Number(gsdCmPerPx.toFixed(2)),
    lineSpacingM: Number(lineSpacingM.toFixed(1)),
    triggerIntervalM: Number(triggerIntervalM.toFixed(1)),
    lineCount,
    routeLengthM: Math.round(routeLengthM),
    turnAllowanceM: Math.round(turnAllowanceM),
    transitAllowanceM,
    effectiveGroundSpeedMs: Number(effectiveGroundSpeedMs.toFixed(1)),
    estimatedFlightMin: Number(estimatedFlightMin.toFixed(1)),
    usableEnduranceMin: Number(usableEnduranceMin.toFixed(1)),
    batteryReserveMin: Number(batteryReserveMin.toFixed(1)),
    feasibleWithinReserve,
    waypoints,
    polygon,
    assumptions: [
      "Nadir flat-terrain idealization (local tangent plane projection at pilot centroid).",
      `Headwind/crosswind speed sensitivity applied (${input.windSpeedMs} m/s); real missions require DGCA airspace permissions, terrain DEM, and airframe validation.`,
      `Battery reserve held at ${input.reservePct}% (${batteryReserveMin.toFixed(1)} min) separate from turns & 200m transit allowance.`,
    ],
  };
}

export function surveyToGeoJson(result: SurveyResult): string {
  const fc = {
    type: "FeatureCollection",
    properties: {
      disclaimer: "SIMULATION ONLY — NOT FOR ACTUAL UAV FLIGHT EXECUTION",
      gsdCmPerPx: result.gsdCmPerPx,
      footprintWidthM: result.footprintWidthM,
      lineSpacingM: result.lineSpacingM,
      routeLengthM: result.routeLengthM,
      estimatedFlightMin: result.estimatedFlightMin,
    },
    features: [
      {
        type: "Feature",
        properties: { role: "survey_area" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [...result.polygon, result.polygon[0]].map((p) => [p.lng, p.lat]),
          ],
        },
      },
      {
        type: "Feature",
        properties: { role: "simulated_track" },
        geometry: {
          type: "LineString",
          coordinates: result.waypoints.map((w) => [w.lng, w.lat, w.altitudeAglM]),
        },
      },
    ],
  };
  return JSON.stringify(fc, null, 2);
}

export function surveyToCsv(result: SurveyResult): string {
  const header = "waypoint_index,line_index,latitude,longitude,altitude_agl_m";
  const rows = result.waypoints.map(
    (w) => `${w.index},${w.lineIndex},${w.lat},${w.lng},${w.altitudeAglM}`,
  );
  return [header, ...rows].join("\n");
}
