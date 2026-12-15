import type {ComponentProps} from "react";

import {
  TimePickerPanel,
  TimePickerPopover,
  TimePickerRoot,
  TimePickerTrigger,
  TimePickerTriggerIndicator,
} from "./time-picker";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const TimePicker = Object.assign(TimePickerRoot, {
  Root: TimePickerRoot,
  Trigger: TimePickerTrigger,
  TriggerIndicator: TimePickerTriggerIndicator,
  Popover: TimePickerPopover,
  Panel: TimePickerPanel,
});

export type TimePicker = {
  Props: ComponentProps<typeof TimePickerRoot>;
  RootProps: ComponentProps<typeof TimePickerRoot>;
  TriggerProps: ComponentProps<typeof TimePickerTrigger>;
  TriggerIndicatorProps: ComponentProps<typeof TimePickerTriggerIndicator>;
  PopoverProps: ComponentProps<typeof TimePickerPopover>;
  PanelProps: ComponentProps<typeof TimePickerPanel>;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  TimePickerRoot,
  TimePickerTrigger,
  TimePickerTriggerIndicator,
  TimePickerPopover,
  TimePickerPanel,
};

export type {
  TimePickerRootProps,
  TimePickerRootProps as TimePickerProps,
  TimePickerTriggerProps,
  TimePickerTriggerIndicatorProps,
  TimePickerPopoverProps,
  TimePickerPanelProps,
} from "./time-picker";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export {timePickerVariants} from "@groundui/styles";

export type {TimePickerVariants} from "@groundui/styles";
