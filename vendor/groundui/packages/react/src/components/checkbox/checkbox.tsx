"use client";

import type {DOMRenderProps} from "../../utils/dom";
import type {CheckboxVariants} from "@groundui/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";
import type {
  CheckboxButtonRenderProps,
  CheckboxFieldRenderProps,
} from "react-aria-components/Checkbox";

import {checkboxVariants} from "@groundui/styles";
import React, {createContext, use} from "react";
import {
  CheckboxButton as CheckboxButtonPrimitive,
  CheckboxField as CheckboxFieldPrimitive,
} from "react-aria-components/Checkbox";
import {LabelContext} from "react-aria-components/Label";

import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {CheckboxGroupContext} from "../checkbox-group/checkbox-group";

const LABEL_SPAN_CONTEXT = {elementType: "span" as const};

const LIGHT_GCAL_COLOR_IDS = new Set([
  "5", "6", "7", "9", "10", "11", "12", "13", "14", "15", "17", "18", "19", "20", "21", "22", "23",
]);

function parseOklchLightness(colorStr: string): number | null {
  const match = colorStr.match(/oklch\(\s*([\d.]+%?)/i);
  const raw = match?.[1];
  if (!raw) return null;
  if (raw.endsWith("%")) {
    return parseFloat(raw) / 100;
  }
  return parseFloat(raw);
}

function parseHexRgbLuminance(hex: string): number | null {
  if (!hex.startsWith("#")) return null;
  let clean = hex.slice(1).trim();
  if (clean.length === 3 || clean.length === 4) {
    clean = clean.split("").map((c) => c + c).join("").slice(0, 6);
  }
  if (clean.length !== 6 && clean.length !== 8) return null;
  const rHex = clean.slice(0, 2);
  const gHex = clean.slice(2, 4);
  const bHex = clean.slice(4, 6);
  const r = parseInt(rHex, 16);
  const g = parseInt(gHex, 16);
  const b = parseInt(bHex, 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function parseRgbLuminance(colorStr: string): number | null {
  const match = colorStr.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  const rStr = match?.[1];
  const gStr = match?.[2];
  const bStr = match?.[3];
  if (!rStr || !gStr || !bStr) return null;
  const r = parseFloat(rStr);
  const g = parseFloat(gStr);
  const b = parseFloat(bStr);
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function isLightColor(rawColor: string): boolean {
  const color = rawColor.trim();
  if (!color) return false;

  // 1. Direct gcal original variable pattern (SSR safe)
  const gcalMatch = color.match(/--gcal-original-calendar-([a-zA-Z0-9_-]+)/);
  const id = gcalMatch?.[1];
  if (id) {
    if (LIGHT_GCAL_COLOR_IDS.has(id)) {
      return true;
    }
    if (id === "default") {
      return false;
    }
  }

  // 2. In browser, resolve CSS variable with getComputedStyle
  if (typeof window !== "undefined" && typeof document !== "undefined" && color.includes("var(")) {
    const varMatch = color.match(/var\(\s*(--[a-zA-Z0-9_-]+)/);
    const varName = varMatch?.[1];
    if (varName) {
      try {
        const resolved = window.getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
        if (resolved && resolved !== color) {
          return isLightColor(resolved);
        }
      } catch {
        // SSR / fallback safe
      }
    }
  }

  // 3. OKLCH: L > 0.68
  const oklchL = parseOklchLightness(color);
  if (oklchL !== null) {
    return oklchL > 0.68;
  }

  // 4. Hex: relative luminance > 0.68
  const hexLum = parseHexRgbLuminance(color);
  if (hexLum !== null) {
    return hexLum > 0.68;
  }

  // 5. RGB: luminance > 0.68
  const rgbLum = parseRgbLuminance(color);
  if (rgbLum !== null) {
    return rgbLum > 0.68;
  }

  return false;
}

function computeAutoIconColor(color?: string, explicitIconColor?: string): string | undefined {
  if (explicitIconColor) {
    return explicitIconColor;
  }
  if (!color) {
    return undefined;
  }
  const light = isLightColor(color);
  return light ? "var(--foreground, #111827)" : "var(--background, #ffffff)";
}

interface CheckboxContext {
  slots?: ReturnType<typeof checkboxVariants>;
  state?: CheckboxFieldRenderProps;
  color?: string;
  iconColor?: string;
}

const CheckboxContext = createContext<CheckboxContext>({});

/* -------------------------------------------------------------------------------------------------
 * Checkbox (Field) — React Aria `CheckboxField`.
 * -----------------------------------------------------------------------------------------------*/
interface CheckboxRootProps
  extends ComponentPropsWithRef<typeof CheckboxFieldPrimitive>, CheckboxVariants {
  /** The name of the checkbox, used when submitting an HTML form. */
  name?: string;
  /** Custom background/border color for the checkbox when selected */
  color?: string;
  /** Custom icon/checkmark color when selected (defaults to auto contrast calculation) */
  iconColor?: string;
}

const CheckboxRoot = ({
  children,
  className,
  color,
  iconColor,
  style,
  variant,
  ...props
}: CheckboxRootProps) => {
  const checkboxGroupContext = use(CheckboxGroupContext);
  const effectiveVariant = variant ?? checkboxGroupContext.variant;
  const slots = React.useMemo(
    () => checkboxVariants({variant: effectiveVariant}),
    [effectiveVariant],
  );

  const resolvedIconColor = React.useMemo(
    () => computeAutoIconColor(color, iconColor),
    [color, iconColor],
  );

  const computedStyle = React.useMemo(() => {
    if (!color) return style;

    const colorStyles: Record<string, string> = {
      "--checkbox-color": color,
    };
    if (resolvedIconColor) {
      colorStyles["--checkbox-icon-color"] = resolvedIconColor;
    }

    if (typeof style === "function") {
      return ((renderProps: any) => ({
        ...colorStyles,
        ...style(renderProps),
      })) as any;
    }

    return {
      ...colorStyles,
      ...style,
    };
  }, [color, resolvedIconColor, style]);

  return (
    <CheckboxFieldPrimitive
      data-slot="checkbox"
      {...props}
      style={computedStyle as any}
      className={composeTwRenderProps(className, slots.base())}
    >
      {(state) => (
        <CheckboxContext value={{slots, state, color, iconColor: resolvedIconColor}}>
          {children != null ? (
            typeof children === "function" ? children(state) : children
          ) : (
            <CheckboxContent>
              <CheckboxControl>
                <CheckboxIndicator />
              </CheckboxControl>
            </CheckboxContent>
          )}
        </CheckboxContext>
      )}
    </CheckboxFieldPrimitive>
  );
};

CheckboxRoot.displayName = "GroundUI.Checkbox";

/* -------------------------------------------------------------------------------------------------
 * Checkbox.Content — the clickable `CheckboxButton` label wrapping the control + `Label`.
 * Keep `Description`/`FieldError` as siblings of `Checkbox.Content`.
 * -----------------------------------------------------------------------------------------------*/
interface CheckboxContentProps extends ComponentPropsWithRef<typeof CheckboxButtonPrimitive> {}

const CheckboxContent = ({children, className, ...props}: CheckboxContentProps) => {
  const {slots} = use(CheckboxContext);

  return (
    <CheckboxButtonPrimitive
      data-slot="checkbox-content"
      {...props}
      className={composeTwRenderProps(className, slots?.content())}
    >
      {(state) => (
        <LabelContext value={LABEL_SPAN_CONTEXT}>
          {typeof children === "function" ? children(state) : children}
        </LabelContext>
      )}
    </CheckboxButtonPrimitive>
  );
};

CheckboxContent.displayName = "GroundUI.Checkbox.Content";

/* -----------------------------------------------------------------------------------------------*/

interface CheckboxControlProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const CheckboxControl = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  ...props
}: CheckboxControlProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof CheckboxControlProps<E>>) => {
  const {slots} = use(CheckboxContext);

  return (
    <dom.span
      className={composeSlotClassName(slots?.control, className)}
      data-slot="checkbox-control"
      {...(props as any)}
    >
      {children}
    </dom.span>
  );
};

CheckboxControl.displayName = "GroundUI.Checkbox.Control";

/* -----------------------------------------------------------------------------------------------*/

interface CheckboxIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode | ((props: CheckboxFieldRenderProps) => ReactNode);
  className?: string;
}

const CheckboxIndicator = <E extends keyof React.JSX.IntrinsicElements = "span">({
  children,
  className,
  style,
  ...props
}: CheckboxIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof CheckboxIndicatorProps<E>>) => {
  const {slots, state, iconColor} = use(CheckboxContext);

  const isSelected = state?.isSelected;
  const isIndeterminate = state?.isIndeterminate;

  const content =
    typeof children === "function" ? (
      children(state ?? ({} as CheckboxFieldRenderProps))
    ) : children ? (
      children
    ) : isIndeterminate ? (
      <svg
        aria-hidden="true"
        data-slot="checkbox-default-indicator--indeterminate"
        fill="none"
        role="presentation"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth={3}
        viewBox="0 0 24 24"
      >
        <line x1="21" x2="3" y1="12" y2="12" />
      </svg>
    ) : (
      <svg
        aria-hidden="true"
        data-slot="checkbox-default-indicator--checkmark"
        fill="none"
        role="presentation"
        stroke="currentColor"
        strokeDasharray={22}
        strokeDashoffset={isSelected ? 44 : 66}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        viewBox="0 0 17 18"
      >
        <polyline points="1 9 7 14 15 4" />
      </svg>
    );

  return (
    <dom.span
      aria-hidden="true"
      className={composeSlotClassName(slots?.indicator, className)}
      data-slot="checkbox-indicator"
      style={iconColor ? {color: iconColor, ...(style as any)} : style}
      {...(props as any)}
    >
      {content}
    </dom.span>
  );
};

CheckboxIndicator.displayName = "GroundUI.Checkbox.Indicator";

/* ----------------------------------------------------------------------------------------------*/

export {CheckboxRoot, CheckboxContent, CheckboxControl, CheckboxIndicator};
export type {
  CheckboxRootProps,
  CheckboxContentProps,
  CheckboxControlProps,
  CheckboxIndicatorProps,
  CheckboxFieldRenderProps,
  CheckboxButtonRenderProps,
};
