"use client";

import {animate, useMotionValue, type AnimationPlaybackControls} from "motion/react";
import {useLayoutEffect, useRef, useState, type RefObject} from "react";

import {useMediaQuery} from "../hooks/use-media-query";
import {fadeBoxShadow} from "./backdrop-layer";
import {GROUNDUI_MOTION_TOKENS} from "./motion-tokens";

type Options = {
  enabled: boolean;
  isOpen: boolean;
  surfaceRef: RefObject<HTMLElement | null>;
  triggerRef?: RefObject<Element | null>;
  placement?: string;
  onEntryReady?: (surface: HTMLElement) => void;
};

function getPlacementOffset(placement: string | undefined, distancePx: number): {x: number; y: number} {
  const side = placement?.split(" ")[0];
  switch (side) {
    case "top":
      return {x: 0, y: distancePx};
    case "left":
    case "start":
      return {x: distancePx, y: 0};
    case "right":
    case "end":
      return {x: -distancePx, y: 0};
    case "bottom":
    default:
      return {x: 0, y: -distancePx};
  }
}

// Subtle GPU-composited popup motion (opacity + directional translate + scale).
// Keeps the trigger untouched and lets React Aria own natural anchored placement.
// For `.glass-surface`, fades `::before` (--glass-surface-opacity), box-shadow, and
// children instead of host opacity/will-change:opacity so the host never forms a
// Backdrop Root that would break backdrop-filter sampling mid-animation.
export function usePopupMotion({enabled, isOpen, surfaceRef, triggerRef, placement: preferredPlacement, onEntryReady}: Options) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const progress = useMotionValue(0);
  const [retained, setRetained] = useState(false);
  const generation = useRef(0);
  const settledOpenRef = useRef(false);
  const lastPlacementRef = useRef<string | undefined>(undefined);
  const glassShadowRef = useRef<{full: string; inline: string} | null>(null);
  const onEntryReadyRef = useRef(onEntryReady);
  onEntryReadyRef.current = onEntryReady;

  useLayoutEffect(() => {
    const version = ++generation.current;
    const surface = surfaceRef.current;

    if (!enabled || reducedMotion) {
      settledOpenRef.current = false;
      progress.jump(isOpen ? 1 : 0);
      setRetained(false);
      if (surface) {
        surface.style.opacity = "";
        surface.style.transform = "";
        surface.style.willChange = "";
        surface.style.removeProperty("--glass-surface-opacity");
        if (glassShadowRef.current) {
          surface.style.boxShadow = glassShadowRef.current.inline;
          glassShadowRef.current = null;
        }
        for (const child of surface.children) {
          if (child instanceof HTMLElement) child.style.removeProperty("opacity");
        }
        if (isOpen) {
          surface.dataset["motionPhase"] = "open";
          onEntryReadyRef.current?.(surface);
        } else {
          delete surface.dataset["motionPhase"];
        }
      }
      return;
    }

    if (!surface) {
      if (!isOpen) {
        glassShadowRef.current = null;
        setRetained(false);
      }
      return;
    }

    const trigger = triggerRef?.current;
    const isGlassSurface = surface.classList.contains("glass-surface");
    const contentTargets = isGlassSurface
      ? [...surface.children].filter((child): child is HTMLElement => child instanceof HTMLElement)
      : [];
    const originalChildOpacities = contentTargets.map((child) => child.style.opacity);

    if (isGlassSurface && glassShadowRef.current === null) {
      glassShadowRef.current = {
        full: getComputedStyle(surface).boxShadow,
        inline: surface.style.boxShadow,
      };
    }
    const fullShadow = glassShadowRef.current?.full ?? "none";

    const original = {
      opacity: surface.style.opacity,
      transform: surface.style.transform,
      willChange: surface.style.willChange,
      boxShadow: glassShadowRef.current?.inline ?? surface.style.boxShadow,
      inert: surface.hasAttribute("inert"),
      hidden: surface.getAttribute("aria-hidden"),
    };

    const {
      enterDurationMs,
      exitDurationMs,
      enterEasing,
      exitEasing,
      offsetPx,
      initialScale,
      exitScale,
    } = GROUNDUI_MOTION_TOKENS.popup;

    const resolvePlacementOffset = () => {
      const resolvedPlacement =
        surface.dataset["placement"] ?? preferredPlacement ?? lastPlacementRef.current ?? "bottom";
      lastPlacementRef.current = resolvedPlacement;
      return getPlacementOffset(resolvedPlacement, offsetPx);
    };

    const paint = (value: number, exiting: boolean) => {
      const clamped = Math.max(0, Math.min(1, value));
      const inv = 1 - clamped;
      const scaleStart = exiting ? exitScale : initialScale;
      const offsetFactor = exiting ? 0.7 : 1;
      const baseOffset = resolvePlacementOffset();
      const dx = baseOffset.x * offsetFactor * inv;
      const dy = baseOffset.y * offsetFactor * inv;
      const scale = scaleStart + (1 - scaleStart) * clamped;
      const opacityStr = `${Number(clamped.toFixed(3))}`;

      surface.style.transform = `translate3d(${Number(dx.toFixed(2))}px, ${Number(dy.toFixed(2))}px, 0px) scale(${Number(scale.toFixed(4))})`;
      if (isGlassSurface) {
        // Never set opacity on the glass host; fade ::before, shadow, and children instead.
        surface.style.removeProperty("opacity");
        surface.style.setProperty("--glass-surface-opacity", opacityStr);
        surface.style.boxShadow = fadeBoxShadow(fullShadow, clamped);
        for (const child of contentTargets) child.style.opacity = opacityStr;
      } else {
        surface.style.opacity = opacityStr;
      }
    };

    const clearInlineMotion = () => {
      surface.style.opacity = original.opacity;
      surface.style.transform = original.transform;
      surface.style.willChange = original.willChange;
      if (isGlassSurface) {
        surface.style.removeProperty("--glass-surface-opacity");
        surface.style.boxShadow = original.boxShadow;
        contentTargets.forEach((child, index) => {
          child.style.opacity = originalChildOpacities[index] ?? "";
        });
      }
    };

    let control: AnimationPlaybackControls | undefined;
    let unsubscribe: (() => void) | undefined;

    if (isOpen) {
      setRetained(true);
      surface.removeAttribute("inert");
      if (original.hidden === null) surface.removeAttribute("aria-hidden");
      else surface.setAttribute("aria-hidden", original.hidden);

      const startValue = settledOpenRef.current ? 1 : progress.get();
      if (startValue >= 0.999) {
        settledOpenRef.current = true;
        clearInlineMotion();
        glassShadowRef.current = null;
        surface.dataset["motionPhase"] = "open";
        onEntryReadyRef.current?.(surface);
        return;
      }

      surface.dataset["motionPhase"] = "entering";
      surface.style.willChange = isGlassSurface ? "transform" : "opacity, transform";
      paint(startValue, false);
      onEntryReadyRef.current?.(surface);

      unsubscribe = progress.on("change", (v) => {
        if (version !== generation.current) return;
        paint(v, false);
      });

      const remainingRatio = Math.max(0.25, 1 - startValue);
      control = animate(progress, 1, {
        duration: (enterDurationMs / 1000) * remainingRatio,
        ease: enterEasing,
        onComplete: () => {
          if (version !== generation.current) return;
          settledOpenRef.current = true;
          clearInlineMotion();
          glassShadowRef.current = null;
          surface.dataset["motionPhase"] = "open";
        },
      });
    } else {
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        surface.contains(surface.ownerDocument.activeElement)
      ) {
        trigger.focus({preventScroll: true});
      }

      const startValue = settledOpenRef.current ? 1 : progress.get();
      settledOpenRef.current = false;

      if (startValue <= 0.001) {
        clearInlineMotion();
        glassShadowRef.current = null;
        delete surface.dataset["motionPhase"];
        setRetained(false);
        return;
      }

      surface.setAttribute("inert", "");
      surface.setAttribute("aria-hidden", "true");
      surface.dataset["motionPhase"] = "exiting";
      surface.style.willChange = isGlassSurface ? "transform" : "opacity, transform";
      progress.jump(startValue);
      paint(startValue, true);

      unsubscribe = progress.on("change", (v) => {
        if (version !== generation.current) return;
        paint(v, true);
      });

      const remainingRatio = Math.max(0.25, startValue);
      control = animate(progress, 0, {
        duration: (exitDurationMs / 1000) * remainingRatio,
        ease: exitEasing,
        onComplete: () => {
          if (version !== generation.current) return;
          if (isGlassSurface) {
            surface.style.setProperty("--glass-surface-opacity", "0");
            surface.style.boxShadow = "none";
            for (const child of contentTargets) child.style.opacity = "0";
          } else {
            surface.style.opacity = "0";
          }
          surface.style.willChange = original.willChange;
          glassShadowRef.current = null;
          surface.dataset["motionPhase"] = "closed";
          setRetained(false);
        },
      });
    }

    return () => {
      generation.current = version + 1;
      control?.stop();
      unsubscribe?.();
      clearInlineMotion();
      if (!original.inert) surface.removeAttribute("inert");
      if (original.hidden === null) surface.removeAttribute("aria-hidden");
      else surface.setAttribute("aria-hidden", original.hidden);
      delete surface.dataset["motionPhase"];
    };
  }, [enabled, isOpen, reducedMotion, surfaceRef, triggerRef, progress]);

  return {
    isExiting: enabled && !reducedMotion && !isOpen && retained,
  };
}
