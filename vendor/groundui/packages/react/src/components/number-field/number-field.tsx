"use client";

import type {NumberFieldVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {numberFieldVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import {type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {GlassOutline, isGlassVariant} from "../../utils/glass-field";
import React, {createContext, use} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {Group as GroupPrimitive} from "react-aria-components/Group";
import {Input as InputPrimitive} from "react-aria-components/Input";
import {NumberField as NumberFieldPrimitive} from "react-aria-components/NumberField";

import {composeTwRenderProps} from "../../utils/compose";
import {IconMinus, IconPlus} from "../icons";

/* -------------------------------------------------------------------------------------------------
 * NumberField Context
 * -----------------------------------------------------------------------------------------------*/
type NumberFieldContext = {
  slots?: ReturnType<typeof numberFieldVariants>;
  isGlass?: boolean;
  dynamicPress?: DynamicPressMode;
  isDisabled?: boolean;
};

const NumberFieldContext = createContext<NumberFieldContext>({});

/* -------------------------------------------------------------------------------------------------
 * NumberField Root
 * -----------------------------------------------------------------------------------------------*/
interface NumberFieldRootProps
  extends ComponentPropsWithRef<typeof NumberFieldPrimitive>, NumberFieldVariants {
  dynamicPress?: DynamicPressMode;
}

const NumberFieldRoot = ({
  children,
  className,
  dynamicPress,
  fullWidth,
  isDisabled,
  variant,
  ...props
}: NumberFieldRootProps) => {
  const slots = React.useMemo(
    () => numberFieldVariants({fullWidth, variant}),
    [fullWidth, variant],
  );
  const resolvedDynamicPress = dynamicPress ?? false;
  const contextValue = React.useMemo(
    () => ({slots, isGlass: isGlassVariant(variant), dynamicPress: resolvedDynamicPress, isDisabled}),
    [slots, variant, resolvedDynamicPress, isDisabled],
  );

  return (
    <NumberFieldContext value={contextValue}>
      <NumberFieldPrimitive
        data-slot="number-field"
        isDisabled={isDisabled}
        {...props}
        className={composeTwRenderProps(className, slots?.base())}
      >
        {(values) => <>{typeof children === "function" ? children(values) : children}</>}
      </NumberFieldPrimitive>
    </NumberFieldContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * NumberField Group
 * -----------------------------------------------------------------------------------------------*/
interface NumberFieldGroupProps extends ComponentPropsWithRef<typeof GroupPrimitive> {}

const NumberFieldGroup = ({children, className, ref, ...props}: NumberFieldGroupProps) => {
  const {isGlass, slots} = use(NumberFieldContext);

  return (
    <GroupPrimitive
      ref={ref}
      className={composeTwRenderProps(className, slots?.group())}
      data-slot="number-field-group"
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
 * NumberField Input
 * -----------------------------------------------------------------------------------------------*/
interface NumberFieldInputProps extends ComponentPropsWithRef<typeof InputPrimitive> {}

const NumberFieldInput = ({className, ...props}: NumberFieldInputProps) => {
  const {slots} = use(NumberFieldContext);

  return (
    <InputPrimitive
      className={composeTwRenderProps(className, slots?.input())}
      data-slot="number-field-input"
      {...props}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * NumberField Increment Button
 * -----------------------------------------------------------------------------------------------*/
interface NumberFieldIncrementButtonProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {
  dynamicPress?: DynamicPressMode;
}

const NumberFieldIncrementButton = ({
  children,
  className,
  dynamicPress: buttonDynamicPress,
  ref,
  ...props
}: NumberFieldIncrementButtonProps) => {
  const {dynamicPress, isDisabled, slots} = use(NumberFieldContext);
  const resolvedMode =
    isDisabled || props.isDisabled ? false : (buttonDynamicPress ?? dynamicPress ?? false);
  const dynamicRef = useDynamicPressSurface<HTMLButtonElement>(resolvedMode);
  const mergedRef = React.useMemo(() => mergeRefs(ref, dynamicRef), [ref, dynamicRef]);

  return (
    <ButtonPrimitive
      ref={mergedRef}
      className={composeTwRenderProps(className, slots?.incrementButton())}
      data-dynamic-press={resolvedMode ? "true" : undefined}
      data-slot="number-field-increment-button"
      slot="increment"
      {...props}
    >
      {children && React.isValidElement(children) ? (
        children
      ) : (
        <IconPlus data-slot="number-field-increment-button-icon" />
      )}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * NumberField Decrement Button
 * -----------------------------------------------------------------------------------------------*/
interface NumberFieldDecrementButtonProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {
  dynamicPress?: DynamicPressMode;
}

const NumberFieldDecrementButton = ({
  children,
  className,
  dynamicPress: buttonDynamicPress,
  ref,
  ...props
}: NumberFieldDecrementButtonProps) => {
  const {dynamicPress, isDisabled, slots} = use(NumberFieldContext);
  const resolvedMode =
    isDisabled || props.isDisabled ? false : (buttonDynamicPress ?? dynamicPress ?? false);
  const dynamicRef = useDynamicPressSurface<HTMLButtonElement>(resolvedMode);
  const mergedRef = React.useMemo(() => mergeRefs(ref, dynamicRef), [ref, dynamicRef]);

  return (
    <ButtonPrimitive
      ref={mergedRef}
      className={composeTwRenderProps(className, slots?.decrementButton())}
      data-dynamic-press={resolvedMode ? "true" : undefined}
      data-slot="number-field-decrement-button"
      slot="decrement"
      {...props}
    >
      {children && React.isValidElement(children) ? (
        children
      ) : (
        <IconMinus data-slot="number-field-decrement-button-icon" />
      )}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  NumberFieldRoot,
  NumberFieldGroup,
  NumberFieldInput,
  NumberFieldIncrementButton,
  NumberFieldDecrementButton,
};

export type {
  NumberFieldRootProps,
  NumberFieldGroupProps,
  NumberFieldInputProps,
  NumberFieldIncrementButtonProps,
  NumberFieldDecrementButtonProps,
};
