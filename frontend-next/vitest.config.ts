import { defineConfig } from "vitest/config";
import path from "path";
import { grounduiRuntimeAliases, grounduiSourceAliases } from "./scripts/groundui-dev.mjs";

const sourceAliases = grounduiSourceAliases();

export default defineConfig({
  plugins: [
    {
      name: "groundui-vendor-node-modules",
      enforce: "pre",
      async resolveId(source, importer, options) {
        if (
          importer &&
          importer.replace(/\\/g, "/").includes("/vendor/groundui/") &&
          !source.startsWith(".") &&
          !source.startsWith("/") &&
          !path.isAbsolute(source) &&
          !source.startsWith("@groundui/")
        ) {
          return this.resolve(source, path.resolve(__dirname, "package.json"), {
            ...options,
            skipSelf: true,
          });
        }
        return null;
      },
    },
  ],
  esbuild: {
    jsx: "automatic",
  },
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./app/testWarningGate.ts"],
  },
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: [
      ...Object.entries(sourceAliases)
        .sort(([a], [b]) => b.length - a.length)
        .map(([find, replacement]) => ({
          find: new RegExp(`^${find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`),
          replacement,
        })),
      { find: "@", replacement: path.resolve(__dirname, "./") },
    ],
  },
});
