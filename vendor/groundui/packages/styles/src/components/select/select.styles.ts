import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const selectVariants = tv({
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  slots: {
    base: "select",
    clearButton: "select__clear-button",
    indicator: "select__indicator",
    popover: "select__popover",
    trigger: "select__trigger",
    value: "select__value",
  },
  variants: {
    fullWidth: {
      false: {},
      true: {
        base: "select--full-width",
        trigger: "select__trigger--full-width",
      },
    },
    variant: {
      primary: {
        base: "select--primary",
      },
      secondary: {
        base: "select--secondary",
        popover: "select__popover--secondary",
      },
      ghost: {base: "select--ghost", trigger: "ghost-field"},
      glass: {
        base: "select--glass",
        trigger: "select__trigger--glass glass-surface glass-field",
      },
      "liquid-glass": {
        base: "select--liquid-glass",
        trigger: "select__trigger--liquid-glass liquid-glass-surface liquid-glass-field",
      },
    },
  },
});

export type SelectVariants = VariantProps<typeof selectVariants>;
