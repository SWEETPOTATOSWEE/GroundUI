"use client";

import {animate, useMotionValue, type AnimationPlaybackControls} from "motion/react";
import React, {
  createContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import {useMediaQuery} from "../hooks/use-media-query";
import {getDynamicPressTargetRect} from "./dynamic-press";
import {GROUNDUI_MOTION_TOKENS} from "./motion-tokens";

export const OverlayTriggerElementContext = createContext<
  ((el: HTMLElement | null) => void) | null
>(null);

let lastInteractedTriggerEl: HTMLElement | null = null;
let globalTriggerListenerInstalled = false;

function ensureGlobalTriggerListener() {
  if (globalTriggerListenerInstalled || typeof document === "undefined") return;
  globalTriggerListenerInstalled = true;
  const recordTrigger = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      target.closest(
        '[data-slot="modal-backdrop"], [data-slot="alert-dialog-backdrop"], [role="dialog"], [role="alertdialog"]',
      )
    ) {
      return;
    }
    const candidate = target.closest<HTMLElement>('[data-slot="button"], button, [role="button"]');
    if (candidate) {
      lastInteractedTriggerEl = candidate;
    }
  };
  document.addEventListener("pointerdown", recordTrigger, {capture: true, passive: true});
  document.addEventListener("keydown", recordTrigger, {capture: true, passive: true});
}

function captureStyleProperties(element: HTMLElement, properties: string[]) {
  const original = properties.map((property) => ({
    property,
    value: element.style.getPropertyValue(property),
    priority: element.style.getPropertyPriority(property),
  }));
  return () => {
    for (const {property, value, priority} of original) {
      if (value) element.style.setProperty(property, value, priority);
      else element.style.removeProperty(property);
    }
  };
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

export function resolveModalTriggerElement(rawTrigger?: Element | null): HTMLElement | null {
  const candidate =
    rawTrigger instanceof HTMLElement
      ? rawTrigger
      : lastInteractedTriggerEl && lastInteractedTriggerEl.isConnected
        ? lastInteractedTriggerEl
        : null;
  if (!candidate) return null;
  if (
    candidate.dataset["slot"] === "modal-trigger" ||
    candidate.dataset["slot"] === "alert-dialog-trigger" ||
    candidate.classList.contains("modal__trigger") ||
    candidate.classList.contains("alert-dialog__trigger")
  ) {
    return (
      candidate.querySelector<HTMLElement>('[data-slot="button"], button, [role="button"]') ??
      candidate
    );
  }
  return candidate;
}

interface ModalTriggerGeometry {
  targetLeft: number;
  targetTop: number;
  targetWidth: number;
  targetHeight: number;
  targetCenterX: number;
  targetCenterY: number;
  targetRadius: number;
  initialLeft: number;
  initialTop: number;
  initialWidth: number;
  initialHeight: number;
  triggerCenterX: number;
  triggerCenterY: number;
  pillRadius: number;
  contentLeft: number;
  contentTop: number;
  contentWidth: number;
  contentHeight: number;
  triggerBg: string;
}

const G2_PILL_MAX_HALF_MULTIPLIER = 1.4;

function measureModalTriggerGeometry(
  surface: HTMLElement,
  triggerEl: HTMLElement | null,
): ModalTriggerGeometry | null {
  const rect = surface.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const style = getComputedStyle(surface);
  const targetRadius =
    parseRadiusPx(surface.style.borderRadius) ||
    parseRadiusPx(style.getPropertyValue("--shape-radius")) ||
    parseRadiusPx(style.borderTopLeftRadius) ||
    36;

  const triggerRect =
    triggerEl && triggerEl.isConnected ? getDynamicPressTargetRect(triggerEl) : null;

  let triggerBg = "";
  if (triggerEl && triggerEl.isConnected) {
    const triggerStyle = getComputedStyle(triggerEl);
    if (isVisibleColor(triggerStyle.backgroundColor)) {
      triggerBg = triggerStyle.backgroundColor;
    }
  }

  const targetLeft = rect.left;
  const targetTop = rect.top;
  const targetWidth = rect.width;
  const targetHeight = rect.height;
  const targetCenterX = targetLeft + targetWidth * 0.5;
  const targetCenterY = targetTop + targetHeight * 0.5;

  let initialWidth: number;
  let initialHeight: number;
  let triggerCenterX: number;
  let triggerCenterY: number;
  let initialLeft: number;
  let initialTop: number;

  if (triggerRect && triggerRect.width > 0 && triggerRect.height > 0) {
    initialWidth = Math.max(24, Math.min(targetWidth, triggerRect.width));
    initialHeight = Math.max(20, Math.min(targetHeight, triggerRect.height));
    triggerCenterX = triggerRect.left + triggerRect.width * 0.5;
    triggerCenterY = triggerRect.top + triggerRect.height * 0.5;
    initialLeft = triggerCenterX - initialWidth * 0.5;
    initialTop = triggerCenterY - initialHeight * 0.5;
  } else {
    initialWidth = Math.min(targetWidth, 132);
    initialHeight = Math.min(targetHeight, 38);
    triggerCenterX = targetCenterX;
    triggerCenterY = targetCenterY;
    initialLeft = targetCenterX - initialWidth * 0.5;
    initialTop = targetCenterY - initialHeight * 0.5;
  }

  const pillRadius = 0.5 * Math.min(initialWidth, initialHeight) * G2_PILL_MAX_HALF_MULTIPLIER;

  const padLeft = pixels(style.paddingLeft);
  const padRight = pixels(style.paddingRight);
  const padTop = pixels(style.paddingTop);
  const padBottom = pixels(style.paddingBottom);
  const borderLeft = pixels(style.borderLeftWidth);
  const borderRight = pixels(style.borderRightWidth);
  const borderTop = pixels(style.borderTopWidth);
  const borderBottom = pixels(style.borderBottomWidth);

  const contentLeft = padLeft;
  const contentTop = padTop;
  const contentWidth = Math.max(0, targetWidth - padLeft - padRight - borderLeft - borderRight);
  const contentHeight = Math.max(0, targetHeight - padTop - padBottom - borderTop - borderBottom);

  return {
    targetLeft,
    targetTop,
    targetWidth,
    targetHeight,
    targetCenterX,
    targetCenterY,
    targetRadius,
    initialLeft,
    initialTop,
    initialWidth,
    initialHeight,
    triggerCenterX,
    triggerCenterY,
    pillRadius,
    contentLeft,
    contentTop,
    contentWidth,
    contentHeight,
    triggerBg,
  };
}

export interface UseModalTriggerMotionProps {
  enabled?: boolean;
  isOpen: boolean;
  surfaceRef: RefObject<HTMLElement | null>;
  triggerRef?: RefObject<Element | null>;
  onExitComplete?: () => void;
}

export function useModalTriggerMotion({
  enabled = true,
  isOpen,
  surfaceRef,
  triggerRef,
  onExitComplete,
}: UseModalTriggerMotionProps) {
  ensureGlobalTriggerListener();

  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const active = enabled && !reducedMotion;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const heightMotion = useMotionValue(0);
  const widthMotion = useMotionValue(0);

  const [isExiting, setIsExiting] = useState(false);

  const geometryRef = useRef<ModalTriggerGeometry | null>(null);
  const lockedRef = useRef(false);
  const maxEnterPXRef = useRef(0);
  const maxEnterPYRef = useRef(0);
  const restoreSurfaceRef = useRef<() => void>(() => {});
  const restoreViewportRef = useRef<() => void>(() => {});
  const restoreContentRef = useRef<() => void>(() => {});
  const restoreTriggerRef = useRef<() => void>(() => {});
  const lockedTriggerElRef = useRef<HTMLElement | null>(null);
  const onExitCompleteRef = useRef(onExitComplete);
  onExitCompleteRef.current = onExitComplete;

  useLayoutEffect(() => {
    // Only the active animation mode owns exit completion.
    if (!enabled) return;

    const surface = surfaceRef.current;
    if (!surface) {
      if (!isOpen) {
        onExitCompleteRef.current?.();
      }
      return;
    }

    if (reducedMotion) {
      delete surface.dataset["entering"];
      delete surface.dataset["exiting"];
      delete surface.dataset["motionPhase"];
      delete surface.dataset["motionRadius"];
      setIsExiting(false);
      if (!isOpen) {
        onExitCompleteRef.current?.();
      }
      return;
    }

    const triggerEl = resolveModalTriggerElement(triggerRef?.current);
    const viewport = viewportRef.current;
    const content = contentRef.current;

    const lockTriggerElement = (targetTrigger: HTMLElement | null) => {
      if (!targetTrigger) return;
      if (lockedTriggerElRef.current === targetTrigger) return;
      restoreTriggerRef.current();
      const restore = captureStyleProperties(targetTrigger, [
        "opacity",
        "pointer-events",
        "will-change",
      ]);
      lockedTriggerElRef.current = targetTrigger;
      targetTrigger.style.opacity = "0";
      targetTrigger.style.pointerEvents = "none";
      restoreTriggerRef.current = () => {
        restore();
        lockedTriggerElRef.current = null;
        restoreTriggerRef.current = () => {};
      };
    };

    const lockShell = (geom: ModalTriggerGeometry) => {
      if (lockedRef.current) return;
      lockedRef.current = true;

      restoreSurfaceRef.current = captureStyleProperties(surface, [
        "position",
        "left",
        "top",
        "right",
        "bottom",
        "margin",
        "width",
        "height",
        "min-width",
        "max-width",
        "min-height",
        "max-height",
        "padding",
        "box-sizing",
        "overflow",
        "transform",
        "opacity",
        "pointer-events",
        "will-change",
        "--droplet-radius",
        "--glass-surface-opacity",
        "--glass-shell-mix",
        "--trigger-morph-bg",
      ]);

      Object.assign(surface.style, {
        boxSizing: "border-box",
        position: "fixed",
        left: `${geom.targetLeft}px`,
        top: `${geom.targetTop}px`,
        margin: "0px",
        minWidth: "0px",
        maxWidth: "none",
        minHeight: "0px",
        maxHeight: "none",
        padding: "0px",
        overflow: "visible",
        willChange: "width, height, transform",
      });
      if (geom.triggerBg) {
        surface.style.setProperty("--trigger-morph-bg", geom.triggerBg);
        surface.dataset["triggerMorph"] = "true";
      } else {
        surface.style.removeProperty("--trigger-morph-bg");
        delete surface.dataset["triggerMorph"];
      }

      if (viewport) {
        restoreViewportRef.current = captureStyleProperties(viewport, [
          "position",
          "inset",
          "width",
          "height",
          "overflow",
          "border-radius",
          "corner-shape",
          "border-shape",
          "clip-path",
          "-webkit-clip-path",
          "pointer-events",
        ]);
        Object.assign(viewport.style, {
          position: "absolute",
          inset: "0px",
          width: "100%",
          height: "100%",
          overflow: "clip",
          borderRadius: "inherit",
          borderShape: "inherit",
          clipPath: "var(--shape-clip-path, none)",
          pointerEvents: "none",
        });
        viewport.style.setProperty("-webkit-clip-path", "var(--shape-clip-path, none)");
        viewport.style.setProperty("corner-shape", "inherit");
      }

      if (content) {
        restoreContentRef.current = captureStyleProperties(content, [
          "position",
          "left",
          "top",
          "width",
          "height",
          "min-height",
          "max-height",
          "box-sizing",
          "flex",
          "opacity",
          "transform",
          "will-change",
        ]);
        Object.assign(content.style, {
          position: "absolute",
          left: `${geom.contentLeft}px`,
          top: `${geom.contentTop}px`,
          width: `${geom.contentWidth}px`,
          height: `${geom.contentHeight}px`,
          minHeight: `${geom.contentHeight}px`,
          maxHeight: `${geom.contentHeight}px`,
          boxSizing: "border-box",
          flex: "0 0 auto",
          willChange: "transform, opacity",
        });
      }
    };

    const unlockShellToOpen = () => {
      if (!lockedRef.current) return;
      restoreContentRef.current();
      restoreContentRef.current = () => {};
      restoreViewportRef.current();
      restoreViewportRef.current = () => {};
      restoreSurfaceRef.current();
      restoreSurfaceRef.current = () => {};
      lockedRef.current = false;
      delete surface.dataset["entering"];
      delete surface.dataset["exiting"];
      delete surface.dataset["motionRadius"];
      delete surface.dataset["triggerMorph"];
      surface.dataset["motionPhase"] = "open";
    };

    const unlockAllAndRestoreTrigger = () => {
      if (lockedRef.current) {
        restoreContentRef.current();
        restoreContentRef.current = () => {};
        restoreViewportRef.current();
        restoreViewportRef.current = () => {};
        restoreSurfaceRef.current();
        restoreSurfaceRef.current = () => {};
        lockedRef.current = false;
      }
      restoreTriggerRef.current();
      delete surface.dataset["entering"];
      delete surface.dataset["exiting"];
      delete surface.dataset["motionPhase"];
      delete surface.dataset["motionRadius"];
      delete surface.dataset["triggerMorph"];
    };

    const paintFrame = (
      geom: ModalTriggerGeometry,
      hRaw: number,
      wRaw: number,
      mode: "entering" | "exiting",
    ) => {
      const h = Math.max(12, hRaw);
      const w = Math.max(20, wRaw);

      const dH = geom.targetHeight - geom.initialHeight;
      const dW = geom.targetWidth - geom.initialWidth;
      const pH = Math.abs(dH) > 0.5 ? (h - geom.initialHeight) / dH : 1;
      const pW = Math.abs(dW) > 0.5 ? (w - geom.initialWidth) / dW : 1;
      const pHClamped = Math.max(0, Math.min(1, pH));
      const pWClamped = Math.max(0, Math.min(1, pW));

      // Center trajectory from trigger center to resting modal center.
      // During entering, monotonically latch pX/pY so any spring settling oscillation
      // around 1.0 expands/contracts symmetrically around the modal center without
      // ever pulling the modal center backward toward the trigger button.
      const rawPX = Math.max(0, Math.min(1, 0.35 * pH + 0.65 * pW));
      const rawPY = Math.max(0, Math.min(1, pH));
      let pX = rawPX;
      let pY = rawPY;
      if (mode === "entering") {
        maxEnterPXRef.current = Math.max(maxEnterPXRef.current, rawPX);
        maxEnterPYRef.current = Math.max(maxEnterPYRef.current, rawPY);
        pX = maxEnterPXRef.current;
        pY = maxEnterPYRef.current;
      }

      const cx = geom.triggerCenterX + (geom.targetCenterX - geom.triggerCenterX) * pX;
      const cy = geom.triggerCenterY + (geom.targetCenterY - geom.triggerCenterY) * pY;
      const tx = cx - (geom.targetLeft + w * 0.5);
      const ty = cy - (geom.targetTop + h * 0.5);

      // Smoothly morph G2 Pill curvature at trigger dimensions into the modal's G2 Squircle radius.
      const pRadius = Math.max(0, Math.min(1, 0.35 * pHClamped + 0.65 * pWClamped));
      const radius = geom.pillRadius + (geom.targetRadius - geom.pillRadius) * pRadius;
      const radiusFormatted = `${Number(radius.toFixed(2))}`;

      surface.style.width = `${Number(w.toFixed(2))}px`;
      surface.style.height = `${Number(h.toFixed(2))}px`;
      surface.style.transform = `translate3d(${Number(tx.toFixed(2))}px, ${Number(ty.toFixed(2))}px, 0px)`;
      surface.style.setProperty("--droplet-radius", `${radiusFormatted}px`);
      surface.dataset["motionRadius"] = radiusFormatted;

      const pContent = 0.4 * pHClamped + 0.6 * pWClamped;

      // Smoothly morph the shell's background tint and shadow/outline intensity between
      // the trigger button's resting surface (at pContent = 0) and the full glass modal (by pContent >= 0.48).
      const shellMix = Math.max(0, Math.min(1, pContent / 0.48));
      surface.style.setProperty("--glass-shell-mix", `${Number(shellMix.toFixed(3))}`);

      if (content) {
        const contentOpacity =
          mode === "entering"
            ? Math.max(0, Math.min(1, (pContent - 0.12) / 0.62))
            : Math.max(0, Math.min(1, (pContent - 0.34) / 0.5));
        const contentTx = (w - geom.targetWidth) * 0.5;
        const contentTy = (h - geom.targetHeight) * 0.5;
        content.style.opacity = `${Number(contentOpacity.toFixed(3))}`;
        content.style.transform = `translate3d(${Number(contentTx.toFixed(2))}px, ${Number(contentTy.toFixed(2))}px, 0px)`;
      }

      if (mode === "exiting") {
        // Crossfade the shrinking modal surface into the trigger button across the final
        // 34% of the close trajectory so it seamlessly becomes the button instead of
        // lingering as an empty pill-shaped modal.
        const triggerFadeIn =
          pContent < 0.34 ? Math.max(0, Math.min(1, 1 - pContent / 0.34)) : 0;
        const surfaceFadeOut =
          pContent < 0.28 ? Math.max(0, Math.min(1, pContent / 0.28)) : 1;
        surface.style.setProperty(
          "--glass-surface-opacity",
          `${Number(surfaceFadeOut.toFixed(3))}`,
        );
        if (surface.dataset["surface"] === "opaque") {
          surface.style.opacity = `${Number(surfaceFadeOut.toFixed(3))}`;
        }
        if (lockedTriggerElRef.current) {
          lockedTriggerElRef.current.style.opacity = `${Number(triggerFadeIn.toFixed(3))}`;
        }
      } else {
        surface.style.removeProperty("--glass-surface-opacity");
        if (surface.dataset["surface"] === "opaque") surface.style.removeProperty("opacity");
      }
    };

    if (isOpen) {
      setIsExiting(false);
      const wasLocked = lockedRef.current;
      const geom =
        wasLocked && geometryRef.current
          ? geometryRef.current
          : measureModalTriggerGeometry(surface, triggerEl);

      if (!geom) {
        surface.dataset["motionPhase"] = "open";
        return;
      }

      geometryRef.current = geom;
      lockTriggerElement(triggerEl);

      const startH = wasLocked ? heightMotion.get() : geom.initialHeight;
      const startW = wasLocked ? widthMotion.get() : geom.initialWidth;
      if (!wasLocked) {
        maxEnterPXRef.current = 0;
        maxEnterPYRef.current = 0;
      }

      lockShell(geom);
      surface.style.removeProperty("opacity");
      surface.style.removeProperty("pointer-events");
      delete surface.dataset["exiting"];
      surface.dataset["entering"] = "true";
      surface.dataset["motionPhase"] = "entering";

      heightMotion.jump(startH);
      widthMotion.jump(startW);
      paintFrame(geom, startH, startW, "entering");

      const unsubH = heightMotion.on("change", (v) => {
        paintFrame(geom, v, widthMotion.get(), "entering");
      });
      const unsubW = widthMotion.on("change", (v) => {
        paintFrame(geom, heightMotion.get(), v, "entering");
      });

      let heightDone = false;
      let widthDone = false;
      let finished = false;
      const finishOpen = () => {
        if (!heightDone || !widthDone || finished) return;
        finished = true;
        unlockShellToOpen();
      };

      const hControl: AnimationPlaybackControls = animate(heightMotion, geom.targetHeight, {
        ...GROUNDUI_MOTION_TOKENS.spring.modal.triggerEnterHeight,
        restDelta: 0.35,
        restSpeed: 4,
        onComplete: () => {
          heightDone = true;
          finishOpen();
        },
      });

      let wControl: AnimationPlaybackControls | undefined;
      const widthDelayMs = GROUNDUI_MOTION_TOKENS.modal.triggerWidthDelayMs;
      const startWidthSpring = () => {
        wControl = animate(widthMotion, geom.targetWidth, {
          ...GROUNDUI_MOTION_TOKENS.spring.modal.triggerEnterWidth,
          restDelta: 0.35,
          restSpeed: 4,
          onComplete: () => {
            widthDone = true;
            finishOpen();
          },
        });
      };
      const widthTimer =
        widthDelayMs > 0 ? setTimeout(startWidthSpring, widthDelayMs) : undefined;
      if (widthDelayMs <= 0) startWidthSpring();

      return () => {
        if (widthTimer !== undefined) clearTimeout(widthTimer);
        hControl.stop();
        wControl?.stop();
        unsubH();
        unsubW();
      };
    } else {
      // Closing back into trigger button
      const wasLocked = lockedRef.current;
      const geom =
        wasLocked && geometryRef.current
          ? geometryRef.current
          : measureModalTriggerGeometry(surface, triggerEl) ?? geometryRef.current;

      if (!geom) {
        unlockAllAndRestoreTrigger();
        setIsExiting(false);
        onExitCompleteRef.current?.();
        return;
      }

      geometryRef.current = geom;
      setIsExiting(true);
      lockTriggerElement(triggerEl);

      const startH = wasLocked ? heightMotion.get() : geom.targetHeight;
      const startW = wasLocked ? widthMotion.get() : geom.targetWidth;

      lockShell(geom);
      delete surface.dataset["entering"];
      surface.dataset["exiting"] = "true";
      surface.dataset["motionPhase"] = "exiting";

      heightMotion.jump(startH);
      widthMotion.jump(startW);
      paintFrame(geom, startH, startW, "exiting");

      let heightDone = false;
      let widthDone = false;
      let finished = false;
      let hControl: AnimationPlaybackControls | undefined;
      let wControl: AnimationPlaybackControls | undefined;

      const finishClose = () => {
        if (!heightDone || !widthDone || finished) return;
        finished = true;
        hControl?.stop();
        wControl?.stop();
        // Keep the dialog hidden at the trigger endpoint until React unmounts the overlay
        // so it NEVER flashes back at the center of the screen while waiting for backdrop exit!
        surface.style.opacity = "0";
        surface.style.pointerEvents = "none";
        surface.style.removeProperty("will-change");
        restoreTriggerRef.current();
        setIsExiting(false);
        onExitCompleteRef.current?.();
      };

      const checkEarlyExitClamp = () => {
        if (finished) return;
        const curH = heightMotion.get();
        const curW = widthMotion.get();
        if (!heightDone && curH <= geom.initialHeight + 2.5) {
          heightDone = true;
          hControl?.stop();
          heightMotion.jump(geom.initialHeight);
        }
        if (!widthDone && curW <= geom.initialWidth + 3.5) {
          widthDone = true;
          wControl?.stop();
          widthMotion.jump(geom.initialWidth);
        }
        if (heightDone && widthDone) {
          paintFrame(geom, geom.initialHeight, geom.initialWidth, "exiting");
          finishClose();
        }
      };

      const unsubH = heightMotion.on("change", (v) => {
        paintFrame(geom, v, widthMotion.get(), "exiting");
        checkEarlyExitClamp();
      });
      const unsubW = widthMotion.on("change", (v) => {
        paintFrame(geom, heightMotion.get(), v, "exiting");
        checkEarlyExitClamp();
      });

      hControl = animate(heightMotion, geom.initialHeight, {
        ...GROUNDUI_MOTION_TOKENS.spring.modal.triggerExitHeight,
        restDelta: 1.5,
        restSpeed: 20,
        onComplete: () => {
          heightDone = true;
          finishClose();
        },
      });

      const exitWidthDelayMs = GROUNDUI_MOTION_TOKENS.modal.triggerExitWidthDelayMs;
      const startExitWidthSpring = () => {
        if (finished) return;
        wControl = animate(widthMotion, geom.initialWidth, {
          ...GROUNDUI_MOTION_TOKENS.spring.modal.triggerExitWidth,
          restDelta: 1.5,
          restSpeed: 20,
          onComplete: () => {
            widthDone = true;
            finishClose();
          },
        });
      };
      const widthTimer =
        exitWidthDelayMs > 0 ? setTimeout(startExitWidthSpring, exitWidthDelayMs) : undefined;
      if (exitWidthDelayMs <= 0) startExitWidthSpring();

      return () => {
        if (widthTimer !== undefined) clearTimeout(widthTimer);
        hControl?.stop();
        wControl?.stop();
        unsubH();
        unsubW();
      };
    }
  }, [enabled, isOpen, reducedMotion, surfaceRef, triggerRef, heightMotion, widthMotion]);

  // Ensure trigger is always restored if the dialog unmounts
  useLayoutEffect(() => {
    return () => {
      restoreTriggerRef.current();
    };
  }, []);

  return {
    viewportRef,
    contentRef,
    isExiting: active ? isExiting : false,
  };
}

export function ModalTriggerContent({
  viewportRef,
  contentRef,
  children,
}: {
  viewportRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <div
      ref={viewportRef}
      data-slot="modal-trigger-viewport"
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        flex: "1 1 auto",
        minWidth: 0,
        minHeight: 0,
      }}
    >
      <div
        ref={contentRef}
        data-slot="droplet-content"
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          flex: "1 1 auto",
          minWidth: 0,
          minHeight: 0,
        }}
      >
        {children}
      </div>
    </div>
  );
}
