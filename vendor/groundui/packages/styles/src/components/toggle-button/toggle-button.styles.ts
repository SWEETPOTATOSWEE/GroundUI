import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const toggleButtonVariants = tv({
  // PDF.js exposes a global `.toggle-button` selector; keep GroundUI's class scoped by name.
  base: "groundui-toggle-button",
  defaultVariants: {
    isIconOnly: false,
    size: "md",
    variant: "default",
  },
  variants: {
    isIconOnly: {
      true: "groundui-toggle-button--icon-only",
    },
    size: {
      lg: "groundui-toggle-button--lg",
      md: "groundui-toggle-button--md",
      sm: "groundui-toggle-button--sm",
    },
    variant: {
      default: "groundui-toggle-button--default",
      ghost: "groundui-toggle-button--ghost",
    },
  },
});

export type ToggleButtonVariants = VariantProps<typeof toggleButtonVariants>;
