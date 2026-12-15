"use client";

import type {TextAreaVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {textAreaVariants} from "@groundui/styles";
import {mergeRefs} from "@react-aria/utils";
import React, {use} from "react";
import {TextArea as TextAreaPrimitive} from "react-aria-components/TextArea";

import {composeTwRenderProps} from "../../utils";
import {type DynamicPressMode, useDynamicPressSurface} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {GlassOutline, getGlassFieldClassName, isGlassVariant} from "../../utils/glass-field";
import {TextFieldContext} from "../textfield";

/* -------------------------------------------------------------------------------------------------
 * TextArea Root
 * -----------------------------------------------------------------------------------------------*/
interface TextAreaRootProps
  extends ComponentPropsWithRef<typeof TextAreaPrimitive>, TextAreaVariants {
  dynamicPress?: DynamicPressMode;
}

const TextAreaRoot = ({className, dynamicPress, fullWidth, ref, variant, ...rest}: TextAreaRootProps) => {
  const textFieldContext = use(TextFieldContext);
  const nestedAppearance = use(NestedFieldAppearanceContext);
  const resolvedVariant = variant ?? textFieldContext?.variant ?? nestedAppearance.variant;
  const dynamicRef = useDynamicPressSurface<HTMLElement>(
    dynamicPress ?? textFieldContext?.dynamicPress ?? (isGlassVariant(resolvedVariant) ? (nestedAppearance.dynamicPress ?? "no-hover") : undefined),
  );
  const mergedRef = React.useMemo(() => mergeRefs<HTMLTextAreaElement>(ref, dynamicRef), [ref, dynamicRef]);

  const textarea = (
    <TextAreaPrimitive
      ref={isGlassVariant(resolvedVariant) ? ref : mergedRef}
      data-slot="textarea"
      className={composeTwRenderProps(
        className,
        textAreaVariants({fullWidth, variant: resolvedVariant}),
      )}
      {...rest}
    />
  );

  return isGlassVariant(resolvedVariant) ? (
    <span
      ref={dynamicRef}
      className={`${getGlassFieldClassName(resolvedVariant)} glass-input-shell shape-squircle shape-radius-surface${fullWidth ? " textarea--full-width" : ""}`}
      data-slot="textarea-glass-surface"
    >
      {textarea}
      <GlassOutline isGlass />
    </span>
  ) : textarea;
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {TextAreaRoot};

export type {TextAreaRootProps};
