import {existsSync, readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe, expect, it} from "vitest";

const repositoryRoot = resolve(process.cwd(), "..");
const frontendRoot = resolve(repositoryRoot, "frontend-next");
const stylesRoot = resolve(repositoryRoot, "vendor/groundui/packages/styles");

const readStyles = (path: string) => readFileSync(resolve(stylesRoot, path), "utf8");
const readFrontend = (path: string) => readFileSync(resolve(frontendRoot, path), "utf8");

function utilityBlock(source: string, name: string) {
  const start = source.indexOf(`@utility ${name} {`);
  expect(start, `${name} utility should exist`).toBeGreaterThanOrEqual(0);
  const nextUtility = source.indexOf("\n@utility ", start + 1);
  const nextSupports = source.indexOf("\n@supports ", start + 1);
  const ends = [nextUtility, nextSupports].filter((index) => index >= 0);
  return source.slice(start, ends.length ? Math.min(...ends) : source.length);
}

describe("fixed UI shape roles", () => {
  const variables = readStyles("themes/default/variables.css");
  const utilities = readStyles("utilities/index.css");

  it("defines fixed n=3 and role-specific radius tokens", () => {
    const expected = [
      ["--shape-radius-compact", "0.25rem"],
      ["--shape-radius-control-sm", "0.375rem"],
      ["--shape-radius-control-md", "0.5rem"],
      ["--shape-radius-control-lg", "1rem"],
      ["--shape-radius-surface-sm", "0.75rem"],
      ["--shape-radius-surface", "28px"],
      ["--shape-radius-overlay", "1rem"],
      ["--shape-radius-select-popup", "var(--shape-radius-modal)"],
      ["--shape-radius-modal", "2.25rem"],
      ["--shape-radius-pill", "9999px"],
    ];
    for (const [token, value] of expected) expect(variables).toContain(`${token}: ${value};`);
    expect(variables).toContain("--shape-curve-squircle: superellipse(1.584963);");
    expect(variables).toContain("--shape-fallback-radius-scale: 0.7374;");
    expect(variables).not.toContain("shape-radius-circle");
    expect(variables).not.toContain("shape-radius-scale");
  });

  it("provides three explicit renderer choices and an independent Circle", () => {
    const pill = utilityBlock(utilities, "shape-pill");
    const circle = utilityBlock(utilities, "shape-circle");
    const squircle = utilityBlock(utilities, "shape-squircle");
    const concentric = utilityBlock(utilities, "shape-concentric");

    expect(pill).toContain("--shape-engine-kind: pill;");
    expect(pill).toContain("border-radius: var(--shape-radius);");
    expect(circle).toContain("--shape-engine-kind: circle;");
    expect(circle).toContain("aspect-ratio: 1;");
    expect(circle).toContain("border-radius: 50%;");
    expect(squircle).toContain("--shape-engine-kind: squircle;");
    expect(squircle).toContain("--shape-rendered-corner-shape");
    expect(concentric).toContain("--shape-engine-kind: concentric;");
    expect(concentric).toContain("var(--shape-container-radius) * var(--shape-fallback-radius-scale)");
    expect(utilities).not.toContain("shape-continuous-rounded");
    expect(utilities).not.toContain("shape-continuous-capsule");
  });

  it("selects one of six G2/fallback modes and keeps Circle browser-independent", () => {
    expect(utilities).toContain("--shape-fallback-radius-scale: 0.7374;");
    expect(utilities).toContain("--shape-rendered-corner-shape: round;");
    expect(utilities).toContain("--shape-rendered-corner-shape: var(--shape-curve-squircle);");

    const button = readStyles("components/button.css");
    const avatar = readStyles("components/avatar.css");
    const modal = readStyles("components/modal.css");
    const group = readStyles("components/button-group.css");
    const tabs = readStyles("components/tabs.css");
    const radio = readStyles("components/radio.css");
    const slider = readStyles("components/slider.css");
    const switchStyles = readStyles("components/switch.css");

    expect(button).toContain("shape-pill");
    expect(button).toContain(".button--icon-only");
    expect(button).toContain("shape-circle");
    expect(avatar).toContain("shape-circle");
    expect(modal).toContain("shape-container shape-squircle shape-radius-modal");
    expect(group).toContain("shape-pill shape-edge-inline-start");
    expect(group).toContain("shape-circle");
    expect(tabs).toContain(".tabs__indicator");
    expect(tabs).toContain("shape-pill");
    expect(radio).toContain("shape-circle");
    expect(slider).toContain("shape-pill bg-default");
    expect(slider).toContain("control-thumb-surface");
    expect(switchStyles).toContain("shape-pill");
    expect(switchStyles).toContain("control-thumb-surface");
    expect(utilities).toContain("@apply shape-circle bg-accent-foreground;");
  });

  it("connects unified G2 geometry and circle box lint to the frontend runtime", () => {
    const providers = readFrontend("app/providers.tsx");
    const runtime = readFrontend("app/lib/shape-system/runtime.ts");
    const geometry = readFrontend("app/lib/shape-system/geometry.ts");
    const shapeCheck = readFrontend("scripts/check-shape-system.mjs");
    expect(providers).toContain("installShapeRuntime(document)");
    expect(runtime).toContain("createPillShape");
    expect(runtime).toContain("createSquircleShape");
    expect(runtime).toContain("createCircleShape");
    expect(runtime).toContain("shapeCircleLint");
    expect(geometry).toContain("export function createUnifiedG2Shape");
    expect(geometry).toContain("export function createPillShape");
    expect(geometry).toContain("export function createSquircleShape");
    expect(geometry).not.toContain("shapeProfile");
    expect(geometry).not.toContain("PILL_RADIUS_START");
    expect(shapeCheck).toContain("shape-circle requires a square box");
    expect(existsSync(resolve(frontendRoot, "public/worklets/smooth-pill.js"))).toBe(false);
    expect(providers).not.toContain("paintWorklet");
  });
});
