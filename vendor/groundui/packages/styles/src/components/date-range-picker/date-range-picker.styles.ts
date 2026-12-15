import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const dateRangePickerVariants = tv({
  defaultVariants: {
    variant: "primary",
  },
  slots: {
    base: "date-range-picker",
    popover: "date-range-picker__popover",
    rangeSeparator: "date-range-picker__range-separator",
    trigger: "date-range-picker__trigger",
    triggerIndicator: "date-range-picker__trigger-indicator",
  },
  variants: {
    variant: {
      primary: {},
      secondary: {
        base: "date-range-picker--secondary",
        popover: "date-range-picker__popover--secondary",
      },
      ghost: {base: "date-range-picker--ghost", trigger: "date-range-picker__trigger--ghost"},
      glass: {
        base: "date-range-picker--glass",
        trigger: "date-range-picker__trigger--glass",
      },
      "liquid-glass": {
        base: "date-range-picker--liquid-glass",
        trigger: "date-range-picker__trigger--liquid-glass",
      },
    },
  },
});

export type DateRangePickerVariants = VariantProps<typeof dateRangePickerVariants>;
