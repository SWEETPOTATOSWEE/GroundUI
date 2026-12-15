import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const dateInputGroupVariants = tv({
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  slots: {
    base: "date-input-group",
    input: "date-input-group__input",
    inputContainer: "date-input-group__input-container",
    prefix: "date-input-group__prefix",
    segment: "date-input-group__segment",
    suffix: "date-input-group__suffix",
  },
  variants: {
    fullWidth: {
      false: {},
      true: {
        base: "date-input-group--full-width",
      },
    },
    variant: {
      primary: {
        base: "date-input-group--primary",
      },
      secondary: {
        base: "date-input-group--secondary",
      },
      ghost: {base: "date-input-group--ghost ghost-field",},
      glass: {
        base: "date-input-group--glass glass-surface glass-field",
        segment: "date-input-group__segment--glass",
      },
      "liquid-glass": {
        base: "date-input-group--liquid-glass liquid-glass-surface liquid-glass-field",
        segment: "date-input-group__segment--liquid-glass",
      },
    },
  },
});

export type DateInputGroupVariants = VariantProps<typeof dateInputGroupVariants>;
