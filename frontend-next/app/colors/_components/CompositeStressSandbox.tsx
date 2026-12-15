"use client";

import { useState } from "react";
import { getLocalTimeZone, Time, today } from "@internationalized/date";
import {
  Alert,
  AlertDialog,
  Autocomplete,
  Avatar,
  Badge,
  Button,
  Calendar,
  Card,
  Checkbox,
  CheckboxGroup,
  Chip,
  Code,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  DateField,
  DatePicker,
  DateRangePicker,
  Description,
  Dropdown,
  ErrorMessage,
  FieldError,
  Fieldset,
  Form,
  Input,
  InputGroup,
  InputOTP,
  Label,
  ListBox,
  Modal,
  NumberField,
  Popover,
  Radio,
  RadioGroup,
  RangeCalendar,
  SearchField,
  Select,
  Separator,
  Slider,
  Surface,
  Switch,
  SwitchGroup,
  Tabs,
  Tag,
  TagGroup,
  TextArea,
  TextField,
  TimeField,
  Toast,
  Toolbar,
  parseColor,
} from "@groundui/react";
import {
  CheckCircle2,
  FlaskConical,
  Layers,
  LayoutGrid,
  Sparkles,
  Wand2,
} from "lucide-react";

const FIELD_VARIANTS = ["primary", "secondary", "ghost", "glass", "liquid-glass"] as const;
const BACKDROPS = ["blur", "opaque", "transparent"] as const;
const ANIMATIONS = ["scale", "trigger", "none"] as const;

const TEAM_MEMBERS = [
  { id: "minji", name: "Minji Kim · Design Lead" },
  { id: "junho", name: "Junho Park · Motion Engineer" },
  { id: "sora", name: "Sora Lee · Geometry Researcher" },
  { id: "dohyun", name: "Dohyun Choi · Frontend Architect" },
];

const TIMEZONES = [
  { id: "Asia/Seoul", name: "Asia/Seoul (UTC+09:00)" },
  { id: "America/New_York", name: "America/New_York (UTC-05:00)" },
  { id: "Europe/London", name: "Europe/London (UTC+00:00)" },
  { id: "Asia/Tokyo", name: "Asia/Tokyo (UTC+09:00)" },
  { id: "UTC", name: "UTC (Coordinated Universal Time)" },
];

function CalendarPopupContent({ label }: { label: string }) {
  return (
    <Calendar aria-label={label}>
      <Calendar.Header>
        <Calendar.YearPickerTrigger>
          <Calendar.YearPickerTriggerHeading />
          <Calendar.YearPickerTriggerIndicator />
        </Calendar.YearPickerTrigger>
        <Calendar.NavButton slot="previous" />
        <Calendar.NavButton slot="next" />
      </Calendar.Header>
      <Calendar.Grid>
        <Calendar.GridHeader>
          {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
        </Calendar.GridHeader>
        <Calendar.GridBody>
          {(date) => <Calendar.Cell date={date} />}
        </Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.YearPickerGrid>
        <Calendar.YearPickerGridBody>
          {({ year }) => <Calendar.YearPickerCell year={year} />}
        </Calendar.YearPickerGridBody>
      </Calendar.YearPickerGrid>
    </Calendar>
  );
}

function RangeCalendarPopupContent({ label }: { label: string }) {
  return (
    <RangeCalendar aria-label={label}>
      <RangeCalendar.Header>
        <RangeCalendar.YearPickerTrigger>
          <RangeCalendar.YearPickerTriggerHeading />
          <RangeCalendar.YearPickerTriggerIndicator />
        </RangeCalendar.YearPickerTrigger>
        <RangeCalendar.NavButton slot="previous" />
        <RangeCalendar.NavButton slot="next" />
      </RangeCalendar.Header>
      <RangeCalendar.Grid>
        <RangeCalendar.GridHeader>
          {(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}
        </RangeCalendar.GridHeader>
        <RangeCalendar.GridBody>
          {(date) => <RangeCalendar.Cell date={date} />}
        </RangeCalendar.GridBody>
      </RangeCalendar.Grid>
      <RangeCalendar.YearPickerGrid>
        <RangeCalendar.YearPickerGridBody>
          {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
        </RangeCalendar.YearPickerGridBody>
      </RangeCalendar.YearPickerGrid>
    </RangeCalendar>
  );
}

export function CompositeStressSandbox() {
  // 1. Modal + Scroll-linked Droplets state
  const [modalAnimation, setModalAnimation] = useState<(typeof ANIMATIONS)[number]>("trigger");
  const [modalBackdrop, setModalBackdrop] = useState<(typeof BACKDROPS)[number]>("blur");
  const [modalFieldVariant, setModalFieldVariant] = useState<(typeof FIELD_VARIANTS)[number]>("secondary");
  const [modalAssignee, setModalAssignee] = useState<string | null>("minji");
  const [modalTimezone, setModalTimezone] = useState<string | null>("Asia/Seoul");
  const [modalDate, setModalDate] = useState(today(getLocalTimeZone()));

  // 2. Nested Overlay Chain state
  const [nestedStepLog, setNestedStepLog] = useState<string[]>([
    "Ready: Open the outer modal to test nested Popover -> Dropdown/Select -> AlertDialog chain.",
  ]);

  // 3. Glass vs Liquid-Glass Comparison state
  const [glassTab, setGlassTab] = useState("inspector");
  const [liquidTab, setLiquidTab] = useState("inspector");
  const [glassSelect, setGlassSelect] = useState<string | null>("minji");
  const [liquidSelect, setLiquidSelect] = useState<string | null>("sora");

  // 4. End-to-End Form Validation Workbench state
  const [formVariant, setFormVariant] = useState<(typeof FIELD_VARIANTS)[number]>("secondary");
  const [forceInvalid, setForceInvalid] = useState(false);
  const [forceDisabled, setForceDisabled] = useState(false);
  const [projectName, setProjectName] = useState("GroundUI UI Kit v3.2");
  const [projectOwner, setProjectOwner] = useState<string | null>("minji");
  const [projectTz, setProjectTz] = useState<string | null>("Asia/Seoul");
  const [projectPriority, setProjectPriority] = useState("high");
  const [projectChannels, setProjectChannels] = useState<string[]>(["email", "push"]);
  const [projectFlags, setProjectFlags] = useState<string[]>(["g2-shape", "droplet-motion"]);
  const [projectTags, setProjectTags] = useState<string[]>(["design-system", "glass"]);
  const [projectColor, setProjectColor] = useState(parseColor("#f97316"));
  const [projectWeight, setProjectWeight] = useState(75);
  const [projectQuota, setProjectQuota] = useState(5);
  const [projectStartTime, setProjectStartTime] = useState(new Time(10, 0));
  const [projectRange, setProjectRange] = useState(() => {
    const start = today(getLocalTimeZone());
    return { start, end: start.add({ days: 5 }) };
  });

  const appendNestedLog = (entry: string) => {
    setNestedStepLog((prev) => [entry, ...prev.slice(0, 5)]);
  };

  return (
    <div className="divide-y divide-separator" data-testid="composite-stress-sandbox">
      {/* Header Banner */}
      <header className="pb-6">
        <div className="flex items-center gap-2 text-primary">
          <FlaskConical className="size-4" />
          <span className="text-xs font-semibold uppercase tracking-wide">
            Composite Stress-Test Sandbox
          </span>
        </div>
        <h2 className="mt-2 text-2xl font-bold text-foreground">
          Multi-Component Integration &amp; Overlay Stress Lab
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Test real-world component compositions: scroll-linked droplet popups inside modals,
          multi-depth nested overlay focus chains, side-by-side Adaptive Glass vs Liquid-Glass
          surfaces, and full form state validation.
        </p>
      </header>

      <div className="grid items-start divide-y divide-separator xl:grid-cols-2 xl:divide-x xl:divide-y-0">
        {/* Scenario 1: Modal Scroll-Linked Droplets */}
        <article
          data-testid="sandbox-modal-scroll"
          className="space-y-4 py-6 xl:pr-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">
                  1. Modal Scroll-Linked Droplet Popovers
                </h3>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted">
                Popovers inside <Code>data-overlay-scroll-content</Code> portal into the scroll
                container so scrolling the modal body natively tracks and clips open popups with
                zero JS repositioning jitter.
              </p>
            </div>
            <Chip size="sm" variant="soft" color="accent">
              <Chip.Label>Portal + Scroll</Chip.Label>
            </Chip>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="self-center text-xs font-medium text-muted">Animation:</span>
            {ANIMATIONS.map((mode) => (
              <Button
                key={mode}
                size="sm"
                variant={modalAnimation === mode ? "primary" : "secondary"}
                onPress={() => setModalAnimation(mode)}
              >
                {mode}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="self-center text-xs font-medium text-muted">Backdrop:</span>
            {BACKDROPS.map((bd) => (
              <Button
                key={bd}
                size="sm"
                variant={modalBackdrop === bd ? "primary" : "secondary"}
                onPress={() => setModalBackdrop(bd)}
              >
                {bd}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="self-center text-xs font-medium text-muted">Field Variant:</span>
            {FIELD_VARIANTS.map((fv) => (
              <Button
                key={fv}
                size="sm"
                variant={modalFieldVariant === fv ? "primary" : "secondary"}
                onPress={() => setModalFieldVariant(fv)}
              >
                {fv}
              </Button>
            ))}
          </div>

          <div className="pt-2">
            <Modal animation={modalAnimation}>
              <Button variant="primary">
                Launch Scroll-Linked Workspace Modal ({modalAnimation} · {modalBackdrop})
              </Button>
              <Modal.Backdrop variant={modalBackdrop}>
                <Modal.Container>
                  <Modal.Dialog aria-label="Scroll-linked workspace modal">
                    <Modal.Header>
                      <Modal.Heading>
                        Event &amp; Schedule Inspector ({modalFieldVariant})
                      </Modal.Heading>
                    </Modal.Header>
                    <Modal.Body>
                      <p className="text-xs text-muted">
                        Open any Select, Autocomplete, or DatePicker below and scroll this modal
                        viewport while the popup stays open.
                      </p>
                      <div
                        className="mt-3 h-72 overflow-y-auto shape-squircle shape-radius-control-md border border-separator/60 p-3"
                        aria-label="Scrollable modal body"
                      >
                        <div className="relative space-y-4" data-overlay-scroll-content="">
                          <Select
                            aria-label="Assignee select"
                            variant={modalFieldVariant}
                            selectedKey={modalAssignee}
                            onSelectionChange={(k) => setModalAssignee(k == null ? null : String(k))}
                            fullWidth
                          >
                            <Label>Assignee (Select Droplet)</Label>
                            <Select.Trigger>
                              <Select.Value />
                              <Select.Indicator />
                            </Select.Trigger>
                            <Select.Popover>
                              <ListBox>
                                {TEAM_MEMBERS.map((m) => (
                                  <ListBox.Item key={m.id} id={m.id} textValue={m.name}>
                                    {m.name}
                                    <ListBox.ItemIndicator />
                                  </ListBox.Item>
                                ))}
                              </ListBox>
                            </Select.Popover>
                          </Select>

                          <Autocomplete
                            aria-label="Timezone autocomplete"
                            className="w-full"
                            placeholder="Select timezone"
                            selectionMode="single"
                            value={modalTimezone}
                            onChange={(k) => setModalTimezone(k == null ? null : String(k))}
                            variant={modalFieldVariant}
                          >
                            <Label>Timezone (Autocomplete Droplet)</Label>
                            <Autocomplete.Trigger>
                              <Autocomplete.Value />
                              <Autocomplete.ClearButton />
                              <Autocomplete.Indicator />
                            </Autocomplete.Trigger>
                            <Autocomplete.Popover>
                              <Autocomplete.Filter
                                filter={(text, q) =>
                                  text.toLowerCase().includes(q.trim().toLowerCase())
                                }
                              >
                                <SearchField aria-label="Filter timezone" dynamicPress={false}>
                                  <SearchField.Group>
                                    <SearchField.SearchIcon />
                                    <SearchField.Input placeholder="Search timezone..." />
                                    <SearchField.ClearButton />
                                  </SearchField.Group>
                                </SearchField>
                                <ListBox aria-label="Timezones">
                                  {TIMEZONES.map((tz) => (
                                    <ListBox.Item key={tz.id} id={tz.id} textValue={tz.name}>
                                      {tz.name}
                                      <ListBox.ItemIndicator />
                                    </ListBox.Item>
                                  ))}
                                </ListBox>
                              </Autocomplete.Filter>
                            </Autocomplete.Popover>
                          </Autocomplete>

                          <DatePicker
                            aria-label="Target date"
                            value={modalDate}
                            onChange={(v) => v && setModalDate(v)}
                            variant={modalFieldVariant}
                          >
                            <Label>Target Date (DatePicker Droplet)</Label>
                            <DateField.Group fullWidth variant={modalFieldVariant}>
                              <DateField.Input>
                                {(segment) => <DateField.Segment segment={segment} />}
                              </DateField.Input>
                              <DateField.Suffix>
                                <DatePicker.Trigger aria-label="Open modal calendar">
                                  <DatePicker.TriggerIndicator />
                                </DatePicker.Trigger>
                              </DateField.Suffix>
                            </DateField.Group>
                            <DatePicker.Popover>
                              <CalendarPopupContent label="Modal target date" />
                            </DatePicker.Popover>
                          </DatePicker>

                          {Array.from({ length: 8 }, (_, idx) => (
                            <div
                              key={idx}
                              className="shape-pill bg-surface-secondary/70 px-3 py-2 text-xs text-muted"
                            >
                              Scroll spacer block #{idx + 1} — keep scrolling while a popup is open
                            </div>
                          ))}
                        </div>
                      </div>
                    </Modal.Body>
                    <Modal.Footer>
                      <Button slot="close" variant="secondary">
                        Cancel
                      </Button>
                      <Button
                        slot="close"
                        variant="primary"
                        onPress={() =>
                          Toast.toast.success("Workspace updated", {
                            description: `${modalAssignee} · ${modalTimezone} · ${modalDate.toString()}`,
                          })
                        }
                      >
                        Save Schedule
                      </Button>
                    </Modal.Footer>
                  </Modal.Dialog>
                </Modal.Container>
              </Modal.Backdrop>
            </Modal>
          </div>
        </article>

        {/* Scenario 2: Nested Overlays & Focus Chain */}
        <article
          data-testid="sandbox-nested-overlays"
          className="space-y-4 py-6 xl:pl-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">
                  2. Nested Overlay Stack &amp; Focus Restoration Chain
                </h3>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted">
                Verify multi-level overlay stacking: <Code>Modal</Code> &rarr;{" "}
                <Code>Popover</Code> &rarr; <Code>Dropdown</Code> / <Code>Select</Code> &rarr;{" "}
                <Code>AlertDialog</Code>. Pressing <Code>Escape</Code> dismisses only the topmost
                layer.
              </p>
            </div>
            <Chip size="sm" variant="soft" color="warning">
              <Chip.Label>4-Layer Stack</Chip.Label>
            </Chip>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Modal animation="scale">
              <Button
                variant="secondary"
                onPress={() => appendNestedLog("1. Opened Layer 1: Root Glass Modal")}
              >
                Open Layer 1: Root Glass Modal
              </Button>
              <Modal.Backdrop variant="blur">
                <Modal.Container>
                  <Modal.Dialog aria-label="Layer 1 root modal">
                    <Modal.Header>
                      <Modal.Heading>Layer 1 · Root Glass Modal</Modal.Heading>
                    </Modal.Header>
                    <Modal.Body className="space-y-4">
                      <p className="text-xs text-muted">
                        Open Layer 2 (Popover) or Layer 3 (AlertDialog) directly from inside this
                        modal to test focus trapping and backdrop brightness compensation.
                      </p>

                      <div className="flex flex-wrap items-center gap-3">
                        <Popover>
                          <Button
                            size="sm"
                            variant="primary"
                            onPress={() => appendNestedLog("2. Opened Layer 2: Nested Popover")}
                          >
                            Open Layer 2: Popover
                          </Button>
                          <Popover.Content placement="bottom start">
                            <Popover.Dialog
                              aria-label="Layer 2 nested popover"
                              className="flex flex-col gap-3 max-w-xs"
                            >
                              <Popover.Heading className="text-sm font-semibold">
                                Layer 2 · Nested Droplet Popover
                              </Popover.Heading>
                              <p className="text-xs text-muted">
                                Now open Layer 3 (Dropdown or Select) from inside this Popover:
                              </p>
                              <Dropdown>
                                <Button size="sm" variant="secondary">
                                  Open Layer 3: Dropdown Menu
                                </Button>
                                <Dropdown.Popover>
                                  <Dropdown.Menu
                                    aria-label="Layer 3 actions"
                                    onAction={(key) => {
                                      appendNestedLog(`3. Selected Layer 3 Dropdown item: ${key}`);
                                      Toast.toast(`Nested action: ${key}`);
                                    }}
                                  >
                                    <Dropdown.Item id="inspect" textValue="Inspect G2 Curvature">
                                      Inspect G2 Curvature
                                    </Dropdown.Item>
                                    <Dropdown.Item id="clone" textValue="Clone Token Preset">
                                      Clone Token Preset
                                    </Dropdown.Item>
                                    <Dropdown.Item
                                      id="reset"
                                      textValue="Reset Surface"
                                      variant="danger"
                                    >
                                      Reset Surface
                                    </Dropdown.Item>
                                  </Dropdown.Menu>
                                </Dropdown.Popover>
                              </Dropdown>
                            </Popover.Dialog>
                          </Popover.Content>
                        </Popover>

                        <AlertDialog animation="trigger">
                          <AlertDialog.Trigger>
                            <Button
                              size="sm"
                              variant="danger-soft"
                              onPress={() =>
                                appendNestedLog("4. Opened Nested AlertDialog (trigger morph)")
                              }
                            >
                              Open Nested AlertDialog
                            </Button>
                          </AlertDialog.Trigger>
                          <AlertDialog.Backdrop variant="blur">
                            <AlertDialog.Container>
                              <AlertDialog.Dialog aria-label="Nested confirmation dialog">
                                <AlertDialog.Header>
                                  <AlertDialog.Icon status="danger" />
                                  <AlertDialog.Heading>
                                    Confirm Nested Destructive Action
                                  </AlertDialog.Heading>
                                </AlertDialog.Header>
                                <AlertDialog.Body>
                                  <p className="text-xs text-muted">
                                    This AlertDialog morphed from the trigger button inside the
                                    parent Modal.
                                  </p>
                                </AlertDialog.Body>
                                <AlertDialog.Footer>
                                  <Button slot="close" variant="secondary">
                                    Cancel
                                  </Button>
                                  <Button
                                    slot="close"
                                    variant="danger"
                                    onPress={() => {
                                      appendNestedLog("Confirmed nested AlertDialog action!");
                                      Toast.toast.danger("Nested confirmation executed");
                                    }}
                                  >
                                    Confirm
                                  </Button>
                                </AlertDialog.Footer>
                              </AlertDialog.Dialog>
                            </AlertDialog.Container>
                          </AlertDialog.Backdrop>
                        </AlertDialog>
                      </div>
                    </Modal.Body>
                    <Modal.Footer>
                      <Button slot="close" variant="secondary">
                        Close Root Modal
                      </Button>
                    </Modal.Footer>
                  </Modal.Dialog>
                </Modal.Container>
              </Modal.Backdrop>
            </Modal>
          </div>

          <div className="border-t border-separator/80 pt-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Interaction Stack Log
              </span>
              <button
                type="button"
                onClick={() => setNestedStepLog(["Log cleared."])}
                className="text-[11px] text-primary hover:underline"
              >
                Clear
              </button>
            </div>
            {nestedStepLog.map((item, index) => (
              <p key={index} className="text-xs font-mono text-foreground">
                {item}
              </p>
            ))}
          </div>
        </article>
      </div>

      {/* Scenario 3: Side-by-Side Adaptive Glass vs Liquid-Glass Stage */}
      <article
        data-testid="sandbox-glass-stage"
        className="space-y-4 py-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Wand2 className="size-4 text-primary" />
              <h3 className="text-base font-bold text-foreground">
                3. Adaptive Glass (<Code>glass</Code>) vs Liquid-Glass (<Code>liquid-glass</Code>)
                Live Stage
              </h3>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
              Compare specular outline highlights, backdrop blur saturation, and droplet popovers
              over a vivid multi-layered stage.
            </p>
          </div>
          <Badge.Anchor>
            <Avatar size="sm" color="accent">
              <Avatar.Fallback>G2</Avatar.Fallback>
            </Avatar>
            <Badge color="success" size="sm">
              2
            </Badge>
          </Badge.Anchor>
        </div>

        <div
          className="relative overflow-hidden shape-squircle shape-radius-surface border border-separator p-6"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 22%, rgba(249, 115, 22, 0.34), transparent 45%), radial-gradient(circle at 82% 28%, rgba(59, 130, 246, 0.34), transparent 48%), radial-gradient(circle at 52% 80%, rgba(168, 85, 247, 0.30), transparent 50%)",
          }}
        >
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Glass Column */}
            <Surface
              variant="glass"
              className="shape-squircle shape-radius-surface p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    variant=&quot;glass&quot;
                  </span>
                  <h4 className="text-base font-bold text-foreground">
                    Adaptive Glassmorphism
                  </h4>
                </div>
                <Chip size="sm" variant="soft" color="accent">
                  <Chip.Label>glass-surface</Chip.Label>
                </Chip>
              </div>

              <Tabs
                variant="glass"
                selectedKey={glassTab}
                onSelectionChange={(k) => setGlassTab(String(k))}
              >
                <Tabs.ListContainer>
                  <Tabs.List aria-label="Glass stage tabs">
                    <Tabs.Tab id="inspector">
                      Inspector
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="metrics">
                      Metrics
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="tokens">
                      Tokens
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>
              </Tabs>

              <Input
                aria-label="Glass stage input"
                variant="glass"
                placeholder="Glass input field..."
              />

              <Select
                aria-label="Glass stage select"
                variant="glass"
                selectedKey={glassSelect}
                onSelectionChange={(k) => setGlassSelect(k == null ? null : String(k))}
                fullWidth
              >
                <Label className="sr-only">Glass stage select</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {TEAM_MEMBERS.map((m) => (
                      <ListBox.Item key={m.id} id={m.id} textValue={m.name}>
                        {m.name}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>

              <div className="flex flex-wrap gap-2">
                <Button variant="glass" onPress={() => Toast.toast("Glass button pressed")}>
                  Glass Action
                </Button>
                <Button
                  variant="glass"
                  dynamicPress="mild"
                  onPress={() => Toast.toast("Glass mild press")}
                >
                  Mild Press
                </Button>
              </div>
            </Surface>

            {/* Liquid-Glass Column */}
            <Surface
              variant="liquid-glass"
              className="shape-squircle shape-radius-surface p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    variant=&quot;liquid-glass&quot;
                  </span>
                  <h4 className="text-base font-bold text-foreground">
                    Liquid Glass Surface
                  </h4>
                </div>
                <Chip size="sm" variant="soft" color="success">
                  <Chip.Label>liquid-glass-surface</Chip.Label>
                </Chip>
              </div>

              <Tabs
                variant="liquid-glass"
                selectedKey={liquidTab}
                onSelectionChange={(k) => setLiquidTab(String(k))}
              >
                <Tabs.ListContainer>
                  <Tabs.List aria-label="Liquid glass stage tabs">
                    <Tabs.Tab id="inspector">
                      Inspector
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="metrics">
                      Metrics
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="tokens">
                      Tokens
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>
              </Tabs>

              <Input
                aria-label="Liquid glass stage input"
                variant="liquid-glass"
                placeholder="Liquid-glass input field..."
              />

              <Select
                aria-label="Liquid glass stage select"
                variant="liquid-glass"
                selectedKey={liquidSelect}
                onSelectionChange={(k) => setLiquidSelect(k == null ? null : String(k))}
                fullWidth
              >
                <Label className="sr-only">Liquid glass stage select</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {TEAM_MEMBERS.map((m) => (
                      <ListBox.Item key={m.id} id={m.id} textValue={m.name}>
                        {m.name}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="liquid-glass"
                  onPress={() => Toast.toast("Liquid-glass button pressed")}
                >
                  Liquid-Glass Action
                </Button>
                <Button
                  variant="liquid-glass"
                  dynamicPress="mild"
                  onPress={() => Toast.toast("Liquid-glass mild press")}
                >
                  Mild Press
                </Button>
              </div>
            </Surface>
          </div>
        </div>
      </article>

      {/* Scenario 4: End-to-End Interactive Form & Validation Workbench */}
      <article
        data-testid="sandbox-form-validation"
        className="space-y-5 py-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <LayoutGrid className="size-4 text-primary" />
              <h3 className="text-base font-bold text-foreground">
                4. End-to-End Form &amp; All-Field Validation Workbench
              </h3>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
              Switch field variants or toggle <Code>isInvalid</Code> / <Code>isDisabled</Code> across
              every form control simultaneously to inspect alignment, focus rings, and validation
              feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FIELD_VARIANTS.map((v) => (
              <Button
                key={v}
                size="sm"
                variant={formVariant === v ? "primary" : "secondary"}
                onPress={() => setFormVariant(v)}
              >
                variant: {v}
              </Button>
            ))}
            <Button
              size="sm"
              variant={forceInvalid ? "danger" : "secondary"}
              onPress={() => setForceInvalid((prev) => !prev)}
            >
              isInvalid: {String(forceInvalid)}
            </Button>
            <Button
              size="sm"
              variant={forceDisabled ? "primary" : "secondary"}
              onPress={() => setForceDisabled((prev) => !prev)}
            >
              isDisabled: {String(forceDisabled)}
            </Button>
          </div>
        </div>

        <Form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            Toast.toast.success(`Submitted "${projectName}"`, {
              description: `Owner: ${projectOwner} · Priority: ${projectPriority} · Quota: ${projectQuota}`,
            });
          }}
        >
          <Fieldset>
            <Fieldset.Legend>Workspace Release Configuration</Fieldset.Legend>
            <Fieldset.Group className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {/* TextField + InputGroup */}
              <TextField
                fullWidth
                value={projectName}
                onChange={setProjectName}
                isRequired
                isInvalid={forceInvalid}
                isDisabled={forceDisabled}
                variant={formVariant}
              >
                <Label>Release Name</Label>
                <Description>Public package release title.</Description>
                <InputGroup fullWidth variant={formVariant}>
                  <InputGroup.Input placeholder="Enter release name" />
                </InputGroup>
                {forceInvalid && (
                  <FieldError>Release name must follow semantic naming.</FieldError>
                )}
              </TextField>

              {/* Select */}
              <Select
                aria-label="Project owner"
                variant={formVariant}
                selectedKey={projectOwner}
                onSelectionChange={(k) => setProjectOwner(k == null ? null : String(k))}
                isInvalid={forceInvalid}
                isDisabled={forceDisabled}
                fullWidth
              >
                <Label>Release Owner</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {TEAM_MEMBERS.map((m) => (
                      <ListBox.Item key={m.id} id={m.id} textValue={m.name}>
                        {m.name}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
                {forceInvalid && <ErrorMessage>Please assign an active release owner.</ErrorMessage>}
              </Select>

              <Autocomplete aria-label="Release timezone" className="w-full" variant={formVariant}
                selectionMode="single" value={projectTz}
                onChange={(key) => setProjectTz(key == null ? null : String(key))}
                isInvalid={forceInvalid} isDisabled={forceDisabled}>
                <Label>Rollout Timezone</Label>
                <Autocomplete.Trigger><Autocomplete.Value /><Autocomplete.ClearButton /><Autocomplete.Indicator /></Autocomplete.Trigger>
                <Autocomplete.Popover aria-label="Timezone choices">
                  <Autocomplete.Filter filter={(text, query) => text.toLowerCase().includes(query.trim().toLowerCase())}>
                    <SearchField aria-label="Filter timezones"><SearchField.Group><SearchField.SearchIcon /><SearchField.Input placeholder="Search timezone..." /><SearchField.ClearButton /></SearchField.Group></SearchField>
                    <ListBox aria-label="Timezones">
                      {TIMEZONES.map((tz) => <ListBox.Item key={tz.id} id={tz.id} textValue={tz.name}>{tz.name}<ListBox.ItemIndicator /></ListBox.Item>)}
                    </ListBox>
                  </Autocomplete.Filter>
                </Autocomplete.Popover>
              </Autocomplete>

              {/* DateRangePicker */}
              <DateRangePicker
                aria-label="Rollout window"
                value={projectRange}
                onChange={(v) => v && setProjectRange(v as typeof projectRange)}
                variant={formVariant}
                isInvalid={forceInvalid}
                isDisabled={forceDisabled}
              >
                <Label>Rollout Window</Label>
                <DateField.Group fullWidth variant={formVariant}>
                  <DateField.Input slot="start">
                    {(seg) => <DateField.Segment segment={seg} />}
                  </DateField.Input>
                  <DateRangePicker.RangeSeparator />
                  <DateField.Input slot="end">
                    {(seg) => <DateField.Segment segment={seg} />}
                  </DateField.Input>
                  <DateField.Suffix>
                    <DateRangePicker.Trigger aria-label="Open rollout range calendar">
                      <DateRangePicker.TriggerIndicator />
                    </DateRangePicker.Trigger>
                  </DateField.Suffix>
                </DateField.Group>
                <DateRangePicker.Popover>
                  <RangeCalendarPopupContent label="Rollout window calendar" />
                </DateRangePicker.Popover>
              </DateRangePicker>

              {/* TimeField */}
              <TimeField
                aria-label="Deployment cutoff time"
                value={projectStartTime}
                onChange={(v) => v && setProjectStartTime(v)}
                isInvalid={forceInvalid}
                isDisabled={forceDisabled}
              >
                <Label>Deployment Cutoff Time</Label>
                <TimeField.Group fullWidth variant={formVariant}>
                  <TimeField.Input>
                    {(seg) => <TimeField.Segment segment={seg} />}
                  </TimeField.Input>
                </TimeField.Group>
              </TimeField>

              {/* NumberField */}
              <NumberField
                aria-label="Concurrent rollout nodes"
                variant={formVariant}
                value={projectQuota}
                onChange={setProjectQuota}
                minValue={1}
                maxValue={32}
                isInvalid={forceInvalid}
                isDisabled={forceDisabled}
              >
                <Label>Concurrent Nodes</Label>
                <NumberField.Group>
                  <NumberField.DecrementButton />
                  <NumberField.Input />
                  <NumberField.IncrementButton />
                </NumberField.Group>
              </NumberField>

              {/* ColorPicker + ColorField */}
              <div className="space-y-2">
                <Label>Release Accent Color</Label>
                <div className="flex items-center gap-2">
                  <ColorPicker value={projectColor} onChange={setProjectColor}>
                    <ColorPicker.Trigger isDisabled={forceDisabled}>
                      <ColorSwatch color={projectColor.toString("css")} size="md" />
                      <Label className="text-xs font-mono">{projectColor.toString("hex")}</Label>
                    </ColorPicker.Trigger>
                    <ColorPicker.Popover className="gap-2 glass-surface">
                      <ColorSwatchPicker aria-label="Accent presets" size="sm">
                        {["#F97316", "#F43F5E", "#8B5CF6", "#3B82F6", "#10B981"].map((hex) => (
                          <ColorSwatchPicker.Item key={hex} color={hex}>
                            <ColorSwatchPicker.Swatch />
                            <ColorSwatchPicker.Indicator />
                          </ColorSwatchPicker.Item>
                        ))}
                      </ColorSwatchPicker>
                      <ColorSlider aria-label="Hue" channel="hue" colorSpace="hsb">
                        <ColorSlider.Output />
                        <ColorSlider.Track>
                          <ColorSlider.Thumb />
                        </ColorSlider.Track>
                      </ColorSlider>
                    </ColorPicker.Popover>
                  </ColorPicker>
                  <ColorField
                    aria-label="Release hex color"
                    value={projectColor}
                    onChange={(c) => c && setProjectColor(c)}
                    isDisabled={forceDisabled}
                    isInvalid={forceInvalid}
                  >
                    <ColorField.Group variant={formVariant}>
                      <ColorField.Input />
                    </ColorField.Group>
                  </ColorField>
                </div>
              </div>

              {/* Slider */}
              <div className="space-y-2">
                <Slider
                  aria-label="Canary rollout percentage"
                  minValue={0}
                  maxValue={100}
                  value={projectWeight}
                  onChange={(v) => setProjectWeight(Array.isArray(v) ? (v[0] ?? 0) : v)}
                  isDisabled={forceDisabled}
                >
                  <div className="flex justify-between text-xs">
                    <Label>Canary Traffic</Label>
                    <Slider.Output />
                  </div>
                  <Slider.Track>
                    <Slider.Fill />
                    <Slider.Thumb />
                  </Slider.Track>
                </Slider>
              </div>

              {/* InputOTP */}
              <div className="space-y-2">
                <Label>Release Approval PIN</Label>
                <InputOTP
                  aria-label="Approval PIN"
                  variant={formVariant}
                  maxLength={4}
                  isDisabled={forceDisabled}
                  isInvalid={forceInvalid}
                >
                  <InputOTP.Group>
                    {[0, 1, 2, 3].map((idx) => (
                      <InputOTP.Slot key={idx} index={idx} />
                    ))}
                  </InputOTP.Group>
                </InputOTP>
              </div>

              {/* RadioGroup */}
              <RadioGroup
                aria-label="Priority tier"
                value={projectPriority}
                onChange={setProjectPriority}
                isDisabled={forceDisabled}
                isInvalid={forceInvalid}
              >
                <Label>Priority Tier</Label>
                <div className="flex flex-wrap gap-3 pt-1">
                  {["low", "normal", "high", "urgent"].map((tier) => (
                    <Radio key={tier} aria-label={tier} value={tier}>
                      <Radio.Control>
                        <Radio.Indicator />
                      </Radio.Control>
                      <Radio.Content className="capitalize">{tier}</Radio.Content>
                    </Radio>
                  ))}
                </div>
              </RadioGroup>

              {/* CheckboxGroup */}
              <CheckboxGroup
                aria-label="Alert channels"
                value={projectChannels}
                onChange={setProjectChannels}
                isDisabled={forceDisabled}
                isInvalid={forceInvalid}
              >
                <Label>Notification Channels</Label>
                <div className="flex flex-wrap gap-3 pt-1">
                  {["email", "push", "webhook"].map((ch) => (
                    <Checkbox key={ch} aria-label={ch} value={ch}>
                      <Checkbox.Content className="flex items-center gap-2">
                        <Checkbox.Control>
                          <Checkbox.Indicator />
                        </Checkbox.Control>
                        <span className="capitalize">{ch}</span>
                      </Checkbox.Content>
                    </Checkbox>
                  ))}
                </div>
              </CheckboxGroup>

              {/* SwitchGroup */}
              <SwitchGroup
                orientation="horizontal"
                aria-label="Engine feature flags"
              >
                <Label>Active Runtime Engines</Label>
                <div className="flex flex-wrap gap-3 pt-1">
                  {[
                    { id: "g2-shape", label: "G2 Curvature" },
                    { id: "droplet-motion", label: "Droplet Physics" },
                  ].map((flag) => (
                    <Switch
                      key={flag.id}
                      aria-label={flag.label}
                      isSelected={projectFlags.includes(flag.id)}
                      isDisabled={forceDisabled}
                      onChange={(checked) =>
                        setProjectFlags((prev) =>
                          checked ? [...prev, flag.id] : prev.filter((item) => item !== flag.id),
                        )
                      }
                    >
                      <Switch.Content>
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                        <span className="text-xs">{flag.label}</span>
                      </Switch.Content>
                    </Switch>
                  ))}
                </div>
              </SwitchGroup>
            </Fieldset.Group>

            {/* TagGroup + TextArea */}
            <div className="grid gap-4 pt-2 md:grid-cols-2">
              <div>
                <TagGroup
                  aria-label="Release tags"
                  selectionMode="multiple"
                  selectedKeys={projectTags}
                  onSelectionChange={(keys) =>
                    setProjectTags(
                      keys === "all"
                        ? ["design-system", "glass", "spring", "a11y"]
                        : Array.from(keys, String),
                    )
                  }
                >
                  <Label>Release Tags</Label>
                  <TagGroup.List>
                    <Tag id="design-system">design-system</Tag>
                    <Tag id="glass">glass</Tag>
                    <Tag id="spring">spring</Tag>
                    <Tag id="a11y">a11y</Tag>
                  </TagGroup.List>
                </TagGroup>
              </div>

              <TextField
                fullWidth
                aria-label="Release notes"
                defaultValue="Unified Conformal Intrinsic Cesàro G2 shape runtime + adaptive glass & droplet physics."
                isDisabled={forceDisabled}
                isInvalid={forceInvalid}
              >
                <Label>Release Notes</Label>
                <TextArea
                  className="min-h-20 w-full"
                  variant={formVariant}
                  placeholder="Describe component changes..."
                />
              </TextField>
            </div>

            <Separator className="my-4" />

            <Fieldset.Actions className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-muted">
                <CheckCircle2 className="size-4 text-success" />
                <span>
                  Live state: <strong>{projectName}</strong> · Owner: <strong>{projectOwner}</strong>{" "}
                  · Canary: <strong>{projectWeight}%</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="reset"
                  variant="secondary"
                  isDisabled={forceDisabled}
                  onPress={() => {
                    setProjectName("GroundUI UI Kit v3.2");
                    setProjectWeight(75);
                    Toast.toast("Form reset to defaults");
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" variant="primary" isDisabled={forceDisabled}>
                  Validate &amp; Submit Release
                </Button>
              </div>
            </Fieldset.Actions>
          </Fieldset>
        </Form>
      </article>
    </div>
  );
}
