import {
  BRAND_TOKEN_NAMES,
  LIGHT_BRAND_COLORS,
  DARK_BRAND_COLORS,
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
  type Oklch,
  type ThemeMode,
} from "@/app/lib/brandTokens";

export type TokenCategory =
  | "all"
  | "brand"
  | "calendar-priority"
  | "groundui-surfaces"
  | "groundui-feedback"
  | "groundui-forms"
  | "scales"
  | "gcal";

export interface ColorTokenItem {
  id: string;
  name: string;
  cssVar: string;
  category: TokenCategory;
  sectionTitle: string;
  sectionDescription?: string;
  description: string;
  lightOklch?: Oklch;
  darkOklch?: Oklch;
  lightCssValue?: string;
  darkCssValue?: string;
  customCssValue?: string;
  preview?: "scrollbar-pair";
  themeAdaptive?: boolean;
  isScale?: boolean;
  scaleGroup?: string;
  scaleStep?: number;
}

export function formatOklch(c?: Oklch): string {
  if (!c) return "";
  return `oklch(${c.l}% ${c.c} ${c.h})`;
}

// Convert OKLCH to approximate sRGB HEX for display and copy convenience
export function oklchToHex(l: number, c: number, h: number): string {
  const lNorm = l / 100;
  const hRad = (h * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = lNorm + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = lNorm - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = lNorm - 0.0894841775 * a - 1.291485548 * b;

  const lCube = l_ * l_ * l_;
  const mCube = m_ * m_ * m_;
  const sCube = s_ * s_ * s_;

  let r = +4.0767434099 * lCube - 3.3077115913 * mCube + 0.2309699292 * sCube;
  let g = -1.2684380046 * lCube + 2.6097574011 * mCube - 0.3413193965 * sCube;
  let bl = -0.0041960863 * lCube - 0.7034186147 * mCube + 1.707614701 * sCube;

  const gamma = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    return clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };

  const toHexChan = (val: number) =>
    Math.round(gamma(val) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHexChan(r)}${toHexChan(g)}${toHexChan(bl)}`.toUpperCase();
}

const GROUNDUI_LIGHT_RAW_COLORS: Record<string, Oklch> = {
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
  "popup-item-hover": { l: 91, c: 0.001, h: 286.375 },
  "glass-popup-item-hover": { l: 88, c: 0.001, h: 286.375 },
  "liquid-glass-popup-item-hover": { l: 88, c: 0.001, h: 286.375 },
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

const GROUNDUI_DARK_RAW_COLORS: Record<string, Oklch> = {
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
  "popup-item-hover": { l: 31, c: 0.006, h: 286.033 },
  "glass-popup-item-hover": { l: 36, c: 0.006, h: 286.033 },
  "liquid-glass-popup-item-hover": { l: 36, c: 0.006, h: 286.033 },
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

export const GCAL_EVENT_COLORS: Array<{ id: number | "default"; fg: Oklch; orig: Oklch; bg: Oklch; hexApprox: string }> = [
  { id: "default", fg: { l: 50, c: 0.18, h: 255 }, orig: { l: 65.86, c: 0.18, h: 255 }, bg: { l: 95, c: 0.1, h: 255 }, hexApprox: "#039BE5" },
  { id: 1, fg: { l: 50, c: 0.0903, h: 257.21 }, orig: { l: 79.42, c: 0.0903, h: 257.21 }, bg: { l: 95, c: 0.1, h: 257.21 }, hexApprox: "#A4BDFC" },
  { id: 2, fg: { l: 50, c: 0.1031, h: 164.52 }, orig: { l: 84.27, c: 0.1031, h: 164.52 }, bg: { l: 95, c: 0.1, h: 164.52 }, hexApprox: "#7AE7BF" },
  { id: 3, fg: { l: 50, c: 0.0986, h: 303.37 }, orig: { l: 81.88, c: 0.0986, h: 303.37 }, bg: { l: 95, c: 0.1, h: 303.37 }, hexApprox: "#DBADFF" },
  { id: 4, fg: { l: 50, c: 0.1382, h: 25.41 }, orig: { l: 75.09, c: 0.1382, h: 25.41 }, bg: { l: 95, c: 0.1, h: 25.41 }, hexApprox: "#FF887C" },
  { id: 5, fg: { l: 50, c: 0.1534, h: 92.18 }, orig: { l: 86.36, c: 0.1534, h: 92.18 }, bg: { l: 95, c: 0.1, h: 92.18 }, hexApprox: "#FBD75B" },
  { id: 6, fg: { l: 50, c: 0.1498, h: 52.64 }, orig: { l: 82.07, c: 0.1498, h: 52.64 }, bg: { l: 95, c: 0.1, h: 52.64 }, hexApprox: "#FFB878" },
  { id: 7, fg: { l: 50, c: 0.1094, h: 209.77 }, orig: { l: 80.23, c: 0.1094, h: 209.77 }, bg: { l: 95, c: 0.1, h: 209.77 }, hexApprox: "#46D6DB" },
  { id: 8, fg: { l: 50, c: 0, h: 0 }, orig: { l: 92.54, c: 0, h: 0 }, bg: { l: 95, c: 0.1, h: 0 }, hexApprox: "#E1E1E1" },
  { id: 9, fg: { l: 50, c: 0.1651, h: 264.32 }, orig: { l: 62.71, c: 0.1651, h: 264.32 }, bg: { l: 95, c: 0.1, h: 264.32 }, hexApprox: "#5484ED" },
  { id: 10, fg: { l: 50, c: 0.1432, h: 142.17 }, orig: { l: 67.43, c: 0.1432, h: 142.17 }, bg: { l: 90, c: 0.1, h: 142.17 }, hexApprox: "#51B749" },
  { id: 11, fg: { l: 50, c: 0.2075, h: 27.08 }, orig: { l: 59.18, c: 0.2075, h: 27.08 }, bg: { l: 95, c: 0.1, h: 27.08 }, hexApprox: "#DC2127" },
];

export const GCAL_CALENDAR_COLORS: Array<{ id: number | "default"; fg: Oklch; orig: Oklch; bg: Oklch }> = [
  { id: "default", fg: { l: 50, c: 0.18, h: 255 }, orig: { l: 55, c: 0.18, h: 255 }, bg: { l: 95, c: 0.1, h: 255 } },
  { id: 1, fg: { l: 50, c: 0.07979, h: 39.8 }, orig: { l: 60.78, c: 0.07979, h: 39.8 }, bg: { l: 95, c: 0.1, h: 39.8 } },
  { id: 2, fg: { l: 50, c: 0.12882, h: 25.38 }, orig: { l: 64.36, c: 0.128815, h: 25.38 }, bg: { l: 95, c: 0.1, h: 25.38 } },
  { id: 3, fg: { l: 50, c: 0.22809, h: 30.89 }, orig: { l: 64.03, c: 0.228091, h: 30.89 }, bg: { l: 95, c: 0.1, h: 30.89 } },
  { id: 4, fg: { l: 50, c: 0.20341, h: 31.92 }, orig: { l: 67.32, c: 0.203413, h: 31.92 }, bg: { l: 95, c: 0.1, h: 31.92 } },
  { id: 5, fg: { l: 50, c: 0.18387, h: 42.49 }, orig: { l: 71.82, c: 0.183872, h: 42.49 }, bg: { l: 95, c: 0.1, h: 42.49 } },
  { id: 6, fg: { l: 50, c: 0.14941, h: 68.56 }, orig: { l: 80.98, c: 0.149405, h: 68.56 }, bg: { l: 95, c: 0.1, h: 68.56 } },
  { id: 7, fg: { l: 50, c: 0.15852, h: 158.9 }, orig: { l: 78.18, c: 0.158518, h: 158.9 }, bg: { l: 95, c: 0.1, h: 158.9 } },
  { id: 8, fg: { l: 50, c: 0.15036, h: 156.18 }, orig: { l: 64.25, c: 0.150355, h: 156.18 }, bg: { l: 95, c: 0.1, h: 156.18 } },
  { id: 9, fg: { l: 50, c: 0.19045, h: 135.9 }, orig: { l: 77.85, c: 0.190452, h: 135.9 }, bg: { l: 95, c: 0.1, h: 135.9 } },
  { id: 10, fg: { l: 50, c: 0.14739, h: 126.02 }, orig: { l: 84.13, c: 0.147389, h: 126.02 }, bg: { l: 95, c: 0.1, h: 126.02 } },
  { id: 11, fg: { l: 50, c: 0.12461, h: 99.51 }, orig: { l: 92.75, c: 0.124611, h: 99.51 }, bg: { l: 95, c: 0.1, h: 99.51 } },
  { id: 12, fg: { l: 50, c: 0.13403, h: 88.59 }, orig: { l: 87.53, c: 0.134033, h: 88.59 }, bg: { l: 95, c: 0.1, h: 88.59 } },
  { id: 13, fg: { l: 50, c: 0.0911, h: 166.06 }, orig: { l: 84.93, c: 0.091104, h: 166.06 }, bg: { l: 95, c: 0.1, h: 166.06 } },
  { id: 14, fg: { l: 50, c: 0.06671, h: 203.13 }, orig: { l: 86.76, c: 0.066713, h: 203.13 }, bg: { l: 95, c: 0.1, h: 203.13 } },
  { id: 15, fg: { l: 50, c: 0.06266, h: 244.19 }, orig: { l: 80.96, c: 0.062659, h: 244.19 }, bg: { l: 95, c: 0.1, h: 244.19 } },
  { id: 16, fg: { l: 50, c: 0.15972, h: 259.32 }, orig: { l: 62.69, c: 0.159715, h: 259.32 }, bg: { l: 95, c: 0.1, h: 259.32 } },
  { id: 17, fg: { l: 50, c: 0.14198, h: 281.42 }, orig: { l: 73.22, c: 0.141976, h: 281.42 }, bg: { l: 95, c: 0.1, h: 281.42 } },
  { id: 18, fg: { l: 50, c: 0.14453, h: 296.93 }, orig: { l: 75.35, c: 0.144528, h: 296.93 }, bg: { l: 95, c: 0.1, h: 296.93 } },
  { id: 19, fg: { l: 50, c: 0, h: 89.88 }, orig: { l: 81.4, c: 0, h: 89.88 }, bg: { l: 95, c: 0, h: 89.88 } },
  { id: 20, fg: { l: 50, c: 0.01493, h: 6.8 }, orig: { l: 80.96, c: 0.014932, h: 6.8 }, bg: { l: 95, c: 0.1, h: 6.8 } },
  { id: 21, fg: { l: 50, c: 0.0453, h: 7.55 }, orig: { l: 76.09, c: 0.045299, h: 7.55 }, bg: { l: 95, c: 0.1, h: 7.55 } },
  { id: 22, fg: { l: 50, c: 0.127, h: 359.53 }, orig: { l: 77.15, c: 0.126999, h: 359.53 }, bg: { l: 95, c: 0.1, h: 359.53 } },
  { id: 23, fg: { l: 50, c: 0.1828, h: 318.5 }, orig: { l: 70, c: 0.182797, h: 318.5 }, bg: { l: 95, c: 0.1, h: 318.5 } },
  { id: 24, fg: { l: 50, c: 0.15406, h: 300.94 }, orig: { l: 66.39, c: 0.154059, h: 300.94 }, bg: { l: 95, c: 0.1, h: 300.94 } },
];

export const SCALE_FAMILIES = [
  "blue",
  "green",
  "pink",
  "purple",
  "red",
  "yellow",
  "cyan",
  "zinc",
] as const;

export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export function buildTokenCatalog(): ColorTokenItem[] {
  const items: ColorTokenItem[] = [];

  // 1. Brand Tokens
  const brandDescriptions: Record<string, string> = {
    primary: "Primary brand accent color used for primary actions, badges, and key interactive highlights.",
    "primary-sub1": "Subtle brand accent tone 1, used for secondary brand highlights.",
    "primary-sub1-low": "Low-contrast tinted surface background for primary-sub1 badges and active states.",
    "primary-sub1-background": "Very subtle background wash for primary-sub1 regions.",
    "primary-sub2": "Subtle brand accent tone 2, used for supplementary accents and Saturday indicators.",
    "primary-sub2-low": "Low-contrast tinted surface background for primary-sub2 badges and active states.",
    "primary-sub2-background": "Very subtle background wash for primary-sub2 regions.",
    "primary-sub3": "Deep brand accent tone 3, used for rich contrast highlights.",
    "primary-sub3-low": "Low-contrast tinted surface background for primary-sub3 badges and active states.",
    "primary-sub3-background": "Very subtle background wash for primary-sub3 regions.",
    "primary-hover": "Hover / active interactive state for primary buttons and interactive elements.",
    "primary-low": "Low-contrast tinted surface background for primary badges and active states.",
    "primary-background": "Very subtle background wash for brand-focused regions.",
  };

  const getBrandSection = (name: string): { title: string; desc: string } => {
    if (name.startsWith("primary-sub1")) {
      return {
        title: "Primary Sub Tone 1 (Lavender)",
        desc: "Secondary accent tone for sub-highlights and badges (Hue 289).",
      };
    }
    if (name.startsWith("primary-sub2")) {
      return {
        title: "Primary Sub Tone 2 (Indigo / Saturday)",
        desc: "Saturday column header and complementary indigo accents (Hue 267).",
      };
    }
    if (name.startsWith("primary-sub3")) {
      return {
        title: "Primary Sub Tone 3 (Midnight)",
        desc: "Deep contrast tone for rich highlights (Hue 296).",
      };
    }
    return {
      title: "Primary Core (Coral Orange)",
      desc: "Main brand color palette used across primary interactive elements and Sunday highlights (Hue 39).",
    };
  };

  BRAND_TOKEN_NAMES.forEach((name) => {
    const sec = getBrandSection(name);
    items.push({
      id: `brand-${name}`,
      name,
      cssVar: `--${name}`,
      category: "brand",
      sectionTitle: sec.title,
      sectionDescription: sec.desc,
      description: brandDescriptions[name] || "Brand design token",
      lightOklch: LIGHT_BRAND_COLORS[name],
      darkOklch: DARK_BRAND_COLORS[name],
    });
  });

  // 2. Calendar & Priority Tokens
  const calendarPriorityDescriptions: Record<string, string> = {
    saturday: "Calendar Saturday column header and date highlight color.",
    sunday: "Calendar Sunday column header and date highlight color.",
    "priority-urgent": "Urgent priority task status tag and indicator.",
    "priority-high": "High priority task status tag and indicator.",
    "priority-normal": "Normal priority task status tag and indicator.",
    "priority-low": "Low priority task status tag and indicator.",
  };

  const calPriorityItems = [
    {
      name: "sunday",
      sec: "Calendar Weekday Accents",
      desc: "Special column header colors for weekend calendar views.",
    },
    {
      name: "saturday",
      sec: "Calendar Weekday Accents",
      desc: "Special column header colors for weekend calendar views.",
    },
    {
      name: "priority-urgent",
      sec: "Task Priority Levels",
      desc: "Four-tier urgency rating system used on task cards and filter pills.",
    },
    {
      name: "priority-high",
      sec: "Task Priority Levels",
      desc: "Four-tier urgency rating system used on task cards and filter pills.",
    },
    {
      name: "priority-normal",
      sec: "Task Priority Levels",
      desc: "Four-tier urgency rating system used on task cards and filter pills.",
    },
    {
      name: "priority-low",
      sec: "Task Priority Levels",
      desc: "Four-tier urgency rating system used on task cards and filter pills.",
    },
  ];

  calPriorityItems.forEach(({ name, sec, desc }) => {
    items.push({
      id: `cal-priority-${name}`,
      name,
      cssVar: `--${name}`,
      category: "calendar-priority",
      sectionTitle: sec,
      sectionDescription: desc,
      description: calendarPriorityDescriptions[name] || "Calendar / Priority token",
      lightOklch: LIGHT_THEME_COLORS[name],
      darkOklch: DARK_THEME_COLORS[name],
    });
  });

  // 3. GroundUI Core & Surfaces
  const surfaceItems = [
    {
      name: "white",
      sec: "Neutral Constant Base",
      desc: "Constant absolute neutral colors that remain invariant across theme modes.",
    },
    {
      name: "black",
      sec: "Neutral Constant Base",
      desc: "Constant absolute neutral colors that remain invariant across theme modes.",
    },
    {
      name: "snow",
      sec: "Neutral Constant Base",
      desc: "Constant absolute neutral colors that remain invariant across theme modes.",
    },
    {
      name: "eclipse",
      sec: "Neutral Constant Base",
      desc: "Constant absolute neutral colors that remain invariant across theme modes.",
    },
    {
      name: "background",
      sec: "Canvas & Primary Surface",
      desc: "Viewport canvas root and default elevated surface cards.",
    },
    {
      name: "foreground",
      sec: "Canvas & Primary Surface",
      desc: "Viewport canvas root and default elevated surface cards.",
    },
    {
      name: "surface",
      sec: "Canvas & Primary Surface",
      desc: "Viewport canvas root and default elevated surface cards.",
    },
    {
      name: "surface-foreground",
      sec: "Canvas & Primary Surface",
      desc: "Viewport canvas root and default elevated surface cards.",
    },
    {
      name: "surface-secondary",
      sec: "Layered Surface Elevations",
      desc: "Nested background surfaces for inner containers and grouped panels.",
    },
    {
      name: "surface-secondary-foreground",
      sec: "Layered Surface Elevations",
      desc: "Nested background surfaces for inner containers and grouped panels.",
    },
    {
      name: "surface-tertiary",
      sec: "Layered Surface Elevations",
      desc: "Nested background surfaces for inner containers and grouped panels.",
    },
    {
      name: "surface-tertiary-foreground",
      sec: "Layered Surface Elevations",
      desc: "Nested background surfaces for inner containers and grouped panels.",
    },
    {
      name: "overlay",
      sec: "Overlays & Floating Sheets",
      desc: "Modal backdrops, dialog sheets, and floating popover containers.",
    },
    {
      name: "overlay-foreground",
      sec: "Overlays & Floating Sheets",
      desc: "Modal backdrops, dialog sheets, and floating popover containers.",
    },
  ];

  const surfaceDescriptions: Record<string, string> = {
    background: "Main page / viewport root background surface color.",
    foreground: "Default high-contrast typography and icon text color.",
    surface: "Primary card and elevated component background surface.",
    "surface-foreground": "Text and icon color inside surface cards.",
    "surface-secondary": "Secondary layered container background.",
    "surface-secondary-foreground": "Text color on secondary layered surfaces.",
    "surface-tertiary": "Tertiary nested container background.",
    "surface-tertiary-foreground": "Text color on tertiary nested surfaces.",
    overlay: "Modal backdrop and floating popover surface base.",
    "overlay-foreground": "Text color inside modals and popover overlays.",
    white: "Constant pure white color token.",
    black: "Constant pure black color token.",
    snow: "Ultra-bright neutral tint.",
    eclipse: "Deep midnight neutral tint.",
  };

  surfaceItems.forEach(({ name, sec, desc }) => {
    items.push({
      id: `groundui-surface-${name}`,
      name,
      cssVar: `--${name}`,
      category: "groundui-surfaces",
      sectionTitle: sec,
      sectionDescription: desc,
      description: surfaceDescriptions[name] || "GroundUI Surface token",
      lightOklch: GROUNDUI_LIGHT_RAW_COLORS[name],
      darkOklch: GROUNDUI_DARK_RAW_COLORS[name],
    });
  });

  // 4. GroundUI Feedback & Status
  const feedbackItems = [
    {
      name: "accent",
      sec: "Accent & Muted Tones",
      desc: "Interactive focus highlights and subdued descriptive text.",
    },
    {
      name: "accent-foreground",
      sec: "Accent & Muted Tones",
      desc: "Interactive focus highlights and subdued descriptive text.",
    },
    {
      name: "muted",
      sec: "Accent & Muted Tones",
      desc: "Interactive focus highlights and subdued descriptive text.",
    },
    {
      name: "default",
      sec: "Neutral Default Controls",
      desc: "Standard button backgrounds and non-accented controls.",
    },
    {
      name: "default-foreground",
      sec: "Neutral Default Controls",
      desc: "Standard button backgrounds and non-accented controls.",
    },
    {
      name: "popup-item-hover",
      sec: "Popup Option Hover",
      desc: "Neutral hover fill for options in standard popups.",
    },
    {
      name: "glass-popup-item-hover",
      sec: "Popup Option Hover",
      desc: "Stronger neutral hover fill for options in glass popups.",
    },
    {
      name: "liquid-glass-popup-item-hover",
      sec: "Popup Option Hover",
      desc: "Stronger neutral hover fill for options in liquid-glass popups.",
    },
    {
      name: "success",
      sec: "Status Feedback (Success, Warning, Danger)",
      desc: "Semantic validation states, banners, alerts, and badges.",
    },
    {
      name: "success-foreground",
      sec: "Status Feedback (Success, Warning, Danger)",
      desc: "Semantic validation states, banners, alerts, and badges.",
    },
    {
      name: "warning",
      sec: "Status Feedback (Success, Warning, Danger)",
      desc: "Semantic validation states, banners, alerts, and badges.",
    },
    {
      name: "warning-foreground",
      sec: "Status Feedback (Success, Warning, Danger)",
      desc: "Semantic validation states, banners, alerts, and badges.",
    },
    {
      name: "danger",
      sec: "Status Feedback (Success, Warning, Danger)",
      desc: "Semantic validation states, banners, alerts, and badges.",
    },
    {
      name: "danger-foreground",
      sec: "Status Feedback (Success, Warning, Danger)",
      desc: "Semantic validation states, banners, alerts, and badges.",
    },
  ];

  const feedbackDescriptions: Record<string, string> = {
    accent: "Accent highlight color for selected tabs, pills, and badges.",
    "accent-foreground": "Text / icon color on accent highlights.",
    muted: "Subdued secondary text, placeholders, and inactive icons.",
    default: "Neutral default button / control fill.",
    "default-foreground": "Text on neutral default controls.",
    "popup-item-hover": "Neutral hover background for standard popup items.",
    "glass-popup-item-hover": "Higher contrast hover background for glass popup items.",
    "liquid-glass-popup-item-hover": "Higher contrast hover background for liquid-glass popup items.",
    success: "Success state, positive indicators, and completed alerts.",
    "success-foreground": "Text on success colored elements.",
    warning: "Warning state, caution badges, and pending indicators.",
    "warning-foreground": "Text on warning colored elements.",
    danger: "Destructive actions, error badges, and critical alerts.",
    "danger-foreground": "Text on danger colored elements.",
  };

  feedbackItems.forEach(({ name, sec, desc }) => {
    items.push({
      id: `groundui-feedback-${name}`,
      name,
      cssVar: `--${name}`,
      category: "groundui-feedback",
      sectionTitle: sec,
      sectionDescription: desc,
      description: feedbackDescriptions[name] || "GroundUI Feedback token",
      lightOklch: GROUNDUI_LIGHT_RAW_COLORS[name],
      darkOklch: GROUNDUI_DARK_RAW_COLORS[name],
    });
  });

  // 5. GroundUI Forms & Controls
  const formItems = [
    {
      name: "field-background",
      sec: "Form Fields & Inputs",
      desc: "Text input fields, select boxes, and textareas.",
    },
    {
      name: "field-foreground",
      sec: "Form Fields & Inputs",
      desc: "Text input fields, select boxes, and textareas.",
    },
    {
      name: "field-placeholder",
      sec: "Form Fields & Inputs",
      desc: "Text input fields, select boxes, and textareas.",
    },
    {
      name: "segment",
      sec: "Interactive Controls & Navigation",
      desc: "Segmented switch tracks, focus rings, and hyperlink colors.",
    },
    {
      name: "segment-foreground",
      sec: "Interactive Controls & Navigation",
      desc: "Segmented switch tracks, focus rings, and hyperlink colors.",
    },
    {
      name: "focus",
      sec: "Interactive Controls & Navigation",
      desc: "Segmented switch tracks, focus rings, and hyperlink colors.",
    },
    {
      name: "link",
      sec: "Interactive Controls & Navigation",
      desc: "Segmented switch tracks, focus rings, and hyperlink colors.",
    },
    {
      name: "border",
      sec: "Borders & Layout Separators",
      desc: "Outlines, component borders, and hairline separators.",
    },
    {
      name: "separator",
      sec: "Borders & Layout Separators",
      desc: "Outlines, component borders, and hairline separators.",
    },
  ];

  const formDescriptions: Record<string, string> = {
    "field-background": "Input box, text area, and select field background fill.",
    "field-foreground": "Input text and active typing content color.",
    "field-placeholder": "Placeholder hint text color for input fields.",
    segment: "Segmented switch indicator active track/thumb fill.",
    "segment-foreground": "Active label text in segmented toggle controls.",
    border: "Standard component outline, modal border, and card stroke.",
    separator: "Subtle hairline divider between list items and layout sections.",
    focus: "Accessible focus ring and active keyboard navigation halo.",
    link: "Anchor hyperlinks and inline interactive text references.",
  };

  formItems.forEach(({ name, sec, desc }) => {
    items.push({
      id: `groundui-form-${name}`,
      name,
      cssVar: `--${name}`,
      category: "groundui-forms",
      sectionTitle: sec,
      sectionDescription: desc,
      description: formDescriptions[name] || "GroundUI Form / Control token",
      lightOklch: GROUNDUI_LIGHT_RAW_COLORS[name],
      darkOklch: GROUNDUI_DARK_RAW_COLORS[name],
    });
  });

  const extendedGroundUIColorSections: Array<{
    category: Extract<TokenCategory, "groundui-surfaces" | "groundui-feedback" | "groundui-forms">;
    sectionTitle: string;
    sectionDescription: string;
    tokens: Array<{
      name: string;
      description: string;
      lightCssValue: string;
      darkCssValue?: string;
      preview?: ColorTokenItem["preview"];
      themeAdaptive?: boolean;
    }>;
  }> = [
    {
      category: "groundui-surfaces",
      sectionTitle: "Canvas & Primary Surface",
      sectionDescription: "Viewport background, elevated surfaces, and their hover state.",
      tokens: [
        {
          name: "surface-hover",
          description: "Subtle hover fill for surface backgrounds.",
          lightCssValue: "color-mix(in oklab, var(--surface) 92%, var(--surface-foreground) 8%)",
        },
        {
          name: "background-secondary",
          description: "Secondary canvas fill derived from background and foreground.",
          lightCssValue: "color-mix(in oklab, var(--background) 96%, var(--foreground) 4%)",
        },
        {
          name: "background-tertiary",
          description: "Tertiary canvas fill derived from background and foreground.",
          lightCssValue: "color-mix(in oklab, var(--background) 92%, var(--foreground) 8%)",
        },
        {
          name: "background-inverse",
          description: "Inverse canvas fill using the current foreground color.",
          lightCssValue: "var(--foreground)",
        },
      ],
    },
    {
      category: "groundui-surfaces",
      sectionTitle: "Overlays & Scrollbars",
      sectionDescription: "Modal backdrops and scrollbar color tokens.",
      tokens: [
        {
          name: "backdrop",
          description: "Scrim color behind modal and drawer surfaces.",
          lightCssValue: "rgba(0, 0, 0, 0.5)",
          darkCssValue: "rgba(0, 0, 0, 0.6)",
        },
        {
          name: "scrollbar",
          description: "Primary scrollbar thumb color alias.",
          lightCssValue: "var(--scrollbar-thumb)",
        },
        {
          name: "scrollbar-thumb",
          description: "Scrollbar thumb color mixed from foreground and transparency.",
          lightCssValue: "color-mix(in oklch, var(--foreground) 15%, transparent)",
        },
        {
          name: "scrollbar-track",
          description: "Transparent scrollbar track.",
          lightCssValue: "transparent",
          themeAdaptive: false,
        },
        {
          name: "scrollbar-color",
          description: "Scrollbar thumb and track color pair.",
          lightCssValue: "var(--scrollbar-thumb) var(--scrollbar-track)",
          preview: "scrollbar-pair",
        },
      ],
    },
    {
      category: "groundui-feedback",
      sectionTitle: "Accent & Muted Tones",
      sectionDescription: "Accent, muted, and interactive state colors.",
      tokens: [
        {
          name: "accent-hover",
          description: "Hover color for accent actions.",
          lightCssValue: "color-mix(in oklab, var(--accent) 90%, var(--accent-foreground) 10%)",
        },
      ],
    },
    {
      category: "groundui-feedback",
      sectionTitle: "Neutral Default Controls",
      sectionDescription: "Neutral controls and popup option hover fills.",
      tokens: [
        {
          name: "default-hover",
          description: "Hover fill for neutral default controls.",
          lightCssValue: "color-mix(in oklab, var(--default) 96%, var(--default-foreground) 4%)",
        },
      ],
    },
    {
      category: "groundui-feedback",
      sectionTitle: "Status Feedback (Success, Warning, Danger)",
      sectionDescription: "Semantic validation states and their hover colors.",
      tokens: [
        {
          name: "success-hover",
          description: "Hover color for success actions.",
          lightCssValue: "color-mix(in oklab, var(--success) 90%, var(--success-foreground) 10%)",
        },
        {
          name: "warning-hover",
          description: "Hover color for warning actions.",
          lightCssValue: "color-mix(in oklab, var(--warning) 90%, var(--warning-foreground) 10%)",
        },
        {
          name: "danger-hover",
          description: "Hover color for destructive actions.",
          lightCssValue: "color-mix(in oklab, var(--danger) 90%, var(--danger-foreground) 10%)",
        },
      ],
    },
    {
      category: "groundui-feedback",
      sectionTitle: "Soft Variants",
      sectionDescription: "Tinted backgrounds, foregrounds, and hover states for soft variants.",
      tokens: [
        {
          name: "default-soft",
          description: "Translucent neutral fill for soft controls.",
          lightCssValue: "color-mix(in oklab, var(--default) 50%, transparent)",
        },
        {
          name: "default-soft-foreground",
          description: "Text color for neutral soft controls.",
          lightCssValue: "var(--default-foreground)",
        },
        {
          name: "default-soft-hover",
          description: "Hover fill for neutral soft controls.",
          lightCssValue: "color-mix(in oklab, var(--default) 60%, transparent)",
        },
        {
          name: "accent-soft",
          description: "Translucent accent fill for soft controls.",
          lightCssValue: "color-mix(in oklab, var(--accent) 15%, transparent)",
          darkCssValue: "color-mix(in oklab, var(--accent) 12%, transparent)",
        },
        {
          name: "accent-soft-foreground",
          description: "Text color for accent soft controls.",
          lightCssValue: "color-mix(in oklab, var(--accent) 70%, var(--foreground) 30%)",
          darkCssValue: "color-mix(in oklab, var(--accent) 80%, var(--foreground) 30%)",
        },
        {
          name: "accent-soft-hover",
          description: "Hover fill for accent soft controls.",
          lightCssValue: "color-mix(in oklab, var(--accent) 20%, transparent)",
          darkCssValue: "color-mix(in oklab, var(--accent) 16%, transparent)",
        },
        {
          name: "danger-soft",
          description: "Translucent danger fill for soft controls.",
          lightCssValue: "color-mix(in oklab, var(--danger) 15%, transparent)",
        },
        {
          name: "danger-soft-foreground",
          description: "Text color for danger soft controls.",
          lightCssValue: "color-mix(in oklab, var(--danger) 70%, var(--foreground) 40%)",
          darkCssValue: "color-mix(in oklab, var(--danger) 80%, var(--foreground) 30%)",
        },
        {
          name: "danger-soft-hover",
          description: "Hover fill for danger soft controls.",
          lightCssValue: "color-mix(in oklab, var(--danger) 20%, transparent)",
        },
        {
          name: "warning-soft",
          description: "Translucent warning fill for soft controls.",
          lightCssValue: "color-mix(in oklab, var(--warning) 15%, transparent)",
          darkCssValue: "color-mix(in oklab, var(--warning) 12%, transparent)",
        },
        {
          name: "warning-soft-foreground",
          description: "Text color for warning soft controls.",
          lightCssValue: "color-mix(in oklab, var(--warning) 80%, var(--foreground) 70%)",
          darkCssValue: "color-mix(in oklab, var(--warning) 80%, var(--foreground) 30%)",
        },
        {
          name: "warning-soft-hover",
          description: "Hover fill for warning soft controls.",
          lightCssValue: "color-mix(in oklab, var(--warning) 20%, transparent)",
          darkCssValue: "color-mix(in oklab, var(--warning) 16%, transparent)",
        },
        {
          name: "success-soft",
          description: "Translucent success fill for soft controls.",
          lightCssValue: "color-mix(in oklab, var(--success) 15%, transparent)",
          darkCssValue: "color-mix(in oklab, var(--success) 12%, transparent)",
        },
        {
          name: "success-soft-foreground",
          description: "Text color for success soft controls.",
          lightCssValue: "color-mix(in oklab, var(--success) 80%, var(--foreground) 60%)",
          darkCssValue: "color-mix(in oklab, var(--success) 80%, var(--foreground) 30%)",
        },
        {
          name: "success-soft-hover",
          description: "Hover fill for success soft controls.",
          lightCssValue: "color-mix(in oklab, var(--success) 20%, transparent)",
          darkCssValue: "color-mix(in oklab, var(--success) 16%, transparent)",
        },
      ],
    },
    {
      category: "groundui-forms",
      sectionTitle: "Form Fields & Inputs",
      sectionDescription: "Input backgrounds, text, placeholders, and state colors.",
      tokens: [
        {
          name: "field-border",
          description: "Default field border color.",
          lightCssValue: "transparent",
          themeAdaptive: false,
        },
        {
          name: "field-hover",
          description: "Field fill while hovered.",
          lightCssValue: "color-mix(in oklab, var(--field-background, var(--default)) 90%, var(--field-foreground, var(--foreground)) 2%)",
        },
        {
          name: "field-focus",
          description: "Field fill while focused.",
          lightCssValue: "var(--field-background, var(--default))",
        },
        {
          name: "field-border-hover",
          description: "Field border color while hovered.",
          lightCssValue: "color-mix(in oklab, var(--field-border, var(--border)) 88%, var(--field-foreground, var(--foreground)) 10%)",
        },
        {
          name: "field-border-focus",
          description: "Field border color while focused.",
          lightCssValue: "color-mix(in oklab, var(--field-border, var(--border)) 74%, var(--field-foreground, var(--foreground)) 22%)",
        },
      ],
    },
    {
      category: "groundui-forms",
      sectionTitle: "Borders & Layout Separators",
      sectionDescription: "Outlines, component borders, and separator levels.",
      tokens: [
        {
          name: "separator-secondary",
          description: "Secondary separator contrast.",
          lightCssValue: "color-mix(in oklab, var(--surface) 85%, var(--surface-foreground) 15%)",
        },
        {
          name: "separator-tertiary",
          description: "Tertiary separator contrast.",
          lightCssValue: "color-mix(in oklab, var(--surface) 81%, var(--surface-foreground) 19%)",
        },
        {
          name: "border-secondary",
          description: "Secondary border contrast.",
          lightCssValue: "color-mix(in oklab, var(--surface) 78%, var(--surface-foreground) 22%)",
        },
        {
          name: "border-tertiary",
          description: "Tertiary border contrast.",
          lightCssValue: "color-mix(in oklab, var(--surface) 66%, var(--surface-foreground) 34%)",
        },
      ],
    },
  ];

  extendedGroundUIColorSections.forEach(({ category, sectionTitle, sectionDescription, tokens }) => {
    tokens.forEach(({ name, description, lightCssValue, darkCssValue, preview, themeAdaptive }) => {
      items.push({
        id: `groundui-color-${name}`,
        name,
        cssVar: `--${name}`,
        category,
        sectionTitle,
        sectionDescription,
        description,
        lightCssValue,
        darkCssValue: darkCssValue ?? lightCssValue,
        preview,
        themeAdaptive: themeAdaptive ?? true,
      });
    });
  });

  // 6. Scale Tokens (50-900)
  SCALE_FAMILIES.forEach((family) => {
    SCALE_STEPS.forEach((step) => {
      const tokenName = `${family}-${step}`;
      items.push({
        id: `scale-${tokenName}`,
        name: tokenName,
        cssVar: `--color-${tokenName}`,
        category: "scales",
        sectionTitle: `${family.charAt(0).toUpperCase() + family.slice(1)} Scale`,
        sectionDescription: `10-step lightness gradient for ${family} palette.`,
        description: `Color scale ${family} at lightness step ${step}`,
        isScale: true,
        scaleGroup: family,
        scaleStep: step,
      });
    });
  });

  // 7. Google Calendar Tokens
  // 7.1 GCal Event Foreground
  GCAL_EVENT_COLORS.forEach((event) => {
    items.push({
      id: `gcal-event-${event.id}`,
      name: `gcal-event-${event.id}`,
      cssVar: `--gcal-event-${event.id}`,
      category: "gcal",
      sectionTitle: "Event Colors (Foreground Line & Text)",
      sectionDescription: "Accent line and text colors for calendar events (IDs 1-11 + default).",
      description: `Google Calendar Event color ID ${event.id} (Foreground)`,
      lightOklch: event.fg,
      darkOklch: event.fg,
      customCssValue: formatOklch(event.fg),
    });
  });

  // 7.2 GCal Event Original (Modal)
  GCAL_EVENT_COLORS.forEach((event) => {
    items.push({
      id: `gcal-original-event-${event.id}`,
      name: `gcal-original-event-${event.id}`,
      cssVar: `--gcal-original-event-${event.id}`,
      category: "gcal",
      sectionTitle: "Event Colors (Original Modal Palette)",
      sectionDescription: "Original vibrant palette used inside event creation and edit modals.",
      description: `Google Calendar Original Event color ID ${event.id} (Modal Palette)`,
      lightOklch: event.orig,
      darkOklch: event.orig,
      customCssValue: formatOklch(event.orig),
    });
  });

  // 7.3 GCal Event Background
  GCAL_EVENT_COLORS.forEach((event) => {
    items.push({
      id: `gcal-event-bg-${event.id}`,
      name: `gcal-event-bg-${event.id}`,
      cssVar: `--gcal-event-bg-${event.id}`,
      category: "gcal",
      sectionTitle: "Event Colors (Card Background Fill)",
      sectionDescription: "Soft tinted background fills for calendar event chips.",
      description: `Google Calendar Event background color ID ${event.id} (Card Fill)`,
      lightOklch: event.bg,
      darkOklch: event.bg,
      customCssValue: formatOklch(event.bg),
    });
  });

  // 7.4 GCal Calendar Colors
  GCAL_CALENDAR_COLORS.forEach((cal) => {
    items.push({
      id: `gcal-calendar-${cal.id}`,
      name: `gcal-calendar-${cal.id}`,
      cssVar: `--gcal-calendar-${cal.id}`,
      category: "gcal",
      sectionTitle: "Calendar Palette (Foreground)",
      sectionDescription: "Calendar categorization colors (IDs 1-24 + default).",
      description: `Google Calendar calendar color ID ${cal.id} (Foreground)`,
      lightOklch: cal.fg,
      darkOklch: cal.fg,
      customCssValue: formatOklch(cal.fg),
    });
  });

  // 7.5 GCal Calendar Original
  GCAL_CALENDAR_COLORS.forEach((cal) => {
    items.push({
      id: `gcal-original-calendar-${cal.id}`,
      name: `gcal-original-calendar-${cal.id}`,
      cssVar: `--gcal-original-calendar-${cal.id}`,
      category: "gcal",
      sectionTitle: "Calendar Palette (Original Modal)",
      sectionDescription: "Original vibrancy values for calendar categories.",
      description: `Google Calendar original calendar color ID ${cal.id}`,
      lightOklch: cal.orig,
      darkOklch: cal.orig,
      customCssValue: formatOklch(cal.orig),
    });
  });

  // 7.6 GCal Calendar Background
  GCAL_CALENDAR_COLORS.forEach((cal) => {
    items.push({
      id: `gcal-calendar-bg-${cal.id}`,
      name: `gcal-calendar-bg-${cal.id}`,
      cssVar: `--gcal-calendar-bg-${cal.id}`,
      category: "gcal",
      sectionTitle: "Calendar Palette (Background Fills)",
      sectionDescription: "Soft tinted fills for calendar cards and folders.",
      description: `Google Calendar calendar color ID ${cal.id} (Background Fill)`,
      lightOklch: cal.bg,
      darkOklch: cal.bg,
      customCssValue: formatOklch(cal.bg),
    });
  });

  return items;
}
