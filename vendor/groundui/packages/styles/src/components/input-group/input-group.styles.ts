import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const inputGroupVariants = tv({
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  slots: {
    base: "input-group",
    input: "input-group__input",
    prefix: "input-group__prefix",
    suffix: "input-group__suffix",
  },
  variants: {
    fullWidth: {
      false: {},
      true: {
        base: "input-group--full-width",
      },
    },
    variant: {
      primary: {
        base: "input-group--primary",
      },
      secondary: {
        base: "input-group--secondary",
      },
      ghost: {base: "input-group--ghost ghost-field",},
      glass: {
        base: "input-group--glass glass-surface glass-field",
      },
      "liquid-glass": {
        base: "input-group--liquid-glass liquid-glass-surface liquid-glass-field",
      },
    },
  },
});

export type InputGroupVariants = VariantProps<typeof inputGroupVariants>;
