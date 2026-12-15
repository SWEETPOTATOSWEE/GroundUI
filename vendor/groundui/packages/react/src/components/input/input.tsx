"use client";

import type {InputVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {inputVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {use} from "react";
import {Input as InputPrimitive} from "react-aria-components/Input";

import {composeTwRenderProps} from "../../utils";
import {type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {FieldSurfaceContext, GlassOutline, getGlassFieldClassName, isGlassVariant} from "../../utils/glass-field";
import {TextFieldContext} from "../textfield";

/* -------------------------------------------------------------------------------------------------
 * Input Root
 * -----------------------------------------------------------------------------------------------*/
interface InputRootProps extends ComponentPropsWithRef<typeof InputPrimitive>, InputVariants {
  dynamicPress?: DynamicPressMode;
}

const InputRoot = ({className, dynamicPress, fullWidth, ref, variant: variantProp, ...rest}: InputRootProps) => {
  const textFieldContext = use(TextFieldContext);
  const nestedAppearance = use(NestedFieldAppearanceContext);
  const hasFieldSurface = use(FieldSurfaceContext);

  // Use variant from context if not explicitly provided
  const variant = variantProp ?? textFieldContext.variant ?? nestedAppearance.variant;
  const dynamicRef = useDynamicPressSurface<HTMLElement>(
    dynamicPress ?? textFieldContext.dynamicPress ?? (isGlassVariant(variant) ? (nestedAppearance.dynamicPress ?? "no-hover") : undefined),
  );
  const mergedRef = React.useMemo(() => mergeRefs<HTMLInputElement>(ref, dynamicRef), [ref, dynamicRef]);

  const input = (
    <InputPrimitive
      ref={isGlassVariant(variant) && !hasFieldSurface ? ref : mergedRef}
      className={composeTwRenderProps(className, inputVariants({fullWidth, variant}))}
      data-slot="input"
      {...rest}
    />
  );

  return isGlassVariant(variant) && !hasFieldSurface ? (
    <span
      ref={dynamicRef}
      className={`${getGlassFieldClassName(variant)} glass-input-shell shape-pill${fullWidth ? " input--full-width" : ""}`}
      data-slot="input-glass-surface"
    >
      {input}
      <GlassOutline isGlass />
    </span>
  ) : input;
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {InputRoot};

export type {InputRootProps};
