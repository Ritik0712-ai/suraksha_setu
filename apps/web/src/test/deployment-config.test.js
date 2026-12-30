import { expect, it } from "vitest";
import { deploymentConfig } from "../../deployment-config.js";

const productionApi = "https://suraksha-setu-api-jrcl.onrender.com";
const productionAi = "https://suraksha-setu-ai.onrender.com";
it("keeps production proxy destinations and security headers intact", () => {
  const config = deploymentConfig({ VERCEL_ENV: "production" });
  expect(config.rewrites).toContainEqual({
    source: "/api/:path*",
    destination: `${productionApi}/api/:path*`,
  });
  expect(config.rewrites).toContainEqual({
    source: "/ai-wake",
    destination: `${productionAi}/health`,
  });
});
it("fails closed when a preview has no staging backend", () => {
  for (const environment of [undefined, "preview"]) {
    const config = deploymentConfig({ VERCEL_ENV: environment });
    expect(JSON.stringify(config)).not.toContain(productionApi);
    expect(JSON.stringify(config)).not.toContain(productionAi);
    expect(config.rewrites).toHaveLength(1);
  }
});
it("accepts distinct staging services while refusing production destinations", () => {
  expect(() =>
    deploymentConfig({ VERCEL_ENV: "preview", STAGING_API_ORIGIN: productionApi }),
  ).toThrow();
  expect(() =>
    deploymentConfig({ VERCEL_ENV: "preview", STAGING_AI_ORIGIN: productionAi }),
  ).toThrow();
  const config = deploymentConfig({
    VERCEL_ENV: "preview",
    STAGING_API_ORIGIN: "https://api.staging.test",
    STAGING_AI_ORIGIN: "https://ai.staging.test",
  });
  expect(config.rewrites).toContainEqual({
    source: "/api/:path*",
    destination: "https://api.staging.test/api/:path*",
  });
  expect(config.rewrites).toContainEqual({
    source: "/ai-wake",
    destination: "https://ai.staging.test/health",
  });
  const csp = config.headers[0].headers.find(
    (header) => header.key === "Content-Security-Policy",
  ).value;
  expect(csp.match(/img-src[^;]+/)[0]).toContain("https://api.staging.test");
  expect(csp).not.toContain(productionApi);
});
