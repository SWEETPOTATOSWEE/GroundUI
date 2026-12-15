// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import {
  buildTokenCatalog,
  formatOklch,
  oklchToHex,
  SCALE_FAMILIES,
  SCALE_STEPS,
} from "./_lib/tokenCatalog";
import { ColorsPageView } from "./_components/ColorsPageView";
import { ColorTokenCard } from "./_components/ColorTokenCard";
import { ColorScaleRibbon } from "./_components/ColorScaleRibbon";
import { ColorShowcase } from "./_components/ColorShowcase";
import { UnifiedG2MorphShowcase, createUnifiedG2Shape } from "./_components/UnifiedG2MorphShowcase";

describe("Token Catalog & Color Utilities", () => {
  it("builds the complete token catalog with all major categories", () => {
    const tokens = buildTokenCatalog();
    expect(tokens.length).toBeGreaterThan(200);

    const categories = new Set(tokens.map((t) => t.category));
    expect(categories.has("brand")).toBe(true);
    expect(categories.has("calendar-priority")).toBe(true);
    expect(categories.has("groundui-surfaces")).toBe(true);
    expect(categories.has("groundui-feedback")).toBe(true);
    expect(categories.has("groundui-forms")).toBe(true);
    expect(categories.has("scales")).toBe(true);
    expect(categories.has("gcal")).toBe(true);
    expect(tokens.some((token) => token.name === "content1")).toBe(false);
  });

  it("includes all brand tokens with proper names and css variables", () => {
    const tokens = buildTokenCatalog();
    const brandTokens = tokens.filter((t) => t.category === "brand");
    const brandNames = brandTokens.map((t) => t.name);

    expect(brandNames).toContain("primary");
    expect(brandNames).toContain("primary-sub1");
    expect(brandNames).toContain("primary-sub1-low");
    expect(brandNames).toContain("primary-sub1-background");
    expect(brandNames).toContain("primary-sub2");
    expect(brandNames).toContain("primary-sub2-low");
    expect(brandNames).toContain("primary-sub2-background");
    expect(brandNames).toContain("primary-sub3");
    expect(brandNames).toContain("primary-sub3-low");
    expect(brandNames).toContain("primary-sub3-background");
    expect(brandNames).toContain("primary-hover");
    expect(brandNames).toContain("primary-low");
    expect(brandNames).toContain("primary-background");

    const primaryToken = brandTokens.find((t) => t.name === "primary");
    expect(primaryToken?.cssVar).toBe("--primary");
    expect(primaryToken?.lightOklch).toBeDefined();
    expect(primaryToken?.darkOklch).toBeDefined();
  });

  it("includes all calendar priority tokens", () => {
    const tokens = buildTokenCatalog();
    const calTokens = tokens.filter((t) => t.category === "calendar-priority");
    const names = calTokens.map((t) => t.name);

    expect(names).toContain("saturday");
    expect(names).toContain("sunday");
    expect(names).toContain("priority-low");
    expect(names).toContain("priority-normal");
    expect(names).toContain("priority-high");
    expect(names).toContain("priority-urgent");
  });

  it("generates exactly 80 scale tokens (8 active families * 10 steps)", () => {
    const tokens = buildTokenCatalog();
    const scaleTokens = tokens.filter((t) => t.isScale);
    expect(scaleTokens.length).toBe(SCALE_FAMILIES.length * SCALE_STEPS.length);
    expect(scaleTokens.length).toBe(80);
  });

  it("formats OKLCH and converts to valid HEX", () => {
    const oklch = { l: 67, c: 0.13, h: 39 };
    const str = formatOklch(oklch);
    expect(str).toBe("oklch(67% 0.13 39)");

    const hex = oklchToHex(oklch.l, oklch.c, oklch.h);
    expect(hex).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe("Colors UI Components", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it("renders ColorTokenCard and handles clipboard copy", async () => {
    const token = {
      id: "brand-primary",
      name: "primary",
      cssVar: "--primary",
      category: "brand" as const,
      description: "Primary brand accent",
      lightOklch: { l: 67, c: 0.13, h: 39 },
      darkOklch: { l: 67, c: 0.13, h: 39 },
    };

    render(<ColorTokenCard token={token} themeMode="light" />);

    expect(screen.getByText("primary")).toBeDefined();
    expect(screen.getByText("--primary")).toBeDefined();
    expect(screen.getByText("Primary brand accent")).toBeDefined();

    const copyVarButton = screen.getByTitle("Copy var expression");
    await act(async () => {
      fireEvent.click(copyVarButton);
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("var(--primary)");

    await act(async () => {
      vi.runAllTimers();
    });
  });

  it("renders ColorScaleRibbon with step buttons", async () => {
    render(<ColorScaleRibbon family="blue" />);

    expect(screen.getByText("blue Scale")).toBeDefined();
    const stepButton = screen.getByTitle("Click to copy var(--color-blue-500)");
    expect(stepButton).toBeDefined();

    await act(async () => {
      fireEvent.click(stepButton);
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("var(--color-blue-500)");

    await act(async () => {
      vi.runAllTimers();
    });
  });

  it("renders every active color group in the Color Showcase", () => {
    render(<ColorShowcase tokens={buildTokenCatalog()} themeMode="light" />);

    expect(screen.getByTestId("color-showcase")).toBeDefined();
    expect(screen.getByText("Brand & Primary Colors")).toBeDefined();
    expect(screen.getByText("GroundUI Feedback & Status")).toBeDefined();
    expect(screen.getByText("Color Scales (50–900)")).toBeDefined();
    expect(screen.getByText("Google Calendar Tokens")).toBeDefined();
    expect(screen.getByText("blue Scale")).toBeDefined();
  });

  it("renders ColorsPageView color showcase and supports search filtering", async () => {
    render(<ColorsPageView defaultView="color-showcase" />);

    expect(screen.getByText(/Color Tokens Visualizer/)).toBeDefined();
    const searchInput = screen.getByPlaceholderText("Search color token, section, or CSS variable...");
    expect(searchInput).toBeDefined();

    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "priority-urgent" } });
    });

    const matches = screen.getAllByText("priority-urgent");
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("gcal-event-1")).toBeNull();
  });

  it("supports category switching in ColorsPageView", async () => {
    render(<ColorsPageView defaultView="color-showcase" />);

    const gcalTab = screen.getByText("Google Calendar");
    await act(async () => {
      fireEvent.click(gcalTab);
    });

    expect(screen.getByText("gcal-event-default")).toBeDefined();

    const showcaseTab = screen.getByText("Color Showcase");
    await act(async () => {
      fireEvent.click(showcaseTab);
    });

    expect(screen.getByText("Google Calendar Tokens")).toBeDefined();
  });

  it("renders distinct section headers for categorized token groups", () => {
    render(<ColorsPageView defaultView="color-showcase" />);

    // Brand sections
    expect(screen.getByText("Primary Core (Coral Orange)")).toBeDefined();
    expect(screen.getByText("Primary Sub Tone 1 (Lavender)")).toBeDefined();
    expect(screen.getByText("Primary Sub Tone 2 (Indigo / Saturday)")).toBeDefined();
    expect(screen.getByText("Primary Sub Tone 3 (Midnight)")).toBeDefined();

    // Calendar & priority sections
    expect(screen.getByText("Calendar Weekday Accents")).toBeDefined();
    expect(screen.getByText("Task Priority Levels")).toBeDefined();
  });

  it("defaults ColorsPageView to the Unified UI Workbench with all 66 GroundUI subpath packages, Interactive Prop Playground, Motion HUD, and Composite Sandbox", async () => {
    const { GROUNDUI_COMPONENT_CATALOG } = await import("./_components/GroundUIShowcase");

    const allSubpaths = new Set(GROUNDUI_COMPONENT_CATALOG.flatMap((item) => item.subpathExports));
    expect(allSubpaths.size).toBe(85);
    expect(allSubpaths.has("menu")).toBe(true);
    expect(allSubpaths.has("switch-group")).toBe(true);
    expect(allSubpaths.has("color-input-group")).toBe(true);
    expect(allSubpaths.has("date-input-group")).toBe(true);
    expect(allSubpaths.has("calendar-year-picker")).toBe(true);

    render(<ColorsPageView />);

    expect(screen.getByText("GroundUI UI Workbench")).toBeDefined();
    expect(screen.queryByText("Interactive component showcase")).toBeNull();
    expect(screen.getByTestId("interactive-prop-playground")).toBeDefined();
    expect(screen.queryByTestId("playground-event-log")).toBeNull();

    // Expand Live Prop Workbench on click
    const togglePlaygroundBtn = screen.getByTestId("toggle-prop-playground");
    await act(async () => {
      fireEvent.click(togglePlaygroundBtn);
    });
    expect(screen.getByTestId("playground-event-log")).toBeDefined();

    // Toggle Motion HUD
    const hudBtn = screen.getByRole("button", { name: /Motion HUD/i });
    await act(async () => {
      fireEvent.click(hudBtn);
    });
    expect(screen.getByTestId("motion-inspector-hud")).toBeDefined();

    // Switch to Composite Sandbox tab
    const sandboxTab = screen.getByRole("button", { name: /Composite Sandbox/i });
    await act(async () => {
      fireEvent.click(sandboxTab);
    });
    expect(screen.getByTestId("composite-stress-sandbox")).toBeDefined();
    expect(screen.getByTestId("sandbox-modal-scroll")).toBeDefined();
    expect(screen.getByTestId("sandbox-nested-overlays")).toBeDefined();
    expect(screen.getByTestId("sandbox-glass-stage")).toBeDefined();
    expect(screen.getByTestId("sandbox-form-validation")).toBeDefined();
  }, 15000);

  it("preserves exact G2 continuity, smooth pill curvature, and exact circle radius across regimes", () => {
    const squircle = createUnifiedG2Shape({ width: 280, height: 156, radius: 20 });
    const morph = createUnifiedG2Shape({ width: 260, height: 84, radius: 48 });
    const pill = createUnifiedG2Shape({ width: 380, height: 194, radius: 140 });
    const circle = createUnifiedG2Shape({ width: 112, height: 112, radius: 96 });

    expect(squircle.metrics.regime).toBe("G2 Squircle");
    expect(squircle.metrics.startCurvature).toBeLessThan(1e-12);
    expect(squircle.metrics.endCurvature).toBeLessThan(1e-12);
    expect(squircle.metrics.shoulderCurvatureDiff).toBeLessThan(1e-3);

    expect(morph.metrics.regime).toBe("G2 Morphing");
    expect(morph.metrics.startCurvature).toBeLessThan(1e-12);
    expect(morph.metrics.endCurvature).toBeGreaterThan(0);
    expect(morph.metrics.shoulderCurvatureDiff).toBeLessThan(1e-3);

    expect(pill.metrics.regime).toBe("G2 Pill");
    expect(pill.metrics.startCurvature).toBeLessThan(1e-12);
    expect(pill.metrics.shoulderCurvature1).toBeGreaterThan(0);
    expect(pill.metrics.endCurvature).toBeGreaterThan(0);
    expect(pill.metrics.shoulderCurvatureDiff).toBeLessThan(1e-3);

    // Every cubic in the 380x194 Large Pill must retain healthy non-collapsed handles (~1/3 of chord length)
    for (const cubic of pill.cubics) {
      const chord = Math.hypot(cubic[3][0] - cubic[0][0], cubic[3][1] - cubic[0][1]);
      const h1 = Math.hypot(cubic[1][0] - cubic[0][0], cubic[1][1] - cubic[0][1]);
      const h2 = Math.hypot(cubic[3][0] - cubic[2][0], cubic[3][1] - cubic[2][1]);
      expect(h1 / chord).toBeGreaterThan(0.2);
      expect(h2 / chord).toBeGreaterThan(0.2);
    }

    expect(circle.metrics.regime).toBe("G2 Circle");
    expect(circle.metrics.shoulderCurvatureDiff).toBeLessThan(1e-4);
    for (const cubic of circle.cubics) {
      for (const pt of [cubic[0], cubic[3]]) {
        expect(Math.hypot(pt[0] - 56, pt[1] - 56)).toBeCloseTo(56, 3);
      }
    }

    const expectedTopology = "M L C C C C C C L C C C C C C L C C C C C C L C C C C C C Z";
    const commandSequence = (path: string) => path.match(/[MLCZ]/g)?.join(" ");
    expect(commandSequence(squircle.path)).toBe(expectedTopology);
    expect(commandSequence(morph.path)).toBe(expectedTopology);
    expect(commandSequence(pill.path)).toBe(expectedTopology);
    expect(commandSequence(circle.path)).toBe(expectedTopology);
  });

  it("renders UnifiedG2MorphShowcase and animates between G2 Pill and G2 Squircle presets", async () => {
    render(<UnifiedG2MorphShowcase />);

    expect(screen.getByTestId("unified-g2-morph-showcase")).toBeDefined();
    expect(screen.getByTestId("unified-g2-regime").textContent).toBe("G2 Pill");

    const liveBox = screen.getByTestId("unified-g2-live-box");
    expect(liveBox.style.width).toBe("240px");
    expect(liveBox.style.height).toBe("52px");

    const squircleButton = screen.getByText("G2 Squircle (Card)");
    await act(async () => {
      fireEvent.click(squircleButton);
    });

    expect(screen.getByTestId("unified-g2-regime").textContent).toBe("G2 Squircle");
    expect(liveBox.style.width).toBe("280px");
    expect(liveBox.style.height).toBe("156px");
  });

  it("defaults Button to mild (dynamicPress={false}) while keeping no-hover and full dynamicPress opt-in", async () => {
    const { Button } = await import("@groundui/react");
    const { buttonVariants } = await import("@groundui/styles");

    expect(buttonVariants()).not.toContain("button--dynamic-press");
    expect(buttonVariants({ dynamicPress: "no-hover" })).toContain("button--dynamic-press");
    expect(buttonVariants({ dynamicPress: false })).not.toContain("button--dynamic-press");

    render(
      <div>
        <Button>mild</Button>
        <Button dynamicPress>dynamic press</Button>
        <Button dynamicPress="no-hover">dynamic press no hover</Button>
      </div>,
    );

    const mildBtn = screen.getByRole("button", { name: "mild" });
    const standardBtn = screen.getByRole("button", { name: "dynamic press" });
    const noHoverBtn = screen.getByRole("button", { name: "dynamic press no hover" });
    expect(mildBtn.className).not.toContain("button--dynamic-press");
    expect(standardBtn.className).toContain("button--dynamic-press");
    expect(noHoverBtn.className).toContain("button--dynamic-press");

    await act(async () => {
      fireEvent.pointerEnter(standardBtn);
      fireEvent.mouseEnter(standardBtn);
      fireEvent.pointerEnter(noHoverBtn);
      fireEvent.mouseEnter(noHoverBtn);
    });
    expect(noHoverBtn.style.transform).toBe("none");
  });

  it("supports spring motion for Accordion, Toast, Tabs indicator, NumberField +/- buttons, Modal (scale & trigger), AlertDialog (scale & trigger), and Drawer", async () => {
    const {
      Accordion,
      AlertDialog,
      Drawer,
      GROUNDUI_MOTION_TOKENS,
      Modal,
      NumberField,
      Tabs,
      Button,
    } = await import("@groundui/react");

    expect(GROUNDUI_MOTION_TOKENS.spring.accordion.open).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.spring.toast.enterHeight).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.spring.toast.enterWidth).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.toast.enterWidthDelayMs).toBeGreaterThan(0);
    expect(GROUNDUI_MOTION_TOKENS.spring.tabsIndicator).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.spring.modal.scaleEnter).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.spring.modal.triggerEnterHeight).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.spring.modal.triggerEnterWidth).toBeDefined();
    expect(GROUNDUI_MOTION_TOKENS.modal.triggerWidthDelayMs).toBeGreaterThan(0);
    expect(GROUNDUI_MOTION_TOKENS.spring.drawer.open).toBeDefined();

    await act(async () => {
      render(
        <div>
          <Tabs defaultSelectedKey="one">
            <Tabs.List aria-label="Motion tabs">
              <Tabs.Tab id="one">
                Tab One
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="two">
                Tab Two
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>

          <NumberField aria-label="Quantity" defaultValue={2}>
            <NumberField.Group>
              <NumberField.DecrementButton />
              <NumberField.Input />
              <NumberField.IncrementButton />
            </NumberField.Group>
          </NumberField>

          <Accordion allowsMultipleExpanded>
            <Accordion.Item id="item-1">
              <Accordion.Heading>
                <Accordion.Trigger>
                  Accordion Item 1
                  <Accordion.Indicator />
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body>Accordion content</Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>

          <Modal>
            <Button>Open Scale Modal</Button>
            <Modal.Backdrop variant="blur">
              <Modal.Container>
                <Modal.Dialog animation="scale">
                  <Modal.Header>
                    <Modal.Heading>Scale Modal</Modal.Heading>
                  </Modal.Header>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>

          <Modal>
            <Button>Open Trigger Modal</Button>
            <Modal.Backdrop variant="opaque">
              <Modal.Container>
                <Modal.Dialog animation="trigger">
                  <Modal.Header>
                    <Modal.Heading>Trigger Modal</Modal.Heading>
                  </Modal.Header>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>

          <AlertDialog animation="scale">
            <AlertDialog.Trigger>
              <Button>Open Scale AlertDialog</Button>
            </AlertDialog.Trigger>
            <AlertDialog.Backdrop variant="blur">
              <AlertDialog.Container>
                <AlertDialog.Dialog>
                  <AlertDialog.Header>
                    <AlertDialog.Heading>Scale AlertDialog</AlertDialog.Heading>
                  </AlertDialog.Header>
                </AlertDialog.Dialog>
              </AlertDialog.Container>
            </AlertDialog.Backdrop>
          </AlertDialog>

          <AlertDialog animation="trigger">
            <AlertDialog.Trigger>
              <Button>Open Trigger AlertDialog</Button>
            </AlertDialog.Trigger>
            <AlertDialog.Backdrop variant="opaque">
              <AlertDialog.Container>
                <AlertDialog.Dialog>
                  <AlertDialog.Header>
                    <AlertDialog.Heading>Trigger AlertDialog</AlertDialog.Heading>
                  </AlertDialog.Header>
                </AlertDialog.Dialog>
              </AlertDialog.Container>
            </AlertDialog.Backdrop>
          </AlertDialog>

          <Drawer>
            <Button>Open Spring Drawer</Button>
            <Drawer.Backdrop variant="blur">
              <Drawer.Content placement="bottom">
                <Drawer.Dialog>
                  <Drawer.Header>
                    <Drawer.Heading>Spring Drawer</Drawer.Heading>
                  </Drawer.Header>
                </Drawer.Dialog>
              </Drawer.Content>
            </Drawer.Backdrop>
          </Drawer>
        </div>,
      );
    });

    const tabList = screen.getByRole("tablist", { name: "Motion tabs" });
    expect(tabList.getAttribute("data-dynamic-press")).toBeNull();

    const numberGroup = document.querySelector(".number-field__group");
    const incBtn = document.querySelector(".number-field__increment-button");
    const decBtn = document.querySelector(".number-field__decrement-button");
    expect(numberGroup?.getAttribute("data-dynamic-press")).toBeNull();
    expect(incBtn?.getAttribute("data-dynamic-press")).toBeNull();
    expect(decBtn?.getAttribute("data-dynamic-press")).toBeNull();
  });

  it("defaults Modal.Dialog and AlertDialog.Dialog to glass-surface without mutating document overflow on open, and applies secondary popup variant to secondary triggers", async () => {
    const {
      AlertDialog,
      Button,
      Dropdown,
      ListBox,
      Modal,
      Popover,
      Select,
    } = await import("@groundui/react");
    const { modalVariants, alertDialogVariants, selectVariants } = await import("@groundui/styles");

    expect(modalVariants().dialog()).toContain("glass-surface");
    expect(alertDialogVariants().dialog()).toContain("glass-surface");
    expect(selectVariants({ variant: "secondary" }).popover()).toContain("select__popover--secondary");

    await act(async () => {
      render(
        <div>
          <Modal defaultOpen>
            <Button variant="secondary">Modal Trigger</Button>
            <Modal.Backdrop variant="blur">
              <Modal.Container>
                <Modal.Dialog aria-label="Default glass modal">
                  <Modal.Header>
                    <Modal.Heading>Default Glass Modal</Modal.Heading>
                  </Modal.Header>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>

          <AlertDialog defaultOpen>
            <AlertDialog.Trigger>
              <Button variant="secondary">Alert Trigger</Button>
            </AlertDialog.Trigger>
            <AlertDialog.Backdrop variant="blur">
              <AlertDialog.Container>
                <AlertDialog.Dialog aria-label="Default glass alert">
                  <AlertDialog.Header>
                    <AlertDialog.Heading>Default Glass Alert</AlertDialog.Heading>
                  </AlertDialog.Header>
                </AlertDialog.Dialog>
              </AlertDialog.Container>
            </AlertDialog.Backdrop>
          </AlertDialog>

          <Select aria-label="Secondary select" variant="secondary" defaultOpen>
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="a" textValue="A">A</ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

          <Dropdown defaultOpen>
            <Button variant="secondary">Secondary Dropdown Trigger</Button>
            <Dropdown.Popover>
              <Dropdown.Menu aria-label="Secondary menu">
                <Dropdown.Item id="one" textValue="One">One</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>

          <Popover defaultOpen>
            <Button variant="secondary">Secondary Popover Trigger</Button>
            <Popover.Content>
              <Popover.Dialog aria-label="Secondary popover">Body</Popover.Dialog>
            </Popover.Content>
          </Popover>
        </div>,
      );
    });

    // Opening a modal does not hide the document scrollbar or add padding-right
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.documentElement.style.paddingRight).toBe("");

    // Modal.Dialog and AlertDialog.Dialog have glass-surface and glass-outline by default
    const modalDialog = document.querySelector('[data-slot="modal-dialog"]');
    const alertDialog = document.querySelector('[data-slot="alert-dialog-dialog"]');
    expect(modalDialog?.className).toContain("glass-surface");
    expect(modalDialog?.querySelector('[data-slot="glass-outline"]')).not.toBeNull();
    expect(alertDialog?.className).toContain("glass-surface");
    expect(alertDialog?.querySelector('[data-slot="glass-outline"]')).not.toBeNull();

    // Secondary popups carry data-trigger-variant="secondary"
    const selectPopover = document.querySelector('[data-slot="select-popover"]');
    const dropdownPopover = document.querySelector('[data-slot="dropdown-popover"]');
    const popoverSurface = document.querySelector(".popover");
    expect(selectPopover?.getAttribute("data-trigger-variant")).toBe("secondary");
    expect(selectPopover?.className).toContain("select__popover--secondary");
    expect(dropdownPopover?.getAttribute("data-trigger-variant")).toBe("secondary");
    expect(popoverSurface?.getAttribute("data-trigger-variant")).toBe("secondary");
  });

  it.each(["none", "scale", "trigger"] as const)("renders an opaque modal surface with %s animation independently of the backdrop", async (animation) => {
    const { Button, Modal } = await import("@groundui/react");
    let view: ReturnType<typeof render> | undefined;
    await act(async () => {
      view = render(
        <Modal animation={animation} defaultOpen>
          <Button>Open</Button>
          <Modal.Backdrop variant="transparent">
            <Modal.Container>
              <Modal.Dialog surface="opaque" aria-label="Opaque surface">
                <Modal.Heading>Opaque surface</Modal.Heading>
              </Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </Modal>,
      );
    });
    const dialog = document.querySelector<HTMLElement>('[data-slot="modal-dialog"]')!;
    expect(dialog.dataset.surface).toBe("opaque");
    expect(dialog.classList.contains("glass-surface")).toBe(false);
    expect(dialog.querySelector('[data-slot="glass-outline"]')).toBeNull();
    expect(document.querySelector('[data-slot="modal-backdrop"]')?.className).toContain("modal__backdrop--transparent");
    view?.unmount();
  });

  it("selects swatch check colors using OKLCH lightness across RGB and HSL colors", async () => {
    const { ColorSwatchPicker } = await import("@groundui/react");
    render(
      <ColorSwatchPicker aria-label="Contrast samples">
        {["#ff0000", "#0000ff", "hsl(60, 100%, 50%)"].map((color) => (
          <ColorSwatchPicker.Item key={color} color={color}>
            <ColorSwatchPicker.Swatch />
            <ColorSwatchPicker.Indicator />
          </ColorSwatchPicker.Item>
        ))}
      </ColorSwatchPicker>,
    );
    const indicators = document.querySelectorAll('[data-slot="color-swatch-picker-indicator"]');
    expect(indicators[0].getAttribute("data-light-color")).toBeNull();
    expect(indicators[1].getAttribute("data-light-color")).toBeNull();
    expect(indicators[2].getAttribute("data-light-color")).toBe("true");
  });

  it("keeps Modal.Dialog popup styles identical between trigger and scale animations on transparent backdrop without leaking trigger box-shadow: none", async () => {
    const { Button, Modal } = await import("@groundui/react");

    await act(async () => {
      render(
        <div>
          <Modal animation="scale" defaultOpen>
            <Button variant="secondary" style={{ boxShadow: "none" }}>Scale Transparent</Button>
            <Modal.Backdrop variant="transparent">
              <Modal.Container>
                <Modal.Dialog aria-label="Scale transparent modal">
                  <Modal.Header><Modal.Heading>Scale</Modal.Heading></Modal.Header>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>
          <Modal animation="trigger" defaultOpen>
            <Button variant="secondary" style={{ boxShadow: "none" }}>Trigger Transparent</Button>
            <Modal.Backdrop variant="transparent">
              <Modal.Container>
                <Modal.Dialog aria-label="Trigger transparent modal">
                  <Modal.Header><Modal.Heading>Trigger</Modal.Heading></Modal.Header>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>
        </div>,
      );
    });

    const scaleDialog = document.querySelector<HTMLElement>('[aria-label="Scale transparent modal"]')!;
    const triggerDialog = document.querySelector<HTMLElement>('[aria-label="Trigger transparent modal"]')!;
    expect(scaleDialog).not.toBeNull();
    expect(triggerDialog).not.toBeNull();
    expect(scaleDialog.className).toBe(triggerDialog.className);
    expect(triggerDialog.style.boxShadow).toBe("");
  });

  it("animates Modal trigger mode from the trigger button with staggered height-then-width springs while preserving outline and shadow", async () => {
    // Motion captures the real RAF scheduler on import. Freeze its clock while
    // checking frame-zero geometry so async act does not advance the spring.
    const clockSpy = vi.spyOn(performance, "now").mockReturnValue(performance.now());
    const { Button, GROUNDUI_MOTION_TOKENS, Modal } = await import("@groundui/react");
    const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.dataset.slot === "button") {
        return new DOMRect(120, 260, 110, 36);
      }
      if (this.dataset.slot === "modal-dialog") {
        return new DOMRect(300, 180, 440, 280);
      }
      return new DOMRect(0, 0, 0, 0);
    });

    try {
      await act(async () => {
        render(
          <Modal animation="trigger">
            <Button variant="secondary" style={{ boxShadow: "none" }}>Open Staggered Trigger</Button>
            <Modal.Backdrop variant="transparent">
              <Modal.Container>
                <Modal.Dialog aria-label="Staggered trigger modal">
                  <Modal.Header><Modal.Heading>Staggered</Modal.Heading></Modal.Header>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>,
        );
      });

      const triggerBtn = screen.getByRole("button", { name: "Open Staggered Trigger" });
      await act(async () => {
        fireEvent.click(triggerBtn);
      });

      const dialog = document.querySelector<HTMLElement>('[aria-label="Staggered trigger modal"]')!;
      const outline = dialog.querySelector<HTMLElement>('[data-slot="glass-outline"]')!;
      const viewport = dialog.querySelector<HTMLElement>('[data-slot="modal-trigger-viewport"]')!;
      expect(dialog).not.toBeNull();
      expect(outline).not.toBeNull();
      expect(viewport).not.toBeNull();

      // Starts at exact trigger button size (110x36) and position (120, 260 via translate3d(-180px, 80px, 0px))
      expect(dialog.dataset.motionPhase).toBe("entering");
      expect(dialog.style.width).toBe("110px");
      expect(dialog.style.height).toBe("36px");
      expect(dialog.style.transform).toBe("translate3d(-180px, 80px, 0px)");

      // Outline and shadow are never stripped or clipped on the dialog host, and host opacity stays unset so ::before backdrop-filter remains active
      expect(dialog.style.boxShadow).toBe("");
      expect(dialog.style.clipPath).toBe("");
      expect(dialog.style.overflow).toBe("visible");
      expect(dialog.style.opacity).toBe("");
      expect(outline.style.opacity).toBe("");
      expect(viewport.style.clipPath).toBe("var(--shape-clip-path, none)");

      // Width spring is delayed relative to height spring
      expect(GROUNDUI_MOTION_TOKENS.modal.triggerWidthDelayMs).toBeGreaterThan(0);
      await act(async () => {
        vi.advanceTimersByTime(GROUNDUI_MOTION_TOKENS.modal.triggerWidthDelayMs - 5);
      });
      expect(dialog.style.width).toBe("110px");
    } finally {
      rectSpy.mockRestore();
      clockSpy.mockRestore();
    }
  });

  it("shares glass filters and tint across surfaces and fields while preserving backdrop brightness compensation", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const surfaceCss = fs.readFileSync(
      path.resolve(process.cwd(), "../vendor/groundui/packages/styles/components/surface.css"),
      "utf8",
    );

    expect(surfaceCss).toContain(".modal__backdrop--opaque");
    expect(surfaceCss).toContain(".modal__backdrop--blur");
    const glassRule = surfaceCss.match(/^\.glass-surface,\s*\.glass-field\s*\{([^}]+)\}/m)?.[1];
    expect(glassRule).toContain("--glass-saturation: 100%;");
    expect(glassRule).toContain("--glass-contrast: 60%;");
    expect(glassRule).toContain("--glass-blur: 6px;");
    expect(glassRule).toContain("--glass-tint-strength: 70%;");
    expect(surfaceCss).toContain("--glass-brightness: 115%;");
    expect(surfaceCss).toContain("--glass-brightness: 70%;");
    expect(surfaceCss).toContain(
      "--glass-backdrop: blur(var(--glass-blur)) brightness(200%) saturate(var(--glass-saturation)) brightness(var(--glass-brightness)) contrast(var(--glass-contrast));",
    );
    expect(surfaceCss).toContain(
      "--glass-backdrop: blur(var(--glass-blur)) brightness(250%) saturate(var(--glass-saturation)) brightness(var(--glass-brightness)) contrast(var(--glass-contrast));",
    );
  });
});

