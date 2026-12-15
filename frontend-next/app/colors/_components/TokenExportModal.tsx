"use client";

import { useState } from "react";
import { Check, Copy, Download, X } from "lucide-react";
import type { ColorTokenItem } from "../_lib/tokenCatalog";
import { formatOklch } from "../_lib/tokenCatalog";

const getTokenValue = (token: ColorTokenItem, mode: "light" | "dark") => {
  const oklch =
    mode === "dark"
      ? (token.darkOklch ?? token.lightOklch)
      : token.lightOklch;
  if (oklch) return formatOklch(oklch);

  return mode === "dark"
    ? (token.darkCssValue ?? token.customCssValue ?? token.lightCssValue)
    : (token.lightCssValue ?? token.customCssValue);
};

interface TokenExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokens: ColorTokenItem[];
}

export function TokenExportModal({ isOpen, onClose, tokens }: TokenExportModalProps) {
  const [activeFormat, setActiveFormat] = useState<"css" | "json" | "ts">("css");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  let exportContent = "";

  if (activeFormat === "css") {
    exportContent = `:root {\n` +
      tokens
        .map((t) => {
          const value = getTokenValue(t, "light");
          return value
            ? `  ${t.cssVar}: ${value};`
            : `  /* ${t.cssVar} is provided by the imported theme. */`;
        })
        .join("\n") +
      `\n}\n\n:root.dark {\n` +
      tokens
        .map((t) => {
          const lightValue = getTokenValue(t, "light");
          const darkValue = getTokenValue(t, "dark");
          return darkValue && darkValue !== lightValue ? `  ${t.cssVar}: ${darkValue};` : null;
        })
        .filter((line): line is string => line !== null)
        .join("\n") +
      `\n}`;
  } else if (activeFormat === "json") {
    const jsonObj: Record<string, { cssVar: string; light?: string; dark?: string; category: string }> = {};
    tokens.forEach((t) => {
      jsonObj[t.name] = {
        cssVar: t.cssVar,
        light: getTokenValue(t, "light") ?? `var(${t.cssVar})`,
        dark: getTokenValue(t, "dark") ?? `var(${t.cssVar})`,
        category: t.category,
      };
    });
    exportContent = JSON.stringify(jsonObj, null, 2);
  } else if (activeFormat === "ts") {
    exportContent = `export const APP_COLOR_TOKENS = {\n` +
      tokens
        .map((t) => {
          const lightVal = getTokenValue(t, "light") ?? `var(${t.cssVar})`;
          return `  "${t.name}": "var(${t.cssVar})", // ${lightVal}`;
        })
        .join("\n") +
      `\n} as const;\n`;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const ext = activeFormat === "css" ? "css" : activeFormat === "json" ? "json" : "ts";
    const blob = new Blob([exportContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `color-tokens.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col shape-squircle shape-radius-modal border border-separator bg-background shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-separator px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-foreground">Export Color Tokens</h3>
            <p className="text-xs text-muted">Copy or download color token definitions</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shape-pill p-2 text-muted transition hover:bg-surface hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Format Selector Tabs */}
        <div className="flex items-center gap-2 border-b border-separator/60 px-6 py-3 bg-surface/50">
          <span className="text-xs font-semibold text-muted mr-2">Format:</span>
          {(["css", "json", "ts"] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setActiveFormat(fmt)}
              className={`shape-squircle shape-radius-control-md px-3 py-1.5 text-xs font-semibold uppercase transition ${
                activeFormat === fmt
                  ? "bg-primary text-white shadow-sm"
                  : "bg-surface text-muted hover:text-foreground hover:bg-surface-secondary"
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        {/* Code Content Viewport */}
        <div className="flex-1 overflow-auto p-6">
          <pre className="max-h-[45vh] overflow-x-auto shape-squircle shape-radius-control-lg border border-separator/80 bg-surface p-4 font-mono text-xs text-foreground">
            <code>{exportContent}</code>
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-separator px-6 py-4 bg-surface/30">
          <span className="text-xs text-muted font-mono">{tokens.length} tokens included</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 shape-squircle shape-radius-control-lg border border-separator bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-surface-secondary"
            >
              <Download className="size-4" />
              Download File
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 shape-squircle shape-radius-control-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="size-4 text-white" />
                  <span>Copied to Clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="size-4" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
