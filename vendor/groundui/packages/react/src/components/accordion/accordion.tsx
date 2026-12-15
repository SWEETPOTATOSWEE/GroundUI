"use client";

import type {Booleanish} from "../../utils/assertion";
import type {DOMRenderProps} from "../../utils/dom";
import type {AccordionVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";

import {accordionVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import {animate, useMotionValue, type AnimationPlaybackControls} from "motion/react";
import React, {createContext, use, useLayoutEffect, useRef} from "react";
import {Button} from "react-aria-components/Button";
import {
  Disclosure,
  Heading as DisclosureHeading,
  DisclosurePanel,
  DisclosureStateContext,
} from "react-aria-components/Disclosure";
import {DisclosureGroup} from "react-aria-components/DisclosureGroup";

import {useMediaQuery} from "../../hooks/use-media-query";
import {dataAttr} from "../../utils/assertion";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {GROUNDUI_MOTION_TOKENS} from "../../utils/motion-tokens";
import {IconChevronDown} from "../icons";
import {SurfaceContext} from "../surface";

export function useDisclosurePanelSpring(
  panelRef: React.RefObject<HTMLDivElement | null>,
  isExpanded: boolean,
) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const heightMotion = useMotionValue(0);
  const opacityMotion = useMotionValue(0);
  const isFirstRenderRef = useRef(true);
  const prevExpandedRef = useRef(isExpanded);
  const activeSessionRef = useRef(0);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      prevExpandedRef.current = isExpanded;
      if (isExpanded) {
        panel.removeAttribute("hidden");
        panel.style.height = "auto";
        panel.style.opacity = "1";
        heightMotion.jump(panel.scrollHeight);
        opacityMotion.jump(1);
      } else {
        panel.style.height = "0px";
        panel.style.opacity = "0";
        heightMotion.jump(0);
        opacityMotion.jump(0);
      }
      return;
    }

    if (prevExpandedRef.current === isExpanded) return;
    prevExpandedRef.current = isExpanded;

    const session = ++activeSessionRef.current;
    let heightControl: AnimationPlaybackControls | undefined;
    let opacityControl: AnimationPlaybackControls | undefined;
    let settling = false;

    // Keep panel unhidden while spring is active so React Aria's microtask doesn't collapse it early.
    panel.removeAttribute("hidden");
    const hiddenGuard = new MutationObserver(() => {
      if (!settling && session === activeSessionRef.current && panel.hasAttribute("hidden")) {
        panel.removeAttribute("hidden");
      }
    });
    hiddenGuard.observe(panel, {attributes: true, attributeFilter: ["hidden"]});
    queueMicrotask(() => {
      if (!settling && session === activeSessionRef.current && panel.hasAttribute("hidden")) {
        panel.removeAttribute("hidden");
      }
    });

    const measuredCurrentHeight = panel.getBoundingClientRect().height;
    const prevInlineHeight = panel.style.height;
    panel.style.height = "auto";
    const targetScrollHeight = panel.scrollHeight;
    panel.style.height = prevInlineHeight;

    if (reducedMotion) {
      settling = true;
      hiddenGuard.disconnect();
      delete panel.dataset["motionPhase"];
      if (isExpanded) {
        panel.removeAttribute("hidden");
        panel.style.height = "auto";
        panel.style.opacity = "1";
        heightMotion.jump(targetScrollHeight);
        opacityMotion.jump(1);
      } else {
        panel.style.height = "0px";
        panel.style.opacity = "0";
        panel.setAttribute("hidden", "until-found");
        heightMotion.jump(0);
        opacityMotion.jump(0);
      }
      return () => {
        hiddenGuard.disconnect();
      };
    }

    const startHeight = isExpanded
      ? (panel.dataset["motionPhase"] ? heightMotion.get() : Math.max(0, measuredCurrentHeight))
      : (panel.dataset["motionPhase"] ? heightMotion.get() : Math.max(measuredCurrentHeight, targetScrollHeight));
    const startOpacity = panel.dataset["motionPhase"]
      ? opacityMotion.get()
      : (isExpanded ? 0 : 1);

    heightMotion.jump(startHeight);
    opacityMotion.jump(startOpacity);

    const targetHeight = isExpanded ? targetScrollHeight : 0;
    const targetOpacity = isExpanded ? 1 : 0;
    const springConfig = isExpanded
      ? GROUNDUI_MOTION_TOKENS.spring.accordion.open
      : GROUNDUI_MOTION_TOKENS.spring.accordion.close;

    panel.dataset["motionPhase"] = isExpanded ? "entering" : "exiting";
    panel.style.overflow = "clip";
    panel.style.willChange = "height, opacity";
    panel.style.height = `${Math.max(0, startHeight)}px`;
    panel.style.opacity = `${Math.max(0, Math.min(1, startOpacity))}`;

    const unsubscribeHeight = heightMotion.on("change", (latest) => {
      if (session !== activeSessionRef.current) return;
      panel.style.height = `${Math.max(0, latest)}px`;
    });
    const unsubscribeOpacity = opacityMotion.on("change", (latest) => {
      if (session !== activeSessionRef.current) return;
      panel.style.opacity = `${Math.max(0, Math.min(1, latest))}`;
    });

    let heightDone = false;
    let opacityDone = false;
    const finish = () => {
      if (!heightDone || !opacityDone || session !== activeSessionRef.current) return;
      settling = true;
      hiddenGuard.disconnect();
      delete panel.dataset["motionPhase"];
      panel.style.removeProperty("will-change");
      panel.style.removeProperty("overflow");
      if (isExpanded) {
        panel.removeAttribute("hidden");
        panel.style.height = "auto";
        panel.style.opacity = "1";
      } else {
        panel.style.height = "0px";
        panel.style.opacity = "0";
        panel.setAttribute("hidden", "until-found");
      }
    };

    heightControl = animate(heightMotion, targetHeight, {
      ...springConfig,
      velocity: heightMotion.getVelocity(),
      onComplete: () => {
        heightDone = true;
        finish();
      },
    });
    opacityControl = animate(opacityMotion, targetOpacity, {
      ...springConfig,
      velocity: opacityMotion.getVelocity(),
      onComplete: () => {
        opacityDone = true;
        finish();
      },
    });

    return () => {
      settling = true;
      hiddenGuard.disconnect();
      heightControl?.stop();
      opacityControl?.stop();
      unsubscribeHeight();
      unsubscribeOpacity();
    };
  }, [isExpanded, reducedMotion, panelRef, heightMotion, opacityMotion]);
}

export function useDisclosureIndicatorSpring(
  indicatorRef: React.RefObject<Element | null>,
  isExpanded: boolean,
) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const rotateMotion = useMotionValue(isExpanded ? -180 : 0);
  const isFirstRenderRef = useRef(true);

  useLayoutEffect(() => {
    const el = indicatorRef.current;
    if (!(el instanceof HTMLElement || el instanceof SVGElement)) return;
    const targetRotate = isExpanded ? -180 : 0;

    if (isFirstRenderRef.current || reducedMotion) {
      isFirstRenderRef.current = false;
      rotateMotion.jump(targetRotate);
      el.style.removeProperty("rotate");
      return;
    }

    const unsubscribe = rotateMotion.on("change", (latest) => {
      el.style.rotate = `${Number(latest.toFixed(2))}deg`;
    });
    const control = animate(rotateMotion, targetRotate, {
      ...GROUNDUI_MOTION_TOKENS.spring.accordion.indicator,
      velocity: rotateMotion.getVelocity(),
      onComplete: () => {
        el.style.removeProperty("rotate");
      },
    });

    return () => {
      control.stop();
      unsubscribe();
    };
  }, [isExpanded, reducedMotion, indicatorRef, rotateMotion]);
}

const AccordionContext = createContext<{
  slots?: ReturnType<typeof accordionVariants>;
  hideSeparator?: boolean;
}>({});

const DEFAULT_SURFACE_CONTEXT = {variant: "default" as const};

/* -------------------------------------------------------------------------------------------------
 * Accordion Root
 * -----------------------------------------------------------------------------------------------*/
interface AccordionRootProps
  extends ComponentPropsWithRef<typeof DisclosureGroup>, AccordionVariants {
  hideSeparator?: boolean;
}

const AccordionRoot = ({
  children,
  className,
  hideSeparator = false,
  variant,
  ...props
}: AccordionRootProps) => {
  const slots = React.useMemo(() => accordionVariants({variant}), [variant]);

  const content = (
    <DisclosureGroup
      className={composeTwRenderProps(className, slots.base())}
      data-slot="accordion"
      {...props}
    >
      {(values) => <>{typeof children === "function" ? children(values) : children}</>}
    </DisclosureGroup>
  );
  const contextValue = React.useMemo(() => ({slots, hideSeparator}), [slots, hideSeparator]);

  return (
    <AccordionContext value={contextValue}>
      {variant === "surface" ? (
        // Allows inner components to apply "on-surface" colors for proper contrast
        <SurfaceContext value={DEFAULT_SURFACE_CONTEXT}>{content}</SurfaceContext>
      ) : (
        content
      )}
    </AccordionContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AccordionItem
 * -----------------------------------------------------------------------------------------------*/
interface AccordionItemProps extends ComponentPropsWithRef<typeof Disclosure> {}

const AccordionItem = ({className, ...props}: AccordionItemProps) => {
  const {hideSeparator, slots} = use(AccordionContext);

  return (
    <Disclosure
      className={composeTwRenderProps(className, slots?.item())}
      data-hide-separator={hideSeparator ? "true" : undefined}
      data-slot="accordion-item"
      {...props}
    >
      {props.children}
    </Disclosure>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AccordionIndicator
 * -----------------------------------------------------------------------------------------------*/
interface AccordionIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "svg",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const AccordionIndicator = <E extends keyof React.JSX.IntrinsicElements = "svg">({
  children,
  className,
  ...props
}: AccordionIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof AccordionIndicatorProps<E>>) => {
  const {slots} = use(AccordionContext);
  const {isExpanded} = use(DisclosureStateContext)!;
  const indicatorRef = useRef<Element | null>(null);

  useDisclosureIndicatorSpring(indicatorRef, isExpanded);

  if (children && React.isValidElement(children)) {
    return React.cloneElement(
      children as React.ReactElement<{
        className?: string;
        "data-slot"?: "accordion-indicator";
        "data-expanded"?: Booleanish;
        ref?: React.Ref<Element>;
      }>,
      {
        ...(props as any),
        ref: mergeRefs(indicatorRef, (props as any).ref),
        "data-expanded": dataAttr(isExpanded),
        className: composeSlotClassName(slots?.indicator, className),
        "data-slot": "accordion-indicator",
      },
    );
  }

  return (
    <IconChevronDown
      ref={mergeRefs(indicatorRef, (props as any).ref)}
      className={composeSlotClassName(slots?.indicator, className)}
      data-expanded={dataAttr(isExpanded)}
      data-slot="accordion-indicator"
      {...(props as any)}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * AccordionHeading
 * -----------------------------------------------------------------------------------------------*/
interface AccordionHeadingProps extends ComponentPropsWithRef<typeof DisclosureHeading> {
  className?: string;
}

const AccordionHeading = ({className, ...props}: AccordionHeadingProps) => {
  const {slots} = use(AccordionContext);

  return (
    <DisclosureHeading
      className={composeSlotClassName(slots?.heading, className)}
      data-slot="accordion-heading"
      {...props}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * AccordionTrigger
 * -----------------------------------------------------------------------------------------------*/
interface AccordionTriggerProps extends ComponentPropsWithRef<typeof Button> {}

const AccordionTrigger = ({className, ...props}: AccordionTriggerProps) => {
  const {slots} = use(AccordionContext);

  return (
    <Button
      className={composeTwRenderProps(className, slots?.trigger())}
      data-slot="accordion-trigger"
      slot="trigger"
      {...props}
    >
      {(values) => (
        <>{typeof props.children === "function" ? props.children(values) : props.children}</>
      )}
    </Button>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AccordionBody
 * -----------------------------------------------------------------------------------------------*/
interface AccordionBodyProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const AccordionBody = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  ...props
}: AccordionBodyProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof AccordionBodyProps<E>>) => {
  const {slots} = use(AccordionContext);

  return (
    <dom.div className={slots?.body({})} data-slot="accordion-body" {...(props as any)}>
      <div className={composeSlotClassName(slots?.bodyInner, className)}>{children}</div>
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AccordionPanel
 * -----------------------------------------------------------------------------------------------*/
interface AccordionPanelProps extends ComponentPropsWithRef<typeof DisclosurePanel> {}

const AccordionPanel = ({children, className, ref, ...props}: AccordionPanelProps) => {
  const {slots} = use(AccordionContext);
  const {isExpanded} = use(DisclosureStateContext)!;
  const panelRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = React.useMemo(() => mergeRefs(panelRef, ref), [ref]);

  useDisclosurePanelSpring(panelRef, isExpanded);

  return (
    <DisclosurePanel
      ref={mergedRef}
      className={composeTwRenderProps(className, slots?.panel())}
      data-expanded={dataAttr(isExpanded)}
      data-slot="accordion-panel"
      {...props}
    >
      {children}
    </DisclosurePanel>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  AccordionRoot,
  AccordionItem,
  AccordionTrigger,
  AccordionPanel,
  AccordionIndicator,
  AccordionBody,
  AccordionHeading,
};

export type {
  AccordionRootProps,
  AccordionItemProps,
  AccordionTriggerProps,
  AccordionPanelProps,
  AccordionIndicatorProps,
  AccordionBodyProps,
  AccordionHeadingProps,
};
