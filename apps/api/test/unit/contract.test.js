import { readFileSync } from "node:fs";
import yaml from "js-yaml";
import { expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { loadEnv } from "../../src/config/env.js";

const contract = yaml.load(
  readFileSync(new URL("../../../../docs/api-contract.openapi.yaml", import.meta.url), "utf8"),
);
const methods = new Set(["get", "post", "put", "patch", "delete", "head", "options"]);

// Express 4 mount paths are static in this application. Keep this test tied to the real
// registered router tree, so adding or removing a route requires updating the contract.
function operations(stack, prefix = "") {
  return stack.flatMap((layer) => {
    if (layer.route) {
      const path = (prefix + layer.route.path)
        .replace(/^\/api\/v1/, "")
        .replace(/\/$/, "")
        .replace(/:([a-zA-Z0-9_]+)/g, "{$1}");
      return Object.keys(layer.route.methods).map((method) => `${method} ${path}`);
    }
    if (!layer.handle?.stack) return [];
    const mount = layer.regexp.source.split("\\/?(?=")[0].replace(/^\^/, "").replaceAll("\\/", "/");
    return operations(layer.handle.stack, prefix + mount);
  });
}

it("documents every enabled REST operation exactly once", () => {
  const env = loadEnv({ NODE_ENV: "test", EXPANSION_ENABLED: "1" });
  const app = createApp({ env, rateLimits: false });
  const actual = operations(app._router.stack).sort();
  const documented = Object.entries(contract.paths)
    .flatMap(([path, item]) =>
      Object.keys(item)
        .filter((method) => methods.has(method))
        .map((method) => `${method} ${path}`),
    )
    .sort();
  expect(new Set(actual).size).toBe(actual.length);
  expect(documented).toEqual(actual);
});

it("resolves internal schemas and declares all required path parameters", () => {
  function walk(value) {
    if (!value || typeof value !== "object") return;
    if (value.$ref?.startsWith("#/")) {
      const resolved = value.$ref
        .slice(2)
        .split("/")
        .reduce((node, key) => node?.[key], contract);
      expect(resolved, value.$ref).toBeDefined();
    }
    Object.values(value).forEach(walk);
  }
  walk(contract);
  for (const [path, item] of Object.entries(contract.paths)) {
    const required = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
    for (const [method, operation] of Object.entries(item)) {
      if (!methods.has(method)) continue;
      const declared = [...(item.parameters ?? []), ...(operation.parameters ?? [])]
        .filter((p) => p.in === "path" && p.required === true)
        .map((p) => p.name);
      expect(declared.sort(), `${method} ${path}`).toEqual(required.slice().sort());
      expect(operation.responses, `${method} ${path}`).toBeDefined();
    }
  }
});
