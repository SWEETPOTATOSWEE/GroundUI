import {describe, expect, it} from "vitest";
import {createCircleShape, createPillShape, createSquircleShape, offsetShape, sampleBezier, squircleRoundFallbackScale, type Segment} from "./geometry";

function continuity(segments: Segment[], scale: number, input: string) {
  for (let i = 0; i < segments.length; i++) {
    const a = sampleBezier(segments[i], 1);
    const b = sampleBezier(segments[(i + 1) % segments.length], 0);
    expect(Math.hypot(a.point[0] - b.point[0], a.point[1] - b.point[1])).toBeLessThan(1e-6);
    expect(Math.hypot(a.tangent[0] - b.tangent[0], a.tangent[1] - b.tangent[1])).toBeLessThan(5e-5);
    expect(Math.abs(a.curvature - b.curvature) * scale, `G2 join ${i} in ${input}`).toBeLessThan(1e-3);
  }
}

function pointToSegmentDistance(point: readonly [number, number], start: readonly [number, number], end: readonly [number, number]) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / lengthSquared));
  return Math.hypot(point[0] - start[0] - t * dx, point[1] - start[1] - t * dy);
}

function directedDistance(points: readonly (readonly [number, number])[], target: readonly (readonly [number, number])[]) {
  return Math.max(...points.map((point) => Math.min(...target.slice(1).map((end, i) =>
    pointToSegmentDistance(point, target[i], end),
  ))));
}

describe("fixed shape geometry", () => {
  it("matches the explicit n=4 experimental superellipse", () => {
    const width = 125, height = 53, radius = 26.5;
    const shape = createSquircleShape({width, height, radius, exponent: 4});
    const cap: Segment[] = [];
    for (const segment of shape.segments) {
      if (segment.length !== 4) break;
      cap.push(segment);
      const end = sampleBezier(segment, 1).point;
      if (Math.abs(end[0] - width) < 1e-7 && Math.abs(end[1] - radius) < 1e-7) break;
    }
    const fitted = cap.flatMap((segment) =>
      Array.from({length: 65}, (_, i) => sampleBezier(segment, i / 64).point),
    );
    const analytic = Array.from({length: 2001}, (_, i) => {
      const x = i / 2000;
      return [width - radius + radius * x, radius * (1 - (1 - x ** 4) ** 0.25)] as const;
    });
    expect(Math.max(directedDistance(fitted, analytic), directedDistance(analytic, fitted))).toBeLessThan(0.35);
  });

  it("uses n=3 as the system default and keeps n=4 opt-in", () => {
    const input = {width: 144, height: 48, radius: 24};
    const defaultShape = createSquircleShape(input);
    expect(defaultShape.path).toBe(createSquircleShape({...input, exponent: 3}).path);
    expect(defaultShape.path).not.toBe(createSquircleShape({...input, exponent: 4}).path);
  });

  it("fits adjustable superellipse exponents above 2 with G2 joins", () => {
    const paths = new Set<string>();
    for (const exponent of [2.5, 3, 3.2, 4, 5]) {
      const shape = createSquircleShape({width: 144, height: 48, radius: 24, exponent});
      continuity(shape.segments, 48, `squircle n=${exponent}`);
      paths.add(shape.path);
    }
    expect(paths.size).toBe(5);
  });

  it("adjusts the round fallback radius scale to preserve each exponent's corner area", () => {
    expect(squircleRoundFallbackScale(4)).toBeCloseTo(0.5831, 4);
    expect(squircleRoundFallbackScale(3)).toBeCloseTo(0.7374, 3);
    expect(squircleRoundFallbackScale(3)).toBeGreaterThan(squircleRoundFallbackScale(4));
    expect(() => squircleRoundFallbackScale(2)).toThrow(RangeError);
  });

  it("keeps the default concentric Squircle preview on a valid exact normal offset", () => {
    const parent = createSquircleShape({width: 280, height: 136, radius: 48});
    expect(offsetShape(parent, 12).valid).toBe(true);
  });

  it("naturally transitions Squircle into the unified G2 Pill shape as radius increases", () => {
    const input = {width: 144, height: 48, radius: 80};
    const saturated = createSquircleShape(input);
    const pill = createPillShape({width: 144, height: 48});
    const morphing = createSquircleShape({...input, radius: 28});
    const atHalf = createSquircleShape({...input, radius: 24});
    expect(saturated.path).toBe(pill.path);
    expect(createSquircleShape({...input, radius: 9999}).path).toBe(pill.path);
    expect(morphing.path).not.toBe(atHalf.path);
    expect(morphing.path).not.toBe(pill.path);
    expect(createSquircleShape({...input, radius: 12}).path).not.toBe(atHalf.path);
    continuity(morphing.segments, 48, "morphing 144x48 R=28");
    continuity(saturated.segments, 48, "saturated 144x48 R=80");
  });

  it("makes Pill independent of radius values", () => {
    const input = {width: 180, height: 32, radius: 16};
    expect(createPillShape(input).path).toBe(createPillShape({...input, radius: 0}).path);
    expect(createPillShape(input).path).toBe(createPillShape({...input, radius: 9999}).path);
    expect(createPillShape({...input, radius: Number.NaN}).path).toBe(createPillShape(input).path);
  });

  it("keeps a browser-independent Circle parent available for concentric offsets", () => {
    const circle = createCircleShape({width: 80, height: 80});
    expect(circle.path).toContain("C");
    expect(circle.path).toContain("M40 0");
    expect(offsetShape(circle, 8).valid).toBe(true);
    expect(createCircleShape({width: 80, height: 64}).path).not.toBe(circle.path);
  });

  it("fits the fixed G2 Pill profile to horizontal, vertical, square and narrow boxes", () => {
    for (const [width, height] of [[180, 32], [32, 180], [32, 32], [32, 24], [49, 48], [960, 600]]) {
      const shape = createPillShape({width, height});
      continuity(shape.segments, Math.min(width, height), `${width}x${height}`);
      for (const segment of shape.segments) for (let j = 0; j <= 24; j++) {
        const {point, speed, curvature} = sampleBezier(segment, j / 24);
        expect(speed).toBeGreaterThan(0);
        expect(curvature).toBeGreaterThanOrEqual(-2e-7);
        expect(point[0]).toBeGreaterThanOrEqual(-1e-6);
        expect(point[0]).toBeLessThanOrEqual(width + 1e-6);
        expect(point[1]).toBeGreaterThanOrEqual(-1e-6);
        expect(point[1]).toBeLessThanOrEqual(height + 1e-6);
      }
    }
  }, 15000);

  it("joins both fixed curve families to their straight edges with G2 continuity", () => {
    for (const input of [
      {width: 144, height: 48, radius: 24},
      {width: 48, height: 144, radius: 24},
      {width: 48, height: 48, radius: 24},
      {width: 960, height: 600, radius: 60},
    ]) {
      continuity(createSquircleShape(input).segments, Math.min(input.width, input.height), `squircle ${input.width}x${input.height}`);
      continuity(createPillShape(input).segments, Math.min(input.width, input.height), `pill ${input.width}x${input.height}`);
    }
  }, 15000);

  it("keeps Pill curvature smooth, convex, and zero at straight-edge join up to its center seam", () => {
    for (const input of [{width: 180, height: 32}, {width: 32, height: 180}]) {
      const shape = createPillShape(input);
      const seamIndex = shape.segments.findIndex((segment) => {
        const end = sampleBezier(segment, 1).point;
        const target = input.height > input.width
          ? [input.width / 2, input.height]
          : [input.width, input.height / 2];
        return Math.abs(end[0] - target[0]) < 1e-6 && Math.abs(end[1] - target[1]) < 1e-6;
      });
      expect(seamIndex).toBeGreaterThan(0);
      const curvature = shape.segments.slice(0, seamIndex + 1).flatMap((segment) =>
        Array.from({length: 33}, (_, i) => sampleBezier(segment, i / 32).curvature),
      );
      expect(curvature[0]).toBeCloseTo(0, 8);
      expect(curvature.at(-1)).toBeGreaterThan(0);
      for (const k of curvature) {
        expect(k).toBeGreaterThanOrEqual(-1e-8);
      }
    }
  });

  it("keeps cache and fitting work bounded across changing component sizes", () => {
    for (const [width, height] of [[180, 32], [32, 24], [320, 120], [120, 32]]) {
      for (let step = 0; step <= 320; step++) {
        const radius = Math.min(width, height) / 2 * step / 320;
        const squircle = createSquircleShape({width, height, radius});
        const pill = createPillShape({width, height, radius});
        expect(squircle.path).toBeTruthy();
        expect(pill.path).toBeTruthy();
        expect(squircle.segments.length).toBeLessThan(250);
        expect(pill.segments.length).toBeLessThan(250);
      }
    }
  }, 15000);

  it("flattens only requested corners for joined controls", () => {
    const shape = createSquircleShape({
      width: 120,
      height: 40,
      radius: 12,
      corners: {topRight: false, bottomRight: false},
    });
    expect(shape.path).toContain("120 0");
    expect(shape.path).toContain("120 40");
    expect(shape.path).not.toBe(createSquircleShape({width: 120, height: 40, radius: 12}).path);
  });

  it("constructs valid and singular inward parallel paths", () => {
    const parent = createSquircleShape({width: 180, height: 80, radius: 40});
    const inset = offsetShape(parent, 8);
    expect(inset.valid).toBe(true);
    expect(inset.geometry).not.toBeNull();
    expect(offsetShape(parent, 100)).toMatchObject({valid: false, geometry: null, reason: "curvature-singularity"});

    const points = inset.geometry!.segments.flatMap((segment) =>
      Array.from({length: 33}, (_, i) => sampleBezier(segment, i / 32).point),
    );
    expect(Math.min(...points.map(([x]) => x))).toBeCloseTo(8, 1);
    expect(Math.max(...points.map(([x]) => x))).toBeCloseTo(172, 1);
    expect(Math.min(...points.map(([, y]) => y))).toBeCloseTo(8, 1);
    expect(Math.max(...points.map(([, y]) => y))).toBeCloseTo(72, 1);
  });

  it("handles empty and invalid input explicitly", () => {
    expect(createSquircleShape({width: 0, height: 48, radius: 24}).path).toBe("");
    expect(createPillShape({width: 0, height: 48}).path).toBe("");
    expect(createSquircleShape({width: 144, height: 48, radius: 0}).segments).toHaveLength(4);
    expect(() => createSquircleShape({width: 144, height: 48, radius: Number.NaN})).toThrow(/Non-finite/);
  });
});
