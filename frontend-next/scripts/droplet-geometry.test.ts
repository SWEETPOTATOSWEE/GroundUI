import {describe, expect, it} from "vitest";
import {getDropletFrame, getDropletGeometry, getDropletSpringDamping, type DropletPlacement} from "../../vendor/groundui/packages/react/src/utils/droplet-geometry";
import {GROUNDUI_MOTION_TOKENS} from "../../vendor/groundui/packages/react/src/utils/motion-tokens";

describe("droplet trigger-precursor geometry", () => {
  it.each([
    ["top", -1, -1], ["bottom", 1, 1], ["left", -1, 1], ["right", 1, -1],
  ] as const)("uses the full center vector for %s placement", (placement, x, y) => {
    const trigger = {left: -20, top: -20, width: 40, height: 40};
    const surface = {left: x * 120 - 50, top: y * 160 - 50, width: 100, height: 100};
    const geometry = getDropletGeometry(surface, placement, trigger);
    const open = getDropletFrame(geometry, 60, 60, false, 18);
    const close = getDropletFrame(geometry, 60, 60, true, -18);
    expect(open.nudgeX).toBeCloseTo(x * 10.8);
    expect(open.nudgeY).toBeCloseTo(y * 14.4);
    expect(Math.hypot(open.nudgeX, open.nudgeY)).toBeCloseTo(18);
    expect(close.nudgeX).toBeCloseTo(-open.nudgeX);
    expect(close.nudgeY).toBeCloseTo(-open.nudgeY);
  });

  it.each([ ["top", 0, -1], ["bottom", 0, 1], ["left", -1, 0], ["right", 1, 0] ] as const)(
    "falls back to %s placement when centers coincide", (placement, x, y) => {
      const geometry = getDropletGeometry(
        {left: -50, top: -50, width: 100, height: 100}, placement,
        {left: -20, top: -20, width: 40, height: 40},
      );
      expect(geometry.nudgeDirection).toEqual({x, y});
    },
  );
  it.each([GROUNDUI_MOTION_TOKENS.spring.dropletHeight, GROUNDUI_MOTION_TOKENS.spring.dropletWidth])(
    "smoothly increases damping from the existing spring to critical damping", (spring) => {
      const dampingAt = (distance: number) => getDropletSpringDamping(
        getDropletGeometry({width: 100, height: 40 + distance}, "bottom", {width: 100, height: 40}),
        spring,
      );
      const critical = 2 * Math.sqrt(spring.stiffness * spring.mass);
      expect(dampingAt(0)).toBe(spring.damping);
      expect(dampingAt(100)).toBe(spring.damping);
      expect(dampingAt(350)).toBeCloseTo((spring.damping + critical) / 2);
      expect(dampingAt(600)).toBeCloseTo(critical);
      expect(dampingAt(900)).toBeCloseTo(critical);
      expect(dampingAt(200)).toBeLessThan(dampingAt(400));
    },
  );
  it.each(["top", "bottom", "left", "right"] as DropletPlacement[])(
    "starts at the exact trigger width and height and allows spring overshoot for %s",
    (placement) => {
      const trigger = {width: 180, height: 36, left: 100, top: 100};
      const surface = {width: 220, height: 160, left: 80, top: 100};
      const geometry = getDropletGeometry(surface, placement, trigger, 24);
      expect(geometry.initialWidth).toBe(180);
      expect(geometry.initialHeight).toBe(36);
      expect(geometry.initialSize).toEqual({width: 180, height: 36});
      expect(geometry.targetRadius).toBe(24);
      // Must exceed 1.4 * (36 / 2) = 25.2 so Frame 0 is a 100% G2 Pill (sigmaShort = 1)
      expect(geometry.initialRadius).toBeGreaterThanOrEqual(36 * 0.7);
      const initialSurfaceLeft = placement === "left" ? surface.left + surface.width - trigger.width : surface.left;
      expect(geometry.offsetX).toBe(trigger.left - initialSurfaceLeft);

      const startFrame = getDropletFrame(geometry, 36, 180);
      expect(startFrame.height).toBe(36);
      expect(startFrame.width).toBe(180);
      expect(startFrame.heightProgress).toBe(0);
      expect(startFrame.widthProgress).toBe(0);
      expect(startFrame.morphProgress).toBe(0);
      expect(startFrame.radius).toBeCloseTo(geometry.initialRadius, 5);
      expect(startFrame.triggerContentOpacity).toBe(1);
      expect(startFrame.triggerColorMix).toBe(1);
      expect(initialSurfaceLeft + startFrame.translateX).toBe(trigger.left);

      // At 12% of height expansion (36 + 0.12 * 124 = 50.88), trigger content and color still hold at 100%.
      const holdEndFrame = getDropletFrame(geometry, 50.88, 183);
      expect(holdEndFrame.triggerContentOpacity).toBeCloseTo(1, 5);
      expect(holdEndFrame.triggerColorMix).toBeCloseTo(1, 5);

      // At 25% of height expansion (36 + 0.25 * 124 = 67), trigger content is halfway faded out, trigger color is blending, and corner radius STILL holds at initialRadius (since morphProgress < 0.35).
      const midFrame = getDropletFrame(geometry, 67, 187, false);
      expect(midFrame.triggerContentOpacity).toBeCloseTo(0.5, 5);
      expect(midFrame.triggerColorMix).toBeGreaterThan(0.6);
      expect(midFrame.triggerColorMix).toBeLessThan(1);
      expect(midFrame.widthProgress).toBeLessThan(midFrame.heightProgress);
      expect(midFrame.radiusProgress).toBe(0);
      expect(midFrame.radius).toBeCloseTo(startFrame.radius, 5);

      const closeStart = GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.close.startProgress;
      const closingActiveProgress = (closeStart + 1) / 2;
      const closingFrame = (progress: number) =>
        getDropletFrame(geometry, surface.height - (surface.height - trigger.height) * progress, 198, true);
      const closingEarlyFrame = closingFrame(closeStart / 2);
      const closingActiveFrame = closingFrame(closingActiveProgress);
      expect(midFrame.phaseProgress).toBeCloseTo(0.25, 5);
      expect(closingActiveFrame.phaseProgress).toBeCloseTo(closingActiveProgress, 5);
      expect(midFrame.nudgeX).toBe(0);
      expect(midFrame.nudgeY).toBeGreaterThan(0);
      expect(closingEarlyFrame.nudgeY).toBe(0);
      expect(closingActiveFrame.nudgeX).toBe(0);
      expect(closingActiveFrame.nudgeY).toBeLessThan(0);

      // At 38% of height expansion (36 + 0.38 * 124 = 83.12), trigger content is fully faded out while trigger color continues blending until 55%.
      const contentFadeEndFrame = getDropletFrame(geometry, 83.12, 192);
      expect(contentFadeEndFrame.triggerContentOpacity).toBeCloseTo(0, 5);
      expect(contentFadeEndFrame.triggerColorMix).toBeGreaterThan(0);

      // In the later half of the expansion (height = 115, width = 200), corner radius actively morphs toward targetRadius.
      const lateFrame = getDropletFrame(geometry, 115, 200);
      expect(lateFrame.radiusProgress).toBeGreaterThan(0);
      expect(lateFrame.radiusProgress).toBeLessThan(1);
      expect(lateFrame.radius).toBeLessThan(startFrame.radius);
      expect(lateFrame.radius).toBeGreaterThan(geometry.targetRadius);

      // Overshoot above target height/width is preserved while corner radius settles to targetRadius and nudge returns to 0.
      const overshootFrame = getDropletFrame(geometry, 180, 230);
      expect(overshootFrame.height).toBe(180);
      expect(overshootFrame.width).toBe(230);
      expect(overshootFrame.radius).toBeCloseTo(24, 5);
      expect(overshootFrame.triggerColorMix).toBe(0);
      expect(overshootFrame.nudgeX).toBe(0);
      expect(overshootFrame.nudgeY).toBe(0);
    },
  );

  it.each(["left", "right"] as const)("aligns the %s popup with the trigger at both ends of the morph", (placement) => {
    const trigger = {width: 46, height: 32, left: 895, top: 399};
    const surface = {width: 196, height: 68, left: placement === "left" ? 745 : 895, top: 381};
    const geometry = getDropletGeometry(surface, placement, trigger);
    const initialSurfaceLeft = placement === "left" ? surface.left + surface.width - trigger.width : surface.left;
    for (const isExiting of [false, true]) {
      const frame = getDropletFrame(geometry, trigger.height, trigger.width, isExiting, 0);
      expect(initialSurfaceLeft + frame.translateX).toBe(trigger.left);
      expect(surface.top + frame.translateY).toBe(trigger.top);
    }
    const open = getDropletFrame(geometry, surface.height, surface.width, false, 0);
    expect(open.translateX).toBe(0);
    expect(open.translateY).toBe(0);
  });

  it("matches trigger height even when the trigger is as tall as or taller than the popup, and uses physical springs", () => {
    const tallTrigger = {width: 160, height: 48};
    const shortSurface = {width: 200, height: 40};
    const geometry = getDropletGeometry(shortSurface, "bottom", tallTrigger);
    expect(geometry.initialHeight).toBe(48);
    expect(geometry.initialWidth).toBe(160);
    expect(getDropletFrame(geometry, 48, 160).height).toBe(48);

    const untethered = getDropletGeometry({width: 200, height: 160}, "bottom");
    expect(untethered.initialHeight).toBe(0);
    expect(getDropletFrame(untethered, 0).height).toBe(0);

    for (const spring of [
      GROUNDUI_MOTION_TOKENS.spring.dropletHeight,
      GROUNDUI_MOTION_TOKENS.spring.dropletWidth,
      GROUNDUI_MOTION_TOKENS.spring.dropletTrigger.open,
      GROUNDUI_MOTION_TOKENS.spring.dropletTrigger.close,
    ]) {
      expect(spring.type).toBe("spring");
      expect(spring.stiffness).toBeGreaterThan(0);
      expect(spring.damping).toBeGreaterThan(0);
      expect(spring.mass).toBeGreaterThan(0);
      expect(spring).not.toHaveProperty("duration");
    }
    for (const config of [
      GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.open,
      GROUNDUI_MOTION_TOKENS.droplet.triggerNudge.close,
    ]) {
      expect(config.distancePx).toBeGreaterThan(0);
      expect(config.startProgress).toBeGreaterThanOrEqual(0);
      expect(config.returnProgress).toBeGreaterThan(config.startProgress);
    }
    expect(GROUNDUI_MOTION_TOKENS.spring.dropletWidth.stiffness).toBeLessThan(
      GROUNDUI_MOTION_TOKENS.spring.dropletHeight.stiffness,
    );
  });

  it("expands symmetrically in all 4 directions around the moving center when translateVerticalFromTrigger is true (Modal / AlertDialog)", () => {
    // Centered modal (400x300 at left=300, top=200) and a trigger centered at the same point (100x40 at left=450, top=330)
    const surface = {width: 400, height: 300, left: 300, top: 200};
    const trigger = {width: 100, height: 40, left: 450, top: 330};
    const geometry = getDropletGeometry(surface, "center", trigger, 36, true);
    expect(geometry.expandFromCenter).toBe(true);
    expect(geometry.centerOffsetX).toBe(0);
    expect(geometry.centerOffsetY).toBe(0);

    // Frame 0 sits at the exact trigger rect (left = 300 + 150 = 450, top = 200 + 130 = 330)
    const startFrame = getDropletFrame(geometry, 40, 100, false);
    expect(startFrame.translateX).toBe(150);
    expect(startFrame.translateY).toBe(130);

    // Mid-expansion (width=250, height=170): top-left moves up-left while bottom-right moves down-right symmetrically
    const midFrame = getDropletFrame(geometry, 170, 250, false);
    const startLeft = surface.left + startFrame.translateX;
    const startRight = startLeft + startFrame.width;
    const startTop = surface.top + startFrame.translateY;
    const startBottom = startTop + startFrame.height;

    const midLeft = surface.left + midFrame.translateX;
    const midRight = midLeft + midFrame.width;
    const midTop = surface.top + midFrame.translateY;
    const midBottom = midTop + midFrame.height;

    expect(midLeft).toBeLessThan(startLeft);
    expect(midRight).toBeGreaterThan(startRight);
    expect(midTop).toBeLessThan(startTop);
    expect(midBottom).toBeGreaterThan(startBottom);

    // Overshoot (width=420, height=320) also expands symmetrically in all 4 directions around the modal center
    const overshootFrame = getDropletFrame(geometry, 320, 420, false);
    expect(overshootFrame.translateX).toBe(-10);
    expect(overshootFrame.translateY).toBe(-10);
  });
});

