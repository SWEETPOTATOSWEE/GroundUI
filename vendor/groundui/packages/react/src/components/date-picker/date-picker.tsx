"use client";

import {AnchoredPopover as PopoverPrimitive} from "../../utils/anchored-popover";

import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {DatePickerVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";
import type {DateValue} from "react-aria-components/Calendar";

import {datePickerVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {createContext, use, useEffect, useRef} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {
  DatePicker as DatePickerPrimitive,
} from "react-aria-components/DatePicker";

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
 * DatePicker Context
 * -----------------------------------------------------------------------------------------------*/
type DatePickerContext = {
  slots?: ReturnType<typeof datePickerVariants>;
  isGlass?: boolean;
  variant?: DatePickerVariants["variant"];
  dynamicPress?: DynamicPressMode;
  isDisabled?: boolean;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
};

const DatePickerContext = createContext<DatePickerContext>({
  triggerRef: {current: null},
});

/* -------------------------------------------------------------------------------------------------
 * DatePicker Root
 * -----------------------------------------------------------------------------------------------*/
interface DatePickerRootProps<T extends DateValue>
  extends ComponentPropsWithRef<typeof DatePickerPrimitive<T>>, DatePickerVariants {
  dynamicPress?: DynamicPressMode;
}

const DatePickerRoot = <T extends DateValue>({
  children,
  className,
  dynamicPress,
  onOpenChange,
  variant,
  ...props
}: DatePickerRootProps<T>) => {
  const slots = React.useMemo(() => datePickerVariants({variant}), [variant]);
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
    <DatePickerContext value={contextValue}>
      <DatePickerPrimitive
        data-required={dataAttr(props.isRequired)}
        data-slot="date-picker"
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
      </DatePickerPrimitive>
    </DatePickerContext>
  );
};

DatePickerRoot.displayName = "GroundUI.DatePicker";

/* -------------------------------------------------------------------------------------------------
 * DatePicker Trigger
 * -----------------------------------------------------------------------------------------------*/
interface DatePickerTriggerProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {}

const DatePickerTrigger = ({children, className, ref, ...props}: DatePickerTriggerProps) => {
  const {dynamicPress, isDisabled, isGlass, slots, triggerRef, variant} = use(DatePickerContext);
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
      data-slot="date-picker-trigger"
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

DatePickerTrigger.displayName = "GroundUI.DatePicker.Trigger";

/* -------------------------------------------------------------------------------------------------
 * DatePicker Trigger Indicator
 * -----------------------------------------------------------------------------------------------*/
interface DatePickerTriggerIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: React.ReactNode;
  className?: string;
}

const DatePickerTriggerIndicator = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ...props
}: DatePickerTriggerIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof DatePickerTriggerIndicatorProps<E>>) => {
  const {slots} = use(DatePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      className={composeSlotClassName(slots?.triggerIndicator, className)}
      data-slot="date-picker-trigger-indicator"
      {...(props as any)}
    >
      {children || <IconCalendar />}
    </dom.span>
  );
};

DatePickerTriggerIndicator.displayName = "GroundUI.DatePicker.TriggerIndicator";

/* -------------------------------------------------------------------------------------------------
 * DatePicker Popover
 * -----------------------------------------------------------------------------------------------*/
interface DatePickerPopoverProps extends Omit<
  ComponentPropsWithRef<typeof PopoverPrimitive>,
  "children" | "surfaceMotion"
> {
  children: React.ReactNode;
}

const DatePickerPopover = ({
  children,
  className,
  placement = "bottom",
  ...props
}: DatePickerPopoverProps) => {
  const {slots, variant} = use(DatePickerContext);

  return (
    <SurfaceContext
      value={{
        variant: (variant === "secondary" ? "secondary" : "default") as SurfaceVariants["variant"],
      }}
    >
      <PopoverPrimitive
        {...props}
        className={composeTwRenderProps(className, [slots?.popover(), getGlassSurfaceClassName(variant)].join(" "))}
        data-slot="date-picker-popover"
        data-trigger-variant={variant === "secondary" || variant === "ghost" ? variant : undefined}
        placement={placement}
        surfaceMotion={SELECT_POPOVER_SURFACE_MOTION}
      >
        {children}
      </PopoverPrimitive>
    </SurfaceContext>
  );
};

DatePickerPopover.displayName = "GroundUI.DatePicker.Popover";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {DatePickerRoot, DatePickerTrigger, DatePickerTriggerIndicator, DatePickerPopover};

export type {
  DatePickerRootProps,
  DatePickerTriggerProps,
  DatePickerTriggerIndicatorProps,
  DatePickerPopoverProps,
};
