/** Pure, renderer-independent Unified Conformal Intrinsic Cesàro (Arc-Length) G2 geometry. Coordinates are CSS pixels, clockwise. */
export type Point = readonly [number, number];
export type Cubic = readonly [Point, Point, Point, Point];
export type Segment = readonly [Point, Point] | Cubic;
export type ShapeInput = {
  width: number;
  height: number;
  radius?: number;
  /** Superellipse exponent for Squircle geometry. Values greater than 2 retain G2 straight-edge joins. */
  exponent?: number;
  /** Physical corners retained by edge-group shapes. Omitted means all corners. */
  corners?: Partial<Record<"topLeft" | "topRight" | "bottomLeft" | "bottomRight", boolean>>;
};
export type ShapeGeometry = {
  input: ShapeInput;
  segments: Segment[];
  path: string;
};
export type ShapeOffsetResult = {
  valid: boolean;
  geometry: ShapeGeometry | null;
  reason?: "negative-inset" | "curvature-singularity" | "fit-failed";
};

export interface UnifiedG2Metrics {
  sigmaX: number;
  sigmaY: number;
  extentX: number;
  extentY: number;
  startCurvature: number;
  shoulderCurvature1: number;
  shoulderCurvature2: number;
  shoulderCurvatureDiff: number;
  endCurvature: number;
  regime: "G2 Squircle" | "G2 Morphing" | "G2 Pill" | "G2 Circle";
}

export interface UnifiedG2Geometry extends ShapeGeometry {
  cubics: Cubic[];
  lines: Array<readonly [Point, Point]>;
  shoulders: Point[];
  metrics: UnifiedG2Metrics;
}

type Sample = {point: Point; tangent: Point; curvature: number; speed: number};
type Curve = (t: number) => Sample;

const SEGMENTS_PER_CORNER = 6;
const PILL_END_SLOPE = -2.4;
const PILL_CURVATURE_MEAN = 2 / 3 - PILL_END_SLOPE / 6;

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const scale = (a: Point, n: number): Point => [a[0] * n, a[1] * n];
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
const length = (p: Point) => Math.hypot(...p);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number): number => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};

// 8-point Gauss-Legendre quadrature on [-1, 1] for exact arc-length position integration
const GAUSS_NODES = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
] as const;
const GAUSS_WEIGHTS = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362,
  0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763,
] as const;

const SHAPE_CACHE = new Map<string, UnifiedG2Geometry>();
const UNIT_QUARTER_CACHE = new Map<string, Cubic[]>();
const LANCZOS_COEFFICIENTS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

function logGamma(value: number): number {
  const shifted = value - 1;
  let series = LANCZOS_COEFFICIENTS[0];
  for (let i = 1; i < LANCZOS_COEFFICIENTS.length; i++) {
    series += LANCZOS_COEFFICIENTS[i] / (shifted + i);
  }
  const t = shifted + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(series);
}

/** Radius multiplier that preserves removed-corner area in a round fallback for a superellipse N. */
export function squircleRoundFallbackScale(exponent: number): number {
  if (!Number.isFinite(exponent) || exponent <= 2) {
    throw new RangeError("Squircle exponent must be greater than 2");
  }
  const logQuarterArea = 2 * logGamma(1 + 1 / exponent) - logGamma(1 + 2 / exponent);
  const superellipseCornerArea = -Math.expm1(logQuarterArea);
  const roundCornerArea = 1 - Math.PI / 4;
  return Math.sqrt(superellipseCornerArea / roundCornerArea);
}

export function evaluate(points: readonly Point[], t: number): Point {
  const work = points.map((p) => [...p]);
  for (let n = work.length - 1; n > 0; n--) {
    for (let i = 0; i < n; i++) {
      work[i][0] = mix(work[i][0], work[i + 1][0], t);
      work[i][1] = mix(work[i][1], work[i + 1][1], t);
    }
  }
  return work[0] as unknown as Point;
}

function derivative(points: readonly Point[]): Point[] {
  return points.slice(1).map((p, i) => scale(sub(p, points[i]), points.length - 1));
}

export function sampleBezier(points: readonly Point[], t: number): Sample {
  const first = derivative(points);
  const v = evaluate(first, t);
  const speed = length(v);
  if (speed <= 1e-12) {
    return {point: evaluate(points, t), tangent: [1, 0], speed: 0, curvature: 0};
  }
  const a = first.length > 1 ? evaluate(derivative(first), t) : ([0, 0] as Point);
  return {point: evaluate(points, t), tangent: scale(v, 1 / speed), speed, curvature: cross(v, a) / speed ** 3};
}

/**
 * Intrinsic Cesàro (Arc-Length) Tangent Angle Profile theta(u) and Curvature theta'(u) for u in [0, 1]:
 *   1. Squircle (wSquircle): theta'(u) = (pi/2) * 6*u*(1 - u)
 *      -> kappa(0) = 0, kappa(1) = 0 (exact G2 at both straight edges).
 *   2. Pill Cap (wPill): theta'(u) = (pi / (2 * PILL_CURVATURE_MEAN)) * (1 - (1 - u)^2 - PILL_END_SLOPE*u*(1 - u))
 *      -> kappa(0) = 0 (exact G2 at horizontal straight edge),
 *      -> smooth convex cap with balanced aspect ratio (~1.30) and positive apex curvature at u = 1.
 *   3. Circle (wCircle): theta'(u) = pi/2
 *      -> Constant curvature everywhere.
 */
function intrinsicHeading(u: number, wSquircle: number, wPill: number, wCircle: number): number {
  const t = clamp(u);
  const hSquircle = 3 * t * t - 2 * t * t * t;
  const hPill =
    ((1 - PILL_END_SLOPE / 2) * t * t - ((1 - PILL_END_SLOPE) / 3) * t * t * t) /
    PILL_CURVATURE_MEAN;
  const hCircle = t;
  return (Math.PI / 2) * (wSquircle * hSquircle + wPill * hPill + wCircle * hCircle);
}

function intrinsicCurvature(u: number, wSquircle: number, wPill: number, wCircle: number): number {
  const t = clamp(u);
  const kSquircle = 6 * t * (1 - t);
  const kPill = (1 - (1 - t) * (1 - t) - PILL_END_SLOPE * t * (1 - t)) / PILL_CURVATURE_MEAN;
  const kCircle = 1;
  return (Math.PI / 2) * (wSquircle * kSquircle + wPill * kPill + wCircle * kCircle);
}

function integrateIntrinsicArc(
  u0: number,
  u1: number,
  wSquircle: number,
  wPill: number,
  wCircle: number,
): Point {
  const mid = 0.5 * (u0 + u1);
  const half = 0.5 * (u1 - u0);
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < GAUSS_NODES.length; i++) {
    const u = mid + half * GAUSS_NODES[i];
    const theta = intrinsicHeading(u, wSquircle, wPill, wCircle);
    const w = GAUSS_WEIGHTS[i];
    dx += w * Math.cos(theta);
    dy += w * Math.sin(theta);
  }
  return [dx * half, dy * half];
}

const PILL_INTRINSIC_END = integrateIntrinsicArc(0, 1, 0, 1, 0);
export const PILL_CAP_ASPECT_RATIO = PILL_INTRINSIC_END[0] / PILL_INTRINSIC_END[1];

type Kinematics = {point: Point; first: Point; second: Point};
/** Exact, regular parameterization of x^n + (1-y)^n = 1 from top to side for custom exponents. */
function superellipseKinematics(t: number, exponent: number): Kinematics {
  const u = clamp(t);
  if (u === 0) return {point: [0, 0], first: [1, 0], second: [2, 0]};
  if (u === 1) return {point: [1, 1], first: [0, 1], second: [0, 0]};

  const q = u / (1 - u);
  const qPrime = 1 / (1 - u) ** 2;
  const qSecond = 2 / (1 - u) ** 3;
  const qN = q ** exponent;
  const sum = 1 + qN;
  const root = sum ** (-1 / exponent);
  const derivativeFactor = sum ** (-1 - 1 / exponent);
  const dx = qPrime * derivativeFactor;
  const dx2 =
    qSecond * derivativeFactor -
    (exponent + 1) * q ** (exponent - 1) * qPrime ** 2 * sum ** (-2 - 1 / exponent);
  return {
    point: [q * root, 1 - root],
    first: [dx, q ** (exponent - 1) * dx],
    second: [
      dx2,
      (exponent - 1) * q ** (exponent - 2) * qPrime * dx + q ** (exponent - 1) * dx2,
    ],
  };
}

/**
 * Solve the two endpoint-curvature equations for positive cubic handles (a, b):
 *   k0 * a^2 = (2/3) * (A - b * s)
 *   k1 * b^2 = (2/3) * (B - a * s)
 * Includes exact closed-form solutions at zero-curvature boundaries (k0 = 0 or k1 = 0)
 * so handles never degenerate or require post-fit handle shrinking.
 */
function fit(curve: Curve, t0: number, t1: number): Cubic | null {
  const start = curve(t0);
  const end = curve(t1);
  const chord = sub(end.point, start.point);
  const size = length(chord);
  if (size <= 1e-12 || !Number.isFinite(size)) return null;
  const s = cross(start.tangent, end.tangent);
  const A = cross(start.tangent, chord) / size;
  const B = cross(chord, end.tangent) / size;
  const k0 = Math.max(0, start.curvature) * size;
  const k1 = Math.max(0, end.curvature) * size;

  const aInit = (start.speed * (t1 - t0)) / (3 * size);
  const bInit = (end.speed * (t1 - t0)) / (3 * size);
  let a = aInit;
  let b = bInit;

  if (k0 <= 1e-14 && k1 <= 1e-14) {
    a = 1 / 3;
    b = 1 / 3;
  } else if (k0 <= 1e-14 && s > 1e-12) {
    b = A / s;
    a = (B - 1.5 * k1 * b * b) / s;
  } else if (k1 <= 1e-14 && s > 1e-12) {
    a = B / s;
    b = (A - 1.5 * k0 * a * a) / s;
  } else {
    let converged = false;
    for (let i = 0; i < 30; i++) {
      const f = k0 * a * a - (2 / 3) * (A - b * s);
      const g = k1 * b * b - (2 / 3) * (B - a * s);
      if (Math.max(Math.abs(f), Math.abs(g)) < 1e-13) {
        converged = true;
        break;
      }
      const j00 = 2 * k0 * a;
      const j11 = 2 * k1 * b;
      const j01 = (2 / 3) * s;
      const det = j00 * j11 - j01 * j01;
      if (Math.abs(det) < 1e-24) break;
      const da = (f * j11 - g * j01) / det;
      const db = (g * j00 - f * j01) / det;
      let step = 1;
      while ((a - step * da <= 0 || b - step * db <= 0) && step > 1e-6) step /= 2;
      a -= step * da;
      b -= step * db;
      if (!Number.isFinite(a + b) || a > 3 || b > 3) break;
    }
    if (!converged && s > 1e-12 && A > 0) {
      const aMax = Math.min(3, Math.sqrt((2 * A) / (3 * k0)));
      const evalG = (av: number) => {
        const bv = (A - 1.5 * k0 * av * av) / s;
        return k1 * bv * bv - (2 / 3) * (B - av * s);
      };
      const samples = 64;
      let prevA = aMax * 1e-9;
      let prevG = evalG(prevA);
      let bestDist = Infinity;
      let found = false;
      for (let i = 1; i <= samples; i++) {
        const currA = aMax * (i / (samples + 1));
        const currG = evalG(currA);
        if (prevG * currG <= 0) {
          let lo = prevA;
          let hi = currA;
          let gLo = prevG;
          for (let iter = 0; iter < 60; iter++) {
            const mid = 0.5 * (lo + hi);
            const gMid = evalG(mid);
            if (gLo * gMid <= 0) {
              hi = mid;
            } else {
              lo = mid;
              gLo = gMid;
            }
          }
          const rootA = 0.5 * (lo + hi);
          const rootB = (A - 1.5 * k0 * rootA * rootA) / s;
          if (rootA > 0 && rootB > 0 && rootA <= 3 && rootB <= 3) {
            const dist = (rootA - aInit) ** 2 + (rootB - bInit) ** 2;
            if (dist < bestDist) {
              bestDist = dist;
              a = rootA;
              b = rootB;
              found = true;
            }
          }
        }
        prevA = currA;
        prevG = currG;
      }
      if (!found) return null;
    } else if (!converged) {
      return null;
    }
  }

  if (a <= 0 || b <= 0 || !Number.isFinite(a + b)) return null;
  const result: Cubic = [
    start.point,
    add(start.point, scale(start.tangent, a * size)),
    sub(end.point, scale(end.tangent, b * size)),
    end.point,
  ];
  if (
    Math.abs(sampleBezier(result, 0).curvature - start.curvature) * size > 1e-6 ||
    Math.abs(sampleBezier(result, 1).curvature - end.curvature) * size > 1e-6
  ) {
    return null;
  }
  return result;
}

function createIntrinsicQuarterTable(
  wSquircle: number,
  wPill: number,
  wCircle: number,
): Cubic[] {
  const n = SEGMENTS_PER_CORNER;
  const du = 1 / n;
  const points: Point[] = [[0, 0]];
  for (let i = 0; i < n; i++) {
    const step = integrateIntrinsicArc(i * du, (i + 1) * du, wSquircle, wPill, wCircle);
    const prev = points[i];
    points.push([prev[0] + step[0], prev[1] + step[1]]);
  }
  const end = points[n];
  const invX = 1 / end[0];
  const invY = 1 / end[1];

  const sampleAt = (idx: number): Sample => {
    const u = idx * du;
    const theta = intrinsicHeading(u, wSquircle, wPill, wCircle);
    const k = intrinsicCurvature(u, wSquircle, wPill, wCircle);
    return {
      point: points[idx],
      tangent: [Math.cos(theta), Math.sin(theta)],
      speed: 1,
      curvature: k,
    };
  };

  const cubics: Cubic[] = [];
  for (let i = 0; i < n; i++) {
    const s0 = sampleAt(i);
    const s1 = sampleAt(i + 1);
    const fitted = fit((t) => (t <= i * du + 1e-9 ? s0 : s1), i * du, (i + 1) * du);
    const rawCubic: Cubic =
      fitted ?? [
        s0.point,
        add(s0.point, scale(s0.tangent, du / 3)),
        sub(s1.point, scale(s1.tangent, du / 3)),
        s1.point,
      ];
    cubics.push([
      [rawCubic[0][0] * invX, rawCubic[0][1] * invY],
      [rawCubic[1][0] * invX, rawCubic[1][1] * invY],
      [rawCubic[2][0] * invX, rawCubic[2][1] * invY],
      [rawCubic[3][0] * invX, rawCubic[3][1] * invY],
    ]);
  }
  return cubics;
}

function createSuperellipseQuarterTable(exponent: number): Cubic[] {
  const n = SEGMENTS_PER_CORNER;
  const du = 1 / n;
  const base: Curve = (t) => {
    const sample = superellipseKinematics(t, exponent);
    const speed = length(sample.first);
    return {
      point: sample.point,
      tangent: scale(sample.first, 1 / speed),
      speed,
      curvature: cross(sample.first, sample.second) / speed ** 3,
    };
  };
  const cubics: Cubic[] = [];
  for (let i = 0; i < n; i++) {
    const u0 = i * du;
    const u1 = (i + 1) * du;
    const fitted = fit(base, u0, u1);
    if (fitted) {
      cubics.push(fitted);
    } else {
      const s0 = base(u0);
      const s1 = base(u1);
      cubics.push([
        s0.point,
        add(s0.point, scale(s0.tangent, (s0.speed * du) / 3)),
        sub(s1.point, scale(s1.tangent, (s1.speed * du) / 3)),
        s1.point,
      ]);
    }
  }
  return cubics;
}

// Precomputed normalized [0, 1] x [0, 1] G2 tables for O(1) runtime evaluation
const TABLE_SQUIRCLE_N3 = createIntrinsicQuarterTable(1, 0, 0);
const TABLE_PILL = createIntrinsicQuarterTable(0, 1, 0);
const TABLE_CIRCLE = createIntrinsicQuarterTable(0, 0, 1);

function getNormalizedQuarterCubics(
  sigmaShort: number,
  sigmaLong: number,
  exponent: number,
): Cubic[] {
  if (sigmaShort === 0 && Math.abs(exponent - 3) < 1e-9) {
    return TABLE_SQUIRCLE_N3;
  }
  if (sigmaShort === 1 && sigmaLong === 0) {
    return TABLE_PILL;
  }
  if (sigmaShort === 1 && sigmaLong === 1) {
    return TABLE_CIRCLE;
  }
  const key = `${sigmaShort.toFixed(6)}:${sigmaLong.toFixed(6)}:${exponent.toFixed(6)}`;
  const cached = UNIT_QUARTER_CACHE.get(key);
  if (cached) return cached;

  const built =
    sigmaShort === 0
      ? createSuperellipseQuarterTable(exponent)
      : createIntrinsicQuarterTable(
          1 - sigmaShort,
          sigmaShort * (1 - sigmaLong),
          sigmaShort * sigmaLong,
        );
  UNIT_QUARTER_CACHE.set(key, built);
  if (UNIT_QUARTER_CACHE.size > 128) {
    UNIT_QUARTER_CACHE.delete(UNIT_QUARTER_CACHE.keys().next().value!);
  }
  return built;
}

function buildQuarterCubics(
  a: number,
  b: number,
  sigmaShort: number,
  sigmaLong: number,
  exponent: number,
): Cubic[] {
  const unit = getNormalizedQuarterCubics(sigmaShort, sigmaLong, exponent);
  return unit.map(
    (c) =>
      [
        [c[0][0] * a, c[0][1] * b],
        [c[1][0] * a, c[1][1] * b],
        [c[2][0] * a, c[2][1] * b],
        [c[3][0] * a, c[3][1] * b],
      ] as const,
  );
}

const format = (p: Point) => p.map((n) => Number(n.toFixed(7))).join(" ");
export function serialize(segments: readonly Segment[]): string {
  if (!segments.length) return "";
  return (
    `M${format(segments[0][0])} ` +
    segments
      .map((segment) =>
        segment.length === 2
          ? `L${format(segment[1])}`
          : `C${segment.slice(1).map(format).join(" ")}`,
      )
      .join(" ") +
    " Z"
  );
}

function serializeFixedTopology(
  corners: readonly [Cubic[], Cubic[], Cubic[], Cubic[]],
): string {
  const [tr, br, bl, tl] = corners;
  const lastIdx = SEGMENTS_PER_CORNER - 1;
  const formatCubic = (c: Cubic) => `C${c.slice(1).map(format).join(" ")}`;
  return [
    `M${format(tl[lastIdx][3])}`,
    `L${format(tr[0][0])}`,
    ...tr.map(formatCubic),
    `L${format(br[0][0])}`,
    ...br.map(formatCubic),
    `L${format(bl[0][0])}`,
    ...bl.map(formatCubic),
    `L${format(tl[0][0])}`,
    ...tl.map(formatCubic),
    "Z",
  ].join(" ");
}

function createUnifiedShapeInternal(
  input: ShapeInput,
  mode: "unified" | "pill" | "circle",
): UnifiedG2Geometry {
  const rawRadius = input.radius ?? 0;
  const exponent = input.exponent ?? 3;
  if (
    ![input.width, input.height].every(Number.isFinite) ||
    (mode === "unified" &&
      (!Number.isFinite(rawRadius) || !Number.isFinite(exponent) || exponent <= 2))
  ) {
    throw new Error("Non-finite shape input");
  }

  const emptyMetrics: UnifiedG2Metrics = {
    sigmaX: 0,
    sigmaY: 0,
    extentX: 0,
    extentY: 0,
    startCurvature: 0,
    shoulderCurvature1: 0,
    shoulderCurvature2: 0,
    shoulderCurvatureDiff: 0,
    endCurvature: 0,
    regime: "G2 Squircle",
  };
  if (input.width <= 0 || input.height <= 0) {
    return {
      input,
      segments: [],
      path: "",
      cubics: [],
      lines: [],
      shoulders: [],
      metrics: emptyMetrics,
    };
  }

  const cornerNames = ["topRight", "bottomRight", "bottomLeft", "topLeft"] as const;
  const allCornersEnabled = cornerNames.every((name) => input.corners?.[name] !== false);
  const cornerKey = ["topLeft", "topRight", "bottomRight", "bottomLeft"]
    .map((corner) =>
      input.corners?.[corner as keyof NonNullable<ShapeInput["corners"]>] === false ? "0" : "1",
    )
    .join("");
  const cacheRadius = mode === "unified" ? Math.max(0, rawRadius) : 0;
  const cacheExponent = mode === "unified" ? exponent : 3;
  const cacheKey = `${mode}:${input.width.toPrecision(12)}:${input.height.toPrecision(12)}:${cacheRadius.toPrecision(12)}:${cacheExponent.toPrecision(12)}:${cornerKey}`;
  const cached = SHAPE_CACHE.get(cacheKey);
  if (cached) {
    SHAPE_CACHE.delete(cacheKey);
    SHAPE_CACHE.set(cacheKey, cached);
    return {...cached, input};
  }

  const vertical = input.height > input.width;
  const w = vertical ? input.height : input.width;
  const h = vertical ? input.width : input.height;
  const halfW = w / 2;
  const halfH = h / 2;
  const radius =
    mode === "pill" || mode === "circle" ? Math.max(w, h) : Math.max(0, rawRadius);

  // Short-axis saturation:
  // - 0 for radius <= halfH (pure G2 Squircle; vertical edge closes as radius -> halfH)
  // - smoothly transitions from 0 -> 1 on (halfH, 1.4 * halfH] where b === halfH
  // - 1 for radius >= 1.4 * halfH or mode === "pill" / "circle"
  const sigmaShort =
    mode === "pill" || mode === "circle"
      ? 1
      : radius <= halfH || halfH <= 0
        ? 0
        : smoothstep((radius - halfH) / (halfH * 0.4));

  const pillCapWidth = halfH * PILL_CAP_ASPECT_RATIO;
  const baseExtent = Math.min(radius, halfH);
  const desiredLongExtent =
    mode === "circle" ? halfW : mix(baseExtent, pillCapWidth, sigmaShort);

  const rawSigmaLong =
    mode === "circle"
      ? 1
      : pillCapWidth > halfH
        ? ((desiredLongExtent - halfW) / (pillCapWidth - halfH)) * sigmaShort
        : sigmaShort;
  const sigmaLong = mode === "circle" ? 1 : smoothstep(rawSigmaLong);

  const a = mode === "circle" ? halfW : Math.min(halfW, desiredLongExtent);
  const b = mode === "circle" ? halfH : baseExtent;

  const quarter =
    a > 0 && b > 0
      ? buildQuarterCubics(a, b, sigmaShort, sigmaLong, cacheExponent)
      : [];

  const rotate = (p: Point): Point => (vertical ? [h - p[1], p[0]] : p);
  const reverseCubic = (c: Cubic): Cubic => [c[3], c[2], c[1], c[0]];
  const mappings: ((p: Point) => Point)[] = [
    (p) => [w - a + p[0], p[1]],
    (p) => [w - a + p[0], h - p[1]],
    (p) => [a - p[0], h - p[1]],
    (p) => [a - p[0], p[1]],
  ];
  const vertices: Point[] = [
    [w, 0],
    [w, h],
    [0, h],
    [0, 0],
  ];

  const segments: Segment[] = [];
  const cornerCubicGroups: Cubic[][] = [[], [], [], []];
  let last: Point | undefined;
  let first: Point | undefined;

  for (let i = 0; i < 4; i++) {
    const enabled = input.corners?.[cornerNames[i]] !== false;
    const parts =
      enabled && quarter.length > 0
        ? (i % 2 ? [...quarter].reverse().map(reverseCubic) : quarter).map(
            (c) => c.map((p) => rotate(mappings[i](p))) as unknown as Cubic,
          )
        : [];
    cornerCubicGroups[i] = parts;
    const start = parts[0]?.[0] ?? rotate(vertices[i]);
    if (!first) first = start;
    if (last && length(sub(start, last)) > 1e-8) segments.push([last, start]);
    segments.push(...parts);
    last = parts.at(-1)?.[3] ?? start;
  }
  if (first && last && length(sub(first, last)) > 1e-8) segments.push([last, first]);

  const cubics = cornerCubicGroups.flat();
  const lastIdx = SEGMENTS_PER_CORNER - 1;
  const midIdx = Math.floor(SEGMENTS_PER_CORNER / 2) - 1;

  const hasFixedFourCorners = allCornersEnabled && quarter.length === SEGMENTS_PER_CORNER;
  const path = hasFixedFourCorners
    ? serializeFixedTopology(
        cornerCubicGroups as unknown as readonly [Cubic[], Cubic[], Cubic[], Cubic[]],
      )
    : serialize(segments);

  const lines: Array<readonly [Point, Point]> = hasFixedFourCorners
    ? [
        [cornerCubicGroups[3][lastIdx][3], cornerCubicGroups[0][0][0]],
        [cornerCubicGroups[0][lastIdx][3], cornerCubicGroups[1][0][0]],
        [cornerCubicGroups[1][lastIdx][3], cornerCubicGroups[2][0][0]],
        [cornerCubicGroups[2][lastIdx][3], cornerCubicGroups[3][0][0]],
      ]
    : [];

  const shoulders: Point[] = hasFixedFourCorners
    ? [
        cornerCubicGroups[0][midIdx][3],
        cornerCubicGroups[1][midIdx][3],
        cornerCubicGroups[2][midIdx][3],
        cornerCubicGroups[3][midIdx][3],
      ]
    : [];

  const startCurvature = quarter.length > 0 ? Math.abs(sampleBezier(quarter[0], 0).curvature) : 0;
  const shoulderCurvature1 =
    quarter.length > midIdx ? Math.abs(sampleBezier(quarter[midIdx], 1).curvature) : 0;
  const shoulderCurvature2 =
    quarter.length > midIdx + 1 ? Math.abs(sampleBezier(quarter[midIdx + 1], 0).curvature) : 0;
  const endCurvature =
    quarter.length > lastIdx ? Math.abs(sampleBezier(quarter[lastIdx], 1).curvature) : 0;

  const sigmaX = vertical ? sigmaShort : sigmaLong;
  const sigmaY = vertical ? sigmaLong : sigmaShort;

  const regime: UnifiedG2Metrics["regime"] =
    sigmaShort >= 0.98 && sigmaLong >= 0.98
      ? "G2 Circle"
      : sigmaShort >= 0.98
        ? "G2 Pill"
        : sigmaShort <= 0.02
          ? "G2 Squircle"
          : "G2 Morphing";

  const result: UnifiedG2Geometry = {
    input,
    segments,
    path,
    cubics,
    lines,
    shoulders,
    metrics: {
      sigmaX,
      sigmaY,
      extentX: vertical ? b : a,
      extentY: vertical ? a : b,
      startCurvature,
      shoulderCurvature1,
      shoulderCurvature2,
      shoulderCurvatureDiff: Math.abs(shoulderCurvature1 - shoulderCurvature2),
      endCurvature,
      regime,
    },
  };

  SHAPE_CACHE.set(cacheKey, result);
  if (SHAPE_CACHE.size > 512) SHAPE_CACHE.delete(SHAPE_CACHE.keys().next().value!);
  return result;
}

/**
 * Unified Conformal Intrinsic Cesàro (Arc-Length) G2 shape generator.
 * Naturally morphs from a G2 Squircle corner into a Conformal G2 Pill (or G2 Circle when W = H)
 * as `radius` increases past half the short side.
 */
export function createUnifiedG2Shape(input: ShapeInput): UnifiedG2Geometry {
  return createUnifiedShapeInternal(input, "unified");
}

/** Unified G2 corner shape that transitions naturally to a G2 Pill as radius saturates. */
export function createSquircleShape(input: ShapeInput): ShapeGeometry {
  return createUnifiedShapeInternal(input, "unified");
}

/** Conformal G2 Pill profile from the unified intrinsic Cesàro family, independent of radius. */
export function createPillShape(input: ShapeInput): ShapeGeometry {
  return createUnifiedShapeInternal(input, "pill");
}

/** Constant-curvature G2 Circle/Ellipse from the unified intrinsic Cesàro family. */
export function createCircleShape(input: ShapeInput): ShapeGeometry {
  return createUnifiedShapeInternal(input, "circle");
}

function tangentFallback(curve: Curve, t0: number, t1: number): Cubic | null {
  const start = curve(t0);
  const end = curve(t1);
  const size = length(sub(end.point, start.point));
  if (size <= 0 || !Number.isFinite(size) || start.speed <= 0 || end.speed <= 0) return null;
  return [
    start.point,
    add(start.point, scale(start.tangent, (start.speed * (t1 - t0)) / 3)),
    sub(end.point, scale(end.tangent, (end.speed * (t1 - t0)) / 3)),
    end.point,
  ];
}

function approximate(curve: Curve, tolerance: number, t0 = 0, t1 = 1, depth = 0): Cubic[] {
  const result = fit(curve, t0, t1);
  let valid = !!result;
  if (result) {
    const validationSamples = 16;
    for (let i = 1; i <= validationSamples && valid; i++) {
      const t = i / validationSamples;
      const fitted = sampleBezier(result, t);
      valid =
        length(sub(fitted.point, curve(mix(t0, t1, t)).point)) <= tolerance &&
        fitted.curvature >= -1e-9;
    }
  }
  if (valid && result) return [result];
  if (depth >= 8) {
    const fallback = tangentFallback(curve, t0, t1);
    if (fallback) return [fallback];
    const start = curve(t0).point;
    const end = curve(t1).point;
    return [
      [
        start,
        add(start, scale(sub(end, start), 1 / 3)),
        add(start, scale(sub(end, start), 2 / 3)),
        end,
      ],
    ];
  }
  const mid = (t0 + t1) / 2;
  return [
    ...approximate(curve, tolerance, t0, mid, depth + 1),
    ...approximate(curve, tolerance, mid, t1, depth + 1),
  ];
}

/**
 * Make an inward Euclidean parallel of a closed, clockwise G2 shape. The
 * offset is rejected where 1 - dκ reaches zero; that is a geometric cusp,
 * not a radius that can safely be clamped.
 */
export function offsetShape(
  geometry: ShapeGeometry,
  inset: number,
  tolerance = 0.025,
): ShapeOffsetResult {
  if (!Number.isFinite(inset) || inset < 0) {
    return {valid: false, geometry: null, reason: "negative-inset"};
  }
  if (inset === 0) return {valid: true, geometry};

  const segments: Segment[] = [];
  try {
    for (const segment of geometry.segments) {
      if (segment.length === 2) {
        const tangent = scale(
          sub(segment[1], segment[0]),
          1 / length(sub(segment[1], segment[0])),
        );
        const normal: Point = [-tangent[1], tangent[0]];
        segments.push([
          add(segment[0], scale(normal, inset)),
          add(segment[1], scale(normal, inset)),
        ]);
        continue;
      }

      const curve: Curve = (t) => {
        const sample = sampleBezier(segment, t);
        const normal: Point = [-sample.tangent[1], sample.tangent[0]];
        const scaleAlong = 1 - inset * sample.curvature;
        if (scaleAlong <= 1e-6) throw new RangeError("curvature-singularity");
        return {
          point: add(sample.point, scale(normal, inset)),
          tangent: sample.tangent,
          speed: sample.speed * scaleAlong,
          curvature: sample.curvature / scaleAlong,
        };
      };

      for (let i = 0; i <= 64; i++) curve(i / 64);
      segments.push(...approximate(curve, tolerance));
    }
  } catch (error) {
    return {
      valid: false,
      geometry: null,
      reason: error instanceof RangeError ? "curvature-singularity" : "fit-failed",
    };
  }

  if (!segments.length) return {valid: false, geometry: null, reason: "fit-failed"};
  const offsetGeometry: ShapeGeometry = {
    input: geometry.input,
    segments,
    path: serialize(segments),
  };
  return {valid: true, geometry: offsetGeometry};
}

/** Convert an offset path from its parent box into a child-local box. */
export function translateShape(geometry: ShapeGeometry, x: number, y: number): ShapeGeometry {
  const move = (point: Point): Point => [point[0] - x, point[1] - y];
  const segments = geometry.segments.map((segment) => segment.map(move) as unknown as Segment);
  return {input: geometry.input, segments, path: serialize(segments)};
}
