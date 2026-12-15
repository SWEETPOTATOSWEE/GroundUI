"use client";

import {AnchoredPopover as PopoverPrimitive} from "../../utils/anchored-popover";

import type {SurfaceVariants} from "../surface";
import type {ColorPickerVariants} from "@groundui/styles";
import type {ComponentPropsWithRef} from "react";
import type {ColorPickerProps as ColorPickerPrimitiveProps} from "react-aria-components/ColorPicker";

import {colorPickerVariants} from "@groundui/styles";
import React, {createContext, use, useEffect, useId, useState} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {ColorPicker as ColorPickerPrimitive, ColorPickerStateContext} from "react-aria-components/ColorPicker";
import {parseColor} from "react-stately/Color";
import {
  DialogTrigger as DialogTriggerPrimitive,
} from "react-aria-components/Popover";

import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {SELECT_POPOVER_SURFACE_MOTION} from "../../utils/select-popover-anchor";
import {SurfaceContext} from "../surface";
import {ColorField} from "../color-field";
import {ColorSwatch} from "../color-swatch";
import {Slider} from "../slider";
import {colorToOklch, oklchToHex} from "./oklch";

/* -------------------------------------------------------------------------------------------------
 * ColorPicker Context
 * -----------------------------------------------------------------------------------------------*/
type ColorPickerContext = {
  slots?: ReturnType<typeof colorPickerVariants>;
  format?: ColorPickerFormat;
};

const ColorPickerContext = createContext<ColorPickerContext>({});

/* -------------------------------------------------------------------------------------------------
 * ColorPicker Root
 * -----------------------------------------------------------------------------------------------*/
type ColorPickerFormat = "hex" | "oklch" | "rgb" | "hsl" | "hsb";

interface ColorPickerRootProps
  extends Omit<ColorPickerPrimitiveProps, "children">, ColorPickerVariants {
  /** Additional class name for the wrapper element */
  className?: string;
  /** Content of the color picker (Trigger, Popover, etc.) */
  children: React.ReactNode;
  /** Format used by ColorPicker.ValueField. Defaults to hex. */
  format?: ColorPickerFormat;
}

const ColorPickerRoot = ({children, className, format = "hex", ...props}: ColorPickerRootProps) => {
  const slots = React.useMemo(() => colorPickerVariants(), []);
  const contextValue = React.useMemo(() => ({slots, format}), [slots, format]);

  return (
    <ColorPickerContext value={contextValue}>
      <ColorPickerPrimitive {...props}>
        <DialogTriggerPrimitive>
          <div className={composeSlotClassName(slots?.base, className)} data-slot="color-picker">
            {children}
          </div>
        </DialogTriggerPrimitive>
      </ColorPickerPrimitive>
    </ColorPickerContext>
  );
};

/** Displays the input selected by the ColorPicker's format prop. */
const ColorPickerValueField = ({className, format: overrideFormat}: {className?: string; format?: ColorPickerFormat}) => {
  const {format: contextFormat = "hex"} = use(ColorPickerContext);
  const format = overrideFormat ?? contextFormat;
  if (format === "oklch") return <ColorPickerOklchField className={className} />;
  if (format !== "hex") return <ColorPickerChannelField key={format} format={format} className={className} />;
  return (
    <ColorField aria-label="Hex color" className={["color-picker__value-field", className].filter(Boolean).join(" ")}>
      <label>HEX</label>
      <ColorField.Group variant="secondary">
        <ColorField.Prefix><ColorSwatch size="xs" /></ColorField.Prefix>
        <ColorField.Input />
      </ColorField.Group>
    </ColorField>
  );
};

const channelDefinitions = {
  rgb: [["red", "R", ""], ["green", "G", ""], ["blue", "B", ""]],
  hsl: [["hue", "H", "°"], ["saturation", "S", "%"], ["lightness", "L", "%"]],
  hsb: [["hue", "H", "°"], ["saturation", "S", "%"], ["brightness", "B", "%"]],
} as const;

const ColorPickerChannelField = ({format, className}: {format: "rgb" | "hsl" | "hsb"; className?: string}) => {
  const state = use(ColorPickerStateContext);
  const id = useId();
  const channels = channelDefinitions[format];
  const color = state?.color.toFormat(format);
  const values = channels.map(([channel]) => color ? String(Math.round(color.getChannelValue(channel) * 10) / 10) : "");
  const [draft, setDraft] = useState(values);
  const [editing, setEditing] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const serialized = values.join("|");

  useEffect(() => {
    if (!editing && !invalid) setDraft(serialized.split("|"));
  }, [serialized, editing, invalid]);

  const commit = () => {
    if (!color || !state) return;
    const numbers = draft.map((part) => part.trim() === "" ? NaN : Number(part));
    if (numbers.some((number, index) => {
      const range = color.getChannelRange(channels[index]![0]);
      return !Number.isFinite(number) || number < range.minValue || number > range.maxValue;
    })) {setInvalid(true); return;}
    if (draft.join("|") === serialized) {setInvalid(false); return;}
    let next = color;
    channels.forEach(([channel], index) => {next = next.withChannelValue(channel, numbers[index]!);});
    state.setColor(next);
    setInvalid(false);
  };

  return (
    <fieldset className={["color-picker__oklch-field", className].filter(Boolean).join(" ")}>
      <legend>{format.toUpperCase()}</legend>
      <div className="color-picker__oklch-channels">
        {channels.map(([name, short, unit], index) => (
          <div className="color-picker__channel" key={name}>
            <span>{short}{unit && ` (${unit})`}</span>
            <Slider aria-label={`${name} slider`} minValue={color?.getChannelRange(name).minValue ?? 0}
              maxValue={color?.getChannelRange(name).maxValue ?? 100} step={format === "rgb" ? 1 : 0.1}
              value={color?.getChannelValue(name) ?? 0}
              onChange={(nextValue) => {
                if (!color || !state) return;
                setInvalid(false);
                setEditing(false);
                state.setColor(color.withChannelValue(name, Array.isArray(nextValue) ? nextValue[0]! : nextValue));
              }}
            ><Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track></Slider>
            <input aria-label={`${name}${unit ? ` (${unit})` : ""}`} aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined} type="text" inputMode="decimal" value={draft[index]}
              onFocus={() => setEditing(true)}
              onChange={(event) => {const next = event.target.value; setDraft((previous) => previous.map((part, i) => i === index ? next : part)); setInvalid(false);}}
              onBlur={() => {setEditing(false); commit();}}
              onKeyDown={(event) => {
                if (event.key === "Enter") {event.preventDefault(); event.currentTarget.blur();}
                if (event.key === "Escape") {event.stopPropagation(); setDraft(values); setInvalid(false);}
              }}
            />
          </div>
        ))}
      </div>
      {invalid && <span id={`${id}-error`} role="alert">Enter values within the allowed range.</span>}
    </fieldset>
  );
};

/* -------------------------------------------------------------------------------------------------
 * ColorPicker Trigger
 * -----------------------------------------------------------------------------------------------*/
interface ColorPickerTriggerProps extends ComponentPropsWithRef<typeof ButtonPrimitive> {}

const ColorPickerTrigger = ({children, className, ...props}: ColorPickerTriggerProps) => {
  const {slots} = use(ColorPickerContext);

  return (
    <ButtonPrimitive
      className={composeTwRenderProps(className, slots?.trigger())}
      data-slot="color-picker-trigger"
      {...props}
    >
      {(values) => <>{typeof children === "function" ? children(values) : children}</>}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * ColorPicker Popover
 * -----------------------------------------------------------------------------------------------*/
interface ColorPickerPopoverProps extends Omit<
  ComponentPropsWithRef<typeof PopoverPrimitive>,
  "children" | "surfaceMotion"
> {
  children: React.ReactNode;
}

const ColorPickerPopover = ({
  children,
  className,
  placement = "bottom left",
  ...props
}: ColorPickerPopoverProps) => {
  const {slots} = use(ColorPickerContext);

  return (
    <SurfaceContext
      value={{
        variant: "default" as SurfaceVariants["variant"],
      }}
    >
      <PopoverPrimitive
        {...props}
        className={composeTwRenderProps(className, slots?.popover())}
        data-slot="color-picker-popover"
        placement={placement}
        surfaceMotion={SELECT_POPOVER_SURFACE_MOTION}
      >
        {children}
      </PopoverPrimitive>
    </SurfaceContext>
  );
};

interface ColorPickerOklchFieldProps {
  className?: string;
  label?: string;
}

/** Editable OKLCH representation of the picker's current sRGB color. */
const ColorPickerOklchField = ({className, label = "OKLCH"}: ColorPickerOklchFieldProps) => {
  const state = use(ColorPickerStateContext);
  const id = useId();
  const value = state?.color ? colorToOklch(state.color) : "";
  const valuesFromColor = (color: string): [string, string, string] => {
    const match = color.match(/^oklch\(([^%]+)% ([^ ]+) ([^)]+)\)$/);
    return match ? [match[1]!, match[2]!, match[3]!] : ["", "", ""];
  };
  const [draft, setDraft] = useState(() => valuesFromColor(value));
  const [editing, setEditing] = useState(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (!editing && !invalid) setDraft(valuesFromColor(value));
  }, [value, editing, invalid]);

  const commit = () => {
    if (draft.some((part) => part.trim() === "")) {setInvalid(true); return;}
    if (draft.every((part, index) => part === valuesFromColor(value)[index])) {
      setInvalid(false);
      return;
    }
    const hex = oklchToHex(`oklch(${draft[0]}% ${draft[1]} ${draft[2]})`);
    if (!hex || !state) {
      setInvalid(true);
      return;
    }
    const alpha = state.color.getChannelValue("alpha");
    const color = parseColor(hex).toFormat("rgba").withChannelValue("alpha", alpha);
    state.setColor(color);
    setDraft(valuesFromColor(colorToOklch(color)));
    setInvalid(false);
  };

  return (
    <fieldset className={["color-picker__oklch-field", className].filter(Boolean).join(" ")}>
      <legend>{label}</legend>
      <div className="color-picker__oklch-channels">
        {([ ["Lightness", "L", "%"], ["Chroma", "C", ""], ["Hue", "H", "°"] ] as const).map(([name, short, unit], index) => (
          <div className="color-picker__channel" key={short}>
            <span>{short}{unit && ` (${unit})`}</span>
            <Slider aria-label={`${name} slider`} minValue={0}
              maxValue={index === 0 ? 100 : index === 1 ? Math.max(0.4, Number(valuesFromColor(value)[1]) || 0) : 360}
              step={index === 1 ? 0.001 : 0.1}
              value={Number(valuesFromColor(value)[index]) || 0}
              onChange={(nextValue) => {
                if (!state) return;
                const parts = valuesFromColor(value);
                parts[index] = String(Array.isArray(nextValue) ? nextValue[0] : nextValue);
                const hex = oklchToHex(`oklch(${parts[0]}% ${parts[1]} ${parts[2]})`);
                if (!hex) return;
                const alpha = state.color.getChannelValue("alpha");
                setInvalid(false);
                setEditing(false);
                state.setColor(parseColor(hex).toFormat("rgba").withChannelValue("alpha", alpha));
              }}
            ><Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track></Slider>
            <input
              aria-label={`${name}${unit ? ` (${unit})` : ""}`}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              type="text"
              inputMode="decimal"
              value={draft[index]}
              onFocus={() => setEditing(true)}
              onChange={(event) => {const next = event.target.value; setDraft((previous) => previous.map((part, i) => i === index ? next : part) as [string, string, string]); setInvalid(false);}}
              onBlur={() => {setEditing(false); commit();}}
              onKeyDown={(event) => {
                if (event.key === "Enter") {event.preventDefault(); event.currentTarget.blur();}
                if (event.key === "Escape") {event.stopPropagation(); setDraft(valuesFromColor(value)); setInvalid(false);}
              }}
            />
          </div>
        ))}
      </div>
      {invalid && <span id={`${id}-error`} role="alert">Enter L from 0 to 100, C from 0 to 4, and a numeric hue.</span>}
    </fieldset>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {ColorPickerRoot, ColorPickerTrigger, ColorPickerPopover, ColorPickerOklchField, ColorPickerValueField};

export type {ColorPickerRootProps, ColorPickerTriggerProps, ColorPickerPopoverProps, ColorPickerOklchFieldProps, ColorPickerFormat};
