import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const inputVariants = tv({
  base: "input",
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  variants: {
    fullWidth: {
      false: "",
      true: "input--full-width",
    },
    variant: {
      primary: "input--primary",
      secondary: "input--secondary",
      ghost: "input--ghost ghost-field",
      glass: "input--glass",
      "liquid-glass": "input--liquid-glass",
    },
  },
});

export type InputVariants = VariantProps<typeof inputVariants>;
