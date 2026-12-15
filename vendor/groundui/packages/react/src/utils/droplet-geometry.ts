import {GROUNDUI_MOTION_TOKENS} from "./motion-tokens";

type Rect = Pick<DOMRect, "width" | "height"> & Partial<Pick<DOMRect, "left" | "top" | "x" | "y">>;
export type DropletPlacement = "top" | "bottom" | "left" | "right";
export type DropletGeometry = {
  size: {width: number; height: number};
  initialSize: {width: number; height: number};
  initialWidth: number;
  initialHeight: number;
  initialRadius: number;
  targetRadius: number;
  offsetX: number;
  offsetY: number;
  centerOffsetX?: number;
  centerOffsetY?: number;
  expandFromCenter?: boolean;
  surfaceLeft: number;
  surfaceTop: number;
  placement: DropletPlacement;
  nudgeDirection: {x: number; y: number};
};

// Preserve the existing spring for small morphs and approach critical damping
// smoothly as the distance between the trigger and popup grows.
export function getDropletSpringDamping(
  geometry: DropletGeometry,
  spring: {stiffness: number; damping: number; mass: number},
): number {
  const distance = Math.max(
    Math.abs(geometry.size.height - geometry.initialHeight),
    Math.abs(geometry.size.width - geometry.initialWidth),
  );
  const t = Math.max(0, Math.min(1, (distance - 100) / 500));
  const smooth = t * t * (3 - 2 * t);
  const criticalDamping = 2 * Math.sqrt(spring.stiffness * spring.mass);
  return spring.damping + (Math.max(spring.damping, criticalDamping) - spring.damping) * smooth;
}

// The popup's precursor is its trigger: start from the trigger's exact dimensions and pill curvature, then morph into the popup.
export function getDropletGeometry(
  surface: Rect,
  placement: DropletPlacement = "bottom",
  trigger?: Rect | null,
  targetRadius: number = 36,
  translateVerticalFromTrigger: boolean = false,
  horizontalAnchor: "left" | "right" = placement === "left" ? "right" : "left",
): DropletGeometry {
  const isIdenticalRect = Boolean(
    trigger &&
    trigger.height === surface.height &&
    trigger.width === surface.width &&
    (trigger.left ?? trigger.x ?? 0) === (surface.left ?? surface.x ?? 0) &&
    (trigger.top ?? trigger.y ?? 0) === (surface.top ?? surface.y ?? 0),
  );
  const hasDistinctTrigger = Boolean(
    trigger && trigger.width > 0 && trigger.height > 0 && !isIdenticalRect,
  );
  const initialHeight = trigger && trigger.height > 0
    ? (isIdenticalRect ? Math.min(36, Math.max(0, Math.round(surface.height * 0.25))) : trigger.height)
    : translateVerticalFromTrigger
      ? Math.min(surface.height, Math.max(36, Math.round(surface.height * 0.22)))
      : 0;
  const initialWidth = trigger && trigger.width > 0
    ? (isIdenticalRect && translateVerticalFromTrigger
        ? Math.min(surface.width, Math.max(96, Math.round(surface.width * 0.36)))
        : trigger.width)
    : translateVerticalFromTrigger
      ? Math.min(surface.width, Math.max(96, Math.round(surface.width * 0.36)))
      : surface.width;
  const resolvedTargetRadius = Math.max(0, targetRadius);
  const initialShort = Math.min(initialWidth || surface.width, initialHeight || surface.height);
  const finalShort = Math.min(surface.width, surface.height);
  const initialRadius = Math.max(
    initialShort * 0.8,
    resolvedTargetRadius * 1.5,
    Math.min(finalShort * 0.55, Math.max(resolvedTargetRadius * 2, initialShort * 2)),
  );
  const surfaceLeft = surface.left ?? surface.x ?? 0;
  const surfaceTop = surface.top ?? surface.y ?? 0;
  const surfaceCenterX = surfaceLeft + surface.width * 0.5;
  const surfaceCenterY = surfaceTop + surface.height * 0.5;
  const triggerLeft = hasDistinctTrigger
    ? (trigger!.left ?? trigger!.x ?? surfaceCenterX - initialWidth * 0.5)
    : translateVerticalFromTrigger
      ? surfaceCenterX - initialWidth * 0.5
      : surfaceLeft;
  const triggerTop = hasDistinctTrigger
    ? (trigger!.top ?? trigger!.y ?? surfaceCenterY - initialHeight * 0.5)
    : translateVerticalFromTrigger
      ? surfaceCenterY - initialHeight * 0.5
      : surfaceTop;
  const triggerCenterX = triggerLeft + initialWidth * 0.5;
  const triggerCenterY = triggerTop + initialHeight * 0.5;
  const dx = surfaceCenterX - triggerCenterX;
  const dy = surfaceCenterY - triggerCenterY;
  const centerDistance = Math.hypot(dx, dy);
  const nudgeDirection = hasDistinctTrigger && centerDistance > 0.001
    ? {x: dx / centerDistance, y: dy / centerDistance}
    : placement === "top" ? {x: 0, y: -1}
      : placement === "left" ? {x: -1, y: 0}
        : placement === "right" ? {x: 1, y: 0}
          : {x: 0, y: 1};
  const centerOffsetX = translateVerticalFromTrigger ? triggerCenterX - surfaceCenterX : 0;
  const centerOffsetY = translateVerticalFromTrigger ? triggerCenterY - surfaceCenterY : 0;
  // A right-anchored surface already moves its left edge as its width changes.
  const initialSurfaceLeft = horizontalAnchor === "right"
    ? surfaceLeft + surface.width - initialWidth
    : surfaceLeft;
  const offsetX =
    translateVerticalFromTrigger || (trigger && trigger.width > 0)
      ? triggerLeft - initialSurfaceLeft
      : 0;
  const offsetY =
    translateVerticalFromTrigger || placement === "left" || placement === "right"
      ? triggerTop - surfaceTop
      : 0;

  return {
    placement,
    nudgeDirection,
    initialWidth,
    initialHeight,
    initialRadius,
    targetRadius: resolvedTargetRadius,
    initialSize: {width: initialWidth, height: initialHeight},
    size: {width: surface.width, height: surface.height},
    offsetX,
    offsetY,
    centerOffsetX,
    centerOffsetY,
    expandFromCenter: translateVerticalFromTrigger,
    surfaceLeft,
    surfaceTop,
  };
}

// Physical springs drive height (leading), width (lagging), trigger nudge (push/return), and delayed Pill-to-target G2 corner radius morphing; trigger color and content persist through initial expansion.
export function getDropletFrame(
  geometry: DropletGeometry,
  height: number,
  width: number = geometry.size.width,
  isExiting: boolean = false,
  springNudgePx?: number,
) {
  const minHeight = Math.min(geometry.initialHeight, geometry.size.height);
  const clampedHeight = Math.max(minHeight, height);
  const minWidth = Math.min(geometry.initialWidth, geometry.size.width);
  const clampedWidth = Math.max(minWidth, width);
  const heightSpan = geometry.size.height - geometry.initialHeight;
  const widthSpan = geometry.size.width - geometry.initialWidth;
  const heightProgress = Math.abs(heightSpan) > 0.5
    ? Math.min(1, Math.max(0, (clampedHeight - geometry.initialHeight) / heightSpan))
    : 1;
  const widthProgress = Math.abs(widthSpan) > 0.5
    ? Math.min(1, Math.max(0, (clampedWidth - geometry.initialWidth) / widthSpan))
    : heightProgress;
  const morphProgress = (heightProgress + widthProgress) * 0.5;
  const expansionProgress = Math.abs(heightSpan) > 0.5 ? heightProgress : widthProgress;
  const phaseProgress = isExiting ? 1 - expansionProgress : expansionProgress;

  const radiusMorphStart = GROUNDUI_MOTION_TOKENS.droplet.radiusMorphStart;
  const radiusMorphExponent = GROUNDUI_MOTION_TOKENS.droplet.radiusMorphExponent;
  const rawRadiusProgress = Math.min(
    1,
    Math.max(0, (morphProgress - radiusMorphStart) / Math.max(0.01, 1 - radiusMorphStart)),
  );
  const radiusProgress = Math.pow(rawRadiusProgress, radiusMorphExponent);
  const radius = geometry.initialRadius + (geometry.targetRadius - geometry.initialRadius) * radiusProgress;

  const triggerHoldEnd = GROUNDUI_MOTION_TOKENS.droplet.triggerContentHoldEnd;
  const triggerFadeEnd = GROUNDUI_MOTION_TOKENS.droplet.triggerContentFadeOutEnd;
  const triggerColorEnd = GROUNDUI_MOTION_TOKENS.droplet.triggerColorFadeOutEnd;
  const popupFadeStart = GROUNDUI_MOTION_TOKENS.droplet.popupContentFadeInStart;
  const popupFadeSpan = GROUNDUI_MOTION_TOKENS.droplet.popupContentFadeInSpan;

  const triggerFadeSpan = Math.max(0.01, triggerFadeEnd - triggerHoldEnd);
  const triggerColorSpan = Math.max(0.01, triggerColorEnd - triggerHoldEnd);

  const triggerContentOpacity = Math.max(
    0,
    Math.min(1, 1 - Math.max(0, expansionProgress - triggerHoldEnd) / triggerFadeSpan),
  );
  const triggerColorMix = Math.max(
    0,
    Math.min(1, 1 - Math.max(0, expansionProgress - triggerHoldEnd) / triggerColorSpan),
  );
  const popupContentOpacity = Math.max(0, Math.min(1, (expansionProgress - popupFadeStart) / popupFadeSpan));

  const directionSign = isExiting ? -1 : 1;
  let nudgeMagnitude = 0;
  if (springNudgePx !== undefined) {
    nudgeMagnitude = springNudgePx;
  } else {
    const nudgeConfig = isExiting
      ? GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.close
      : GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.open;
    const nudgeStart = nudgeConfig.startProgress;
    const nudgeReturn = nudgeConfig.returnProgress;
    if (phaseProgress > nudgeStart && phaseProgress < 1) {
      const activeProgress = (phaseProgress - nudgeStart) / Math.max(0.01, 1 - nudgeStart);
      const peakProgress = Math.max(0.05, Math.min(0.9, (nudgeReturn - nudgeStart) / Math.max(0.01, 1 - nudgeStart)));
      const exp = (1 - peakProgress) / peakProgress;
      const norm = peakProgress * Math.pow(1 - peakProgress, exp);
      const envelope = norm > 0 ? (activeProgress * Math.pow(1 - activeProgress, exp)) / norm : 0;
      nudgeMagnitude = nudgeConfig.distancePx * envelope * directionSign;
    }
  }
  const nudgeX = Math.abs(nudgeMagnitude * geometry.nudgeDirection.x) < 1e-6 ? 0 : nudgeMagnitude * geometry.nudgeDirection.x;
  const nudgeY = Math.abs(nudgeMagnitude * geometry.nudgeDirection.y) < 1e-6 ? 0 : nudgeMagnitude * geometry.nudgeDirection.y;
  const rawTranslateX = geometry.expandFromCenter
    ? (geometry.size.width - clampedWidth) * 0.5 +
      ((geometry.centerOffsetX ?? 0) ? (geometry.centerOffsetX ?? 0) * (1 - widthProgress) : 0) +
      nudgeX
    : (geometry.offsetX ? geometry.offsetX * (1 - widthProgress) : 0) + nudgeX;
  const rawTranslateY = geometry.expandFromCenter
    ? (geometry.size.height - clampedHeight) * 0.5 +
      ((geometry.centerOffsetY ?? 0) ? (geometry.centerOffsetY ?? 0) * (1 - heightProgress) : 0) +
      nudgeY
    : (geometry.offsetY ? geometry.offsetY * (1 - heightProgress) : 0) + nudgeY;
  const translateX = Math.abs(rawTranslateX) < 1e-6 ? 0 : rawTranslateX;
  const translateY = Math.abs(rawTranslateY) < 1e-6 ? 0 : rawTranslateY;

  return {
    height: clampedHeight,
    width: clampedWidth,
    radius,
    radiusProgress,
    morphProgress,
    phaseProgress,
    heightProgress,
    widthProgress,
    triggerContentOpacity,
    triggerColorMix,
    popupContentOpacity,
    nudgeX,
    nudgeY,
    translateX,
    translateY,
  };
}
