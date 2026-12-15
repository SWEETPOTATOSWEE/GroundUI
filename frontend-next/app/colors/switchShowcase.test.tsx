// @vitest-environment jsdom
import {afterEach, describe, expect, it} from "vitest";
import {cleanup, render, screen} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {SwitchSizeShowcase} from "./_components/SwitchSizeShowcase";

afterEach(cleanup);

describe("Colors Switch size showcase", () => {
  it.each(["sm", "md", "lg"])("toggles %s by track, thumb and label without affecting siblings", async (size) => {
    const user = userEvent.setup();
    render(<SwitchSizeShowcase />);
    const input = screen.getByRole("switch", {name: size}) as HTMLInputElement;
    const field = input.closest('[data-slot="switch"]')!;
    const track = field.querySelector('[data-slot="switch-control"]')!;
    const thumb = field.querySelector('[data-slot="switch-thumb"]')!;

    expect(input.checked).toBe(true);
    await user.click(track);
    expect(input.checked).toBe(false);
    await user.click(thumb);
    expect(input.checked).toBe(true);
    await user.click(screen.getByText(size, {exact: true}));
    expect(input.checked).toBe(false);
    for (const other of screen.getAllByRole("switch")) {
      if (other !== input) expect((other as HTMLInputElement).checked).toBe(true);
    }
  });

  it("supports Tab focus and Space toggling", async () => {
    const user = userEvent.setup();
    render(<SwitchSizeShowcase />);
    for (const size of ["sm", "md", "lg"]) {
      await user.tab();
      const input = screen.getByRole("switch", {name: size}) as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      await user.keyboard(" ");
      expect(input.checked).toBe(false);
      await user.keyboard(" ");
      expect(input.checked).toBe(true);
    }
  });
});
