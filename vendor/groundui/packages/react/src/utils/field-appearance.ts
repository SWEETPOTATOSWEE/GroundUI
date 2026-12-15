"use client";

import type {DynamicPressMode} from "./dynamic-press";

import {createContext} from "react";

export type NestedFieldAppearance = {
  variant?: "primary" | "secondary" | "ghost" | "glass" | "liquid-glass";
  dynamicPress?: DynamicPressMode;
};

export const NestedFieldAppearanceContext = createContext<NestedFieldAppearance>({});
