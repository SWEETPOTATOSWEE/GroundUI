"use client";

import type {InputGroupVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {inputGroupVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {createContext, use} from "react";
import {Group as GroupPrimitive} from "react-aria-components/Group";
import {Input as InputPrimitive} from "react-aria-components/Input";
import {TextArea as TextAreaPrimitive} from "react-aria-components/TextArea";

import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {GlassOutline, isGlassVariant} from "../../utils/glass-field";
import {TextFieldContext} from "../textfield";

/* -------------------------------------------------------------------------------------------------
 * InputGroup Context
 * -----------------------------------------------------------------------------------------------*/
type InputGroupContext = {
  slots?: ReturnType<typeof inputGroupVariants>;
};

const InputGroupContext = createContext<InputGroupContext>({});

/* -------------------------------------------------------------------------------------------------
 * InputGroup Root
 * -----------------------------------------------------------------------------------------------*/
interface InputGroupRootProps
  extends ComponentPropsWithRef<typeof GroupPrimitive>, InputGroupVariants {
  dynamicPress?: DynamicPressMode;
}

const InputGroupRoot = ({
  children,
  className,
  dynamicPress,
  fullWidth,
  onClick,
  ref,
  variant,
  ...props
}: InputGroupRootProps) => {
  const textFieldContext = use(TextFieldContext);
  const nestedAppearance = use(NestedFieldAppearanceContext);
  const resolvedVariant = variant ?? textFieldContext?.variant ?? nestedAppearance.variant;
  const groupRef = React.useRef<HTMLDivElement>(null);
  const dynamicRef = useDynamicPressSurface<HTMLDivElement>(
    dynamicPress ?? textFieldContext?.dynamicPress ?? (isGlassVariant(resolvedVariant) ? (nestedAppearance.dynamicPress ?? "no-hover") : undefined),
  );
  const mergedRef = React.useMemo(() => mergeRefs(groupRef, dynamicRef, ref), [dynamicRef, ref]);

  const slots = React.useMemo(
    () => inputGroupVariants({fullWidth, variant: resolvedVariant}),
    [fullWidth, resolvedVariant],
  );

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const input = groupRef.current?.querySelector("input");

    if (input && target !== input && !input.contains(target)) {
      input.focus();
    }

    onClick?.(e);
  };

  const contextValue = React.useMemo(() => ({slots}), [slots]);

  return (
    <InputGroupContext value={contextValue}>
      <GroupPrimitive
        {...props}
        ref={mergedRef}
        className={composeTwRenderProps(className, slots?.base())}
        data-slot="input-group"
        onClick={handleClick}
      >
        {(renderProps) => (
          <>
            {typeof children === "function" ? children(renderProps) : children}
            <GlassOutline isGlass={isGlassVariant(resolvedVariant)} />
          </>
        )}
      </GroupPrimitive>
    </InputGroupContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * InputGroup Input
 * -----------------------------------------------------------------------------------------------*/
interface InputGroupInputProps extends ComponentPropsWithRef<typeof InputPrimitive> {}

const InputGroupInput = ({className, ...props}: InputGroupInputProps) => {
  const {slots} = use(InputGroupContext);

  return (
    <InputPrimitive
      className={composeTwRenderProps(className, slots?.input())}
      data-slot="input-group-input"
      {...props}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * InputGroup Prefix
 * -----------------------------------------------------------------------------------------------*/
interface InputGroupPrefixProps extends ComponentPropsWithRef<"div"> {}

const InputGroupPrefix = ({children, className, ...props}: InputGroupPrefixProps) => {
  const {slots} = use(InputGroupContext);

  return (
    <div
      className={composeSlotClassName(slots?.prefix, className)}
      data-slot="input-group-prefix"
      {...props}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * InputGroup TextArea
 * -----------------------------------------------------------------------------------------------*/
interface InputGroupTextAreaProps extends ComponentPropsWithRef<typeof TextAreaPrimitive> {}

const InputGroupTextArea = ({className, ...props}: InputGroupTextAreaProps) => {
  const {slots} = use(InputGroupContext);

  return (
    <TextAreaPrimitive
      className={composeTwRenderProps(className, slots?.input())}
      data-slot="input-group-textarea"
      {...props}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * InputGroup Suffix
 * -----------------------------------------------------------------------------------------------*/
interface InputGroupSuffixProps extends ComponentPropsWithRef<"div"> {}

const InputGroupSuffix = ({children, className, ...props}: InputGroupSuffixProps) => {
  const {slots} = use(InputGroupContext);

  return (
    <div
      className={composeSlotClassName(slots?.suffix, className)}
      data-slot="input-group-suffix"
      {...props}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {InputGroupRoot, InputGroupInput, InputGroupTextArea, InputGroupPrefix, InputGroupSuffix};

export type {
  InputGroupRootProps,
  InputGroupInputProps,
  InputGroupTextAreaProps,
  InputGroupPrefixProps,
  InputGroupSuffixProps,
};
