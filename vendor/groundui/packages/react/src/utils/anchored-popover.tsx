"use client";

import React, {createContext, use, useCallback, useEffect, useLayoutEffect, useRef, useState} from "react";
import {mergeRefs, useResizeObserver} from "@react-aria/utils";
import {filterDOMProps} from "react-aria/filterDOMProps";
import {mergeProps} from "react-aria/mergeProps";
import {DismissButton, Overlay} from "react-aria/Overlay";
import {useOverlay} from "react-aria/useOverlay";
import {useOverlayPosition} from "react-aria/useOverlayPosition";
import {useIsHidden} from "react-aria/private/collections/Hidden";
import {useEnterAnimation, useExitAnimation} from "react-aria/private/utils/animation";
import {useRenderProps} from "react-aria-components";
import {OverlayTriggerStateContext} from "react-aria-components/Dialog";
import {OverlayArrow, Popover, PopoverContext} from "react-aria-components/Popover";
import {useContextProps} from "react-aria-components/slots";
import {useOverlayTriggerState} from "react-stately/useOverlayTriggerState";

import {getDynamicPressTargetRect} from "./dynamic-press";
import {GlassOutline, hasGlassSurfaceClassName} from "./glass-field";
import {useDropletMotion} from "./droplet-motion";
import {usePopupMotion} from "./popup-motion";

type Props = React.ComponentPropsWithRef<typeof Popover> & {
  surfaceMotion?: "droplet" | "subtle";
  onMotionEntryReady?: (surface: HTMLElement) => void;
};
type State = ReturnType<typeof useOverlayTriggerState>;
type ResolvedProps = Props & {clearContexts?: React.Context<any>[]};
const GroupContext = createContext<React.RefObject<HTMLDivElement | null> | null>(null);
const ArrowContext = createContext<(ReturnType<typeof useOverlayPosition> & {
  ref: React.RefObject<HTMLDivElement | null>;
}) | null>(null);

const SECONDARY_TRIGGER_SELECTOR = [
  ".button--secondary",
  ".select--secondary",
  ".autocomplete--secondary",
  ".date-picker--secondary",
  ".date-range-picker--secondary",
  ".time-picker--secondary",
  ".input--secondary",
  ".input-group--secondary",
  ".date-input-group--secondary",
  ".color-input-group--secondary",
  ".search-field--secondary",
  ".surface--secondary",
  '[data-variant="secondary"]',
  '[data-trigger-variant="secondary"]',
].join(", ");

function isSecondaryTriggerElement(element: Element | null | undefined): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element.matches(SECONDARY_TRIGGER_SELECTOR) || Boolean(element.closest(SECONDARY_TRIGGER_SELECTOR))) {
    return true;
  }
  return Boolean(element.querySelector(SECONDARY_TRIGGER_SELECTOR));
}

const GHOST_TRIGGER_SELECTOR = [
  ".button--ghost", ".select--ghost", ".autocomplete--ghost", ".date-picker--ghost",
  ".date-range-picker--ghost", ".time-picker--ghost", ".input--ghost", ".input-group--ghost",
  ".date-input-group--ghost", ".color-input-group--ghost", ".search-field--ghost",
  '[data-variant="ghost"]', '[data-trigger-variant="ghost"]',
].join(", ");

function getTriggerVariant(element: Element | null | undefined): "ghost" | "secondary" | undefined {
  if (element instanceof HTMLElement && (element.matches(GHOST_TRIGGER_SELECTOR) ||
    element.closest(GHOST_TRIGGER_SELECTOR) || element.querySelector(GHOST_TRIGGER_SELECTOR))) return "ghost";
  return isSecondaryTriggerElement(element) ? "secondary" : undefined;
}

// Anchored overlays share one dismissal/position lifecycle. React Aria's
// usePopover couples non-modal mode to close-on-scroll and disables outside
// dismissal; compose its lower-level hooks to keep these policies independent.
export function AnchoredPopover(input: Props) {
  const {surfaceMotion, onMotionEntryReady, ...popoverInput} = input;
  const [props, ref] = useContextProps(popoverInput, input.ref ?? null, PopoverContext);
  const inheritedState = use(OverlayTriggerStateContext);
  const localState = useOverlayTriggerState(props);
  const state = props.isOpen != null || props.defaultOpen != null || !inheritedState
    ? localState : inheritedState;
  const hidden = useIsHidden();
  const hasCustomMotion = surfaceMotion === "droplet" || surfaceMotion === "subtle";
  const droplet = useDropletMotion({enabled: surfaceMotion === "droplet" && !hidden && !props.shouldSkipAnimation,
    isOpen: state.isOpen, surfaceRef: ref, triggerRef: props.triggerRef, onEntryReady: onMotionEntryReady});
  const popupMotion = usePopupMotion({enabled: surfaceMotion === "subtle" && !hidden && !props.shouldSkipAnimation,
    isOpen: state.isOpen, surfaceRef: ref, triggerRef: props.triggerRef, placement: props.placement, onEntryReady: onMotionEntryReady});
  // Custom JS motion owns presence. React Aria's CSS exit detector otherwise forces a
  // getAnimations() style flush and an extra render on every close.
  const exitAnimation = useExitAnimation(ref,
    hasCustomMotion || props.shouldSkipAnimation ? true : state.isOpen);
  const isExiting = props.isExiting || droplet.isExiting || popupMotion.isExiting || (!hasCustomMotion && !props.shouldSkipAnimation && exitAnimation);

  if (hidden) {
    return <>{typeof props.children === "function" ? props.children({
      trigger: props.trigger ?? null, placement: "bottom", isEntering: false,
      isExiting: false, defaultChildren: null,
    }) : props.children}</>;
  }
  // Explicit modal usage retains React Aria's scroll lock and focus isolation.
  if (props.isNonModal === false) {
    const resolveTargetRect = props.getTargetRect ?? getDynamicPressTargetRect;
    const modalTrigger = props.triggerRef?.current;
    const explicitTriggerVariant = (popoverInput as Record<string, unknown>)["data-trigger-variant"] as string | undefined;
    const modalTriggerVariant = explicitTriggerVariant ?? getTriggerVariant(modalTrigger);
    const modalInPlaceOffset = surfaceMotion === "droplet" && modalTrigger instanceof Element
      ? -(resolveTargetRect(modalTrigger)?.height ?? 0)
      : undefined;
    return <Popover {...popoverInput} data-trigger-variant={modalTriggerVariant} ref={ref} isExiting={!!isExiting}
      offset={props.offset ?? modalInPlaceOffset}
      shouldUpdatePosition={props.shouldUpdatePosition !== false}>
      {(values) => {
        const children = typeof props.children === "function" ? props.children(values) : props.children;
        return surfaceMotion === "droplet" ? <DropletContent contentRef={droplet.contentRef} onRefresh={droplet.refresh}>{children}</DropletContent> : children;
      }}
    </Popover>;
  }
  if (!state.isOpen && !isExiting) return null;
  return <AnchoredPopoverSurface {...props} popoverRef={ref} state={state} isExiting={!!isExiting}
    hasCustomMotion={hasCustomMotion}
    motionContentRef={surfaceMotion === "droplet" ? droplet.contentRef : undefined}
    onRefresh={surfaceMotion === "droplet" ? droplet.refresh : undefined}
    isHeightAnimatingRef={droplet.isHeightAnimatingRef} />;
}

// The surface animates its height and width around this fixed-size content layer.
function DropletContent({contentRef, onRefresh, children}: {
  contentRef: React.RefObject<HTMLDivElement | null>;
  onRefresh?: () => void;
  children: React.ReactNode;
}) {
  useLayoutEffect(() => {
    onRefresh?.();
  });
  return <div ref={contentRef} data-slot="droplet-content"
    style={{position: "relative", display: "flex", flexDirection: "column", flex: "1 1 auto", minWidth: 0, minHeight: 0}}>
    {children}
  </div>;
}

function AnchoredPopoverSurface({popoverRef, state, isExiting, hasCustomMotion, motionContentRef, onRefresh, isHeightAnimatingRef, ...props}: ResolvedProps & {
  popoverRef: React.RefObject<HTMLElement | null>;
  hasCustomMotion: boolean;
  motionContentRef?: React.RefObject<HTMLDivElement | null>;
  onRefresh?: () => void;
  isHeightAnimatingRef: React.RefObject<boolean>;
  state: State;
  isExiting: boolean;
}) {
  const parentGroup = use(GroupContext);
  const ownGroup = useRef<HTMLDivElement | null>(null);
  const isSubmenu = props.trigger === "SubmenuTrigger";
  const groupRef = isSubmenu && parentGroup ? parentGroup : ownGroup;
  const emptyTrigger = useRef<Element | null>(null);
  const triggerRef = props.triggerRef ?? emptyTrigger;
  // Opt-in scroll content supplies a native absolute containing block. A popup
  // portalled here scrolls/clips with its trigger, including while droplet freezes
  // geometry. Body portals must otherwise chase scrolling with JS coordinates.
  const scrollContent = !props.UNSTABLE_portalContainer && !isSubmenu
    ? triggerRef.current?.closest<HTMLElement>("[data-overlay-scroll-content]") ?? undefined
    : undefined;
  const arrowRef = useRef<HTMLDivElement | null>(null);
  const [triggerWidth, setTriggerWidth] = useState<string>();
  const shouldCloseOnInteractOutside = useCallback((target: Element) => {
    if (triggerRef.current?.contains(target)) return false;
    return props.shouldCloseOnInteractOutside?.(target) ?? true;
  }, [triggerRef, props.shouldCloseOnInteractOutside]);
  const {overlayProps} = useOverlay({
    isOpen: state.isOpen,
    onClose: state.close,
    isDismissable: true,
    shouldCloseOnBlur: true,
    isKeyboardDismissDisabled: props.isKeyboardDismissDisabled,
    shouldCloseOnInteractOutside,
  }, groupRef);
  const resolveTargetRect = props.getTargetRect ?? getDynamicPressTargetRect;
  const targetRect = motionContentRef && triggerRef.current instanceof Element
    ? resolveTargetRect(triggerRef.current)
    : null;
  const isHorizontalPlacement = typeof props.placement === "string" && /^(?:left|right|start|end)/.test(props.placement);
  const inPlaceOffset = targetRect
    ? -(isHorizontalPlacement ? targetRect.width : targetRect.height)
    : 0;
  const positionOverlayRef = React.useMemo<React.RefObject<Element | null>>(
    () => ({
      get current() {
        return isHeightAnimatingRef.current || isExiting ? null : popoverRef.current;
      },
    }),
    [popoverRef, isHeightAnimatingRef, isExiting],
  );
  const position = useOverlayPosition({
    ...props,
    containerPadding: props.containerPadding ?? (scrollContent ? 0 : 12),
    offset: props.offset ?? (motionContentRef ? inPlaceOffset : 8),
    shouldUpdatePosition: props.shouldUpdatePosition !== false,
    targetRef: triggerRef,
    overlayRef: positionOverlayRef,
    arrowRef,
    isOpen: state.isOpen,
    onClose: null,
    getTargetRect: resolveTargetRect,
  });
  const updatePositionRef = useRef(position.updatePosition);
  updatePositionRef.current = position.updatePosition;
  // Track ancestor scrolls without discarding selection or interrupting presses.
  useEffect(() => {
    if (!state.isOpen || props.shouldUpdatePosition === false || scrollContent) return;
    const ownerDocument = triggerRef.current?.ownerDocument;
    if (!ownerDocument) return;
    const onScroll = (event: Event) => {
      if (isHeightAnimatingRef.current) return;
      const target = event.target;
      if (target instanceof Node && triggerRef.current && target.contains(triggerRef.current)) {
        updatePositionRef.current();
      }
    };
    ownerDocument.addEventListener("scroll", onScroll, true);
    return () => ownerDocument.removeEventListener("scroll", onScroll, true);
  }, [state.isOpen, props.shouldUpdatePosition, triggerRef, isHeightAnimatingRef, scrollContent]);

  const disabledAnimationRef = useRef<HTMLElement | null>(null);
  const entryAnimation = useEnterAnimation(
    hasCustomMotion || props.shouldSkipAnimation ? disabledAnimationRef : popoverRef,
    !hasCustomMotion && !props.shouldSkipAnimation && !!position.placement,
  );
  const isEntering = props.isEntering || (!hasCustomMotion && !props.shouldSkipAnimation && entryAnimation);
  const renderProps = useRenderProps({
    ...props,
    defaultClassName: "react-aria-Popover",
    values: {trigger: props.trigger ?? null, placement: position.placement, isEntering: !!isEntering, isExiting},
  });
  const ownsTriggerWidth = Boolean((renderProps.style as Record<string, unknown>)?.["--trigger-width"]);
  const measureTrigger = useCallback(() => {
    if (!ownsTriggerWidth && triggerRef.current instanceof HTMLElement) {
      const nextWidth = `${triggerRef.current.offsetWidth}px`;
      setTriggerWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }
  }, [ownsTriggerWidth, triggerRef]);
  useLayoutEffect(measureTrigger, [measureTrigger]);
  useResizeObserver({ref: ownsTriggerWidth ? undefined : triggerRef, onResize: measureTrigger});
  const resolvedTriggerWidth = triggerWidth ?? (
    !ownsTriggerWidth && triggerRef.current instanceof HTMLElement
      ? `${triggerRef.current.offsetWidth}px`
      : undefined
  );
  const [isDialog, setDialog] = useState(false);
  useLayoutEffect(() => {
    const nextIsDialog = !popoverRef.current?.querySelector('[role="dialog"], [role="listbox"], [role="menu"]');
    setDialog((prev) => (prev === nextIsDialog ? prev : nextIsDialog));
  }, [props.trigger, popoverRef]);
  const explicitMaxHeight = renderProps.style?.maxHeight;
  useLayoutEffect(() => {
    if (!isHeightAnimatingRef.current && explicitMaxHeight != null && popoverRef.current) {
      popoverRef.current.style.maxHeight = typeof explicitMaxHeight === "number"
        ? `${explicitMaxHeight}px`
        : String(explicitMaxHeight);
    }
    onRefresh?.();
  });
  useEffect(() => {
    if (isDialog && popoverRef.current && !popoverRef.current.contains(document.activeElement)) {
      popoverRef.current.focus({preventScroll: true});
    }
  }, [isDialog, popoverRef]);
  // Restore focus to the trigger when closing while focus is still inside the popover
  // (e.g. Escape or keyboard selection), since non-modal overlays don't use FocusScope.
  useLayoutEffect(() => {
    const surface = popoverRef.current;
    const trigger = triggerRef.current;
    return () => {
      if (
        !motionContentRef &&
        surface &&
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        surface.contains(surface.ownerDocument.activeElement)
      ) {
        trigger.focus({preventScroll: true});
      }
    };
  }, [motionContentRef, popoverRef, triggerRef]);

  let children = renderProps.children;
  for (const Context of props.clearContexts ?? []) children = <Context value={null}>{children}</Context>;
  const explicitTriggerVariant = (props as Record<string, unknown>)["data-trigger-variant"] as string | undefined;
  const [detectedTriggerVariant, setDetectedTriggerVariant] = useState<string | undefined>(() =>
    getTriggerVariant(triggerRef.current),
  );
  useLayoutEffect(() => {
    const nextVariant = getTriggerVariant(triggerRef.current);
    setDetectedTriggerVariant((prev) => (prev === nextVariant ? prev : nextVariant));
  }, [triggerRef, state.isOpen]);
  const resolvedTriggerVariant = explicitTriggerVariant ?? detectedTriggerVariant ?? (
    getTriggerVariant(triggerRef.current)
  );
  const isGlassSurface = hasGlassSurfaceClassName(renderProps.className);
  const surfaceChildren = isGlassSurface ? (
    <div data-slot="glass-popover-scroll">
      <ArrowContext value={{...position, ref: arrowRef}}>{children}</ArrowContext>
    </div>
  ) : <ArrowContext value={{...position, ref: arrowRef}}>{children}</ArrowContext>;
  const origin = position.triggerAnchorPoint;
  const content = (
    <div
      {...mergeProps(filterDOMProps(props, {global: true}), overlayProps)}
      {...renderProps}
      ref={popoverRef as React.RefObject<HTMLDivElement | null>}
      role={isDialog ? "dialog" : undefined}
      tabIndex={isDialog ? -1 : undefined}
      aria-label={props["aria-label"]}
      aria-labelledby={props["aria-labelledby"]}
      slot={props.slot ?? undefined}
      style={{
        ...position.overlayProps.style,
        // The initial measurement must use the same containing block as the
        // settled popup; starting fixed here yields viewport coordinates that
        // are later added a second time by the local absolute container.
        ...(scrollContent ? {
          position: "absolute", boxSizing: "border-box", minWidth: "0px", maxWidth: "100%",
          ...(ownsTriggerWidth ? {width: "min(var(--trigger-width), 100%)"} : {}),
        } : {}),
        "--trigger-width": resolvedTriggerWidth,
        ...renderProps.style,
        "--trigger-anchor-point": origin ? `${origin.x}px ${origin.y}px` : undefined,
      } as React.CSSProperties}
      data-trigger={props.trigger}
      data-trigger-variant={resolvedTriggerVariant}
      data-placement={position.placement}
      data-entering={isEntering || undefined}
      data-exiting={isExiting || undefined}
    >
      {motionContentRef ? <DropletContent contentRef={motionContentRef}>{surfaceChildren}</DropletContent> : surfaceChildren}
      <GlassOutline isGlass={isGlassSurface} />
      <DismissButton onDismiss={state.close} />
    </div>
  );
  return (
    <Overlay isExiting={isExiting} portalContainer={props.UNSTABLE_portalContainer ?? scrollContent ?? (isSubmenu ? parentGroup?.current ?? undefined : undefined)}>
      {isSubmenu && parentGroup ? content : (
        <div ref={ownGroup} style={{display: "contents"}}>
          <GroupContext value={ownGroup}>{content}</GroupContext>
        </div>
      )}
    </Overlay>
  );
}

export function AnchoredPopoverArrow(props: React.ComponentPropsWithRef<typeof OverlayArrow>) {
  const position = use(ArrowContext);
  if (!position) return <OverlayArrow {...props} />;
  return <PositionedArrow {...props} position={position} />;
}

function PositionedArrow({position, ...props}: React.ComponentPropsWithRef<typeof OverlayArrow> & {
  position: NonNullable<React.ContextType<typeof ArrowContext>>;
}) {
  const rendered = useRenderProps({
    ...props, defaultClassName: "react-aria-OverlayArrow", values: {placement: position.placement},
  });
  return <div {...filterDOMProps(props, {global: true})} {...rendered} ref={mergeRefs(props.ref, position.ref)}
    style={{...position.arrowProps.style, ...rendered.style}} data-placement={position.placement} />;
}
