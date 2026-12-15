// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  normalizeThemeMode,
  readStoredThemeMode,
  detectThemeModeFromDocument,
  applyThemeModeToDocument,
  THEME_MODE_STORAGE_KEY,
  THEME_MODE_KEYS,
} from "./theme-mode";
import {
  BRAND_TOKEN_NAMES,
  LIGHT_BRAND_COLORS,
  DARK_BRAND_COLORS,
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
  getDefaultModeColors,
  THEME_TOKEN_NAMES,
  getThemeTokenCss,
  THEME_TOKEN_STORAGE_KEYS,
  THEME_TOKEN_DEFAULT_STORAGE_KEYS,
  THEME_TOKEN_UPDATE_EVENT,
} from "./tokens";

function parseThemeInlineTokens(cssContent: string): Record<string, string> {
  const themeInlineMatch = cssContent.match(/@theme\s+inline\s*\{([\s\S]*?)\}/);
  if (!themeInlineMatch) {
    throw new Error("Could not find @theme inline block in CSS content");
  }
  const body = themeInlineMatch[1];
  const entries: Record<string, string> = {};
  const lineRegex = /^\s*(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/gm;
  let match: RegExpExecArray | null;
  while ((match = lineRegex.exec(body)) !== null) {
    entries[match[1]] = match[2].trim();
  }
  return entries;
}

describe("Theme Module Canonicalization", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.style.cssText = "";
  });

  describe("Theme Mode Utilities", () => {
    it("normalizes theme mode correctly", () => {
      expect(normalizeThemeMode("dark")).toBe("dark");
      expect(normalizeThemeMode("light")).toBe("light");
      expect(normalizeThemeMode("invalid")).toBe("light");
      expect(normalizeThemeMode(null)).toBe("light");
      expect(normalizeThemeMode(undefined)).toBe("light");
    });

    it("reads stored theme mode from localStorage", () => {
      expect(readStoredThemeMode()).toBeNull();

      window.localStorage.setItem(THEME_MODE_STORAGE_KEY, "dark");
      expect(readStoredThemeMode()).toBe("dark");

      window.localStorage.setItem(THEME_MODE_STORAGE_KEY, "light");
      expect(readStoredThemeMode()).toBe("light");
    });

    it("detects theme mode from document root class list", () => {
      expect(detectThemeModeFromDocument()).toBe("light");

      document.documentElement.classList.add("dark");
      expect(detectThemeModeFromDocument()).toBe("dark");

      document.documentElement.classList.remove("dark");
      expect(detectThemeModeFromDocument()).toBe("light");
    });

    it("applies theme mode to document element and color-scheme", () => {
      applyThemeModeToDocument("dark");
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(document.documentElement.style.colorScheme).toBe("dark");

      applyThemeModeToDocument("light");
      expect(document.documentElement.classList.contains("dark")).toBe(false);
      expect(document.documentElement.style.colorScheme).toBe("light");
    });

    it("exposes canonical constants", () => {
      expect(THEME_MODE_STORAGE_KEY).toBe("app-theme-mode");
      expect(THEME_MODE_KEYS).toEqual(["light", "dark"]);
    });
  });

  describe("Theme & Brand Tokens", () => {
    it("defines consistent brand token names", () => {
      expect(BRAND_TOKEN_NAMES).toEqual([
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
      ]);
    });

    it("provides light and dark brand colors for all brand token names", () => {
      BRAND_TOKEN_NAMES.forEach((name) => {
        expect(LIGHT_BRAND_COLORS[name]).toBeDefined();
        expect(DARK_BRAND_COLORS[name]).toBeDefined();
        expect(typeof LIGHT_BRAND_COLORS[name].l).toBe("number");
        expect(typeof LIGHT_BRAND_COLORS[name].c).toBe("number");
        expect(typeof LIGHT_BRAND_COLORS[name].h).toBe("number");
      });
    });

    it("returns correct default mode colors", () => {
      expect(getDefaultModeColors("light")).toBe(LIGHT_THEME_COLORS);
      expect(getDefaultModeColors("dark")).toBe(DARK_THEME_COLORS);
    });

    it("generates exact CSS containing :root and :root.dark blocks", () => {
      const css = getThemeTokenCss();
      expect(css).toContain(":root {");
      expect(css).toContain(":root.dark {");
      expect(css).toContain("--primary: oklch(");
      expect(css).toContain("--primary-sub1: oklch(");
      expect(css).toContain("--primary-sub2: oklch(");
      expect(css).toContain("--primary-sub3: oklch(");
      expect(css).toContain("--saturday: oklch(");
      expect(css).toContain("--sunday: oklch(");
      expect(css).toContain("--priority-low: oklch(");
      expect(css).toContain("--priority-normal: oklch(");
      expect(css).toContain("--priority-high: oklch(");
      expect(css).toContain("--priority-urgent: oklch(");
      expect(css).toContain("--white-raw:");
      expect(css).toContain("--background-raw:");
      expect(css).toContain("--foreground-raw:");
    });

    it("exports canonical storage keys and event names", () => {
      expect(THEME_TOKEN_STORAGE_KEYS.light).toBe("colors-light");
      expect(THEME_TOKEN_STORAGE_KEYS.dark).toBe("colors-dark");
      expect(THEME_TOKEN_DEFAULT_STORAGE_KEYS.light).toBe("colors-default-light");
      expect(THEME_TOKEN_DEFAULT_STORAGE_KEYS.dark).toBe("colors-default-dark");
      expect(THEME_TOKEN_UPDATE_EVENT).toBe("calendar-theme-tokens-updated");
      expect(THEME_TOKEN_NAMES.length).toBeGreaterThan(0);
    });
  });

  describe("Tailwind v4 entry.css Theme Canonicalization", () => {
    const entryCssPath = path.resolve(__dirname, "../../styles/global/entry.css");
    const tailwindConfigPath = path.resolve(__dirname, "../../tailwind.config.ts");

    it("parses entry.css @theme inline and verifies font family aliases", () => {
      const cssContent = fs.readFileSync(entryCssPath, "utf-8");
      const tokens = parseThemeInlineTokens(cssContent);

      expect(tokens["--font-heading"]).toBe("var(--font-sans)");
      expect(tokens["--font-sans"]).toBe('"Pretendard", ui-sans-serif, system-ui, sans-serif');
      expect(tokens["--font-display"]).toBe('"Pretendard", sans-serif');
      expect(tokens["--font-plex"]).toBe('"Pretendard", sans-serif');
      expect(tokens["--font-mono"]).toBe('"Pretendard", monospace');
    });

    it("verifies all semantic and surface color aliases in entry.css @theme inline", () => {
      const cssContent = fs.readFileSync(entryCssPath, "utf-8");
      const tokens = parseThemeInlineTokens(cssContent);

      // Base neutrals
      expect(tokens["--color-white"]).toBe("var(--white)");
      expect(tokens["--color-black"]).toBe("var(--black)");
      expect(tokens["--color-snow"]).toBe("var(--snow)");
      expect(tokens["--color-eclipse"]).toBe("var(--eclipse)");

      // Semantic background/foreground
      expect(tokens["--color-background"]).toBe("var(--background)");
      expect(tokens["--color-background-secondary"]).toBe("var(--background-secondary)");
      expect(tokens["--color-background-tertiary"]).toBe("var(--background-tertiary)");
      expect(tokens["--color-background-inverse"]).toBe("var(--background-inverse)");
      expect(tokens["--color-foreground"]).toBe("var(--foreground)");
      expect(tokens["--color-muted"]).toBe("var(--muted)");

      // Surfaces and cards
      expect(tokens["--color-surface"]).toBe("var(--surface)");
      expect(tokens["--color-surface-foreground"]).toBe("var(--surface-foreground)");
      expect(tokens["--color-surface-hover"]).toBe("var(--surface-hover)");
      expect(tokens["--color-surface-secondary"]).toBe("var(--surface-secondary)");
      expect(tokens["--color-surface-secondary-foreground"]).toBe("var(--surface-secondary-foreground)");
      expect(tokens["--color-surface-tertiary"]).toBe("var(--surface-tertiary)");
      expect(tokens["--color-surface-tertiary-foreground"]).toBe("var(--surface-tertiary-foreground)");
      expect(tokens["--color-card"]).toBe("var(--surface)");
      expect(tokens["--color-card-foreground"]).toBe("var(--surface-foreground)");
      expect(tokens["--color-popover"]).toBe("var(--surface)");
      expect(tokens["--color-popover-foreground"]).toBe("var(--surface-foreground)");

      // Feedback & interactive
      expect(tokens["--color-overlay"]).toBe("var(--overlay)");
      expect(tokens["--color-overlay-foreground"]).toBe("var(--overlay-foreground)");
      expect(tokens["--color-accent"]).toBe("var(--accent)");
      expect(tokens["--color-accent-foreground"]).toBe("var(--accent-foreground)");
      expect(tokens["--color-success"]).toBe("var(--success)");
      expect(tokens["--color-warning"]).toBe("var(--warning)");
      expect(tokens["--color-danger"]).toBe("var(--danger)");
      expect(tokens["--color-destructive"]).toBe("var(--danger)");
      expect(tokens["--color-destructive-foreground"]).toBe("var(--danger-foreground)");
      expect(tokens["--color-border"]).toBe("var(--border)");
      expect(tokens["--color-separator"]).toBe("var(--separator)");
      expect(tokens["--color-focus"]).toBe("var(--focus)");
      expect(tokens["--color-link"]).toBe("var(--link)");
      expect(tokens["--color-backdrop"]).toBe("var(--backdrop)");
    });

    it("verifies field aliases in entry.css @theme inline", () => {
      const cssContent = fs.readFileSync(entryCssPath, "utf-8");
      const tokens = parseThemeInlineTokens(cssContent);

      expect(tokens["--color-field-bg"]).toBe("var(--field-background)");
      expect(tokens["--color-field-background"]).toBe("var(--field-background)");
      expect(tokens["--color-field-foreground"]).toBe("var(--field-foreground)");
      expect(tokens["--color-field-placeholder"]).toBe("var(--field-placeholder)");
      expect(tokens["--color-field-border"]).toBe("var(--field-border)");
      expect(tokens["--color-field-hover"]).toBe("var(--field-hover)");
      expect(tokens["--color-field-focus"]).toBe("var(--field-focus)");
      expect(tokens["--color-field-border-hover"]).toBe("var(--field-border-hover)");
      expect(tokens["--color-field-border-focus"]).toBe("var(--field-border-focus)");
    });

    it("verifies primary, weekday, and priority color aliases in entry.css @theme inline", () => {
      const cssContent = fs.readFileSync(entryCssPath, "utf-8");
      const tokens = parseThemeInlineTokens(cssContent);

      expect(tokens["--color-primary"]).toBe("var(--primary)");
      expect(tokens["--color-primary-foreground"]).toBe("var(--background)");
      expect(tokens["--color-primary-sub1"]).toBe("var(--primary-sub1)");
      expect(tokens["--color-primary-sub1-low"]).toBe("var(--primary-sub1-low)");
      expect(tokens["--color-primary-sub1-background"]).toBe("var(--primary-sub1-background)");
      expect(tokens["--color-primary-sub2"]).toBe("var(--primary-sub2)");
      expect(tokens["--color-primary-sub2-low"]).toBe("var(--primary-sub2-low)");
      expect(tokens["--color-primary-sub2-background"]).toBe("var(--primary-sub2-background)");
      expect(tokens["--color-primary-sub3"]).toBe("var(--primary-sub3)");
      expect(tokens["--color-primary-sub3-low"]).toBe("var(--primary-sub3-low)");
      expect(tokens["--color-primary-sub3-background"]).toBe("var(--primary-sub3-background)");
      expect(tokens["--color-primary-hover"]).toBe("var(--primary-hover)");
      expect(tokens["--color-primary-low"]).toBe("var(--primary-low)");
      expect(tokens["--color-primary-background"]).toBe("var(--primary-background)");

      expect(tokens["--color-saturday"]).toBe("var(--saturday)");
      expect(tokens["--color-sunday"]).toBe("var(--sunday)");

      expect(tokens["--color-priority-low"]).toBe("var(--priority-low)");
      expect(tokens["--color-priority-normal"]).toBe("var(--priority-normal)");
      expect(tokens["--color-priority-high"]).toBe("var(--priority-high)");
      expect(tokens["--color-priority-urgent"]).toBe("var(--priority-urgent)");
    });

    it("verifies Google Calendar color tokens (gcal-0 through gcal-11)", () => {
      const cssContent = fs.readFileSync(entryCssPath, "utf-8");
      const tokens = parseThemeInlineTokens(cssContent);

      expect(tokens["--color-gcal-default"]).toBe("var(--gcal-event-default)");
      expect(tokens["--color-gcal-0"]).toBe("var(--gcal-event-default)");

      for (let i = 1; i <= 11; i++) {
        expect(tokens[`--color-gcal-${i}`]).toBe(`var(--gcal-event-${i})`);
      }
    });

    it("ensures tailwind.config.ts does not contain duplicated colors or fontFamily definitions", () => {
      const configContent = fs.readFileSync(tailwindConfigPath, "utf-8");

      expect(configContent).not.toContain("colorToken");
      expect(configContent).not.toContain("extend:");
      expect(configContent).not.toContain("colors:");
      expect(configContent).not.toContain("fontFamily:");
    });
  });
});
