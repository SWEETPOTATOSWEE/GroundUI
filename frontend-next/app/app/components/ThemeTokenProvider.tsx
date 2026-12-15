"use client";

import { useEffect } from "react";
import {
  THEME_TOKEN_NAMES,
  THEME_TOKEN_DEFAULT_STORAGE_KEYS,
  THEME_TOKEN_STORAGE_KEYS,
  THEME_TOKEN_UPDATE_EVENT,
} from "../../lib/brandTokens";

const LEGACY_THEME_TOKEN_STORAGE_KEYS = [
  THEME_TOKEN_STORAGE_KEYS.light,
  THEME_TOKEN_STORAGE_KEYS.dark,
  THEME_TOKEN_DEFAULT_STORAGE_KEYS.light,
  THEME_TOKEN_DEFAULT_STORAGE_KEYS.dark,
] as const;

const isLegacyThemeTokenStorageKey = (key: string | null) =>
  LEGACY_THEME_TOKEN_STORAGE_KEYS.some((storageKey) => storageKey === key);

const applyDefaultTokens = () => {
  const root = document.documentElement;
  THEME_TOKEN_NAMES.forEach((name) => {
    root.style.removeProperty(`--${name}`);
    root.style.removeProperty(`--${name}-raw`);
    root.style.removeProperty(`--${name}-h`);
  });

  LEGACY_THEME_TOKEN_STORAGE_KEYS.forEach((key) => {
    window.localStorage.removeItem(key);
  });
};

export default function ThemeTokenProvider() {
  useEffect(() => {
    const applyTokens = () => applyDefaultTokens();

    applyTokens();

    const observer = new MutationObserver(() => {
      applyTokens();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const handleStorageChange = (event: StorageEvent) => {
      if (isLegacyThemeTokenStorageKey(event.key)) {
        applyTokens();
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") applyTokens();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", applyTokens);
    window.addEventListener(THEME_TOKEN_UPDATE_EVENT, applyTokens as EventListener);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", applyTokens);
      window.removeEventListener(THEME_TOKEN_UPDATE_EVENT, applyTokens as EventListener);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return null;
}
