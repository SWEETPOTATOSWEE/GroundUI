"use client";

import type {ToggleButtonVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";

import {toggleButtonVariants} from "@groundui/styles";
import {use} from "react";
import {ToggleButton as ToggleButtonPrimitive} from "react-aria-components/ToggleButton";

import {composeTwRenderProps, useSquareDetection} from "../../utils";
import {ToggleButtonGroupContext} from "../toggle-button-group";

/* -------------------------------------------------------------------------------------------------
 * ToggleButton Root
 * -----------------------------------------------------------------------------------------------*/
interface ToggleButtonRootProps
  extends ComponentPropsWithRef<typeof ToggleButtonPrimitive>, ToggleButtonVariants {}

const ToggleButtonRoot = ({
  children,
  className,
  isIconOnly,
  size,
  style,
  variant,
  ...rest
}: ToggleButtonRootProps) => {
  const groupContext = use(ToggleButtonGroupContext);

  // Merge props with precedence: direct props > context props
  const finalSize = size ?? groupContext?.size;

  const styles = toggleButtonVariants({
    isIconOnly,
    size: finalSize,
    variant,
  });

  const isStaticSquare =
    isIconOnly === true ||
    (typeof className === "string" &&
      (className.includes("aspect-square") ||
        className.includes("shape-circle") ||
        /\bsize-\d+/.test(className) ||
        /\bsize-\[[^\]]+\]/.test(className)));

  const {ref} = useSquareDetection((rest as any).ref, isStaticSquare);

  return (
    <ToggleButtonPrimitive
      ref={ref as any}
      className={composeTwRenderProps(className, styles)}
      data-slot="toggle-button"
      data-square={isStaticSquare ? "true" : undefined}
      style={style}
      {...rest}
    >
      {(renderProps) => (typeof children === "function" ? children(renderProps) : children)}
    </ToggleButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {ToggleButtonRoot};

export type {ToggleButtonRootProps};
