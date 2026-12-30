// Shared deployment policy. Local Playwright uses the same production response headers.
const PRODUCTION_API = "https://suraksha-setu-api-jrcl.onrender.com";
const PRODUCTION_AI = "https://suraksha-setu-ai.onrender.com";
const production = {
  framework: "vite",
  rewrites: [
    {
      source: "/api/:path*",
      destination: "https://suraksha-setu-api-jrcl.onrender.com/api/:path*",
    },
    {
      source: "/ai-wake",
      destination: "https://suraksha-setu-ai.onrender.com/health",
    },
    {
      source: "/((?!api/).*)",
      destination: "/index.html",
    },
  ],
  headers: [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Content-Security-Policy",
          value:
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://res.cloudinary.com https://tile.openstreetmap.org; connect-src 'self' https://suraksha-setu-api-jrcl.onrender.com wss://suraksha-setu-api-jrcl.onrender.com data: blob:; media-src 'self' blob: data:; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
        },
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
        {
          key: "X-Content-Type-Options",
          value: "nosniff",
        },
        {
          key: "Referrer-Policy",
          value: "strict-origin-when-cross-origin",
        },
        {
          key: "X-Frame-Options",
          value: "DENY",
        },
        {
          key: "Permissions-Policy",
          value: "geolocation=(self), camera=(self), microphone=(self), payment=()",
        },
      ],
    },
    {
      source: "/assets/(.*)",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    },
    {
      source: "/sw.js",
      headers: [
        {
          key: "Cache-Control",
          value: "no-cache",
        },
      ],
    },
  ],
};

function stagingOrigin(raw) {
  if (!raw) return null;
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    [PRODUCTION_API, PRODUCTION_AI].includes(url.origin)
  ) {
    throw new Error("Staging requires a distinct HTTPS service origin");
  }
  return url.origin;
}

export function deploymentConfig(env) {
  if (env.VERCEL_ENV === "production") return structuredClone(production);
  const api = stagingOrigin(env.STAGING_API_ORIGIN);
  const ai = stagingOrigin(env.STAGING_AI_ORIGIN);
  const config = structuredClone(production);
  config.rewrites = [
    ...(api ? [{ source: "/api/:path*", destination: `${api}/api/:path*` }] : []),
    ...(ai ? [{ source: "/ai-wake", destination: `${ai}/health` }] : []),
    { source: "/((?!api/|ai-wake|socket.io/).*)", destination: "/index.html" },
  ];
  const csp = config.headers[0].headers.find((header) => header.key === "Content-Security-Policy");
  csp.value = csp.value.replace(
    `${PRODUCTION_API} ${PRODUCTION_API.replace("https:", "wss:")}`,
    api ? `${api} ${api.replace("https:", "wss:")}` : "",
  );
  if (api)
    csp.value = csp.value.replace(
      "https://tile.openstreetmap.org; connect-src",
      `https://tile.openstreetmap.org ${api}; connect-src`,
    );
  return config;
}
