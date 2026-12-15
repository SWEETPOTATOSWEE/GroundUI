import {createCircleShape, createPillShape, createSquircleShape, offsetShape, translateShape, type ShapeGeometry, type ShapeInput} from "./geometry";

type ShapeKind = "squircle" | "pill" | "circle" | "concentric" | "none";
type Box = {width: number; height: number};
type ResolvedInput = {
  kind: ShapeKind;
  concentricOwner: boolean;
  verticalWriting: boolean;
  radius: number;
  exponent: number;
  corners: ShapeInput["corners"];
};

const candidateSelector = "[class], [data-slot], [data-shape-engine]";
const FALLBACK_SCALE = "0.7374";

function parseLength(value: string): number {
  const match = value.trim().match(/^(-?(?:\d+\.?\d*|\.\d+))(?:px|rem|em)?/);
  if (!match) return 0;
  const amount = Number(match[1]);
  return value.includes("rem") ? amount * 16 : amount;
}

function hasBorderShape(): boolean {
  return typeof CSS !== "undefined" && CSS.supports(
    "border-shape: path(\"M 0 0 L 10 0 L 10 10 Z\") border-box",
  );
}

function hasNativeSquircle(): boolean {
  return typeof CSS !== "undefined" && CSS.supports("corner-shape: superellipse(1.584963)");
}

function resolveCornerRadii(style: CSSStyleDeclaration, kind: ShapeKind): {
  radii: [number, number, number, number];
  corners: ShapeInput["corners"];
} {
  const fallback =
    parseLength(style.borderRadius) ||
    parseLength(style.getPropertyValue("--shape-radius")) ||
    (kind === "pill" ? 9999 : 0);
  const longhands = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map(parseLength) as [number, number, number, number];
  const radii: [number, number, number, number] = longhands.some((r) => r > 0)
    ? longhands
    : [fallback, fallback, fallback, fallback];
  return {
    radii,
    corners: {
      topLeft: radii[0] > 0,
      topRight: radii[1] > 0,
      bottomRight: radii[2] > 0,
      bottomLeft: radii[3] > 0,
    },
  };
}

function resolveElementInput(
  element: HTMLElement,
  cache: WeakMap<HTMLElement, ResolvedInput>,
): ResolvedInput {
  const cached = cache.get(element);
  if (cached) return cached;
  const style = getComputedStyle(element);
  const explicit = element.dataset.shapeEngine;
  if (explicit === "none" || element.dataset.slot === "range-calendar-cell") {
    const resolved: ResolvedInput = {
      kind: "none",
      concentricOwner: false,
      verticalWriting: false,
      radius: 0,
      exponent: 3,
      corners: {topLeft: false, topRight: false, bottomRight: false, bottomLeft: false},
    };
    cache.set(element, resolved);
    return resolved;
  }
  const rawKind = explicit === "squircle" || explicit === "pill" || explicit === "circle" || explicit === "concentric"
    ? explicit
    : style.getPropertyValue("--shape-engine-kind").trim();
  const kind: ShapeKind = rawKind === "squircle" || rawKind === "pill" || rawKind === "circle" || rawKind === "concentric"
    ? rawKind
    : "none";
  const {radii, corners} = resolveCornerRadii(style, kind);
  const requestedExponent = parseLength(style.getPropertyValue("--shape-exponent"));
  const resolved: ResolvedInput = {
    kind,
    concentricOwner: style.getPropertyValue("--shape-container-owner").trim() === "1",
    verticalWriting: style.writingMode.startsWith("vertical"),
    radius: kind === "pill" ? 0 : Math.max(0, ...radii),
    exponent: requestedExponent > 2 ? requestedExponent : 3,
    corners,
  };
  cache.set(element, resolved);
  return resolved;
}

function concentricParentFor(
  element: HTMLElement,
  cache: WeakMap<HTMLElement, ResolvedInput>,
): HTMLElement | null {
  let parent = element.parentElement;
  while (parent) {
    if (resolveElementInput(parent, cache).concentricOwner) return parent;
    parent = parent.parentElement;
  }
  return null;
}

function glassOutlineHostFor(element: HTMLElement): HTMLElement | null {
  if (element.dataset.slot !== "glass-outline") return null;
  return element.parentElement instanceof HTMLElement ? element.parentElement : null;
}

function motionHostFor(element: HTMLElement): HTMLElement | null {
  const phase = element.dataset.motionPhase;
  if (phase === "entering" || phase === "exiting") return element;
  const parent = element.parentElement;
  if (
    element.dataset.slot === "glass-outline" &&
    parent &&
    (parent.dataset.motionPhase === "entering" || parent.dataset.motionPhase === "exiting")
  ) {
    return parent;
  }
  return null;
}

function borderBox(
  element: HTMLElement,
  cache: WeakMap<HTMLElement, ResolvedInput>,
  observed?: ResizeObserverSize,
): Box {
  const {verticalWriting} = resolveElementInput(element, cache);
  const observedWidth = observed ? (verticalWriting ? observed.blockSize : observed.inlineSize) : 0;
  const observedHeight = observed ? (verticalWriting ? observed.inlineSize : observed.blockSize) : 0;
  const motionHost = motionHostFor(element);
  const inlineWidth = motionHost ? parseLength(motionHost.style.width) : 0;
  const inlineHeight = motionHost ? parseLength(motionHost.style.height) : 0;
  return {
    width: inlineWidth > 0 ? inlineWidth : (observedWidth || element.offsetWidth || parseLength(element.style.width)),
    height: inlineHeight > 0 ? inlineHeight : (observedHeight || element.offsetHeight || parseLength(element.style.height)),
  };
}

function inputFor(
  element: HTMLElement,
  kind: ShapeKind,
  box: Box,
  cache: WeakMap<HTMLElement, ResolvedInput>,
): ShapeInput {
  const resolved = resolveElementInput(element, cache);
  const motionHost = motionHostFor(element);
  const motionRadius = motionHost
    ? parseLength(motionHost.dataset.motionRadius ?? "") ||
      parseLength(motionHost.style.getPropertyValue("--droplet-radius"))
    : 0;
  return {
    width: box.width,
    height: box.height,
    radius: kind === "pill" ? 0 : (motionRadius > 0 ? motionRadius : resolved.radius),
    exponent: resolved.exponent,
    corners: resolved.corners,
  };
}

function lintCircleBox(element: HTMLElement, box: Box): void {
  const mismatch = Math.abs(box.width - box.height);
  if (mismatch <= 0.5) {
    delete element.dataset.shapeCircleLint;
    delete element.dataset.shapeCircleLintSignature;
    return;
  }
  const signature = `${box.width}:${box.height}`;
  element.dataset.shapeCircleLint = "circle-box-not-square";
  if (process.env.NODE_ENV !== "production" && element.dataset.shapeCircleLintSignature !== signature) {
    element.dataset.shapeCircleLintSignature = signature;
    console.warn(`[shape-lint] ${element.tagName.toLowerCase()} shape-circle requires a square box, got ${box.width}×${box.height}px.`, element);
  }
}

const shapeGeometryCache = new Map<string, ShapeGeometry>();
const MAX_SHAPE_CACHE_SIZE = 512;

function getCachedDirectGeometry(kind: "pill" | "squircle" | "circle", input: ShapeInput): ShapeGeometry {
  const c = input.corners;
  const cornerBits = c
    ? `${c.topLeft ? 1 : 0}${c.topRight ? 1 : 0}${c.bottomRight ? 1 : 0}${c.bottomLeft ? 1 : 0}`
    : "1111";
  const key = `${kind}:${Math.round(input.width * 4) / 4}:${Math.round(input.height * 4) / 4}:${Math.round((input.radius ?? 0) * 4) / 4}:${input.exponent ?? 3}:${cornerBits}`;
  const cached = shapeGeometryCache.get(key);
  if (cached) return cached;
  const created =
    kind === "pill"
      ? createPillShape(input)
      : kind === "circle"
        ? createCircleShape(input)
        : createSquircleShape(input);
  if (shapeGeometryCache.size >= MAX_SHAPE_CACHE_SIZE) {
    shapeGeometryCache.clear();
  }
  shapeGeometryCache.set(key, created);
  return created;
}

function isLazyPopupOptionItem(element: HTMLElement): boolean {
  const slot = element.dataset.slot;
  if (slot !== "list-box-item" && slot !== "menu-item") return false;
  if (element.dataset.shapeEngine) return false;
  if (
    element.dataset.hovered === "true" ||
    element.dataset.focused === "true" ||
    element.dataset.focusVisible === "true" ||
    element.dataset.pressed === "true"
  ) {
    return false;
  }
  return true;
}

function geometryFor(
  element: HTMLElement,
  kind: ShapeKind,
  box: Box,
  cache: WeakMap<HTMLElement, ResolvedInput>,
  observedSizes: WeakMap<HTMLElement, ResizeObserverSize>,
): {geometry: ShapeGeometry | null; offsetStatus?: string} {
  if (kind === "pill") return {geometry: getCachedDirectGeometry("pill", inputFor(element, kind, box, cache))};
  if (kind === "squircle") return {geometry: getCachedDirectGeometry("squircle", inputFor(element, kind, box, cache))};
  if (kind === "circle") return {geometry: getCachedDirectGeometry("circle", inputFor(element, kind, box, cache))};

  const parent = concentricParentFor(element, cache);
  if (!parent || parent === element) {
    return {geometry: getCachedDirectGeometry("squircle", inputFor(element, "squircle", box, cache)), offsetStatus: "fallback:no-parent"};
  }

  const parentKind = resolveElementInput(parent, cache).kind;
  if (parentKind !== "squircle" && parentKind !== "pill" && parentKind !== "circle") {
    return {geometry: getCachedDirectGeometry("squircle", inputFor(element, "squircle", box, cache)), offsetStatus: "fallback:unsupported-parent"};
  }

  const parentBox = borderBox(parent, cache, observedSizes.get(parent));
  if (parentBox.width <= 0 || parentBox.height <= 0) return {geometry: null, offsetStatus: "pending:empty-parent"};

  const parentRect = parent.getBoundingClientRect();
  const childRect = element.getBoundingClientRect();
  const scaleX = parent.offsetWidth > 0 ? parentRect.width / parent.offsetWidth : 1;
  const scaleY = parent.offsetHeight > 0 ? parentRect.height / parent.offsetHeight : 1;
  const left = (childRect.left - parentRect.left) / (scaleX || 1);
  const top = (childRect.top - parentRect.top) / (scaleY || 1);
  const right = parentBox.width - left - box.width;
  const bottom = parentBox.height - top - box.height;
  const insets = [left, top, right, bottom];
  const inset = insets.reduce((sum, value) => sum + value, 0) / insets.length;
  if (inset < 0 || !insets.every((value) => Math.abs(value - inset) <= 0.25)) {
    return {geometry: getCachedDirectGeometry("squircle", inputFor(element, "squircle", box, cache)), offsetStatus: "fallback:non-uniform-inset"};
  }

  const parentInput = inputFor(parent, parentKind, parentBox, cache);
  const parentShape = getCachedDirectGeometry(parentKind, parentInput);
  const offset = offsetShape(parentShape, inset);
  if (!offset.valid || !offset.geometry) {
    return {geometry: getCachedDirectGeometry("squircle", inputFor(element, "squircle", box, cache)), offsetStatus: `fallback:${offset.reason ?? "invalid-offset"}`};
  }

  if (Math.abs(parentBox.width - 2 * inset - box.width) > 0.5 ||
      Math.abs(parentBox.height - 2 * inset - box.height) > 0.5) {
    return {geometry: getCachedDirectGeometry("squircle", inputFor(element, "squircle", box, cache)), offsetStatus: "fallback:bounds-mismatch"};
  }

  return {geometry: translateShape(offset.geometry, left, top), offsetStatus: "exact"};
}

function setPath(element: HTMLElement, path: string, offsetStatus?: string): void {
  const value = `path("${path}") border-box`;
  if (element.style.getPropertyValue("border-shape") !== value) element.style.setProperty("border-shape", value);
  const clipValue = `path("${path}")`;
  if (element.style.getPropertyValue("--shape-clip-path") !== clipValue) {
    element.style.setProperty("--shape-clip-path", clipValue);
  }
  element.dataset.shapeRenderer = "border-shape";
  delete element.dataset.shapeRendererError;
  if (offsetStatus) element.dataset.shapeOffset = offsetStatus;
  else delete element.dataset.shapeOffset;
  if (
    element.dataset.motionPhase ||
    element.classList.contains("glass-surface") ||
    element.classList.contains("liquid-glass-surface")
  ) {
    for (let child = element.firstElementChild; child; child = child.nextElementSibling) {
      if (child instanceof HTMLElement && child.dataset.slot === "glass-outline") {
        if (child.style.getPropertyValue("border-shape") !== value) child.style.setProperty("border-shape", value);
        child.dataset.shapeRenderer = "border-shape";
      }
    }
  }
}

function setFallback(element: HTMLElement, failed = false, renderer = "border-radius"): void {
  element.style.removeProperty("border-shape");
  element.style.removeProperty("--shape-clip-path");
  element.dataset.shapeRenderer = renderer;
  if (failed) element.dataset.shapeRendererError = "geometry-fallback";
  else delete element.dataset.shapeRendererError;
  delete element.dataset.shapeOffset;
}

function captureProperty(style: CSSStyleDeclaration, property: string): [string, string] {
  return [style.getPropertyValue(property), style.getPropertyPriority(property)];
}

function restoreProperty(style: CSSStyleDeclaration, property: string, snapshot: [string, string]): void {
  if (snapshot[0]) style.setProperty(property, snapshot[0], snapshot[1]);
  else style.removeProperty(property);
}

function installFallback(documentRoot: HTMLElement): () => void {
  const scale = captureProperty(documentRoot.style, "--shape-fallback-radius-scale");
  const corner = captureProperty(documentRoot.style, "--shape-rendered-corner-shape");
  const mode = documentRoot.dataset.shapeRendererMode;
  documentRoot.style.setProperty("--shape-fallback-radius-scale", FALLBACK_SCALE);
  documentRoot.style.setProperty("--shape-rendered-corner-shape", "round");
  documentRoot.dataset.shapeRendererMode = "border-radius-fallback";
  return () => {
    restoreProperty(documentRoot.style, "--shape-fallback-radius-scale", scale);
    restoreProperty(documentRoot.style, "--shape-rendered-corner-shape", corner);
    if (mode === undefined) delete documentRoot.dataset.shapeRendererMode;
    else documentRoot.dataset.shapeRendererMode = mode;
  };
}

/** Install one observer-backed G2 path adapter for app and GroundUI semantic shapes. */
export function installShapeRuntime(root: ParentNode): () => void {
  const documentRoot = root instanceof Document ? root.documentElement : root;
  const g2Supported = hasBorderShape();
  const nativeSquircleSupported = hasNativeSquircle();
  const production = process.env.NODE_ENV === "production";
  if ((!g2Supported && production) || typeof ResizeObserver === "undefined" || typeof MutationObserver === "undefined") {
    return documentRoot instanceof HTMLElement ? installFallback(documentRoot) : () => undefined;
  }

  const fallbackCleanup = !g2Supported && documentRoot instanceof HTMLElement
    ? installFallback(documentRoot)
    : () => undefined;

  const observedSizes = new WeakMap<HTMLElement, ResizeObserverSize>();
  const resolvedInputs = new WeakMap<HTMLElement, ResolvedInput>();
  const styleSignatures = new WeakMap<HTMLElement, string>();
  const motionBoxSignatures = new WeakMap<HTMLElement, string>();
  const observed = new Set<HTMLElement>();
  const concentricObserved = new Set<HTMLElement>();
  const pending = new Set<HTMLElement>();
  const urgentPending = new Set<HTMLElement>();
  let frame = 0;
  let stopped = false;

  function styleSignature(style: CSSStyleDeclaration): string {
    return `${style.borderRadius}|${style.borderTopLeftRadius}|${style.borderTopRightRadius}|${style.borderBottomRightRadius}|${style.borderBottomLeftRadius}|${style.getPropertyValue("corner-shape")}|${style.getPropertyValue("--shape-radius")}|${style.getPropertyValue("--shape-engine-kind")}|${style.getPropertyValue("--shape-inset")}|${style.getPropertyValue("--shape-exponent")}`;
  }

  function motionBoxSignature(element: HTMLElement): string {
    const phase = element.dataset.motionPhase;
    if (phase !== "entering" && phase !== "exiting") return "";
    if (!element.style.width && !element.style.height) return "";
    return `${phase}:${element.style.width}:${element.style.height}:${element.dataset.motionRadius ?? element.style.getPropertyValue("--droplet-radius")}`;
  }

  function isUrgentElement(element: HTMLElement): boolean {
    const phase = element.dataset.motionPhase;
    const slot = element.dataset.slot;
    return (
      phase === "entering" ||
      phase === "exiting" ||
      slot === "modal-dialog" ||
      slot === "alert-dialog-dialog" ||
      slot === "drawer-dialog" ||
      slot === "toast" ||
      Boolean(slot && slot.includes("popover")) ||
      element.classList.contains("glass-surface") ||
      element.classList.contains("liquid-glass-surface")
    );
  }

  function invalidate(element: HTMLElement, urgent = false): void {
    resolvedInputs.delete(element);
    styleSignatures.set(element, styleSignature(element.style));
    motionBoxSignatures.set(element, motionBoxSignature(element));
    pending.add(element);
    if (urgent || isUrgentElement(element)) urgentPending.add(element);
  }

  function invalidateBox(element: HTMLElement, urgent = false): void {
    pending.add(element);
    if (urgent || isUrgentElement(element)) urgentPending.add(element);
  }

  function unobserve(element: HTMLElement): void {
    if (observed.delete(element)) resizeObserver.unobserve(element);
    concentricObserved.delete(element);
    pending.delete(element);
    urgentPending.delete(element);
    element.style.removeProperty("border-shape");
    element.style.removeProperty("--shape-clip-path");
    resolvedInputs.delete(element);
    motionBoxSignatures.delete(element);
    delete element.dataset.shapeRenderer;
    delete element.dataset.shapeRendererError;
    delete element.dataset.shapeOffset;
    delete element.dataset.shapeCircleLint;
    delete element.dataset.shapeCircleLintSignature;
  }

  function discover(element: HTMLElement, forceOptionItem = false): boolean {
    if (!forceOptionItem && isLazyPopupOptionItem(element)) {
      return false;
    }
    const {kind} = resolveElementInput(element, resolvedInputs);
    if (kind === "none" || (kind === "circle" && production)) {
      unobserve(element);
      return false;
    }
    if (kind === "concentric") concentricObserved.add(element);
    else concentricObserved.delete(element);
    if (!observed.has(element)) {
      observed.add(element);
      resizeObserver.observe(element, {box: "border-box"});
    }
    if (!styleSignatures.has(element)) styleSignatures.set(element, styleSignature(element.style));
    pending.add(element);
    const urgent = isUrgentElement(element);
    if (urgent) urgentPending.add(element);
    return urgent;
  }

  function scan(node: Node): boolean {
    if (node instanceof HTMLElement && node.dataset.dropletSampling === "true") return false;
    let urgent = false;
    if (node instanceof HTMLElement && node.matches(candidateSelector)) {
      if (isLazyPopupOptionItem(node)) return false;
      if (discover(node)) urgent = true;
    }
    if (!(node instanceof Element || node instanceof Document || node instanceof DocumentFragment)) return urgent;
    node.querySelectorAll<HTMLElement>(candidateSelector).forEach((el) => {
      if (isLazyPopupOptionItem(el)) return;
      if (el.closest('[data-slot="list-box-item"], [data-slot="menu-item"]')) return;
      if (discover(el)) urgent = true;
    });
    return urgent;
  }

  function removeTree(node: Node): void {
    if (node instanceof HTMLElement && node.dataset.dropletSampling === "true") return;
    if (node instanceof HTMLElement) unobserve(node);
    if (!(node instanceof Element || node instanceof Document || node instanceof DocumentFragment)) return;
    node.querySelectorAll<HTMLElement>(candidateSelector).forEach(unobserve);
  }

  function refreshObservedDescendants(container: HTMLElement): void {
    if (container === documentRoot || container === document.body) return;
    for (const element of observed) {
      if (element !== container && container.contains(element)) {
        invalidate(element);
      }
    }
  }

  function refreshConcentricDescendants(container: HTMLElement, urgent = false): void {
    for (const element of concentricObserved) {
      if (element !== container && container.contains(element)) {
        invalidateBox(element, urgent);
      }
    }
  }

  const resizeObserver = new ResizeObserver((entries) => {
    let urgentMotion = false;
    for (const entry of entries) {
      const element = entry.target as HTMLElement;
      const size = Array.isArray(entry.borderBoxSize) ? entry.borderBoxSize[0] : entry.borderBoxSize;
      if (size) observedSizes.set(element, size);
      const phase = element.dataset.motionPhase;
      const isAnimating = phase === "entering" || phase === "exiting";
      if (isAnimating) {
        const nextMotionBox = motionBoxSignature(element);
        if (nextMotionBox && nextMotionBox === motionBoxSignatures.get(element)) {
          continue;
        }
        urgentMotion = true;
      }
      invalidateBox(element, isAnimating);
      if (concentricObserved.size > 0) refreshConcentricDescendants(element, isAnimating);
    }
    if (urgentMotion) {
      flushSet(urgentPending);
      if (pending.size > 0) schedule();
    } else if (pending.size > 0) {
      schedule();
    }
  });

  function buildPath(element: HTMLElement) {
    if (!element.isConnected) {
      unobserve(element);
      return null;
    }
    const {kind} = resolveElementInput(element, resolvedInputs);
    if (kind === "none") {
      unobserve(element);
      return null;
    }
    // A glass outline is decoration painted on its host's border box. It must
    // follow the host's live G2 geometry (including droplet motion radius) rather
    // than its own cached input, which may hold a stale inherited radius.
    const outlineHost = glassOutlineHostFor(element);
    if (outlineHost) {
      const hostKind = resolveElementInput(outlineHost, resolvedInputs).kind;
      if (hostKind !== "none") {
        const hostBox = borderBox(outlineHost, resolvedInputs, observedSizes.get(outlineHost));
        if (hostBox.width <= 0 || hostBox.height <= 0) return null;
        if (hostKind === "circle" || !g2Supported) return {element, fallback: true};
        const hostResult = geometryFor(outlineHost, hostKind, hostBox, resolvedInputs, observedSizes);
        return hostResult.geometry?.path
          ? {element, path: hostResult.geometry.path, offsetStatus: hostResult.offsetStatus}
          : null;
      }
    }
    const box = borderBox(element, resolvedInputs, observedSizes.get(element));
    if (box.width <= 0 || box.height <= 0) return null;
    if (kind === "circle") {
      lintCircleBox(element, box);
      return {element, fallback: true};
    }
    if (!g2Supported) return {element, fallback: true};
    const result = geometryFor(element, kind, box, resolvedInputs, observedSizes);
    return result.geometry?.path
      ? {element, path: result.geometry.path, offsetStatus: result.offsetStatus}
      : null;
  }

  function flushSet(targetSet: Set<HTMLElement>): void {
    if (stopped || targetSet.size === 0) return;
    const batch = [...targetSet];
    targetSet.clear();
    if (targetSet === urgentPending) {
      for (const el of batch) pending.delete(el);
    } else {
      urgentPending.clear();
    }
    const updates: Array<NonNullable<ReturnType<typeof buildPath>> | {element: HTMLElement; failed: true}> = [];
    for (const element of batch) {
      try {
        const update = buildPath(element);
        if (update) updates.push(update);
      } catch {
        updates.push({element, failed: true});
      }
    }
    for (const entry of updates) {
      if ("failed" in entry) {
        const renderer = g2Supported && nativeSquircleSupported && resolveElementInput(entry.element, resolvedInputs).kind === "squircle"
          ? "corner-shape"
          : "border-radius";
        setFallback(entry.element, true, renderer);
      }
      else if ("fallback" in entry) setFallback(entry.element);
      else setPath(entry.element, entry.path, entry.offsetStatus);
      styleSignatures.set(entry.element, styleSignature(entry.element.style));
      motionBoxSignatures.set(entry.element, motionBoxSignature(entry.element));
    }
  }

  function flush(): void {
    frame = 0;
    flushSet(pending);
  }

  function schedule(): void {
    if (!frame && !stopped) frame = requestAnimationFrame(flush);
  }

  const previousStyle = document.createElement("div").style;
  const mutationObserver = new MutationObserver((records) => {
    let urgentMotion = false;
    const handledAttributes = new Map<HTMLElement, Set<string | null>>();
    for (const record of records) {
      if (record.type === "childList") {
        record.removedNodes.forEach(removeTree);
        record.addedNodes.forEach((node) => {
          if (scan(node)) urgentMotion = true;
        });
      } else if (record.target instanceof HTMLElement) {
        const element = record.target;
        // Ephemeral trigger previews use the already styled contents and never own G2 geometry.
        if (element.dataset.dropletSampling === "true") continue;
        // A motion paint writes several inline properties. Inspect the final
        // style once per element, retaining the first record's original value.
        const handled = handledAttributes.get(element) ?? new Set<string | null>();
        if (handled.has(record.attributeName)) continue;
        handled.add(record.attributeName);
        handledAttributes.set(element, handled);
        const slot = element.dataset.slot;
        if (
          slot === "backdrop-layer" ||
          slot === "modal-backdrop" ||
          slot === "alert-dialog-backdrop" ||
          slot === "drawer-backdrop" ||
          slot === "modal-container" ||
          slot === "alert-dialog-container" ||
          slot === "drawer-content"
        ) {
          continue;
        }
        const phase = element.dataset.motionPhase;
        const isAnimating = phase === "entering" || phase === "exiting";
        if (record.attributeName === "data-motion-phase") {
          if (!isAnimating) {
            observedSizes.delete(element);
            resolvedInputs.delete(element);
            if (concentricObserved.size > 0) {
              for (const descendant of concentricObserved) {
                if (descendant !== element && element.contains(descendant)) {
                  observedSizes.delete(descendant);
                  resolvedInputs.delete(descendant);
                  invalidateBox(descendant, true);
                }
              }
            }
          }
          if (!observed.has(element)) discover(element);
          invalidateBox(element, true);
          if (concentricObserved.size > 0) refreshConcentricDescendants(element, true);
          urgentMotion = true;
          continue;
        }
        if (record.attributeName === "data-motion-radius") {
          if (isAnimating) {
            const nextMotionBox = motionBoxSignature(element);
            if (nextMotionBox !== motionBoxSignatures.get(element)) {
              if (!observed.has(element)) discover(element);
              invalidateBox(element, true);
              if (concentricObserved.size > 0) refreshConcentricDescendants(element, true);
              urgentMotion = true;
            }
          }
          continue;
        }
        if (record.attributeName === "style") {
          // Non-shape ancestors (including <html>) have no cached signature.
          // Scroll locking and motion must not invalidate every descendant path.
          let previous = styleSignatures.get(element);
          const current = styleSignature(element.style);
          if (previous === undefined) {
            previousStyle.cssText = record.oldValue ?? "";
            previous = styleSignature(previousStyle);
          }
          styleSignatures.set(element, current);
          if (previous === current) {
            if (isAnimating) {
              const nextMotionBox = motionBoxSignature(element);
              if (nextMotionBox !== motionBoxSignatures.get(element)) {
                if (!observed.has(element)) discover(element);
                invalidateBox(element, true);
                if (concentricObserved.size > 0) refreshConcentricDescendants(element, true);
                urgentMotion = true;
              }
            }
            continue;
          }
        }
        if (isAnimating) urgentMotion = true;
        invalidate(element, isAnimating);
        discover(element);
        refreshObservedDescendants(element);
      }
    }
    if (urgentMotion) {
      flushSet(urgentPending);
      if (pending.size > 0) schedule();
    } else if (pending.size > 0) {
      schedule();
    }
  });

  mutationObserver.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: [
      "class",
      "style",
      "data-shape-engine",
      "data-motion-phase",
      "data-motion-radius",
      "data-selected",
      "data-selection-start",
      "data-selection-end",
    ],
  });

  const onOptionItemEngage = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const item = target.closest<HTMLElement>('[data-slot="list-box-item"], [data-slot="menu-item"]');
    if (!item || observed.has(item)) return;
    discover(item, true);
    schedule();
  };
  root.addEventListener("pointerover", onOptionItemEngage, {passive: true});
  root.addEventListener("focusin", onOptionItemEngage, {passive: true});

  const onWindowResize = () => {
    observed.forEach((el) => invalidate(el));
    scan(root as Node);
    schedule();
  };
  window.addEventListener("resize", onWindowResize, {passive: true});
  if (documentRoot instanceof HTMLElement) documentRoot.dataset.shapeRendererMode = g2Supported ? "border-shape" : "border-radius-fallback";
  scan(root as Node);
  schedule();

  return () => {
    stopped = true;
    mutationObserver.disconnect();
    resizeObserver.disconnect();
    root.removeEventListener("pointerover", onOptionItemEngage);
    root.removeEventListener("focusin", onOptionItemEngage);
    window.removeEventListener("resize", onWindowResize);
    if (frame) cancelAnimationFrame(frame);
    observed.forEach((element) => {
      element.style.removeProperty("border-shape");
      element.style.removeProperty("--shape-clip-path");
      delete element.dataset.shapeRenderer;
      delete element.dataset.shapeRendererError;
      delete element.dataset.shapeOffset;
      delete element.dataset.shapeCircleLint;
      delete element.dataset.shapeCircleLintSignature;
    });
    if (documentRoot instanceof HTMLElement) {
      delete documentRoot.dataset.shapeRendererMode;
      fallbackCleanup();
    }
  };
}
