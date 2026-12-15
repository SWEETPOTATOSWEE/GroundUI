"use client";

import type {UseOverlayStateProps, UseOverlayStateReturn} from "../../hooks/use-overlay-state";
import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {DrawerVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";
import type {ButtonProps as ButtonPrimitiveProps} from "react-aria-components/Button";

import {drawerVariants} from "@groundui/styles";
import {mergeProps, mergeRefs} from "@react-aria/utils";
import React, {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {
  Dialog as DialogPrimitive,
  DialogTrigger as DrawerTriggerPrimitive,
  Heading as HeadingPrimitive,
  OverlayTriggerStateContext,
} from "react-aria-components/Dialog";

import {useMediaQuery} from "../../hooks/use-media-query";
import {
  GroundModalContent,
  type GroundModalContentProps,
  GroundModalOverlay,
  type GroundModalOverlayProps,
  OverlayBackdropLayer,
  type SpringWAAPIHandle,
  animateSpringWAAPI,
} from "../../utils/backdrop-layer";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {GlassOutline, hasGlassSurfaceClassName} from "../../utils/glass-field";
import {GROUNDUI_MOTION_TOKENS} from "../../utils/motion-tokens";
import {CloseButton} from "../close-button";
import {SurfaceContext} from "../surface";

import {isDrawerDragTargetOwnedBy} from "./drawer.utils";

const DEFAULT_SURFACE_CONTEXT = {variant: "default" as SurfaceVariants["variant"]};

type DrawerPlacement = "top" | "bottom" | "left" | "right";

/* -------------------------------------------------------------------------------------------------
 * Drawer Drag & Spring Hook
 * Tracks pointer events to enable drag-to-dismiss and drives rising/closing springs.
 * Drag only initiates from handle/header/footer areas — body is excluded to avoid scroll conflicts.
 * -----------------------------------------------------------------------------------------------*/

const DRAG_THRESHOLD = 8; // px before drag activates
const DISMISS_FRACTION = 0.3; // dismiss if dragged > 30% of dimension
const VELOCITY_THRESHOLD = 0.5; // px/ms — dismiss on fast flick

function getClosedOffset(el: HTMLElement, placement: DrawerPlacement = "bottom") {
  const isVertical = placement === "top" || placement === "bottom";
  const dimension = Math.max(
    120,
    isVertical
      ? el.offsetHeight || el.getBoundingClientRect().height || 360
      : el.offsetWidth || el.getBoundingClientRect().width || 360,
  );
  const sign = placement === "top" || placement === "left" ? -1 : 1;
  return sign * dimension;
}

function useDrawerMotionAndDrag(
  placement: DrawerPlacement = "bottom",
  isDismissable: boolean,
  isOpen: boolean,
  onDialogExitComplete?: () => void,
) {
  const overlayState = use(OverlayTriggerStateContext);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const dialogRef = useRef<HTMLDivElement>(null);
  const offsetStateRef = useRef<{value: number; velocity: number}>({value: 0, velocity: 0});
  const activeControlRef = useRef<SpringWAAPIHandle | null>(null);
  const hasEnteredRef = useRef(false);
  const releaseVelocityPxPerSecRef = useRef(0);

  const isDragging = useRef(false);
  const isActive = useRef(false);
  const startPos = useRef(0);
  const currentOffset = useRef(0);
  const velocity = useRef(0);
  const lastTime = useRef(0);
  const lastPos = useRef(0);

  const isVertical = placement === "top" || placement === "bottom";

  const formatTransform = useCallback(
    (offsetPx: number) => {
      const rounded = Number(offsetPx.toFixed(2));
      return isVertical
        ? `translate3d(0, ${rounded}px, 0)`
        : `translate3d(${rounded}px, 0, 0)`;
    },
    [isVertical],
  );

  const applyTransform = useCallback(
    (el: HTMLElement, offsetPx: number) => {
      if (Math.abs(offsetPx) < 0.25) {
        el.style.removeProperty("transform");
      } else {
        el.style.transform = formatTransform(offsetPx);
      }
    },
    [formatTransform],
  );

  useLayoutEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (activeControlRef.current) {
      offsetStateRef.current = activeControlRef.current.getState();
      activeControlRef.current.stop();
      activeControlRef.current = null;
    }

    if (reducedMotion) {
      hasEnteredRef.current = isOpen;
      el.style.removeProperty("transform");
      el.style.removeProperty("will-change");
      offsetStateRef.current = {value: 0, velocity: 0};
      if (!isOpen) {
        onDialogExitComplete?.();
      }
      return;
    }

    const closedOffset = getClosedOffset(el, placement);

    if (isOpen && !hasEnteredRef.current) {
      hasEnteredRef.current = true;
      offsetStateRef.current = {value: closedOffset, velocity: 0};
    }

    const startOffset = offsetStateRef.current.value;
    const initialVelocity = releaseVelocityPxPerSecRef.current || offsetStateRef.current.velocity;
    releaseVelocityPxPerSecRef.current = 0;
    const targetOffset = isOpen ? 0 : closedOffset;

    el.style.willChange = "transform";
    applyTransform(el, startOffset);

    const springConfig = isOpen
      ? GROUNDUI_MOTION_TOKENS.spring.drawer.open
      : GROUNDUI_MOTION_TOKENS.spring.drawer.close;

    const handle = animateSpringWAAPI(
      el,
      startOffset,
      targetOffset,
      initialVelocity,
      springConfig,
      (v) => ({
        transform: formatTransform(v),
      }),
      () => {
        activeControlRef.current = null;
        offsetStateRef.current = {value: targetOffset, velocity: 0};
        if (isOpen) {
          el.style.removeProperty("transform");
          el.style.removeProperty("will-change");
        } else {
          hasEnteredRef.current = false;
          el.style.transform = formatTransform(closedOffset);
          el.style.removeProperty("will-change");
          onDialogExitComplete?.();
        }
      },
      {
        isClosing: !isOpen,
        exitCutoff: 1.5,
        restDelta: 0.5,
        restSpeed: 5,
      },
    );

    activeControlRef.current = handle;

    return () => {
      if (activeControlRef.current) {
        offsetStateRef.current = activeControlRef.current.getState();
        activeControlRef.current.stop();
        activeControlRef.current = null;
      }
    };
  }, [isOpen, placement, reducedMotion, applyTransform, formatTransform, onDialogExitComplete]);

  const getPos = useCallback(
    (e: React.PointerEvent) => (isVertical ? e.clientY : e.clientX),
    [isVertical],
  );

  const clamp = useCallback(
    (delta: number) => {
      switch (placement) {
        case "bottom":
          return Math.max(0, delta);
        case "top":
          return Math.min(0, delta);
        case "right":
          return Math.max(0, delta);
        case "left":
          return Math.min(0, delta);
        default:
          return delta;
      }
    },
    [placement],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!isDismissable || !isOpen) return;
      if (e.button !== 0) return;

      const target = e.target as HTMLElement;
      const currentTarget = e.currentTarget as HTMLElement;

      if (!isDrawerDragTargetOwnedBy(target, currentTarget)) return;

      if (
        target.closest(
          "input, textarea, button, [role='button'], select, a, [data-slot='drawer-body']",
        )
      ) {
        return;
      }

      isDragging.current = true;
      isActive.current = false;
      startPos.current = getPos(e);
      lastPos.current = startPos.current;
      lastTime.current = Date.now();
      currentOffset.current = activeControlRef.current
        ? activeControlRef.current.getState().value
        : offsetStateRef.current.value;
      velocity.current = 0;
    },
    [getPos, isDismissable, isOpen],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging.current || !dialogRef.current) return;

      const pos = getPos(e);
      const rawDelta = pos - startPos.current;
      const delta = clamp(rawDelta);

      if (!isActive.current) {
        if (Math.abs(rawDelta) < DRAG_THRESHOLD) return;
        isActive.current = true;
        if (activeControlRef.current) {
          activeControlRef.current.stop();
          activeControlRef.current = null;
        }
        dialogRef.current.setPointerCapture(e.pointerId);
      }

      currentOffset.current = delta;

      const now = Date.now();
      const dt = now - lastTime.current;

      if (dt > 0) {
        velocity.current = (pos - lastPos.current) / dt;
        lastTime.current = now;
        lastPos.current = pos;
      }

      offsetStateRef.current = {value: delta, velocity: velocity.current * 1000};
      applyTransform(dialogRef.current, delta);
    },
    [getPos, clamp, applyTransform],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging.current) return;
      isDragging.current = false;

      const el = dialogRef.current;

      if (!el || !isActive.current) {
        isActive.current = false;
        return;
      }
      isActive.current = false;

      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // Pointer capture may already be released
      }

      const dimension = isVertical ? el.offsetHeight : el.offsetWidth;
      const absOffset = Math.abs(currentOffset.current);
      const absVelocity = Math.abs(velocity.current);
      const velocityPxPerSec = velocity.current * 1000;

      const shouldDismiss =
        absOffset > dimension * DISMISS_FRACTION || absVelocity > VELOCITY_THRESHOLD;

      if (shouldDismiss && overlayState) {
        offsetStateRef.current = {value: currentOffset.current, velocity: velocityPxPerSec};
        releaseVelocityPxPerSecRef.current = velocityPxPerSec;
        overlayState.close();
      } else if (reducedMotion) {
        offsetStateRef.current = {value: 0, velocity: 0};
        el.style.removeProperty("transform");
      } else {
        activeControlRef.current?.stop();
        activeControlRef.current = animateSpringWAAPI(
          el,
          currentOffset.current,
          0,
          velocityPxPerSec,
          GROUNDUI_MOTION_TOKENS.spring.drawer.open,
          (v) => ({
            transform: formatTransform(v),
          }),
          () => {
            activeControlRef.current = null;
            offsetStateRef.current = {value: 0, velocity: 0};
            el.style.removeProperty("transform");
          },
          {
            restDelta: 0.5,
            restSpeed: 5,
          },
        );
      }

      currentOffset.current = 0;
      velocity.current = 0;
    },
    [isVertical, overlayState, reducedMotion, formatTransform],
  );

  return {
    dialogRef,
    dragHandlers: isDismissable
      ? {
          onPointerDown,
          onPointerMove,
          onPointerUp,
        }
      : {},
  };
}

/* -------------------------------------------------------------------------------------------------
 * Drawer Context
 * -----------------------------------------------------------------------------------------------*/
type DrawerContext = {
  slots?: ReturnType<typeof drawerVariants>;
  placement?: DrawerPlacement;
  isDismissable?: boolean;
  isOpen?: boolean;
  onDialogExitComplete?: () => void;
};

const DrawerContext = createContext<DrawerContext>({});

/* -------------------------------------------------------------------------------------------------
 * Drawer Root
 * -----------------------------------------------------------------------------------------------*/
interface DrawerRootProps extends ComponentPropsWithRef<typeof DrawerTriggerPrimitive> {
  state?: UseOverlayStateReturn;
}

const DrawerRoot = ({children, state, ...props}: DrawerRootProps) => {
  const drawerContext = useMemo<DrawerContext>(
    () => ({slots: drawerVariants(), placement: undefined, isDismissable: true}),
    [],
  );

  const controlledProps = useMemo<UseOverlayStateProps>(
    () => (state ? {isOpen: state.isOpen, onOpenChange: state.setOpen} : {}),
    [state],
  );

  return (
    <DrawerContext value={drawerContext}>
      <DrawerTriggerPrimitive data-slot="drawer-root" {...mergeProps(props, controlledProps)}>
        {children}
      </DrawerTriggerPrimitive>
    </DrawerContext>
  );
};

DrawerRoot.displayName = "GroundUI.Drawer";

/* -------------------------------------------------------------------------------------------------
 * Drawer Trigger
 * -----------------------------------------------------------------------------------------------*/
interface DrawerTriggerProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {}

const DrawerTrigger = ({children, className, ...props}: DrawerTriggerProps) => {
  const {slots} = use(DrawerContext);

  return (
    <ButtonPrimitive
      className={composeTwRenderProps(className, slots?.trigger())}
      data-slot="drawer-trigger"
      {...props}
    >
      {children}
    </ButtonPrimitive>
  );
};

DrawerTrigger.displayName = "GroundUI.Drawer.Trigger";

/* -------------------------------------------------------------------------------------------------
 * Drawer Backdrop
 * -----------------------------------------------------------------------------------------------*/
interface DrawerBackdropProps extends GroundModalOverlayProps {
  variant?: DrawerVariants["variant"];
  /**
   * Whether to close the drawer when the user interacts outside it.
   * @default true
   */
  isDismissable?: boolean;
}

const DrawerBackdrop = ({
  children,
  className,
  isDismissable = true,
  ref,
  variant = "opaque",
  ...props
}: DrawerBackdropProps) => {
  const {slots: contextSlots} = use(DrawerContext);
  const triggerState = use(OverlayTriggerStateContext);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isOpen = props.isOpen ?? triggerState?.isOpen ?? true;
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMemo(() => mergeRefs(backdropRef, ref), [ref]);
  const [backdropRetained, setBackdropRetained] = useState(false);
  const [dialogRetained, setDialogRetained] = useState(false);

  if (isOpen) {
    if (variant !== "transparent" && !backdropRetained) {
      setBackdropRetained(true);
    }
    if (!reducedMotion && !dialogRetained) {
      setDialogRetained(true);
    }
  }

  const onBackdropExitComplete = useCallback(() => {
    setBackdropRetained(false);
  }, []);

  const onDialogExitComplete = useCallback(() => {
    setDialogRetained(false);
  }, []);

  const isExiting = Boolean(
    props.isExiting || (!isOpen && (backdropRetained || (!reducedMotion && dialogRetained))),
  );

  const updatedSlots = useMemo(() => drawerVariants({variant}), [variant]);

  const updatedDrawerContext = useMemo<DrawerContext>(
    () => ({
      slots: {...contextSlots, ...updatedSlots},
      isDismissable,
      isOpen,
      onDialogExitComplete,
    }),
    [contextSlots, updatedSlots, isDismissable, isOpen, onDialogExitComplete],
  );

  return (
    <GroundModalOverlay
      ref={mergedRef}
      className={composeTwRenderProps(className, updatedSlots?.backdrop())}
      data-slot="drawer-backdrop"
      isDismissable={isDismissable}
      isExiting={isExiting}
      {...props}
    >
      {(renderProps) => (
        <DrawerContext value={updatedDrawerContext}>
          <OverlayBackdropLayer
            blurPx={GROUNDUI_MOTION_TOKENS.drawer.blurPx}
            isOpen={isOpen}
            onExitComplete={onBackdropExitComplete}
            reducedMotion={reducedMotion}

            variant={variant}
          />
          {typeof children === "function" ? children(renderProps) : children}
        </DrawerContext>
      )}
    </GroundModalOverlay>
  );
};

DrawerBackdrop.displayName = "GroundUI.Drawer.Backdrop";

/* -------------------------------------------------------------------------------------------------
 * Drawer Content
 * -----------------------------------------------------------------------------------------------*/
interface DrawerContentProps extends Omit<
  GroundModalContentProps,
  Exclude<keyof DrawerBackdropProps, "children" | "className">
> {
  placement?: DrawerPlacement;
}

const DrawerContent = ({
  children,
  className,
  placement = "bottom",
  ...props
}: DrawerContentProps) => {
  const {isDismissable, isOpen, onDialogExitComplete, slots: contextSlots} = use(DrawerContext);

  const updatedSlots = useMemo(() => drawerVariants({placement}), [placement]);

  const updatedDrawerContext = useMemo<DrawerContext>(
    () => ({
      placement,
      isDismissable,
      isOpen,
      onDialogExitComplete,
      slots: {...contextSlots, ...updatedSlots},
    }),
    [contextSlots, placement, isDismissable, isOpen, onDialogExitComplete, updatedSlots],
  );

  return (
    <GroundModalContent
      className={composeTwRenderProps(className, updatedSlots?.content())}
      data-placement={placement}
      data-slot="drawer-content"
      {...props}
    >
      {(renderProps) => (
        <DrawerContext value={updatedDrawerContext}>
          {typeof children === "function" ? children(renderProps) : children}
        </DrawerContext>
      )}
    </GroundModalContent>
  );
};

DrawerContent.displayName = "GroundUI.Drawer.Content";

/* -------------------------------------------------------------------------------------------------
 * Drawer Dialog
 * -----------------------------------------------------------------------------------------------*/
interface DrawerDialogProps extends ComponentPropsWithRef<typeof DialogPrimitive> {}

const DrawerDialog = ({children, className, ref, ...props}: DrawerDialogProps) => {
  const {
    isDismissable = true,
    isOpen: contextIsOpen,
    onDialogExitComplete,
    placement = "bottom",
    slots,
  } = use(DrawerContext);
  const triggerState = use(OverlayTriggerStateContext);
  const isOpen = contextIsOpen ?? triggerState?.isOpen ?? true;
  const {dialogRef, dragHandlers} = useDrawerMotionAndDrag(
    placement,
    isDismissable,
    isOpen,
    onDialogExitComplete,
  );
  const mergedRef = useMemo(() => mergeRefs(dialogRef, ref as any), [dialogRef, ref]);
  const isGlassSurface = hasGlassSurfaceClassName(className);

  return (
    <SurfaceContext value={DEFAULT_SURFACE_CONTEXT}>
      <DialogPrimitive
        ref={mergedRef}
        className={composeSlotClassName(slots?.dialog, className)}
        data-placement={placement}
        data-slot="drawer-dialog"
        style={isDismissable ? {touchAction: "none"} : undefined}
        {...dragHandlers}
        {...props}
      >
        {(renderProps) => (
          <>
            {typeof children === "function" ? children(renderProps) : children}
            <GlassOutline isGlass={isGlassSurface} />
          </>
        )}
      </DialogPrimitive>
    </SurfaceContext>
  );
};

DrawerDialog.displayName = "GroundUI.Drawer.Dialog";

/* -------------------------------------------------------------------------------------------------
 * Drawer Header
 * -----------------------------------------------------------------------------------------------*/
interface DrawerHeaderProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const DrawerHeader = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: DrawerHeaderProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof DrawerHeaderProps<E>>) => {
  const {slots} = use(DrawerContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.header, className)}
      data-slot="drawer-header"
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

DrawerHeader.displayName = "GroundUI.Drawer.Header";

/* -------------------------------------------------------------------------------------------------
 * Drawer Body
 * -----------------------------------------------------------------------------------------------*/
interface DrawerBodyProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const DrawerBody = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: DrawerBodyProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof DrawerBodyProps<E>>) => {
  const {slots} = use(DrawerContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.body, className)}
      data-slot="drawer-body"
      style={{touchAction: "pan-y"}}
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

DrawerBody.displayName = "GroundUI.Drawer.Body";

/* -------------------------------------------------------------------------------------------------
 * Drawer Footer
 * -----------------------------------------------------------------------------------------------*/
interface DrawerFooterProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const DrawerFooter = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: DrawerFooterProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof DrawerFooterProps<E>>) => {
  const {slots} = use(DrawerContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.footer, className)}
      data-slot="drawer-footer"
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

DrawerFooter.displayName = "GroundUI.Drawer.Footer";

/* -------------------------------------------------------------------------------------------------
 * Drawer Heading
 * -----------------------------------------------------------------------------------------------*/
interface DrawerHeadingProps extends ComponentPropsWithRef<typeof HeadingPrimitive> {}

const DrawerHeading = ({children, className, ...props}: DrawerHeadingProps) => {
  const {slots} = use(DrawerContext);

  return (
    <HeadingPrimitive
      className={composeSlotClassName(slots?.heading, className)}
      data-slot="drawer-heading"
      slot="title"
      {...props}
    >
      {children}
    </HeadingPrimitive>
  );
};

DrawerHeading.displayName = "GroundUI.Drawer.Heading";

/* -------------------------------------------------------------------------------------------------
 * Drawer Handle
 * -----------------------------------------------------------------------------------------------*/
interface DrawerHandleProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const DrawerHandle = <E extends keyof React.JSX.IntrinsicElements = "div">({
  className,
  ...props
}: DrawerHandleProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof DrawerHandleProps<E>>) => {
  const {slots} = use(DrawerContext);

  return (
    <dom.div
      aria-hidden="true"
      className={composeSlotClassName(slots?.handle, className)}
      data-slot="drawer-handle"
      {...(props as any)}
    >
      <div data-slot="drawer-handle-bar" />
    </dom.div>
  );
};

DrawerHandle.displayName = "GroundUI.Drawer.Handle";

/* -------------------------------------------------------------------------------------------------
 * Drawer Close Trigger
 * -----------------------------------------------------------------------------------------------*/
interface DrawerCloseTriggerProps extends ButtonPrimitiveProps {
  className?: string;
  children?: ReactNode;
}

const DrawerCloseTrigger = ({className, ...rest}: DrawerCloseTriggerProps) => {
  const {slots} = use(DrawerContext);

  return (
    <CloseButton
      className={composeTwRenderProps(className, slots?.closeTrigger())}
      data-slot="drawer-close-trigger"
      slot="close"
      {...rest}
    />
  );
};

DrawerCloseTrigger.displayName = "GroundUI.Drawer.CloseTrigger";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  DrawerRoot,
  DrawerTrigger,
  DrawerBackdrop,
  DrawerContent,
  DrawerDialog,
  DrawerHeader,
  DrawerHeading,
  DrawerBody,
  DrawerFooter,
  DrawerHandle,
  DrawerCloseTrigger,
};

export type {
  DrawerRootProps,
  DrawerTriggerProps,
  DrawerBackdropProps,
  DrawerContentProps,
  DrawerDialogProps,
  DrawerHeaderProps,
  DrawerHeadingProps,
  DrawerBodyProps,
  DrawerFooterProps,
  DrawerHandleProps,
  DrawerCloseTriggerProps,
};
