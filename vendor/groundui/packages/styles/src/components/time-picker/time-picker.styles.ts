import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const timePickerVariants = tv({
  defaultVariants: {
    variant: "primary",
  },
  slots: {
    base: "time-picker",
    column: "time-picker__column",
    columnList: "time-picker__column-list",
    indicator: "time-picker__indicator",
    option: "time-picker__option",
    panel: "time-picker__panel",
    popover: "time-picker__popover",
    separator: "time-picker__separator",
    trigger: "time-picker__trigger",
    triggerIndicator: "time-picker__trigger-indicator",
  },
  variants: {
    variant: {
      primary: {},
      secondary: {
        base: "time-picker--secondary",
        popover: "time-picker__popover--secondary",
      },
      ghost: {base: "time-picker--ghost", trigger: "time-picker__trigger--ghost"},
      glass: {
        base: "time-picker--glass",
        trigger: "time-picker__trigger--glass",
      },
      "liquid-glass": {
        base: "time-picker--liquid-glass",
        trigger: "time-picker__trigger--liquid-glass",
      },
    },
  },
});

export type TimePickerVariants = VariantProps<typeof timePickerVariants>;
