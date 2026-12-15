/** @vitest-environment jsdom */
import {afterEach, describe, expect, it, vi} from "vitest";
import {installShapeRuntime} from "./runtime";

let cleanup: (() => void) | undefined;

class TestResizeObserver {
  static latest: TestResizeObserver | undefined;
  constructor(private readonly callback: ResizeObserverCallback) {
    TestResizeObserver.latest = this;
  }
  observe(target: Element) {
    const style = getComputedStyle(target);
    const width = Number.parseFloat(style.width) || 32;
    const height = Number.parseFloat(style.height) || 32;
    this.notify(target, width, height);
  }
  notify(target: Element, width: number, height: number) {
    this.callback([{
      target,
      borderBoxSize: [{inlineSize: width, blockSize: height}],
    } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
  unobserve() {}
  disconnect() {}
}

function installDomRuntime(g2: boolean) {
  vi.stubGlobal("CSS", {supports: vi.fn(() => g2)});
  vi.stubGlobal("ResizeObserver", TestResizeObserver);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 0));
  vi.stubGlobal("cancelAnimationFrame", (handle: number) => window.clearTimeout(handle));
  cleanup = installShapeRuntime(document);
}

async function waitForFrame() {
  await new Promise((resolve) => window.setTimeout(resolve, 5));
}

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  TestResizeObserver.latest = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("shape runtime render selection and dimension lint", () => {
  it("preserves component-owned clipping on a slider fill during render and cleanup", async () => {
    document.body.innerHTML = '<div data-slot="slider-fill" data-shape-engine="pill" style="width:100px;height:20px;border-radius:9999px;clip-path:inset(0 35% 0 0)"></div>';
    const fill = document.querySelector<HTMLElement>('[data-slot="slider-fill"]')!;
    installDomRuntime(true);
    await waitForFrame();
    expect(fill.dataset.shapeRenderer).toBe("border-shape");
    expect(fill.style.clipPath).toBe("inset(0 35% 0 0)");
    cleanup?.();
    cleanup = undefined;
    expect(fill.style.clipPath).toBe("inset(0 35% 0 0)");
  });

  it("reads the final inline shape signature once when motion writes several properties in a frame", async () => {
    document.body.innerHTML = '<div data-shape-engine="squircle" style="width:80px;height:40px;--shape-radius:16px;border-radius:16px"></div>';
    installDomRuntime(true);
    await waitForFrame();
    const element = document.querySelector<HTMLElement>("[data-shape-engine]")!;
    const read = vi.spyOn(element.style, "getPropertyValue");
    for (let i = 0; i < 10; i++) {
      element.style.opacity = `${i / 10}`;
      element.style.transform = `translateY(${i}px)`;
    }
    await Promise.resolve();
    expect(read.mock.calls.filter(([name]) => name === "--shape-radius")).toHaveLength(1);
  });

  it("renders a fixed G2 path without warning for a radius over half the short side", async () => {
    document.body.innerHTML = '<div data-shape-engine="squircle" style="width:28px;height:28px;--shape-radius:16px;--shape-container-radius:16px;--shape-container-owner:1;border-radius:16px"></div>';
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    installDomRuntime(true);
    await waitForFrame();

    const element = document.querySelector<HTMLElement>("[data-shape-engine]")!;
    expect(element.style.getPropertyValue("border-shape")).toMatch(/^path\("M/);
    expect(element.dataset.shapeRenderer).toBe("border-shape");
    expect(element.dataset.shapeRadiusLint).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  it("renders the unified G2 border-shape path for standalone Squircles and morphs to Pill at large radius", async () => {
    document.body.innerHTML = [
      '<div id="sq" data-shape-engine="squircle" style="width:80px;height:40px;--shape-radius:16px;border-radius:16px"></div>',
      '<div id="sq-pill" data-shape-engine="squircle" style="width:80px;height:40px;--shape-radius:9999px;border-radius:9999px"></div>',
      '<div id="pill" data-shape-engine="pill" style="width:80px;height:40px;border-radius:9999px"></div>',
    ].join("");
    installDomRuntime(true);
    await waitForFrame();

    const sq = document.getElementById("sq")!;
    const sqPill = document.getElementById("sq-pill")!;
    const pill = document.getElementById("pill")!;
    expect(sq.style.getPropertyValue("border-shape")).toMatch(/^path\("M/);
    expect(sq.dataset.shapeRenderer).toBe("border-shape");
    expect(sqPill.style.getPropertyValue("border-shape")).toBe(pill.style.getPropertyValue("border-shape"));
    expect(sq.style.getPropertyValue("border-shape")).not.toBe(pill.style.getPropertyValue("border-shape"));
  });

  it("uses parent offset rules instead of the standalone radius lint for Concentric children", async () => {
    document.body.innerHTML = '<div data-shape-engine="squircle" style="width:80px;height:40px;--shape-radius:20px;--shape-container-radius:20px;--shape-container-owner:1;border-radius:20px"><div data-shape-engine="concentric" style="width:24px;height:24px;--shape-radius:20px;border-radius:20px"></div></div>';
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    installDomRuntime(true);
    await waitForFrame();

    const child = document.querySelector<HTMLElement>('[data-shape-engine="concentric"]')!;
    expect(child.dataset.shapeRadiusLint).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  it("uses corrected native round fallback without emitting a G2 path", async () => {
    document.body.innerHTML = '<div data-shape-engine="squircle" style="width:80px;height:40px;--shape-radius:16px;border-radius:16px"></div>';
    installDomRuntime(false);
    await waitForFrame();

    const element = document.querySelector<HTMLElement>("[data-shape-engine]")!;
    expect(element.style.getPropertyValue("border-shape")).toBe("");
    expect(element.dataset.shapeRenderer).toBe("border-radius");
    expect(document.documentElement.style.getPropertyValue("--shape-fallback-radius-scale")).toBe("0.7374");
    expect(document.documentElement.style.getPropertyValue("--shape-rendered-corner-shape")).toBe("round");
  });

  it("leaves Circle on the browser-independent 50% renderer and warns on a non-square box", async () => {
    document.body.innerHTML = '<div data-shape-engine="circle" style="width:30px;height:20px;border-radius:50%"></div>';
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    installDomRuntime(true);
    await waitForFrame();

    const element = document.querySelector<HTMLElement>("[data-shape-engine]")!;
    expect(element.style.getPropertyValue("border-shape")).toBe("");
    expect(element.dataset.shapeRenderer).toBe("border-radius");
    expect(element.dataset.shapeCircleLint).toBe("circle-box-not-square");
    expect(warn).toHaveBeenCalledOnce();
  });

  it("keeps border-shape intact during resize and skips non-concentric descendants", async () => {
    document.body.innerHTML = '<div id="surface" data-shape-engine="squircle" style="width:200px;height:80px;--shape-radius:24px;--shape-container-owner:1;border-radius:24px"><button id="pill" data-shape-engine="pill" style="width:64px;height:32px;border-radius:9999px"></button></div>';
    installDomRuntime(true);
    await waitForFrame();

    const surface = document.getElementById("surface")!;
    const pill = document.getElementById("pill")!;
    const initialSurfacePath = surface.style.getPropertyValue("border-shape");
    const initialPillPath = pill.style.getPropertyValue("border-shape");
    expect(initialSurfacePath).toMatch(/^path\("M/);
    expect(initialPillPath).toMatch(/^path\("M/);

    const computedStyleSpy = vi.spyOn(window, "getComputedStyle");
    TestResizeObserver.latest!.notify(surface, 200, 160);
    // Do not strip border-shape before the animation frame flushes the updated path.
    expect(surface.style.getPropertyValue("border-shape")).toBe(initialSurfacePath);
    expect(pill.style.getPropertyValue("border-shape")).toBe(initialPillPath);

    await waitForFrame();
    expect(surface.style.getPropertyValue("border-shape")).not.toBe(initialSurfacePath);
    expect(pill.style.getPropertyValue("border-shape")).toBe(initialPillPath);
    expect(computedStyleSpy).not.toHaveBeenCalled();
  });

  it("synchronously updates border-shape from G2 Pill at trigger dimensions to target G2 Squircle radius when entering or exiting", async () => {
    document.body.innerHTML = [
      '<div id="pill-trigger" data-shape-engine="pill" style="width:180px;height:36px;border-radius:9999px"></div>',
      '<div id="popup" class="glass-surface" data-shape-engine="squircle" style="width:240px;height:200px;--shape-radius:20px;border-radius:20px"><span id="glass-outline" class="shape-inherit" data-slot="glass-outline" data-shape-engine="squircle" style="width:240px;height:200px;border-radius:20px"></span></div>',
    ].join("");
    installDomRuntime(true);
    await waitForFrame();

    const pillTrigger = document.getElementById("pill-trigger")!;
    const popup = document.getElementById("popup")!;
    const glassOutline = document.getElementById("glass-outline")!;
    const pillTriggerPath = pillTrigger.style.getPropertyValue("border-shape");
    const unlockedPopupPath = popup.style.getPropertyValue("border-shape");
    expect(pillTriggerPath).toMatch(/^path\("M/);
    expect(unlockedPopupPath).not.toBe(pillTriggerPath);
    expect(glassOutline.style.getPropertyValue("border-shape")).toBe(unlockedPopupPath);

    // Lock popup to trigger dimensions and Pill radius in entering phase without firing ResizeObserver yet.
    popup.dataset.motionPhase = "entering";
    popup.dataset.motionRadius = "50.4";
    popup.style.width = "180px";
    popup.style.height = "36px";
    await Promise.resolve();
    expect(popup.style.getPropertyValue("border-shape")).toBe(pillTriggerPath);
    expect(popup.style.getPropertyValue("--shape-clip-path")).toBe(pillTriggerPath.replace(/ border-box$/, ""));
    expect(popup.style.getPropertyValue("clip-path")).toBe("");
    expect(glassOutline.style.getPropertyValue("border-shape")).toBe(pillTriggerPath);

    // Mid-animation frame: morphing radius between Pill and target Squircle.
    popup.dataset.motionRadius = "35";
    popup.style.width = "210px";
    popup.style.height = "118px";
    await Promise.resolve();
    const midPath = popup.style.getPropertyValue("border-shape");
    expect(midPath).not.toBe(pillTriggerPath);
    expect(midPath).not.toBe(unlockedPopupPath);
    expect(popup.style.getPropertyValue("--shape-clip-path")).toBe(midPath.replace(/ border-box$/, ""));
    expect(popup.style.getPropertyValue("clip-path")).toBe("");
    expect(glassOutline.style.getPropertyValue("border-shape")).toBe(midPath);

    // Settle open: restores target G2 Squircle path on both popup and glass-outline.
    delete popup.dataset.motionRadius;
    popup.style.width = "240px";
    popup.style.height = "200px";
    popup.dataset.motionPhase = "open";
    await Promise.resolve();
    expect(popup.style.getPropertyValue("border-shape")).toBe(unlockedPopupPath);
    expect(popup.style.getPropertyValue("--shape-clip-path")).toBe(unlockedPopupPath.replace(/ border-box$/, ""));
    expect(popup.style.getPropertyValue("clip-path")).toBe("");
    expect(glassOutline.style.getPropertyValue("border-shape")).toBe(unlockedPopupPath);
  });
  it("keeps a glass outline on its host's G2 path even when the outline's own resolved radius is stale", async () => {
    // The outline inherits its radius; when first discovered mid-morph it can cache the
    // droplet's large pill radius. Its own resize must still reuse the host geometry.
    document.body.innerHTML = '<div id="popup" class="liquid-glass-surface" data-shape-engine="squircle" style="width:240px;height:200px;--shape-radius:20px;border-radius:20px"><span id="glass-outline" class="shape-inherit" data-slot="glass-outline" data-shape-engine="squircle" style="width:240px;height:200px;border-radius:72px"></span></div>';
    installDomRuntime(true);
    await waitForFrame();

    const popup = document.getElementById("popup")!;
    const glassOutline = document.getElementById("glass-outline")!;
    const hostPath = popup.style.getPropertyValue("border-shape");
    expect(hostPath).toMatch(/^path\("M/);

    TestResizeObserver.latest!.notify(glassOutline, 240, 200);
    await waitForFrame();
    expect(glassOutline.style.getPropertyValue("border-shape")).toBe(hostPath);
  });});
