// @vitest-environment jsdom
import {useState} from "react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import {OklchEditor} from "./_components/OklchEditor";
import {inGamut, mapToGamut, srgbHex, type OklchValue} from "./_components/oklchDisplay";

describe("OKLCH display", () => {
  it("maps out-of-gamut colors by chroma without altering the requested color", () => {
    const original = {l: 70, c: 0.35, h: 250};
    expect(inGamut(original, "srgb")).toBe(false);
    const mapped = mapToGamut(original, "srgb");
    expect(mapped.l).toBe(original.l);
    expect(mapped.h).toBe(original.h);
    expect(mapped.c).toBeLessThan(original.c);
    expect(inGamut(mapped, "srgb")).toBe(true);
    expect(original.c).toBe(0.35);
    expect(srgbHex(original)).toMatch(/^#[0-9a-f]{6}$/);
    expect(inGamut({l: 100, c: 0, h: 0}, "p3")).toBe(true);
  });

  beforeEach(() => {
    vi.stubGlobal("CSS", {supports: () => false});
    vi.stubGlobal("matchMedia", () => ({matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn()}));
    const context = {createImageData: (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData: vi.fn(), getContextAttributes: () => ({colorSpace: "srgb"})};
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  });
  afterEach(() => {vi.restoreAllMocks(); vi.unstubAllGlobals();});

  it("retains exact typed values outside sRGB and explains the fallback", () => {
    function Example() {
      const [value, setValue] = useState<OklchValue>({l: 70, c: 0.15, h: 250});
      return <OklchEditor value={value} onChange={setValue} />;
    }
    render(<Example />);
    const chroma = screen.getByLabelText("Chroma") as HTMLInputElement;
    fireEvent.focus(chroma);
    fireEvent.change(chroma, {target: {value: "0.350123"}});
    fireEvent.blur(chroma);
    expect(chroma.value).toBe("0.350123");
    expect(screen.getByText(/sRGB 색역 밖/)).toBeDefined();
    expect(screen.getByText(/OKLCH 직접 표시 미지원/)).toBeDefined();
  });

  it("uses Display P3 only when the display, CSS, and canvas all support it", () => {
    vi.stubGlobal("CSS", {supports: () => true});
    vi.stubGlobal("matchMedia", () => ({matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn()}));
    const context = {createImageData: (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData: vi.fn(), getContextAttributes: () => ({colorSpace: "display-p3"})};
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(context as unknown as CanvasRenderingContext2D);
    render(<OklchEditor value={{l: 70, c: 0.1, h: 250}} onChange={() => {}} />);
    expect(screen.getByText(/Display P3 표시 색상/)).toBeDefined();
  });
});
