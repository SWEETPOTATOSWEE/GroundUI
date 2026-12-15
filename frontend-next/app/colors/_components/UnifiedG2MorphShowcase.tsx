"use client";

import {useEffect, useMemo, useState} from "react";
import {Button, Slider, Label} from "@groundui/react";
import {Play, Pause, Sparkles, Eye} from "lucide-react";

import {
  createUnifiedG2Shape,
  sampleBezier as sampleCubicBezier,
  PILL_CAP_ASPECT_RATIO,
  type Point,
  type Cubic,
  type UnifiedG2Metrics,
  type UnifiedG2Geometry,
} from "@/app/lib/shape-system/geometry";

export {
  createUnifiedG2Shape,
  sampleCubicBezier,
  PILL_CAP_ASPECT_RATIO,
  type Point,
  type Cubic,
  type UnifiedG2Metrics,
  type UnifiedG2Geometry,
};

export interface UnifiedG2Input {
  width: number;
  height: number;
  radius: number;
}

function fmt(n: number): string {
  return Number(n.toFixed(4)).toString();
}

/** Pure n=3 superellipse reference path to contrast flat-nosed clamping at R >= H/2. */
function createPureSuperellipseReferencePath(width: number, height: number, radius: number): string {
  const halfW = width / 2;
  const halfH = height / 2;
  const r = Math.max(0.5, Math.min(radius, halfW, halfH));
  const steps = 24;
  const quarter: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (t === 0) {
      quarter.push([0, 0]);
    } else if (t === 1) {
      quarter.push([r, r]);
    } else {
      const q = t / (1 - t);
      const root = (1 + q ** 3) ** (-1 / 3);
      quarter.push([r * q * root, r * (1 - root)]);
    }
  }
  const tr = quarter.map(([x, y]) => [width - r + x, y] as Point);
  const br = [...quarter].reverse().map(([x, y]) => [width - r + x, height - y] as Point);
  const bl = quarter.map(([x, y]) => [r - x, height - y] as Point);
  const tl = [...quarter].reverse().map(([x, y]) => [r - x, y] as Point);
  const all = [...tr, ...br, ...bl, ...tl];
  return `M ${fmt(all[0][0])} ${fmt(all[0][1])} ` + all.slice(1).map((p) => `L ${fmt(p[0])} ${fmt(p[1])}`).join(" ") + " Z";
}

interface PresetState {
  id: string;
  label: string;
  description: string;
  width: number;
  height: number;
  radius: number;
}

const PRESETS: PresetState[] = [
  {
    id: "pill-trigger",
    label: "G2 Pill (Trigger)",
    description: "등각 호장(Conformal Arc-Length) G2 Pill: κ(0)=0에서 중앙 정점까지 매끄러운 볼록 G2 곡선",
    width: 240,
    height: 52,
    radius: 96,
  },
  {
    id: "squircle-surface",
    label: "G2 Squircle (Card)",
    description: "R < H/2: 양쪽 직선 결합부 모두 κ(0)=κ(1)=0 인 대칭 오일러 G2 모서리",
    width: 280,
    height: 156,
    radius: 20,
  },
  {
    id: "popover-modal",
    label: "G2 Popover (Modal 36px)",
    description: "Select / DatePicker 팝오버 표면 반경 (36px G2 모서리)",
    width: 320,
    height: 210,
    radius: 36,
  },
  {
    id: "large-pill",
    label: "Large G2 Pill (380×194)",
    description: "대형 크기(380×194, R=140)에서도 매끄럽게 이어지는 G2 Pill",
    width: 380,
    height: 194,
    radius: 140,
  },
  {
    id: "square-circle",
    label: "G2 Square Circle",
    description: "W = H 이고 R ≥ H/2 일 때 일정 곡률(κ = const)로 정확한 원에 수렴",
    width: 112,
    height: 112,
    radius: 96,
  },
];

export function UnifiedG2MorphShowcase() {
  const [width, setWidth] = useState(240);
  const [height, setHeight] = useState(52);
  const [radius, setRadius] = useState(96);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showHandles, setShowHandles] = useState(false);
  const [showPureN3Comparison, setShowPureN3Comparison] = useState(false);
  const [activePresetIndex, setActivePresetIndex] = useState(0);

  useEffect(() => {
    if (!autoPlay) return;
    const sequence = [0, 1, 2, 3, 4, 0];
    let step = 0;
    const timer = window.setInterval(() => {
      step = (step + 1) % sequence.length;
      const nextPreset = PRESETS[sequence[step]];
      setActivePresetIndex(sequence[step]);
      setWidth(nextPreset.width);
      setHeight(nextPreset.height);
      setRadius(nextPreset.radius);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const geometry = useMemo(
    () => createUnifiedG2Shape({width, height, radius}),
    [width, height, radius],
  );

  const pureN3Path = useMemo(
    () => createPureSuperellipseReferencePath(width, height, radius),
    [width, height, radius],
  );

  const applyPreset = (preset: PresetState, index: number) => {
    setActivePresetIndex(index);
    setWidth(preset.width);
    setHeight(preset.height);
    setRadius(preset.radius);
  };

  return (
    <section
      className="border-t border-separator pt-6"
      aria-label="Unified G2 Pill-to-Squircle Morph Lab"
      id="unified-g2-morph-showcase"
      data-testid="unified-g2-morph-showcase"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-separator pb-4">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <Sparkles className="size-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Experimental Geometry Lab
              </span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-foreground">
              Unified G2 Corner-to-Pill Morphing Showcase
            </h3>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-muted">
              호장(Arc-Length) 기반 내재적 곡률 방정식 <code className="text-foreground">κ(s) = dθ/ds</code>로
              일반 G2 모서리, G2 Pill, 정확한 원(Circle)을 단일 곡선 패밀리로 통합한 시연입니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              dynamicPress="no-hover"
              size="sm"
              variant={autoPlay ? "primary" : "secondary"}
              onPress={() => setAutoPlay((prev) => !prev)}
            >
              {autoPlay ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{autoPlay ? "Auto Morphing..." : "Auto Morph Loop"}</span>
            </Button>
            <Button
              dynamicPress="no-hover"
              size="sm"
              variant={showHandles ? "primary" : "secondary"}
              onPress={() => setShowHandles((prev) => !prev)}
            >
              <Eye className="size-3.5" />
              <span>{showHandles ? "Hide G2 Handles" : "Show G2 Handles"}</span>
            </Button>
            <Button
              dynamicPress="no-hover"
              size="sm"
              variant={showPureN3Comparison ? "primary" : "secondary"}
              onPress={() => setShowPureN3Comparison((prev) => !prev)}
            >
              <span>{showPureN3Comparison ? "Hide Pure n=3 Diff" : "Compare Pure n=3"}</span>
            </Button>
          </div>
        </div>

        {/* Preset Morph Buttons */}
        <div className="flex flex-wrap gap-2 border-b border-separator py-3" role="group" aria-label="Shape morph presets">
          {PRESETS.map((preset, index) => (
            <Button
              key={preset.id}
              dynamicPress="no-hover"
              size="sm"
              variant={activePresetIndex === index ? "primary" : "secondary"}
              onPress={() => applyPreset(preset, index)}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        <div className="grid divide-y divide-separator lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Controls Column */}
          <div className="divide-y divide-separator lg:col-span-5 lg:pr-6">
            <div className="space-y-4 py-4">
              <Slider
                aria-label="Morph Width"
                minValue={52}
                maxValue={380}
                step={2}
                value={width}
                onChange={(val) => setWidth(Array.isArray(val) ? val[0] ?? 240 : val)}
              >
                <div className="flex justify-between text-xs font-medium">
                  <Label>Width (W)</Label>
                  <Slider.Output>{width}px</Slider.Output>
                </div>
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>

              <Slider
                aria-label="Morph Height"
                minValue={36}
                maxValue={240}
                step={2}
                value={height}
                onChange={(val) => setHeight(Array.isArray(val) ? val[0] ?? 52 : val)}
              >
                <div className="flex justify-between text-xs font-medium">
                  <Label>Height (H)</Label>
                  <Slider.Output>{height}px</Slider.Output>
                </div>
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>

              <Slider
                aria-label="Morph Corner Radius"
                minValue={4}
                maxValue={140}
                step={1}
                value={radius}
                onChange={(val) => setRadius(Array.isArray(val) ? val[0] ?? 24 : val)}
              >
                <div className="flex justify-between text-xs font-medium">
                  <Label>Corner Radius (R)</Label>
                  <Slider.Output>
                    {radius}px {radius >= Math.min(width, height) / 2 ? "(Pill Saturated)" : ""}
                  </Slider.Output>
                </div>
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>
            </div>

            {/* Live Mathematical G2 Telemetry */}
            <div className="space-y-2.5 py-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Active Regime</span>
                <span
                  data-testid="unified-g2-regime"
                  className="shape-pill bg-primary/15 px-2.5 py-0.5 font-semibold text-primary"
                >
                  {geometry.metrics.regime}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Edge Saturation (σ_x / σ_y)</span>
                <span className="font-mono text-foreground">
                  {geometry.metrics.sigmaX.toFixed(2)} / {geometry.metrics.sigmaY.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Straight-Edge Join κ(0)</span>
                <span className="font-mono text-foreground">
                  {geometry.metrics.startCurvature.toFixed(5)} px⁻¹{" "}
                  {geometry.metrics.sigmaX === 0 && geometry.metrics.sigmaY < 1 ? "(Exact 0 · G2)" : ""}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>45° Shoulder κ(0.5)</span>
                <span className="font-mono text-success">
                  {geometry.metrics.shoulderCurvature1.toFixed(5)} px⁻¹
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>90° Apex / Seam κ(1.0)</span>
                <span className="font-mono text-foreground">
                  {geometry.metrics.endCurvature.toFixed(5)} px⁻¹
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>SVG Path Topology</span>
                <span className="font-mono text-foreground">
                  M 1 · L 4 · C 24 · Z 1 (Arc-Length Hermite)
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Animated Stage */}
          <div className="flex min-h-[320px] flex-col justify-between py-4 lg:col-span-7 lg:pl-6">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>
                Native CSS <code className="text-foreground">border-shape</code> + Fixed-Topology SVG Transition
              </span>
              {showPureN3Comparison && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-3 bg-danger" />
                  <span>Dashed: Pure n=3 Superellipse (flat nose when R ≥ H/2)</span>
                </span>
              )}
            </div>

            <div className="my-auto flex items-center justify-center py-6">
              <div className="relative flex items-center justify-center">
                {/* Live element using native CSS border-shape transition */}
                <div
                  data-testid="unified-g2-live-box"
                  className="relative flex items-center justify-center bg-primary/12 border-2 border-primary text-foreground shadow-sm"
                  style={{
                    width: `${width}px`,
                    height: `${height}px`,
                    borderShape: `path("${geometry.path}") border-box`,
                    clipPath: `path("${geometry.path}")`,
                    transition:
                      "width 420ms cubic-bezier(0.22, 1, 0.36, 1), height 420ms cubic-bezier(0.22, 1, 0.36, 1), border-shape 420ms cubic-bezier(0.22, 1, 0.36, 1), clip-path 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                  } as React.CSSProperties}
                >
                  <div className="pointer-events-none select-none text-center px-3">
                    <p className="text-xs font-bold text-foreground">
                      {width} × {height}px · R={radius}px
                    </p>
                    <p className="text-[11px] text-muted">{geometry.metrics.regime}</p>
                  </div>
                </div>

                {/* SVG Diagnostic Overlay */}
                <svg
                  width={width}
                  height={height}
                  viewBox={`0 0 ${width} ${height}`}
                  className="pointer-events-none absolute inset-0 overflow-visible"
                  aria-label="G2 curve geometry overlay"
                >
                  {showPureN3Comparison && (
                    <path
                      d={pureN3Path}
                      fill="none"
                      stroke="var(--danger)"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      opacity="0.85"
                    />
                  )}
                  <path
                    d={geometry.path}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="2"
                    style={{
                      transition: "d 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                  {showHandles &&
                    geometry.cubics.map((cubic, index) => (
                      <g key={index} opacity="0.8">
                        <line
                          x1={cubic[0][0]}
                          y1={cubic[0][1]}
                          x2={cubic[1][0]}
                          y2={cubic[1][1]}
                          stroke="var(--accent)"
                          strokeWidth="1"
                        />
                        <line
                          x1={cubic[2][0]}
                          y1={cubic[2][1]}
                          x2={cubic[3][0]}
                          y2={cubic[3][1]}
                          stroke="var(--accent)"
                          strokeWidth="1"
                        />
                        <circle
                          cx={cubic[1][0]}
                          cy={cubic[1][1]}
                          r="2"
                          fill="var(--accent)"
                        />
                        <circle
                          cx={cubic[2][0]}
                          cy={cubic[2][1]}
                          r="2"
                          fill="var(--accent)"
                        />
                      </g>
                    ))}
                  {showHandles &&
                    geometry.shoulders.map((pt, index) => (
                      <circle
                        key={`shoulder-${index}`}
                        cx={pt[0]}
                        cy={pt[1]}
                        r="2.8"
                        fill="var(--success)"
                      />
                    ))}
                </svg>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted border-t border-separator pt-3">
              <span>
                초록 점: 호장 중앙점(<code className="text-foreground">s = 0.5</code>)
              </span>
              <span>
                등각 호장 적분(<code className="text-foreground">s_x = s_y</code>)으로 45° 곡률 돌출 및 다각형 각짐 완전 제거
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
