"use client";

import type {SpringOptions} from "motion/react";
import type {CSSProperties, HTMLAttributes, ReactNode, Ref} from "react";

import {filterDOMProps, mergeProps, mergeRefs, useObjectRef} from "@react-aria/utils";
import React, {createContext, use, useEffect, useLayoutEffect, useMemo, useRef} from "react";
import {DismissButton, Overlay, useIsSSR, useOverlay} from "react-aria";
import {OverlayTriggerStateContext} from "react-aria-components/Dialog";

import {useOverlayState, type UseOverlayStateReturn} from "../hooks/use-overlay-state";
import {GROUNDUI_MOTION_TOKENS} from "./motion-tokens";

/* -------------------------------------------------------------------------------------------------
 * Stable Scroll & Top-Level Aria-Hidden Lock
 * Keeps native scrollbar and scrollbar-gutter intact (zero layout jump) while blocking background
 * document scroll via non-passive event listeners outside scrollable dialog descendants.
 * -----------------------------------------------------------------------------------------------*/
let activeScrollLockCount = 0;
let removeScrollLockListeners: (() => void) | null = null;

const OVERLAY_ROOT_SELECTOR =
  '[data-slot="modal-backdrop"], [data-slot="alert-dialog-backdrop"], [data-slot="drawer-backdrop"], [role="dialog"], [role="alertdialog"]';

function canElementScrollOnAxis(el: HTMLElement, axis: "x" | "y", delta: number): boolean {
  const style = window.getComputedStyle(el);
  const overflow = axis === "y" ? style.overflowY : style.overflowX;
  if (overflow !== "auto" && overflow !== "scroll" && overflow !== "overlay") {
    return false;
  }
  const scrollSize = axis === "y" ? el.scrollHeight : el.scrollWidth;
  const clientSize = axis === "y" ? el.clientHeight : el.clientWidth;
  if (scrollSize <= clientSize + 1) {
    return false;
  }
  if (delta === 0) return true;
  const scrollPos = axis === "y" ? el.scrollTop : el.scrollLeft;
  if (delta < 0) {
    return scrollPos > 0;
  }
  return scrollPos + clientSize < scrollSize - 1;
}

function canScrollWithinOverlay(target: EventTarget | null, deltaX: number, deltaY: number): boolean {
  if (!(target instanceof Element)) return false;
  const overlayRoot = target.closest(OVERLAY_ROOT_SELECTOR);
  if (!overlayRoot) return false;

  const primaryAxis: "x" | "y" = Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
  const primaryDelta = primaryAxis === "x" ? deltaX : deltaY;

  let node: Element | null = target;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node instanceof HTMLElement && canElementScrollOnAxis(node, primaryAxis, primaryDelta)) {
      return true;
    }
    if (node === overlayRoot) break;
    node = node.parentElement;
  }
  return false;
}

function acquireStableScrollLock() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  activeScrollLockCount += 1;
  if (activeScrollLockCount !== 1) return;

  let touchStartX = 0;
  let touchStartY = 0;

  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey) return;
    if (!canScrollWithinOverlay(event.target, event.deltaX, event.deltaY)) {
      event.preventDefault();
    }
  };

  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  };

  const onTouchMove = (event: TouchEvent) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    const deltaX = touchStartX - touch.clientX;
    const deltaY = touchStartY - touch.clientY;
    if (!canScrollWithinOverlay(event.target, deltaX, deltaY)) {
      event.preventDefault();
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
    if (!scrollKeys.has(event.key)) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.tagName === "BUTTON" ||
        target.getAttribute("role") === "button" ||
        target.getAttribute("role") === "option" ||
        target.getAttribute("role") === "menuitem" ||
        target.getAttribute("role") === "tab" ||
        target.getAttribute("role") === "slider")
    ) {
      return;
    }
    const deltaY = event.key === "ArrowUp" || event.key === "PageUp" || event.key === "Home" ? -1 : 1;
    if (!canScrollWithinOverlay(target, 0, deltaY)) {
      event.preventDefault();
    }
  };

  window.addEventListener("wheel", onWheel, {passive: false});
  window.addEventListener("touchstart", onTouchStart, {passive: true});
  window.addEventListener("touchmove", onTouchMove, {passive: false});
  window.addEventListener("keydown", onKeyDown, {passive: false});

  removeScrollLockListeners = () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKeyDown);
  };
}

function releaseStableScrollLock() {
  if (typeof document === "undefined" || activeScrollLockCount <= 0) return;
  activeScrollLockCount -= 1;
  if (activeScrollLockCount !== 0) return;

  removeScrollLockListeners?.();
  removeScrollLockListeners = null;
}

const ariaHiddenRefCounts = new WeakMap<Element, number>();

function hideOutsideTopLevel(targetNode: HTMLElement | null): () => void {
  if (typeof document === "undefined" || !targetNode) return () => undefined;
  const body = document.body;
  if (!body) return () => undefined;

  const hiddenElements: Element[] = [];
  for (let child = body.firstElementChild; child; child = child.nextElementSibling) {
    if (
      child === targetNode ||
      child.contains(targetNode) ||
      child.tagName === "SCRIPT" ||
      child.tagName === "STYLE" ||
      (child instanceof HTMLElement &&
        (child.dataset["liveAnnouncer"] === "true" ||
          child.dataset["reactAriaTopLayer"] !== undefined))
    ) {
      continue;
    }
    const count = ariaHiddenRefCounts.get(child) ?? 0;
    if (count === 0) {
      if (child.getAttribute("aria-hidden") === "true") {
        continue;
      }
      child.setAttribute("aria-hidden", "true");
    }
    ariaHiddenRefCounts.set(child, count + 1);
    hiddenElements.push(child);
  }

  return () => {
    for (const el of hiddenElements) {
      const count = ariaHiddenRefCounts.get(el) ?? 0;
      if (count <= 1) {
        ariaHiddenRefCounts.delete(el);
        el.removeAttribute("aria-hidden");
      } else {
        ariaHiddenRefCounts.set(el, count - 1);
      }
    }
  };
}

/* -------------------------------------------------------------------------------------------------
 * Compositor-Accelerated WAAPI Spring Animator
 * Samples springs once for WAAPI playback. Keep animated properties to transform/opacity;
 * animating filters or paint properties can still require expensive rendering work.
 * -----------------------------------------------------------------------------------------------*/
export interface SpringSample {
  tMs: number;
  value: number;
  velocity: number;
}

export interface SpringWAAPIHandle {
  stop: () => void;
  getState: () => {value: number; velocity: number};
}

/** Resolve once at entry; only small surface shadows, never backdrop filters, are faded. */
export function fadeBoxShadow(shadow: string, progress: number): string {
  const opacity = Math.max(0, Math.min(1, progress));
  if (opacity === 0 || shadow === "none") return "none";
  if (opacity === 1) return shadow;
  // Computed shadow colors are flat CSS color functions (rgb, color, oklch, ...).
  // Match the color only; preserve inset flags, offsets, blur and spread of every shadow.
  return shadow.replace(/(?:rgba?|hsla?|color|oklch|oklab|lch|lab)\([^)]*\)/g,
    (color) => `color-mix(in srgb, ${color} ${opacity * 100}%, transparent)`);
}

export function simulateSpringTrajectory(
  from: number,
  to: number,
  initialVelocity: number,
  springConfig: SpringOptions,
  options?: {
    restDelta?: number;
    restSpeed?: number;
    exitCutoff?: number;
    isClosing?: boolean;
  },
): SpringSample[] {
  const stiffness = springConfig.stiffness ?? 340;
  const damping = springConfig.damping ?? 32;
  const mass = springConfig.mass ?? 0.7;
  const restDelta = options?.restDelta ?? Math.max(0.004, Math.abs(to - from) * 0.005);
  const restSpeed = options?.restSpeed ?? Math.max(0.02, Math.abs(to - from) * 0.04);
  const exitCutoff = options?.exitCutoff;
  const isClosing = options?.isClosing ?? false;

  const samples: SpringSample[] = [{tMs: 0, value: from, velocity: initialVelocity}];
  if (Math.abs(to - from) <= restDelta && Math.abs(initialVelocity) <= restSpeed) {
    samples.push({tMs: 16, value: to, velocity: 0});
    return samples;
  }

  let pos = from;
  let vel = initialVelocity;
  const dt = 0.001; // 1ms integration step
  const maxSteps = 750;

  for (let step = 1; step <= maxSteps; step += 1) {
    const force = -stiffness * (pos - to) - damping * vel;
    const accel = force / mass;
    vel += accel * dt;
    pos += vel * dt;

    if (step % 4 === 0) {
      samples.push({tMs: step, value: pos, velocity: vel});
    }

    if (step >= 16) {
      if (isClosing && exitCutoff !== undefined && Math.abs(pos - to) <= exitCutoff) {
        samples.push({tMs: step, value: to, velocity: 0});
        break;
      }
      if (Math.abs(pos - to) <= restDelta && Math.abs(vel) <= restSpeed) {
        samples.push({tMs: step, value: to, velocity: 0});
        break;
      }
    }
  }

  const last = samples[samples.length - 1];
  if (!last || last.value !== to) {
    samples.push({tMs: (last?.tMs ?? 200) + 4, value: to, velocity: 0});
  }

  return samples;
}

export function animateSpringWAAPI(
  el: HTMLElement,
  from: number,
  to: number,
  initialVelocity: number,
  springConfig: SpringOptions,
  buildKeyframe: (value: number) => Keyframe,
  onComplete?: () => void,
  options?: {
    restDelta?: number;
    restSpeed?: number;
    exitCutoff?: number;
    isClosing?: boolean;
    keyframeCount?: number;
    onUpdate?: (value: number) => void;
    /** Fade glass paint/content separately so the host does not become a backdrop root. */
    opacityTargets?: Array<{element: HTMLElement; pseudoElement?: string}>;
  },
): SpringWAAPIHandle {
  const trajectory = simulateSpringTrajectory(from, to, initialVelocity, springConfig, options);
  const totalDurationMs = Math.max(16, trajectory[trajectory.length - 1]?.tMs ?? 220);
  const startTime = typeof performance !== "undefined" ? performance.now() : Date.now();

  const getState = () => {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const elapsed = Math.max(0, now - startTime);
    if (elapsed >= totalDurationMs) {
      return {value: to, velocity: 0};
    }
    // Binary or linear search over trajectory (<= 190 entries, ~4ms steps)
    const approxIdx = Math.min(
      trajectory.length - 1,
      Math.max(0, Math.floor(elapsed / 4)),
    );
    const sample = trajectory[approxIdx] ?? trajectory[trajectory.length - 1];
    return sample ? {value: sample.value, velocity: sample.velocity} : {value: to, velocity: 0};
  };

  if (typeof el.animate !== "function") {
    options?.onUpdate?.(to);
    onComplete?.();
    return {
      stop: () => undefined,
      getState: () => ({value: to, velocity: 0}),
    };
  }

  const keyframeCount = options?.keyframeCount ?? 28;
  const keyframes: Keyframe[] = [];
  for (let i = 0; i <= keyframeCount; i += 1) {
    const ratio = i / keyframeCount;
    const targetMs = ratio * totalDurationMs;
    const idx = Math.min(
      trajectory.length - 1,
      Math.max(0, Math.round((targetMs / totalDurationMs) * (trajectory.length - 1))),
    );
    const val = i === keyframeCount ? to : (trajectory[idx]?.value ?? to);
    keyframes.push(buildKeyframe(val));
  }

  let stopped = false;
  let rafId = 0;
  let anim: Animation | null = null;
  const opacityAnimations: Animation[] = [];
  try {
    anim = el.animate(keyframes, {
      duration: totalDurationMs,
      easing: "linear",
      fill: "forwards",
    });
    if (options?.opacityTargets?.length) {
      const opacityFrames = keyframes.map((_, i) => {
        const idx = Math.round((i / keyframeCount) * (trajectory.length - 1));
        const value = i === keyframeCount ? to : (trajectory[idx]?.value ?? to);
        return {opacity: Math.max(0, Math.min(1, value))};
      });
      for (const {element, pseudoElement} of options.opacityTargets) {
        opacityAnimations.push(element.animate(opacityFrames, {
          duration: totalDurationMs,
          easing: "linear",
          fill: "forwards",
          ...(pseudoElement ? {pseudoElement} : {}),
        }));
      }
    }
  } catch {
    anim?.cancel();
    opacityAnimations.forEach((animation) => animation.cancel());
    options?.onUpdate?.(to);
    onComplete?.();
    return {
      stop: () => undefined,
      getState: () => ({value: to, velocity: 0}),
    };
  }

  if (options?.onUpdate && typeof requestAnimationFrame === "function") {
    const tick = () => {
      if (stopped) return;
      const {value} = getState();
      options.onUpdate?.(value);
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - startTime < totalDurationMs && !stopped) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  anim.onfinish = () => {
    if (stopped) return;
    stopped = true;
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    options?.onUpdate?.(to);
    onComplete?.();
    anim?.cancel();
    opacityAnimations.forEach((animation) => animation.cancel());
  };

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      if (rafId && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      try {
        anim?.cancel();
        opacityAnimations.forEach((animation) => animation.cancel());
      } catch {
        // ignore
      }
    },
    getState,
  };
}

/* -------------------------------------------------------------------------------------------------
 * Dedicated Leaf Backdrop Layer (fixed blur, compositor opacity fade)
 * -----------------------------------------------------------------------------------------------*/
export interface OverlayBackdropLayerProps {
  disableAnimation?: boolean;
  isOpen: boolean;
  reducedMotion: boolean;
  variant?: "opaque" | "blur" | "transparent" | string;
  blurPx?: number;
  onExitComplete: () => void;
}

export function OverlayBackdropLayer({
  disableAnimation = false,
  blurPx = 12,
  isOpen,
  onExitComplete,
  reducedMotion,
  variant = "opaque",
}: OverlayBackdropLayerProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);
  const onExitCompleteRef = useRef(onExitComplete);
  onExitCompleteRef.current = onExitComplete;

  useLayoutEffect(() => {
    acquireStableScrollLock();
    return releaseStableScrollLock;
  }, []);

  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    const target = isOpen ? 1 : 0;
    const finish = () => {
      progressRef.current = target;
      el.style.opacity = `${target}`;
      if (!isOpen) onExitCompleteRef.current();
    };

    if (disableAnimation || variant === "transparent" || typeof el.animate !== "function") {
      finish();
      return;
    }

    const from = progressRef.current;
    // Opacity is a timed fade, not a movement spring with a long settling tail.
    // On interruption, shorten the remaining fade to keep its speed continuous.
    let animation: Animation;
    try {
      animation = el.animate([{opacity: from}, {opacity: target}], {
        duration: GROUNDUI_MOTION_TOKENS.fade.durationMs * Math.abs(target - from),
        easing: GROUNDUI_MOTION_TOKENS.fade.easing,
        fill: "forwards",
      });
    } catch {
      finish();
      return;
    }
    animation.onfinish = () => {
      finish();
      animation.cancel();
    };
    return () => {
      // Read only when interrupted, before cancel restores the underlying style.
      progressRef.current = Number.parseFloat(getComputedStyle(el).opacity) || 0;
      el.style.opacity = `${progressRef.current}`;
      animation.onfinish = null;
      animation.cancel();
    };
  }, [disableAnimation, isOpen, reducedMotion, variant]);

  const blur = variant === "blur" ? `blur(${blurPx}px)` : "none";
  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      data-slot="backdrop-layer"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        contain: "strict",
        // Keep the compositor surface/backdrop root stable through open -> close.
        // Removing promotion at opacity 1 forces layer teardown before the exit fade.
        willChange: variant === "transparent" ? undefined : "opacity",
        transform: variant === "transparent" ? undefined : "translateZ(0)",
        backdropFilter: blur,
        WebkitBackdropFilter: blur,
        backgroundColor:
          variant === "transparent" ? "transparent" : "var(--color-backdrop, var(--backdrop))",
      }}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * Lightweight GroundModalOverlay & GroundModalContent
 * Replaces React Aria Components' ModalOverlayPrimitive & ModalPrimitive to avoid:
 * 1. useEnterAnimation / useExitAnimation double/triple synchronous re-renders & getAnimations() flushes
 * 2. useOverlayFocusContain's extra setContain(true) useLayoutEffect re-render
 * 3. scrollingElement.getBoundingClientRect() / scrollWidth / scrollHeight forced synchronous layout reflows
 * 4. ariaHideOutside's shouldUseInert=true walking 3,000+ DOM nodes on Frame 2 of open and Frame 1 of close
 * -----------------------------------------------------------------------------------------------*/
interface InternalModalContextValue {
  modalProps: HTMLAttributes<HTMLElement>;
  modalRef: React.RefObject<HTMLDivElement | null>;
  isExiting: boolean;
  isDismissable: boolean;
  state: UseOverlayStateReturn;
}

const InternalModalContext = createContext<InternalModalContextValue | null>(null);

export interface GroundModalOverlayProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "style"> {
  children?: ReactNode | ((renderProps: {isEntering: boolean; isExiting: boolean; state: any; defaultClassName: string}) => ReactNode);
  className?: string | ((renderProps: {isEntering: boolean; isExiting: boolean; state: any; defaultClassName: string}) => string);
  style?: CSSProperties | ((renderProps: {isEntering: boolean; isExiting: boolean; state: any; defaultClassName: string}) => CSSProperties);
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDismissable?: boolean;
  isKeyboardDismissDisabled?: boolean;
  isEntering?: boolean;
  isExiting?: boolean;
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
  UNSTABLE_portalContainer?: Element;
  ref?: Ref<HTMLDivElement>;
  "data-slot"?: string;
}

export function GroundModalOverlay({
  UNSTABLE_portalContainer,
  children,
  className,
  defaultOpen,
  isDismissable = true,
  isEntering = false,
  isExiting = false,
  isKeyboardDismissDisabled,
  isOpen,
  onOpenChange,
  ref,
  shouldCloseOnInteractOutside,
  style,
  ...props
}: GroundModalOverlayProps) {
  const contextState = use(OverlayTriggerStateContext);
  const localState = useOverlayState({
    isOpen,
    defaultOpen,
    onOpenChange,
  });
  const state =
    isOpen !== undefined || defaultOpen !== undefined || !contextState ? localState : contextState;
  const overlayRef = useObjectRef<HTMLDivElement>(ref as any);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const isSSR = useIsSSR();

  if ((!state.isOpen && !isExiting) || isSSR) {
    return null;
  }

  return (
    <GroundModalOverlayInner
      {...props}
      UNSTABLE_portalContainer={UNSTABLE_portalContainer}
      className={className}
      isDismissable={isDismissable}
      isEntering={isEntering}
      isExiting={isExiting}
      isKeyboardDismissDisabled={isKeyboardDismissDisabled}
      modalRef={modalRef}
      overlayRef={overlayRef}
      shouldCloseOnInteractOutside={shouldCloseOnInteractOutside}
      state={state}
      style={style}
    >
      {children}
    </GroundModalOverlayInner>
  );
}

function GroundModalOverlayInner({
  UNSTABLE_portalContainer,
  children,
  className,
  isDismissable = true,
  isEntering = false,
  isExiting = false,
  isKeyboardDismissDisabled,
  modalRef,
  overlayRef,
  shouldCloseOnInteractOutside,
  state,
  style,
  ...props
}: GroundModalOverlayProps & {
  state: UseOverlayStateReturn;
  overlayRef: React.RefObject<HTMLDivElement | null>;
  modalRef: React.RefObject<HTMLDivElement | null>;
}) {
  const {overlayProps, underlayProps} = useOverlay(
    {
      isOpen: state.isOpen,
      onClose: state.close,
      isDismissable,
      isKeyboardDismissDisabled,
      shouldCloseOnInteractOutside,
    },
    modalRef,
  );

  // Fast top-level aria-hidden lock that stays active until unmount instead of
  // walking 3,000+ DOM nodes with .inert = true on Frame 2 of open and Frame 1 of close.
  useEffect(() => {
    return hideOutsideTopLevel(overlayRef.current);
  }, [overlayRef]);

  const renderValues = useMemo(
    () => ({
      isEntering,
      isExiting,
      state,
      defaultClassName: "react-aria-ModalOverlay",
    }),
    [isEntering, isExiting, state],
  );

  const resolvedClassName =
    typeof className === "function" ? className(renderValues) : className ?? "react-aria-ModalOverlay";
  const resolvedStyle = typeof style === "function" ? style(renderValues) : style;
  const resolvedChildren = typeof children === "function" ? children(renderValues) : children;

  const internalContextValue = useMemo<InternalModalContextValue>(
    () => ({
      modalProps: overlayProps,
      modalRef,
      isExiting,
      isDismissable,
      state,
    }),
    [overlayProps, modalRef, isExiting, isDismissable, state],
  );

  return (
    <Overlay
      isExiting={isExiting}
      portalContainer={UNSTABLE_portalContainer}
      shouldContainFocus
    >
      <div
        {...mergeProps(filterDOMProps(props, {global: true}), underlayProps)}
        ref={overlayRef}
        className={resolvedClassName}
        data-entering={isEntering || undefined}
        data-exiting={isExiting || undefined}
        data-slot={props["data-slot"]}
        onClick={props.onClick}
        style={{
          ...resolvedStyle,
          "--visual-viewport-width": "100dvw",
          "--visual-viewport-height": "100dvh",
          backgroundColor: "transparent",
          backdropFilter: "none",
          WebkitBackdropFilter: "none",
        } as CSSProperties}
      >
        <InternalModalContext value={internalContextValue}>
          <OverlayTriggerStateContext value={state as any}>
            {resolvedChildren}
          </OverlayTriggerStateContext>
        </InternalModalContext>
      </div>
    </Overlay>
  );
}

export interface GroundModalContentProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "style"> {
  children?: ReactNode | ((renderProps: {isEntering: boolean; isExiting: boolean; state: any; defaultClassName: string}) => ReactNode);
  className?: string | ((renderProps: {isEntering: boolean; isExiting: boolean; state: any; defaultClassName: string}) => string);
  style?: CSSProperties | ((renderProps: {isEntering: boolean; isExiting: boolean; state: any; defaultClassName: string}) => CSSProperties);
  ref?: Ref<HTMLDivElement>;
  "data-slot"?: string;
  "data-placement"?: string;
}

export function GroundModalContent({
  children,
  className,
  ref,
  style,
  ...props
}: GroundModalContentProps) {
  const ctx = use(InternalModalContext);
  const state = use(OverlayTriggerStateContext);
  const mergedRefs = useMemo(
    () => (ctx ? mergeRefs(ref as any, ctx.modalRef) : (ref as any)),
    [ref, ctx],
  );
  const objectRef = useObjectRef<HTMLDivElement>(mergedRefs);

  const isExiting = ctx?.isExiting ?? false;
  const isDismissable = ctx?.isDismissable ?? true;
  const activeState = ctx?.state ?? state;

  const renderValues = useMemo(
    () => ({
      isEntering: false,
      isExiting,
      state: activeState,
      defaultClassName: "react-aria-Modal",
    }),
    [isExiting, activeState],
  );

  const resolvedClassName =
    typeof className === "function" ? className(renderValues) : className ?? "react-aria-Modal";
  const resolvedStyle = typeof style === "function" ? style(renderValues) : style;
  const resolvedChildren = typeof children === "function" ? children(renderValues) : children;

  return (
    <div
      {...mergeProps(filterDOMProps(props, {global: true}), ctx?.modalProps ?? {})}
      ref={objectRef}
      className={resolvedClassName}
      data-exiting={isExiting || undefined}
      data-placement={props["data-placement"]}
      data-slot={props["data-slot"]}
      style={resolvedStyle}
    >
      {isDismissable && activeState && <DismissButton onDismiss={activeState.close} />}
      {resolvedChildren}
    </div>
  );
}
