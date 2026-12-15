import type {Color} from "react-stately/Color";

const linearize = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

/** Linear sRGB channels before gamut clipping, for drawing an accurate OKLCH slice. */
export function oklchToLinearRgb(lightness: number, chroma: number, hue: number): number[] {
  const angle = hue * Math.PI / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

export function colorToOklch(color: Color): string {
  const rgb = color.toFormat("rgb");
  const r = linearize(rgb.getChannelValue("red") / 255);
  const g = linearize(rgb.getChannelValue("green") / 255);
  const b = linearize(rgb.getChannelValue("blue") / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(a, b2);
  const hue = chroma < 0.0001 ? 0 : (Math.atan2(b2, a) * 180 / Math.PI + 360) % 360;
  return `oklch(${(lightness * 100).toFixed(1)}% ${chroma.toFixed(3)} ${hue.toFixed(1)})`;
}

/** Parse opaque OKLCH, converting it to the picker's sRGB gamut. */
export function oklchToHex(input: string): string | null {
  const number = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)";
  const match = input.trim().match(new RegExp(`^oklch\\(\\s*(${number})(%)?\\s+(${number})\\s+(${number})(?:deg)?\\s*\\)$`, "i"));
  if (!match) return null;
  const lightness = Number(match[1]) / (match[2] ? 100 : 1);
  const chroma = Number(match[3]);
  const hue = Number(match[4]);
  if (!Number.isFinite(lightness) || !Number.isFinite(chroma) || !Number.isFinite(hue) || lightness < 0 || lightness > 1 || chroma < 0 || chroma > 4) return null;
  const channels = oklchToLinearRgb(lightness, chroma, hue);
  return `#${channels.map((v) => {
    const bounded = Math.max(0, Math.min(1, v));
    const srgb = bounded <= 0.0031308 ? 12.92 * bounded : 1.055 * bounded ** (1 / 2.4) - 0.055;
    return Math.round(srgb * 255).toString(16).padStart(2, "0");
  }).join("")}`;
}
