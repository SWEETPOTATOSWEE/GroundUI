"use client";

import {animate, useMotionValue, useReducedMotion, type AnimationPlaybackControls} from "motion/react";
import {createContext, useCallback, useEffect, useRef} from "react";

import {GROUNDUI_MOTION_TOKENS} from "./motion-tokens";

export const DynamicPressFieldContext = createContext<DynamicPressMode | undefined>(undefined);
export const DynamicPressGroupContext = createContext(false);
export type DynamicPressMode = boolean | "mild" | "no-hover";

const surfaceScales = new WeakMap<Element, number>();

// Position overlays against the resting surface, while Motion keeps animating it.
export function getDynamicPressTargetRect(target: Element): DOMRect {
  const rect = target.getBoundingClientRect();
  if (!(target instanceof HTMLElement)) return rect;
  const scale = surfaceScales.get(target) ?? 1;
  if (scale === 1) {
    const layoutWidth = target.offsetWidth;
    const layoutHeight = target.offsetHeight;
    if (
      layoutWidth > 0 &&
      layoutHeight > 0 &&
      (Math.abs(rect.width - layoutWidth) > 1 || Math.abs(rect.height - layoutHeight) > 1)
    ) {
      return new DOMRect(
        rect.x + (rect.width - layoutWidth) / 2,
        rect.y + (rect.height - layoutHeight) / 2,
        layoutWidth,
        layoutHeight,
      );
    }
    return rect;
  }

  const style = getComputedStyle(target);
  const [originX = 0, originY = 0] = style.transformOrigin.split(" ").map(parseFloat);
  const width = rect.width / scale;
  const height = rect.height / scale;
  const boxWidth = parseFloat(style.width) + (style.boxSizing === "border-box" ? 0 :
    parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) +
    parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth));
  const boxHeight = parseFloat(style.height) + (style.boxSizing === "border-box" ? 0 :
    parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) +
    parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth));

  return new DOMRect(
    rect.x + (rect.width - width) * originX / (boxWidth || target.offsetWidth),
    rect.y + (rect.height - height) * originY / (boxHeight || target.offsetHeight),
    width,
    height,
  );
}

export const DYNAMIC_PRESS_TOKENS = {
  referenceSize: 120,
  scale: {hover: 1.04, press: 0.92, release: 1.03, rest: 1},
  spring: GROUNDUI_MOTION_TOKENS.spring.dynamicPress,
} as const;

function resolveUniformScale(
  targetScale: number,
  element: HTMLElement | null,
): number {
  if (targetScale === 1 || !element) return targetScale;
  const maxDim = Math.max(element.offsetWidth, element.offsetHeight);
  if (maxDim <= DYNAMIC_PRESS_TOKENS.referenceSize) return targetScale;
  const ratio = DYNAMIC_PRESS_TOKENS.referenceSize / maxDim;
  return 1 + (targetScale - 1) * ratio;
}

export function useDynamicPress(enabled?: DynamicPressMode) {
  const reducedMotion = useReducedMotion();
  const active = Boolean(enabled && !reducedMotion);
  const scale = useMotionValue(1);
  const elementRef = useRef<HTMLElement | null>(null);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  const sequence = useRef(0);
  const hovered = useRef(false);
  const pressing = useRef(false);
  const releasing = useRef(false);
  const suppressHoverUntilExit = useRef(false);

  const setElement = useCallback((node: HTMLElement | null) => {
    elementRef.current = node;
  }, []);

  const animateScale = useCallback((
    target: number,
    spring: (typeof DYNAMIC_PRESS_TOKENS.spring)[keyof typeof DYNAMIC_PRESS_TOKENS.spring],
    onComplete?: () => void,
  ) => {
    const resolvedTarget = resolveUniformScale(target, elementRef.current);
    const velocity = scale.getVelocity();
    sequence.current += 1;
    animation.current?.stop();
    animation.current = animate(scale, resolvedTarget, {...spring, velocity, onComplete});
    return animation.current;
  }, [scale]);

  const hoverStart = useCallback(() => {
    hovered.current = true;
    if (enabled === "no-hover") return;
    if (elementRef.current?.matches(":focus-within")) return;
    if (releasing.current) {
      suppressHoverUntilExit.current = true;
      return;
    }
    if (active && !pressing.current && !suppressHoverUntilExit.current) {
      animateScale(DYNAMIC_PRESS_TOKENS.scale.hover, DYNAMIC_PRESS_TOKENS.spring.hover);
    }
  }, [active, animateScale, enabled]);

  const hoverEnd = useCallback(() => {
    hovered.current = false;
    suppressHoverUntilExit.current = false;
    if (enabled === "no-hover") return;
    if (active && !pressing.current && !releasing.current) {
      animateScale(DYNAMIC_PRESS_TOKENS.scale.rest, DYNAMIC_PRESS_TOKENS.spring.return);
    }
  }, [active, animateScale, enabled]);

  const pressStart = useCallback(() => {
    if (!active) return false;
    const element = elementRef.current;
    const focused = element?.ownerDocument.activeElement;
    // Clicking another character or segment in an already focused editor is
    // still the same focus session, not a new press on the field surface.
    if (element && focused instanceof HTMLElement && element.contains(focused) &&
      focused.matches('input, textarea, [contenteditable="true"], [role="textbox"], [role="spinbutton"]')) {
      return false;
    }
    pressing.current = true;
    if (enabled === "mild") {
      const wasSuppressed = suppressHoverUntilExit.current;
      suppressHoverUntilExit.current = hovered.current || wasSuppressed;
      if (!wasSuppressed) {
        releasing.current = true;
        const currentSequence = sequence.current + 1;
        animateScale(
          DYNAMIC_PRESS_TOKENS.scale.rest,
          DYNAMIC_PRESS_TOKENS.spring.return,
          () => {
            if (sequence.current === currentSequence) releasing.current = false;
          },
        );
      }
      return true;
    }
    releasing.current = false;
    suppressHoverUntilExit.current = hovered.current;
    animateScale(DYNAMIC_PRESS_TOKENS.scale.press, DYNAMIC_PRESS_TOKENS.spring.press);
    return true;
  }, [active, animateScale, enabled]);

  const pressEnd = useCallback(() => {
    if (!active || !pressing.current) return;
    pressing.current = false;
    if (enabled === "mild") return;
    releasing.current = true;
    const currentSequence = sequence.current + 1;
    const velocity = scale.getVelocity();
    const releaseTarget = resolveUniformScale(
      DYNAMIC_PRESS_TOKENS.scale.release,
      elementRef.current,
    );
    sequence.current = currentSequence;
    animation.current?.stop();
    animation.current = animate(scale, releaseTarget, {
      ...DYNAMIC_PRESS_TOKENS.spring.release,
      velocity,
      onComplete: () => {
        if (sequence.current !== currentSequence) return;
        animation.current = animateScale(
          DYNAMIC_PRESS_TOKENS.scale.rest,
          DYNAMIC_PRESS_TOKENS.spring.return,
          () => {
            if (sequence.current === currentSequence + 1) releasing.current = false;
          },
        );
      },
    });
  }, [active, animateScale, enabled, scale]);

  const pressCancel = useCallback(() => {
    if (!active || !pressing.current) return;
    pressing.current = false;
    releasing.current = false;
    suppressHoverUntilExit.current = false;
    animateScale(DYNAMIC_PRESS_TOKENS.scale.rest, DYNAMIC_PRESS_TOKENS.spring.return);
  }, [active, animateScale]);

  useEffect(() => {
    if (active) return;
    sequence.current += 1;
    animation.current?.stop();
    scale.set(DYNAMIC_PRESS_TOKENS.scale.rest);
    pressing.current = false;
    releasing.current = false;
    suppressHoverUntilExit.current = false;
  }, [active, scale]);

  useEffect(() => () => animation.current?.stop(), []);

  return {active, scale, setElement, hoverStart, hoverEnd, pressStart, pressEnd, pressCancel};
}

// Dynamic press / no-hover click animations are scoped to Button and ButtonGroup only.
// Field surfaces and triggers (Select, Autocomplete, DatePicker, Input, TextArea, etc.) stay static.
export function useDynamicPressSurface<T extends HTMLElement>(_enabled?: DynamicPressMode) {
  void _enabled;
  return useCallback((_element: T | null) => {
    void _element;
  }, []);
}
