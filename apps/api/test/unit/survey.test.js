import { expect, it } from "vitest";
import { planSurvey, satelliteIndices } from "../../../../shared/surveyGeometry.js";
const input = {
  polygon: [
    { lat: 23.2, lng: 77.08 },
    { lat: 23.2, lng: 77.082 },
    { lat: 23.202, lng: 77.082 },
    { lat: 23.202, lng: 77.08 },
  ],
  altitudeM: 60,
  sensorWidthMm: 12,
  sensorHeightMm: 8,
  focalLengthMm: 6,
  imageWidthPx: 4000,
  imageHeightPx: 3000,
  sideOverlap: 0.6,
  forwardOverlap: 0.7,
  speedMps: 8,
  enduranceMin: 25,
  reservePercent: 25,
  turnSeconds: 5,
  transitM: 200,
  windEastMps: 0,
  windNorthMps: 0,
};
it("calculates known camera geometry, route and reserve", () => {
  const p = planSurvey(input);
  expect(p.footprintWidthM).toBe(120);
  expect(p.gsdCmPx).toBe(3);
  expect(p.lineSpacingM).toBe(48);
  expect(p.usableMin).toBe(18.75);
  expect(p.areaM2).toBeGreaterThan(40000);
  expect(p.waypoints.length).toBeGreaterThan(2);
  expect(p.routeM).toBeGreaterThan(p.surveyM);
  expect(planSurvey({ ...input, windEastMps: 9 }).windMin).toBeNull();
});
it("rejects self-intersecting areas and masks clouds", () => {
  expect(() =>
    planSurvey({
      ...input,
      polygon: [input.polygon[0], input.polygon[2], input.polygon[1], input.polygon[3]],
    }),
  ).toThrow();
  expect(
    satelliteIndices([
      { red: 0.2, nir: 0.6, green: 0.4, cloud: false },
      { red: 0.8, nir: 0.1, green: 0.2, cloud: true },
    ]),
  ).toMatchObject({ validPixels: 1, cloudFraction: 0.5, ndvi: 0.49999999999999994 });
});
