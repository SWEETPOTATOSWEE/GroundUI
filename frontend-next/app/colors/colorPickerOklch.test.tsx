// @vitest-environment jsdom
import {describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import {parseColor} from "react-stately/Color";
import {ColorPickerStateContext} from "react-aria-components/ColorPicker";
import {ColorPickerOklchField, ColorPickerRoot, ColorPickerTrigger, ColorPickerValueField} from "../../../vendor/groundui/packages/react/src/components/color-picker/color-picker";
import {colorToOklch, oklchToHex} from "../../../vendor/groundui/packages/react/src/components/color-picker/oklch";

describe("ColorPicker OKLCH", () => {
  it("round trips representative sRGB colors and rejects malformed input", () => {
    for (const hex of ["#000000", "#ffffff", "#3b82f6", "#f43f5e"]) {
      const roundTrip = oklchToHex(colorToOklch(parseColor(hex)));
      const original = parseColor(hex).toFormat("rgb");
      const result = parseColor(roundTrip!).toFormat("rgb");
      for (const channel of ["red", "green", "blue"] as const) {
        expect(Math.abs(result.getChannelValue(channel) - original.getChannelValue(channel))).toBeLessThanOrEqual(2);
      }
    }
    expect(oklchToHex("oklch(101% 0.1 20)")).toBeNull();
    expect(oklchToHex("invalid")).toBeNull();
  });

  it("commits channel edits and reports invalid values without changing the color", () => {
    const setColor = vi.fn();
    render(<ColorPickerStateContext.Provider value={{color: parseColor("#3b82f6"), setColor}}>
      <ColorPickerOklchField />
    </ColorPickerStateContext.Provider>);
    const input = screen.getByLabelText("Lightness (%)");
    fireEvent.focus(input);
    fireEvent.change(input, {target: {value: "50"}});
    fireEvent.blur(input);
    expect(setColor).toHaveBeenCalledOnce();
    expect(setColor.mock.calls[0][0].toString("hex").toLowerCase()).toBe(oklchToHex("oklch(50% 0.188 259.8)"));
    fireEvent.focus(input);
    fireEvent.change(input, {target: {value: "101"}});
    fireEvent.blur(input);
    expect(screen.getByRole("alert")).toBeDefined();
    expect(setColor).toHaveBeenCalledOnce();
  });

  it.each([
    ["hex", "Hex color"], ["rgb", "red"], ["hsl", "lightness (%)"],
    ["hsb", "brightness (%)"], ["oklch", "Lightness (%)"],
  ] as const)("renders the developer-selected %s input", (format, label) => {
    render(<ColorPickerRoot format={format} defaultValue={parseColor("#3b82f6")}><ColorPickerTrigger>Open</ColorPickerTrigger><ColorPickerValueField /></ColorPickerRoot>);
    expect(screen.getByLabelText(label)).toBeDefined();
  });

  it("updates the color from an RGB channel and retains alpha", () => {
    const onChange = vi.fn();
    render(<ColorPickerRoot format="rgb" defaultValue={parseColor("#3b82f680")} onChange={onChange}><ColorPickerTrigger>Open</ColorPickerTrigger><ColorPickerValueField /></ColorPickerRoot>);
    const red = screen.getByLabelText("red");
    fireEvent.focus(red);
    fireEvent.change(red, {target: {value: "100"}});
    fireEvent.blur(red);
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.calls[0][0].getChannelValue("red")).toBe(100);
    expect(onChange.mock.calls[0][0].getChannelValue("alpha")).toBeCloseTo(128 / 255);
  });

  it("updates channel values with the shared Slider component", () => {
    const onChange = vi.fn();
    render(<ColorPickerRoot format="rgb" defaultValue={parseColor("#3b82f6")} onChange={onChange}><ColorPickerTrigger>Open</ColorPickerTrigger><ColorPickerValueField /></ColorPickerRoot>);
    const slider = screen.getByRole("slider", {name: "red slider"});
    expect(slider.closest('[data-slot="slider"]')).not.toBeNull();
    fireEvent.change(slider, {target: {value: "100"}});
    expect(onChange.mock.calls[0][0].getChannelValue("red")).toBe(100);
  });
});
