"use client";

import type {UseOverlayStateProps, UseOverlayStateReturn} from "../../hooks/use-overlay-state";
import type {DOMRenderProps} from "../../utils/dom";
import type {ModalAnimation} from "../modal";
import type {AlertDialogVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, HTMLAttributes, ReactNode} from "react";
import type {ButtonProps as ButtonPrimitiveProps} from "react-aria-components/Button";

import {alertDialogVariants} from "@groundui/styles";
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
  DialogTrigger as AlertDialogTriggerPrimitive,
  Dialog as DialogPrimitive,
  Heading as HeadingPrimitive,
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
import {DangerIcon, InfoIcon, SuccessIcon, WarningIcon} from "../icons";

type AlertDialogPlacement = "auto" | "top" | "center" | "bottom";

type AlertDialogStatus = "default" | "accent" | "success" | "warning" | "danger";

type AlertDialogAnimation = ModalAnimation;

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Context
 * -----------------------------------------------------------------------------------------------*/
type AlertDialogContext = {
  slots?: ReturnType<typeof alertDialogVariants>;
  placement?: AlertDialogPlacement;
  animation?: AlertDialogAnimation;
  triggerElement?: HTMLElement | null;
  setTriggerElement?: (el: HTMLElement | null) => void;
  isOpen?: boolean;
  onDialogExitComplete?: () => void;
};

const AlertDialogContext = createContext<AlertDialogContext>({});

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Root
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogRootProps extends ComponentPropsWithRef<typeof AlertDialogTriggerPrimitive> {
  state?: UseOverlayStateReturn;
  animation?: AlertDialogAnimation;
}

const AlertDialogRoot = ({
  animation = "scale",
  children,
  state,
  ...props
}: AlertDialogRootProps) => {
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);

  const alertDialogContext = useMemo<AlertDialogContext>(
    () => ({
      slots: alertDialogVariants(),
      placement: "center",
      animation,
      triggerElement,
      setTriggerElement,
    }),
    [animation, triggerElement],
  );

  const controlledProps = useMemo<UseOverlayStateProps>(
    () => (state ? {isOpen: state.isOpen, onOpenChange: state.setOpen} : {}),
    [state],
  );

  return (
    <AlertDialogContext value={alertDialogContext}>
      <OverlayTriggerElementContext value={setTriggerElement}>
        <AlertDialogTriggerPrimitive
          data-slot="alert-dialog-root"
          {...mergeProps(props, controlledProps)}
        >
          {children}
        </AlertDialogTriggerPrimitive>
      </OverlayTriggerElementContext>
    </AlertDialogContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Trigger
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogTriggerProps extends HTMLAttributes<HTMLDivElement> {}

const AlertDialogTrigger = ({children, className, ...props}: AlertDialogTriggerProps) => {
  const {slots, setTriggerElement} = use(AlertDialogContext);

  const triggerRef = useCallback(
    (node: HTMLDivElement | null) => {
      setTriggerElement?.(node);
    },
    [setTriggerElement],
  );

  return (
    <PressablePrimitive>
      <div
        ref={triggerRef}
        className={composeSlotClassName(slots?.trigger, className)}
        data-slot="alert-dialog-trigger"
        role="button"
        {...props}
      >
        {children}
      </div>
    </PressablePrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Backdrop
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogBackdropProps extends GroundModalOverlayProps {
  variant?: AlertDialogVariants["variant"];
  animation?: AlertDialogAnimation;
  /**
   * Whether to close the alert dialog when the user interacts outside it.
   * Alert dialogs typically require explicit action, so this defaults to false.
   * @default false
   */
  isDismissable?: boolean;
  /**
   * Whether pressing the escape key to close the modal should be disabled.
   * Alert dialogs typically require explicit action, so this defaults to true.
   * @default true
   */
  isKeyboardDismissDisabled?: boolean;
}

const AlertDialogBackdrop = ({
  animation,
  children,
  className,
  isDismissable = false,
  isKeyboardDismissDisabled = true,
  onClick,
  ref,
  variant = "opaque",
  ...props
}: AlertDialogBackdropProps) => {
  const context = use(AlertDialogContext);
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

  const updatedSlots = useMemo(() => alertDialogVariants({variant}), [variant]);

  const updatedModalContext = useMemo<AlertDialogContext>(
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
      data-slot="alert-dialog-backdrop"
      isDismissable={isDismissable}
      isExiting={isExiting}
      isKeyboardDismissDisabled={isKeyboardDismissDisabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      {...props}
    >
      {(renderProps) => (
        <OverlayTriggerElementContext value={null}>
          <AlertDialogContext value={updatedModalContext}>
            <OverlayBackdropLayer
              blurPx={GROUNDUI_MOTION_TOKENS.modal.blurPx}
              disableAnimation={!isAnimated}
              isOpen={isOpen}
              onExitComplete={onBackdropExitComplete}
              reducedMotion={reducedMotion}

              variant={variant}
            />
            {typeof children === "function" ? children(renderProps) : children}{" "}
          </AlertDialogContext>
        </OverlayTriggerElementContext>
      )}
    </GroundModalOverlay>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Container
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogContainerProps extends Omit<
  ComponentPropsWithRef<typeof GroundModalContent>,
  Exclude<keyof AlertDialogBackdropProps, "children" | "className">
> {
  /**
   * The placement of the alert dialog on the screen.
   * @default "auto"
   */
  placement?: AlertDialogPlacement;
  size?: AlertDialogVariants["size"];
  animation?: AlertDialogAnimation;
}

const AlertDialogContainer = ({
  animation,
  children,
  className,
  placement = "auto",
  size,
  ...props
}: AlertDialogContainerProps) => {
  const context = use(AlertDialogContext);

  const updatedSlots = useMemo(() => alertDialogVariants({size}), [size]);

  const updatedContext = useMemo<AlertDialogContext>(
    () => ({
      ...context,
      animation: animation ?? context.animation ?? "scale",
      placement,
      slots: {...context.slots, ...updatedSlots},
    }),
    [animation, context, placement, updatedSlots],
  );

  return (
    <GroundModalContent
      className={composeTwRenderProps(className, updatedSlots?.container())}
      data-placement={placement}
      data-slot="alert-dialog-container"
      {...(props as any)}
    >
      {(renderProps) => (
        <AlertDialogContext value={updatedContext}>
          {typeof children === "function" ? (children as any)(renderProps) : children}
        </AlertDialogContext>
      )}
    </GroundModalContent>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Dialog
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogDialogProps extends ComponentPropsWithRef<typeof DialogPrimitive> {
  animation?: AlertDialogAnimation;
}

const AlertDialogDialog = ({
  animation,
  children,
  className,
  ref,
  ...props
}: AlertDialogDialogProps) => {
  const context = use(AlertDialogContext);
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

    const startValue =
      isOpen && scaleStateRef.current.value <= 0.01 ? 0 : scaleStateRef.current.value;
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
  }, [effectiveAnimation, isTriggerMode, isOpen, reducedMotion, onDialogExitComplete]);

  const dialogClassName = composeSlotClassName(slots?.dialog, className);
  const isGlassSurface = hasGlassSurfaceClassName(dialogClassName);
  const dialogContext = useMemo<AlertDialogContext>(
    () => ({...context, animation: effectiveAnimation, placement, slots}),
    [context, effectiveAnimation, placement, slots],
  );

  return (
    <DialogPrimitive
      ref={mergedRef}
      className={dialogClassName}
      data-animation={effectiveAnimation}
      data-placement={placement ?? "center"}
      data-slot="alert-dialog-dialog"
      role="alertdialog"
      {...(props as any)}
    >
      {(renderProps) => {
        const resolvedChildren =
          typeof children === "function" ? (children as any)(renderProps) : children;

        return (
          <AlertDialogContext value={dialogContext}>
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
          </AlertDialogContext>
        );
      }}
    </DialogPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Header
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogHeaderProps extends HTMLAttributes<HTMLDivElement> {}

const AlertDialogHeader = ({children, className, ...props}: AlertDialogHeaderProps) => {
  const {slots} = use(AlertDialogContext);

  return (
    <div
      className={composeSlotClassName(slots?.header, className)}
      data-slot="alert-dialog-header"
      {...props}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Heading
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogHeadingProps extends ComponentPropsWithRef<typeof HeadingPrimitive> {}

const AlertDialogHeading = ({children, className, ...props}: AlertDialogHeadingProps) => {
  const {slots} = use(AlertDialogContext);

  return (
    <HeadingPrimitive
      className={composeSlotClassName(slots?.heading, className)}
      data-slot="alert-dialog-heading"
      slot="title"
      {...props}
    >
      {children}
    </HeadingPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Body
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogBodyProps extends HTMLAttributes<HTMLDivElement> {}

const AlertDialogBody = ({children, className, ...props}: AlertDialogBodyProps) => {
  const {slots} = use(AlertDialogContext);

  return (
    <div
      className={composeSlotClassName(slots?.body, className)}
      data-slot="alert-dialog-body"
      {...props}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Footer
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogFooterProps extends HTMLAttributes<HTMLDivElement> {}

const AlertDialogFooter = ({children, className, ...props}: AlertDialogFooterProps) => {
  const {slots} = use(AlertDialogContext);

  return (
    <div
      className={composeSlotClassName(slots?.footer, className)}
      data-slot="alert-dialog-footer"
      {...props}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Icon
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogIconProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
  /**
   * The semantic status of the icon, affects background color and default icon
   * @default "danger"
   */
  status?: AlertDialogStatus;
}

const AlertDialogIcon = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  status = "danger",
  ...props
}: AlertDialogIconProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof AlertDialogIconProps<E>>) => {
  const slots = useMemo(() => alertDialogVariants({status}), [status]);

  const getDefaultIcon = () => {
    switch (status) {
      case "default":
        return <InfoIcon data-slot="alert-dialog-default-icon" />;
      case "accent":
        return <InfoIcon data-slot="alert-dialog-default-icon" />;
      case "success":
        return <SuccessIcon data-slot="alert-dialog-default-icon" />;
      case "warning":
        return <WarningIcon data-slot="alert-dialog-default-icon" />;
      case "danger":
        return <DangerIcon data-slot="alert-dialog-default-icon" />;
      default:
        return <DangerIcon data-slot="alert-dialog-default-icon" />;
    }
  };

  return (
    <dom.div className={slots?.icon({className})} data-slot="alert-dialog-icon" {...(props as any)}>
      {children ?? getDefaultIcon()}
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AlertDialog Close Trigger
 * -----------------------------------------------------------------------------------------------*/
interface AlertDialogCloseTriggerProps extends ButtonPrimitiveProps {}

const AlertDialogCloseTrigger = ({className, ...rest}: AlertDialogCloseTriggerProps) => {
  const {slots} = use(AlertDialogContext);

  return (
    <CloseButton
      className={composeTwRenderProps(className, slots?.closeTrigger())}
      data-slot="alert-dialog-close-trigger"
      slot="close"
      {...rest}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  AlertDialogRoot,
  AlertDialogTrigger,
  AlertDialogBackdrop,
  AlertDialogContainer,
  AlertDialogDialog,
  AlertDialogHeader,
  AlertDialogHeading,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogIcon,
  AlertDialogCloseTrigger,
};

export type {
  AlertDialogRootProps,
  AlertDialogTriggerProps,
  AlertDialogBackdropProps,
  AlertDialogContainerProps,
  AlertDialogDialogProps,
  AlertDialogHeaderProps,
  AlertDialogHeadingProps,
  AlertDialogBodyProps,
  AlertDialogFooterProps,
  AlertDialogIconProps,
  AlertDialogCloseTriggerProps,
  AlertDialogStatus,
  AlertDialogAnimation,
};
