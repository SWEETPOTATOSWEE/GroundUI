import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const textAreaVariants = tv({
  base: "textarea",
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  variants: {
    fullWidth: {
      false: "",
      true: "textarea--full-width",
    },
    variant: {
      primary: "textarea--primary",
      secondary: "textarea--secondary",
      ghost: "textarea--ghost ghost-field",
      glass: "textarea--glass",
      "liquid-glass": "textarea--liquid-glass",
    },
  },
});

export type TextAreaVariants = VariantProps<typeof textAreaVariants>;
