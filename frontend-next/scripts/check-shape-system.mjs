import assert from "node:assert/strict";
import {readFile, readdir} from "node:fs/promises";
import {dirname, extname, join, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import postcss from "postcss";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(scriptDir, "..");
const repositoryRoot = resolve(frontendRoot, "..");
const scanRoots = [
  join(frontendRoot, "app"),
  join(frontendRoot, "styles"),
  join(repositoryRoot, "vendor", "groundui", "packages", "styles", "utilities"),
  join(repositoryRoot, "vendor", "groundui", "packages", "styles", "themes", "default"),
  join(repositoryRoot, "vendor", "groundui", "packages", "styles", "components"),
];

const excludedPathPrefixes = [
  "frontend-next/styles/vendor/",
  "frontend-next/node_modules/",
  "frontend-next/.next/",
];
const explicitFileExclusions = new Set([
  "frontend-next/app/app/_features/calendar-page/_components/workspace-modes/email/workspace-main/mailBodyQuoted.ts",
]);

const roundedUtilityPattern = /(?:^|[^\w-])(?:[\w-]+:)*!?rounded(?:-(?:\[[^\]]+\]|[\w-]+))?(?=\s|["'`]|$)/g;
const legacyShapePattern = /\b(?:shape-continuous-rounded|shape-continuous-capsule)\b|--shape-(?:curve-continuous|radius-capsule|radius-circle|radius-scale)\b|--shape-engine-kind\s*:\s*(?:superellipse|capsule)\b/;
const radiusTokenValues = new Map([
  ["compact", 4],
  ["control-sm", 6],
  ["control-md", 8],
  ["control-lg", 16],
  ["surface-sm", 12],
  ["surface", 28],
  ["overlay", 16],
  ["select-popup", 32],
  ["modal", 36],
]);

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
}

function lineNumber(source, offset) {
  return source.slice(0, offset).split("\n").length;
}

function lengthInPx(value) {
  const normalized = value.trim();
  const px = normalized.match(/^(\d+(?:\.\d+)?)px$/);
  if (px) return Number(px[1]);
  const rem = normalized.match(/^(\d+(?:\.\d+)?)rem$/);
  if (rem) return Number(rem[1]) * 16;
  const spacing = normalized.match(/^(\d+(?:\.\d+)?)$/);
  if (spacing) return Number(spacing[1]) * 4;
  return null;
}

function fixedAxisSizes(classes) {
  const axes = {width: null, height: null};
  for (const token of classes.match(/[^\s;]+/g) ?? []) {
    const match = token.match(/^(size|w|h)-(?:\[([^\]]+)\]|(\d+(?:\.\d+)?|px))$/);
    if (!match) continue;
    const value = match[2] ?? match[3];
    const pixels = value === "px" ? 1 : lengthInPx(value);
    if (pixels === null) continue;
    if (match[1] === "size" || match[1] === "w") axes.width = pixels;
    if (match[1] === "size" || match[1] === "h") axes.height = pixels;
  }
  for (const match of classes.matchAll(/(?:^|\s)(width|inline-size|height|block-size)\s*:\s*(\d+(?:\.\d+)?(?:px|rem))/g)) {
    const axis = match[1] === "width" || match[1] === "inline-size" ? "width" : "height";
    axes[axis] = lengthInPx(match[2]);
  }
  return axes;
}

function declarationsFor(rule) {
  const parts = [];
  for (const node of rule.nodes ?? []) {
    if (node.type === "atrule" && node.name === "apply") parts.push(node.params);
    if (node.type === "decl") parts.push(`${node.prop}: ${node.value}`);
  }
  return parts.join(" ");
}

function radiusUseFor(rule) {
  return (rule.nodes ?? []).flatMap((node) => {
    if (node.type === "atrule" && node.name === "apply") return [node.params];
    if (node.type === "decl" && /^border-(?:.*-)?radius$/.test(node.prop)) return [node.value];
    return [];
  }).join(" ");
}

function ancestorDeclarations(rule) {
  const parts = [];
  let current = rule.parent;
  while (current && current.type !== "root") {
    if (current.type === "rule") parts.push(declarationsFor(current));
    current = current.parent;
  }
  return parts.join(" ");
}

function knownRadiusTokens(text) {
  const tokens = new Set();
  for (const match of text.matchAll(/--shape-radius-([\w-]+)/g)) {
    if (radiusTokenValues.has(match[1])) tokens.add(match[1]);
  }
  for (const match of text.matchAll(/\bshape-radius-([\w-]+)\b/g)) {
    if (radiusTokenValues.has(match[1])) tokens.add(match[1]);
  }
  return tokens;
}

function inspectSource(source, filePath) {
  const clean = stripComments(source);
  const failures = [];
  for (const match of clean.matchAll(roundedUtilityPattern)) {
    failures.push({filePath, line: lineNumber(clean, match.index ?? 0), message: `legacy radius utility: ${match[0].trim()}`});
  }
  const oldShape = legacyShapePattern.exec(clean);
  if (oldShape) failures.push({filePath, line: lineNumber(clean, oldShape.index ?? 0), message: `retired shape API: ${oldShape[0]}`});
  if (extname(filePath) !== ".css") {
    for (const match of clean.matchAll(/\bborderRadius\s*:\s*(?:"([^"]+)"|'([^']+)'|(\d+(?:\.\d+)?))/g)) {
      const value = match[1] ?? match[2] ?? match[3];
      if (value === "0" || value === "0px") continue;
      failures.push({filePath, line: lineNumber(clean, match.index ?? 0), message: `inline radius bypasses semantic shape utilities: ${value}`});
    }
    if (extname(filePath) === ".tsx") {
      for (const match of clean.matchAll(/className\s*=\s*(["'`])([\s\S]*?)\1/g)) {
        const classes = match[2];
        if (!/(?:^|\s)shape-circle(?:\s|$)/.test(classes)) continue;
        const axes = fixedAxisSizes(classes);
        if (axes.width !== null && axes.height !== null && Math.abs(axes.width - axes.height) > 0.01) {
          failures.push({filePath, line: lineNumber(clean, match.index ?? 0), message: `shape-circle requires a square box, got ${axes.width}x${axes.height}px`});
        }
      }
    }
    return failures;
  }

  let root;
  try {
    root = postcss.parse(clean, {from: filePath});
  } catch (error) {
    failures.push({filePath, line: error.line ?? 1, message: `CSS parse failed: ${error.reason ?? error.message}`});
    return failures;
  }

  root.walkRules((rule) => {
    const relevant = declarationsFor(rule);
    const context = `${relevant} ${ancestorDeclarations(rule)}`;
    if (filePath.endsWith("themes/default/variables.css")) return;
    const pseudoElement = /::[\w-]+/.test(rule.selector);

    for (const declaration of rule.nodes ?? []) {
      if (declaration.type !== "decl" || !/^border-(?:.*-)?radius$/.test(declaration.prop)) continue;
      const value = declaration.value.trim();
      if (/^(?:0|0px|inherit|initial|unset)$/i.test(value)) continue;
      const hasPillRole = /(?:^|\s)shape-pill(?:\s|$)|--shape-engine-kind\s*:\s*pill\b/.test(context);
      const hasCircleRole = /(?:^|\s)shape-circle(?:\s|$)|--shape-engine-kind\s*:\s*circle\b/.test(context);
      const hasShapeRole = /(?:^|\s)shape-(?:pill|squircle|circle|concentric)(?:\s|$)|--shape-engine-kind\s*:\s*(?:pill|squircle|circle|concentric)\b/.test(context);
      if (/--shape-radius-pill|--calendar-event-card-accent-radius|9999px/.test(value) && !hasPillRole && !pseudoElement) {
        failures.push({filePath, line: declaration.source?.start?.line ?? rule.source?.start?.line ?? 1, message: "pill radius requires explicit shape-pill role"});
      } else if (/50%/.test(value) && !hasCircleRole && !pseudoElement) {
        failures.push({filePath, line: declaration.source?.start?.line ?? rule.source?.start?.line ?? 1, message: "50% radius requires explicit shape-circle role"});
      } else if (/var\(--(?:shape|calendar)-/.test(value) && !hasShapeRole && !pseudoElement) {
        failures.push({filePath, line: declaration.source?.start?.line ?? rule.source?.start?.line ?? 1, message: "semantic radius requires an explicit shape role"});
      } else if (!/var\(--(?:shape|calendar)-/.test(value) && !hasShapeRole && !pseudoElement) {
        failures.push({filePath, line: declaration.source?.start?.line ?? rule.source?.start?.line ?? 1, message: `non-semantic radius declaration: ${declaration.toString()}`});
      }
    }

    const radiusUse = radiusUseFor(rule);
    const radiusTokens = knownRadiusTokens(radiusUse);
    if (/(?:^|\s)shape-circle(?:\s|$)/.test(relevant)) {
      const axes = fixedAxisSizes(relevant);
      if (axes.width !== null && axes.height !== null && Math.abs(axes.width - axes.height) > 0.01) {
        failures.push({filePath, line: rule.source?.start?.line ?? 1, message: `shape-circle requires a square box, got ${axes.width}x${axes.height}px`});
      }
    }
    if (!radiusTokens.size) return;

    const hasPill = /(?:^|\s)shape-pill(?:\s|$)|--shape-engine-kind\s*:\s*pill\b/.test(relevant);
    const hasCircle = /(?:^|\s)shape-circle(?:\s|$)|--shape-engine-kind\s*:\s*circle\b/.test(relevant);
    const hasCurveRole = /(?:^|\s)shape-(?:squircle|circle|concentric|pill)(?:\s|$)|--shape-engine-kind\s*:\s*(?:squircle|circle|concentric|pill)\b/.test(context);
    const line = rule.source?.start?.line ?? 1;
    if (/--shape-radius-pill/.test(radiusUse) && !hasPill && !pseudoElement) {
      failures.push({filePath, line, message: "shape-radius-pill requires explicit shape-pill role"});
    }
    if (hasPill || hasCircle) {
      failures.push({filePath, line, message: `${hasCircle ? "Circle" : "Pill"} must not also specify a numeric shape-radius token`});
      return;
    }
    if (!hasCurveRole && !/corner-shape\s*:/.test(relevant)) {
      failures.push({filePath, line, message: "numeric shape-radius requires explicit shape-squircle role"});
    }

  });

  return failures;
}

async function walk(directory) {
  const entries = await readdir(directory, {withFileTypes: true});
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else if ([".css", ".ts", ".tsx"].includes(extname(entry.name))) files.push(path);
  }
  return files;
}

function runSelfTest() {
  assert.equal(inspectSource('<div className="shape-pill shape-circle" />', "ok.tsx").length, 0);
  assert.equal(inspectSource('<div className="shape-continuous-rounded" />', "bad.tsx").length, 1);
  assert.equal(inspectSource('<div className="rounded-full" />', "bad.tsx").length, 1);
  assert.equal(inspectSource(".ok { @apply h-9 shape-squircle shape-radius-control-md; }", "ok.css").length, 0);
  assert.equal(inspectSource(".ok { @apply size-5 shape-squircle shape-radius-control-lg; }", "ok.css").length, 0);
  assert.equal(inspectSource(".ok { @apply h-1 shape-squircle shape-radius-compact; }", "ok.css").length, 0);
  assert.equal(inspectSource('const style = { borderRadius: "8px" };', "bad.tsx").length, 1);
  assert.equal(inspectSource('<div className="h-8 w-6 shape-circle" />', "bad.tsx").length, 1);
  assert.equal(inspectSource(".bad { @apply size-5 shape-pill shape-radius-control-md; }", "bad.css").length, 1);
  assert.equal(inspectSource(".ok { @apply shape-pill; border-radius: 9999px; }", "ok.css").length, 0);
  assert.equal(inspectSource(".ok { --shape-engine-kind: circle; border-radius: 50%; }", "ok.css").length, 0);
  assert.equal(inspectSource(".bad { --shape-engine-kind: squircle; border-radius: var(--shape-radius-pill); }", "bad.css").length, 1);
  assert.equal(inspectSource(".bad { border-radius: 4px; }", "bad.css").length, 1);
}

runSelfTest();

const files = (await Promise.all(scanRoots.map(walk))).flat();
const failures = [];
for (const file of files) {
  const repositoryPath = relative(repositoryRoot, file).replaceAll("\\", "/");
  if (excludedPathPrefixes.some((prefix) => repositoryPath.startsWith(prefix)) || explicitFileExclusions.has(repositoryPath)) continue;
  failures.push(...inspectSource(await readFile(file, "utf8"), repositoryPath));
}

if (failures.length > 0) {
  console.error("Shape system violations:\n");
  for (const failure of failures) console.error(`- ${failure.filePath}:${failure.line} ${failure.message}`);
  process.exitCode = 1;
} else {
  console.log(`Shape system check passed (${files.length} source files scanned).`);
}
