"use client";

import type {DOMRenderProps} from "../../utils/dom";
import type {SearchFieldVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {searchFieldVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {createContext, use} from "react";
import {Group as GroupPrimitive} from "react-aria-components/Group";
import {Input as InputPrimitive} from "react-aria-components/Input";
import {SearchField as SearchFieldPrimitive} from "react-aria-components/SearchField";

import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {GlassOutline, isGlassVariant} from "../../utils/glass-field";
import {CloseButton} from "../close-button";
import {IconSearch} from "../icons";

/* -------------------------------------------------------------------------------------------------
 * SearchField Context
 * -----------------------------------------------------------------------------------------------*/
type SearchFieldContext = {
  slots?: ReturnType<typeof searchFieldVariants>;
  isGlass?: boolean;
  dynamicPress?: DynamicPressMode;
};

const SearchFieldContext = createContext<SearchFieldContext>({});

/* -------------------------------------------------------------------------------------------------
 * SearchField Root
 * -----------------------------------------------------------------------------------------------*/
interface SearchFieldRootProps
  extends ComponentPropsWithRef<typeof SearchFieldPrimitive>, SearchFieldVariants {
  dynamicPress?: DynamicPressMode;
}

const SearchFieldRoot = ({
  children,
  className,
  dynamicPress,
  fullWidth,
  variant,
  ...props
}: SearchFieldRootProps) => {
  const inheritedAppearance = use(NestedFieldAppearanceContext);
  const resolvedVariant = variant ?? inheritedAppearance.variant;
  const resolvedDynamicPress =
    dynamicPress ?? (isGlassVariant(resolvedVariant) ? (inheritedAppearance.dynamicPress ?? "no-hover") : undefined);
  const slots = React.useMemo(
    () => searchFieldVariants({fullWidth, variant: resolvedVariant}),
    [fullWidth, resolvedVariant],
  );
  const contextValue = React.useMemo(
    () => ({slots, isGlass: isGlassVariant(resolvedVariant), dynamicPress: resolvedDynamicPress}),
    [slots, resolvedVariant, resolvedDynamicPress],
  );

  return (
    <SearchFieldContext value={contextValue}>
      <SearchFieldPrimitive
        data-slot="search-field"
        data-autofocus={props.autoFocus === false ? "false" : undefined}
        {...props}
        className={composeTwRenderProps(className, slots?.base())}
      >
        {(values) => <>{typeof children === "function" ? children(values) : children}</>}
      </SearchFieldPrimitive>
    </SearchFieldContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SearchField Group
 * -----------------------------------------------------------------------------------------------*/
interface SearchFieldGroupProps extends ComponentPropsWithRef<typeof GroupPrimitive> {}

const SearchFieldGroup = ({children, className, ref, ...props}: SearchFieldGroupProps) => {
  const {dynamicPress, isGlass, slots} = use(SearchFieldContext);
  const dynamicRef = useDynamicPressSurface<HTMLDivElement>(dynamicPress);
  const mergedRef = React.useMemo(() => mergeRefs(ref, dynamicRef), [ref, dynamicRef]);

  return (
    <GroupPrimitive
      ref={mergedRef}
      className={composeTwRenderProps(className, slots?.group())}
      data-slot="search-field-group"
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

/* -------------------------------------------------------------------------------------------------
 * SearchField Input
 * -----------------------------------------------------------------------------------------------*/
interface SearchFieldInputProps extends ComponentPropsWithRef<typeof InputPrimitive> {}

const SearchFieldInput = ({className, ...props}: SearchFieldInputProps) => {
  const {slots} = use(SearchFieldContext);

  return (
    <InputPrimitive
      className={composeTwRenderProps(className, slots?.input())}
      data-slot="search-field-input"
      {...props}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * SearchField Search Icon
 * -----------------------------------------------------------------------------------------------*/
interface SearchFieldSearchIconProps<
  E extends keyof React.JSX.IntrinsicElements = "svg",
> extends DOMRenderProps<E, undefined> {
  children?: React.ReactNode;
  className?: string;
}

const SearchFieldSearchIcon = <E extends keyof React.JSX.IntrinsicElements = "svg">({
  children,
  className,
  ...props
}: SearchFieldSearchIconProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof SearchFieldSearchIconProps<E>>) => {
  const {slots} = use(SearchFieldContext);

  if (children && React.isValidElement(children)) {
    return React.cloneElement(
      children as React.ReactElement<{
        className?: string;
        "data-slot"?: string;
      }>,
      {
        ...(props as any),
        className: composeSlotClassName(slots?.searchIcon, className),
        "data-slot": "search-field-search-icon",
      },
    );
  }

  return (
    <IconSearch
      className={composeSlotClassName(slots?.searchIcon, className)}
      data-slot="search-field-search-icon"
      {...(props as any)}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * SearchField Clear Button
 * -----------------------------------------------------------------------------------------------*/
interface SearchFieldClearButtonProps extends ComponentPropsWithRef<typeof CloseButton> {}

const SearchFieldClearButton = ({className, ...props}: SearchFieldClearButtonProps) => {
  const {slots} = use(SearchFieldContext);

  return (
    <CloseButton
      className={composeTwRenderProps(className, slots?.clearButton())}
      data-slot="search-field-clear-button"
      slot="clear"
      {...props}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  SearchFieldRoot,
  SearchFieldGroup,
  SearchFieldInput,
  SearchFieldSearchIcon,
  SearchFieldClearButton,
};

export type {
  SearchFieldRootProps,
  SearchFieldGroupProps,
  SearchFieldInputProps,
  SearchFieldSearchIconProps,
  SearchFieldClearButtonProps,
};
