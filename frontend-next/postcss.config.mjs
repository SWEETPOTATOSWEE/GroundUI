import {fileURLToPath} from "node:url";

const config = {
  plugins: {
    ...(process.env.NODE_ENV === "development"
      ? {[fileURLToPath(new URL("./scripts/postcss-groundui-source.cjs", import.meta.url))]: {}}
      : {}),
    "@tailwindcss/postcss": {},
  },
};

export default config;
