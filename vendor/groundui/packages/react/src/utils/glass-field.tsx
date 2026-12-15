"use client";

import React, {createContext} from "react";

// Composed fields let their outer group own the glass surface.
export const FieldSurfaceContext = createContext(false);

export function isGlassVariant(variant: unknown): variant is "glass" | "liquid-glass" {
  return variant === "glass" || variant === "liquid-glass";
}

export function getGlassSurfaceClassName(variant: unknown): string {
  if (variant === "liquid-glass") return "liquid-glass-surface";
  if (variant === "glass") return "glass-surface";
  return "";
}

export function getGlassFieldClassName(variant: unknown): string {
  if (variant === "liquid-glass") return "liquid-glass-surface liquid-glass-field";
  if (variant === "glass") return "glass-surface glass-field";
  return "";
}

export function hasGlassSurfaceClassName(className: unknown): boolean {
  if (typeof className !== "string") return false;
  const tokens = className.split(/\s+/);
  return tokens.includes("glass-surface") || tokens.includes("liquid-glass-surface");
}

export function hasLiquidGlassSurfaceClassName(className: unknown): boolean {
  return typeof className === "string" && className.split(/\s+/).includes("liquid-glass-surface");
}

export function GlassOutline({isGlass}: {isGlass?: boolean}) {
  return isGlass ? (
    <span aria-hidden="true" className="shape-inherit" data-slot="glass-outline" />
  ) : null;
}
