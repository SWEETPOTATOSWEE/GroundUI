"use client";

import type {ButtonVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, CSSProperties} from "react";

import {buttonVariants} from "@groundui/styles";
import {
  motion,
  type MotionStyle,
} from "motion/react";
import {forwardRef, use} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";

import {composeTwRenderProps, useSquareDetection} from "../../utils";
import {useDynamicPress} from "../../utils/dynamic-press";
import {OverlayTriggerElementContext} from "../../utils/modal-trigger-motion";
import {BUTTON_GROUP_CHILD, ButtonGroupContext} from "../button-group";

type ButtonPrimitiveStyle = ComponentPropsWithRef<typeof ButtonPrimitive>["style"];
type ButtonPrimitiveStyleRenderProps = Parameters<Extract<ButtonPrimitiveStyle, (...args: any[]) => unknown>>[0];
type MotionButtonPrimitiveProps = Omit<
  ComponentPropsWithRef<typeof ButtonPrimitive>,
  "onAnimationStart" | "onHoverEnd" | "onHoverStart" | "ref" | "style"
> & {
  ariaOnAnimationStart?: ComponentPropsWithRef<typeof ButtonPrimitive>["onAnimationStart"];
  ariaOnHoverEnd?: ComponentPropsWithRef<typeof ButtonPrimitive>["onHoverEnd"];
  ariaOnHoverStart?: ComponentPropsWithRef<typeof ButtonPrimitive>["onHoverStart"];
  ariaStyle?: ButtonPrimitiveStyle;
  style?: MotionStyle;
};

const MotionButtonPrimitiveBase = forwardRef<HTMLButtonElement, MotionButtonPrimitiveProps>(
  ({
    ariaOnAnimationStart,
    ariaOnHoverEnd,
    ariaOnHoverStart,
    ariaStyle,
    style: motionStyle,
    ...props
  }, ref) => {
    const mergedStyle: ButtonPrimitiveStyle =
      typeof ariaStyle === "function"
        ? (renderProps: ButtonPrimitiveStyleRenderProps) => ({
            ...ariaStyle(renderProps),
            ...(motionStyle as CSSProperties),
          })
        : {
            ...ariaStyle,
            ...(motionStyle as CSSProperties),
          };

    return (
      <ButtonPrimitive
        {...props}
        ref={ref}
        onAnimationStart={ariaOnAnimationStart}
        onHoverEnd={ariaOnHoverEnd}
        onHoverStart={ariaOnHoverStart}
        style={mergedStyle}
      />
    );
  },
);

const MotionButtonPrimitive = motion.create(MotionButtonPrimitiveBase);

/* -------------------------------------------------------------------------------------------------
 * Button Root
 * -----------------------------------------------------------------------------------------------*/
interface ButtonRootProps extends ComponentPropsWithRef<typeof ButtonPrimitive>, ButtonVariants {
  [BUTTON_GROUP_CHILD]?: boolean;
  title?: string;
}

const ButtonRoot = ({
  children,
  className,
  dynamicPress = false,
  fullWidth,
  hoverFill,
  isDisabled,
  isIconOnly,
  size,
  slot,
  style,
  variant,
  [BUTTON_GROUP_CHILD]: isButtonGroupChild,
  ...rest
}: ButtonRootProps) => {
  const buttonGroupContext = use(ButtonGroupContext);
  const registerOverlayTrigger = use(OverlayTriggerElementContext);

  // Only use context if this button is a direct child of ButtonGroup
  const shouldUseContext = isButtonGroupChild === true;

  // Merge props with precedence: direct props > context props
  const finalSize = size ?? (shouldUseContext ? buttonGroupContext?.size : undefined);
  const finalVariant = variant ?? (shouldUseContext ? buttonGroupContext?.variant : undefined);
  const finalIsDisabled =
    isDisabled ?? (shouldUseContext ? buttonGroupContext?.isDisabled : undefined);
  const finalFullWidth =
    fullWidth ?? (shouldUseContext ? buttonGroupContext?.fullWidth : undefined);
  const {
    active: shouldRunDynamicPress,
    scale: dynamicScale,
    setElement: setDynamicPressElement,
    hoverStart,
    hoverEnd,
    pressStart,
    pressEnd,
    pressCancel,
  } = useDynamicPress(finalIsDisabled ? false : dynamicPress);

  const styles = buttonVariants({
    dynamicPress,
    fullWidth: finalFullWidth,
    hoverFill,
    isIconOnly,
    size: finalSize,
    variant: finalVariant,
  });

  const isStaticSquare =
    isIconOnly === true ||
    (typeof className === "string" &&
      (className.includes("aspect-square") ||
        className.includes("shape-circle") ||
        /\bsize-\d+/.test(className) ||
        /\bsize-\[[^\]]+\]/.test(className)));

  const {ref} = useSquareDetection((rest as any).ref, isStaticSquare);
  const {onAnimationStart, onHoverEnd, onHoverStart, ...buttonProps} = rest;

  return (
    <MotionButtonPrimitive
      ref={(node: HTMLButtonElement | null) => {
        setDynamicPressElement(node);
        if (slot !== "close") {
          registerOverlayTrigger?.(node);
        }
        if (typeof ref === "function") ref(node);
        else if (ref && "current" in ref) (ref as {current: HTMLButtonElement | null}).current = node;
      }}
      className={composeTwRenderProps(className, styles)}
      data-slot="button"
      data-square={isStaticSquare ? "true" : undefined}
      isDisabled={finalIsDisabled}
      slot={slot}
      ariaStyle={style}
      ariaOnAnimationStart={onAnimationStart}
      ariaOnHoverEnd={onHoverEnd}
      ariaOnHoverStart={onHoverStart}
      {...buttonProps}
      style={shouldRunDynamicPress ? {scale: dynamicScale} : undefined}
      onHoverStart={shouldRunDynamicPress && dynamicPress !== "no-hover" ? hoverStart : undefined}
      onHoverEnd={shouldRunDynamicPress && dynamicPress !== "no-hover" ? hoverEnd : undefined}
      onTapStart={shouldRunDynamicPress ? pressStart : undefined}
      onTap={shouldRunDynamicPress ? pressEnd : undefined}
      onTapCancel={shouldRunDynamicPress ? pressCancel : undefined}
    >
      {(renderProps) => (
        <>
          {typeof children === "function" ? children(renderProps) : children}
          {(finalVariant === "glass" || finalVariant === "liquid-glass") && (
            <span aria-hidden="true" className="shape-inherit" data-slot="glass-outline" />
          )}
        </>
      )}
    </MotionButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {ButtonRoot};

export type {ButtonRootProps};
