"use client";

import {AnchoredPopover as PopoverPrimitive} from "../../utils/anchored-popover";

import type {Booleanish} from "../../utils/assertion";
import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {AutocompleteVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode, RefObject} from "react";

import {autocompleteVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {createContext, use, useRef} from "react";
import {composeRenderProps} from "react-aria-components/composeRenderProps";
import {useIsHidden} from "react-aria/private/collections/Hidden";
import {Autocomplete as AutocompletePrimitive} from "react-aria-components/Autocomplete";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {Group as GroupPrimitive} from "react-aria-components/Group";
import {SearchFieldContext} from "react-aria-components/SearchField";
import {
  Select as SelectPrimitive,
  SelectStateContext,
  SelectValue as SelectValuePrimitive,
} from "react-aria-components/Select";

import {dataAttr} from "../../utils/assertion";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {FieldSlotsGate} from "../../utils/field-slots-gate";
import {GlassOutline, getGlassSurfaceClassName, isGlassVariant} from "../../utils/glass-field";
import {useSelectPopoverAnchor} from "../../utils/select-popover-anchor";
import {CloseIcon, IconChevronDown} from "../icons";
import {SurfaceContext} from "../surface";

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Context
 * -----------------------------------------------------------------------------------------------*/
type AutocompleteContext = {
  slots?: ReturnType<typeof autocompleteVariants>;
  isGlass?: boolean;
  dynamicPress?: DynamicPressMode;
  variant?: AutocompleteVariants["variant"];
  onClear?: () => void;
  triggerRef: RefObject<HTMLElement | null>;
  clearButtonRef: RefObject<HTMLButtonElement | null>;
  isDisabled?: boolean;
};

const AutocompleteContext = createContext<AutocompleteContext>({
  triggerRef: {current: null} as RefObject<HTMLElement | null>,
  clearButtonRef: {current: null} as RefObject<HTMLButtonElement | null>,
  isDisabled: false,
});

const DEFAULT_POPOVER_SEARCH_FIELD_PROPS = {autoFocus: true};

function focusPopoverSearchField(surface: HTMLElement) {
  // The search field may have mounted while the droplet was hidden for measurement.
  if (surface.contains(surface.ownerDocument.activeElement)) return;
  surface
    .querySelector<HTMLInputElement>('input[type="search"]:enabled:not([data-autofocus="false"] *)')
    ?.focus({preventScroll: true});
}

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Root
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteRootProps<T extends object, M extends "single" | "multiple" = "single">
  extends ComponentPropsWithRef<typeof SelectPrimitive<T, M>>, AutocompleteVariants {
  dynamicPress?: DynamicPressMode;
  items?: Iterable<T, M>;
  // Handler that is called when the clear button is pressed.
  onClear?: () => void;
}

const AutocompleteRoot = <T extends object = object, M extends "single" | "multiple" = "single">({
  children,
  className,
  dynamicPress,
  fullWidth,
  isDisabled,
  onClear,
  variant,
  ...props
}: AutocompleteRootProps<T, M>) => {
  const slots = React.useMemo(
    () => autocompleteVariants({fullWidth, variant}),
    [fullWidth, variant],
  );
  const triggerRef = useRef<HTMLElement | null>(null);
  const clearButtonRef = useRef<HTMLButtonElement | null>(null);

  const isGlass = isGlassVariant(variant);
  const resolvedDynamicPress = dynamicPress ?? (isGlass ? "no-hover" : undefined);

  const context = React.useMemo<AutocompleteContext>(
    () => ({slots, triggerRef, clearButtonRef, onClear, isDisabled, isGlass, dynamicPress: resolvedDynamicPress, variant}),
    [slots, onClear, isDisabled, isGlass, variant, resolvedDynamicPress],
  );

  return (
    <FieldSlotsGate>
      <AutocompleteContext value={context}>
        <SelectPrimitive
          data-slot="autocomplete"
          {...props}
          className={composeTwRenderProps(className, slots?.base())}
          isDisabled={isDisabled}
        >
          {(values) => <>{typeof children === "function" ? children(values) : children}</>}
        </SelectPrimitive>
      </AutocompleteContext>
    </FieldSlotsGate>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Trigger
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteTriggerProps extends ComponentPropsWithRef<typeof GroupPrimitive> {}

const AutocompleteTrigger = ({
  children,
  className,
  isDisabled: isDisabledProp,
  onClick,
  ref,
  ...props
}: AutocompleteTriggerProps) => {
  const {clearButtonRef, dynamicPress, isDisabled: rootDisabled, isGlass, slots, triggerRef} = use(AutocompleteContext);
  const state = use(SelectStateContext);
  const isDisabled = isDisabledProp ?? rootDisabled ?? false;
  const dynamicRef = useDynamicPressSurface<HTMLDivElement>(isDisabled ? false : dynamicPress);
  const isHidden = useIsHidden();

  // Callback ref to update context ref
  const contextRefCallback = React.useCallback(
    (node: HTMLDivElement | null) => {
      triggerRef.current = node;
    },
    [triggerRef],
  );

  // Merge context ref callback with user-provided ref
  const mergedRef = React.useMemo(
    () => mergeRefs(contextRefCallback, dynamicRef, ref),
    [contextRefCallback, dynamicRef, ref],
  );

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't toggle if clicking the clear button
    if (clearButtonRef.current?.contains(e.target as Node)) {
      return;
    }
    onClick?.(e);
    state?.toggle();
  };

  if (isHidden) {
    return null;
  }

  return (
    <GroupPrimitive
      ref={mergedRef}
      className={composeTwRenderProps(className, slots?.trigger())}
      data-slot="autocomplete-trigger"
      isDisabled={isDisabled}
      onClick={handleClick}
      {...props}
    >
      {(values) => (
        <>
          {typeof children === "function" ? children(values) : children}
          <GlassOutline isGlass={isGlass} />
        </>
      )}
    </GroupPrimitive>
  );
};

AutocompleteTrigger.displayName = "AutocompleteTrigger";

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Value
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteValueProps extends ComponentPropsWithRef<typeof SelectValuePrimitive> {}

const AutocompleteValue = ({children, className, ...props}: AutocompleteValueProps) => {
  const {slots} = use(AutocompleteContext);

  return (
    <SelectValuePrimitive
      className={composeTwRenderProps(className, slots?.value())}
      data-slot="autocomplete-value"
      {...props}
    >
      {children}
    </SelectValuePrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Indicator
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "svg",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const AutocompleteIndicator = <E extends keyof React.JSX.IntrinsicElements = "svg">({
  children,
  className,
  ...props
}: AutocompleteIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof AutocompleteIndicatorProps<E>>) => {
  const {slots} = use(AutocompleteContext);
  const state = use(SelectStateContext);

  const indicator =
    children && React.isValidElement(children) ? (
      React.cloneElement(
        children as React.ReactElement<{
          className?: string;
          "data-slot"?: "autocomplete-indicator";
          "data-open"?: Booleanish;
        }>,
        {
          ...(props as any),
          className: composeSlotClassName(slots?.indicator, className),
          "data-slot": "autocomplete-indicator",
          "data-open": dataAttr(state?.isOpen),
        },
      )
    ) : (
      <IconChevronDown
        className={composeSlotClassName(slots?.indicator, className)}
        data-open={dataAttr(state?.isOpen)}
        data-slot="autocomplete-default-indicator"
        {...(props as any)}
      />
    );

  return <ButtonPrimitive>{indicator}</ButtonPrimitive>;
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Popover
 * -----------------------------------------------------------------------------------------------*/
interface AutocompletePopoverProps extends Omit<
  ComponentPropsWithRef<typeof PopoverPrimitive>,
  "children" | "surfaceMotion" | "onMotionEntryReady"
> {
  children: React.ReactNode;
}

const AutocompletePopover = ({
  children,
  className,
  placement = "bottom",
  style,
  ...props
}: AutocompletePopoverProps) => {
  const {dynamicPress, slots, triggerRef, variant} = use(AutocompleteContext);
  const {triggerWidth, getTargetRect, surfaceMotion} = useSelectPopoverAnchor(triggerRef, props.slot);
  const popoverStyle = composeRenderProps(style, (userStyle) => ({
    ...userStyle,
    "--trigger-width": triggerWidth ?? undefined,
  }));
  const fieldAppearance = React.useMemo(
    () => ({variant: variant ?? undefined, dynamicPress}),
    [variant, dynamicPress],
  );

  return (
    <SurfaceContext
      value={{
        variant: (variant === "secondary" ? "secondary" : "default") as SurfaceVariants["variant"],
      }}
    >
      <PopoverPrimitive
        getTargetRect={getTargetRect}
        {...props}
        className={composeTwRenderProps(className, [slots?.popover(), getGlassSurfaceClassName(variant)].join(" "))}
        data-slot="autocomplete-popover"
        data-trigger-variant={variant === "secondary" || variant === "ghost" ? variant : undefined}
        onMotionEntryReady={focusPopoverSearchField}
        placement={placement}
        surfaceMotion={surfaceMotion}
        triggerRef={triggerRef}
        style={popoverStyle}
      >
        <NestedFieldAppearanceContext value={fieldAppearance}>
          <SearchFieldContext value={DEFAULT_POPOVER_SEARCH_FIELD_PROPS}>
            {children}
          </SearchFieldContext>
        </NestedFieldAppearanceContext>
      </PopoverPrimitive>
    </SurfaceContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Filter
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteFilterProps extends ComponentPropsWithRef<typeof AutocompletePrimitive> {}

const AutocompleteFilter = ({children, ...props}: AutocompleteFilterProps) => {
  return (
    <AutocompletePrimitive data-slot="autocomplete-filter" {...props}>
      {children}
    </AutocompletePrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Clear Button
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteClearButtonProps<
  E extends keyof React.JSX.IntrinsicElements = "button",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const AutocompleteClearButton = <E extends keyof React.JSX.IntrinsicElements = "button">({
  className,
  onClick,
  ref,
  ...props
}: AutocompleteClearButtonProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof AutocompleteClearButtonProps<E>>) => {
  const {clearButtonRef, isDisabled, onClear, slots} = use(AutocompleteContext);
  const state = use(SelectStateContext);

  const clearButtonRefCallback = React.useCallback(
    (node: HTMLButtonElement | null) => {
      clearButtonRef.current = node;
    },
    [clearButtonRef],
  );

  // Merge context ref callback with user-provided ref
  const mergedRef = React.useMemo(
    () => mergeRefs(clearButtonRefCallback, ref as any),
    [clearButtonRefCallback, ref],
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    state?.selectionManager.setSelectedKeys(new Set());
    onClear?.();
    onClick?.(e as any);
  };

  const isEmpty = state?.selectionManager.selectedKeys.size === 0;

  return (
    <dom.button
      ref={mergedRef}
      aria-hidden={isEmpty || undefined}
      aria-label="Clear selection"
      className={slots?.clearButton({className})}
      data-empty={dataAttr(isEmpty)}
      data-slot="autocomplete-clear-button"
      disabled={isDisabled ?? false}
      tabIndex={-1}
      type="button"
      onClick={handleClick}
      {...(props as any)}
    >
      <CloseIcon data-slot="autocomplete-clear-button-icon" />
    </dom.button>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  AutocompleteRoot,
  AutocompleteTrigger,
  AutocompleteValue,
  AutocompleteIndicator,
  AutocompletePopover,
  AutocompleteFilter,
  AutocompleteClearButton,
};

export type {
  AutocompleteRootProps,
  AutocompleteTriggerProps,
  AutocompleteValueProps,
  AutocompleteIndicatorProps,
  AutocompletePopoverProps,
  AutocompleteFilterProps,
  AutocompleteClearButtonProps,
};
