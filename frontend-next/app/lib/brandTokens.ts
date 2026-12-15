import type { ThemeMode } from "../theme/theme-mode";

export type Oklch = { l: number; c: number; h: number };
export type ModeColors = Record<string, Oklch>;
export type { ThemeMode };

export const THEME_TOKEN_STORAGE_KEYS = {
  light: "colors-light",
  dark: "colors-dark",
} as const;

export const THEME_TOKEN_DEFAULT_STORAGE_KEYS = {
  light: "colors-default-light",
  dark: "colors-default-dark",
} as const;

export const THEME_TOKEN_UPDATE_EVENT = "calendar-theme-tokens-updated";

export const BRAND_TOKEN_NAMES = [
  "primary",
  "primary-sub1",
  "primary-sub1-low",
  "primary-sub1-background",
  "primary-sub2",
  "primary-sub2-low",
  "primary-sub2-background",
  "primary-sub3",
  "primary-sub3-low",
  "primary-sub3-background",
  "primary-hover",
  "primary-low",
  "primary-background",
] as const;

type BrandTokenName = (typeof BRAND_TOKEN_NAMES)[number];
type BrandColors = Record<BrandTokenName, Oklch>;

export const LIGHT_BRAND_COLORS: BrandColors = {
  primary: { l: 67, c: 0.13, h: 39 },
  "primary-sub1": { l: 35, c: 0.04, h: 289 },
  "primary-sub1-low": { l: 91, c: 0.014, h: 289 },
  "primary-sub1-background": { l: 96, c: 0.007, h: 289 },
  "primary-sub2": { l: 57, c: 0.23, h: 267 },
  "primary-sub2-low": { l: 91, c: 0.024, h: 267 },
  "primary-sub2-background": { l: 96, c: 0.012, h: 267 },
  "primary-sub3": { l: 21.2, c: 0.089, h: 296 },
  "primary-sub3-low": { l: 91, c: 0.016, h: 296 },
  "primary-sub3-background": { l: 96, c: 0.008, h: 296 },
  "primary-hover": { l: 39.0204, c: 0.047, h: 39 },
  "primary-low": { l: 91, c: 0.014, h: 39 },
  "primary-background": { l: 96, c: 0.007, h: 39 },
};

export const DARK_BRAND_COLORS: BrandColors = {
  primary: { l: 67, c: 0.13, h: 39 },
  "primary-sub1": { l: 35, c: 0.04, h: 289 },
  "primary-sub1-low": { l: 29, c: 0.018, h: 289 },
  "primary-sub1-background": { l: 23, c: 0.012, h: 289 },
  "primary-sub2": { l: 57, c: 0.23, h: 267 },
  "primary-sub2-low": { l: 29, c: 0.028, h: 267 },
  "primary-sub2-background": { l: 23, c: 0.016, h: 267 },
  "primary-sub3": { l: 21.2, c: 0.089, h: 296 },
  "primary-sub3-low": { l: 29, c: 0.020, h: 296 },
  "primary-sub3-background": { l: 23, c: 0.014, h: 296 },
  "primary-hover": { l: 49.0204, c: 0.047, h: 39 },
  "primary-low": { l: 29, c: 0.018, h: 39 },
  "primary-background": { l: 23, c: 0.012, h: 39 },
};

export const LIGHT_THEME_COLORS: ModeColors = {
  ...LIGHT_BRAND_COLORS,
  saturday: LIGHT_BRAND_COLORS["primary-sub2"],
  sunday: LIGHT_BRAND_COLORS.primary,
  "priority-low": { l: 60, c: 0.11, h: 200 },
  "priority-normal": { l: 65, c: 0.13, h: 250 },
  "priority-high": { l: 65, c: 0.18, h: 50 },
  "priority-urgent": { l: 55, c: 0.22, h: 25 },
};

export const DARK_THEME_COLORS: ModeColors = {
  ...DARK_BRAND_COLORS,
  saturday: DARK_BRAND_COLORS["primary-sub2"],
  sunday: DARK_BRAND_COLORS.primary,
  "priority-low": { l: 60, c: 0.11, h: 200 },
  "priority-normal": { l: 65, c: 0.13, h: 250 },
  "priority-high": { l: 65, c: 0.18, h: 50 },
  "priority-urgent": { l: 55, c: 0.22, h: 25 },
};

const GROUNDUI_LIGHT_RAW_COLORS: ModeColors = {
  white: { l: 100, c: 0, h: 0 },
  black: { l: 0, c: 0, h: 0 },
  snow: { l: 99.11, c: 0, h: 0 },
  eclipse: { l: 21.03, c: 0.0059, h: 285.89 },
  background: { l: 97.02, c: 0, h: 0 },
  foreground: { l: 21.03, c: 0.0059, h: 285.89 },
  surface: { l: 100, c: 0, h: 0 },
  "surface-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  "surface-secondary": { l: 95.24, c: 0.0013, h: 286.37 },
  "surface-secondary-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  "surface-tertiary": { l: 93.73, c: 0.0013, h: 286.37 },
  "surface-tertiary-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  overlay: { l: 100, c: 0, h: 0 },
  "overlay-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  muted: { l: 55.17, c: 0.0138, h: 285.94 },
  default: { l: 94, c: 0.001, h: 286.375 },
  "default-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  accent: { l: 62.04, c: 0.195, h: 253.83 },
  "accent-foreground": { l: 99.11, c: 0, h: 0 },
  "field-background": { l: 100, c: 0, h: 0 },
  "field-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  "field-placeholder": { l: 55.17, c: 0.0138, h: 285.94 },
  success: { l: 73.29, c: 0.1935, h: 150.81 },
  "success-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  warning: { l: 78.19, c: 0.1585, h: 72.33 },
  "warning-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  danger: { l: 65.32, c: 0.2328, h: 25.74 },
  "danger-foreground": { l: 99.11, c: 0, h: 0 },
  segment: { l: 100, c: 0, h: 0 },
  "segment-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  border: { l: 90, c: 0.004, h: 286.32 },
  separator: { l: 92, c: 0.004, h: 286.32 },
  focus: { l: 62.04, c: 0.195, h: 253.83 },
  link: { l: 21.03, c: 0.0059, h: 285.89 },
};

const GROUNDUI_DARK_RAW_COLORS: ModeColors = {
  white: { l: 100, c: 0, h: 0 },
  black: { l: 0, c: 0, h: 0 },
  snow: { l: 99.11, c: 0, h: 0 },
  eclipse: { l: 21.03, c: 0.0059, h: 285.89 },
  background: { l: 12, c: 0.005, h: 285.823 },
  foreground: { l: 99.11, c: 0, h: 0 },
  surface: { l: 21.03, c: 0.0059, h: 285.89 },
  "surface-foreground": { l: 99.11, c: 0, h: 0 },
  "surface-secondary": { l: 25.7, c: 0.0037, h: 286.14 },
  "surface-secondary-foreground": { l: 99.11, c: 0, h: 0 },
  "surface-tertiary": { l: 27.21, c: 0.0024, h: 247.91 },
  "surface-tertiary-foreground": { l: 99.11, c: 0, h: 0 },
  overlay: { l: 21.03, c: 0.0059, h: 285.89 },
  "overlay-foreground": { l: 99.11, c: 0, h: 0 },
  muted: { l: 70.5, c: 0.015, h: 286.067 },
  default: { l: 27.4, c: 0.006, h: 286.033 },
  "default-foreground": { l: 99.11, c: 0, h: 0 },
  accent: { l: 62.04, c: 0.195, h: 253.83 },
  "accent-foreground": { l: 99.11, c: 0, h: 0 },
  "field-background": { l: 21.03, c: 0.0059, h: 285.89 },
  "field-foreground": { l: 99.11, c: 0, h: 0 },
  "field-placeholder": { l: 70.5, c: 0.015, h: 286.067 },
  success: { l: 73.29, c: 0.1935, h: 150.81 },
  "success-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  warning: { l: 82.03, c: 0.1388, h: 76.34 },
  "warning-foreground": { l: 21.03, c: 0.0059, h: 285.89 },
  danger: { l: 59.4, c: 0.1967, h: 24.63 },
  "danger-foreground": { l: 99.11, c: 0, h: 0 },
  segment: { l: 39.64, c: 0.01, h: 285.93 },
  "segment-foreground": { l: 99.11, c: 0, h: 0 },
  border: { l: 28, c: 0.006, h: 286.033 },
  separator: { l: 25, c: 0.006, h: 286.033 },
  focus: { l: 62.04, c: 0.195, h: 253.83 },
  link: { l: 99.11, c: 0, h: 0 },
};

export const getDefaultModeColors = (mode: ThemeMode): ModeColors =>
  mode === "dark" ? DARK_THEME_COLORS : LIGHT_THEME_COLORS;

export const THEME_TOKEN_NAMES = Array.from(
  new Set([
    ...Object.keys(LIGHT_THEME_COLORS),
    ...Object.keys(GROUNDUI_LIGHT_RAW_COLORS),
  ]),
);

const formatOklchChannels = ({ l, c, h }: Oklch) => `${l}% ${c} ${h}`;

const formatOklchColor = (value: Oklch) => `oklch(${formatOklchChannels(value)})`;

const serializeModeColors = (colors: ModeColors) =>
  Object.entries(colors)
    .map(
      ([name, value]) =>
        `  --${name}: ${formatOklchColor(value)};\n  --${name}-raw: ${formatOklchChannels(value)};\n  --${name}-h: ${value.h};`,
    )
    .join("\n");

const serializeRawChannels = (colors: ModeColors) =>
  Object.entries(colors)
    .map(([name, value]) => `  --${name}-raw: ${formatOklchChannels(value)};\n  --${name}-h: ${value.h};`)
    .join("\n");

export const getThemeTokenCss = () => `:root {
${serializeModeColors(LIGHT_THEME_COLORS)}
${serializeRawChannels(GROUNDUI_LIGHT_RAW_COLORS)}
}

:root.dark {
${serializeModeColors(DARK_THEME_COLORS)}
${serializeRawChannels(GROUNDUI_DARK_RAW_COLORS)}
}`;
