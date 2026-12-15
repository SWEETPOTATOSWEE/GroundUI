import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const buttonVariants = tv({
  base: "button",
  defaultVariants: {
    dynamicPress: false,
    fullWidth: false,
    hoverFill: false,
    isIconOnly: false,
    size: "md",
    variant: "primary",
  },
  variants: {
    dynamicPress: {
      false: "",
      mild: "button--dynamic-press",
      "no-hover": "button--dynamic-press",
      true: "button--dynamic-press",
    },
    fullWidth: {
      false: "",
      true: "button--full-width",
    },
    hoverFill: {
      false: "",
      true: "",
    },
    isIconOnly: {
      true: "button--icon-only",
    },
    size: {
      lg: "button--lg",
      md: "button--md",
      sm: "button--sm",
    },
    variant: {
      danger: "button--danger",
      "danger-soft": "button--danger-soft",
      ghost: "button--ghost",
      glass: "button--glass glass-surface",
      "liquid-glass": "button--liquid-glass liquid-glass-surface",
      outline: "button--outline",
      primary: "button--primary",
      secondary: "button--secondary",
      tertiary: "button--tertiary",
    },
  },
  compoundVariants: [
    {class: "button--hover-fill", hoverFill: true, variant: "secondary"},
    {class: "button--hover-fill", hoverFill: true, variant: "tertiary"},
    {class: "button--hover-fill", hoverFill: true, variant: "outline"},
  ],
});

export type ButtonVariants = VariantProps<typeof buttonVariants>;
