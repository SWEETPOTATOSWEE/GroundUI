// @vitest-environment jsdom
import {act, cleanup, render} from "@testing-library/react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {
  OverlayBackdropLayer,
  animateSpringWAAPI,
  fadeBoxShadow,
} from "../../vendor/groundui/packages/react/src/utils/backdrop-layer";
import {GROUNDUI_MOTION_TOKENS} from "../../vendor/groundui/packages/react/src/utils/motion-tokens";

type Playback = {
  element: HTMLElement;
  frames: Keyframe[];
  options: KeyframeAnimationOptions;
  animation: Animation;
};
const playbacks: Playback[] = [];
const originalAnimate = HTMLElement.prototype.animate;

beforeEach(() => {
  playbacks.length = 0;
  HTMLElement.prototype.animate = vi.fn(function (this: HTMLElement, frames, options) {
    const animation = {onfinish: null, cancel: vi.fn()} as unknown as Animation;
    playbacks.push({element: this, frames: frames as Keyframe[], options: options as KeyframeAnimationOptions, animation});
    return animation;
  });
});

afterEach(() => {
  cleanup();
  HTMLElement.prototype.animate = originalAnimate;
  vi.restoreAllMocks();
});

function finish(animation: Animation) {
  act(() => animation.onfinish?.call(animation, {} as AnimationPlaybackEvent));
}

describe("overlay backdrop compositor fade", () => {
  it.each(["Modal", "AlertDialog"] as const)("opens and closes %s immediately with animation=none", async (name) => {
    const components = await import("@groundui/react");
    const Component = components[name];
    const content = (open: boolean) => <Component isOpen={open} animation="none">
      <Component.Trigger><components.Button>Open immediate dialog</components.Button></Component.Trigger>
      <Component.Backdrop variant="blur">
        <Component.Container><Component.Dialog aria-label="Immediate dialog">Content</Component.Dialog></Component.Container>
      </Component.Backdrop>
    </Component>;
    const view = render(content(true));
    const dialog = view.getByRole(name === "Modal" ? "dialog" : "alertdialog") as HTMLElement;
    expect(dialog.style.transform).toBe("");
    expect(dialog.style.opacity).toBe("");
    expect(playbacks).toHaveLength(0);
    view.rerender(content(false));
    expect(view.queryByRole(name === "Modal" ? "dialog" : "alertdialog")).toBeNull();
    expect(playbacks).toHaveLength(0);
  });

  it.each(["Modal", "AlertDialog"] as const)("keeps %s mounted until its scale exit ends on a transparent backdrop", async (name) => {
    const components = await import("@groundui/react");
    const Component = components[name];
    const content = (open: boolean) => (
      <Component isOpen={open} animation="scale">
        <Component.Trigger><components.Button>Open scale dialog</components.Button></Component.Trigger>
        <Component.Backdrop variant="transparent">
          <Component.Container>
            <Component.Dialog aria-label="Scale exit">Content</Component.Dialog>
          </Component.Container>
        </Component.Backdrop>
      </Component>
    );
    const view = render(content(true));
    const role = name === "Modal" ? "dialog" : "alertdialog";
    const dialog = view.getByRole(role);
    const enter = playbacks.find(({element, frames}) => element === dialog && frames[0]?.transform)!;
    finish(enter.animation);
    playbacks.length = 0;

    view.rerender(content(false));

    expect(view.getByRole(role)).toBe(dialog);
    expect(playbacks.some(({element}) => element.dataset.slot === "backdrop-layer")).toBe(false);
    const exit = playbacks.find(({element, frames}) => element === dialog && frames[0]?.transform)!;
    expect(exit.frames[0]?.transform).toBe("translate3d(0, 0, 0) scale(1)");
    expect(exit.frames.at(-1)?.transform).toBe(`translate3d(0, 0, 0) scale(${GROUNDUI_MOTION_TOKENS.modal.exitScale})`);
    expect(exit.animation.cancel).not.toHaveBeenCalled();

    finish(exit.animation);
    expect(view.queryByRole(role)).toBeNull();
  });

  it("fades every shadow color without changing its geometry, including inset borders", () => {
    const shadow = "rgba(255, 255, 255, 0.95) 1px 1px 0px 0px inset, color(srgb 0 0 0 / 0.15) 0px 20px 40px -10px";
    expect(fadeBoxShadow(shadow, 0)).toBe("none");
    expect(fadeBoxShadow(shadow, 1)).toBe(shadow);
    expect(fadeBoxShadow(shadow, 0.5)).toBe(
      "color-mix(in srgb, rgba(255, 255, 255, 0.95) 50%, transparent) 1px 1px 0px 0px inset, color-mix(in srgb, color(srgb 0 0 0 / 0.15) 50%, transparent) 0px 20px 40px -10px",
    );
  });

  it.each(["Modal", "AlertDialog"] as const)("keeps %s scale borders in the surface fade and restores the original shadow", async (name) => {
    const components = await import("@groundui/react");
    const Component = components[name];
    const shadow = "rgba(0, 0, 0, 0.4) 0px 8px 20px 0px";
    const view = render(
      <Component defaultOpen animation="scale">
        <Component.Trigger><components.Button>Open regression dialog</components.Button></Component.Trigger>
        <Component.Backdrop variant="blur">
          <Component.Container>
            <Component.Dialog aria-label="Scale border regression" style={{boxShadow: shadow}}>
              <Component.Header><Component.Heading>Scale border regression</Component.Heading></Component.Header>
            </Component.Dialog>
          </Component.Container>
        </Component.Backdrop>
      </Component>,
    );
    const dialog = view.getByRole(name === "Modal" ? "dialog" : "alertdialog") as HTMLElement;
    const scale = playbacks.find((playback) => playback.element === dialog && playback.frames[0]?.transform)!;
    expect(scale.frames[0]!.boxShadow).toBe("none");
    expect(scale.frames.at(-1)!.boxShadow).toBe(shadow);
    expect(dialog.style.boxShadow).toBe("none");
    const outline = dialog.querySelector('[data-slot="glass-outline"]');
    expect(playbacks.some((playback) => playback.element === outline && playback.frames[0]?.opacity === 0)).toBe(true);
    finish(scale.animation);
    expect(dialog.style.boxShadow).toBe(shadow);
    expect(dialog.style.opacity).toBe("");
  });

  it.each(["opaque", "blur"])("uses a bounded opacity-only fade with a stable %s layer", (variant) => {
    const raf = vi.spyOn(window, "requestAnimationFrame");
    const done = vi.fn();
    const view = render(<OverlayBackdropLayer isOpen reducedMotion={false} variant={variant} onExitComplete={done} />);
    const layer = view.container.firstElementChild as HTMLElement;
    const enter = playbacks[0]!;
    expect(enter.frames).toEqual([{opacity: 0}, {opacity: 1}]);
    expect(enter.options.duration).toBe(200);
    expect(enter.options.easing).toBe(GROUNDUI_MOTION_TOKENS.fade.easing);
    expect(layer.style.backdropFilter).toBe(variant === "blur" ? "blur(12px)" : "none");
    expect(raf).not.toHaveBeenCalled();
    finish(enter.animation);
    expect(layer.style.opacity).toBe("1");
    expect(layer.style.willChange).toBe("opacity");
    expect(layer.style.transform).toBe("translateZ(0)");
    expect(done).not.toHaveBeenCalled();

    view.rerender(<OverlayBackdropLayer isOpen={false} reducedMotion={false} variant={variant} onExitComplete={done} />);
    expect(playbacks[1]!.frames).toEqual([{opacity: 1}, {opacity: 0}]);
    finish(playbacks[1]!.animation);
    expect(layer.style.opacity).toBe("0");
    expect(done).toHaveBeenCalledTimes(1);
    expect(raf).not.toHaveBeenCalled();
  });

  it("reverses from the visible opacity and cancels stale completion on close/reopen", () => {
    const done = vi.fn();
    const view = render(<OverlayBackdropLayer isOpen reducedMotion={false} variant="blur" onExitComplete={done} />);
    const layer = view.container.firstElementChild as HTMLElement;
    // Stand in for the opacity supplied by WAAPI mid-playback in a real browser.
    layer.style.opacity = "0.4";
    view.rerender(<OverlayBackdropLayer isOpen={false} reducedMotion={false} variant="blur" onExitComplete={done} />);
    expect(playbacks[0]!.animation.onfinish).toBeNull();
    expect(playbacks[0]!.animation.cancel).toHaveBeenCalled();
    expect(playbacks[1]!.frames).toEqual([{opacity: 0.4}, {opacity: 0}]);
    expect(playbacks[1]!.options.duration).toBe(80);

    layer.style.opacity = "0.2";
    view.rerender(<OverlayBackdropLayer isOpen reducedMotion={false} variant="blur" onExitComplete={done} />);
    expect(playbacks[1]!.animation.onfinish).toBeNull();
    expect(playbacks[2]!.frames).toEqual([{opacity: 0.2}, {opacity: 1}]);
    finish(playbacks[2]!.animation);
    expect(done).not.toHaveBeenCalled();
  });

  it("uses the same fade for reduced motion and skips transparent background playback", () => {
    const done = vi.fn();
    const view = render(<OverlayBackdropLayer isOpen reducedMotion variant="blur" onExitComplete={done} />);
    expect(playbacks[0]!.options.duration).toBe(200);
    view.rerender(<OverlayBackdropLayer isOpen={false} reducedMotion variant="transparent" onExitComplete={done} />);
    expect(playbacks).toHaveLength(1);
    expect(done).toHaveBeenCalledTimes(1);
    expect((view.container.firstElementChild as HTMLElement).style.backdropFilter).toBe("none");
  });

  it("settles without WAAPI and releases scroll interception on unmount", () => {
    HTMLElement.prototype.animate = undefined as unknown as typeof originalAnimate;
    const done = vi.fn();
    const view = render(<OverlayBackdropLayer isOpen={false} reducedMotion={false} onExitComplete={done} />);
    expect(done).toHaveBeenCalledTimes(1);
    const locked = new WheelEvent("wheel", {cancelable: true, deltaY: 10});
    window.dispatchEvent(locked);
    expect(locked.defaultPrevented).toBe(true);
    view.unmount();
    const unlocked = new WheelEvent("wheel", {cancelable: true, deltaY: 10});
    window.dispatchEvent(unlocked);
    expect(unlocked.defaultPrevented).toBe(false);
  });

  it("fades glass paint and content using matching WAAPI samples without per-frame callbacks", () => {
    const surface = document.createElement("div");
    const child = document.createElement("div");
    const raf = vi.spyOn(window, "requestAnimationFrame");
    const done = vi.fn();
    const handle = animateSpringWAAPI(surface, 0, 1, 0, GROUNDUI_MOTION_TOKENS.spring.modal.scaleEnter,
      (v) => ({transform: `scale(${v})`}), done, {
        opacityTargets: [{element: surface, pseudoElement: "::before"}, {element: child}],
      });
    expect(playbacks).toHaveLength(3);
    expect(playbacks[1]!.options.pseudoElement).toBe("::before");
    expect(playbacks[1]!.frames).toEqual(playbacks[2]!.frames);
    expect(playbacks[1]!.options.duration).toBe(playbacks[0]!.options.duration);
    expect(raf).not.toHaveBeenCalled();
    handle.stop();
    for (const playback of playbacks) expect(playback.animation.cancel).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
  });
});
