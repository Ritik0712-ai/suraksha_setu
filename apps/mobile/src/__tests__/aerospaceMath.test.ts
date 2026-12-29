import {
  computeSurveySimulation,
  DEFAULT_MAHODIYA_SURVEY,
  surveyToCsv,
  surveyToGeoJson,
} from "@/security/aerospaceMath";

describe("Aerospace metric survey planner formulas & exports", () => {
  test("computes nadir flat-terrain footprint, GSD, and line spacing accurately", () => {
    // alt=60m, sensorW=13.2mm, focal=8.8mm -> footprintW = 60 * 13.2 / 8.8 = 90.0 m
    // GSD = (90.0 / 5472) * 100 = 1.64 cm/px
    // lineSpacing (70% side overlap) = 90.0 * 0.30 = 27.0 m
    const res = computeSurveySimulation(DEFAULT_MAHODIYA_SURVEY);
    expect(res.footprintWidthM).toBe(90);
    expect(res.gsdCmPerPx).toBeCloseTo(1.64, 2);
    expect(res.lineSpacingM).toBe(27);
    expect(res.waypoints.length).toBe(res.lineCount * 2);
    expect(res.batteryReserveMin).toBe(7); // 25% of 28 min
  });

  test("applies wind speed sensitivity to effective ground speed and flight time", () => {
    const calm = computeSurveySimulation({ ...DEFAULT_MAHODIYA_SURVEY, windSpeedMs: 0 });
    const windy = computeSurveySimulation({ ...DEFAULT_MAHODIYA_SURVEY, windSpeedMs: 6 });
    expect(windy.effectiveGroundSpeedMs).toBeLessThan(calm.effectiveGroundSpeedMs);
    expect(windy.estimatedFlightMin).toBeGreaterThan(calm.estimatedFlightMin);
  });

  test("exports valid GeoJSON with explicit simulation disclaimer and CSV waypoints", () => {
    const res = computeSurveySimulation(DEFAULT_MAHODIYA_SURVEY);
    const geo = JSON.parse(surveyToGeoJson(res));
    expect(geo.type).toBe("FeatureCollection");
    expect(geo.properties.disclaimer).toContain("SIMULATION ONLY");
    expect(geo.features).toHaveLength(2);

    const csvLines = surveyToCsv(res).split("\n");
    expect(csvLines[0]).toBe("waypoint_index,line_index,latitude,longitude,altitude_agl_m");
    expect(csvLines.length).toBe(res.waypoints.length + 1);
  });
});
