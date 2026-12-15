import type {ComponentProps} from "react";

import {ColorPickerOklchField, ColorPickerPopover, ColorPickerRoot, ColorPickerTrigger, ColorPickerValueField} from "./color-picker";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const ColorPicker = Object.assign(ColorPickerRoot, {
  Root: ColorPickerRoot,
  Trigger: ColorPickerTrigger,
  Popover: ColorPickerPopover,
  OklchField: ColorPickerOklchField,
  ValueField: ColorPickerValueField,
});

export type ColorPicker = {
  Props: ComponentProps<typeof ColorPickerRoot>;
  RootProps: ComponentProps<typeof ColorPickerRoot>;
  TriggerProps: ComponentProps<typeof ColorPickerTrigger>;
  PopoverProps: ComponentProps<typeof ColorPickerPopover>;
  OklchFieldProps: ComponentProps<typeof ColorPickerOklchField>;
  ValueFieldProps: ComponentProps<typeof ColorPickerValueField>;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {ColorPickerPopover, ColorPickerRoot, ColorPickerTrigger, ColorPickerOklchField, ColorPickerValueField};

export type {
  ColorPickerRootProps,
  ColorPickerRootProps as ColorPickerProps,
  ColorPickerTriggerProps,
  ColorPickerPopoverProps,
  ColorPickerOklchFieldProps,
  ColorPickerFormat,
} from "./color-picker";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export {colorPickerVariants} from "@groundui/styles";

export type {ColorPickerVariants} from "@groundui/styles";
