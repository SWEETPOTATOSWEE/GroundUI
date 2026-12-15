import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const colorInputGroupVariants = tv({
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  slots: {
    base: "color-input-group",
    input: "color-input-group__input",
    prefix: "color-input-group__prefix",
    suffix: "color-input-group__suffix",
  },
  variants: {
    fullWidth: {
      false: {},
      true: {
        base: "color-input-group--full-width",
      },
    },
    variant: {
      primary: {
        base: "color-input-group--primary",
      },
      secondary: {
        base: "color-input-group--secondary",
      },
      ghost: {base: "color-input-group--ghost ghost-field",},
      glass: {
        base: "color-input-group--glass glass-surface glass-field",
      },
      "liquid-glass": {
        base: "color-input-group--liquid-glass liquid-glass-surface liquid-glass-field",
      },
    },
  },
});

export type ColorInputGroupVariants = VariantProps<typeof colorInputGroupVariants>;
