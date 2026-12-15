"use client";

import {useResizeObserver} from "@react-aria/utils";
import {useCallback, useLayoutEffect, useState, type RefObject} from "react";
import {PopoverContext} from "react-aria-components/Popover";
import {useSlottedContext} from "react-aria-components/slots";

import {getDynamicPressTargetRect} from "./dynamic-press";

// Default popup motion for every anchored popup: select family (Select, Autocomplete),
// date picker family (DatePicker, DateRangePicker), Dropdown, Popover and ColorPicker.
// "subtle" drives a lightweight opacity + directional translate + scale transition without
// trigger morphing, while keeping the "droplet" implementation intact.
export const SELECT_POPOVER_SURFACE_MOTION: "droplet" | "subtle" | undefined = "subtle";

// This component hook stays mounted while the popup is closed. All select
// families measure the same layout box before their opening animation starts.
export function useSelectPopoverAnchor(explicitRef?: RefObject<Element | null>, slot?: string | null) {
  const context = useSlottedContext(PopoverContext, slot);
  const triggerRef = explicitRef ?? context?.triggerRef;
  const [triggerWidth, setTriggerWidth] = useState<string>();
  const measure = useCallback(() => {
    const target = triggerRef?.current;
    if (target instanceof HTMLElement && target.offsetWidth) {
      const nextWidth = `${target.offsetWidth}px`;
      setTriggerWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }
  }, [triggerRef]);

  useLayoutEffect(measure, [measure]);
  useResizeObserver({ref: triggerRef, onResize: measure});

  return {triggerRef, triggerWidth, getTargetRect: getDynamicPressTargetRect, surfaceMotion: SELECT_POPOVER_SURFACE_MOTION};
}
