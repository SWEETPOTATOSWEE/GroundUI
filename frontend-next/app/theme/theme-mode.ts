export type ThemeMode = "light" | "dark";

export const THEME_MODE_STORAGE_KEY = "app-theme-mode";
export const THEME_MODE_KEYS = ["light", "dark"] as const;

export const normalizeThemeMode = (value: unknown): ThemeMode =>
  value === "dark" ? "dark" : "light";

export const readStoredThemeMode = (): ThemeMode | null => {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
  if (stored === null) return null;
  return normalizeThemeMode(stored);
};

export const detectThemeModeFromDocument = (): ThemeMode => {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
};

export const applyThemeModeToDocument = (mode: ThemeMode) => {
  if (typeof document === "undefined") return;
  const isDark = mode === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  if (document.body) document.body.classList.remove("dark");
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
};
