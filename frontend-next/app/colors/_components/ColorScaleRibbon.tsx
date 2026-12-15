"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { SCALE_STEPS } from "../_lib/tokenCatalog";

interface ColorScaleRibbonProps {
  family: string;
}

export function ColorScaleRibbon({ family }: ColorScaleRibbonProps) {
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const handleCopy = async (varName: string) => {
    try {
      await navigator.clipboard.writeText(`var(${varName})`);
      setCopiedToken(varName);
      setTimeout(() => setCopiedToken(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="py-4 first:pt-1">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h4 className="font-mono text-sm font-semibold capitalize text-foreground">
            {family} Scale
          </h4>
          <p className="text-xs text-muted">Steps: 50 — 900</p>
        </div>
        {selectedStep !== null && (
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-muted">--color-{family}-{selectedStep}</span>
            <button
              type="button"
              onClick={() => handleCopy(`--color-${family}-${selectedStep}`)}
            className="inline-flex items-center gap-1 shape-squircle shape-radius-compact bg-surface px-2 py-1 text-foreground transition hover:bg-surface-secondary"
            >
              {copiedToken === `--color-${family}-${selectedStep}` ? (
                <>
                  <Check className="size-3 text-success" />
                  <span className="text-success">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3 opacity-70" />
                  <span>Copy var()</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Connected Ribbon Swatch */}
      <div className="grid grid-cols-10 overflow-hidden shape-squircle shape-radius-control-lg border border-separator/80">
        {SCALE_STEPS.map((step) => {
          const varName = `--color-${family}-${step}`;
          const isSelected = selectedStep === step;

          return (
            <button
              key={step}
              type="button"
              onClick={() => {
                setSelectedStep(step);
                handleCopy(varName);
              }}
              onMouseEnter={() => setSelectedStep(step)}
              className={`group relative flex h-16 flex-col items-center justify-end pb-1.5 transition-all duration-150 focus:outline-none ${
                isSelected ? "ring-2 ring-primary ring-offset-1 z-10 scale-105" : ""
              }`}
              style={{ backgroundColor: `var(${varName})` }}
              title={`Click to copy var(${varName})`}
            >
              <span
                  className={`shape-squircle shape-radius-compact px-1 text-[10px] font-mono font-medium backdrop-blur-sm transition-opacity ${
                  step < 500
                    ? "bg-black/20 text-black"
                    : "bg-white/20 text-white"
                } ${isSelected ? "opacity-100 font-bold" : "opacity-75 group-hover:opacity-100"}`}
              >
                {step}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
