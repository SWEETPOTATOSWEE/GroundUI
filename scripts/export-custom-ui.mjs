import { existsSync, mkdirSync, cpSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vendorDir = path.join(rootDir, "vendor");
const frontendDir = path.join(rootDir, "frontend-next");
const artifactsDir = path.join(vendorDir, "groundui-artifacts");

const args = process.argv.slice(2);
const withSource = args.includes("--with-source");
const targetArg = args.find((arg) => !arg.startsWith("--"));
const targetDir = targetArg
  ? path.resolve(process.cwd(), targetArg)
  : path.join(rootDir, "dist-ui-kit");

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

// 1. Ensure artifacts are built
const manifestPath = path.join(artifactsDir, "manifest.json");
if (!existsSync(manifestPath)) {
  console.log("[export-custom-ui] Building GroundUI artifacts first...");
  const res = spawnSync(process.execPath, ["scripts/groundui-fork.mjs", "build"], {
    cwd: frontendDir,
    stdio: "inherit",
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

const manifest = readJson(manifestPath);
const stylesTgz = manifest.packages["@groundui/styles"]?.file;
const reactTgz = manifest.packages["@groundui/react"]?.file;

if (!stylesTgz || !reactTgz) {
  throw new Error("Invalid vendor/groundui-artifacts/manifest.json: missing @groundui/styles or @groundui/react");
}

mkdirSync(targetDir, { recursive: true });

// 2. Copy vendor/groundui-artifacts (and optionally vendor/groundui source)
const targetVendorDir = path.join(targetDir, "vendor");
const targetArtifactsDir = path.join(targetVendorDir, "groundui-artifacts");
mkdirSync(targetArtifactsDir, { recursive: true });

cpSync(manifestPath, path.join(targetArtifactsDir, "manifest.json"));
cpSync(path.join(artifactsDir, stylesTgz), path.join(targetArtifactsDir, stylesTgz));
cpSync(path.join(artifactsDir, reactTgz), path.join(targetArtifactsDir, reactTgz));
cpSync(path.join(vendorDir, "groundui-fork.json"), path.join(targetVendorDir, "groundui-fork.json"));

if (withSource) {
  console.log("[export-custom-ui] Copying vendor/groundui source tree...");
  cpSync(path.join(vendorDir, "groundui"), path.join(targetVendorDir, "groundui"), {
    recursive: true,
    filter: (src) => !src.replace(/\\/g, "/").includes("/node_modules"),
  });
}

// 3. Copy G2 Shape System & Theme Token runtime modules
const uiRuntimeDir = path.join(targetDir, "ui-system");
const shapeSystemTarget = path.join(uiRuntimeDir, "shape-system");
const themeTarget = path.join(uiRuntimeDir, "theme");
const stylesTarget = path.join(uiRuntimeDir, "styles");

mkdirSync(shapeSystemTarget, { recursive: true });
mkdirSync(themeTarget, { recursive: true });
mkdirSync(stylesTarget, { recursive: true });

for (const file of ["geometry.ts", "runtime.ts", "index.ts"]) {
  const srcFile = path.join(frontendDir, "app/lib/shape-system", file);
  if (existsSync(srcFile)) {
    cpSync(srcFile, path.join(shapeSystemTarget, file));
  }
}

cpSync(path.join(frontendDir, "app/lib/brandTokens.ts"), path.join(themeTarget, "brandTokens.ts"));
cpSync(path.join(frontendDir, "app/theme/theme-mode.ts"), path.join(themeTarget, "theme-mode.ts"));
cpSync(path.join(frontendDir, "app/theme/tokens.ts"), path.join(themeTarget, "tokens.ts"));
cpSync(
  path.join(frontendDir, "app/app/components/ThemeTokenProvider.tsx"),
  path.join(themeTarget, "ThemeTokenProvider.tsx"),
);

for (const cssFile of ["entry.css", "tokens.css", "base.css", "ui.css", "utilities.css", "animations.css", "scrollbar.css"]) {
  const srcCss = path.join(frontendDir, "styles/global", cssFile);
  if (existsSync(srcCss)) {
    cpSync(srcCss, path.join(stylesTarget, cssFile));
  }
}

// 4. If targetDir has a package.json, wire up dependencies and overrides automatically
const targetPkgPath = path.join(targetDir, "package.json");
if (targetArg && existsSync(targetPkgPath)) {
  const pkg = readJson(targetPkgPath);
  pkg.dependencies ??= {};
  pkg.overrides ??= {};

  const relArtifacts = "./vendor/groundui-artifacts";
  pkg.dependencies["@groundui/styles"] = `file:${relArtifacts}/${stylesTgz}`;
  pkg.dependencies["@groundui/react"] = `file:${relArtifacts}/${reactTgz}`;
  pkg.overrides["@groundui/styles"] = "$@groundui/styles";
  pkg.overrides["@groundui/react"] = "$@groundui/react";

  const requiredPeerDeps = {
    "react-aria": "^3.52.1",
    "react-aria-components": "^1.21.1",
    "@internationalized/date": "^3.12.4",
    "@react-aria/utils": "^3.34.1",
    "@react-aria/ssr": "^3.10.1",
    "motion": "^12.24.11",
    "clsx": "^2.1.1",
    "tailwind-merge": "^3.4.0",
    "tw-animate-css": "^1.4.0",
  };
  for (const [dep, version] of Object.entries(requiredPeerDeps)) {
    if (!pkg.dependencies[dep]) {
      pkg.dependencies[dep] = version;
    }
  }

  writeJson(targetPkgPath, pkg);
  console.log(`[export-custom-ui] Updated ${targetPkgPath} with custom @groundui/react & @groundui/styles (${manifest.version}).`);
}

console.log(`[export-custom-ui] Exported custom GroundUI (${manifest.version}) + G2 Shape System to: ${targetDir}`);
