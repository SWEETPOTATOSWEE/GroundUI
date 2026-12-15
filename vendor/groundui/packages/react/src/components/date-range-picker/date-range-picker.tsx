"use client";

import {AnchoredPopover as PopoverPrimitive} from "../../utils/anchored-popover";

import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {DateRangePickerVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";
import type {DateValue} from "react-aria-components/Calendar";

import {dateRangePickerVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {createContext, use, useEffect, useRef} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {
  DateRangePicker as DateRangePickerPrimitive,
} from "react-aria-components/DateRangePicker";

import {dataAttr} from "../../utils/assertion";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {DynamicPressFieldContext, DynamicPressGroupContext, type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {FieldSurfaceContext, GlassOutline, getGlassFieldClassName, getGlassSurfaceClassName, isGlassVariant} from "../../utils/glass-field";
import {SELECT_POPOVER_SURFACE_MOTION} from "../../utils/select-popover-anchor";
import {IconCalendar} from "../icons";
import {SurfaceContext} from "../surface";

/* -------------------------------------------------------------------------------------------------
 * DateRangePicker Context
 * -----------------------------------------------------------------------------------------------*/
type DateRangePickerContext = {
  slots?: ReturnType<typeof dateRangePickerVariants>;
  isGlass?: boolean;
  variant?: DateRangePickerVariants["variant"];
  dynamicPress?: DynamicPressMode;
  isDisabled?: boolean;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
};

const DateRangePickerContext = createContext<DateRangePickerContext>({
  triggerRef: {current: null},
});

/* -------------------------------------------------------------------------------------------------
 * DateRangePicker Root
 * -----------------------------------------------------------------------------------------------*/
interface DateRangePickerRootProps<T extends DateValue>
  extends ComponentPropsWithRef<typeof DateRangePickerPrimitive<T>>, DateRangePickerVariants {
  dynamicPress?: DynamicPressMode;
}

const DateRangePickerRoot = <T extends DateValue>({
  children,
  className,
  dynamicPress,
  onOpenChange,
  variant,
  ...props
}: DateRangePickerRootProps<T>) => {
  const slots = React.useMemo(() => dateRangePickerVariants({variant}), [variant]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldRestoreFocusToTriggerRef = useRef(false);
  const cleanupKeyDownRef = useRef<(() => void) | null>(null);

  const syncKeyDownListener = React.useCallback((open: boolean) => {
    cleanupKeyDownRef.current?.();
    cleanupKeyDownRef.current = null;
    if (!open || typeof window === "undefined") return;

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey && !event.altKey) {
        shouldRestoreFocusToTriggerRef.current = true;
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown, true);
    cleanupKeyDownRef.current = () => {
      window.removeEventListener("keydown", handleGlobalKeyDown, true);
    };
  }, []);

  useEffect(() => () => cleanupKeyDownRef.current?.(), []);

  const handleOpenChange = React.useCallback((nextIsOpen: boolean) => {
    syncKeyDownListener(nextIsOpen);

    if (!nextIsOpen && shouldRestoreFocusToTriggerRef.current) {
      window.requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }

    shouldRestoreFocusToTriggerRef.current = false;
    onOpenChange?.(nextIsOpen);
  }, [onOpenChange, syncKeyDownListener]);

  const isGlass = isGlassVariant(variant);
  const resolvedDynamicPress = dynamicPress ?? (isGlass ? "no-hover" : undefined);
  const contextValue = React.useMemo(() => ({slots, triggerRef, isGlass, variant, dynamicPress: resolvedDynamicPress, isDisabled: props.isDisabled}), [slots, triggerRef, isGlass, variant, resolvedDynamicPress, props.isDisabled]);

  return (
    <DateRangePickerContext value={contextValue}>
      <DateRangePickerPrimitive
        data-required={dataAttr(props.isRequired)}
        data-slot="date-range-picker"
        {...props}
        className={composeTwRenderProps(className, slots?.base())}
        onOpenChange={handleOpenChange}
      >
        {(values) => (
          <DynamicPressFieldContext value={resolvedDynamicPress}>
            <NestedFieldAppearanceContext value={{variant: variant ?? undefined, dynamicPress: resolvedDynamicPress}}>
              {typeof children === "function" ? children(values) : children}
            </NestedFieldAppearanceContext>
          </DynamicPressFieldContext>
        )}
      </DateRangePickerPrimitive>
    </DateRangePickerContext>
  );
};

DateRangePickerRoot.displayName = "GroundUI.DateRangePicker";

/* -------------------------------------------------------------------------------------------------
 * DateRangePicker Trigger
 * -----------------------------------------------------------------------------------------------*/
interface DateRangePickerTriggerProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {}

const DateRangePickerTrigger = ({
  children,
  className,
  ref,
  ...props
}: DateRangePickerTriggerProps) => {
  const {dynamicPress, isDisabled, isGlass, slots, triggerRef, variant} = use(DateRangePickerContext);
  const hasFieldSurface = use(FieldSurfaceContext);
  const hasFieldGroup = use(DynamicPressGroupContext);
  const dynamicRef = useDynamicPressSurface<HTMLButtonElement>(hasFieldGroup || isDisabled || props.isDisabled ? false : dynamicPress);

  const contextRefCallback = React.useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
    },
    [triggerRef],
  );
  const mergedRef = React.useMemo(
    () => mergeRefs(contextRefCallback, dynamicRef, ref),
    [contextRefCallback, dynamicRef, ref],
  );

  return (
    <ButtonPrimitive
      ref={mergedRef}
      className={composeTwRenderProps(className, [slots?.trigger(), isGlass && !hasFieldSurface ? getGlassFieldClassName(variant) : ""].join(" "))}
      data-slot="date-range-picker-trigger"
      {...props}
    >
      {(values) => (
        <>
          {typeof children === "function" ? children(values) : children}
          <GlassOutline isGlass={isGlass && !hasFieldSurface} />
        </>
      )}
    </ButtonPrimitive>
  );
};

DateRangePickerTrigger.displayName = "GroundUI.DateRangePicker.Trigger";

/* -------------------------------------------------------------------------------------------------
 * DateRangePicker Trigger Indicator
 * -----------------------------------------------------------------------------------------------*/
interface DateRangePickerTriggerIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: React.ReactNode;
  className?: string;
}

const DateRangePickerTriggerIndicator = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ...props
}: DateRangePickerTriggerIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof DateRangePickerTriggerIndicatorProps<E>>) => {
  const {slots} = use(DateRangePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      className={composeSlotClassName(slots?.triggerIndicator, className)}
      data-slot="date-range-picker-trigger-indicator"
      {...(props as any)}
    >
      {children || <IconCalendar />}
    </dom.span>
  );
};

DateRangePickerTriggerIndicator.displayName = "GroundUI.DateRangePicker.TriggerIndicator";

/* -------------------------------------------------------------------------------------------------
 * DateRangePicker Range Separator
 * -----------------------------------------------------------------------------------------------*/
interface DateRangePickerRangeSeparatorProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const DateRangePickerRangeSeparator = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children = " - ",
  className,
  ...props
}: DateRangePickerRangeSeparatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof DateRangePickerRangeSeparatorProps<E>>) => {
  const {slots} = use(DateRangePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      className={composeSlotClassName(slots?.rangeSeparator, className)}
      data-slot="date-range-picker-range-separator"
      {...(props as any)}
    >
      {children}
    </dom.span>
  );
};

DateRangePickerRangeSeparator.displayName = "GroundUI.DateRangePicker.RangeSeparator";

/* -------------------------------------------------------------------------------------------------
 * DateRangePicker Popover
 * -----------------------------------------------------------------------------------------------*/
interface DateRangePickerPopoverProps extends Omit<
  ComponentPropsWithRef<typeof PopoverPrimitive>,
  "children" | "surfaceMotion"
> {
  children: React.ReactNode;
}

const DateRangePickerPopover = ({
  children,
  className,
  placement = "bottom",
  ...props
}: DateRangePickerPopoverProps) => {
  const {slots, variant} = use(DateRangePickerContext);

  return (
    <SurfaceContext
      value={{
        variant: (variant === "secondary" ? "secondary" : "default") as SurfaceVariants["variant"],
      }}
    >
      <PopoverPrimitive
        {...props}
        className={composeTwRenderProps(className, [slots?.popover(), getGlassSurfaceClassName(variant)].join(" "))}
        data-slot="date-range-picker-popover"
        data-trigger-variant={variant === "secondary" || variant === "ghost" ? variant : undefined}
        placement={placement}
        surfaceMotion={SELECT_POPOVER_SURFACE_MOTION}
      >
        {children}
      </PopoverPrimitive>
    </SurfaceContext>
  );
};

DateRangePickerPopover.displayName = "GroundUI.DateRangePicker.Popover";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  DateRangePickerRoot,
  DateRangePickerTrigger,
  DateRangePickerTriggerIndicator,
  DateRangePickerRangeSeparator,
  DateRangePickerPopover,
};

export type {
  DateRangePickerRootProps,
  DateRangePickerTriggerProps,
  DateRangePickerTriggerIndicatorProps,
  DateRangePickerRangeSeparatorProps,
  DateRangePickerPopoverProps,
};
