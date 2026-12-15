// @vitest-environment jsdom
import {describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import {parseColor} from "@groundui/react";
import {HslColorArea} from "./_components/HslColorArea";

describe("HSL color area", () => {
  it("adjusts saturation and lightness without changing hue or alpha", () => {
    const onChange = vi.fn();
    const context = {createImageData: (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData: vi.fn()};
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    render(<HslColorArea color={parseColor("hsla(200, 50%, 50%, 0.5)")} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("application"), {key: "ArrowRight"});
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.calls[0][0].getChannelValue("saturation")).toBe(51);
    expect(onChange.mock.calls[0][0].getChannelValue("hue")).toBe(200);
    expect(onChange.mock.calls[0][0].getChannelValue("alpha")).toBeCloseTo(0.5);
    canvas.mockRestore();
  });

  it("does not redraw the gradient when only saturation or lightness changes", () => {
    const context = {createImageData: (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData: vi.fn()};
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const {rerender} = render(<HslColorArea color={parseColor("hsl(200, 50%, 50%)")} onChange={() => {}} />);
    rerender(<HslColorArea color={parseColor("hsl(200, 80%, 30%)")} onChange={() => {}} />);
    expect(context.putImageData).toHaveBeenCalledTimes(1);
    rerender(<HslColorArea color={parseColor("hsl(240, 80%, 30%)")} onChange={() => {}} />);
    expect(context.putImageData).toHaveBeenCalledTimes(2);
    canvas.mockRestore();
  });
});
