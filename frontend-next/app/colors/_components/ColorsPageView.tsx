"use client";

import { useMemo, useState, useEffect } from "react";
import {
  Activity,
  Boxes,
  Code2,
  Eye,
  Grid,
  Layers,
  LayoutGrid,
  Moon,
  Paintbrush,
  Search,
  Shapes,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import {
  buildTokenCatalog,
  type TokenCategory,
} from "../_lib/tokenCatalog";
import { ColorShowcase } from "./ColorShowcase";
import {
  GroundUIShowcase,
  GROUNDUI_COMPONENT_CATALOG,
  GROUNDUI_COMPONENT_CATEGORIES,
  type ComponentCategoryId,
} from "./GroundUIShowcase";
import { CompositeStressSandbox } from "./CompositeStressSandbox";
import { UnifiedG2MorphShowcase } from "./UnifiedG2MorphShowcase";
import { TokenExportModal } from "./TokenExportModal";
import {
  detectThemeModeFromDocument,
  applyThemeModeToDocument,
  type ThemeMode,
} from "@/app/theme/theme-mode";

export type WorkbenchView =
  | "groundui-showcase"
  | "composite-sandbox"
  | "g2-shape-lab"
  | "color-showcase";

const CATEGORIES: Array<{ id: TokenCategory; label: string }> = [
  { id: "all", label: "All Tokens" },
  { id: "brand", label: "Brand & Primary" },
  { id: "calendar-priority", label: "Calendar & Priority" },
  { id: "groundui-surfaces", label: "GroundUI Surfaces" },
  { id: "groundui-feedback", label: "GroundUI Feedback" },
  { id: "groundui-forms", label: "GroundUI Forms" },
  { id: "scales", label: "Color Scales (50-900)" },
  { id: "gcal", label: "Google Calendar" },
];

const CANVAS_STAGE_PRESETS = [
  { id: "surface", label: "Clean" },
  { id: "grid", label: "Grid" },
  { id: "mesh", label: "Mesh" },
  { id: "aurora", label: "Aurora" },
  { id: "typography", label: "Type Stage" },
  // Christian Holzinger · https://unsplash.com/photos/741ESG1x_-o
  { id: "burano", label: "Colorful Street", image: "/stage/burano.webp" },
  // Steffen Lemmerzahl · https://unsplash.com/photos/Dhry4WGGg-g
  { id: "mosaic", label: "Mosaic Tiles", image: "/stage/mosaic.webp" },
  // Ricardo Gomez Angel · https://unsplash.com/photos/YYuCxwu93l8
  { id: "facade", label: "Geometric Facade", image: "/stage/facade.webp" },
  // Hediyeh Hedayati · https://unsplash.com/photos/bwK7lZzOJo8
  { id: "stained-glass", label: "Stained Glass", image: "/stage/stained-glass.webp" },
] as const;

export type CanvasStagePreset = (typeof CANVAS_STAGE_PRESETS)[number]["id"];

const PHOTO_STAGE_SCRIM =
  "linear-gradient(color-mix(in srgb, var(--surface) 45%, transparent), color-mix(in srgb, var(--surface) 45%, transparent))";

interface OverlayHudSnapshot {
  slot: string;
  motionPhase: string;
  placement: string;
  triggerVariant: string;
  triggerColorMix: string;
  width: string;
  height: string;
}

export interface ColorsPageViewProps {
  defaultView?: WorkbenchView;
}

export function ColorsPageView({
  defaultView = "groundui-showcase",
}: ColorsPageViewProps = {}) {
  const [activeView, setActiveView] = useState<WorkbenchView>(defaultView);
  const [activeCategory, setActiveCategory] = useState<TokenCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [themeMode, setThemeMode] = useState<ThemeMode>("light");
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Workbench state for GroundUI Showcase
  const [componentCategory, setComponentCategory] = useState<ComponentCategoryId>("all");
  const [componentSearch, setComponentSearch] = useState("");
  const [focusedComponentId, setFocusedComponentId] = useState<string>("");
  const [canvasPreset, setCanvasPreset] = useState<CanvasStagePreset>("surface");
  const [showMotionHud, setShowMotionHud] = useState(false);
  const [showShapeDebugger, setShowShapeDebugger] = useState(false);
  const [overlayHud, setOverlayHud] = useState<OverlayHudSnapshot | null>(null);

  // Initialize theme mode from document on mount
  useEffect(() => {
    const currentMode = detectThemeModeFromDocument();
    setThemeMode(currentMode);
  }, []);

  // Live MutationObserver for Motion & Droplet Inspector HUD
  useEffect(() => {
    if (!showMotionHud || typeof document === "undefined") {
      setOverlayHud(null);
      return;
    }

    const inspectActiveOverlays = () => {
      const candidates = document.querySelectorAll<HTMLElement>(
        '[data-motion-phase], [data-slot="select-popover"], [data-slot="autocomplete-popover"], [data-slot="date-picker-popover"], [data-slot="date-range-picker-popover"], [data-slot="dropdown-popover"], [data-slot="modal-dialog"], [data-slot="alert-dialog-dialog"], .popover',
      );
      const latest = candidates.length > 0 ? candidates[candidates.length - 1] : null;
      if (!latest) {
        setOverlayHud(null);
        return;
      }
      setOverlayHud({
        slot: latest.dataset.slot ?? (latest.classList.contains("popover") ? "popover" : "overlay"),
        motionPhase: latest.dataset.motionPhase ?? "open",
        placement: latest.dataset.placement ?? "center",
        triggerVariant: latest.dataset.triggerVariant ?? "default",
        triggerColorMix: latest.dataset.triggerColorMix ?? "0",
        width: latest.style.width || `${Math.round(latest.getBoundingClientRect().width)}px`,
        height: latest.style.height || `${Math.round(latest.getBoundingClientRect().height)}px`,
      });
    };

    inspectActiveOverlays();
    const observer = new MutationObserver(inspectActiveOverlays);
    observer.observe(document.body, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: [
        "data-motion-phase",
        "data-placement",
        "data-trigger-variant",
        "data-trigger-color-mix",
        "style",
      ],
    });

    return () => observer.disconnect();
  }, [showMotionHud]);

  const toggleThemeMode = () => {
    const nextMode: ThemeMode = themeMode === "light" ? "dark" : "light";
    setThemeMode(nextMode);
    applyThemeModeToDocument(nextMode);
  };

  const allTokens = useMemo(() => buildTokenCatalog(), []);

  // Filter tokens based on category and search query
  const filteredTokens = useMemo(() => {
    let result = allTokens;

    if (activeCategory !== "all") {
      result = result.filter((item) => item.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.cssVar.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.sectionTitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q),
      );
    }

    return result;
  }, [allTokens, activeCategory, searchQuery]);

  const filteredCatalog = useMemo(() => {
    const q = componentSearch.trim().toLowerCase();
    return GROUNDUI_COMPONENT_CATALOG.filter((item) => {
      if (componentCategory !== "all" && item.category !== componentCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.exports.some((exp) => exp.toLowerCase().includes(q)) ||
        item.subpathExports.some((sub) => sub.toLowerCase().includes(q))
      );
    });
  }, [componentCategory, componentSearch]);

  const totalSubpathExports = useMemo(() => {
    const set = new Set<string>();
    for (const item of GROUNDUI_COMPONENT_CATALOG) {
      for (const sub of item.subpathExports) set.add(sub);
    }
    return set.size;
  }, []);

  const canvasBackgroundStyle = useMemo(() => {
    if (canvasPreset === "grid") {
      return {
        backgroundImage:
          "radial-gradient(circle, color-mix(in oklab, var(--foreground) 18%, transparent) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      };
    }
    if (canvasPreset === "mesh") {
      return {
        backgroundImage:
          "radial-gradient(at 15% 20%, color-mix(in oklab, var(--primary) 30%, transparent) 0px, transparent 50%), radial-gradient(at 85% 25%, color-mix(in oklab, var(--primary-sub1) 32%, transparent) 0px, transparent 52%), radial-gradient(at 50% 85%, color-mix(in oklab, var(--primary-sub2) 28%, transparent) 0px, transparent 55%)",
      };
    }
    if (canvasPreset === "aurora") {
      return {
        backgroundImage:
          "linear-gradient(135deg, color-mix(in oklab, var(--primary) 22%, transparent) 0%, color-mix(in oklab, var(--primary-sub2) 22%, transparent) 50%, color-mix(in oklab, var(--success) 20%, transparent) 100%)",
      };
    }
    return undefined;
  }, [canvasPreset]);
  const activeStage = CANVAS_STAGE_PRESETS.find((preset) => preset.id === canvasPreset);
  const stageImage = activeStage && "image" in activeStage ? activeStage.image : undefined;

  return (
    <div
      className="min-h-screen bg-surface text-foreground selection:bg-primary/20"
      data-shape-debug={showShapeDebugger ? "true" : undefined}
    >
      {stageImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `${PHOTO_STAGE_SCRIM}, url("${stageImage}")` }}
        />
      )}
      {showShapeDebugger && (
        <style>{`
          [data-shape-debug="true"] [data-shape-renderer]:not([data-slot="glass-outline"]) {
            outline: 1.5px dashed rgba(6, 182, 212, 0.85) !important;
            outline-offset: 2px !important;
          }
          [data-shape-debug="true"] [data-slot="glass-outline"] {
            box-shadow: inset 0 0 0 1.5px rgba(236, 72, 153, 0.9) !important;
          }
        `}</style>
      )}

      {/* Top Navigation & Global Workbench Control Bar */}
      <header className="sticky top-0 z-30 border-b border-separator/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex size-8 items-center justify-center shape-squircle shape-radius-control-md shadow-sm"
              style={{ backgroundColor: "var(--primary)", color: "#ffffff" }}
            >
              <Paintbrush className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-foreground">
                  GroundUI UI Workbench
                </h1>
                <span className="shape-pill bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  3.2.6-groundui.2
                </span>
              </div>
              <p className="text-[11px] text-muted">
                Color Tokens Visualizer · {totalSubpathExports} GroundUI Packages · G2 Shape System
              </p>
            </div>
          </div>

          {/* Right Global Workbench Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Canvas Stage Preset Switcher */}
            <div
              className="flex flex-wrap items-center gap-1 shape-squircle shape-radius-control-lg border border-separator bg-background p-1 max-sm:w-full"
              role="group"
              aria-label="Canvas background preset"
            >
              <span className="px-2 text-[11px] font-medium text-muted">Stage:</span>
              {CANVAS_STAGE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={canvasPreset === preset.id}
                  onClick={() => setCanvasPreset(preset.id)}
                  className={`shape-pill px-2.5 py-1 text-[11px] font-semibold transition ${
                    canvasPreset === preset.id
                      ? "bg-primary text-white"
                      : "text-muted hover:bg-surface-secondary hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Motion & Droplet Inspector HUD Toggle */}
            <button
              type="button"
              aria-pressed={showMotionHud}
              onClick={() => setShowMotionHud((v) => !v)}
              className={`inline-flex items-center gap-1.5 shape-pill border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
                showMotionHud
                  ? "border-primary bg-primary text-white"
                  : "border-separator bg-background text-foreground hover:bg-surface-secondary"
              }`}
              title="Toggle live Motion & Droplet Inspector HUD"
            >
              <Activity className="size-3.5" />
              <span>Motion HUD</span>
            </button>

            {/* G2 Shape & Glass Outline Debugger Toggle */}
            <button
              type="button"
              aria-pressed={showShapeDebugger}
              onClick={() => setShowShapeDebugger((v) => !v)}
              className={`inline-flex items-center gap-1.5 shape-pill border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
                showShapeDebugger
                  ? "border-primary bg-primary text-white"
                  : "border-separator bg-background text-foreground hover:bg-surface-secondary"
              }`}
              title="Highlight shape renderer and glass outline boundaries"
            >
              <Eye className="size-3.5" />
              <span>G2 Debug</span>
            </button>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={toggleThemeMode}
              className="inline-flex items-center gap-2 shape-pill border border-separator bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-border hover:bg-surface-secondary"
              title={`Switch to ${themeMode === "light" ? "Dark" : "Light"} mode`}
            >
              {themeMode === "light" ? (
                <>
                  <Sun className="size-3.5 text-amber-500" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="size-3.5 text-blue-400" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            {/* Export Tokens */}
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="inline-flex items-center gap-1.5 shape-pill border border-separator bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-border hover:bg-surface-secondary"
            >
              <Code2 className="size-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Live Motion & Droplet Inspector HUD Bar */}
        {showMotionHud && (
          <div
            data-testid="motion-inspector-hud"
            className="border-t border-separator/70 bg-background/95 px-4 py-2 text-xs sm:px-6"
          >
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-semibold text-primary">
                <Activity className="size-3.5" />
                <span>Droplet & Overlay Inspector HUD</span>
              </div>
              {overlayHud ? (
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                  <span className="shape-pill bg-surface px-2.5 py-0.5">
                    slot: <strong>{overlayHud.slot}</strong>
                  </span>
                  <span className="shape-pill bg-surface px-2.5 py-0.5">
                    phase: <strong>{overlayHud.motionPhase}</strong>
                  </span>
                  <span className="shape-pill bg-surface px-2.5 py-0.5">
                    placement: <strong>{overlayHud.placement}</strong>
                  </span>
                  <span className="shape-pill bg-surface px-2.5 py-0.5">
                    triggerVariant: <strong>{overlayHud.triggerVariant}</strong>
                  </span>
                  <span className="shape-pill bg-surface px-2.5 py-0.5">
                    colorMix: <strong>{overlayHud.triggerColorMix}</strong>
                  </span>
                  <span className="shape-pill bg-surface px-2.5 py-0.5">
                    size: <strong>{overlayHud.width} × {overlayHud.height}</strong>
                  </span>
                </div>
              ) : (
                <span className="font-mono text-[11px] text-muted">
                  No active overlay popup detected — open any Select, DatePicker, Dropdown, Popover, Modal, or AlertDialog to inspect live spring telemetry.
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Workbench Container */}
      <main
        className="relative mx-auto max-w-[1440px] px-4 py-6 sm:px-6"
        style={canvasBackgroundStyle}
      >
        {canvasPreset === "typography" && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-28 z-0 select-none overflow-hidden px-8 opacity-15"
          >
            <p className="text-6xl font-black tracking-tight text-primary">
              ADAPTIVE GLASS · LIQUID SPECULAR · G2 CESÀRO CURVATURE · PHYSICAL DROPLET SPRING
            </p>
            <p className="mt-4 text-5xl font-extrabold tracking-tight text-foreground">
              0123456789 · GROUNDUI DESIGN SYSTEM · CONFORMAL INTRINSIC SPLINE
            </p>
          </div>
        )}

        {/* Primary Workbench Navigation Tabs */}
        <div className={`relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-separator pb-3 ${stageImage ? "shape-squircle shape-radius-surface-sm bg-surface/90 px-3 pt-3" : ""}`}>
          <div className="flex flex-wrap gap-1.5" aria-label="Color page sections">
            <button
              type="button"
              aria-pressed={activeView === "groundui-showcase"}
              onClick={() => setActiveView("groundui-showcase")}
              className={`inline-flex items-center gap-2 shape-pill px-4 py-1.5 text-xs font-semibold transition ${
                activeView === "groundui-showcase"
                  ? "bg-primary text-white"
                  : "text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              <LayoutGrid className="size-3.5" />
              <span>GroundUI Showcase</span>
              <span
                className={`shape-pill px-1.5 py-0.2 text-[10px] ${
                  activeView === "groundui-showcase"
                    ? "bg-white/20 text-white"
                    : "bg-background text-muted"
                }`}
              >
                {GROUNDUI_COMPONENT_CATALOG.length}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={activeView === "composite-sandbox"}
              onClick={() => setActiveView("composite-sandbox")}
              className={`inline-flex items-center gap-2 shape-pill px-4 py-1.5 text-xs font-semibold transition ${
                activeView === "composite-sandbox"
                  ? "bg-primary text-white"
                  : "text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              <Boxes className="size-3.5" />
              <span>Composite Sandbox</span>
              <span
                className={`shape-pill px-1.5 py-0.2 text-[10px] ${
                  activeView === "composite-sandbox"
                    ? "bg-white/20 text-white"
                    : "bg-background text-muted"
                }`}
              >
                4 Labs
              </span>
            </button>

            <button
              type="button"
              aria-pressed={activeView === "g2-shape-lab"}
              onClick={() => setActiveView("g2-shape-lab")}
              className={`inline-flex items-center gap-2 shape-pill px-4 py-1.5 text-xs font-semibold transition ${
                activeView === "g2-shape-lab"
                  ? "bg-primary text-white"
                  : "text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              <Shapes className="size-3.5" />
              <span>G2 Shape Lab</span>
            </button>

            <button
              type="button"
              aria-pressed={activeView === "color-showcase"}
              onClick={() => setActiveView("color-showcase")}
              className={`inline-flex items-center gap-2 shape-pill px-4 py-1.5 text-xs font-semibold transition ${
                activeView === "color-showcase"
                  ? "bg-primary text-white"
                  : "text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              <Sparkles className="size-3.5" />
              <span>Color Showcase</span>
              <span
                className={`shape-pill px-1.5 py-0.2 text-[10px] ${
                  activeView === "color-showcase"
                    ? "bg-white/20 text-white"
                    : "bg-background text-muted"
                }`}
              >
                {allTokens.length}
              </span>
            </button>
          </div>
        </div>

        {/* View 1: GroundUI Component Workbench (Docked Split Panel: Sidebar + Main Stage) */}
        {activeView === "groundui-showcase" && (
          <div className="relative z-10 grid items-start gap-6 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-separator">
            {/* Left Sidebar Explorer Panel */}
            <aside
              aria-label="Component explorer sidebar"
              className={`space-y-4 border-b border-separator pb-5 lg:sticky lg:col-span-3 lg:border-b-0 lg:pr-5 ${stageImage ? "shape-squircle shape-radius-surface-sm bg-surface/90 px-3 pt-3 lg:top-32 lg:mr-4 lg:pb-3" : "lg:top-20 lg:pb-0"}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                  Component Explorer
                </h2>
                <span className="shape-pill bg-background px-2 py-0.5 font-mono text-[10px] text-muted">
                  {filteredCatalog.length} / {GROUNDUI_COMPONENT_CATALOG.length} demos
                </span>
              </div>

              {/* Sidebar Search */}
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 size-3.5 text-muted" />
                <input
                  type="text"
                  value={componentSearch}
                  onChange={(e) => {
                    setComponentSearch(e.target.value);
                    if (focusedComponentId) setFocusedComponentId("");
                  }}
                  placeholder="Filter 66 packages / 85 exports..."
                  aria-label="Filter GroundUI components"
                  className="w-full shape-pill border border-separator bg-background py-1.5 pl-8 pr-7 text-xs text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                />
                {componentSearch && (
                  <button
                    type="button"
                    onClick={() => setComponentSearch("")}
                    aria-label="Clear component filter"
                    className="absolute right-2.5 shape-pill p-0.5 text-muted hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="space-y-0.5" aria-label="Component categories">
                {GROUNDUI_COMPONENT_CATEGORIES.map((cat) => {
                  const isActive = componentCategory === cat.id && !focusedComponentId;
                  const count =
                    cat.id === "all"
                      ? GROUNDUI_COMPONENT_CATALOG.length
                      : GROUNDUI_COMPONENT_CATALOG.filter((c) => c.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setComponentCategory(cat.id);
                        setFocusedComponentId("");
                      }}
                      className={`flex w-full items-center justify-between shape-pill px-3 py-1.5 text-left text-xs font-semibold transition ${
                        isActive
                          ? "bg-primary text-white"
                          : "text-muted hover:bg-surface-secondary hover:text-foreground"
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span
                        className={`shape-pill px-1.5 py-0.2 text-[10px] ${
                          isActive ? "bg-white/20 text-white" : "bg-background text-muted"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Component Jump / Focus List */}
              <div className="border-t border-separator pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-muted">
                    Click to Focus Component
                  </span>
                  {focusedComponentId && (
                    <button
                      type="button"
                      onClick={() => setFocusedComponentId("")}
                      className="text-[11px] font-semibold text-primary hover:underline"
                    >
                      Show All
                    </button>
                  )}
                </div>
                <div className="max-h-[420px] divide-y divide-separator/40 overflow-y-auto pr-1">
                  {filteredCatalog.map((item) => {
                    const isFocused = focusedComponentId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setFocusedComponentId((prev) => (prev === item.id ? "" : item.id))
                        }
                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs transition ${
                          isFocused
                            ? "bg-primary/10 font-semibold text-primary"
                            : "text-foreground/85 hover:bg-surface-secondary/70"
                        }`}
                      >
                        <span className="truncate">{item.title}</span>
                        <span
                          className={`shrink-0 shape-pill px-1.5 py-0.2 font-mono text-[10px] ${
                            isFocused ? "bg-primary text-white" : "bg-background text-muted"
                          }`}
                        >
                          {item.exports.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Main Showcase Panel */}
            <div className="min-w-0 lg:col-span-9 lg:pl-6">
              <GroundUIShowcase
                activeCategory={componentCategory}
                focusedComponentId={focusedComponentId}
                searchQuery={componentSearch}
                onSelectComponent={setFocusedComponentId}
              />
            </div>
          </div>
        )}

        {/* View 2: Composite Stress-Test Sandbox */}
        {activeView === "composite-sandbox" && (
          <div className="relative z-10">
            <CompositeStressSandbox />
          </div>
        )}

        {/* View 3: G2 Shape Lab */}
        {activeView === "g2-shape-lab" && (
          <div className="relative z-10">
            <UnifiedG2MorphShowcase />
          </div>
        )}

        {/* View 4: Color Tokens Visualizer */}
        {activeView === "color-showcase" && (
          <div className="relative z-10">
            <div className="mb-8 space-y-4">
              <div className="relative flex max-w-md items-center">
                <Search className="pointer-events-none absolute left-3.5 size-4 text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search color token, section, or CSS variable..."
                  aria-label="Search color tokens"
                  className="w-full shape-squircle shape-radius-surface border border-separator bg-background py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-muted shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 shape-pill p-1 text-muted hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5" aria-label="Color token groups">
                {CATEGORIES.map((category) => {
                  const isActive = activeCategory === category.id;
                  const count =
                    category.id === "all"
                      ? allTokens.length
                      : allTokens.filter((token) => token.category === category.id).length;

                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveCategory(category.id)}
                      className={`inline-flex items-center gap-1.5 shape-pill px-3.5 py-1.5 text-xs font-semibold shadow-sm transition ${
                        isActive
                          ? "bg-primary text-white"
                          : "border border-separator bg-background text-muted hover:bg-surface-secondary hover:text-foreground"
                      }`}
                    >
                      <span>{category.label}</span>
                      <span
                        className={`shape-pill px-1.5 py-0.2 text-[10px] ${
                          isActive ? "bg-white/20 text-white" : "bg-surface text-muted"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <ColorShowcase tokens={filteredTokens} themeMode={themeMode} />
          </div>
        )}
      </main>

      {/* Export Modal */}
      <TokenExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        tokens={activeView === "color-showcase" ? filteredTokens : allTokens}
      />
    </div>
  );
}
