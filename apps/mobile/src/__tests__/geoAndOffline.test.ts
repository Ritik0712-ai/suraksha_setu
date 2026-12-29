import { MAHODIYA_CENTROID } from "@/config/constants";
import { formatDistance, haversineDistanceM, isInsideIndia } from "@/utils/geo";

describe("Geolocation & GNSS utilities", () => {
  test("validates India bounding box correctly", () => {
    expect(isInsideIndia(MAHODIYA_CENTROID.lat, MAHODIYA_CENTROID.lng)).toBe(true);
    expect(isInsideIndia(37.421998, -122.084)).toBe(false); // Android emulator default Mountain View
  });

  test("computes Haversine distance accurately", () => {
    const d = haversineDistanceM(
      { lat: 23.2032, lng: 77.0844 },
      { lat: 23.2122, lng: 77.0844 },
    );
    expect(d).toBeGreaterThan(950);
    expect(d).toBeLessThan(1050);
  });

  test("formats metric distances in Hindi and English", () => {
    expect(formatDistance(420, "en")).toBe("420 m");
    expect(formatDistance(420, "hi")).toBe("420 मी");
    expect(formatDistance(1850, "en")).toBe("1.9 km");
    expect(formatDistance(1850, "hi")).toBe("1.9 किमी");
  });
});
