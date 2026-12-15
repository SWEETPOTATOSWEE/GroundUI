// @vitest-environment jsdom
import React from "react";
import {cleanup, fireEvent, render} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";
import {Switch} from "@groundui/react";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("switch dragging", () => {
  it("updates only on release and does not toggle twice on the following click", () => {
    const onChange = vi.fn();
    const view = render(<Switch aria-label="Test switch" onChange={onChange}>
      <Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content>
    </Switch>);
    const track = view.container.querySelector<HTMLElement>('[data-slot="switch-control"]')!;
    const thumb = view.container.querySelector<HTMLElement>('[data-slot="switch-thumb"]')!;
    Object.defineProperties(track, {clientWidth: {value: 40}, clientHeight: {value: 20}});
    thumb.setPointerCapture = vi.fn();
    const pointer = (type: string, clientX: number) => {
      const event = new MouseEvent(type, {bubbles: true, button: 0, clientX});
      Object.defineProperty(event, "pointerId", {value: 1});
      fireEvent(thumb, event);
    };
    pointer("pointerdown", 0);
    pointer("pointermove", 18);
    expect(onChange).not.toHaveBeenCalled();
    pointer("pointerup", 18);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(true);
    fireEvent.click(thumb);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("returns to the endpoint after a partial drag and keeps the color boundary at the thumb", () => {
    vi.stubGlobal("matchMedia", () => ({matches: true, addListener() {}, removeListener() {}}));
    const onChange = vi.fn();
    const view = render(<Switch aria-label="Test switch" onChange={onChange}>
      <Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content>
    </Switch>);
    const track = view.container.querySelector<HTMLElement>('[data-slot="switch-control"]')!;
    const thumb = view.container.querySelector<HTMLElement>('[data-slot="switch-thumb"]')!;
    Object.defineProperties(track, {clientWidth: {value: 40}, clientHeight: {value: 20}});
    thumb.setPointerCapture = vi.fn();
    const pointer = (type: string, clientX: number) => {
      const event = new MouseEvent(type, {bubbles: true, button: 0, clientX});
      Object.defineProperty(event, "pointerId", {value: 1});
      fireEvent(thumb, event);
    };
    pointer("pointerdown", 0);
    pointer("pointermove", 7);
    expect(thumb.style.translate).toBe("7px 0");
    expect(track.style.getPropertyValue("--switch-fill-position")).toBe("17px");
    expect(onChange).not.toHaveBeenCalled();
    pointer("pointerup", 7);
    expect(thumb.style.translate).toBe("0px 0");
    expect(track.style.getPropertyValue("--switch-fill-position")).toBe("10px");
    expect(onChange).not.toHaveBeenCalled();
  });
});
