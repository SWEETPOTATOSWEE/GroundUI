import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const autocompleteVariants = tv({
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  slots: {
    base: "autocomplete",
    clearButton: "autocomplete__clear-button",
    filter: "autocomplete__filter",
    indicator: "autocomplete__indicator",
    popover: "autocomplete__popover",
    trigger: "autocomplete__trigger",
    value: "autocomplete__value",
  },
  variants: {
    fullWidth: {
      false: {},
      true: {
        base: "autocomplete--full-width",
        trigger: "autocomplete__trigger--full-width",
      },
    },
    variant: {
      primary: {
        base: "autocomplete--primary",
      },
      secondary: {
        base: "autocomplete--secondary",
        popover: "autocomplete__popover--secondary",
      },
      ghost: {base: "autocomplete--ghost", trigger: "ghost-field"},
      glass: {
        base: "autocomplete--glass",
        trigger: "autocomplete__trigger--glass glass-surface glass-field",
      },
      "liquid-glass": {
        base: "autocomplete--liquid-glass",
        trigger: "autocomplete__trigger--liquid-glass liquid-glass-surface liquid-glass-field",
      },
    },
  },
});

export type AutocompleteVariants = VariantProps<typeof autocompleteVariants>;
