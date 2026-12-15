// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, renderHook, screen} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";

const motion = vi.hoisted(() => ({animate: vi.fn(() => ({stop: vi.fn()}))}));
vi.mock("motion/react", async (importOriginal) => ({
  ...await importOriginal<typeof import("motion/react")>(),
  animate: motion.animate,
  useReducedMotion: () => false,
}));
import {Button, ButtonGroup, Input, ListBox, Select} from "@groundui/react";
import {useDynamicPress, useDynamicPressSurface} from "../../vendor/groundui/packages/react/src/utils/dynamic-press";

afterEach(() => { cleanup(); document.body.replaceChildren(); motion.animate.mockClear(); });

describe("field press focus sessions", () => {
  it.each(["input", "segment"] as const)("animates the first %s click but not clicks within the focused field", (kind) => {
    const field = document.createElement("div");
    const editor = document.createElement(kind === "input" ? "input" : "div");
    if (kind === "segment") { editor.tabIndex = 0; editor.setAttribute("role", "spinbutton"); }
    field.append(editor);
    document.body.append(field);
    const {result, unmount} = renderHook(() => useDynamicPress(true));
    act(() => { result.current.setElement(field); expect(result.current.pressStart()).toBe(true); result.current.pressEnd(); });
    expect(motion.animate).toHaveBeenCalledTimes(2);
    editor.focus();
    motion.animate.mockClear();
    act(() => { expect(result.current.pressStart()).toBe(false); result.current.pressEnd(); result.current.pressCancel(); });
    expect(motion.animate).not.toHaveBeenCalled();
    editor.blur();
    act(() => { expect(result.current.pressStart()).toBe(true); });
    expect(motion.animate).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("scopes dynamic press click animation to Button and ButtonGroup only, keeping Select trigger and Input static", () => {
    const surface = document.createElement("div");
    document.body.append(surface);
    const {result, unmount} = renderHook(() => useDynamicPressSurface<HTMLDivElement>("no-hover"));
    act(() => { result.current(surface); });
    fireEvent.pointerDown(surface, {button: 0});
    fireEvent.pointerUp(window);
    expect(motion.animate).not.toHaveBeenCalled();
    expect(surface.style.scale).toBe("");
    unmount();

    render(
      <>
        <Button>Default mild</Button>
        <Button dynamicPress="no-hover">Solo</Button>
        <ButtonGroup>
          <Button dynamicPress="no-hover">Grouped</Button>
        </ButtonGroup>
        <Select aria-label="Color" variant="glass" dynamicPress="no-hover">
          <Select.Trigger aria-label="Color trigger"><Select.Value /></Select.Trigger>
          <Select.Popover shouldSkipAnimation>
            <ListBox aria-label="Colors">
              <ListBox.Item id="a" textValue="A">A</ListBox.Item>
            </ListBox>
          </Select.Popover>
        </Select>
        <Input aria-label="Field" variant="glass" dynamicPress="no-hover" />
      </>,
    );

    const selectTrigger = screen.getByRole("button", {name: /Color trigger/});
    const input = screen.getByRole("textbox", {name: "Field"});
    motion.animate.mockClear();
    fireEvent.pointerDown(selectTrigger, {button: 0});
    fireEvent.pointerUp(window);
    fireEvent.pointerDown(input, {button: 0});
    fireEvent.pointerUp(window);
    expect(motion.animate).not.toHaveBeenCalled();
    expect(selectTrigger.style.scale).toBe("");
    expect(input.style.scale).toBe("");

    const defaultBtn = screen.getByRole("button", {name: "Default mild"});
    const soloBtn = screen.getByRole("button", {name: "Solo"});
    const groupedBtn = screen.getByRole("button", {name: "Grouped"});
    expect(defaultBtn.className).not.toContain("button--dynamic-press");
    expect(soloBtn.className).toContain("button--dynamic-press");
    expect(groupedBtn.className).toContain("button--dynamic-press");
  });
});
