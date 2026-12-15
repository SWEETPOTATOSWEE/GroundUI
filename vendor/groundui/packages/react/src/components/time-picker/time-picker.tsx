"use client";

import {AnchoredPopover as PopoverPrimitive} from "../../utils/anchored-popover";

import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {TimePickerVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";
import type {TimeValue} from "react-aria-components/TimeField";

import {timePickerVariants} from "@groundui/styles";
import {Time} from "@internationalized/date";
import {mergeRefs} from "@react-aria/utils";
import {useControlledState} from "@react-stately/utils";
import {animate, type AnimationPlaybackControls} from "motion/react";
import React, {createContext, use, useEffect, useLayoutEffect, useMemo, useRef} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {OverlayTriggerStateContext} from "react-aria-components/Dialog";
import {useLocale} from "react-aria-components/I18nProvider";
import {PopoverContext} from "react-aria-components/Popover";
import {TimeField as TimeFieldPrimitive} from "react-aria-components/TimeField";
import {useOverlayTriggerState} from "react-stately/useOverlayTriggerState";

import {dataAttr} from "../../utils/assertion";
import {useMediaQuery} from "../../hooks/use-media-query";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {
  DynamicPressFieldContext,
  DynamicPressGroupContext,
  type DynamicPressMode,
  useDynamicPressSurface,
} from "../../utils/dynamic-press";
import {NestedFieldAppearanceContext} from "../../utils/field-appearance";
import {
  FieldSurfaceContext,
  GlassOutline,
  getGlassFieldClassName,
  getGlassSurfaceClassName,
  isGlassVariant,
} from "../../utils/glass-field";
import {SELECT_POPOVER_SURFACE_MOTION} from "../../utils/select-popover-anchor";
import {IconClock} from "../icons";
import {ScrollShadow} from "../scroll-shadow";
import {SurfaceContext} from "../surface";

/* -------------------------------------------------------------------------------------------------
 * Helpers
 * -----------------------------------------------------------------------------------------------*/
function toSeconds(time: TimeValue): number {
  return time.hour * 3600 + time.minute * 60 + time.second;
}

function isTimeWithinBounds(
  hour: number,
  minute: number,
  second: number,
  minValue?: TimeValue | null,
  maxValue?: TimeValue | null,
): boolean {
  const candidate = hour * 3600 + minute * 60 + second;
  if (minValue && candidate < toSeconds(minValue)) return false;
  if (maxValue && candidate > toSeconds(maxValue)) return false;
  return true;
}

function resolveHourCycle(locale: string, explicit?: 12 | 24): 12 | 24 {
  if (explicit === 12 || explicit === 24) return explicit;
  try {
    const resolved = new Intl.DateTimeFormat(locale, {hour: "numeric"}).resolvedOptions().hourCycle;
    return resolved === "h11" || resolved === "h12" ? 12 : 24;
  } catch {
    return 12;
  }
}

function buildUpdatedTime<T extends TimeValue>(
  current: T | null,
  next: {hour: number; minute: number; second: number},
): T {
  if (current && typeof (current as unknown as {set?: (fields: Record<string, number>) => T}).set === "function") {
    return (current as unknown as {set: (fields: Record<string, number>) => T}).set(next);
  }
  return new Time(next.hour, next.minute, next.second) as unknown as T;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/* -------------------------------------------------------------------------------------------------
 * TimePicker Context
 * -----------------------------------------------------------------------------------------------*/
type TimePickerContextValue = {
  slots?: ReturnType<typeof timePickerVariants>;
  isGlass?: boolean;
  variant?: TimePickerVariants["variant"];
  dynamicPress?: DynamicPressMode;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  value: TimeValue | null;
  setValue: (next: TimeValue | null) => void;
  hourCycle?: 12 | 24;
  granularity: "hour" | "minute" | "second";
  minuteStep: number;
  secondStep: number;
  minValue?: TimeValue | null;
  maxValue?: TimeValue | null;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  anchorRef: React.RefObject<Element | null>;
  overlayState?: ReturnType<typeof useOverlayTriggerState>;
};

const TimePickerContext = createContext<TimePickerContextValue>({
  value: null,
  setValue: () => {},
  granularity: "minute",
  minuteStep: 1,
  secondStep: 1,
  triggerRef: {current: null},
  anchorRef: {current: null},
});

/* -------------------------------------------------------------------------------------------------
 * TimePicker Root
 * -----------------------------------------------------------------------------------------------*/
interface TimePickerRootProps<T extends TimeValue = TimeValue>
  extends Omit<ComponentPropsWithRef<typeof TimeFieldPrimitive<T>>, "value" | "defaultValue" | "onChange">,
    TimePickerVariants {
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (value: T | null) => void;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  minuteStep?: number;
  secondStep?: number;
  dynamicPress?: DynamicPressMode;
}

const TimePickerRoot = <T extends TimeValue = TimeValue>({
  children,
  className,
  defaultOpen,
  defaultValue,
  dynamicPress,
  granularity = "minute",
  hourCycle,
  isDisabled,
  isOpen,
  isReadOnly,
  maxValue,
  minValue,
  minuteStep = 1,
  onChange,
  onOpenChange,
  ref,
  secondStep = 1,
  value: valueProp,
  variant,
  ...props
}: TimePickerRootProps<T>) => {
  const slots = useMemo(() => timePickerVariants({variant}), [variant]);
  const [value, setValue] = useControlledState<TimeValue | null>(
    valueProp as TimeValue | null | undefined,
    (defaultValue ?? null) as TimeValue | null,
    onChange as ((v: TimeValue | null) => void) | undefined,
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldRestoreFocusToTriggerRef = useRef(false);
  const cleanupKeyDownRef = useRef<(() => void) | null>(null);

  const syncKeyDownListener = React.useCallback((open: boolean) => {
    cleanupKeyDownRef.current?.();
    cleanupKeyDownRef.current = null;
    if (!open || typeof window === "undefined") return;

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey && !event.altKey) {
        shouldRestoreFocusToTriggerRef.current = true;
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown, true);
    cleanupKeyDownRef.current = () => {
      window.removeEventListener("keydown", handleGlobalKeyDown, true);
    };
  }, []);

  useEffect(() => () => cleanupKeyDownRef.current?.(), []);

  const handleOpenChange = React.useCallback(
    (nextIsOpen: boolean) => {
      syncKeyDownListener(nextIsOpen);

      if (!nextIsOpen && shouldRestoreFocusToTriggerRef.current) {
        window.requestAnimationFrame(() => {
          triggerRef.current?.focus();
        });
      }

      shouldRestoreFocusToTriggerRef.current = false;
      onOpenChange?.(nextIsOpen);
    },
    [onOpenChange, syncKeyDownListener],
  );

  const overlayState = useOverlayTriggerState({
    isOpen,
    defaultOpen,
    onOpenChange: handleOpenChange,
  });

  // Anchor the popover to the field's DateInputGroup (matching DatePicker's groupRef),
  // falling back to the trigger button or TimePicker root.
  const anchorRef = useMemo<React.RefObject<Element | null>>(
    () => ({
      get current() {
        return (
          rootRef.current?.querySelector<Element>('[data-slot="date-input-group"]') ??
          triggerRef.current ??
          rootRef.current
        );
      },
    }),
    [],
  );

  const mergedRootRef = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const isGlass = isGlassVariant(variant);
  const resolvedDynamicPress = dynamicPress ?? (isGlass ? "no-hover" : undefined);

  const setTimeValue = React.useCallback(
    (next: TimeValue | null) => {
      setValue(next);
    },
    [setValue],
  );

  const contextValue = useMemo<TimePickerContextValue>(
    () => ({
      slots,
      isGlass,
      variant,
      dynamicPress: resolvedDynamicPress,
      isDisabled,
      isReadOnly,
      value,
      setValue: setTimeValue,
      hourCycle,
      granularity,
      minuteStep: Math.max(1, Math.floor(minuteStep)),
      secondStep: Math.max(1, Math.floor(secondStep)),
      minValue,
      maxValue,
      triggerRef,
      anchorRef,
      overlayState,
    }),
    [
      slots,
      isGlass,
      variant,
      resolvedDynamicPress,
      isDisabled,
      isReadOnly,
      value,
      setTimeValue,
      hourCycle,
      granularity,
      minuteStep,
      secondStep,
      minValue,
      maxValue,
      anchorRef,
      overlayState,
    ],
  );

  const popoverContextValue = useMemo(
    () => ({
      triggerRef: anchorRef,
      placement: "bottom" as const,
    }),
    [anchorRef],
  );

  return (
    <TimePickerContext value={contextValue}>
      <OverlayTriggerStateContext value={overlayState}>
        <PopoverContext value={popoverContextValue}>
          <TimeFieldPrimitive
            ref={mergedRootRef}
            data-open={dataAttr(overlayState.isOpen)}
            data-required={dataAttr(props.isRequired)}
            data-slot="time-picker"
            granularity={granularity}
            hourCycle={hourCycle}
            isDisabled={isDisabled}
            isReadOnly={isReadOnly}
            maxValue={maxValue}
            minValue={minValue}
            value={value as T | null}
            onChange={(next) => setValue(next as TimeValue | null)}
            {...props}
            className={composeTwRenderProps(className, slots?.base())}
          >
            {(values) => (
              <DynamicPressFieldContext value={resolvedDynamicPress}>
                <NestedFieldAppearanceContext
                  value={{variant: variant ?? undefined, dynamicPress: resolvedDynamicPress}}
                >
                  {typeof children === "function" ? children(values) : children}
                </NestedFieldAppearanceContext>
              </DynamicPressFieldContext>
            )}
          </TimeFieldPrimitive>
        </PopoverContext>
      </OverlayTriggerStateContext>
    </TimePickerContext>
  );
};

TimePickerRoot.displayName = "GroundUI.TimePicker";

/* -------------------------------------------------------------------------------------------------
 * TimePicker Trigger
 * -----------------------------------------------------------------------------------------------*/
interface TimePickerTriggerProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {}

const TimePickerTrigger = ({
  children,
  className,
  onPress,
  ref,
  ...props
}: TimePickerTriggerProps) => {
  const {dynamicPress, isDisabled, isGlass, isReadOnly, overlayState, slots, triggerRef, variant} =
    use(TimePickerContext);
  const hasFieldSurface = use(FieldSurfaceContext);
  const hasFieldGroup = use(DynamicPressGroupContext);
  const disabled = Boolean(isDisabled || isReadOnly || props.isDisabled);
  const dynamicRef = useDynamicPressSurface<HTMLButtonElement>(
    hasFieldGroup || disabled ? false : dynamicPress,
  );

  const contextRefCallback = React.useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
    },
    [triggerRef],
  );
  const mergedRef = useMemo(
    () => mergeRefs(contextRefCallback, dynamicRef, ref),
    [contextRefCallback, dynamicRef, ref],
  );

  return (
    <ButtonPrimitive
      ref={mergedRef}
      aria-expanded={overlayState?.isOpen ?? false}
      aria-haspopup="dialog"
      className={composeTwRenderProps(
        className,
        [slots?.trigger(), isGlass && !hasFieldSurface ? getGlassFieldClassName(variant) : ""].join(
          " ",
        ),
      )}
      data-open={dataAttr(overlayState?.isOpen)}
      data-slot="time-picker-trigger"
      isDisabled={disabled}
      onPress={(event) => {
        onPress?.(event);
        overlayState?.toggle();
      }}
      {...props}
    >
      {(values) => (
        <>
          {typeof children === "function" ? children(values) : children}
          <GlassOutline isGlass={isGlass && !hasFieldSurface} />
        </>
      )}
    </ButtonPrimitive>
  );
};

TimePickerTrigger.displayName = "GroundUI.TimePicker.Trigger";

/* -------------------------------------------------------------------------------------------------
 * TimePicker Trigger Indicator
 * -----------------------------------------------------------------------------------------------*/
interface TimePickerTriggerIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: React.ReactNode;
  className?: string;
}

const TimePickerTriggerIndicator = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ...props
}: TimePickerTriggerIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof TimePickerTriggerIndicatorProps<E>>) => {
  const {slots} = use(TimePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      className={composeSlotClassName(slots?.triggerIndicator, className)}
      data-slot="time-picker-trigger-indicator"
      {...(props as any)}
    >
      {children || <IconClock />}
    </dom.span>
  );
};

TimePickerTriggerIndicator.displayName = "GroundUI.TimePicker.TriggerIndicator";

/* -------------------------------------------------------------------------------------------------
 * TimePicker Wheel Column (soft scroll + magnetic snap-to-select)
 * -----------------------------------------------------------------------------------------------*/
interface TimeWheelItem {
  key: string | number;
  label: string;
  disabled: boolean;
}

function TimeWheelColumn({
  isOpen,
  items,
  label,
  onSelectIndex,
  selectedIndex,
  slots,
}: {
  isOpen: boolean;
  items: TimeWheelItem[];
  label: string;
  onSelectIndex: (index: number) => void;
  selectedIndex: number;
  slots?: ReturnType<typeof timePickerVariants>;
}) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const listRef = useRef<HTMLDivElement | null>(null);
  const suppressScrollRef = useRef(false);
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const snapControlRef = useRef<AnimationPlaybackControls | null>(null);
  const selectedIndexRef = useRef(selectedIndex);
  selectedIndexRef.current = selectedIndex;

  const getStepPx = (container: HTMLElement): number => {
    const firstOption = container.querySelector<HTMLElement>('[data-slot="time-picker-option"]');
    return firstOption && firstOption.offsetHeight > 0 ? firstOption.offsetHeight : 32;
  };

  const stopSnap = () => {
    clearTimeout(snapTimerRef.current);
    snapControlRef.current?.stop();
    snapControlRef.current = null;
    suppressScrollRef.current = false;
  };

  const animateScrollToIndex = (index: number) => {
    const container = listRef.current;
    if (!container) return;
    const stepPx = getStepPx(container);
    const targetTop = index * stepPx;
    const currentTop = container.scrollTop;
    stopSnap();
    if (Math.abs(currentTop - targetTop) <= 0.5) return;

    if (reducedMotion) {
      suppressScrollRef.current = true;
      container.scrollTop = targetTop;
      requestAnimationFrame(() => {
        suppressScrollRef.current = false;
      });
      return;
    }

    suppressScrollRef.current = true;
    snapControlRef.current = animate(currentTop, targetTop, {
      type: "spring",
      stiffness: 240,
      damping: 30,
      mass: 0.8,
      onUpdate: (latest) => {
        container.scrollTop = latest;
      },
      onComplete: () => {
        container.scrollTop = targetTop;
        snapControlRef.current = null;
        requestAnimationFrame(() => {
          suppressScrollRef.current = false;
        });
      },
    });
  };

  // Position the wheel on the currently selected item immediately when opened.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const container = listRef.current;
    if (!container) return;
    stopSnap();
    const targetIndex = Math.max(0, selectedIndexRef.current);
    const stepPx = getStepPx(container);
    suppressScrollRef.current = true;
    container.scrollTop = targetIndex * stepPx;
    const frame = requestAnimationFrame(() => {
      suppressScrollRef.current = false;
    });
    return () => {
      cancelAnimationFrame(frame);
      stopSnap();
    };
  }, [isOpen]);

  const handleScroll = () => {
    if (suppressScrollRef.current) return;
    const container = listRef.current;
    if (!container || items.length === 0) return;
    const stepPx = getStepPx(container);
    const nextIndex = Math.max(0, Math.min(items.length - 1, Math.round(container.scrollTop / stepPx)));
    if (nextIndex !== selectedIndexRef.current && !items[nextIndex]?.disabled) {
      onSelectIndex(nextIndex);
    }
    clearTimeout(snapTimerRef.current);
    snapTimerRef.current = setTimeout(() => {
      const liveContainer = listRef.current;
      if (!liveContainer || items.length === 0) return;
      const liveStep = getStepPx(liveContainer);
      const settleIndex = Math.max(
        0,
        Math.min(items.length - 1, Math.round(liveContainer.scrollTop / liveStep)),
      );
      if (!items[settleIndex]?.disabled && settleIndex !== selectedIndexRef.current) {
        onSelectIndex(settleIndex);
      }
      animateScrollToIndex(settleIndex);
    }, 90);
  };

  const handleOptionClick = (index: number) => {
    if (items[index]?.disabled) return;
    onSelectIndex(index);
    animateScrollToIndex(index);
  };

  return (
    <div className={slots?.column()} data-slot="time-picker-column">
      <ScrollShadow
        ref={listRef}
        hideScrollBar
        aria-label={label}
        className={slots?.columnList()}
        data-slot="time-picker-column-list"
        orientation="vertical"
        role="listbox"
        size={40}
        onPointerDown={stopSnap}
        onScroll={handleScroll}
        onTouchStart={stopSnap}
        onWheel={stopSnap}
      >
        {items.map((item, index) => {
          const isSelected = index === selectedIndex;
          return (
            <button
              key={item.key}
              aria-selected={isSelected}
              className={slots?.option()}
              data-disabled={dataAttr(item.disabled)}
              data-selected={dataAttr(isSelected)}
              data-slot="time-picker-option"
              disabled={item.disabled}
              role="option"
              type="button"
              onClick={() => handleOptionClick(index)}
            >
              {item.label}
            </button>
          );
        })}
      </ScrollShadow>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * TimePicker Panel
 * -----------------------------------------------------------------------------------------------*/
interface TimePickerPanelProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  hourLabel?: string;
  minuteLabel?: string;
  secondLabel?: string;
  periodLabel?: string;
  amLabel?: string;
  pmLabel?: string;
}

const TimePickerPanel = ({
  amLabel = "AM",
  className,
  hourLabel = "Hour",
  minuteLabel = "Min",
  periodLabel = "Period",
  pmLabel = "PM",
  secondLabel = "Sec",
  ...props
}: TimePickerPanelProps) => {
  const {
    granularity,
    hourCycle: explicitHourCycle,
    isDisabled,
    isReadOnly,
    maxValue,
    minValue,
    minuteStep,
    overlayState,
    secondStep,
    setValue,
    slots,
    value,
  } = use(TimePickerContext);
  const {locale} = useLocale();
  const hourCycle = resolveHourCycle(locale, explicitHourCycle);
  const is12Hour = hourCycle === 12;
  const showMinutes = granularity === "minute" || granularity === "second";
  const showSeconds = granularity === "second";
  const isOpen = Boolean(overlayState?.isOpen);

  const selectedHour24 = value?.hour ?? null;
  const selectedMinute = value?.minute ?? null;
  const selectedSecond = value?.second ?? null;
  const selectedPeriod: "AM" | "PM" = selectedHour24 !== null && selectedHour24 >= 12 ? "PM" : "AM";
  const selectedDisplayHour =
    selectedHour24 === null
      ? null
      : is12Hour
        ? selectedHour24 % 12 === 0
          ? 12
          : selectedHour24 % 12
        : selectedHour24;

  const hours = useMemo(
    () => (is12Hour ? Array.from({length: 12}, (_, i) => i + 1) : Array.from({length: 24}, (_, i) => i)),
    [is12Hour],
  );
  const minutes = useMemo(() => {
    const list: number[] = [];
    for (let m = 0; m < 60; m += minuteStep) list.push(m);
    return list;
  }, [minuteStep]);
  const seconds = useMemo(() => {
    const list: number[] = [];
    for (let s = 0; s < 60; s += secondStep) list.push(s);
    return list;
  }, [secondStep]);

  const toHour24 = (displayHour: number, period: "AM" | "PM"): number => {
    if (!is12Hour) return displayHour;
    if (period === "AM") return displayHour === 12 ? 0 : displayHour;
    return displayHour === 12 ? 12 : displayHour + 12;
  };

  const commitTime = (nextHour: number, nextMinute: number, nextSecond: number) => {
    if (isDisabled || isReadOnly) return;
    setValue(buildUpdatedTime(value, {hour: nextHour, minute: nextMinute, second: nextSecond}));
  };

  const hourItems: TimeWheelItem[] = hours.map((displayHour) => {
    const h24 = toHour24(displayHour, selectedPeriod);
    return {
      key: displayHour,
      label: pad2(displayHour),
      disabled:
        Boolean(isDisabled || isReadOnly) ||
        !isTimeWithinBounds(h24, selectedMinute ?? 0, selectedSecond ?? 0, minValue, maxValue),
    };
  });

  const minuteItems: TimeWheelItem[] = minutes.map((minute) => {
    const h24 = selectedHour24 ?? (is12Hour ? (selectedPeriod === "PM" ? 12 : 0) : 0);
    return {
      key: minute,
      label: pad2(minute),
      disabled:
        Boolean(isDisabled || isReadOnly) ||
        !isTimeWithinBounds(h24, minute, selectedSecond ?? 0, minValue, maxValue),
    };
  });

  const secondItems: TimeWheelItem[] = seconds.map((second) => {
    const h24 = selectedHour24 ?? (is12Hour ? (selectedPeriod === "PM" ? 12 : 0) : 0);
    return {
      key: second,
      label: pad2(second),
      disabled:
        Boolean(isDisabled || isReadOnly) ||
        !isTimeWithinBounds(h24, selectedMinute ?? 0, second, minValue, maxValue),
    };
  });

  const periodValues = ["AM", "PM"] as const;
  const periodItems: TimeWheelItem[] = periodValues.map((period) => {
    const h24 = toHour24(selectedDisplayHour ?? 12, period);
    return {
      key: period,
      label: period === "AM" ? amLabel : pmLabel,
      disabled:
        Boolean(isDisabled || isReadOnly) ||
        !isTimeWithinBounds(h24, selectedMinute ?? 0, selectedSecond ?? 0, minValue, maxValue),
    };
  });

  const selectedHourIndex = selectedDisplayHour === null ? -1 : hours.indexOf(selectedDisplayHour);
  const selectedMinuteIndex = selectedMinute === null ? -1 : minutes.indexOf(selectedMinute);
  const selectedSecondIndex = selectedSecond === null ? -1 : seconds.indexOf(selectedSecond);
  const selectedPeriodIndex = value === null ? -1 : periodValues.indexOf(selectedPeriod);

  return (
    <div
      className={composeSlotClassName(slots?.panel, className)}
      data-slot="time-picker-panel"
      {...props}
    >
      <div
        aria-hidden="true"
        className={slots?.indicator()}
        data-slot="time-picker-indicator"
      />

      <TimeWheelColumn
        isOpen={isOpen}
        items={hourItems}
        label={hourLabel}
        selectedIndex={selectedHourIndex}
        slots={slots}
        onSelectIndex={(index) => {
          const displayHour = hours[index];
          if (displayHour === undefined) return;
          commitTime(toHour24(displayHour, selectedPeriod), selectedMinute ?? 0, selectedSecond ?? 0);
        }}
      />

      {showMinutes && (
        <>
          <span
            aria-hidden="true"
            className={slots?.separator()}
            data-slot="time-picker-separator"
          >
            :
          </span>
          <TimeWheelColumn
            isOpen={isOpen}
            items={minuteItems}
            label={minuteLabel}
            selectedIndex={selectedMinuteIndex}
            slots={slots}
            onSelectIndex={(index) => {
              const minute = minutes[index];
              if (minute === undefined) return;
              commitTime(
                selectedHour24 ?? (is12Hour ? (selectedPeriod === "PM" ? 12 : 0) : 0),
                minute,
                selectedSecond ?? 0,
              );
            }}
          />
        </>
      )}

      {showSeconds && (
        <>
          <span
            aria-hidden="true"
            className={slots?.separator()}
            data-slot="time-picker-separator"
          >
            :
          </span>
          <TimeWheelColumn
            isOpen={isOpen}
            items={secondItems}
            label={secondLabel}
            selectedIndex={selectedSecondIndex}
            slots={slots}
            onSelectIndex={(index) => {
              const second = seconds[index];
              if (second === undefined) return;
              commitTime(
                selectedHour24 ?? (is12Hour ? (selectedPeriod === "PM" ? 12 : 0) : 0),
                selectedMinute ?? 0,
                second,
              );
            }}
          />
        </>
      )}

      {is12Hour && (
        <TimeWheelColumn
          isOpen={isOpen}
          items={periodItems}
          label={periodLabel}
          selectedIndex={selectedPeriodIndex}
          slots={slots}
          onSelectIndex={(index) => {
            const period = periodValues[index];
            if (!period) return;
            commitTime(
              toHour24(selectedDisplayHour ?? 12, period),
              selectedMinute ?? 0,
              selectedSecond ?? 0,
            );
          }}
        />
      )}
    </div>
  );
};

TimePickerPanel.displayName = "GroundUI.TimePicker.Panel";

/* -------------------------------------------------------------------------------------------------
 * TimePicker Popover
 * -----------------------------------------------------------------------------------------------*/
interface TimePickerPopoverProps
  extends Omit<ComponentPropsWithRef<typeof PopoverPrimitive>, "children" | "surfaceMotion"> {
  children?: React.ReactNode;
}

const TimePickerPopover = ({
  children,
  className,
  placement = "bottom",
  ...props
}: TimePickerPopoverProps) => {
  const {slots, variant} = use(TimePickerContext);

  return (
    <SurfaceContext
      value={{
        variant: (variant === "secondary" ? "secondary" : "default") as SurfaceVariants["variant"],
      }}
    >
      <PopoverPrimitive
        {...props}
        className={composeTwRenderProps(
          className,
          [slots?.popover(), getGlassSurfaceClassName(variant)].join(" "),
        )}
        data-slot="time-picker-popover"
        data-trigger-variant={variant === "secondary" || variant === "ghost" ? variant : undefined}
        placement={placement}
        surfaceMotion={SELECT_POPOVER_SURFACE_MOTION}
      >
        {children ?? <TimePickerPanel />}
      </PopoverPrimitive>
    </SurfaceContext>
  );
};

TimePickerPopover.displayName = "GroundUI.TimePicker.Popover";

/* -------------------------------------------------------------------------------------------------
 * Exports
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
  TimePickerTriggerProps,
  TimePickerTriggerIndicatorProps,
  TimePickerPopoverProps,
  TimePickerPanelProps,
};
