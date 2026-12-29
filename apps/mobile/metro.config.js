const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, "../../shared");

const config = getDefaultConfig(projectRoot);

// Allow Metro to bundle ../../shared/constants.json as the single source of truth
// without altering the monorepo root workspaces or lockfile.
config.watchFolders = [...(config.watchFolders || []), sharedRoot];
config.resolver = {
  ...config.resolver,
  nodeModulesPaths: [path.resolve(projectRoot, "node_modules")],
};

module.exports = config;
