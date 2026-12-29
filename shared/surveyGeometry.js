// Small-area local tangent-plane approximation, WGS84 coordinates, lengths in metres.
const R = 6371000;
const rad = (n) => (n * Math.PI) / 180;
const deg = (n) => (n * 180) / Math.PI;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const overlaps = (a, b, c, d) =>
  Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d));
function intersects(a, b, c, d) {
  return (
    overlaps(a.x, b.x, c.x, d.x) &&
    overlaps(a.y, b.y, c.y, d.y) &&
    cross(a, b, c) * cross(a, b, d) <= 0 &&
    cross(c, d, a) * cross(c, d, b) <= 0
  );
}
export function planSurvey(input) {
  let polygon = input.polygon;
  if (
    polygon.length > 3 &&
    polygon[0].lat === polygon.at(-1).lat &&
    polygon[0].lng === polygon.at(-1).lng
  )
    polygon = polygon.slice(0, -1);
  if (polygon.length < 3 || polygon.length > 100) throw new RangeError("polygon_vertices");
  const origin = {
    lat: polygon.reduce((s, p) => s + p.lat, 0) / polygon.length,
    lng: polygon.reduce((s, p) => s + p.lng, 0) / polygon.length,
  };
  const cos = Math.cos(rad(origin.lat));
  const points = polygon.map((p) => ({
    x: R * rad(p.lng - origin.lng) * cos,
    y: R * rad(p.lat - origin.lat),
  }));
  const unproject = (p) => ({
    lat: origin.lat + deg(p.y / R),
    lng: origin.lng + deg(p.x / (R * cos)),
  });
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const minY = Math.min(...ys),
    maxY = Math.max(...ys);
  if (Math.max(...xs) - Math.min(...xs) > 20000 || maxY - minY > 20000)
    throw new RangeError("area_too_large");
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (distance(a, b) < 0.1) throw new RangeError("duplicate_vertex");
    twice += a.x * b.y - a.y * b.x;
    for (let j = i + 1; j < points.length; j++) {
      if (j === i + 1 || (i === 0 && j === points.length - 1)) continue;
      if (intersects(a, b, points[j], points[(j + 1) % points.length]))
        throw new RangeError("self_intersection");
    }
  }
  const areaM2 = Math.abs(twice) / 2;
  if (areaM2 < 1 || areaM2 > 100_000_000) throw new RangeError("area_invalid");
  const {
    altitudeM,
    sensorWidthMm,
    sensorHeightMm,
    focalLengthMm,
    imageWidthPx,
    imageHeightPx,
    sideOverlap,
    forwardOverlap,
    speedMps,
    enduranceMin,
    reservePercent,
    turnSeconds,
    transitM,
    windEastMps,
    windNorthMps,
  } = input;
  const width = (altitudeM * sensorWidthMm) / focalLengthMm,
    height = (altitudeM * sensorHeightMm) / focalLengthMm;
  const lineSpacing = width * (1 - sideOverlap),
    photoSpacing = height * (1 - forwardOverlap);
  // Flight lines run east/west; camera width is oriented cross-track, height along-track.
  const rows = Math.max(1, Math.ceil((maxY - minY) / lineSpacing));
  if (rows > 1000) throw new RangeError("too_many_lines");
  const lines = [];
  let imageCount = 0;
  for (let row = 0; row < rows; row++) {
    const y = minY + ((row + 0.5) * (maxY - minY)) / rows;
    const cuts = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length];
      if (a.y > y !== b.y > y) cuts.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    cuts.sort((a, b) => a - b);
    const segments = [];
    for (let n = 0; n + 1 < cuts.length; n += 2) {
      const a = { x: cuts[n], y },
        b = { x: cuts[n + 1], y };
      if (distance(a, b) > 0.01) segments.push(row % 2 ? [b, a] : [a, b]);
    }
    if (row % 2) segments.reverse();
    for (const segment of segments) {
      lines.push(segment);
      imageCount += Math.max(2, Math.ceil(distance(...segment) / photoSpacing) + 1);
      if (lines.length > 2000) throw new RangeError("too_many_segments");
    }
  }
  if (!lines.length) throw new RangeError("empty_survey");
  const segments = [];
  let surveyM = 0,
    connectorM = 0;
  for (let i = 0; i < lines.length; i++) {
    const [a, b] = lines[i];
    surveyM += distance(a, b);
    if (i) {
      const previous = lines[i - 1][1];
      connectorM += distance(previous, a);
      segments.push([previous, a]);
    }
    segments.push([a, b]);
  }
  const routeM = surveyM + connectorM + transitM;
  const computeTime = (east, north) => {
    let seconds = transitM / speedMps + Math.max(0, lines.length - 1) * turnSeconds;
    for (const [a, b] of segments) {
      const len = distance(a, b);
      if (!len) continue;
      const ux = (b.x - a.x) / len,
        uy = (b.y - a.y) / len;
      const along = east * ux + north * uy,
        crosswind = -east * uy + north * ux;
      if (Math.abs(crosswind) >= speedMps) return null;
      const ground = Math.sqrt(speedMps ** 2 - crosswind ** 2) + along;
      if (ground <= 0) return null;
      seconds += len / ground;
    }
    return seconds / 60;
  };
  const calmMin = computeTime(0, 0),
    windMin = computeTime(windEastMps, windNorthMps),
    usableMin = enduranceMin * (1 - reservePercent / 100);
  return {
    areaM2,
    footprintWidthM: width,
    footprintHeightM: height,
    gsdCmPx: (width / imageWidthPx) * 100,
    gsdHeightCmPx: (height / imageHeightPx) * 100,
    lineSpacingM: lineSpacing,
    photoSpacingM: photoSpacing,
    estimatedImages: imageCount,
    surveyM,
    connectorM,
    transitM,
    routeM,
    calmMin,
    windMin,
    usableMin,
    reserveMin: enduranceMin - usableMin,
    withinReserve: windMin !== null && windMin <= usableMin,
    turnCount: Math.max(0, lines.length - 1),
    polygon,
    waypoints: lines.flat().map(unproject),
    assumptions: [
      "flat_terrain_nadir",
      "local_tangent_plane",
      "east_west_lines",
      "turn_and_transit_allowance",
      "connector_may_exit_boundary",
      "no_obstacle_or_airspace_clearance",
    ],
  };
}
export function satelliteIndices(pixels) {
  const valid = pixels.filter((p) => !p.cloud && p.red + p.nir > 0 && p.green + p.nir > 0);
  if (!valid.length)
    return {
      validPixels: 0,
      cloudFraction: pixels.filter((p) => p.cloud).length / pixels.length,
      ndvi: null,
      ndwi: null,
    };
  const mean = (fn) => valid.reduce((s, p) => s + fn(p), 0) / valid.length;
  return {
    validPixels: valid.length,
    cloudFraction: pixels.filter((p) => p.cloud).length / pixels.length,
    ndvi: mean((p) => (p.nir - p.red) / (p.nir + p.red)),
    ndwi: mean((p) => (p.green - p.nir) / (p.green + p.nir)),
  };
}
