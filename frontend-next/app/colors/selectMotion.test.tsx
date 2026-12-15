// @vitest-environment jsdom
import {useState} from "react";
import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from "vitest";
import {act, cleanup, fireEvent, render, screen, waitFor} from "@testing-library/react";
import userEvent, {PointerEventsCheckLevel} from "@testing-library/user-event";
import {Time} from "@internationalized/date";
import {
  Autocomplete,
  Button,
  Calendar,
  ColorPicker,
  DateField,
  DatePicker,
  DateRangePicker,
  Dropdown,
  ListBox,
  Popover,
  SearchField,
  Select,
  TimePicker,
} from "@groundui/react";

const listeners = new Set<() => void>();
let reduced = false;
const popup = () => document.querySelector<HTMLElement>('[data-slot="select-popover"]');

function Example({
  skip = false,
  modal = false,
  glass = false,
  placement = "bottom",
  radius,
  padding,
  maxHeight,
}: {
  maxHeight?: number;
  padding?: number;
  placement?: "top" | "bottom";
  radius?: number;
  skip?: boolean;
  modal?: boolean;
  glass?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen((value) => !value)}>External toggle</button>
      <Select
        aria-label="Color"
        isOpen={open}
        onOpenChange={setOpen}
        defaultSelectedKey="coral"
        variant={glass ? "glass" : "primary"}
      >
        <Select.Trigger aria-label="Toggle colors">
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover
          placement={placement}
          shouldFlip={false}
          shouldSkipAnimation={skip}
          isNonModal={modal ? false : undefined}
          style={{
            backgroundColor: "rgb(240, 240, 240)",
            borderRadius: radius,
            padding,
            maxHeight,
          }}
        >
          <ListBox aria-label="Colors">
            <ListBox.Item id="coral" textValue="Coral">
              Coral
            </ListBox.Item>
            <ListBox.Item id="sage" textValue="Sage">
              Sage
            </ListBox.Item>
          </ListBox>
        </Select.Popover>
      </Select>
    </>
  );
}

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("CSS", {supports: () => false, escape: (value: string) => value});
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    get matches() {
      return query.includes("prefers-reduced-motion") && reduced;
    },
    addListener: (fn: () => void) => listeners.add(fn),
    removeListener: (fn: () => void) => listeners.delete(fn),
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.dataset.slot === "select-trigger") return new DOMRect(100, 100, 180, 36);
    if (this.dataset.slot === "select-popover") return new DOMRect(100, 144, 200, 160);
    return new DOMRect(0, 0, 200, 160);
  });
});

afterEach(() => {
  act(() => {
    reduced = false;
    listeners.forEach((fn) => fn());
  });
  cleanup();
  vi.useRealTimers();
});

afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Default subtle popup motion (opacity, position, scale without trigger morphing)", () => {
  it("animates opacity, directional translate, and scale on enter and exit while leaving the trigger untouched", async () => {
    render(<Example glass radius={24} padding={6} maxHeight={160} />);
    const trigger = screen.getByRole("button", {name: /Toggle colors/});
    const valueEl = trigger.querySelector<HTMLElement>('[data-slot="select-value"]')!;
    const indicatorEl = trigger.querySelector<SVGElement>('[data-slot="select-default-indicator"]')!;
    const glassOutlineEl = trigger.querySelector<HTMLElement>('[data-slot="glass-outline"]')!;

    fireEvent.click(screen.getByText("External toggle"));
    const surface = popup()!;
    expect(surface).not.toBeNull();
    expect(surface.dataset.motionPhase).toBe("entering");
    // Glass surface must NEVER set host opacity or will-change: opacity (would create a Backdrop Root)
    expect(surface.style.opacity).toBe("");
    expect(surface.style.willChange).toBe("transform");
    expect(surface.style.getPropertyValue("--glass-surface-opacity")).toBe("0");
    expect(surface.querySelector<HTMLElement>('[data-slot="glass-popover-scroll"]')?.style.opacity).toBe("0");
    expect(surface.style.transform).toContain("translate3d(0px, -6px, 0px)");
    expect(surface.style.transform).toContain("scale(0.96)");
    expect(surface.querySelector('[data-slot="droplet-content"]')).toBeNull();
    expect(document.querySelector('[data-slot="droplet-bridge"]')).toBeNull();
    expect(surface.style.height).toBe("");
    expect(surface.style.width).toBe("");
    expect(surface.style.maxHeight).toBe("160px");

    // Trigger remains completely visible and untouched (no morphing into popup)
    expect(trigger.style.opacity).toBe("");
    expect(trigger.style.backgroundColor).toBe("");
    expect(trigger.style.transform).toBe("");
    expect(trigger.dataset.triggerContentOpacity).toBeUndefined();
    expect(valueEl.style.opacity).toBe("");
    expect(indicatorEl.style.opacity).toBe("");
    expect(glassOutlineEl.style.opacity).toBe("");

    // Settles cleanly to open state with inline motion styles cleared
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));
    expect(surface.style.opacity).toBe("");
    expect(surface.style.getPropertyValue("--glass-surface-opacity")).toBe("");
    expect(surface.querySelector<HTMLElement>('[data-slot="glass-popover-scroll"]')?.style.opacity).toBe("");
    expect(surface.style.transform).toBe("");
    expect(surface.style.willChange).toBe("");

    // Exits smoothly without breaking glass backdrop root and unmounts
    fireEvent.click(screen.getByText("External toggle"));
    expect(popup()).toBe(surface);
    expect(surface.dataset.motionPhase).toBe("exiting");
    expect(surface.style.opacity).toBe("");
    expect(surface.style.willChange).toBe("transform");
    expect(surface.hasAttribute("inert")).toBe(true);
    expect(surface.getAttribute("aria-hidden")).toBe("true");
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("slides from the trigger side according to placement and positions naturally with default 8px offset", () => {
    render(<Example placement="top" />);
    fireEvent.click(screen.getByText("External toggle"));
    const surface = popup()!;
    expect(surface.dataset.placement).toBe("top");
    expect(surface.style.transform).toContain("translate3d(0px, 6px, 0px)");
    expect(surface.style.transform).toContain("scale(0.96)");
  });

  it("positions Select naturally below the trigger with default 8px offset instead of overlapping the trigger", async () => {
    render(<Example placement="bottom" />);
    fireEvent.click(screen.getByText("External toggle"));
    const surface = popup()!;
    // Trigger rect is y=100, height=36 (bottom edge = 136). With default 8px offset, top = 144px.
    expect(surface.dataset.placement).toBe("bottom");
    expect(parseFloat(surface.style.top)).toBeGreaterThanOrEqual(136);
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));
  });

  it("supports immediate open/close via shouldSkipAnimation and prefers-reduced-motion", () => {
    const {unmount} = render(<Example skip />);
    fireEvent.click(screen.getByText("External toggle"));
    expect(popup()?.style.opacity).toBe("");
    expect(popup()?.style.transform).toBe("");
    fireEvent.click(screen.getByText("External toggle"));
    expect(popup()).toBeNull();
    unmount();

    reduced = true;
    render(<Example />);
    fireEvent.click(screen.getByText("External toggle"));
    expect(popup()?.dataset.motionPhase).toBe("open");
    expect(popup()?.style.opacity).toBe("");
    expect(popup()?.style.transform).toBe("");
    fireEvent.click(screen.getByText("External toggle"));
    expect(popup()).toBeNull();
  });

  it("portals inside marked modal scroll content so native scrolling moves and clips the popup without JS repositioning", async () => {
    render(
      <div className="glass-surface" style={{overflow: "hidden"}}>
        <div data-testid="scroll-boundary" style={{overflow: "auto", height: 200}}>
          <div data-overlay-scroll-content="" data-testid="scroll-content" style={{position: "relative"}}>
            <Example />
          </div>
        </div>
      </div>,
    );
    fireEvent.click(screen.getByText("External toggle"));
    const surface = popup()!;
    expect(screen.getByTestId("scroll-content").contains(surface)).toBe(true);
    expect(surface.style.position).toBe("absolute");
    expect(surface.style.minWidth).toBe("0px");
    expect(surface.style.maxWidth).toBe("100%");
    expect(surface.style.boxSizing).toBe("border-box");
    const rect = vi.spyOn(surface, "getBoundingClientRect");
    rect.mockClear();
    fireEvent.scroll(screen.getByTestId("scroll-boundary"));
    expect(rect).not.toHaveBeenCalled();
    expect(popup()).toBe(surface);
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));
  });

  it("keeps keyboard selection and restores trigger focus on Escape", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const trigger = screen.getByRole("button", {name: /Toggle colors/});
    await user.click(trigger);
    await waitFor(() => expect(popup()?.dataset.motionPhase).toBe("open"));
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(trigger);
    await waitFor(() => expect(popup()).toBeNull());
    await user.click(trigger);
    await waitFor(() => expect(popup()?.dataset.motionPhase).toBe("open"));
    await user.keyboard("{ArrowDown}{Enter}");
    expect(trigger.textContent).toContain("Sage");
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("retains React Aria's explicit modal popup lifecycle with subtle motion and no droplet wrapper", async () => {
    render(<Example modal />);
    fireEvent.click(screen.getByText("External toggle"));
    const surface = popup()!;
    expect(surface).not.toBeNull();
    expect(surface.querySelector('[data-slot="droplet-content"]')).toBeNull();
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));
    fireEvent.click(screen.getByText("External toggle"));
    await waitFor(() => expect(popup()).toBeNull());
  });

  it.each([
    {
      name: "Popover",
      trigger: "Plain popup",
      render: () => (
        <Popover>
          <Button>Plain popup</Button>
          <Popover.Content>
            <Popover.Dialog>Popup body</Popover.Dialog>
          </Popover.Content>
        </Popover>
      ),
    },
    {
      name: "Dropdown",
      trigger: "Menu",
      render: () => (
        <Dropdown>
          <Button>Menu</Button>
          <Dropdown.Popover>
            <Dropdown.Menu aria-label="Actions">
              <Dropdown.Item id="edit" textValue="Edit">
                Popup body
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      ),
    },
    {
      name: "ColorPicker",
      trigger: "Pick color",
      render: () => (
        <ColorPicker defaultValue="#ff6600">
          <ColorPicker.Trigger aria-label="Pick color">Pick color</ColorPicker.Trigger>
          <ColorPicker.Popover>
            <div>Popup body</div>
          </ColorPicker.Popover>
        </ColorPicker>
      ),
    },
  ])("applies subtle motion to $name without droplet wrapper", async ({trigger, render: renderPopup}) => {
    const user = userEvent.setup({pointerEventsCheck: PointerEventsCheckLevel.Never});
    render(renderPopup());
    await user.click(screen.getByRole("button", {name: trigger}));
    expect(screen.getByText("Popup body")).not.toBeNull();
    expect(document.querySelector('[data-slot="droplet-content"]')).toBeNull();
    await waitFor(() =>
      expect(document.querySelector<HTMLElement>('[data-motion-phase]')?.dataset.motionPhase).toBe("open"),
    );
  });
});

describe("Autocomplete subtle popup motion", () => {
  const items = (
    <ListBox aria-label="Animals">
      <ListBox.Item id="cat" textValue="Cat">
        Cat
      </ListBox.Item>
      <ListBox.Item id="dog" textValue="Dog">
        Dog
      </ListBox.Item>
    </ListBox>
  );

  it("propagates the ghost variant and animates subtly without droplet wrapper", async () => {
    const user = userEvent.setup({pointerEventsCheck: PointerEventsCheckLevel.Never});
    render(
      <Autocomplete aria-label="Animal" selectionMode="single" variant="ghost">
        <Autocomplete.Trigger>
          <Autocomplete.Value />
          <Autocomplete.Indicator />
        </Autocomplete.Trigger>
        <Autocomplete.Popover aria-label="Animal choices">
          <Autocomplete.Filter
            filter={(text, query) => text.toLowerCase().includes(query.toLowerCase())}
          >
            <SearchField aria-label="Animal filter">
              <SearchField.Group>
                <SearchField.Input />
              </SearchField.Group>
            </SearchField>
            {items}
          </Autocomplete.Filter>
        </Autocomplete.Popover>
      </Autocomplete>,
    );
    expect(
      document.querySelector('[data-slot="autocomplete"]')?.classList.contains("autocomplete--ghost"),
    ).toBe(true);
    await user.click(document.querySelector<HTMLElement>('[data-slot="autocomplete-trigger"]')!);
    const surface = document.querySelector<HTMLElement>('[data-slot="autocomplete-popover"]')!;
    expect(surface).not.toBeNull();
    expect(surface.getAttribute("data-trigger-variant")).toBe("ghost");
    expect(surface.querySelector('[data-slot="droplet-content"]')).toBeNull();
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));
    await user.click(screen.getByRole("option", {name: "Dog"}));
    await waitFor(() => expect(document.querySelector('[data-slot="autocomplete-popover"]')).toBeNull());
  });
});

describe("DatePicker-family subtle popup motion", () => {
  const pickers = [
    {
      name: "DatePicker",
      slot: "date-picker-popover",
      render: () => (
        <DatePicker aria-label="Date">
          <DateField.Group>
            <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
            <DateField.Suffix>
              <DatePicker.Trigger aria-label="Open calendar">
                <DatePicker.TriggerIndicator />
              </DatePicker.Trigger>
            </DateField.Suffix>
          </DateField.Group>
          <DatePicker.Popover aria-label="Calendar">
            <div>Calendar body</div>
          </DatePicker.Popover>
        </DatePicker>
      ),
    },
    {
      name: "DateRangePicker",
      slot: "date-range-picker-popover",
      render: () => (
        <DateRangePicker aria-label="Range">
          <DateField.Group>
            <DateField.Input slot="start">
              {(segment) => <DateField.Segment segment={segment} />}
            </DateField.Input>
            <DateField.Input slot="end">
              {(segment) => <DateField.Segment segment={segment} />}
            </DateField.Input>
            <DateField.Suffix>
              <DateRangePicker.Trigger aria-label="Open calendar">
                <DateRangePicker.TriggerIndicator />
              </DateRangePicker.Trigger>
            </DateField.Suffix>
          </DateField.Group>
          <DateRangePicker.Popover aria-label="Calendar">
            <div>Calendar body</div>
          </DateRangePicker.Popover>
        </DateRangePicker>
      ),
    },
  ];

  it.each(pickers)("applies subtle motion to $name without droplet wrapper", async ({slot, render: renderPicker}) => {
    const user = userEvent.setup({pointerEventsCheck: PointerEventsCheckLevel.Never});
    render(renderPicker());
    const surface = () => document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    await user.click(screen.getByRole("button", {name: /Open calendar/}));
    expect(surface()).not.toBeNull();
    expect(surface()?.textContent).toContain("Calendar body");
    expect(surface()?.querySelector('[data-slot="droplet-content"]')).toBeNull();
    await waitFor(() => expect(surface()?.dataset.motionPhase).toBe("open"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(surface()).toBeNull());
  });

  it("starts DatePicker entering without mounting closed year-picker cells", async () => {
    const user = userEvent.setup({pointerEventsCheck: PointerEventsCheckLevel.Never});
    render(
      <DatePicker aria-label="Date">
        <DateField.Group>
          <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <DatePicker.Trigger aria-label="Open calendar">
              <DatePicker.TriggerIndicator />
            </DatePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <DatePicker.Popover aria-label="Calendar">
          <Calendar aria-label="Event date">
            <Calendar.Header>
              <Calendar.YearPickerTrigger>
                <Calendar.YearPickerTriggerHeading />
                <Calendar.YearPickerTriggerIndicator />
              </Calendar.YearPickerTrigger>
              <Calendar.NavButton slot="previous" />
              <Calendar.NavButton slot="next" />
            </Calendar.Header>
            <Calendar.Grid>
              <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
              <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
            </Calendar.Grid>
            <Calendar.YearPickerGrid>
              <Calendar.YearPickerGridBody>
                {({year}) => <Calendar.YearPickerCell year={year} />}
              </Calendar.YearPickerGridBody>
            </Calendar.YearPickerGrid>
          </Calendar>
        </DatePicker.Popover>
      </DatePicker>,
    );
    fireEvent.click(screen.getByRole("button", {name: /Open calendar/}));
    const surface = document.querySelector<HTMLElement>('[data-slot="date-picker-popover"]')!;
    expect(surface.dataset.motionPhase).toBe("entering");
    expect(surface.style.visibility).toBe("");
    expect(surface.querySelectorAll('[data-slot="calendar-year-picker-year-cell"]')).toHaveLength(0);

    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));
    await user.click(screen.getByRole("button", {name: /year selector/}));
    expect(surface.querySelectorAll('[data-slot="calendar-year-picker-year-cell"]').length).toBeGreaterThan(0);
  });
});

describe("TimePicker component", () => {
  it("opens a DatePicker-style popover with subtle motion, selects hour/minute/period, and updates value", async () => {
    const user = userEvent.setup({pointerEventsCheck: PointerEventsCheckLevel.Never});
    const onChange = vi.fn();
    render(
      <TimePicker
        aria-label="Meeting time"
        defaultValue={new Time(9, 30)}
        hourCycle={12}
        variant="glass"
        onChange={onChange}
      >
        <DateField.Group>
          <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <TimePicker.Trigger aria-label="Open time picker">
              <TimePicker.TriggerIndicator />
            </TimePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <TimePicker.Popover aria-label="Time options" />
      </TimePicker>,
    );

    const trigger = screen.getByRole("button", {name: /Open time picker/});
    await user.click(trigger);
    const surface = document.querySelector<HTMLElement>('[data-slot="time-picker-popover"]')!;
    expect(surface).not.toBeNull();
    expect(surface.classList.contains("glass-surface")).toBe(true);
    expect(surface.style.opacity).toBe("");
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));

    const hourList = screen.getByRole("listbox", {name: "Hour"});
    const minList = screen.getByRole("listbox", {name: "Min"});
    const periodList = screen.getByRole("listbox", {name: "Period"});

    expect(surface.querySelectorAll('[data-slot="time-picker-column-header"]')).toHaveLength(0);
    expect(surface.querySelectorAll('[data-slot="time-picker-separator"]')).toHaveLength(1);
    expect(surface.querySelector('[data-slot="time-picker-separator"]')?.textContent).toBe(":");
    expect(surface.querySelector('[data-slot="time-picker-indicator"]')).not.toBeNull();
    expect(hourList.classList.contains("scroll-shadow")).toBe(true);
    expect(minList.classList.contains("scroll-shadow")).toBe(true);
    expect(periodList.classList.contains("scroll-shadow")).toBe(true);

    expect(hourList.querySelector('[data-selected="true"]')?.textContent).toBe("09");
    expect(minList.querySelector('[data-selected="true"]')?.textContent).toBe("30");
    expect(periodList.querySelector('[data-selected="true"]')?.textContent).toBe("AM");

    // Scroll-only selection: scrolling the hour wheel to index 4 ("05") updates the value
    await waitFor(() => {
      Object.defineProperty(hourList, "scrollTop", {value: 4 * 32, configurable: true, writable: true});
      fireEvent.scroll(hourList);
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({hour: 5, minute: 30}));
    });

    await user.click(periodList.querySelectorAll("button")[1]!); // PM -> 17:30
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({hour: 17, minute: 30}));

    await user.click(hourList.querySelectorAll("button")[2]!); // 03 PM -> 15:30
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({hour: 15, minute: 30}));

    await user.click(minList.querySelectorAll("button")[45]!); // :45 -> 15:45
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({hour: 15, minute: 45}));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.querySelector('[data-slot="time-picker-popover"]')).toBeNull());
  });

  it("supports 24-hour cycle and second granularity", async () => {
    const user = userEvent.setup({pointerEventsCheck: PointerEventsCheckLevel.Never});
    const onChange = vi.fn();
    render(
      <TimePicker
        aria-label="Alarm time"
        defaultValue={new Time(14, 5, 10)}
        granularity="second"
        hourCycle={24}
        minuteStep={5}
        secondStep={10}
        onChange={onChange}
      >
        <DateField.Group>
          <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <TimePicker.Trigger aria-label="Open 24h picker">
              <TimePicker.TriggerIndicator />
            </TimePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <TimePicker.Popover aria-label="24h time options" />
      </TimePicker>,
    );

    await user.click(screen.getByRole("button", {name: /Open 24h picker/}));
    const surface = document.querySelector<HTMLElement>('[data-slot="time-picker-popover"]')!;
    await waitFor(() => expect(surface.dataset.motionPhase).toBe("open"));

    expect(screen.queryByRole("listbox", {name: "Period"})).toBeNull();
    const hourList = screen.getByRole("listbox", {name: "Hour"});
    const secList = screen.getByRole("listbox", {name: "Sec"});
    expect(hourList.querySelectorAll("button")).toHaveLength(24);
    expect(secList.querySelectorAll("button")).toHaveLength(6);

    await user.click(secList.querySelectorAll("button")[3]!); // 30s
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({hour: 14, minute: 5, second: 30}));
  });
});
