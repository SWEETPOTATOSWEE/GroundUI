"use client";

import {animate, cancelFrame, frame, useMotionValue, type AnimationPlaybackControls} from "motion/react";
import {useCallback, useLayoutEffect, useRef, useState, type RefObject} from "react";
import {useMediaQuery} from "../hooks/use-media-query";
import {getDropletSpringDamping, type DropletPlacement} from "./droplet-geometry";
import {createDropletSurface, type TriggerStyleSnapshot} from "./droplet-surface";
import {GROUNDUI_MOTION_TOKENS} from "./motion-tokens";

type Options = {
  enabled: boolean;
  isOpen: boolean;
  surfaceRef: RefObject<HTMLElement | null>;
  triggerRef?: RefObject<Element | null>;
  onEntryReady?: (surface: HTMLElement) => void;
};

// Physics owns height/width/velocity, layout owns the fixed content box, presence owns removal.
export function useDropletMotion({enabled, isOpen, surfaceRef, triggerRef, onEntryReady}: Options) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const height = useMotionValue(0);
  const width = useMotionValue(0);
  const nudge = useMotionValue(0);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [retained, setRetained] = useState(false);
  const isHeightAnimatingRef = useRef(false);
  const generation = useRef(0);
  const refresh = useRef<(() => void) | null>(null);
  const refreshSurface = useCallback(() => {
    refresh.current?.();
  }, []);
  const pointerGate = useRef<{surface: HTMLElement; isOpen: boolean; deadline: number} | null>(null);
  const triggerStyleSnapshotRef = useRef<TriggerStyleSnapshot | null>(null);
  const settledOpenRef = useRef(false);

  useLayoutEffect(() => {
    const version = ++generation.current;
    if (!enabled) {
      pointerGate.current = null;
      triggerStyleSnapshotRef.current = null;
      settledOpenRef.current = false;
      height.jump(0);
      width.jump(0);
      nudge.jump(0);
      setRetained(false);
      isHeightAnimatingRef.current = false;
      return;
    }
    const surface = surfaceRef.current;
    if (!surface) return;
    const trigger = triggerRef?.current;
    const layout = createDropletSurface(
      surface,
      contentRef.current,
      trigger,
      !isOpen ? triggerStyleSnapshotRef.current : null,
    );
    const original = {visibility: surface.style.visibility, pointerEvents: surface.style.pointerEvents,
      inert: surface.hasAttribute("inert"), hidden: surface.getAttribute("aria-hidden")};
    if (isOpen) setRetained(true);
    else {
      surface.setAttribute("inert", "");
      surface.setAttribute("aria-hidden", "true");
    }
    if (!pointerGate.current || pointerGate.current.surface !== surface || (isOpen && !pointerGate.current.isOpen)) {
      pointerGate.current = {surface, isOpen, deadline: performance.now() + GROUNDUI_MOTION_TOKENS.droplet.entryPointerBlockMs};
    } else pointerGate.current.isOpen = isOpen;
    let acceptsPointer = false;
    let pointerTimer: ReturnType<typeof setTimeout> | undefined;
    surface.style.pointerEvents = "none";
    const allowPointer = () => {
      if (!isOpen || version !== generation.current) return;
      acceptsPointer = true;
      surface.style.pointerEvents = original.pointerEvents;
    };
    if (isOpen) {
      const remaining = Math.max(0, Math.ceil(pointerGate.current.deadline - performance.now()));
      if (remaining === 0) allowPointer();
      else pointerTimer = setTimeout(allowPointer, remaining);
    }
    const blockPointer = (event: Event) => {
      if (acceptsPointer || (event.type === "click" && event instanceof MouseEvent && event.detail === 0)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const pointerEvents = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "touchstart", "touchend"];
    pointerEvents.forEach((type) => surface.addEventListener(type, blockPointer, {capture: true, passive: false}));

    let heightControl: AnimationPlaybackControls | undefined;
    let widthControl: AnimationPlaybackControls | undefined;
    let nudgeControl: AnimationPlaybackControls | undefined;
    let nudgeStage: "idle" | "pushed" | "returning" = "idle";
    let signedNudgeTarget = 0;
    let measureFrame = 0;
    let exitFrame = 0;
    let started = false;
    let completed = false;
    let exitBoxClamped = false;
    let exitFinishing = false;
    let signature = "";
    const positionSignature = () => [surface.dataset["placement"], ...["top", "left", "right", "bottom", "width", "max-height"]
      .map((property) => surface.style.getPropertyValue(property))].join("|");
    const nudgeSpring = isOpen
      ? GROUNDUI_MOTION_TOKENS.spring.dropletTrigger.open
      : GROUNDUI_MOTION_TOKENS.spring.dropletTrigger.close;
    const nudgeConfig = isOpen
      ? GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.open
      : GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.close;
    let nudgeSettled = nudgeConfig.distancePx <= 0;
    let tryFinishPhase = () => {};
    const syncNudgeStage = (phaseProgress: number) => {
      if (!started || completed || exitFinishing) return;
      if (
        nudgeStage !== "returning" &&
        phaseProgress >= nudgeConfig.returnProgress
      ) {
        nudgeStage = "returning";
        nudgeControl?.stop();
        if (Math.abs(nudge.get()) < 0.2 && Math.abs(nudge.getVelocity()) < 1) {
          nudge.jump(0);
          nudgeSettled = true;
          tryFinishPhase();
          return;
        }
        nudgeControl = animate(nudge, 0, {
          ...nudgeSpring,
          velocity: nudge.getVelocity(),
          onComplete: () => {
            nudgeSettled = true;
            tryFinishPhase();
          },
        });
      } else if (
        nudgeStage === "idle" &&
        phaseProgress >= nudgeConfig.startProgress &&
        Math.abs(signedNudgeTarget) > 0
      ) {
        nudgeStage = "pushed";
        nudgeSettled = false;
        nudgeControl?.stop();
        nudgeControl = animate(nudge, signedNudgeTarget, {
          ...nudgeSpring,
          velocity: nudge.getVelocity(),
        });
      }
    };
    const complete = () => {
      if (completed || version !== generation.current) return;
      completed = true;
      isHeightAnimatingRef.current = false;
      nudgeControl?.stop();
      nudge.jump(0);
      if (isOpen) {
        settledOpenRef.current = true;
        layout.settleOpen();
      } else {
        settledOpenRef.current = false;
        layout.restore();
        surface.style.visibility = "hidden";
        height.jump(0);
        width.jump(0);
      }
      surface.dataset["motionPhase"] = isOpen ? "open" : "closed";
      signature = positionSignature();
      if (!isOpen) setRetained(false);
    };
    const finishExit = () => {
      if (exitFinishing || version !== generation.current) return;
      exitFinishing = true;
      heightControl?.stop();
      widthControl?.stop();
      nudgeControl?.stop();
      const initialHeight = layout.geometry?.initialHeight ?? 0;
      const initialWidth = layout.geometry?.initialWidth ?? 0;
      height.jump(initialHeight);
      width.jump(initialWidth);
      nudge.jump(0);
      layout.paint(initialHeight, initialWidth, true, 0);
      // Present trigger-sized endpoint and let the G2 path refresh before removing the DOM.
      exitFrame = requestAnimationFrame(() => {
        if (version !== generation.current) return;
        exitFrame = requestAnimationFrame(() => {exitFrame = 0; complete();});
      });
    };
    let heightExitClamped = false;
    let widthExitClamped = false;
    const clampExitBox = () => {
      if (exitFinishing || version !== generation.current) return;
      const initialHeight = layout.geometry?.initialHeight ?? 0;
      const initialWidth = layout.geometry?.initialWidth ?? 0;
      if (!heightExitClamped && height.get() <= initialHeight + 0.5) {
        heightExitClamped = true;
        heightControl?.stop();
        height.jump(initialHeight);
      }
      if (!widthExitClamped && width.get() <= initialWidth + 0.5) {
        widthExitClamped = true;
        widthControl?.stop();
        width.jump(initialWidth);
      }
      if (heightExitClamped && widthExitClamped) {
        exitBoxClamped = true;
      }
      const curH = heightExitClamped ? initialHeight : height.get();
      const curW = widthExitClamped ? initialWidth : width.get();
      if (exitBoxClamped) {
        syncNudgeStage(1);
        layout.paint(initialHeight, initialWidth, true, nudge.get());
        if (nudgeSettled) finishExit();
      } else {
        const frame = layout.paint(curH, curW, true, nudge.get());
        if (frame) syncNudgeStage(frame.phaseProgress);
      }
    };
    let lastH = NaN;
    let lastW = NaN;
    let lastN = NaN;
    const paint = () => {
      if (completed || exitFinishing) return;
      const minHeight = layout.geometry?.initialHeight ?? 0;
      const minWidth = layout.geometry?.initialWidth ?? 0;
      const h = height.get();
      const w = width.get();
      const n = nudge.get();
      if (h === lastH && w === lastW && n === lastN && !exitBoxClamped) return;
      lastH = h;
      lastW = w;
      lastN = n;
      if (
        !isOpen &&
        started &&
        (exitBoxClamped || h <= minHeight + 0.5 || w <= minWidth + 0.5)
      ) {
        clampExitBox();
        return;
      }
      const frame = layout.paint(h, w, !isOpen, n);
      if (frame) syncNudgeStage(frame.phaseProgress);
    };
    const measure = () => {
      measureFrame = 0;
      // Never sample the animated shell as the next target: once started, this phase's geometry is fixed.
      if (started) return;
      const rawPlacement = surface.dataset["placement"];
      const placement = rawPlacement?.split(" ")[0] as DropletPlacement | undefined;
      if (!reducedMotion && trigger && !placement && isOpen) return;
      const geometry = layout.measure(placement ?? "bottom");
      if (isOpen && layout.triggerStyleSnapshot) {
        triggerStyleSnapshotRef.current = layout.triggerStyleSnapshot;
      } else if (!isOpen && surface.contains(surface.ownerDocument.activeElement) && trigger instanceof HTMLElement) {
        trigger.focus({preventScroll: true});
      }
      signature = positionSignature();
      started = true;
      observer.disconnect();
      resize.disconnect();
      doc.removeEventListener("scroll", scheduleMeasure, true);
      doc.defaultView?.removeEventListener("resize", scheduleMeasure);
      surface.style.visibility = original.visibility;
      if (isOpen) onEntryReady?.(surface);
      if (reducedMotion || !geometry) {
        height.jump(isOpen ? geometry?.size.height ?? 0 : 0);
        width.jump(isOpen ? geometry?.size.width ?? 0 : 0);
        nudge.jump(0);
        complete();
        return;
      }
      if (isOpen && height.get() <= geometry.initialHeight) {
        height.jump(geometry.initialHeight);
        width.jump(geometry.initialWidth);
        nudge.jump(0);
      } else if (!isOpen) {
        if (settledOpenRef.current || height.get() <= 0 || height.get() > geometry.size.height) {
          height.jump(geometry.size.height);
        }
        if (settledOpenRef.current || width.get() <= 0 || width.get() > geometry.size.width) {
          width.jump(geometry.size.width);
        }
        settledOpenRef.current = false;
      }
      const directionSign = isOpen ? 1 : -1;
      signedNudgeTarget = nudgeConfig.distancePx * directionSign;
      nudgeStage = "idle";
      isHeightAnimatingRef.current = true;
      surface.dataset["motionPhase"] = isOpen ? "entering" : "exiting";
      layout.lock();
      signature = positionSignature();
      const initialFrame = layout.paint(height.get(), width.get(), !isOpen, nudge.get());
      if (
        !isOpen &&
        height.get() <= geometry.initialHeight + 0.5 &&
        width.get() <= geometry.initialWidth + 0.5
      ) {
        finishExit();
        return;
      }
      let heightSettled = false;
      let widthSettled = Math.abs(width.get() - (isOpen ? geometry.size.width : geometry.initialWidth)) < 0.5 && Math.abs(width.getVelocity()) < 1;
      if (!isOpen && widthSettled) widthExitClamped = true;
      tryFinishPhase = () => {
        if (isOpen) {
          if (heightSettled && widthSettled && nudgeSettled) complete();
        } else if (exitBoxClamped && nudgeSettled) {
          finishExit();
        }
      };
      if (initialFrame) syncNudgeStage(initialFrame.phaseProgress);
      heightControl = animate(height, isOpen ? geometry.size.height : geometry.initialHeight, {
        ...GROUNDUI_MOTION_TOKENS.spring.dropletHeight,
        damping: getDropletSpringDamping(geometry, GROUNDUI_MOTION_TOKENS.spring.dropletHeight),
        velocity: height.getVelocity(),
        onComplete: isOpen
          ? () => {
              heightSettled = true;
              syncNudgeStage(1);
              tryFinishPhase();
            }
          : () => {
              heightExitClamped = true;
              height.jump(geometry.initialHeight);
              clampExitBox();
            },
      });
      widthControl = animate(width, isOpen ? geometry.size.width : geometry.initialWidth, {
        ...GROUNDUI_MOTION_TOKENS.spring.dropletWidth,
        damping: getDropletSpringDamping(geometry, GROUNDUI_MOTION_TOKENS.spring.dropletWidth),
        velocity: width.getVelocity(),
        onComplete: isOpen
          ? () => {
              widthSettled = true;
              tryFinishPhase();
            }
          : () => {
              widthExitClamped = true;
              width.jump(geometry.initialWidth);
              clampExitBox();
            },
      });
    };
    const scheduleMeasure = () => {
      if (!measureFrame) measureFrame = requestAnimationFrame(measure);
    };
    // Motion updates all springs in its update phase. Render their final values
    // together once in the render phase, rather than repainting intermediate boxes.
    const schedulePaint = () => frame.render(paint);
    const unsubscribeHeight = height.on("change", schedulePaint);
    const unsubscribeWidth = width.on("change", schedulePaint);
    const unsubscribeNudge = nudge.on("change", schedulePaint);
    const observer = new MutationObserver(() => {
      if (positionSignature() !== signature && (completed || !started)) scheduleMeasure();
    });
    observer.observe(surface, {attributes: true, attributeFilter: ["style", "data-placement"]});
    const resize = new ResizeObserver(() => {if (completed || !started) scheduleMeasure();});
    resize.observe(surface);
    if (trigger) resize.observe(trigger);
    const doc = surface.ownerDocument;
    doc.addEventListener("scroll", scheduleMeasure, true);
    doc.defaultView?.addEventListener("resize", scheduleMeasure);
    surface.style.visibility = "hidden";
    refresh.current = measure;
    measure();

    return () => {
      generation.current = version + 1;
      refresh.current = null;
      isHeightAnimatingRef.current = false;
      heightControl?.stop();
      widthControl?.stop();
      nudgeControl?.stop();
      cancelFrame(paint);
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(exitFrame);
      observer.disconnect();
      resize.disconnect();
      unsubscribeHeight();
      unsubscribeWidth();
      unsubscribeNudge();
      doc.removeEventListener("scroll", scheduleMeasure, true);
      doc.defaultView?.removeEventListener("resize", scheduleMeasure);
      clearTimeout(pointerTimer);
      pointerEvents.forEach((type) => surface.removeEventListener(type, blockPointer, true));
      layout.restore();
      surface.style.visibility = original.visibility;
      surface.style.pointerEvents = original.pointerEvents;
      if (!original.inert) surface.removeAttribute("inert");
      if (original.hidden === null) surface.removeAttribute("aria-hidden");
      else surface.setAttribute("aria-hidden", original.hidden);
      delete surface.dataset["motionPhase"];
    };
  }, [enabled, isOpen, reducedMotion, surfaceRef, triggerRef, height, width, nudge, onEntryReady]);

  // React Aria may resolve placement during a parent rerender. Refresh readiness
  // without destroying the layout session or restarting the active spring.
  useLayoutEffect(refreshSurface);

  return {isExiting: enabled && !isOpen && retained, isHeightAnimatingRef, contentRef, refresh: refreshSurface};
}

