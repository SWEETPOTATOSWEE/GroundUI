"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { ColorTokenItem } from "../_lib/tokenCatalog";
import { formatOklch, oklchToHex } from "../_lib/tokenCatalog";
import type { ThemeMode } from "@/app/theme/theme-mode";

interface ColorTokenCardProps {
  token: ColorTokenItem;
  themeMode: ThemeMode;
}

export function ColorTokenCard({ token, themeMode }: ColorTokenCardProps) {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const activeOklch = themeMode === "dark" ? (token.darkOklch ?? token.lightOklch) : token.lightOklch;
  const cssValue =
    themeMode === "dark"
      ? (token.darkCssValue ?? token.customCssValue ?? token.lightCssValue)
      : (token.lightCssValue ?? token.customCssValue);
  const oklchString = activeOklch ? formatOklch(activeOklch) : cssValue ?? `var(${token.cssVar})`;
  const hexValue = activeOklch ? oklchToHex(activeOklch.l, activeOklch.c, activeOklch.h) : "";

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1500);
    } catch {
      // Fallback
    }
  };

  const hasModeVariation =
    token.themeAdaptive ||
    (Boolean(token.lightOklch && token.darkOklch) &&
      (token.lightOklch?.l !== token.darkOklch?.l ||
        token.lightOklch?.c !== token.darkOklch?.c ||
        token.lightOklch?.h !== token.darkOklch?.h)) ||
    (Boolean(token.lightCssValue && token.darkCssValue) && token.lightCssValue !== token.darkCssValue);

  return (
    <div className="group flex flex-wrap items-center justify-between gap-4 py-3 transition-colors first:pt-0 last:pb-0 hover:bg-surface-secondary/40 sm:flex-nowrap">
      {/* Left: Swatch + Name & Description */}
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        {/* Compact Swatch */}
        <div className="relative h-10 w-14 shrink-0 overflow-hidden shape-squircle shape-radius-control-md border border-separator/70">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `radial-gradient(#888 1px, transparent 0)`,
              backgroundSize: "8px 8px",
            }}
          />
          <div
            className="absolute inset-0 transition-colors duration-300"
            style={
              token.preview === "scrollbar-pair"
                ? {
                    backgroundImage:
                      "linear-gradient(to right, var(--scrollbar-thumb) 0 50%, var(--scrollbar-track) 50% 100%)",
                  }
                : { backgroundColor: `var(${token.cssVar}, ${oklchString})` }
            }
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-mono text-sm font-semibold text-foreground">
              {token.name}
            </span>
            {hasModeVariation && (
              <span className="shape-pill bg-background px-2 py-0.5 text-[10px] font-medium text-muted">
                Theme-adaptive
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted" title={token.description}>
            {token.description}
          </p>
        </div>
      </div>

      {/* Right: Values & Copy Actions */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
        <button
          type="button"
          onClick={() => copyToClipboard(`var(${token.cssVar})`, "var")}
          className="inline-flex items-center gap-1 shape-pill bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition hover:bg-surface-secondary"
          title="Copy var expression"
        >
          {copiedType === "var" ? (
            <>
              <Check className="size-3 text-success" />
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3 opacity-70" />
              <span>var()</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => copyToClipboard(token.cssVar, "name")}
          className="inline-flex items-center gap-1 shape-squircle shape-radius-control-sm bg-background px-2 py-1 text-muted transition hover:bg-surface-secondary hover:text-foreground"
          title={`Copy ${token.cssVar}`}
        >
          {copiedType === "name" ? <Check className="size-3 text-success" /> : null}
          <span className="max-w-[160px] truncate">{token.cssVar}</span>
        </button>

        {hexValue && (
          <button
            type="button"
            onClick={() => copyToClipboard(hexValue, "hex")}
            className="inline-flex items-center gap-1 shape-squircle shape-radius-control-sm bg-background px-2 py-1 text-muted transition hover:bg-surface-secondary hover:text-foreground"
            title={`Copy ${hexValue}`}
          >
            {copiedType === "hex" ? <Check className="size-3 text-success" /> : null}
            <span>{hexValue}</span>
          </button>
        )}

        {oklchString && (
          <button
            type="button"
            onClick={() => copyToClipboard(oklchString, "oklch")}
            className="inline-flex items-center gap-1 shape-squircle shape-radius-control-sm bg-background px-2 py-1 text-[10px] text-muted transition hover:bg-surface-secondary hover:text-foreground"
            title={`Copy ${oklchString}`}
          >
            {copiedType === "oklch" ? <Check className="size-3 text-success" /> : null}
            <span className="max-w-[130px] truncate">{oklchString}</span>
          </button>
        )}
      </div>
    </div>
  );
}
