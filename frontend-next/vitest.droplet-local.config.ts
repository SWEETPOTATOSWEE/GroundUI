import config from "./vitest.config";
import path from "node:path";
export default {...config, esbuild: {jsx: "automatic"}, test: {...config.test, server: {deps: {inline: true}}},
resolve: {...config.resolve, dedupe: ["react", "react-dom", "react-aria", "react-aria-components", "motion", "@react-aria/utils", "@react-aria/ssr"],
alias: {...config.resolve?.alias, "react": path.resolve("node_modules/react"), "react-dom": path.resolve("node_modules/react-dom"),
"react-aria-components": path.resolve("node_modules/react-aria-components"), "react-aria": path.resolve("node_modules/react-aria"),
"motion": path.resolve("node_modules/motion"), "@groundui/react": path.resolve("../vendor/groundui/packages/react/src/index.ts")}}};
