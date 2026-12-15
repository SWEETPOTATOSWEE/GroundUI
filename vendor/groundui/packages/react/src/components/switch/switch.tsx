"use client";

import type {DOMRenderProps} from "../../utils/dom";
import type {SwitchVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";
import type {SwitchButtonRenderProps, SwitchFieldRenderProps} from "react-aria-components/Switch";

import {switchVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import {animate, useMotionValue, type AnimationPlaybackControls} from "motion/react";
import React, {createContext, use, useCallback, useEffect, useLayoutEffect, useRef} from "react";
import {LabelContext} from "react-aria-components/Label";
import {
  SwitchButton as SwitchButtonPrimitive,
  SwitchField as SwitchFieldPrimitive,
} from "react-aria-components/Switch";

import {useMediaQuery} from "../../hooks/use-media-query";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {GROUNDUI_MOTION_TOKENS} from "../../utils/motion-tokens";

const LABEL_SPAN_CONTEXT = {elementType: "span" as const};
const DRAG_THRESHOLD_PX = 4;

interface SwitchContext {
  slots?: ReturnType<typeof switchVariants>;
  state?: SwitchFieldRenderProps;
  suppressClickRef?: React.RefObject<boolean>;
}

const SwitchContext = createContext<SwitchContext>({});

/* -------------------------------------------------------------------------------------------------
 * Switch (Field) — React Aria `SwitchField`.
 * -----------------------------------------------------------------------------------------------*/
interface SwitchRootProps
  extends ComponentPropsWithRef<typeof SwitchFieldPrimitive>, SwitchVariants {}

const SwitchRoot = ({children, className, size, ...props}: SwitchRootProps) => {
  const slots = React.useMemo(() => switchVariants({size}), [size]);
  const suppressClickRef = useRef(false);

  return (
    <SwitchFieldPrimitive
      data-slot="switch"
      {...props}
      className={composeTwRenderProps(className, slots.base())}
    >
      {(state) => (
        <SwitchContext value={{slots, state, suppressClickRef}}>
          {typeof children === "function" ? children(state) : children}
        </SwitchContext>
      )}
    </SwitchFieldPrimitive>
  );
};

SwitchRoot.displayName = "GroundUI.Switch";

/* -------------------------------------------------------------------------------------------------
 * Switch.Content — the clickable `SwitchButton` label wrapping the control + `Label`.
 * Keep `Description`/`FieldError` as siblings of `Switch.Content`.
 * -----------------------------------------------------------------------------------------------*/
interface SwitchContentProps extends ComponentPropsWithRef<typeof SwitchButtonPrimitive> {}

const SwitchContent = ({children, className, onClickCapture, ...props}: SwitchContentProps) => {
  const {slots, suppressClickRef} = use(SwitchContext);

  return (
    <SwitchButtonPrimitive
      data-slot="switch-content"
      {...props}
      className={composeTwRenderProps(className, slots?.content())}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        if (suppressClickRef?.current) {
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }
      }}
    >
      {(state) => (
        <LabelContext value={LABEL_SPAN_CONTEXT}>
          {typeof children === "function" ? children(state) : children}
        </LabelContext>
      )}
    </SwitchButtonPrimitive>
  );
};

SwitchContent.displayName = "GroundUI.Switch.Content";

/* -----------------------------------------------------------------------------------------------*/

interface SwitchControlProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const SwitchControl = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ...props
}: SwitchControlProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof SwitchControlProps<E>>) => {
  const {slots} = use(SwitchContext);

  return (
    <dom.span
      className={composeSlotClassName(slots?.control, className)}
      data-slot="switch-control"
      {...(props as any)}
    >
      {children}
    </dom.span>
  );
};

SwitchControl.displayName = "GroundUI.Switch.Control";

/* -----------------------------------------------------------------------------------------------*/

interface SwitchThumbProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

interface TrackMetrics {
  width: number;
  height: number;
  travel: number;
  isRtl: boolean;
}

interface DragSession {
  pointerId: number;
  startX: number;
  startProgress: number;
  moved: boolean;
  metrics: TrackMetrics;
}

function readTrackMetrics(track: HTMLElement | null): TrackMetrics {
  if (!track) return {width: 0, height: 0, travel: 0, isRtl: false};
  const width = track.clientWidth;
  const height = track.clientHeight;
  const travel = Math.max(0, width - height);
  const isRtl = getComputedStyle(track).direction === "rtl";
  return {width, height, travel, isRtl};
}

const SwitchThumb = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onClickCapture,
  ...props
}: SwitchThumbProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof SwitchThumbProps<E>>) => {
  const {slots, state, suppressClickRef} = use(SwitchContext);
  const thumbRef = useRef<HTMLElement>(null);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  // Normalized progress (0 = off, 1 = on) decouples physics from pixel layout size & RTL.
  const isSelected = Boolean(state?.isSelected);
  const progress = useMotionValue(isSelected ? 1 : 0);
  const animRef = useRef<AnimationPlaybackControls | null>(null);
  const metricsRef = useRef<TrackMetrics>({width: 0, height: 0, travel: 0, isRtl: false});
  const dragRef = useRef<DragSession | null>(null);
  const targetRef = useRef<number>(isSelected ? 1 : 0);
  const hasMountedRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  const paintProgress = useCallback((value: number) => {
    const thumb = thumbRef.current;
    if (!thumb) return;
    const track = thumb.parentElement;
    const {height, travel, isRtl} = metricsRef.current;
    const signedOffset = value * travel * (isRtl ? -1 : 1);
    thumb.style.translate = `${Number(signedOffset.toFixed(2))}px 0`;
    if (track && height > 0) {
      const fillPos = height / 2 + value * travel;
      track.style.setProperty("--switch-fill-position", `${Number(fillPos.toFixed(2))}px`);
    }
  }, []);

  const stopAnimation = useCallback(() => {
    animRef.current?.stop();
    animRef.current = null;
  }, []);

  const animateTo = useCallback(
    (target: 0 | 1, immediate = false) => {
      targetRef.current = target;
      stopAnimation();
      if (immediate || reducedMotion) {
        progress.jump(target);
        paintProgress(target);
        return;
      }
      const velocity = progress.getVelocity();
      animRef.current = animate(progress, target, {
        ...GROUNDUI_MOTION_TOKENS.spring.switchThumb,
        velocity,
        onComplete: () => {
          animRef.current = null;
        },
      });
    },
    [paintProgress, progress, reducedMotion, stopAnimation],
  );

  // Subscribe once to progress changes; never call getComputedStyle during animation frames.
  useLayoutEffect(() => {
    const thumb = thumbRef.current;
    if (!thumb) return;
    metricsRef.current = readTrackMetrics(thumb.parentElement);
    const unsubscribe = progress.on("change", paintProgress);
    paintProgress(progress.get());
    return () => {
      unsubscribe();
      stopAnimation();
      thumb.parentElement?.style.removeProperty("--switch-fill-position");
    };
  }, [paintProgress, progress, stopAnimation]);

  // Sync with React Aria selection changes (click, keyboard, controlled updates).
  useLayoutEffect(() => {
    const target: 0 | 1 = isSelected ? 1 : 0;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      metricsRef.current = readTrackMetrics(thumbRef.current?.parentElement ?? null);
      animateTo(target, true);
      return;
    }
    if (dragRef.current) return;
    metricsRef.current = readTrackMetrics(thumbRef.current?.parentElement ?? null);
    // Avoid restarting an already-running spring heading to the exact same target (e.g. post-drag).
    if (targetRef.current === target && (animRef.current !== null || Math.abs(progress.get() - target) < 0.001)) {
      return;
    }
    animateTo(target, false);
  }, [animateTo, isSelected, progress]);

  // Keep pixel alignment accurate if track size or direction changes.
  useLayoutEffect(() => {
    const track = thumbRef.current?.parentElement;
    if (!track || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      metricsRef.current = readTrackMetrics(track);
      if (!dragRef.current) {
        paintProgress(progress.get());
      }
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [paintProgress, progress]);

  useEffect(() => () => {
    clearTimeout(suppressTimerRef.current);
    stopAnimation();
  }, [stopAnimation]);

  const finishDrag = (event: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    dragRef.current = null;

    if (typeof event.currentTarget.releasePointerCapture === "function") {
      try {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore if pointer capture was already released.
      }
    }

    if (!active.moved) return;

    const currentSelected = Boolean(stateRef.current?.isSelected);
    const nextSelected = cancelled ? currentSelected : progress.get() >= 0.5;
    const nextTarget: 0 | 1 = nextSelected ? 1 : 0;

    if (!cancelled && suppressClickRef) {
      suppressClickRef.current = true;
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }

    animateTo(nextTarget, false);

    if (!cancelled && nextSelected !== currentSelected) {
      stateRef.current?.state.setSelected(nextSelected);
      // If controlled and parent rejects the change, spring back on the next frame.
      requestAnimationFrame(() => {
        if (!dragRef.current && Boolean(stateRef.current?.isSelected) !== nextSelected) {
          animateTo(stateRef.current?.isSelected ? 1 : 0, false);
        }
      });
    }
  };

  return (
    <dom.span
      className={composeSlotClassName(slots?.thumb, className)}
      data-slot="switch-thumb"
      {...(props as any)}
      ref={mergeRefs(ref as React.Ref<HTMLElement>, thumbRef)}
      onPointerDown={(event: React.PointerEvent<HTMLElement>) => {
        (onPointerDown as any)?.(event);
        if (event.defaultPrevented || event.button !== 0 || state?.isDisabled || state?.isReadOnly) {
          return;
        }
        const metrics = readTrackMetrics(thumbRef.current?.parentElement ?? null);
        metricsRef.current = metrics;
        dragRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startProgress: progress.get(),
          moved: false,
          metrics,
        };
        if (typeof event.currentTarget.setPointerCapture === "function") {
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Synthetic or non-capturable pointer events should not throw.
          }
        }
      }}
      onPointerMove={(event: React.PointerEvent<HTMLElement>) => {
        (onPointerMove as any)?.(event);
        const active = dragRef.current;
        if (!active || active.pointerId !== event.pointerId) return;
        const deltaX = event.clientX - active.startX;
        if (!active.moved && Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
          active.moved = true;
          stopAnimation();
        }
        if (!active.moved || active.metrics.travel <= 0) return;
        const signedDelta = active.metrics.isRtl ? -deltaX : deltaX;
        const nextProgress = Math.max(
          0,
          Math.min(1, active.startProgress + signedDelta / active.metrics.travel),
        );
        progress.set(nextProgress);
      }}
      onPointerUp={(event: React.PointerEvent<HTMLElement>) => {
        (onPointerUp as any)?.(event);
        finishDrag(event, false);
      }}
      onPointerCancel={(event: React.PointerEvent<HTMLElement>) => {
        (onPointerCancel as any)?.(event);
        finishDrag(event, true);
      }}
      onLostPointerCapture={(event: React.PointerEvent<HTMLElement>) => {
        (onLostPointerCapture as any)?.(event);
        finishDrag(event, true);
      }}
      onClickCapture={(event: React.MouseEvent<HTMLElement>) => {
        (onClickCapture as any)?.(event);
        if (suppressClickRef?.current) {
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }
      }}
    >
      {children}
    </dom.span>
  );
};

SwitchThumb.displayName = "GroundUI.Switch.Thumb";

/* -----------------------------------------------------------------------------------------------*/

interface SwitchIconProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const SwitchIcon = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ...props
}: SwitchIconProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof SwitchIconProps<E>>) => {
  const {slots} = use(SwitchContext);

  return (
    <dom.span
      className={composeSlotClassName(slots?.icon, className)}
      data-slot="switch-icon"
      {...(props as any)}
    >
      {children}
    </dom.span>
  );
};

SwitchIcon.displayName = "GroundUI.Switch.Icon";

/* ----------------------------------------------------------------------------------------------*/

export {SwitchRoot, SwitchContent, SwitchControl, SwitchThumb, SwitchIcon};
export type {
  SwitchRootProps,
  SwitchContentProps,
  SwitchControlProps,
  SwitchThumbProps,
  SwitchIconProps,
  SwitchFieldRenderProps,
  SwitchButtonRenderProps,
};
