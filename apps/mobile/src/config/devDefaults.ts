// Strictly development-only fallback endpoints.
// Loaded lazily inside literal `__DEV__` guards so Hermes strips this module from release bundles.
export const DEV_ENDPOINTS = {
  androidApiBase: "http://10.0.2.2:5000/api/v1",
  otherApiBase: "http://localhost:5000/api/v1",
  androidSocketUrl: "http://10.0.2.2:5000",
  otherSocketUrl: "http://localhost:5000",
} as const;
