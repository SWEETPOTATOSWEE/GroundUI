import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import path from "node:path";
import { grounduiRuntimeAliases, grounduiSourceAliases } from "./scripts/groundui-dev.mjs";

const workspaceRoot = path.resolve(__dirname, "..");
const nodeModulesPath = path.resolve(__dirname, "node_modules");

const baseConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    root: workspaceRoot,
  },
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

function createDevelopmentConfig(): NextConfig {
  const grounduiAliases = grounduiSourceAliases();
  const grounduiRuntime = grounduiRuntimeAliases();
  const devImportPath = (file: string) => "./" + path.relative(__dirname, file).replace(/\\/g, "/");
  const developmentTurbopackAliases = Object.fromEntries(
    Object.entries({ ...grounduiAliases, ...grounduiRuntime }).map(([name, file]) => [
      name,
      devImportPath(file),
    ]),
  );

  return {
    ...baseConfig,
    typescript: {
      tsconfigPath: "tsconfig.groundui-dev.json",
    },
    transpilePackages: ["@groundui/react", "@groundui/styles"],
    turbopack: {
      ...baseConfig.turbopack,
      resolveAlias: developmentTurbopackAliases,
    },
    webpack: (config) => {
      config.resolve.alias = {
        ...config.resolve.alias,
        ...Object.fromEntries(Object.entries(grounduiAliases).map(([name, file]) => [`${name}$`, file])),
      };
      config.resolve.modules = [nodeModulesPath, ...(config.resolve.modules ?? ["node_modules"])];
      return config;
    },
  };
}

const nextConfig = (phase: string): NextConfig => {
  if (phase !== PHASE_DEVELOPMENT_SERVER) {
    return baseConfig;
  }
  return createDevelopmentConfig();
};

export default nextConfig;
