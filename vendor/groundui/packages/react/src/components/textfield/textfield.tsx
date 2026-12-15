"use client";

import type {TextFieldVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {textFieldVariants} from "@groundui/styles";
import React, {createContext} from "react";
import {TextField as TextFieldPrimitive} from "react-aria-components/TextField";

import {composeTwRenderProps} from "../../utils/compose";
import type {DynamicPressMode} from "../../utils/dynamic-press";

/* ------------------------------------------------------------------------------------------------
 * TextField Context
 * --------------------------------------------------------------------------------------------- */
type TextFieldContext = {
  variant?: "primary" | "secondary" | "ghost" | "glass" | "liquid-glass";
  dynamicPress?: DynamicPressMode;
};

const TextFieldContext = createContext<TextFieldContext>({});

/* -------------------------------------------------------------------------------------------------
 * TextField Root
 * -----------------------------------------------------------------------------------------------*/
interface TextFieldRootProps
  extends ComponentPropsWithRef<typeof TextFieldPrimitive>, TextFieldVariants {
  dynamicPress?: DynamicPressMode;
  /**
   * The variant of the text field.
   * @default "primary"
   */
  variant?: "primary" | "secondary" | "ghost" | "glass" | "liquid-glass";
}

const TextFieldRoot = ({children, className, dynamicPress, fullWidth, variant, ...props}: TextFieldRootProps) => {
  const styles = React.useMemo(() => textFieldVariants({fullWidth}), [fullWidth]);
  const contextValue = React.useMemo(() => ({dynamicPress, variant}), [dynamicPress, variant]);

  return (
    <TextFieldPrimitive
      data-slot="textfield"
      {...props}
      className={composeTwRenderProps(className, styles)}
    >
      {(values) => (
        <TextFieldContext value={contextValue}>
          <>{typeof children === "function" ? children(values) : children}</>
        </TextFieldContext>
      )}
    </TextFieldPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {TextFieldRoot, TextFieldContext};

export type {TextFieldRootProps};
