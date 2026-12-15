import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const inputOTPVariants = tv({
  defaultVariants: {
    variant: "primary",
  },
  slots: {
    base: "input-otp",
    caret: "input-otp__caret",
    group: "input-otp__group",
    input: "input-otp__input",
    separator: "input-otp__separator",
    slot: "input-otp__slot",
    slotValue: "input-otp__slot-value",
  },
  variants: {
    variant: {
      primary: {
        base: "input-otp--primary",
      },
      secondary: {
        base: "input-otp--secondary",
      },
      ghost: {base: "input-otp--ghost", slot: "input-otp__slot--ghost"},
      glass: {
        base: "input-otp--glass",
        slot: "input-otp__slot--glass glass-surface glass-field",
      },
      "liquid-glass": {
        base: "input-otp--liquid-glass",
        slot: "input-otp__slot--liquid-glass liquid-glass-surface liquid-glass-field",
      },
    },
  },
});

export type InputOTPVariants = VariantProps<typeof inputOTPVariants>;
