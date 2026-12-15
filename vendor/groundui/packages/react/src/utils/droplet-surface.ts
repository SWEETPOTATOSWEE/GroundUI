import {getDropletFrame, getDropletGeometry, type DropletGeometry, type DropletPlacement} from "./droplet-geometry";
import {getDynamicPressTargetRect} from "./dynamic-press";

function capture(element: HTMLElement | SVGElement, properties: string[]) {
  const original = properties.map((property) => ({property,
    value: element.style.getPropertyValue(property), priority: element.style.getPropertyPriority(property)}));
  return () => original.forEach(({property, value, priority}) => {
    if (value) element.style.setProperty(property, value, priority);
    else element.style.removeProperty(property);
  });
}
const pixels = (value: string) => parseFloat(value) || 0;
const parseRadiusPx = (raw: string) => {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const num = parseFloat(trimmed);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return trimmed.endsWith("rem") ? num * 16 : num;
};
const isVisibleColor = (value: string | undefined | null): value is string => {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed !== "" &&
    trimmed !== "transparent" &&
    trimmed !== "rgba(0, 0, 0, 0)" &&
    trimmed !== "rgb(0 0 0 / 0)" &&
    !/\/\s*0(?:\.0+)?\s*\)$/.test(trimmed)
  );
};
const isVisibleShadow = (value: string | undefined | null): value is string => {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "none") return false;
  const withoutTransparent = trimmed
    .replace(/rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0(?:\.0+)?\s*\)/gi, "")
    .replace(/rgb\(\s*0\s+0\s+0\s*\/\s*0(?:\.0+)?\s*\)/gi, "")
    .replace(/#0000\b/gi, "")
    .replace(/\btransparent\b/gi, "")
    .replace(/\binset\b/gi, "")
    .replace(/0(?:px)?/gi, "")
    .replace(/[,\s]/g, "");
  return withoutTransparent.length > 0;
};
// Keep each shadow's geometry fixed while only its color opacity changes.
function shadowOpacity(shadow: string, opacity: number): string {
  if (!shadow || shadow === "none") return "0 0 0 0 rgba(0, 0, 0, 0)";
  return shadow.replace(/(?:rgba?|color|lab|lch|oklab|oklch)\([^)]*\)|#[\da-f]{3,8}\b|\btransparent\b/gi,
    (color) => `color-mix(in srgb, ${color} ${opacity}%, transparent)`);
}
const parseRgba = (color: string): [number, number, number, number] | null => {
  const match = color
    .trim()
    .match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*(\d+(?:\.\d+)?))?\s*\)$/i);
  if (!match) return null;
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] !== undefined ? Number(match[4]) : 1,
  ];
};
const blendColors = (triggerColor: string, surfaceColor: string, triggerWeight: number): string => {
  const w = Math.max(0, Math.min(1, triggerWeight));
  if (w >= 0.999) return triggerColor;
  const c1 = parseRgba(triggerColor);
  const c2 = parseRgba(surfaceColor);
  if (c1 && c2) {
    const r = Math.round(c2[0] + (c1[0] - c2[0]) * w);
    const g = Math.round(c2[1] + (c1[1] - c2[1]) * w);
    const b = Math.round(c2[2] + (c1[2] - c2[2]) * w);
    const a = Number((c2[3] + (c1[3] - c2[3]) * w).toFixed(4));
    return a >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  const pct = Number((w * 100).toFixed(2));
  return `color-mix(in oklab, ${triggerColor} ${pct}%, ${surfaceColor})`;
};

export type TriggerStyleSnapshot = {
  backgroundColor: string;
  hasTransparentBackground: boolean;
  isGlass: boolean;
  boxShadow: string;
  border: {width: string; style: string; color: string};
};

const INTERACTION_DATA_ATTRS = [
  "data-hovered",
  "data-pressed",
  "data-focus-visible",
  "data-focus-within",
  "data-focused",
  "data-focus",
  "data-active",
  "data-open",
  "aria-expanded",
] as const;

function createRestingProbe(el: HTMLElement | null): {
  probe: HTMLElement | null;
  cleanup: () => void;
} {
  if (!el || !el.parentElement) return {probe: el, cleanup: () => {}};
  const probe = el.cloneNode(false) as HTMLElement;
  for (const attr of INTERACTION_DATA_ATTRS) {
    probe.removeAttribute(attr);
  }
  probe.removeAttribute("id");
  probe.setAttribute("data-droplet-sampling", "true");
  probe.style.setProperty("position", "fixed", "important");
  probe.style.setProperty("top", "-9999px", "important");
  probe.style.setProperty("left", "-9999px", "important");
  probe.style.setProperty("pointer-events", "none", "important");
  probe.style.setProperty("visibility", "hidden", "important");
  probe.style.setProperty("transition", "none", "important");
  probe.style.setProperty("animation", "none", "important");
  el.parentElement.appendChild(probe);
  return {
    probe,
    cleanup: () => {
      probe.remove();
    },
  };
}

function hasActivePseudoState(el: HTMLElement | null): boolean {
  if (!el) return false;
  try {
    return el.matches(":hover, :focus, :focus-within, :focus-visible, :active");
  } catch {
    return false;
  }
}

function withCleanRestingTriggerState<T>(
  triggerEl: HTMLElement | null,
  inputShell: HTMLElement | null,
  fn: (restingTriggerEl: HTMLElement | null, restingInputShell: HTMLElement | null) => T,
): T {
  const saved: Array<{el: HTMLElement; attr: string; val: string | null}> = [];
  const ancestorTargets = new Set<HTMLElement>();
  for (const base of [triggerEl, inputShell]) {
    let curr = base?.parentElement ?? null;
    let depth = 0;
    while (curr && depth < 4) {
      ancestorTargets.add(curr);
      curr = curr.parentElement;
      depth += 1;
    }
  }
  for (const el of [triggerEl, inputShell, ...ancestorTargets]) {
    if (!el) continue;
    for (const attr of INTERACTION_DATA_ATTRS) {
      const val = el.getAttribute(attr);
      if (val !== null) {
        saved.push({el, attr, val});
        el.removeAttribute(attr);
      }
    }
  }
  const needsTriggerProbe = hasActivePseudoState(triggerEl);
  const needsInputProbe =
    Boolean(inputShell && inputShell !== triggerEl) &&
    (needsTriggerProbe || hasActivePseudoState(inputShell));
  const triggerProbe = needsTriggerProbe
    ? createRestingProbe(triggerEl)
    : {probe: triggerEl, cleanup: () => {}};
  const inputProbe = needsInputProbe
    ? createRestingProbe(inputShell)
    : {probe: inputShell ?? triggerProbe.probe, cleanup: () => {}};
  try {
    return fn(triggerProbe.probe, inputProbe.probe);
  } finally {
    triggerProbe.cleanup();
    inputProbe.cleanup();
    for (const {el, attr, val} of saved) {
      if (val === null) el.removeAttribute(attr);
      else el.setAttribute(attr, val);
    }
  }
}

const KNOWN_SCROLL_SLOTS = '[data-slot="glass-popover-scroll"], [role="listbox"], [role="menu"], [data-slot="list-box"], [data-slot="calendar-year-picker-grid"]';
const SCROLL_CANDIDATE_SELECTOR = `${KNOWN_SCROLL_SLOTS}, [class*="overflow-"], [class*="scrollbar"], [style*="overflow"]`;

// Final layout is measured once at rest; the popup starts at its trigger's dimensions, color, and pill curvature and expands into the popup without squishing inner content.
export function createDropletSurface(
  surface: HTMLElement,
  content: HTMLDivElement | null,
  trigger?: Element | null,
  initialTriggerSnapshot?: TriggerStyleSnapshot | null,
) {
  const rawTriggerEl = trigger instanceof HTMLElement ? trigger : null;
  const triggerEl =
    rawTriggerEl &&
    (rawTriggerEl.dataset["slot"] === "modal-trigger" ||
      rawTriggerEl.dataset["slot"] === "alert-dialog-trigger" ||
      rawTriggerEl.dataset["slot"] === "popover-trigger" ||
      rawTriggerEl.classList.contains("modal__trigger") ||
      rawTriggerEl.classList.contains("alert-dialog__trigger") ||
      rawTriggerEl.classList.contains("popover__trigger"))
      ? rawTriggerEl.querySelector<HTMLElement>('[data-slot="button"], button, [role="button"]') ?? rawTriggerEl
      : rawTriggerEl;
  const triggerContentChildren = triggerEl
    ? [...triggerEl.children].filter(
        (child): child is HTMLElement | SVGElement =>
          (child instanceof HTMLElement || child instanceof SVGElement) &&
          child.dataset["slot"] !== "glass-outline",
      )
    : [];
  const hasDirectTriggerText = triggerEl
    ? [...triggerEl.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()),
      )
    : false;
  const triggerGlassOutline = triggerEl?.querySelector<HTMLElement>(':scope > [data-slot="glass-outline"]') ?? null;
  const triggerInputShell = triggerEl?.querySelector<HTMLElement>(':scope > [data-slot="input"]') ?? null;
  const surfaceGlassOutline = surface.querySelector<HTMLElement>(':scope > [data-slot="glass-outline"]') ?? null;
  const surfaceIsGlass =
    surface.classList.contains("glass-surface") ||
    surface.classList.contains("glass-field") ||
    surface.classList.contains("liquid-glass-surface") ||
    surface.classList.contains("liquid-glass-field") ||
    Boolean(surfaceGlassOutline);

  let restoreSurface = () => {};
  let restoreSurfaceGlassOutline = () => {};
  let restoreContent = () => {};
  let restoreTriggerShell = () => {};
  let restoreTrigger = () => {};
  let triggerLocked = false;
  let triggerContentMirror: HTMLElement | null = null;
  let triggerContentPosition = {x: 0, y: 0};
  let mirrorNudge = {x: 0, y: 0};
  let removeMirrorScrollListener = () => {};
  let mirrorTransform = "";
  let scrollLayers: Array<{element: HTMLElement; restore: () => void}> = [];
  let geometry: DropletGeometry | null = null;
  let contentBox = {width: 0, height: 0, top: 0, left: 0};
  let syncedShadow = "";
  let popupShadow = "";
  let shadowAnimation: Animation | null = null;
  let syncedBorder = {width: "", style: "", color: ""};
  let surfaceBg = "";
  let triggerBg = "";
  let triggerHasTransparentBg = false;
  let triggerIsGlass = false;
  let triggerStyleSnapshot: TriggerStyleSnapshot | null = initialTriggerSnapshot ?? null;
  let originalInlineSurfaceBg = "";
  let originalInlineSurfaceBgImage = "";
  let originalInlineBoxShadow = "";
  let originalInlineBorderWidth = "";
  let originalInlineBorderStyle = "";
  let originalInlineBorderColor = "";
  let originalInlineGlassOutlineBlockWidth = "";
  let originalInlineGlassHighlightStrength = "";
  let originalInlineGlassHighlightLongStrength = "";
  let originalInlineLiquidGlassOutlineBlockWidth = "";
  let originalInlineLiquidGlassHighlightStrength = "";
  let originalInlineLiquidGlassHighlightLongStrength = "";
  let originalInlineSurfaceGlassOutlineOpacity = "";
  let anchor = {top: surface.style.top, bottom: surface.style.bottom};
  let locked = false;

  const lockTrigger = () => {
    if (!triggerEl || triggerLocked) return;
    const shellProperties = [
      "background",
      "background-color",
      "background-image",
      "border-color",
      "box-shadow",
      "backdrop-filter",
      "-webkit-backdrop-filter",
      "--glass-outline-block-width",
      "--liquid-glass-outline-block-width",
      "--glass-surface-opacity",
      "transform",
    ];
    const restoreShellProps = capture(triggerEl, shellProperties);
    const restoreInputShellProps = triggerInputShell ? capture(triggerInputShell, shellProperties) : () => {};
    const restoreContentProps = capture(triggerEl, [
      "opacity",
      "z-index",
      "--droplet-trigger-content-opacity",
    ]);
    const restoreChildren = triggerContentChildren.map((child) => capture(child, ["opacity"]));
    const restoreOutline = triggerGlassOutline ? capture(triggerGlassOutline, ["opacity"]) : () => {};
    triggerLocked = true;
    for (const shell of [triggerEl, triggerInputShell]) {
      if (!shell) continue;
      shell.style.backgroundColor = "transparent";
      shell.style.backgroundImage = "none";
      shell.style.borderColor = "transparent";
      shell.style.boxShadow = "none";
      shell.style.backdropFilter = "none";
      shell.style.setProperty("-webkit-backdrop-filter", "none");
      shell.style.setProperty("--glass-outline-block-width", "0px");
      shell.style.setProperty("--liquid-glass-outline-block-width", "0px");
      // The glass fill, backdrop and rim live on ::before. Leaving it painted under
      // the morphing popup doubles the glass (a brighter, hover-like shell) and shows
      // the trigger outline through the popup while it opens and closes.
      shell.style.setProperty("--glass-surface-opacity", "0");
      shell.style.transform = "none";
    }
    if (triggerGlassOutline) triggerGlassOutline.style.opacity = "0";
    let shellRestored = false;
    restoreTriggerShell = () => {
      if (shellRestored) return;
      shellRestored = true;
      restoreShellProps();
      restoreInputShellProps();
      restoreOutline();
    };
    restoreTrigger = () => {
      restoreTriggerShell();
      restoreContentProps();
      restoreChildren.forEach((fn) => fn());
      delete triggerEl.dataset["triggerContentOpacity"];
      triggerLocked = false;
      restoreTriggerShell = () => {};
      restoreTrigger = () => {};
    };
  };

  const removeTriggerMirror = () => {
    removeMirrorScrollListener();
    removeMirrorScrollListener = () => {};
    triggerContentMirror?.remove();
    triggerContentMirror = null;
    mirrorTransform = "";
  };

  const mountTriggerMirror = () => {
    if (!triggerEl || !geometry || triggerContentMirror) return;
    // A trigger inside a glass dialog cannot paint above a body-level popup,
    // regardless of its z-index. Present its current contents in the popup's
    // own stacking context while the shell morphs back into the trigger.
    const style = getComputedStyle(triggerEl);
    const mirror = triggerEl.cloneNode(true) as HTMLElement;
    mirror.removeAttribute("style");
    mirror.classList.remove("glass-surface", "glass-field", "liquid-glass-surface", "liquid-glass-field");
    for (const node of [mirror, ...mirror.querySelectorAll<HTMLElement>("*")]) {
      for (const attr of ["id", "name", "for", "aria-labelledby", "aria-describedby", "data-shape-engine"])
        node.removeAttribute(attr);
      node.removeAttribute("autofocus");
      if (node.matches("input, button, select, textarea, a, [tabindex]")) node.setAttribute("tabindex", "-1");
    }
    mirror.querySelector('[data-slot="glass-outline"]')?.remove();
    mirror.dataset["slot"] = "droplet-trigger-content";
    mirror.dataset["dropletSampling"] = "true";
    mirror.setAttribute("aria-hidden", "true");
    mirror.setAttribute("inert", "");
    Object.assign(mirror.style, {
      position: "fixed", left: `${triggerContentPosition.x}px`, top: `${triggerContentPosition.y}px`, margin: "0px",
      width: `${geometry.initialWidth}px`, height: `${geometry.initialHeight}px`,
      minWidth: "0px", minHeight: "0px", maxWidth: "none", maxHeight: "none",
      boxSizing: "border-box", padding: style.padding,
      display: style.display, alignItems: style.alignItems, justifyContent: style.justifyContent,
      flexDirection: style.flexDirection, gap: style.gap,
      font: style.font, color: style.color, letterSpacing: style.letterSpacing,
      textAlign: style.textAlign, textTransform: style.textTransform, whiteSpace: style.whiteSpace,
      direction: style.direction, borderWidth: style.borderWidth, borderStyle: style.borderStyle,
      borderColor: "transparent", background: "none", boxShadow: "none",
      pointerEvents: "none", zIndex: "100001", opacity: "0", willChange: "transform, opacity",
    });
    const inputShell = mirror.querySelector<HTMLElement>(':scope > [data-slot="input"]');
    if (inputShell) Object.assign(inputShell.style, {background: "none", borderColor: "transparent", boxShadow: "none"});
    triggerContentMirror = mirror;
    triggerEl.ownerDocument.body.appendChild(mirror);
    const updateMirrorPosition = () => {
      const rect = triggerEl.getBoundingClientRect();
      mirror.style.left = `${rect.left - mirrorNudge.x}px`;
      mirror.style.top = `${rect.top - mirrorNudge.y}px`;
    };
    triggerEl.ownerDocument.addEventListener("scroll", updateMirrorPosition, true);
    removeMirrorScrollListener = () => triggerEl.ownerDocument.removeEventListener("scroll", updateMirrorPosition, true);
  };

  let lastTriggerOpacity = "";
  let lastTriggerTransform = "";
  let lastTriggerZIndex = "";
  let borderShadowMode: "trigger" | "surface" | null = null;
  let primaryShadowPhase: "opening" | "closing" | null = null;

  const animatePrimaryShadow = (closing: boolean) => {
    const previous = shadowAnimation ? getComputedStyle(surface).boxShadow : "";
    shadowAnimation?.cancel();
    shadowAnimation = null;
    const triggerShadow = syncedShadow || "none";
    const from = closing ? popupShadow : triggerShadow;
    const to = closing ? triggerShadow : popupShadow;
    if (closing) surface.style.boxShadow = triggerShadow;
    else if (originalInlineBoxShadow) surface.style.boxShadow = originalInlineBoxShadow;
    else surface.style.removeProperty("box-shadow");
    if (typeof surface.animate !== "function" || surface.ownerDocument.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // Each list contains both shadow shapes, so interpolation changes only alpha.
    const start = previous || `${shadowOpacity(triggerShadow, closing ? 0 : 100)}, ${shadowOpacity(popupShadow, closing ? 100 : 0)}`;
    const end = `${shadowOpacity(triggerShadow, closing ? 100 : 0)}, ${shadowOpacity(popupShadow, closing ? 0 : 100)}`;
    if (from === to && !previous) return;
    shadowAnimation = surface.animate([{boxShadow: start}, {boxShadow: end}], {duration: 180, easing: "ease-out"});
    shadowAnimation.onfinish = () => {shadowAnimation = null;};
  };

  const paintTrigger = (opacity: number, nudgeX = 0, nudgeY = 0) => {
    if (!triggerEl) return;
    lockTrigger();
    const formatted = `${Number(opacity.toFixed(4))}`;
    if (formatted !== lastTriggerOpacity) {
      lastTriggerOpacity = formatted;
      triggerEl.dataset["triggerContentOpacity"] = formatted;
      triggerEl.style.setProperty("--droplet-trigger-content-opacity", formatted);
      if (triggerContentChildren.length > 0 && !hasDirectTriggerText) {
        for (const child of triggerContentChildren) {
          child.style.opacity = triggerContentMirror ? "0" : formatted;
        }
      } else {
        triggerEl.style.opacity = triggerContentMirror ? "0" : formatted;
      }
    }
    const nextTransform =
      nudgeX || nudgeY
        ? `translate3d(${Number(nudgeX.toFixed(2))}px, ${Number(nudgeY.toFixed(2))}px, 0px)`
        : "none";
    if (nextTransform !== lastTriggerTransform) {
      lastTriggerTransform = nextTransform;
      triggerEl.style.transform = nextTransform;
    }
    const nextZIndex = opacity > 0 ? "100001" : "";
    if (nextZIndex !== lastTriggerZIndex) {
      lastTriggerZIndex = nextZIndex;
      if (nextZIndex) {
        triggerEl.style.zIndex = nextZIndex;
      } else {
        triggerEl.style.removeProperty("z-index");
      }
    }
  };

  const applySyncedBorderAndShadow = () => {
    if (borderShadowMode === "trigger") return;
    borderShadowMode = "trigger";
    // A primary popup keeps its own shadow from the first frame of the morph.
    if (syncedShadow && (surfaceIsGlass || surface.dataset["triggerVariant"])) {
      surface.style.boxShadow = syncedShadow;
    }
    if (syncedBorder.width && syncedBorder.style) {
      surface.style.borderWidth = syncedBorder.width;
      surface.style.borderStyle = syncedBorder.style;
      surface.style.borderColor = syncedBorder.color;
    }
    surface.dataset["borderShadowSynced"] = "true";
  };

  const restoreSurfaceOwnBorderAndShadow = () => {
    if (borderShadowMode === "surface") return;
    borderShadowMode = "surface";
    if (originalInlineBoxShadow) {
      surface.style.boxShadow = originalInlineBoxShadow;
    } else {
      surface.style.removeProperty("box-shadow");
    }
    if (originalInlineBorderWidth) {
      surface.style.borderWidth = originalInlineBorderWidth;
    } else {
      surface.style.removeProperty("border-width");
    }
    if (originalInlineBorderStyle) {
      surface.style.borderStyle = originalInlineBorderStyle;
    } else {
      surface.style.removeProperty("border-style");
    }
    if (originalInlineBorderColor) {
      surface.style.borderColor = originalInlineBorderColor;
    } else {
      surface.style.removeProperty("border-color");
    }
    delete surface.dataset["borderShadowSynced"];
  };

  let restoreOpenBorderShadow = () => {};
  let lastHeightStr = "";
  let lastWidthStr = "";
  let lastRadiusStr = "";
  let lastMixStr = "";
  let lastBgStr = "";
  let lastGlassMixStr = "";
  let lastSurfaceTransformStr = "";
  let lastContentOpacityStr = "";
  let lastContentTransformStr = "";

  const resetPaintCache = () => {
    borderShadowMode = null;
    primaryShadowPhase = null;
    lastTriggerOpacity = "";
    lastTriggerTransform = "";
    lastTriggerZIndex = "";
    lastHeightStr = "";
    lastWidthStr = "";
    lastRadiusStr = "";
    lastMixStr = "";
    lastBgStr = "";
    lastGlassMixStr = "";
    lastSurfaceTransformStr = "";
    lastContentOpacityStr = "";
    lastContentTransformStr = "";
  };

  const settleOpen = () => {
    shadowAnimation?.cancel();
    shadowAnimation = null;
    removeTriggerMirror();
    resetPaintCache();
    restoreSurfaceGlassOutline();
    restoreSurfaceGlassOutline = () => {};
    restoreSurface();
    restoreSurface = () => {};
    restoreContent();
    restoreContent = () => {};
    restoreOpenBorderShadow();
    restoreOpenBorderShadow = () => {};
    if (!surfaceIsGlass) {
      restoreOpenBorderShadow = capture(surface, ["box-shadow", "border-width", "border-style", "border-color"]);
      if (surface.dataset["triggerVariant"] !== "ghost") {
        applySyncedBorderAndShadow();
      }
    } else {
      delete surface.dataset["borderShadowSynced"];
    }
    scrollLayers.forEach(({restore}) => restore());
    scrollLayers = [];
    locked = false;
    delete surface.dataset["motionRadius"];
    delete surface.dataset["triggerColorMix"];
    delete surface.dataset["dropletPositioned"];
    paintTrigger(0, 0, 0);
  };

  const restore = () => {
    shadowAnimation?.cancel();
    shadowAnimation = null;
    removeTriggerMirror();
    resetPaintCache();
    restoreOpenBorderShadow();
    restoreOpenBorderShadow = () => {};
    restoreSurfaceGlassOutline();
    restoreSurfaceGlassOutline = () => {};
    restoreSurface();
    restoreSurface = () => {};
    restoreContent();
    restoreContent = () => {};
    restoreTrigger();
    scrollLayers.forEach(({restore}) => restore());
    scrollLayers = [];
    locked = false;
    delete surface.dataset["borderShadowSynced"];
    delete surface.dataset["motionRadius"];
    delete surface.dataset["triggerColorMix"];
    delete surface.dataset["dropletPositioned"];
  };

  return {
    get geometry() {return geometry;},
    get triggerStyleSnapshot() {return triggerStyleSnapshot;},
    measure(placement: DropletPlacement) {
      if (locked && geometry) return geometry;
      // Placement belongs to React Aria; preserve its latest resolved coordinates.
      anchor = {top: surface.style.top, bottom: surface.style.bottom};
      originalInlineSurfaceBg = surface.style.backgroundColor;
      originalInlineSurfaceBgImage = surface.style.backgroundImage;
      originalInlineBoxShadow = surface.style.boxShadow;
      originalInlineBorderWidth = surface.style.borderWidth;
      originalInlineBorderStyle = surface.style.borderStyle;
      originalInlineBorderColor = surface.style.borderColor;
      originalInlineGlassOutlineBlockWidth = surface.style.getPropertyValue("--glass-outline-block-width");
      originalInlineGlassHighlightStrength = surface.style.getPropertyValue("--glass-highlight-strength");
      originalInlineGlassHighlightLongStrength = surface.style.getPropertyValue("--glass-highlight-long-strength");
      originalInlineLiquidGlassOutlineBlockWidth = surface.style.getPropertyValue("--liquid-glass-outline-block-width");
      originalInlineLiquidGlassHighlightStrength = surface.style.getPropertyValue("--liquid-glass-highlight-strength");
      originalInlineLiquidGlassHighlightLongStrength = surface.style.getPropertyValue("--liquid-glass-highlight-long-strength");
      originalInlineSurfaceGlassOutlineOpacity = surfaceGlassOutline?.style.opacity ?? "";
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const triggerRect = triggerEl ? getDynamicPressTargetRect(triggerEl) : null;
      const style = getComputedStyle(surface);
      popupShadow = style.boxShadow;
      const targetRadius =
        parseRadiusPx(surface.style.borderRadius) ||
        parseRadiusPx(style.getPropertyValue("--shape-radius")) ||
        parseRadiusPx(style.borderTopLeftRadius) ||
        36;
      const isModalDialogSurface =
        surface.dataset["slot"] === "modal-dialog" ||
        surface.classList.contains("modal__dialog") ||
        surface.dataset["slot"] === "alert-dialog-dialog" ||
        surface.classList.contains("alert-dialog__dialog");
      const isPositionedSurface = !isModalDialogSurface;
      surface.dataset["dropletPositioned"] = isPositionedSurface ? "true" : "false";
      const {left, right} = surface.style;
      const anchorsFromRight = (!left || left === "auto") && right && right !== "auto";
      geometry = getDropletGeometry(
        rect, placement, triggerRect, targetRadius, isModalDialogSurface, anchorsFromRight ? "right" : "left",
      );
      triggerContentPosition = {x: triggerRect?.left ?? rect.left, y: triggerRect?.top ?? rect.top};
      mirrorNudge = {x: 0, y: 0};

      surfaceBg = isVisibleColor(style.backgroundColor) ? style.backgroundColor : "";

      if (triggerStyleSnapshot) {
        triggerBg = triggerStyleSnapshot.backgroundColor;
        triggerHasTransparentBg = triggerStyleSnapshot.hasTransparentBackground;
        triggerIsGlass = triggerStyleSnapshot.isGlass;
        syncedShadow = triggerStyleSnapshot.boxShadow;
        syncedBorder = triggerStyleSnapshot.border;
      } else {
        withCleanRestingTriggerState(triggerEl, triggerInputShell, (restingTriggerEl, restingInputShell) => {
          const triggerStyle = restingTriggerEl ? getComputedStyle(restingTriggerEl) : null;
          const inputShellStyle = restingInputShell ? getComputedStyle(restingInputShell) : null;
          triggerIsGlass = Boolean(
            triggerGlassOutline ||
              triggerEl?.classList.contains("glass-surface") ||
              triggerEl?.classList.contains("glass-field") ||
              triggerEl?.classList.contains("liquid-glass-surface") ||
              triggerEl?.classList.contains("liquid-glass-field") ||
              triggerInputShell?.classList.contains("glass-surface") ||
              triggerInputShell?.classList.contains("glass-field") ||
              triggerInputShell?.classList.contains("liquid-glass-surface") ||
              triggerInputShell?.classList.contains("liquid-glass-field"),
          );
          const resolvedTriggerBg = isVisibleColor(triggerStyle?.backgroundColor)
            ? triggerStyle!.backgroundColor
            : isVisibleColor(inputShellStyle?.backgroundColor)
              ? inputShellStyle!.backgroundColor
              : "";
          triggerBg = resolvedTriggerBg;
          triggerHasTransparentBg = Boolean(triggerEl && !resolvedTriggerBg && !triggerIsGlass);

          const surfaceBorderW = pixels(style.borderTopWidth);
          const triggerBorderW = triggerStyle ? pixels(triggerStyle.borderTopWidth) : 0;
          const inputShellBorderW = inputShellStyle ? pixels(inputShellStyle.borderTopWidth) : 0;
          if (isVisibleShadow(triggerStyle?.boxShadow)) {
            syncedShadow = triggerStyle!.boxShadow;
          } else if (isVisibleShadow(inputShellStyle?.boxShadow)) {
            syncedShadow = inputShellStyle!.boxShadow;
          } else if (triggerEl || triggerInputShell) {
            syncedShadow = "none";
          } else {
            syncedShadow = isVisibleShadow(style.boxShadow) ? style.boxShadow : "";
          }
          if (
            triggerStyle &&
            triggerBorderW > 0 &&
            triggerStyle.borderTopStyle !== "none" &&
            isVisibleColor(triggerStyle.borderTopColor)
          ) {
            syncedBorder = {
              width: triggerStyle.borderTopWidth,
              style: triggerStyle.borderTopStyle,
              color: triggerStyle.borderTopColor,
            };
          } else if (
            inputShellStyle &&
            inputShellBorderW > 0 &&
            inputShellStyle.borderTopStyle !== "none" &&
            isVisibleColor(inputShellStyle.borderTopColor)
          ) {
            syncedBorder = {
              width: inputShellStyle.borderTopWidth,
              style: inputShellStyle.borderTopStyle,
              color: inputShellStyle.borderTopColor,
            };
          } else if (!triggerEl && !triggerInputShell && surfaceBorderW > 0 && style.borderTopStyle !== "none") {
            syncedBorder = {
              width: style.borderTopWidth,
              style: style.borderTopStyle,
              color: style.borderTopColor,
            };
          } else {
            syncedBorder = {width: "0px", style: "solid", color: "transparent"};
          }

          if (triggerEl) {
            triggerStyleSnapshot = {
              backgroundColor: triggerBg,
              hasTransparentBackground: triggerHasTransparentBg,
              isGlass: triggerIsGlass,
              boxShadow: syncedShadow,
              border: {...syncedBorder},
            };
          }
        });
      }

      contentBox = {
        top: pixels(style.paddingTop),
        left: pixels(style.paddingLeft),
        width: Math.max(
          0,
          rect.width -
            pixels(style.paddingLeft) -
            pixels(style.paddingRight) -
            pixels(style.borderLeftWidth) -
            pixels(style.borderRightWidth),
        ),
        height: Math.max(
          0,
          rect.height -
            pixels(style.paddingTop) -
            pixels(style.paddingBottom) -
            pixels(style.borderTopWidth) -
            pixels(style.borderBottomWidth),
        ),
      };
      return geometry;
    },
    lock() {
      if (!geometry || locked) return;
      resetPaintCache();
      restoreOpenBorderShadow();
      restoreOpenBorderShadow = () => {};
      restoreSurface = capture(surface, [
        "position",
        "left",
        "right",
        "margin",
        "height",
        "min-height",
        "max-height",
        "width",
        "min-width",
        "max-width",
        "padding",
        "box-sizing",
        "top",
        "bottom",
        "overflow",
        "will-change",
        "transform",
        "box-shadow",
        "border-width",
        "border-style",
        "border-color",
        "background-color",
        "background-image",
        "backdrop-filter",
        "-webkit-backdrop-filter",
        "--droplet-radius",
        "--glass-surface-opacity",
        "--glass-outline-block-width",
        "--glass-highlight-strength",
        "--glass-highlight-long-strength",
        "--liquid-glass-outline-block-width",
        "--liquid-glass-highlight-strength",
        "--liquid-glass-highlight-long-strength",
      ]);
      restoreSurfaceGlassOutline = surfaceGlassOutline ? capture(surfaceGlassOutline, ["opacity"]) : () => {};
      restoreContent = content ? capture(content, ["position", "top", "left", "height", "width",
        "min-height", "max-height", "box-sizing", "flex", "opacity", "transform", "will-change"]) : () => {};
      locked = true;
      Object.assign(surface.style, {boxSizing: "border-box", minHeight: "0px", maxHeight: "none",
        minWidth: "0px", maxWidth: "none", width: `${geometry.initialWidth}px`, padding: "0px",
        overflow: "clip", willChange: "height, width, transform"});
      if (surface.dataset["dropletPositioned"] === "false") {
        Object.assign(surface.style, {
          position: "fixed",
          left: `${geometry.surfaceLeft}px`,
          top: `${geometry.surfaceTop}px`,
          margin: "0px",
        });
      }
      if (!surfaceIsGlass || !triggerIsGlass) {
        applySyncedBorderAndShadow();
      }
      // Keeping the natural bottom coordinate needs no positional animation.
      if (surface.dataset["dropletPositioned"] !== "false" && geometry.placement === "top" && anchor.top && anchor.top !== "auto") {
        surface.style.top = "auto";
        surface.style.bottom = `calc(100% - (${anchor.top} + ${geometry.size.height}px))`;
      }
      if (content) Object.assign(content.style, {position: "absolute", top: `${contentBox.top}px`,
        left: `${contentBox.left}px`, boxSizing: "border-box", width: `${contentBox.width}px`,
        height: `${contentBox.height}px`, minHeight: `${contentBox.height}px`, maxHeight: `${contentBox.height}px`,
        flex: "0 0 auto"});
      const resolveScrollTargets = (container: HTMLElement): HTMLElement[] => {
        const known = [...container.querySelectorAll<HTMLElement>(KNOWN_SCROLL_SLOTS)];
        if (known.length > 0) return known;
        return [...container.querySelectorAll<HTMLElement>(SCROLL_CANDIDATE_SELECTOR)].filter((element) => {
          const style = getComputedStyle(element);
          return /auto|scroll/.test(`${style.overflowX} ${style.overflowY}`);
        });
      };
      scrollLayers = content
        ? resolveScrollTargets(content).map((element) => ({
            element,
            restore: capture(element, ["overflow", "overflow-x", "overflow-y"]),
          }))
        : [];
      scrollLayers.forEach(({element}) => {element.style.overflow = "clip";});
      mountTriggerMirror();
      lockTrigger();
    },
    paint(height: number, width: number = geometry?.size.width ?? 0, isExiting = false, springNudgePx?: number) {
      if (!geometry || !locked) return null;
      if (!surfaceIsGlass && !surface.dataset["triggerVariant"]) {
        const phase = isExiting ? "closing" : "opening";
        if (primaryShadowPhase !== phase) {
          animatePrimaryShadow(isExiting);
          primaryShadowPhase = phase;
        }
      }
      const frame = getDropletFrame(geometry, height, width, isExiting, springNudgePx);
      const heightStr = `${Number(frame.height.toFixed(2))}px`;
      const widthStr = `${Number(frame.width.toFixed(2))}px`;
      const radiusFormatted = `${Number(frame.radius.toFixed(2))}`;
      const mixStr = `${Number(frame.triggerColorMix.toFixed(4))}`;
      if (heightStr !== lastHeightStr) {
        lastHeightStr = heightStr;
        surface.style.height = heightStr;
      }
      if (widthStr !== lastWidthStr) {
        lastWidthStr = widthStr;
        surface.style.width = widthStr;
      }
      if (radiusFormatted !== lastRadiusStr) {
        lastRadiusStr = radiusFormatted;
        surface.style.setProperty("--droplet-radius", `${radiusFormatted}px`);
        surface.dataset["motionRadius"] = radiusFormatted;
      }
      if (mixStr !== lastMixStr) {
        lastMixStr = mixStr;
        surface.dataset["triggerColorMix"] = mixStr;
      }
      if (!surfaceIsGlass && surface.dataset["triggerVariant"] === "ghost") {
        if (frame.triggerColorMix < 0.5) restoreSurfaceOwnBorderAndShadow();
        else applySyncedBorderAndShadow();
      }
      if ((triggerBg && surfaceBg && triggerBg !== surfaceBg) || (triggerHasTransparentBg && surfaceBg)) {
        const startBg = triggerBg || "rgba(0, 0, 0, 0)";
        const nextBg =
          frame.triggerColorMix > 0.001
            ? blendColors(startBg, surfaceBg, frame.triggerColorMix)
            : originalInlineSurfaceBg || "";
        if (nextBg !== lastBgStr) {
          lastBgStr = nextBg;
          if (nextBg) {
            surface.style.backgroundColor = nextBg;
          } else {
            surface.style.removeProperty("background-color");
          }
        }
      }
      if (surfaceIsGlass && !triggerIsGlass) {
        const glassMix = Number((1 - frame.triggerColorMix).toFixed(4));
        const glassMixKey = `${glassMix}`;
        if (glassMixKey !== lastGlassMixStr) {
          lastGlassMixStr = glassMixKey;
          // The glass fill and backdrop are painted on ::before, not on the
          // surface itself. Fade that layer as the popup becomes the trigger.
          surface.style.setProperty("--glass-surface-opacity", `${glassMix}`);
          if (frame.triggerColorMix >= 0.999) {
            applySyncedBorderAndShadow();
            surface.style.backgroundImage = "none";
            surface.style.backdropFilter = "none";
            surface.style.setProperty("-webkit-backdrop-filter", "none");
            surface.style.setProperty("--glass-outline-block-width", "0px");
            surface.style.setProperty("--liquid-glass-outline-block-width", "0px");
            if (surfaceGlassOutline) surfaceGlassOutline.style.opacity = "0";
          } else if (frame.triggerColorMix > 0.001) {
            restoreSurfaceOwnBorderAndShadow();
            if (originalInlineSurfaceBgImage) {
              surface.style.backgroundImage = originalInlineSurfaceBgImage;
            } else {
              surface.style.removeProperty("background-image");
            }
            surface.style.removeProperty("backdrop-filter");
            surface.style.removeProperty("-webkit-backdrop-filter");
            surface.style.setProperty(
              "--glass-highlight-strength",
              `calc(var(--glass-highlight-opacity) * ${glassMix})`,
            );
            surface.style.setProperty("--glass-highlight-long-strength", "0%");
            surface.style.setProperty("--glass-outline-block-width", `${Number(glassMix.toFixed(3))}px`);
            surface.style.setProperty(
              "--liquid-glass-highlight-strength",
              `calc(var(--liquid-glass-highlight-opacity) * ${glassMix})`,
            );
            surface.style.setProperty("--liquid-glass-highlight-long-strength", "0%");
            surface.style.setProperty("--liquid-glass-outline-block-width", `${Number(glassMix.toFixed(3))}px`);
            if (surfaceGlassOutline) surfaceGlassOutline.style.opacity = `${glassMix}`;
          } else {
            restoreSurfaceOwnBorderAndShadow();
            if (originalInlineSurfaceBgImage) {
              surface.style.backgroundImage = originalInlineSurfaceBgImage;
            } else {
              surface.style.removeProperty("background-image");
            }
            surface.style.removeProperty("backdrop-filter");
            surface.style.removeProperty("-webkit-backdrop-filter");
            if (originalInlineGlassHighlightStrength) {
              surface.style.setProperty("--glass-highlight-strength", originalInlineGlassHighlightStrength);
            } else {
              surface.style.removeProperty("--glass-highlight-strength");
            }
            if (originalInlineGlassHighlightLongStrength) {
              surface.style.setProperty("--glass-highlight-long-strength", originalInlineGlassHighlightLongStrength);
            } else {
              surface.style.removeProperty("--glass-highlight-long-strength");
            }
            if (originalInlineGlassOutlineBlockWidth) {
              surface.style.setProperty("--glass-outline-block-width", originalInlineGlassOutlineBlockWidth);
            } else {
              surface.style.removeProperty("--glass-outline-block-width");
            }
            if (originalInlineLiquidGlassHighlightStrength) {
              surface.style.setProperty("--liquid-glass-highlight-strength", originalInlineLiquidGlassHighlightStrength);
            } else {
              surface.style.removeProperty("--liquid-glass-highlight-strength");
            }
            if (originalInlineLiquidGlassHighlightLongStrength) {
              surface.style.setProperty("--liquid-glass-highlight-long-strength", originalInlineLiquidGlassHighlightLongStrength);
            } else {
              surface.style.removeProperty("--liquid-glass-highlight-long-strength");
            }
            if (originalInlineLiquidGlassOutlineBlockWidth) {
              surface.style.setProperty("--liquid-glass-outline-block-width", originalInlineLiquidGlassOutlineBlockWidth);
            } else {
              surface.style.removeProperty("--liquid-glass-outline-block-width");
            }
            if (surfaceGlassOutline) {
              if (originalInlineSurfaceGlassOutlineOpacity) {
                surfaceGlassOutline.style.opacity = originalInlineSurfaceGlassOutlineOpacity;
              } else {
                surfaceGlassOutline.style.removeProperty("opacity");
              }
            }
          }
        }
      }
      const nextTransform =
        frame.translateX || frame.translateY
          ? `translate3d(${Number(frame.translateX.toFixed(2))}px, ${Number(frame.translateY.toFixed(2))}px, 0px)`
          : "";
      if (nextTransform !== lastSurfaceTransformStr) {
        lastSurfaceTransformStr = nextTransform;
        if (nextTransform) {
          surface.style.transform = nextTransform;
        } else {
          surface.style.removeProperty("transform");
        }
      }
      if (content) {
        const opacityStr = `${Number(frame.popupContentOpacity.toFixed(4))}`;
        if (opacityStr !== lastContentOpacityStr) {
          lastContentOpacityStr = opacityStr;
          content.style.opacity = opacityStr;
        }
        if (geometry.expandFromCenter) {
          const contentOffsetX = Number(((frame.width - geometry.size.width) * 0.5).toFixed(2));
          const contentOffsetY = Number(((frame.height - geometry.size.height) * 0.5).toFixed(2));
          const nextContentTransform =
            contentOffsetX || contentOffsetY
              ? `translate3d(${contentOffsetX}px, ${contentOffsetY}px, 0px)`
              : "";
          if (nextContentTransform !== lastContentTransformStr) {
            lastContentTransformStr = nextContentTransform;
            if (nextContentTransform) {
              content.style.transform = nextContentTransform;
            } else {
              content.style.removeProperty("transform");
            }
          }
        }
      }
      paintTrigger(frame.triggerContentOpacity, frame.nudgeX, frame.nudgeY);
      if (triggerContentMirror) {
        triggerContentMirror.style.opacity = `${Number(frame.triggerContentOpacity.toFixed(4))}`;
        mirrorNudge = {x: frame.nudgeX, y: frame.nudgeY};
        const transform = `translate3d(${Number(frame.nudgeX.toFixed(2))}px, ${Number(frame.nudgeY.toFixed(2))}px, 0px)`;
        if (transform !== mirrorTransform) {
          mirrorTransform = transform;
          triggerContentMirror.style.transform = transform;
        }
      }
      return frame;
    },
    restoreTriggerShell: () => restoreTriggerShell(),
    restoreTrigger: () => restoreTrigger(),
    settleOpen,
    restore,
  };
}

