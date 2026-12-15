import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const datePickerVariants = tv({
  defaultVariants: {
    variant: "primary",
  },
  slots: {
    base: "date-picker",
    popover: "date-picker__popover",
    trigger: "date-picker__trigger",
    triggerIndicator: "date-picker__trigger-indicator",
  },
  variants: {
    variant: {
      primary: {},
      secondary: {
        base: "date-picker--secondary",
        popover: "date-picker__popover--secondary",
      },
      ghost: {base: "date-picker--ghost", trigger: "date-picker__trigger--ghost"},
      glass: {
        base: "date-picker--glass",
        trigger: "date-picker__trigger--glass",
      },
      "liquid-glass": {
        base: "date-picker--liquid-glass",
        trigger: "date-picker__trigger--liquid-glass",
      },
    },
  },
});

export type DatePickerVariants = VariantProps<typeof datePickerVariants>;
