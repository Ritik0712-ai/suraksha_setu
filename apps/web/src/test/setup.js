import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";
import "../i18n/index.js";
import { server } from "./server.js";
import { resetStores } from "./utils.jsx";

// Lazy route imports and real MSW requests can take several seconds on cold CI/SSD runs.
configure({ asyncUtilTimeout: 10000 });

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => resetStores());
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetStores();
});
afterAll(() => server.close());
