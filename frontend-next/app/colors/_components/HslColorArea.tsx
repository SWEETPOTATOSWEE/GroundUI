"use client";

import {useEffect, useRef, type PointerEvent} from "react";
import {parseColor} from "@groundui/react";

const WIDTH = 256;
const HEIGHT = 160;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** A fixed-hue HSL slice: white, black and the fully saturated hue form a triangle. */
export function HslColorArea({color, onChange}: {
  color: ReturnType<typeof parseColor>;
  onChange: (color: ReturnType<typeof parseColor>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const emitted = useRef<{hex: string; hue: number} | null>(null);
  const hsl = color.toFormat("hsl");
  const hue = emitted.current?.hex === color.toString("hex") ? emitted.current.hue : hsl.getChannelValue("hue");
  const saturation = hsl.getChannelValue("saturation");
  const lightness = hsl.getChannelValue("lightness");
  const widthAt = (l: number) => 1 - Math.abs(2 * l - 1);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const image = ctx.createImageData(WIDTH, HEIGHT);
    const h = ((hue % 360) + 360) % 360 / 60;
    for (let y = 0; y < HEIGHT; y++) {
      const l = 1 - y / (HEIGHT - 1);
      const width = widthAt(l);
      for (let x = 0; x < WIDTH; x++) {
        const position = x / (WIDTH - 1);
        // Fill outside the triangle too; the vector clip supplies the antialiased edge.
        const s = width > 0 ? Math.min(position / width, 1) : 0;
        const chroma = (1 - Math.abs(2 * l - 1)) * s;
        const intermediate = chroma * (1 - Math.abs(h % 2 - 1));
        const [r, g, b] = h < 1 ? [chroma, intermediate, 0] : h < 2 ? [intermediate, chroma, 0] : h < 3 ? [0, chroma, intermediate] : h < 4 ? [0, intermediate, chroma] : h < 5 ? [intermediate, 0, chroma] : [chroma, 0, intermediate];
        const offset = l - chroma / 2;
        const i = (y * WIDTH + x) * 4;
        image.data[i] = Math.round((r + offset) * 255);
        image.data[i + 1] = Math.round((g + offset) * 255);
        image.data[i + 2] = Math.round((b + offset) * 255);
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [hue]);

  const update = (l: number, s: number) => {
    const next = hsl.withChannelValue("hue", hue).withChannelValue("lightness", clamp(l, 0, 100)).withChannelValue("saturation", clamp(s, 0, 100));
    emitted.current = {hex: next.toString("hex"), hue};
    onChange(next);
  };
  const pointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const l = 1 - clamp((event.clientY - rect.top) / rect.height, 0, 1);
    const width = widthAt(l);
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    update(l * 100, width > 0 ? x / width * 100 : 0);
  };
  return <div role="application" tabIndex={0} aria-label={`HSL saturation and lightness. Saturation ${saturation.toFixed(1)} percent, lightness ${lightness.toFixed(1)} percent. Use arrow keys to adjust.`}
    style={{position: "relative", width: "100%", aspectRatio: "8 / 5", touchAction: "none", cursor: "crosshair"}}
    onPointerDown={(event) => {event.currentTarget.setPointerCapture(event.pointerId); pointer(event);}}
    onPointerMove={(event) => {if (event.currentTarget.hasPointerCapture(event.pointerId)) pointer(event);}}
    onKeyDown={(event) => {
      const step = event.shiftKey ? 10 : 1;
      if (event.key === "ArrowLeft") update(lightness, saturation - step);
      else if (event.key === "ArrowRight") update(lightness, saturation + step);
      else if (event.key === "ArrowUp") update(lightness + step, saturation);
      else if (event.key === "ArrowDown") update(lightness - step, saturation);
      else return;
      event.preventDefault();
    }}>
    <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" style={{width: "100%", height: "100%", display: "block", pointerEvents: "none", clipPath: "polygon(0% 0%, 100% 50%, 0% 100%)"}} />
    <span className="color-area__thumb" aria-hidden="true" style={{position: "absolute", left: `${saturation * widthAt(lightness / 100)}%`, top: `${100 - lightness}%`, transform: "translate(-50%, -50%)", backgroundColor: color.toString("css"), pointerEvents: "none"}} />
  </div>;
}
