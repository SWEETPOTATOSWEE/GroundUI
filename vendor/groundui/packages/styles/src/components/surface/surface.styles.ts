import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const surfaceVariants = tv({
  base: "surface",
  defaultVariants: {
    variant: "default",
  },
  variants: {
    variant: {
      default: "surface--default",
      secondary: "surface--secondary",
      tertiary: "surface--tertiary",
      transparent: "surface--transparent",
      glass: "glass-surface",
      "liquid-glass": "liquid-glass-surface",
    },
  },
});

export type SurfaceVariants = VariantProps<typeof surfaceVariants>;
