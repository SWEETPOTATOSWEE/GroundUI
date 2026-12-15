import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const searchFieldVariants = tv({
  defaultVariants: {
    fullWidth: false,
    variant: "primary",
  },
  slots: {
    base: "search-field",
    clearButton: "search-field__clear-button",
    group: "search-field__group",
    input: "search-field__input",
    searchIcon: "search-field__search-icon",
  },
  variants: {
    fullWidth: {
      false: {},
      true: {
        base: "search-field--full-width",
        group: "search-field__group--full-width",
      },
    },
    variant: {
      primary: {
        base: "search-field--primary",
      },
      secondary: {
        base: "search-field--secondary",
      },
      ghost: {base: "search-field--ghost", group: "ghost-field"},
      glass: {
        base: "search-field--glass",
        group: "search-field__group--glass glass-surface glass-field",
      },
      "liquid-glass": {
        base: "search-field--liquid-glass",
        group: "search-field__group--liquid-glass liquid-glass-surface liquid-glass-field",
      },
    },
  },
});

export type SearchFieldVariants = VariantProps<typeof searchFieldVariants>;
