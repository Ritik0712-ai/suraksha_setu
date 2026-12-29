import { deploymentConfig } from "./deployment-config.js";

// Vercel evaluates this at build time. Preview deployments have no route to production APIs.
export const config = deploymentConfig(process.env);
