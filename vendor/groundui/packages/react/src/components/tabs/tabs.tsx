"use client";

import type {DOMRenderProps} from "../../utils/dom";
import type {TabsVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";

import {mergeRefs} from "@react-aria/utils";
import {tabsVariants} from "@groundui/styles";
import {animate, useMotionValue, type AnimationPlaybackControls} from "motion/react";
import React, {createContext, use, useCallback, useLayoutEffect, useRef} from "react";
import {
  SelectionIndicator as SelectionIndicatorPrimitive,
  SelectionIndicatorContext,
} from "react-aria-components/SelectionIndicator";
import {
  TabList as TabListPrimitive,
  TabPanel as TabPanelPrimitive,
  Tab as TabPrimitive,
  Tabs as TabsPrimitive,
} from "react-aria-components/Tabs";

import {useMediaQuery} from "../../hooks/use-media-query";
import {createCollectionSlot} from "../../utils";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {GlassOutline, getGlassSurfaceClassName, isGlassVariant} from "../../utils/glass-field";
import {GROUNDUI_MOTION_TOKENS} from "../../utils/motion-tokens";
import {IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp} from "../icons";
import {ScrollShadow} from "../scroll-shadow";

type IndicatorMotionState = {
  lastRect: {left: number; top: number; width: number; height: number} | null;
  velocity: {x: number; y: number; width: number; height: number};
};

/* -------------------------------------------------------------------------------------------------
 * Tabs Context
 * -----------------------------------------------------------------------------------------------*/
type TabsContext = {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  indicatorMotionRef?: React.RefObject<IndicatorMotionState>;
  isCollapsed?: boolean;
  listRef?: React.RefObject<HTMLDivElement | null>;
  noScroll?: boolean;
  orientation?: "horizontal" | "vertical";
  setIsCollapsed?: (collapsed: boolean) => void;
  slots?: ReturnType<typeof tabsVariants>;
  variant?: TabsVariants["variant"];
};

const TabsContext = createContext<TabsContext>({});

/* -------------------------------------------------------------------------------------------------
 * Tabs Collection Slot
 * -----------------------------------------------------------------------------------------------*/
type ListContainerInjectedProps = {
  className?: string;
  render?: DOMRenderProps<"div", undefined>["render"];
} & Record<string, unknown>;

const listContainerSlot = createCollectionSlot<ListContainerInjectedProps>("tabs.listContainer");

/* -------------------------------------------------------------------------------------------------
 * Tabs Root
 * -----------------------------------------------------------------------------------------------*/
interface TabsRootProps extends ComponentPropsWithRef<typeof TabsPrimitive>, TabsVariants {
  children: React.ReactNode;
  className?: string;
  /**
   * When true, horizontal scrolling is disabled within a bounded container range.
   * If container space is insufficient, non-active tabs automatically collapse to
   * show only their icons, while the active tab remains expanded.
   * Note: An icon is required for tabs in this mode.
   */
  noScroll?: boolean;
}

const TabsRoot = ({
  align,
  children,
  className,
  noScroll = false,
  orientation = "horizontal",
  variant,
  ...props
}: TabsRootProps) => {
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const indicatorMotionRef = useRef<IndicatorMotionState>({
    lastRect: null,
    velocity: {x: 0, y: 0, width: 0, height: 0},
  });

  const slots = React.useMemo(
    () => tabsVariants({align, noScroll, variant}),
    [align, noScroll, variant],
  );
  const contextValue = React.useMemo(
    () => ({
      containerRef,
      indicatorMotionRef,
      isCollapsed,
      listRef,
      noScroll,
      orientation,
      setIsCollapsed,
      slots,
      variant,
    }),
    [isCollapsed, noScroll, orientation, slots, variant],
  );

  return (
    <TabsContext value={contextValue}>
      <TabsPrimitive
        {...props}
        className={composeTwRenderProps(className, slots.base())}
        data-collapsed={noScroll && isCollapsed ? "true" : undefined}
        data-no-scroll={noScroll ? "true" : undefined}
        data-slot="tabs"
        orientation={orientation}
      >
        {children}
      </TabsPrimitive>
    </TabsContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Tabs List Container
 * -----------------------------------------------------------------------------------------------*/
interface TabListContainerProps<
  E extends keyof React.JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const TabListContainer = <E extends keyof React.JSX.IntrinsicElements = "div">({
  children,
  className,
  render,
  ...containerProps
}: TabListContainerProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof TabListContainerProps<E>>) => {
  return (
    <listContainerSlot.Injector
      {...({...containerProps, className, render} as ListContainerInjectedProps)}
    >
      {children}
    </listContainerSlot.Injector>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Tabs List
 * -----------------------------------------------------------------------------------------------*/
interface TabListProps extends ComponentPropsWithRef<typeof TabListPrimitive<object>> {
  children: React.ReactNode;
  className?: string;
}

const TabList = ({children, className, ...props}: TabListProps) => {
  const {
    containerRef: contextContainerRef,
    isCollapsed = false,
    listRef: contextListRef,
    noScroll = false,
    orientation = "horizontal",
    setIsCollapsed,
    slots,
    variant = "primary",
  } = use(TabsContext);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const localContainerRef = useRef<HTMLDivElement | null>(null);
  const localListRef = useRef<HTMLDivElement | null>(null);
  const activeContainerRef = contextContainerRef || localContainerRef;
  const activeListRef = contextListRef || localListRef;

  const isVertical = orientation === "vertical";
  const isGlass = isGlassVariant(variant);
  const glassSurfaceClass = getGlassSurfaceClassName(variant);

  const [listContainerProps, restProps] = listContainerSlot.useSlot(props);
  const forwardedContainerRef = listContainerProps?.["ref"] as React.Ref<HTMLDivElement> | undefined;
  const surfaceRef = React.useMemo(
    () => mergeRefs(activeContainerRef, forwardedContainerRef),
    [activeContainerRef, forwardedContainerRef],
  );

  const scrollBy = useCallback(
    (direction: 1 | -1) => {
      const el = scrollerRef.current;

      if (!el) return;
      const size = isVertical ? el.clientHeight : el.clientWidth;
      const scrollSize = isVertical ? el.scrollHeight : el.scrollWidth;
      const maxScroll = Math.max(0, scrollSize - size);

      // In RTL, the horizontal scroll range runs from 0 (start, on the right) to negative,
      // so the delta sign must be flipped for `scrollLeft` to move toward the intended edge.
      const isRTL = !isVertical && getComputedStyle(el).direction === "rtl";
      const delta = direction * size * 0.8 * (isRTL ? -1 : 1);
      const current = isVertical ? el.scrollTop : el.scrollLeft;

      // Clamp the target to the scrollable range so a press near the edge lands
      // flush on it instead of requesting a position past the content, which can
      // cut the smooth scroll short of the edge (e.g. iOS Safari) or leave the
      // strip visually stranded. RTL ranges run [-maxScroll, 0].
      const next = Math.min(
        isRTL ? 0 : maxScroll,
        Math.max(isRTL ? -maxScroll : 0, current + delta),
      );

      if (next === current) return;

      el.scrollTo({
        behavior: "instant",
        [isVertical ? "top" : "left"]: next,
      });
    },
    [isVertical],
  );

  // Responsive collapse measurement for noScroll mode
  React.useEffect(() => {
    if (!noScroll || isVertical) return;

    const container = activeContainerRef.current;
    const list = activeListRef.current;
    if (!container || !list) return;

    const evaluateSpace = () => {
      const available = container.clientWidth;
      if (available === 0) return;

      const tabElements = list.querySelectorAll<HTMLElement>('[data-slot="tabs-tab"]');
      if (tabElements.length === 0) return;

      let requiredWidth = 0;
      tabElements.forEach((tab) => {
        const icon = tab.querySelector<HTMLElement>('.tabs__tab-icon, svg');
        const label = tab.querySelector<HTMLElement>(
          '.tabs__tab-label, span:not(.tabs__indicator):not([data-slot="tabs-indicator"])',
        );
        const iconW = icon ? icon.offsetWidth || 16 : 0;
        const labelW = label ? label.scrollWidth : 0;
        requiredWidth += iconW + labelW + 28;
      });
      requiredWidth += 12;

      setIsCollapsed?.(available < requiredWidth);
    };

    evaluateSpace();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        evaluateSpace();
      });
      ro.observe(container);
      return () => ro.disconnect();
    }
  }, [activeContainerRef, activeListRef, noScroll, isVertical, setIsCollapsed, children]);

  // Without ListContainer, stay a thin RAC TabList
  if (!listContainerProps) {
    return (
      <TabListPrimitive
        {...restProps}
        ref={(node) => {
          (activeListRef as any).current = node;
        }}
        className={composeTwRenderProps(className, slots?.tabList())}
        data-collapsed={noScroll && isCollapsed ? "true" : undefined}
        data-no-scroll={noScroll ? "true" : undefined}
        data-slot="tabs-list"
      >
        {children}
      </TabListPrimitive>
    );
  }

  const {
    className: containerClassName,
    render: containerRender,
    ...containerRest
  } = listContainerProps;

  // In noScroll mode, render a clean non-scrolling wrapper without ScrollShadow or scroll chevrons
  if (noScroll) {
    return (
      <TabListPrimitive
        {...restProps}
        className={composeTwRenderProps(className, slots?.tabList())}
        data-collapsed={isCollapsed ? "true" : undefined}
        data-no-scroll="true"
        data-slot="tabs-list"
        render={(renderProps) => {
          const {
            children: listChildren,
            className: listClassName,
            ref: listRef,
            ...listRest
          } = renderProps as typeof renderProps & {
            ref?: React.Ref<HTMLDivElement>;
          };

          return (
            <dom.div
              className={composeSlotClassName(slots?.tabListContainer, [containerClassName, glassSurfaceClass || undefined].filter(Boolean).join(" "))}
              data-collapsed={isCollapsed ? "true" : undefined}
              data-no-scroll="true"
              data-slot="tabs-list-container"
              render={containerRender as DOMRenderProps<"div", undefined>["render"]}
              {...(containerRest as React.HTMLAttributes<HTMLDivElement>)}
              ref={surfaceRef}
            >
              <div
                {...listRest}
                ref={(node) => {
                  (activeListRef as any).current = node;
                  if (typeof listRef === "function") listRef(node);
                  else if (listRef) (listRef as any).current = node;
                }}
                className={listClassName}
              >
                {listChildren}
              </div>
              <GlassOutline isGlass={isGlass} />
            </dom.div>
          );
        }}
      >
        {children}
      </TabListPrimitive>
    );
  }

  return (
    <TabListPrimitive
      {...restProps}
      className={composeTwRenderProps(className, slots?.tabList())}
      data-slot="tabs-list"
      render={(renderProps) => {
        const {
          children: listChildren,
          className: listClassName,
          ref: listRef,
          ...listRest
        } = renderProps as typeof renderProps & {
          ref?: React.Ref<HTMLDivElement>;
        };

        return (
          <dom.div
            className={composeSlotClassName(slots?.tabListContainer, [containerClassName, glassSurfaceClass || undefined].filter(Boolean).join(" "))}
            data-slot="tabs-list-container"
            render={containerRender as DOMRenderProps<"div", undefined>["render"]}
            {...(containerRest as React.HTMLAttributes<HTMLDivElement>)}
            ref={surfaceRef}
          >
            <ScrollShadow
              ref={scrollerRef}
              hideScrollBar
              className={composeSlotClassName(slots?.scroller)}
              orientation={orientation}
              size={64}
            >
              <div {...listRest} ref={listRef} className={listClassName}>
                {listChildren}
              </div>
            </ScrollShadow>

            <button
              aria-label={isVertical ? "Scroll tabs up" : "Scroll tabs left"}
              className={composeSlotClassName(slots?.scrollPrev)}
              tabIndex={-1}
              type="button"
              onClick={() => scrollBy(-1)}
            >
              {isVertical ? <IconChevronUp /> : <IconChevronLeft />}
            </button>

            <button
              aria-label={isVertical ? "Scroll tabs down" : "Scroll tabs right"}
              className={composeSlotClassName(slots?.scrollNext)}
              tabIndex={-1}
              type="button"
              onClick={() => scrollBy(1)}
            >
              {isVertical ? <IconChevronDown /> : <IconChevronRight />}
            </button>
            <GlassOutline isGlass={isGlass} />
          </dom.div>
        );
      }}
    >
      {children}
    </TabListPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Tab
 * -----------------------------------------------------------------------------------------------*/
interface TabProps extends ComponentPropsWithRef<typeof TabPrimitive> {
  className?: string;
  /**
   * Optional icon to render inside the tab.
   * In `noScroll` mode, an icon is required because inactive tabs collapse to show only the icon.
   */
  icon?: ReactNode;
}

const Tab = ({children, className, icon, ...props}: TabProps) => {
  const {isCollapsed, noScroll, slots, variant} = use(TabsContext);
  const isGlass = isGlassVariant(variant);

  const renderContent = (renderProps?: any) => {
    const resolvedChildren = typeof children === "function" ? children(renderProps) : children;
    const childArray = React.Children.toArray(resolvedChildren);
    const indicators: ReactNode[] = [];
    const nonIndicators: ReactNode[] = [];

    childArray.forEach((child) => {
      if (
        React.isValidElement(child) &&
        ((child.type as any)?.displayName === "TabIndicator" ||
          child.type === TabIndicator ||
          (child.props as any)?.["data-slot"] === "tabs-indicator")
      ) {
        indicators.push(child);
      } else {
        nonIndicators.push(child);
      }
    });

    const content = icon ? (
      <>
        <span className={composeSlotClassName(slots?.tabIcon, "tabs__tab-icon")}>
          {icon}
        </span>
        <span className={composeSlotClassName(slots?.tabLabel, "tabs__tab-label")}>
          {nonIndicators}
        </span>
      </>
    ) : isGlass ? (
      <span className={composeSlotClassName(slots?.tabLabel, "tabs__tab-label")}>
        {nonIndicators}
      </span>
    ) : nonIndicators;

    if (isGlass) {
      return (
        <>
          <span className="tabs__tab-content">
            {content}
          </span>
          {indicators}
        </>
      );
    }

    if (!icon) return resolvedChildren;

    return (
      <>
        {content}
        {indicators}
      </>
    );
  };

  return (
    <TabPrimitive
      {...props}
      className={composeTwRenderProps(className, slots?.tab())}
      data-collapsed={noScroll && isCollapsed ? "true" : undefined}
      data-slot="tabs-tab"
    >
      {(renderProps) => renderContent(renderProps)}
    </TabPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Tab Indicator
 * -----------------------------------------------------------------------------------------------*/
interface TabIndicatorProps extends ComponentPropsWithRef<typeof SelectionIndicatorPrimitive> {
  className?: string;
}

const TabIndicator = ({className, ref, ...props}: TabIndicatorProps) => {
  const {indicatorMotionRef, isCollapsed, slots} = use(TabsContext);
  const selectionContext = use(SelectionIndicatorContext);
  const isSelected = Boolean((selectionContext as any)?.isSelected);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const mergedRef = React.useMemo(() => mergeRefs(indicatorRef, ref as any), [ref]);
  const xMotion = useMotionValue(0);
  const yMotion = useMotionValue(0);
  const wMotion = useMotionValue(0);
  const hMotion = useMotionValue(0);

  useLayoutEffect(() => {
    const el = indicatorRef.current;
    const motionState = indicatorMotionRef?.current;
    if (!el || !isSelected || !motionState) return;

    const listEl = el.closest<HTMLElement>('[data-slot="tabs-list"]') ?? el.parentElement;
    if (!listEl) return;

    const measureTarget = () => {
      const prevTransform = el.style.transform;
      const prevWidth = el.style.width;
      const prevHeight = el.style.height;
      const hasInlineOverrides = Boolean(prevTransform || prevWidth || prevHeight);
      if (hasInlineOverrides) {
        el.style.transform = "";
        el.style.width = "";
        el.style.height = "";
      }
      const listRect = listEl.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      if (hasInlineOverrides) {
        el.style.transform = prevTransform;
        el.style.width = prevWidth;
        el.style.height = prevHeight;
      }
      return {
        left: elRect.left - listRect.left,
        top: elRect.top - listRect.top,
        width: elRect.width,
        height: elRect.height,
      };
    };

    const targetRect = measureTarget();
    const prevRect = motionState.lastRect;

    if (!prevRect || reducedMotion) {
      motionState.lastRect = targetRect;
      motionState.velocity = {x: 0, y: 0, width: 0, height: 0};
      el.style.removeProperty("transform");
      el.style.removeProperty("transform-origin");
      el.style.removeProperty("width");
      el.style.removeProperty("height");
      delete el.dataset["motionPhase"];
      return;
    }

    const startX = prevRect.left - targetRect.left;
    const startY = prevRect.top - targetRect.top;
    const startW = prevRect.width;
    const startH = prevRect.height;

    const hasDelta =
      Math.abs(startX) > 0.5 ||
      Math.abs(startY) > 0.5 ||
      Math.abs(startW - targetRect.width) > 0.5 ||
      Math.abs(startH - targetRect.height) > 0.5;

    if (!hasDelta) {
      motionState.lastRect = targetRect;
      delete el.dataset["motionPhase"];
      return;
    }

    xMotion.jump(startX);
    yMotion.jump(startY);
    wMotion.jump(startW);
    hMotion.jump(startH);

    el.dataset["motionPhase"] = "entering";
    el.style.transformOrigin = "0 0";
    el.style.willChange = "transform, width, height";

    let lastTransform = "";
    let lastWidth = "";
    let lastHeight = "";

    const paint = () => {
      const x = xMotion.get();
      const y = yMotion.get();
      const w = wMotion.get();
      const h = hMotion.get();
      const nextTransform = `translate3d(${Number(x.toFixed(2))}px, ${Number(y.toFixed(2))}px, 0px)`;
      const nextWidth = `${Number(Math.max(0, w).toFixed(2))}px`;
      const nextHeight = `${Number(Math.max(0, h).toFixed(2))}px`;
      if (nextTransform !== lastTransform) {
        lastTransform = nextTransform;
        el.style.transform = nextTransform;
      }
      if (nextWidth !== lastWidth) {
        lastWidth = nextWidth;
        el.style.width = nextWidth;
      }
      if (nextHeight !== lastHeight) {
        lastHeight = nextHeight;
        el.style.height = nextHeight;
      }
      motionState.lastRect = {
        left: targetRect.left + x,
        top: targetRect.top + y,
        width: w,
        height: h,
      };
      motionState.velocity = {
        x: xMotion.getVelocity(),
        y: yMotion.getVelocity(),
        width: wMotion.getVelocity(),
        height: hMotion.getVelocity(),
      };
    };

    paint();

    const unsubX = xMotion.on("change", paint);
    const unsubY = yMotion.on("change", paint);
    const unsubW = wMotion.on("change", paint);
    const unsubH = hMotion.on("change", paint);

    const spring = GROUNDUI_MOTION_TOKENS.spring.tabsIndicator;
    let xDone = Math.abs(startX) <= 0.5;
    let yDone = Math.abs(startY) <= 0.5;
    let wDone = Math.abs(startW - targetRect.width) <= 0.5;
    let hDone = Math.abs(startH - targetRect.height) <= 0.5;

    const trySettle = () => {
      if (!xDone || !yDone || !wDone || !hDone) return;
      el.style.removeProperty("transform");
      el.style.removeProperty("transform-origin");
      el.style.removeProperty("width");
      el.style.removeProperty("height");
      el.style.removeProperty("will-change");
      delete el.dataset["motionPhase"];
      motionState.lastRect = targetRect;
      motionState.velocity = {x: 0, y: 0, width: 0, height: 0};
    };

    const xControl: AnimationPlaybackControls | undefined = !xDone
      ? animate(xMotion, 0, {
          ...spring,
          velocity: motionState.velocity.x,
          onComplete: () => {
            xDone = true;
            trySettle();
          },
        })
      : undefined;
    const yControl: AnimationPlaybackControls | undefined = !yDone
      ? animate(yMotion, 0, {
          ...spring,
          velocity: motionState.velocity.y,
          onComplete: () => {
            yDone = true;
            trySettle();
          },
        })
      : undefined;
    const wControl: AnimationPlaybackControls | undefined = !wDone
      ? animate(wMotion, targetRect.width, {
          ...spring,
          velocity: motionState.velocity.width,
          onComplete: () => {
            wDone = true;
            trySettle();
          },
        })
      : undefined;
    const hControl: AnimationPlaybackControls | undefined = !hDone
      ? animate(hMotion, targetRect.height, {
          ...spring,
          velocity: motionState.velocity.height,
          onComplete: () => {
            hDone = true;
            trySettle();
          },
        })
      : undefined;

    return () => {
      xControl?.stop();
      yControl?.stop();
      wControl?.stop();
      hControl?.stop();
      unsubX();
      unsubY();
      unsubW();
      unsubH();
      delete el.dataset["motionPhase"];
    };
  }, [
    isSelected,
    isCollapsed,
    reducedMotion,
    indicatorMotionRef,
    xMotion,
    yMotion,
    wMotion,
    hMotion,
  ]);

  if (!isSelected) return null;

  return (
    <dom.span
      ref={mergedRef}
      aria-hidden="true"
      className={composeSlotClassName(slots?.tabIndicator, className)}
      data-slot="tabs-indicator"
      {...(props as any)}
    />
  );
};

TabIndicator.displayName = "TabIndicator";

/* -------------------------------------------------------------------------------------------------
 * Tab Panel
 * -----------------------------------------------------------------------------------------------*/
interface TabPanelProps extends Omit<ComponentPropsWithRef<typeof TabPanelPrimitive>, "children"> {
  children: React.ReactNode;
  className?: string;
}

const TabPanel = ({children, className, ...props}: TabPanelProps) => {
  const {slots} = use(TabsContext);

  return (
    <TabPanelPrimitive
      {...props}
      className={composeTwRenderProps(className, slots?.tabPanel())}
      data-slot="tabs-panel"
    >
      {children}
    </TabPanelPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Tab Separator
 * -----------------------------------------------------------------------------------------------*/
interface TabSeparatorProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  className?: string;
}

const TabSeparator = <E extends keyof React.JSX.IntrinsicElements = "span">({
  className,
  ...props
}: TabSeparatorProps<E> & Omit<React.JSX.IntrinsicElements[E], keyof TabSeparatorProps<E>>) => {
  const {slots} = use(TabsContext);

  return (
    <dom.span
      aria-hidden="true"
      className={composeSlotClassName(slots?.separator, className)}
      data-slot="tabs-separator"
      {...(props as any)}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {TabsRoot, TabListContainer, TabList, Tab, TabIndicator, TabPanel, TabSeparator};

export type {
  TabsRootProps,
  TabListContainerProps,
  TabListProps,
  TabProps,
  TabIndicatorProps,
  TabPanelProps,
  TabSeparatorProps,
};
