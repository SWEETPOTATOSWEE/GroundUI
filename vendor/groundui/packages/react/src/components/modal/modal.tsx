"use client";

import type {UseOverlayStateProps, UseOverlayStateReturn} from "../../hooks/use-overlay-state";
import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {ModalVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode, Ref} from "react";
import type {Button as ButtonPrimitive} from "react-aria-components/Button";

import {modalVariants} from "@groundui/styles";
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
import {
  Dialog as DialogPrimitive,
  Heading as HeadingPrimitive,
  DialogTrigger as ModalTriggerPrimitive,
  OverlayTriggerStateContext,
} from "react-aria-components/Dialog";
import {Pressable as PressablePrimitive} from "react-aria-components/Modal";
import {PopoverContext} from "react-aria-components/Popover";

import {useMediaQuery} from "../../hooks/use-media-query";
import {
  GroundModalContent,
  GroundModalOverlay,
  type GroundModalOverlayProps,
  OverlayBackdropLayer,
  type SpringWAAPIHandle,
  animateSpringWAAPI,
  fadeBoxShadow,
} from "../../utils/backdrop-layer";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {GlassOutline, hasGlassSurfaceClassName} from "../../utils/glass-field";
import {
  ModalTriggerContent,
  OverlayTriggerElementContext,
  useModalTriggerMotion,
} from "../../utils/modal-trigger-motion";
import {GROUNDUI_MOTION_TOKENS} from "../../utils/motion-tokens";
import {CloseButton} from "../close-button";
import {SurfaceContext} from "../surface";
import {useModalPlacement} from "./use-modal-placement";
import type {ModalAnchor, ModalPlacement} from "./use-modal-placement";

const DEFAULT_SURFACE_CONTEXT = {variant: "default" as SurfaceVariants["variant"]};

type ModalInset = "default" | "flush";
export type ModalAnimation = "none" | "scale" | "trigger" | "droplet";

/* -------------------------------------------------------------------------------------------------
 * Modal Context
 * -----------------------------------------------------------------------------------------------*/
type ModalContext = {
  inset?: ModalInset;
  slots?: ReturnType<typeof modalVariants>;
  placement?: ModalPlacement;
  anchor?: ModalAnchor;
  triggerElement?: HTMLElement | null;
  setTriggerElement?: (el: HTMLElement | null) => void;
  offset?: number;
  crossOffset?: number;
  animation?: ModalAnimation;
  isOpen?: boolean;
  onDialogExitComplete?: () => void;
};

const ModalContext = createContext<ModalContext>({});

/* -------------------------------------------------------------------------------------------------
 * Modal Root
 * -----------------------------------------------------------------------------------------------*/
interface ModalRootProps extends ComponentPropsWithRef<typeof ModalTriggerPrimitive> {
  state?: UseOverlayStateReturn;
  placement?: ModalPlacement;
  anchor?: ModalAnchor;
  offset?: number;
  crossOffset?: number;
  /**
   * Modal entry/exit animation mode:
   * - `"none"`: immediate entry/exit, including the backdrop.
   * - `"scale"` (default): starts enlarged and springs back to original size.
   * - `"trigger"` / `"droplet"`: expands from the trigger button using Select's droplet morph.
   * @default "scale"
   */
  animation?: ModalAnimation;
}

const ModalRoot = ({
  children,
  state,
  placement = "center",
  anchor,
  offset = 8,
  crossOffset = 12,
  animation = "scale",
  ...props
}: ModalRootProps) => {
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);

  const modalContext = useMemo<ModalContext>(
    () => ({
      inset: "default",
      slots: modalVariants(),
      placement,
      anchor,
      triggerElement,
      setTriggerElement,
      offset,
      crossOffset,
      animation,
    }),
    [anchor, animation, crossOffset, offset, placement, triggerElement],
  );

  const controlledProps = useMemo<UseOverlayStateProps>(
    () => (state ? {isOpen: state.isOpen, onOpenChange: state.setOpen} : {}),
    [state],
  );

  return (
    <ModalContext value={modalContext}>
      <OverlayTriggerElementContext value={setTriggerElement}>
        <ModalTriggerPrimitive data-slot="modal-root" {...mergeProps(props, controlledProps)}>
          {children}
        </ModalTriggerPrimitive>
      </OverlayTriggerElementContext>
    </ModalContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Trigger
 * -----------------------------------------------------------------------------------------------*/
interface ModalTriggerProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const ModalTrigger = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: ModalTriggerProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof ModalTriggerProps<E>>) => {
  const {slots, setTriggerElement} = use(ModalContext);

  const triggerRef = useCallback(
    (node: HTMLElement | null) => {
      setTriggerElement?.(node);
    },
    [setTriggerElement],
  );

  return (
    <PressablePrimitive>
      <dom.div
        ref={triggerRef}
        className={composeSlotClassName(slots?.trigger, className)}
        data-slot="modal-trigger"
        role="button"
        {...(props as any)}
      >
        {children}
      </dom.div>
    </PressablePrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Backdrop
 * -----------------------------------------------------------------------------------------------*/
interface ModalBackdropProps extends GroundModalOverlayProps {
  variant?: ModalVariants["variant"];
  /**
   * Whether to close the modal when the user interacts outside it.
   * @default true
   */
  isDismissable?: boolean;
  animation?: ModalAnimation;
}

const ModalBackdrop = ({
  animation,
  children,
  className,
  isDismissable = true,
  onClick,
  ref,
  variant = "opaque",
  ...props
}: ModalBackdropProps) => {
  const context = use(ModalContext);
  const triggerState = use(OverlayTriggerStateContext);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isOpen = props.isOpen ?? triggerState?.isOpen ?? true;
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMemo(() => mergeRefs(backdropRef, ref), [ref]);
  const effectiveAnimation = animation ?? context.animation ?? "scale";
  const isAnimated = effectiveAnimation !== "none";
  const [backdropRetained, setBackdropRetained] = useState(false);
  const [dialogRetained, setDialogRetained] = useState(false);

  if (isOpen && isAnimated) {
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
    props.isExiting || (isAnimated && !isOpen && (backdropRetained || (!reducedMotion && dialogRetained))),
  );

  const updatedSlots = useMemo(() => modalVariants({variant}), [variant]);

  const updatedModalContext = useMemo<ModalContext>(
    () => ({
      ...context,
      animation: effectiveAnimation,
      isOpen,
      onDialogExitComplete,
      slots: {...context.slots, ...updatedSlots},
    }),
    [context, effectiveAnimation, isOpen, onDialogExitComplete, updatedSlots],
  );

  return (
    <GroundModalOverlay
      ref={mergedRef}
      className={composeTwRenderProps(className, updatedSlots?.backdrop())}
      data-slot="modal-backdrop"
      isDismissable={isDismissable}
      isExiting={isExiting}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      {...props}
    >
      {(renderProps) => (
        <OverlayTriggerElementContext value={null}>
          <ModalContext value={updatedModalContext}>
            <OverlayBackdropLayer
              blurPx={GROUNDUI_MOTION_TOKENS.modal.blurPx}
              disableAnimation={!isAnimated}
              isOpen={isOpen}
              onExitComplete={onBackdropExitComplete}
              reducedMotion={reducedMotion}

              variant={variant}
            />
            {typeof children === "function" ? children(renderProps) : children}{" "}
          </ModalContext>
        </OverlayTriggerElementContext>
      )}
    </GroundModalOverlay>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Container
 * -----------------------------------------------------------------------------------------------*/
interface ModalContainerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  children?: ReactNode | ((renderProps: any) => ReactNode);
  /** Ref for custom-positioned containers such as anchored dialogs. */
  containerRef?: Ref<HTMLDivElement>;
  placement?: ModalPlacement;
  anchor?: ModalAnchor;
  offset?: number;
  crossOffset?: number;
  scroll?: ModalVariants["scroll"];
  size?: ModalVariants["size"];
}

const ModalContainer = ({
  children,
  className,
  containerRef,
  placement: placementProp,
  anchor: anchorProp,
  offset: offsetProp,
  crossOffset: crossOffsetProp,
  scroll,
  size,
  style,
  ...props
}: ModalContainerProps) => {
  const context = use(ModalContext);
  const effectivePlacement = placementProp ?? context.placement ?? "center";
  const effectiveAnchor = anchorProp ?? context.anchor;
  const effectiveOffset = offsetProp ?? context.offset ?? 8;
  const effectiveCrossOffset = crossOffsetProp ?? context.crossOffset ?? 12;

  const internalRef = useRef<HTMLDivElement | null>(null);

  const placementResult = useModalPlacement({
    placement: effectivePlacement,
    anchor: effectiveAnchor,
    triggerElement: context.triggerElement,
    containerRef: internalRef,
    offset: effectiveOffset,
    crossOffset: effectiveCrossOffset,
    isOpen: true,
  });

  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      internalRef.current = node;
      if (typeof containerRef === "function") {
        containerRef(node);
      } else if (containerRef && "current" in containerRef) {
        (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [containerRef],
  );

  const updatedSlots = useMemo(() => modalVariants({scroll, size}), [scroll, size]);

  const updatedModalContext = useMemo<ModalContext>(
    () => ({
      ...context,
      placement: placementResult.actualPlacement,
      slots: {...context.slots, ...updatedSlots},
    }),
    [context, placementResult.actualPlacement, updatedSlots],
  );

  const mergedStyle = useMemo(
    () => ({
      ...placementResult.style,
      ...style,
    }),
    [placementResult.style, style],
  );

  return (
    <GroundModalContent
      ref={mergedRef}
      className={composeTwRenderProps(className, updatedSlots?.container())}
      data-placement={placementResult.actualPlacement}
      data-slot="modal-container"
      style={mergedStyle}
      {...(props as any)}
    >
      {(renderProps) => (
        <ModalContext value={updatedModalContext}>
          {typeof children === "function" ? (children as any)(renderProps) : children}
        </ModalContext>
      )}
    </GroundModalContent>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Dialog
 * -----------------------------------------------------------------------------------------------*/
interface ModalDialogProps extends ComponentPropsWithRef<typeof DialogPrimitive> {
  /** Removes the Dialog and Body inset so compound slots own all content spacing. */
  inset?: ModalInset;
  animation?: ModalAnimation;
  /** Dialog surface appearance, independent of the backdrop. @default "glass" */
  surface?: "glass" | "opaque";
}

const ModalDialog = ({
  animation,
  children,
  className,
  inset = "default",
  surface = "glass",
  ref,
  ...props
}: ModalDialogProps) => {
  const context = use(ModalContext);
  const {onDialogExitComplete, placement, slots, triggerElement} = context;
  const triggerState = use(OverlayTriggerStateContext);
  const popoverContext = use(PopoverContext);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isOpen = context.isOpen ?? triggerState?.isOpen ?? true;
  const effectiveAnimation = animation ?? context.animation ?? "scale";
  const isTriggerMode = effectiveAnimation === "trigger" || effectiveAnimation === "droplet";

  const dialogRef = useRef<HTMLElement | null>(null);
  const mergedRef = useMemo(() => mergeRefs(dialogRef, ref as any), [ref]);

  const cachedTriggerRef = useRef<Element | null>(null);
  const latestTriggerCandidate =
    triggerElement ?? (popoverContext as any)?.triggerRef?.current ?? null;
  if (latestTriggerCandidate) {
    cachedTriggerRef.current = latestTriggerCandidate;
  }
  const resolvedTriggerRef = useRef<Element | null>(null);
  resolvedTriggerRef.current = latestTriggerCandidate ?? cachedTriggerRef.current;

  const triggerMotion = useModalTriggerMotion({
    enabled: isTriggerMode,
    isOpen,
    surfaceRef: dialogRef,
    triggerRef: resolvedTriggerRef,
    onExitComplete: onDialogExitComplete,
  });

  const scaleStateRef = useRef<{value: number; velocity: number}>({value: 0, velocity: 0});
  const activeScaleAnimRef = useRef<SpringWAAPIHandle | null>(null);
  const scaleShadowRef = useRef<{full: string; inline: string} | null>(null);

  // Scale-down entry (starts enlarged -> 1) and exit spring when animation === "scale"
  useLayoutEffect(() => {
    if (isTriggerMode) {
      return;
    }

    const el = dialogRef.current;
    if (!el) return;

    if (activeScaleAnimRef.current) {
      scaleStateRef.current = activeScaleAnimRef.current.getState();
      activeScaleAnimRef.current.stop();
      activeScaleAnimRef.current = null;
    }

    const isGlassDialog =
      el.classList.contains("glass-surface") || el.classList.contains("liquid-glass-surface");
    const contentTargets = isGlassDialog
      ? [...el.children].filter(
          (child): child is HTMLElement =>
            child instanceof HTMLElement,
        )
      : [];

    if (reducedMotion || effectiveAnimation === "none") {
      el.style.removeProperty("transform");
      el.style.removeProperty("opacity");
      el.style.removeProperty("will-change");
      el.style.removeProperty("--glass-surface-opacity");
      el.style.boxShadow = scaleShadowRef.current?.inline ?? el.style.boxShadow;
      scaleShadowRef.current = null;
      for (const child of contentTargets) child.style.removeProperty("opacity");
      scaleStateRef.current = {value: isOpen ? 1 : 0, velocity: 0};
      if (!isOpen) {
        onDialogExitComplete?.();
      }
      return;
    }

    const startValue = isOpen && scaleStateRef.current.value <= 0.01 ? 0 : scaleStateRef.current.value;
    const startVelocity = scaleStateRef.current.velocity;
    const targetValue = isOpen ? 1 : 0;

    const closedScale = isOpen
      ? GROUNDUI_MOTION_TOKENS.modal.initialScale
      : GROUNDUI_MOTION_TOKENS.modal.exitScale;

    if (isGlassDialog && scaleShadowRef.current === null) {
      scaleShadowRef.current = {full: getComputedStyle(el).boxShadow, inline: el.style.boxShadow};
    }
    const fullShadow = scaleShadowRef.current?.full ?? "none";
    el.style.willChange = isGlassDialog ? "transform" : "transform, opacity";
    const applyProgress = (v: number) => {
      const opacity = `${Math.max(0, Math.min(1, v))}`;
      if (isGlassDialog) {
        // Fade the filtering pseudo-element itself. Fading its ancestor would
        // create a backdrop root and prevent the glass from sampling the page.
        el.style.removeProperty("opacity");
        el.style.setProperty("--glass-surface-opacity", opacity);
        el.style.boxShadow = fadeBoxShadow(fullShadow, v);
        for (const child of contentTargets) child.style.opacity = opacity;
      } else {
        el.style.opacity = opacity;
      }
    };

    const applyStatic = (v: number) => {
      const s = Number((closedScale + (1 - closedScale) * v).toFixed(4));
      el.style.transform = `translate3d(0, 0, 0) scale(${s})`;
      applyProgress(v);
    };

    applyStatic(startValue);

    const springConfig = isOpen
      ? GROUNDUI_MOTION_TOKENS.spring.modal.scaleEnter
      : GROUNDUI_MOTION_TOKENS.spring.modal.scaleExit;

    const handle = animateSpringWAAPI(
      el,
      startValue,
      targetValue,
      startVelocity,
      springConfig,
      (v) => {
        const clamped = Math.max(0, Math.min(1, v));
        const s = Number((closedScale + (1 - closedScale) * v).toFixed(4));
        const o = Number(clamped.toFixed(3));
        if (isGlassDialog) {
          return {
            transform: `translate3d(0, 0, 0) scale(${s})`,
            boxShadow: fadeBoxShadow(fullShadow, v),
          };
        }
        return {
          transform: `translate3d(0, 0, 0) scale(${s})`,
          opacity: o,
        };
      },
      () => {
        activeScaleAnimRef.current = null;
        scaleStateRef.current = {value: targetValue, velocity: 0};
        if (isOpen) {
          el.style.removeProperty("transform");
          el.style.removeProperty("opacity");
          el.style.removeProperty("--glass-surface-opacity");
          el.style.boxShadow = scaleShadowRef.current?.inline ?? el.style.boxShadow;
          scaleShadowRef.current = null;
          el.style.removeProperty("will-change");
          for (const child of contentTargets) {
            child.style.removeProperty("opacity");
          }
        } else {
          el.style.opacity = "0";
          el.style.removeProperty("--glass-surface-opacity");
          el.style.removeProperty("will-change");
          el.style.boxShadow = "none";
          onDialogExitComplete?.();
        }
      },
      {
        isClosing: !isOpen,
        exitCutoff: 0.015,
        opacityTargets: isGlassDialog ? [
          {element: el, pseudoElement: "::before"},
          ...contentTargets.map((element) => ({element})),
        ] : undefined,
      },
    );

    activeScaleAnimRef.current = handle;

    return () => {
      if (activeScaleAnimRef.current) {
        scaleStateRef.current = activeScaleAnimRef.current.getState();
        activeScaleAnimRef.current.stop();
        activeScaleAnimRef.current = null;
      }
    };
  }, [
    effectiveAnimation,
    isTriggerMode,
    isOpen,
    reducedMotion,
    onDialogExitComplete,
  ]);

  const composedDialogClassName = composeSlotClassName(slots?.dialog, className);
  const dialogClassName = surface === "opaque"
    ? composedDialogClassName?.split(/\s+/).filter((token) => token !== "glass-surface" && token !== "liquid-glass-surface").join(" ")
    : composedDialogClassName;
  const isGlassSurface = hasGlassSurfaceClassName(dialogClassName);
  const dialogContext = useMemo<ModalContext>(
    () => ({...context, animation: effectiveAnimation, inset, placement, slots}),
    [context, effectiveAnimation, inset, placement, slots],
  );

  return (
    <SurfaceContext value={DEFAULT_SURFACE_CONTEXT}>
      <DialogPrimitive
        ref={mergedRef}
        className={dialogClassName}
        data-animation={effectiveAnimation}
        data-inset={inset}
        data-placement={placement ?? "center"}
        data-surface={surface}
        data-slot="modal-dialog"
        {...(props as any)}
      >
        {(renderProps) => {
          const resolvedChildren =
            typeof children === "function" ? (children as any)(renderProps) : children;

          return (
            <ModalContext value={dialogContext}>
              {isTriggerMode ? (
                <ModalTriggerContent
                  contentRef={triggerMotion.contentRef}
                  viewportRef={triggerMotion.viewportRef}
                >
                  {resolvedChildren}
                </ModalTriggerContent>
              ) : (
                resolvedChildren
              )}
              <GlassOutline isGlass={isGlassSurface} />
            </ModalContext>
          );
        }}
      </DialogPrimitive>
    </SurfaceContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Header
 * -----------------------------------------------------------------------------------------------*/
interface ModalHeaderProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const ModalHeader = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: ModalHeaderProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof ModalHeaderProps<E>>) => {
  const {slots} = use(ModalContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.header, className)}
      data-slot="modal-header"
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Body
 * -----------------------------------------------------------------------------------------------*/
interface ModalBodyProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const ModalBody = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: ModalBodyProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof ModalBodyProps<E>>) => {
  const {inset, slots} = use(ModalContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.body, className)}
      data-inset={inset}
      data-slot="modal-body"
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Footer
 * -----------------------------------------------------------------------------------------------*/
interface ModalFooterProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const ModalFooter = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: ModalFooterProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof ModalFooterProps<E>>) => {
  const {slots} = use(ModalContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.footer, className)}
      data-slot="modal-footer"
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Heading
 * -----------------------------------------------------------------------------------------------*/
interface ModalHeadingProps extends ComponentPropsWithRef<typeof HeadingPrimitive> {}

const ModalHeading = ({children, className, ...props}: ModalHeadingProps) => {
  const {slots} = use(ModalContext);

  return (
    <HeadingPrimitive
      className={composeSlotClassName(slots?.heading, className)}
      data-slot="modal-heading"
      slot="title"
      {...props}
    >
      {children}
    </HeadingPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Icon
 * -----------------------------------------------------------------------------------------------*/
interface ModalIconProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const ModalIcon = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: ModalIconProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof ModalIconProps<E>>) => {
  const {slots} = use(ModalContext);

  return (
    <dom.div
      className={composeSlotClassName(slots?.icon, className)}
      data-slot="modal-icon"
      {...(props as any)}
    >
      {children}
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Modal Close Trigger
 * -----------------------------------------------------------------------------------------------*/
interface ModalCloseTriggerProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {
  className?: string;
  children?: ReactNode;
}

const ModalCloseTrigger = ({className, ...rest}: ModalCloseTriggerProps) => {
  const {slots} = use(ModalContext);

  return (
    <CloseButton
      className={composeTwRenderProps(className, slots?.closeTrigger())}
      data-slot="modal-close-trigger"
      slot="close"
      {...rest}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  ModalRoot,
  ModalTrigger,
  ModalBackdrop,
  ModalContainer,
  ModalDialog,
  ModalHeader,
  ModalIcon,
  ModalHeading,
  ModalBody,
  ModalFooter,
  ModalCloseTrigger,
};

export type {
  ModalRootProps,
  ModalTriggerProps,
  ModalBackdropProps,
  ModalContainerProps,
  ModalDialogProps,
  ModalHeaderProps,
  ModalIconProps,
  ModalHeadingProps,
  ModalBodyProps,
  ModalFooterProps,
  ModalCloseTriggerProps,
  ModalPlacement,
  ModalAnchor,
};
