import {colorToOklch, oklchToLinearRgb} from "../../../../vendor/groundui/packages/react/src/components/color-picker/oklch";
import type {Color} from "react-stately/Color";

export type OklchValue = {l: number; c: number; h: number};
export type DisplayGamut = "srgb" | "p3";
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function fromColor(color: Color): OklchValue {
  const match = colorToOklch(color).match(/^oklch\(([^%]+)% ([^ ]+) ([^)]+)\)$/)!;
  return {l: Number(match[1]), c: Number(match[2]), h: Number(match[3])};
}

/** Convert through linear sRGB to linear Display P3, without clipping. */
export function linearChannels(value: OklchValue, gamut: DisplayGamut): number[] {
  const [r, g, b] = oklchToLinearRgb(value.l / 100, value.c, value.h) as [number, number, number];
  return gamut === "srgb" ? [r, g, b] : [
    0.82246197 * r + 0.17753803 * g,
    0.03319420 * r + 0.96680580 * g,
    0.01708263 * r + 0.07239744 * g + 0.91051993 * b,
  ];
}

export function inGamut(value: OklchValue, gamut: DisplayGamut): boolean {
  return linearChannels(value, gamut).every((v) => v >= -0.00001 && v <= 1.00001);
}

/** Preserve hue and lightness while reducing chroma to the target gamut. */
export function mapToGamut(value: OklchValue, gamut: DisplayGamut): OklchValue {
  if (inGamut(value, gamut)) return value;
  let low = 0, high = value.c;
  for (let i = 0; i < 22; i++) {
    const middle = (low + high) / 2;
    if (inGamut({...value, c: middle}, gamut)) low = middle; else high = middle;
  }
  return {...value, c: low};
}

export function encodedChannels(value: OklchValue, gamut: DisplayGamut): number[] {
  return linearChannels(mapToGamut(value, gamut), gamut).map((v) => {
    const bounded = clamp(v, 0, 1);
    return bounded <= 0.0031308 ? 12.92 * bounded : 1.055 * bounded ** (1 / 2.4) - 0.055;
  });
}

export function displayCss(value: OklchValue, gamut: DisplayGamut): string {
  const channels = encodedChannels(value, gamut);
  return gamut === "p3" ? `color(display-p3 ${channels.map((v) => v.toFixed(6)).join(" ")})`
    : `rgb(${channels.map((v) => Math.round(v * 255)).join(" ")})`;
}

export function srgbHex(value: OklchValue): string {
  return `#${encodedChannels(value, "srgb").map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}
