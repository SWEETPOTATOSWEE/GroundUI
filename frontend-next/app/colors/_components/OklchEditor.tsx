"use client";

import {useEffect, useMemo, useRef, useState, type PointerEvent} from "react";
import {Slider} from "@groundui/react";
import {clamp, displayCss, encodedChannels, inGamut, mapToGamut, srgbHex, type DisplayGamut, type OklchValue} from "./oklchDisplay";

const WIDTH = 256, HEIGHT = 160;
const FIELDS = [["l", "Lightness", "%", 100, 0.1], ["c", "Chroma", "", 4, 0.001], ["h", "Hue", "°", 360, 0.1]] as const;

function useDisplaySupport() {
  const [support, setSupport] = useState<{gamut: DisplayGamut; oklch: boolean}>({gamut: "srgb", oklch: false});
  useEffect(() => {
    const media = window.matchMedia?.("(color-gamut: p3)");
    const update = () => {
      const supports = (color: string) => typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("color", color);
      let canvasSupportsP3 = false;
      if (media?.matches && supports("color(display-p3 1 0 0)")) {
        try {
          const p3Canvas = document.createElement("canvas").getContext("2d", {colorSpace: "display-p3"});
          canvasSupportsP3 = p3Canvas?.getContextAttributes?.().colorSpace === "display-p3";
        } catch { /* The browser can still render the sRGB fallback. */ }
      }
      setSupport({gamut: canvasSupportsP3 ? "p3" : "srgb", oklch: supports("oklch(50% 0.1 0)")});
    };
    update();
    if (media?.addEventListener) media.addEventListener("change", update);
    else media?.addListener?.(update);
    return () => {if (media?.removeEventListener) media.removeEventListener("change", update); else media?.removeListener?.(update);};
  }, []);
  return support;
}

function Plane({value, gamut, onChange}: {value: OklchValue; gamut: DisplayGamut; onChange: (value: OklchValue) => void}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const maxC = Math.max(0.4, Math.ceil(value.c * 10) / 10);
  const boundary = useMemo(() => Array.from({length: HEIGHT}, (_, y) => mapToGamut({l: 100 * (1 - y / (HEIGHT - 1)), c: maxC, h: value.h}, gamut).c), [value.h, gamut, maxC]);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", {colorSpace: gamut === "p3" ? "display-p3" : "srgb"});
    if (!ctx) return;
    const image = ctx.createImageData(WIDTH, HEIGHT);
    for (let y = 0; y < HEIGHT; y++) {
      const l = 100 * (1 - y / (HEIGHT - 1));
      for (let x = 0; x < WIDTH; x++) {
        const c = Math.min(maxC * x / (WIDTH - 1), boundary[y]!);
        const rgb = encodedChannels({l, c, h: value.h}, gamut);
        const i = (y * WIDTH + x) * 4;
        image.data[i] = Math.round(rgb[0]! * 255);
        image.data[i + 1] = Math.round(rgb[1]! * 255);
        image.data[i + 2] = Math.round(rgb[2]! * 255);
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [boundary, gamut, maxC, value.h]);
  const updatePointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onChange({...value, l: Math.round((1 - clamp((event.clientY - rect.top) / rect.height, 0, 1)) * 1000) / 10, c: Math.round(clamp((event.clientX - rect.left) / rect.width, 0, 1) * maxC * 10000) / 10000});
  };
  const points = boundary.map((c, y) => `${c / maxC * 100},${y / (HEIGHT - 1) * 100}`).join(" ");
  return <div role="application" tabIndex={0} aria-label={`OKLCH chroma and lightness. Chroma ${value.c.toFixed(3)}, lightness ${value.l.toFixed(1)} percent. Use arrow keys to adjust.`}
    style={{position: "relative", width: "100%", aspectRatio: "8 / 5", cursor: "crosshair", touchAction: "none"}}
    onPointerDown={(event) => {event.currentTarget.setPointerCapture(event.pointerId); updatePointer(event);}}
    onPointerMove={(event) => {if (event.currentTarget.hasPointerCapture(event.pointerId)) updatePointer(event);}}
    onKeyDown={(event) => {
      const step = event.shiftKey ? 10 : 1;
      if (event.key === "ArrowLeft") onChange({...value, c: clamp(value.c - step * 0.004, 0, maxC)});
      else if (event.key === "ArrowRight") onChange({...value, c: clamp(value.c + step * 0.004, 0, maxC)});
      else if (event.key === "ArrowUp") onChange({...value, l: clamp(value.l + step, 0, 100)});
      else if (event.key === "ArrowDown") onChange({...value, l: clamp(value.l - step, 0, 100)});
      else return;
      event.preventDefault();
    }}>
    <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" style={{display: "block", width: "100%", height: "100%"}} />
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none"}}>
      <polyline points={points} fill="none" stroke="black" strokeWidth="2.5" strokeOpacity="0.5" vectorEffect="non-scaling-stroke" />
      <polyline points={points} fill="none" stroke="white" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
    </svg>
    <span className="color-area__thumb" aria-hidden="true" style={{position: "absolute", left: `${clamp(value.c / maxC, 0, 1) * 100}%`, top: `${100 - value.l}%`, transform: "translate(-50%, -50%)", backgroundColor: displayCss(value, gamut), pointerEvents: "none"}} />
  </div>;
}

export function OklchEditor({value, onChange}: {value: OklchValue; onChange: (value: OklchValue) => void}) {
  const {gamut, oklch} = useDisplaySupport();
  const [draft, setDraft] = useState({l: String(value.l), c: String(value.c), h: String(value.h)});
  const [editing, setEditing] = useState<keyof OklchValue | null>(null);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {if (!editing) setDraft({l: String(value.l), c: String(value.c), h: String(value.h)});}, [value, editing]);
  const outside = !inGamut(value, gamut);
  const fallback = displayCss(value, gamut);
  const original = `oklch(${value.l}% ${value.c} ${value.h})`;
  return <>
    <Plane value={value} gamut={gamut} onChange={onChange} />
    <fieldset className="color-picker__oklch-field"><legend>OKLCH</legend>
      <div className="color-picker__oklch-channels">
        {FIELDS.map(([key, name, unit, max, step]) => <div className="color-picker__channel" key={key}>
          <span>{key.toUpperCase()}{unit && ` (${unit})`}</span>
          <Slider aria-label={`${name} slider`} minValue={0} maxValue={key === "c" ? Math.max(0.4, value.c) : max} step={step} value={value[key]}
            onChange={(next) => onChange({...value, [key]: Array.isArray(next) ? next[0]! : next})}>
            <Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track>
          </Slider>
          <input aria-label={`${name}${unit ? ` (${unit})` : ""}`} aria-invalid={invalid && editing === key || undefined} type="text" inputMode="decimal" value={draft[key]}
            onFocus={() => setEditing(key)} onChange={(event) => {setDraft({...draft, [key]: event.target.value}); setInvalid(false);}}
            onBlur={() => {const raw = draft[key].trim(); const number = Number(raw); if (!raw || !Number.isFinite(number) || number < 0 || number > max) {setInvalid(true); return;} setInvalid(false); setEditing(null); onChange({...value, [key]: number});}}
            onKeyDown={(event) => {if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") {setDraft({...draft, [key]: String(value[key])}); setInvalid(false); setEditing(null); event.currentTarget.blur();}}} />
        </div>)}
      </div>
      {invalid && <span role="alert">Enter a value within the allowed range.</span>}
    </fieldset>
    <div className="text-xs text-muted" aria-live="polite">
      <div style={{display: "flex", alignItems: "center", gap: 8}}><span aria-hidden="true" style={{width: 20, height: 20, background: oklch && !outside ? original : fallback, border: "1px solid var(--border)"}} />
        <span>{outside ? `${gamut === "p3" ? "Display P3" : "sRGB"} 색역 밖 · 대체 색상` : `${gamut === "p3" ? "Display P3" : "sRGB"} 표시 색상`}</span></div>
      {!oklch && <div>브라우저의 OKLCH 직접 표시 미지원 · 변환된 색상 사용</div>}
      {outside && <div>점선 밖은 대체 색상으로 표시됩니다. 원본 값은 유지됩니다.</div>}
      <div>표시: {gamut === "srgb" ? srgbHex(value).toUpperCase() : fallback}</div>
    </div>
  </>;
}
