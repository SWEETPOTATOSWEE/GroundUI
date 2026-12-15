"use client";

import { useState, useMemo, type ReactNode } from "react";
import { OklchEditor } from "./OklchEditor";
import { fromColor, srgbHex, type OklchValue } from "./oklchDisplay";
import { HslColorArea } from "./HslColorArea";
import { getLocalTimeZone, Time, today } from "@internationalized/date";
import {
  Accordion,
  Alert,
  AlertDialog,
  Autocomplete,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  CalendarYearPicker,
  Card,
  Checkbox,
  CheckboxGroup,
  Chip,
  CloseButton,
  Code,
  ColorArea,
  ColorField,
  ColorInputGroup,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  DateField,
  DateInputGroup,
  DatePicker,
  DateRangePicker,
  Description,
  Disclosure,
  DisclosureGroup,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorMessage,
  FieldError,
  Fieldset,
  Form,
  Header,
  Heading,
  Input,
  InputGroup,
  InputOTP,
  Kbd,
  Label,
  Link,
  ListBox,
  Menu,
  Meter,
  Modal,
  NumberField,
  Pagination,
  Paragraph,
  Popover,
  ProgressBar,
  ProgressCircle,
  Prose,
  Radio,
  RadioGroup,
  RangeCalendar,
  ScrollShadow,
  SearchField,
  Select,
  Separator,
  Skeleton,
  Slider,
  Spinner,
  Surface,
  Switch,
  SwitchGroup,
  Table,
  Tabs,
  Tag,
  TagGroup,
  TextArea,
  TextField,
  TimeField,
  TimePicker,
  Toast,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Tooltip,
  Typography,
  parseColor,
} from "@groundui/react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FileText,
  Focus,
  Layers,
  Palette,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Terminal,
} from "lucide-react";
import { SwitchSizeShowcase } from "./SwitchSizeShowcase";
import { UnifiedG2MorphShowcase } from "./UnifiedG2MorphShowcase";

export type ComponentCategoryId =
  | "all"
  | "actions-surfaces"
  | "fields-selection"
  | "dates-colors"
  | "collections-data"
  | "overlays";

export interface ComponentCatalogItem {
  id: string;
  title: string;
  category: Exclude<ComponentCategoryId, "all">;
  exports: string[];
  subpathExports: string[];
  description: string;
}

export const GROUNDUI_COMPONENT_CATEGORIES: Array<{
  id: ComponentCategoryId;
  label: string;
}> = [
  { id: "all", label: "All Categories" },
  { id: "actions-surfaces", label: "Actions & Surfaces" },
  { id: "fields-selection", label: "Fields & Selection" },
  { id: "dates-colors", label: "Dates & Colors" },
  { id: "collections-data", label: "Collections & Data" },
  { id: "overlays", label: "Overlays & Dialogs" },
];

export const GROUNDUI_COMPONENT_CATALOG: ComponentCatalogItem[] = [
  {
    id: "button",
    title: "Button and ButtonGroup",
    category: "actions-surfaces",
    exports: ["Button", "ButtonGroup"],
    subpathExports: ["button", "button-group"],
    description: "Variants, sizes, hover fill, and dynamicPress modes.",
  },
  {
    id: "toggle-button",
    title: "ToggleButton and ToggleButtonGroup",
    category: "actions-surfaces",
    exports: ["ToggleButton", "ToggleButtonGroup"],
    subpathExports: ["toggle-button", "toggle-button-group"],
    description: "Single and grouped pressable selection buttons.",
  },
  {
    id: "feedback",
    title: "Alert and Toast",
    category: "actions-surfaces",
    exports: ["Alert", "Toast"],
    subpathExports: ["alert", "toast"],
    description: "Inline status alerts and spring-animated toast notifications.",
  },
  {
    id: "identity",
    title: "Avatar, AvatarGroup, Badge and Chip",
    category: "actions-surfaces",
    exports: ["Avatar", "AvatarGroup", "Badge", "Chip"],
    subpathExports: ["avatar", "avatar-group", "badge", "chip"],
    description: "Identity avatars, anchored badges, and status chips.",
  },
  {
    id: "surface",
    title: "Card, glass and liquid-glass Surface",
    category: "actions-surfaces",
    exports: ["Card", "Surface"],
    subpathExports: ["card", "surface"],
    description: "Adaptive glassmorphism (glass) and specular liquid-glass surfaces.",
  },
  {
    id: "accordion",
    title: "Accordion",
    category: "actions-surfaces",
    exports: ["Accordion"],
    subpathExports: ["accordion"],
    description: "Spring-animated collapsible accordion panels.",
  },
  {
    id: "disclosure",
    title: "Disclosure and DisclosureGroup",
    category: "actions-surfaces",
    exports: ["Disclosure", "DisclosureGroup"],
    subpathExports: ["disclosure", "disclosure-group"],
    description: "Standalone and grouped expandable disclosures.",
  },
  {
    id: "tabs",
    title: "Tabs",
    category: "actions-surfaces",
    exports: ["Tabs"],
    subpathExports: ["tabs"],
    description: "Physical spring selection indicator across primary, secondary, glass, and liquid-glass.",
  },
  {
    id: "tooltip",
    title: "Tooltip, Kbd and Separator",
    category: "actions-surfaces",
    exports: ["Tooltip", "Kbd", "Separator"],
    subpathExports: ["tooltip", "kbd", "separator"],
    description: "Multi-placement tooltips, keyboard shortcuts, and visual dividers.",
  },
  {
    id: "dropdown",
    title: "Dropdown and Menu",
    category: "actions-surfaces",
    exports: ["Dropdown", "Menu", "MenuItem", "MenuSection"],
    subpathExports: ["dropdown", "menu", "menu-item", "menu-section"],
    description: "Droplet-animated dropdown menu and standalone Menu / Menu.Section / Menu.Item.",
  },
  {
    id: "navigation",
    title: "Breadcrumbs and Link",
    category: "actions-surfaces",
    exports: ["Breadcrumbs", "Link"],
    subpathExports: ["breadcrumbs", "link"],
    description: "Hierarchical breadcrumb trails and interactive links.",
  },
  {
    id: "input",
    title: "Input, TextField, InputGroup and TextArea",
    category: "fields-selection",
    exports: ["Input", "TextField", "InputGroup", "TextArea", "Label"],
    subpathExports: ["input", "textfield", "input-group", "textarea", "label"],
    description: "Single-line, grouped prefix/suffix, and multiline text inputs.",
  },
  {
    id: "search-field",
    title: "SearchField",
    category: "fields-selection",
    exports: ["SearchField"],
    subpathExports: ["search-field"],
    description: "Search input with icon, clear button, and live filtering.",
  },
  {
    id: "select",
    title: "Select",
    category: "fields-selection",
    exports: ["Select"],
    subpathExports: ["select"],
    description: "Trigger-to-popup physical spring droplet morph with G2 Pill-to-Squircle curvature.",
  },
  {
    id: "autocomplete",
    title: "Autocomplete",
    category: "fields-selection",
    exports: ["Autocomplete"],
    subpathExports: ["autocomplete"],
    description: "Filterable selection popup with embedded SearchField and droplet motion.",
  },
  {
    id: "choice",
    title: "Checkbox, RadioGroup, Switch and SwitchGroup",
    category: "fields-selection",
    exports: ["Checkbox", "CheckboxGroup", "Radio", "RadioGroup", "Switch", "SwitchGroup"],
    subpathExports: ["checkbox", "checkbox-group", "radio", "radio-group", "switch", "switch-group"],
    description: "Boolean and multi-option selection controls across sizes and orientations.",
  },
  {
    id: "number-otp",
    title: "NumberField and InputOTP",
    category: "fields-selection",
    exports: ["NumberField", "InputOTP"],
    subpathExports: ["number-field", "input-otp"],
    description: "Stepper number fields and segmented one-time passcode inputs.",
  },
  {
    id: "date-time-field",
    title: "DateField, DateInputGroup and TimeField",
    category: "fields-selection",
    exports: ["DateField", "DateInputGroup", "TimeField"],
    subpathExports: ["date-field", "date-input-group", "time-field"],
    description: "Segmented keyboard date/time fields and standalone DateInputGroup.",
  },
  {
    id: "form",
    title: "Form, Fieldset, Description, ErrorMessage and FieldError",
    category: "fields-selection",
    exports: ["Form", "Fieldset", "Description", "ErrorMessage", "FieldError"],
    subpathExports: ["form", "fieldset", "description", "error-message", "field-error"],
    description: "Structured form fieldsets with validation messages and submission handling.",
  },
  {
    id: "date-picker",
    title: "DatePicker",
    category: "dates-colors",
    exports: ["DatePicker"],
    subpathExports: ["date-picker"],
    description: "Date input paired with Calendar popover.",
  },
  {
    id: "time-picker",
    title: "TimePicker",
    category: "dates-colors",
    exports: ["TimePicker"],
    subpathExports: ["time-picker"],
    description: "Time input paired with scrollable time column popover matching DatePicker.",
  },
  {
    id: "date-range-picker",
    title: "DateRangePicker",
    category: "dates-colors",
    exports: ["DateRangePicker"],
    subpathExports: ["date-range-picker"],
    description: "Start/end date range field paired with droplet-animated RangeCalendar.",
  },
  {
    id: "calendar",
    title: "Calendar, RangeCalendar and CalendarYearPicker",
    category: "dates-colors",
    exports: ["Calendar", "RangeCalendar", "CalendarYearPicker"],
    subpathExports: ["calendar", "range-calendar", "calendar-year-picker"],
    description: "Standalone month/date grids, range selection, and interactive year picker grid.",
  },
  {
    id: "color-picker",
    title: "ColorPicker, ColorArea and ColorSlider",
    category: "dates-colors",
    exports: ["ColorPicker", "ColorArea", "ColorSlider"],
    subpathExports: ["color-picker", "color-area", "color-slider"],
    description: "2D saturation/brightness area, hue/alpha sliders, and droplet ColorPicker popover.",
  },
  {
    id: "color-field",
    title: "ColorField and ColorInputGroup",
    category: "dates-colors",
    exports: ["ColorField", "ColorInputGroup"],
    subpathExports: ["color-field", "color-input-group"],
    description: "Hex/channel color inputs and standalone ColorInputGroup with prefix/suffix.",
  },
  {
    id: "color-swatch",
    title: "ColorSwatch and ColorSwatchPicker",
    category: "dates-colors",
    exports: ["ColorSwatch", "ColorSwatchPicker"],
    subpathExports: ["color-swatch", "color-swatch-picker"],
    description: "Circle and squircle color swatches across sizes and grid/stack layouts.",
  },
  {
    id: "list-box",
    title: "ListBox, ListBoxItem, ListBoxSection and Header",
    category: "collections-data",
    exports: ["ListBox", "ListBoxItem", "ListBoxSection", "Header"],
    subpathExports: ["list-box", "list-box-item", "list-box-section", "header"],
    description: "Single/multiple selectable list boxes with section headers and danger items.",
  },
  {
    id: "tag-group",
    title: "TagGroup and Tag",
    category: "collections-data",
    exports: ["TagGroup", "Tag"],
    subpathExports: ["tag-group", "tag"],
    description: "Selectable and removable tag collections across variants and sizes.",
  },
  {
    id: "slider-progress",
    title: "Slider, ProgressBar, Meter and ProgressCircle",
    category: "collections-data",
    exports: ["Slider", "ProgressBar", "Meter", "ProgressCircle"],
    subpathExports: ["slider", "progress-bar", "meter", "progress-circle"],
    description: "Interactive range sliders and linear/circular progress & meter indicators.",
  },
  {
    id: "spinner-skeleton",
    title: "Spinner and Skeleton",
    category: "collections-data",
    exports: ["Spinner", "Skeleton"],
    subpathExports: ["spinner", "skeleton"],
    description: "Loading spinners and placeholder shimmer skeletons.",
  },
  {
    id: "table",
    title: "Table",
    category: "collections-data",
    exports: ["Table"],
    subpathExports: ["table"],
    description: "Structured data tables across primary and secondary surface variants.",
  },
  {
    id: "pagination",
    title: "Pagination",
    category: "collections-data",
    exports: ["Pagination"],
    subpathExports: ["pagination"],
    description: "Page navigation controls with summary, previous/next, and numbered links.",
  },
  {
    id: "toolbar",
    title: "Toolbar",
    category: "collections-data",
    exports: ["Toolbar"],
    subpathExports: ["toolbar"],
    description: "Accessible action toolbars with keyboard arrow navigation.",
  },
  {
    id: "scroll-shadow",
    title: "ScrollShadow",
    category: "collections-data",
    exports: ["ScrollShadow"],
    subpathExports: ["scroll-shadow"],
    description: "Dynamic top/bottom scroll overflow fade indicators.",
  },
  {
    id: "typography",
    title: "Typography, Heading, Paragraph, Prose and Code",
    category: "collections-data",
    exports: ["Typography", "Heading", "Paragraph", "Prose", "Code"],
    subpathExports: ["typography"],
    description: "Semantic typographic hierarchy, rich prose, and inline code.",
  },
  {
    id: "empty-state",
    title: "EmptyState and CloseButton",
    category: "collections-data",
    exports: ["EmptyState", "CloseButton"],
    subpathExports: ["empty-state", "close-button"],
    description: "Zero-result empty states and dismissible close buttons.",
  },
  {
    id: "popover",
    title: "Popover",
    category: "overlays",
    exports: ["Popover"],
    subpathExports: ["popover"],
    description: "Multi-placement droplet popovers across default, glass, and liquid-glass surfaces.",
  },
  {
    id: "modal",
    title: "Modal",
    category: "overlays",
    exports: ["Modal"],
    subpathExports: ["modal"],
    description: "Dialogs with scale, trigger-droplet, or instant animations and scroll-linked child popovers.",
  },
  {
    id: "drawer",
    title: "Drawer",
    category: "overlays",
    exports: ["Drawer"],
    subpathExports: ["drawer"],
    description: "Spring-animated slide-over drawers from bottom, top, left, and right.",
  },
  {
    id: "alert-dialog",
    title: "AlertDialog",
    category: "overlays",
    exports: ["AlertDialog"],
    subpathExports: ["alert-dialog"],
    description: "Confirmation dialogs comparing scale spring vs trigger droplet morph.",
  },
];

const BUTTON_VARIANTS = [
  "primary",
  "secondary",
  "tertiary",
  "outline",
  "ghost",
  "glass",
  "liquid-glass",
  "danger",
  "danger-soft",
] as const;
const FIELD_VARIANTS = ["primary", "secondary", "ghost", "glass", "liquid-glass"] as const;
const COLORS = ["default", "accent", "success", "warning", "danger"] as const;
const SIZES = ["sm", "md", "lg"] as const;
const BACKDROPS = ["opaque", "blur", "transparent"] as const;
const PLACEMENTS = ["bottom", "top", "left", "right"] as const;
const OPTIONS = [
  { id: "coral", name: "Coral" },
  { id: "lavender", name: "Lavender" },
  { id: "indigo", name: "Indigo" },
  { id: "sage", name: "Sage" },
];
const ANIMALS = [
  { id: "cat", name: "Cat" },
  { id: "dog", name: "Dog" },
  { id: "elephant", name: "Elephant" },
  { id: "lion", name: "Lion" },
  { id: "tiger", name: "Tiger" },
];

function Section({
  title,
  categoryId,
  children,
}: {
  title: string;
  categoryId?: string;
  children: ReactNode;
}) {
  return (
    <section
      className="pt-2"
      aria-label={title}
      data-category-section={categoryId}
      id={title === "Fields and selection" ? "groundui-fields" : undefined}
    >
      <div className="flex items-center justify-between border-b-2 border-separator pb-2.5">
        <h3 className="text-base font-bold uppercase tracking-wide text-foreground">{title}</h3>
      </div>
      <div className="divide-y divide-separator">{children}</div>
    </section>
  );
}

function Demo({
  id,
  title,
  exportsList,
  children,
  description,
  onFocusComponent,
  isFocused,
}: {
  id?: string;
  title: string;
  exportsList?: string[];
  children: ReactNode;
  description?: string;
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <article
      id={id ? `demo-${id}` : undefined}
      data-demo-id={id}
      className="grid min-w-0 items-start gap-5 py-6 xl:grid-cols-12"
    >
      <div className="min-w-0 space-y-2 xl:col-span-4">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-sm font-bold text-foreground">{title}</h4>
          {id && onFocusComponent && (
            <button
              type="button"
              onClick={() => onFocusComponent(isFocused ? "" : id)}
              title={isFocused ? "Exit focus mode" : `Focus ${title}`}
              className={`inline-flex shrink-0 items-center gap-1 shape-pill px-2.5 py-0.5 text-[11px] font-semibold transition ${
                isFocused
                  ? "bg-primary text-white"
                  : "bg-background text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              <Focus className="size-3" />
              <span>{isFocused ? "All View" : "Focus"}</span>
            </button>
          )}
        </div>
        {exportsList && exportsList.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {exportsList.map((exp) => (
              <span
                key={exp}
                className="shape-pill bg-background px-2 py-0.5 font-mono text-[10px] font-medium text-muted"
              >
                {exp}
              </span>
            ))}
          </div>
        )}
        {description && <p className="text-xs leading-5 text-muted">{description}</p>}
      </div>
      <div className="min-w-0 space-y-3 xl:col-span-8 xl:border-l xl:border-separator/60 xl:pl-6">
        {children}
      </div>
    </article>
  );
}

function VariantLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1 text-xs text-muted">{children}</p>;
}

function Value({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs text-muted" aria-live="polite">
      {children}
    </p>
  );
}

function CalendarContents({ label }: { label: string }) {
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
        <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
        <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.YearPickerGrid>
        <Calendar.YearPickerGridBody>
          {({ year }) => <Calendar.YearPickerCell year={year} />}
        </Calendar.YearPickerGridBody>
      </Calendar.YearPickerGrid>
    </Calendar>
  );
}

function RangeCalendarContents({ label }: { label: string }) {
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
        <RangeCalendar.GridBody>{(date) => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
      </RangeCalendar.Grid>
      <RangeCalendar.YearPickerGrid>
        <RangeCalendar.YearPickerGridBody>
          {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
        </RangeCalendar.YearPickerGridBody>
      </RangeCalendar.YearPickerGrid>
    </RangeCalendar>
  );
}

/* ============================================================================
 * Interactive Prop Playground & Event Log
 * ========================================================================== */
type PlaygroundFamily =
  | "button-surface"
  | "input-textfield"
  | "select-autocomplete"
  | "datepicker-calendar"
  | "modal-alert"
  | "choice-tabs";

function InteractivePropPlayground() {
  const [isOpen, setIsOpen] = useState(false);
  const [family, setFamily] = useState<PlaygroundFamily>("button-surface");
  const [buttonVariant, setButtonVariant] = useState<(typeof BUTTON_VARIANTS)[number]>("glass");
  const [fieldVariant, setFieldVariant] = useState<(typeof FIELD_VARIANTS)[number]>("glass");
  const [size, setSize] = useState<(typeof SIZES)[number]>("md");
  const [color, setColor] = useState<(typeof COLORS)[number]>("accent");
  const [dynamicPress, setDynamicPress] = useState<"no-hover" | "true" | "mild" | "false">("false");
  const [placement, setPlacement] = useState<(typeof PLACEMENTS)[number]>("bottom");
  const [animation, setAnimation] = useState<"scale" | "trigger" | "none">("trigger");
  const [backdrop, setBackdrop] = useState<(typeof BACKDROPS)[number]>("blur");
  const [isDisabled, setIsDisabled] = useState(false);
  const [isInvalid, setIsInvalid] = useState(false);
  const [hoverFill, setHoverFill] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    "[Ready] Interactive Prop Playground initialized. Change props or interact with the live preview.",
  ]);

  const appendLog = (entry: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${entry}`, ...prev.slice(0, 14)]);
  };

  const resolvedDynamicPress: boolean | "mild" | "no-hover" =
    dynamicPress === "true"
      ? true
      : dynamicPress === "false"
        ? false
        : dynamicPress;

  return (
    <section
      aria-label="Interactive Prop Playground"
      data-testid="interactive-prop-playground"
      className={`border-b border-separator ${isOpen ? "pb-6" : "pb-3"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={isOpen}
          data-testid="toggle-prop-playground"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 text-left text-xs font-semibold text-muted transition hover:text-foreground"
        >
          <ChevronRight
            className={`size-4 text-primary transition-transform ${isOpen ? "rotate-90" : ""}`}
          />
          <Sliders className="size-3.5 text-primary" />
          <span className="uppercase tracking-wider text-primary">Live Prop Workbench</span>
          <span className="text-muted">· Interactive Prop Playground & Event Inspector</span>
          <span className="shape-pill bg-background px-2 py-0.5 text-[10px] font-semibold text-muted">
            {isOpen ? "Hide" : "Show"}
          </span>
        </button>

        {isOpen && (
          <div className="flex flex-wrap gap-1.5" aria-label="Playground target family">
            {(
              [
                { id: "button-surface", label: "Button & Surface" },
                { id: "input-textfield", label: "Input & TextField" },
                { id: "select-autocomplete", label: "Select & Autocomplete" },
                { id: "datepicker-calendar", label: "DatePicker" },
                { id: "modal-alert", label: "Modal & AlertDialog" },
                { id: "choice-tabs", label: "Choice & Tabs" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={family === item.id}
                onClick={() => {
                  setFamily(item.id);
                  appendLog(`Switched playground family → ${item.label}`);
                }}
                className={`shape-pill px-3 py-1 text-xs font-semibold transition ${
                  family === item.id
                    ? "bg-primary text-white"
                    : "bg-background text-muted hover:bg-surface-secondary hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {isOpen && (
        <div className="mt-3 grid divide-y divide-separator border-t border-separator pt-4 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Controls Column */}
        <div className="space-y-3 pb-4 lg:col-span-5 lg:pb-0 lg:pr-5">
          {family === "button-surface" ? (
            <div>
              <VariantLabel>variant (Button)</VariantLabel>
              <div className="flex flex-wrap gap-1">
                {BUTTON_VARIANTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setButtonVariant(v);
                      appendLog(`prop variant="${v}"`);
                    }}
                    className={`shape-pill px-2.5 py-1 text-[11px] font-medium transition ${
                      buttonVariant === v
                        ? "bg-primary text-white"
                        : "border border-separator bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <VariantLabel>variant (Field / Surface)</VariantLabel>
              <div className="flex flex-wrap gap-1.5">
                {FIELD_VARIANTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setFieldVariant(v);
                      appendLog(`prop variant="${v}"`);
                    }}
                    className={`shape-pill px-2.5 py-1 text-[11px] font-medium transition ${
                      fieldVariant === v
                        ? "bg-primary text-white"
                        : "border border-separator bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <VariantLabel>size</VariantLabel>
              <div className="flex flex-wrap gap-1">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSize(s);
                      appendLog(`prop size="${s}"`);
                    }}
                    className={`shape-pill px-2.5 py-1 text-[11px] font-medium transition ${
                      size === s
                        ? "bg-primary text-white"
                        : "border border-separator bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <VariantLabel>dynamicPress</VariantLabel>
              <div className="flex flex-wrap gap-1">
                {(["no-hover", "true", "mild", "false"] as const).map((dp) => (
                  <button
                    key={dp}
                    type="button"
                    onClick={() => {
                      setDynamicPress(dp);
                      appendLog(`prop dynamicPress=${dp}`);
                    }}
                    className={`shape-pill px-2 py-1 text-[11px] font-medium transition ${
                      dynamicPress === dp
                        ? "bg-primary text-white"
                        : "border border-separator bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {dp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <VariantLabel>placement (Popovers)</VariantLabel>
              <div className="flex flex-wrap gap-1">
                {PLACEMENTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPlacement(p);
                      appendLog(`prop placement="${p}"`);
                    }}
                    className={`shape-pill px-2 py-1 text-[11px] font-medium transition ${
                      placement === p
                        ? "bg-primary text-white"
                        : "border border-separator bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <VariantLabel>color / status</VariantLabel>
              <div className="flex flex-wrap gap-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setColor(c);
                      appendLog(`prop color="${c}"`);
                    }}
                    className={`shape-pill px-2 py-1 text-[11px] font-medium transition ${
                      color === c
                        ? "bg-primary text-white"
                        : "border border-separator bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {family === "modal-alert" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <VariantLabel>animation</VariantLabel>
                <div className="flex flex-wrap gap-1">
                  {(["trigger", "scale", "none"] as const).map((anim) => (
                    <button
                      key={anim}
                      type="button"
                      onClick={() => {
                        setAnimation(anim);
                        appendLog(`prop animation="${anim}"`);
                      }}
                      className={`shape-pill px-2 py-1 text-[11px] font-medium transition ${
                        animation === anim
                          ? "bg-primary text-white"
                          : "border border-separator bg-surface text-muted hover:text-foreground"
                      }`}
                    >
                      {anim}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <VariantLabel>backdrop</VariantLabel>
                <div className="flex flex-wrap gap-1">
                  {BACKDROPS.map((bd) => (
                    <button
                      key={bd}
                      type="button"
                      onClick={() => {
                        setBackdrop(bd);
                        appendLog(`prop backdrop="${bd}"`);
                      }}
                      className={`shape-pill px-2 py-1 text-[11px] font-medium transition ${
                        backdrop === bd
                          ? "bg-primary text-white"
                          : "border border-separator bg-surface text-muted hover:text-foreground"
                      }`}
                    >
                      {bd}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Switch
              aria-label="isDisabled"
              size="sm"
              isSelected={isDisabled}
              onChange={(val) => {
                setIsDisabled(val);
                appendLog(`prop isDisabled=${val}`);
              }}
            >
              <Switch.Content>
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
                <span className="text-xs">isDisabled</span>
              </Switch.Content>
            </Switch>
            <Switch
              aria-label="isInvalid"
              size="sm"
              isSelected={isInvalid}
              onChange={(val) => {
                setIsInvalid(val);
                appendLog(`prop isInvalid=${val}`);
              }}
            >
              <Switch.Content>
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
                <span className="text-xs">isInvalid</span>
              </Switch.Content>
            </Switch>
            {family === "button-surface" && (
              <Switch
                aria-label="hoverFill"
                size="sm"
                isSelected={hoverFill}
                onChange={(val) => {
                  setHoverFill(val);
                  appendLog(`prop hoverFill=${val}`);
                }}
              >
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <span className="text-xs">hoverFill</span>
                </Switch.Content>
              </Switch>
            )}
          </div>
        </div>

        {/* Live Stage Column */}
        <div className="flex flex-col justify-between py-4 lg:col-span-4 lg:px-5 lg:py-0">
          <div className="flex items-center justify-between border-b border-separator/70 pb-2">
            <span className="text-xs font-semibold text-muted">Live Stage Preview</span>
            <span className="shape-pill bg-background px-2 py-0.5 font-mono text-[10px] text-muted">
              {family === "button-surface" ? buttonVariant : fieldVariant} · {size}
            </span>
          </div>

          <div className="my-4 flex min-h-32 flex-col items-center justify-center gap-3">
            {family === "button-surface" && (
              <div className="flex flex-col items-center gap-3">
                <Button
                  variant={buttonVariant}
                  size={size}
                  dynamicPress={resolvedDynamicPress}
                  hoverFill={hoverFill}
                  isDisabled={isDisabled}
                  onPress={() => {
                    appendLog(`onPress -> Button (${buttonVariant}, ${size})`);
                    Toast.toast(`Playground Button (${buttonVariant})`);
                  }}
                >
                  Interactive {buttonVariant} Button
                </Button>
                <div className="flex items-center gap-2">
                  <Chip variant="soft" color={color} size={size}>
                    <Chip.Label>{color} chip</Chip.Label>
                  </Chip>
                  <Surface
                    variant={fieldVariant === "liquid-glass" ? "liquid-glass" : "glass"}
                    className="shape-pill px-3 py-1 text-xs font-medium"
                  >
                    Surface ({fieldVariant === "liquid-glass" ? "liquid-glass" : "glass"})
                  </Surface>
                </div>
              </div>
            )}

            {family === "input-textfield" && (
              <div className="w-full max-w-xs space-y-2.5">
                <TextField
                  aria-label="Playground text field"
                  variant={fieldVariant}
                  isDisabled={isDisabled}
                  isInvalid={isInvalid}
                  defaultValue="Adaptive UI Token"
                  onChange={(val) => appendLog(`TextField onChange="${val}"`)}
                >
                  <Label>Playground TextField ({fieldVariant})</Label>
                  <Input placeholder="Type to log events..." />
                  {isInvalid && <FieldError>Validation error active in playground.</FieldError>}
                </TextField>
              </div>
            )}

            {family === "select-autocomplete" && (
              <div className="w-full max-w-xs space-y-3">
                <Select
                  aria-label="Playground select"
                  variant={fieldVariant}
                  isDisabled={isDisabled}
                  isInvalid={isInvalid}
                  defaultSelectedKey="coral"
                  onSelectionChange={(key) => appendLog(`Select onSelectionChange="${String(key)}"`)}
                  fullWidth
                >
                  <Label>Playground Select ({fieldVariant})</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover placement={placement === "left" || placement === "right" ? "bottom" : placement}>
                    <ListBox>
                      {OPTIONS.map((o) => (
                        <ListBox.Item key={o.id} id={o.id} textValue={o.name}>
                          {o.name}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </div>
            )}

            {family === "datepicker-calendar" && (
              <div className="w-full max-w-xs">
                <DatePicker
                  aria-label="Playground date picker"
                  variant={fieldVariant}
                  isDisabled={isDisabled}
                  isInvalid={isInvalid}
                  defaultValue={today(getLocalTimeZone())}
                  onChange={(d) => d && appendLog(`DatePicker onChange="${d.toString()}"`)}
                >
                  <Label>Playground DatePicker ({fieldVariant})</Label>
                  <DateField.Group fullWidth variant={fieldVariant}>
                    <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
                    <DateField.Suffix>
                      <DatePicker.Trigger aria-label="Open playground calendar">
                        <DatePicker.TriggerIndicator />
                      </DatePicker.Trigger>
                    </DateField.Suffix>
                  </DateField.Group>
                  <DatePicker.Popover placement={placement === "left" || placement === "right" ? "bottom" : placement}>
                    <CalendarContents label="Playground calendar" />
                  </DatePicker.Popover>
                </DatePicker>
              </div>
            )}

            {family === "modal-alert" && (
              <div className="flex flex-wrap items-center gap-2.5">
                <Modal
                  animation={animation}
                  onOpenChange={(open) => appendLog(`Modal onOpenChange=${open} (${animation}, ${backdrop})`)}
                >
                  <Button variant={buttonVariant} size={size} isDisabled={isDisabled}>
                    Open Modal ({animation})
                  </Button>
                  <Modal.Backdrop variant={backdrop}>
                    <Modal.Container>
                      <Modal.Dialog aria-label="Playground modal">
                        <Modal.Header>
                          <Modal.Heading>
                            Playground Modal ({animation} · {backdrop})
                          </Modal.Heading>
                        </Modal.Header>
                        <Modal.Body>
                          <p className="text-sm text-muted">
                            Inspecting Modal with animation=&quot;{animation}&quot; and backdrop=&quot;{backdrop}&quot;.
                          </p>
                        </Modal.Body>
                        <Modal.Footer>
                          <Button slot="close" variant="secondary">
                            Close
                          </Button>
                        </Modal.Footer>
                      </Modal.Dialog>
                    </Modal.Container>
                  </Modal.Backdrop>
                </Modal>

                <AlertDialog
                  animation={animation}
                  onOpenChange={(open) => appendLog(`AlertDialog onOpenChange=${open}`)}
                >
                  <AlertDialog.Trigger>
                    <Button variant="danger-soft" size={size} isDisabled={isDisabled}>
                      AlertDialog ({animation})
                    </Button>
                  </AlertDialog.Trigger>
                  <AlertDialog.Backdrop variant={backdrop}>
                    <AlertDialog.Container>
                      <AlertDialog.Dialog aria-label="Playground alert dialog">
                        <AlertDialog.Header>
                          <AlertDialog.Icon status="warning" />
                          <AlertDialog.Heading>Playground AlertDialog</AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                          <p>Testing center-symmetric trigger morph vs scale spring.</p>
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                          <Button slot="close" variant="secondary">
                            Cancel
                          </Button>
                          <Button
                            slot="close"
                            variant="danger"
                            onPress={() => appendLog("AlertDialog Confirmed")}
                          >
                            Confirm
                          </Button>
                        </AlertDialog.Footer>
                      </AlertDialog.Dialog>
                    </AlertDialog.Container>
                  </AlertDialog.Backdrop>
                </AlertDialog>
              </div>
            )}

            {family === "choice-tabs" && (
              <div className="w-full space-y-3">
                <Tabs
                  variant={fieldVariant}
                  defaultSelectedKey="design"
                  onSelectionChange={(key) => appendLog(`Tabs onSelectionChange="${String(key)}"`)}
                >
                  <Tabs.ListContainer>
                    <Tabs.List aria-label="Playground tabs">
                      <Tabs.Tab id="design">
                        Design
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab id="motion">
                        Motion
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab id="tokens">
                        Tokens
                        <Tabs.Indicator />
                      </Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>
                </Tabs>
                <div className="flex items-center gap-4">
                  <Switch
                    aria-label="Playground switch"
                    size={size}
                    isDisabled={isDisabled}
                    defaultSelected
                    onChange={(val) => appendLog(`Switch onChange=${val}`)}
                  >
                    <Switch.Content>
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                      <span className="text-xs">Switch ({size})</span>
                    </Switch.Content>
                  </Switch>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-separator/70 pt-2.5 font-mono text-[11px] text-muted">
            {family === "button-surface"
              ? `<Button variant="${buttonVariant}" size="${size}" dynamicPress="${dynamicPress}"${hoverFill ? " hoverFill" : ""}${isDisabled ? " isDisabled" : ""} />`
              : `<${family === "input-textfield" ? "TextField" : family === "select-autocomplete" ? "Select" : family === "datepicker-calendar" ? "DatePicker" : family === "modal-alert" ? "Modal" : "Tabs"} variant="${fieldVariant}" size="${size}"${isDisabled ? " isDisabled" : ""}${isInvalid ? " isInvalid" : ""} />`}
          </div>
        </div>

        {/* Event Log Column */}
        <div className="flex flex-col justify-between pt-4 lg:col-span-3 lg:pl-5 lg:pt-0">
          <div className="flex items-center justify-between border-b border-separator/70 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Terminal className="size-3.5 text-primary" />
              <span>Interaction Event Log</span>
            </div>
            <button
              type="button"
              onClick={() => setLogs(["[Cleared] Waiting for component events..."])}
              className="inline-flex items-center gap-1 shape-pill px-2 py-0.5 text-[11px] text-muted hover:bg-surface-secondary hover:text-foreground"
            >
              <RotateCcw className="size-3" />
              <span>Clear</span>
            </button>
          </div>
          <div
            data-testid="playground-event-log"
            className="mt-2 h-40 divide-y divide-separator/40 overflow-y-auto font-mono text-[11px] leading-4 text-muted"
          >
            {logs.map((entry, idx) => (
              <div key={idx} className="py-1.5 text-foreground/90">
                {entry}
              </div>
            ))}
          </div>
        </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * Individual Component Family Demos (Full Variant & Size Matrix)
 * ========================================================================== */

function ButtonDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="button"
      title="Button and ButtonGroup"
      exportsList={["Button", "ButtonGroup"]}
      description="Variants, sizes, hover fill and press animation."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap gap-2">
        {BUTTON_VARIANTS.map((variant) => (
          <Button key={variant} variant={variant} onPress={() => Toast.toast(`${variant} pressed`)}>
            {variant}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(["secondary", "tertiary", "outline"] as const).map((variant) => (
          <Button
            key={variant}
            hoverFill
            variant={variant}
            onPress={() => Toast.toast(`${variant} hover fill`)}
          >
            {variant} · hover fill
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button dynamicPress={false} variant="glass" onPress={() => Toast.toast("Mild")}>
          mild
        </Button>
        <Button dynamicPress variant="glass" onPress={() => Toast.toast("Dynamic press")}>
          dynamic press
        </Button>
        <Button dynamicPress="mild" variant="glass" onPress={() => Toast.toast("Mild dynamic press")}>
          mild dynamic press
        </Button>
        <Button
          dynamicPress="no-hover"
          variant="glass"
          onPress={() => Toast.toast("Dynamic press no hover")}
        >
          dynamic press no hover
        </Button>
        {SIZES.map((size) => (
          <Button key={size} size={size} variant="secondary" onPress={() => Toast.toast(`${size} button`)}>
            {size}
          </Button>
        ))}
      </div>
      <ButtonGroup aria-label="View choices">
        {["Day", "Week", "Month"].map((label) => (
          <Button key={label} variant="secondary" onPress={() => Toast.toast(`${label} view`)}>
            {label}
          </Button>
        ))}
      </ButtonGroup>
      <Button isDisabled variant="secondary">
        disabled
      </Button>
    </Demo>
  );
}

function ToggleDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="toggle-button"
      title="ToggleButton"
      exportsList={["ToggleButton", "ToggleButtonGroup"]}
      description="Press each button to change its selected state."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {(["default", "ghost"] as const).map((variant) => (
        <div key={variant}>
          <VariantLabel>{variant}</VariantLabel>
          <div className="flex flex-wrap gap-2">
            <ToggleButton variant={variant}>Toggle</ToggleButton>
            <ToggleButton variant={variant} defaultSelected>
              Selected
            </ToggleButton>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {SIZES.map((size) => (
          <ToggleButton key={size} size={size}>
            {size}
          </ToggleButton>
        ))}
      </div>
      <ToggleButtonGroup aria-label="View mode" selectionMode="single" defaultSelectedKeys={["grid"]}>
        <ToggleButton id="grid">Grid</ToggleButton>
        <ToggleButtonGroup.Separator />
        <ToggleButton id="list">List</ToggleButton>
      </ToggleButtonGroup>
    </Demo>
  );
}

function FeedbackDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="feedback"
      title="Alert and Toast"
      exportsList={["Alert", "Toast"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {COLORS.map((status) => (
        <Alert key={status} status={status}>
          <Alert.Content>
            <Alert.Title>{status}</Alert.Title>
            <Alert.Description>Live status sample.</Alert.Description>
          </Alert.Content>
        </Alert>
      ))}
      <div className="flex flex-wrap gap-2">
        {COLORS.map((variant) => (
          <Button
            key={variant}
            size="sm"
            variant="secondary"
            onPress={() => Toast.toast(variant, { variant })}
          >
            Toast · {variant}
          </Button>
        ))}
      </div>
      <VariantLabel>Title-only uses pill rounding up to two lines; longer titles and descriptions use the surface radius.</VariantLabel>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onPress={() => Toast.toast("Saved")}>
          Single line
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => Toast.toast("Your changes have been saved successfully. You can continue working while the updated information is synchronized across all your connected devices and shared workspaces.")}
        >
          Long title
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => Toast.toast("Saved", { description: "Your changes are ready." })}
        >
          Title + description
        </Button>
      </div>
    </Demo>
  );
}

function IdentityDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="identity"
      title="Avatar, Badge and Chip"
      exportsList={["Avatar", "AvatarGroup", "Badge", "Chip"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <VariantLabel>Avatar variants and sizes</VariantLabel>
      <div className="flex flex-wrap items-center gap-3">
        {(["default", "soft"] as const).map((variant) => (
          <Avatar key={variant} variant={variant} color="accent">
            <Avatar.Fallback>{variant[0].toUpperCase()}</Avatar.Fallback>
          </Avatar>
        ))}
        {SIZES.map((size) => (
          <Avatar key={size} size={size} color="accent">
            <Avatar.Fallback>{size[0].toUpperCase()}</Avatar.Fallback>
          </Avatar>
        ))}
      </div>
      <AvatarGroup max={3} size="sm" color="accent">
        {["A", "B", "C", "D"].map((initial) => (
          <Avatar key={initial}>
            <Avatar.Fallback>{initial}</Avatar.Fallback>
          </Avatar>
        ))}
      </AvatarGroup>
      <VariantLabel>Badge colors, variants and placements</VariantLabel>
      <div className="flex flex-wrap items-center gap-4">
        {COLORS.map((color) => (
          <Badge.Anchor key={color}>
            <Avatar color={color} size="md">
              <Avatar.Fallback>{color[0].toUpperCase()}</Avatar.Fallback>
            </Avatar>
            <Badge color={color} variant="primary" size="sm">
              1
            </Badge>
          </Badge.Anchor>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {SIZES.map((size) => (
          <Badge.Anchor key={size}>
            <Avatar size="md">
              <Avatar.Fallback>UI</Avatar.Fallback>
            </Avatar>
            <Badge color="accent" size={size}>
              1
            </Badge>
          </Badge.Anchor>
        ))}
      </div>
      <VariantLabel>Chip variants, colors and sizes</VariantLabel>
      <div className="flex flex-wrap items-center gap-3">
        {(["primary", "secondary", "soft"] as const).map((variant) => (
          <Badge.Anchor key={variant}>
            <Avatar size="sm">
              <Avatar.Fallback>UI</Avatar.Fallback>
            </Avatar>
            <Badge variant={variant} color="accent" size="sm">
              {variant[0]}
            </Badge>
          </Badge.Anchor>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map((placement) => (
          <Badge.Anchor key={placement}>
            <Avatar size="md">
              <Avatar.Fallback>UI</Avatar.Fallback>
            </Avatar>
            <Badge placement={placement} color="danger" size="sm">
              1
            </Badge>
          </Badge.Anchor>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(["primary", "secondary", "tertiary", "soft"] as const).map((variant) => (
          <Chip key={variant} variant={variant}>
            <Chip.Label>{variant}</Chip.Label>
          </Chip>
        ))}
        {COLORS.map((color) => (
          <Chip key={color} color={color} variant="soft">
            <Chip.Label>{color}</Chip.Label>
          </Chip>
        ))}
        {SIZES.map((size) => (
          <Chip key={size} size={size}>
            <Chip.Label>{size}</Chip.Label>
          </Chip>
        ))}
      </div>
    </Demo>
  );
}

function SurfaceDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="surface"
      title="Card, glass and liquid-glass Surface"
      exportsList={["Card", "Surface"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {(["default", "secondary", "tertiary", "transparent"] as const).map((variant) => (
          <Card key={variant} variant={variant}>
            <Card.Header>
              <Card.Title>{variant}</Card.Title>
              <Card.Description>Card surface</Card.Description>
            </Card.Header>
          </Card>
        ))}
      </div>
      <VariantLabel>glass (Adaptive Glassmorphism)</VariantLabel>
      <div className="flex flex-wrap items-center gap-3">
        <Surface
          variant="glass"
          className="grid h-16 w-36 place-items-center shape-squircle shape-radius-control-md text-xs"
        >
          Squircle
        </Surface>
        <Surface variant="glass" className="grid size-16 place-items-center shape-circle text-xs">
          Circle
        </Surface>
        <Surface variant="glass" className="grid h-12 w-28 place-items-center shape-pill text-xs">
          Pill
        </Surface>
      </div>
      <VariantLabel>liquid-glass</VariantLabel>
      <div className="flex flex-wrap items-center gap-3">
        <Surface
          variant="liquid-glass"
          className="grid h-16 w-36 place-items-center shape-squircle shape-radius-control-md text-xs"
        >
          Squircle
        </Surface>
        <Surface variant="liquid-glass" className="grid size-16 place-items-center shape-circle text-xs">
          Circle
        </Surface>
        <Surface variant="liquid-glass" className="grid h-12 w-28 place-items-center shape-pill text-xs">
          Pill
        </Surface>
      </div>
    </Demo>
  );
}

function AccordionDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="accordion"
      title="Accordion"
      exportsList={["Accordion"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {(["default", "surface"] as const).map((variant) => (
        <Accordion key={variant} variant={variant}>
          {["First", "Second"].map((item) => (
            <Accordion.Item key={item} id={`${variant}-${item}`}>
              <Accordion.Heading>
                <Accordion.Trigger>
                  {variant} · {item}
                  <Accordion.Indicator />
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body>{item} panel content.</Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      ))}
    </Demo>
  );
}

function DisclosureDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="disclosure"
      title="Disclosure and DisclosureGroup"
      exportsList={["Disclosure", "DisclosureGroup"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <DisclosureGroup>
        {(["First", "Second"] as const).map((item) => (
          <Disclosure key={item} id={item.toLowerCase()}>
            <Disclosure.Heading>
              <Disclosure.Trigger>
                {item} disclosure
                <Disclosure.Indicator />
              </Disclosure.Trigger>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body>{item} content is now visible.</Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
        ))}
      </DisclosureGroup>
    </Demo>
  );
}

function TabsSample({ variant }: { variant: "primary" | "secondary" | "ghost" | "glass" | "liquid-glass" }) {
  const [selected, setSelected] = useState("overview");
  return (
    <div>
      <VariantLabel>{variant}</VariantLabel>
      <Tabs variant={variant} selectedKey={selected} onSelectionChange={(key) => setSelected(String(key))}>
        <Tabs.ListContainer>
          <Tabs.List aria-label={`${variant} tabs`}>
            <Tabs.Tab id="overview">
              Overview
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="activity">
              Activity
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <Value>Active: {selected}</Value>
    </div>
  );
}

function TabsDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="tabs"
      title="Tabs"
      exportsList={["Tabs"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <p className="text-xs text-muted">
        Tabs omit button press contraction and animate the internal selection indicator with a physical spring
        when switching tabs.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["primary", "secondary", "ghost", "glass", "liquid-glass"] as const).map((variant) => (
          <TabsSample key={variant} variant={variant} />
        ))}
      </div>
      {(["start", "center", "end"] as const).map((align) => (
        <Tabs key={align} align={align} defaultSelectedKey="overview">
          <Tabs.ListContainer>
            <Tabs.List aria-label={`${align} aligned tabs`}>
              <Tabs.Tab id="overview">
                {align}
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="activity">
                Activity
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
      ))}
    </Demo>
  );
}

function TooltipDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="tooltip"
      title="Tooltip, Kbd and Separator"
      exportsList={["Tooltip", "Kbd", "Separator"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap items-center gap-2">
        {PLACEMENTS.map((placement) => (
          <Tooltip key={placement} delay={120}>
            <Button size="sm" variant="secondary" aria-label={`Tooltip ${placement}`}>
              <CircleHelp className="size-3.5" />
              <span>{placement}</span>
            </Button>
            <Tooltip.Content className="glass-surface" showArrow placement={placement}>
              <Tooltip.Arrow />
              <span>Tooltip ({placement})</span>
            </Tooltip.Content>
          </Tooltip>
        ))}
        {(["default", "light"] as const).map((variant) => (
          <Kbd key={variant} variant={variant}>
            {variant === "light" ? "⇧ K" : "⌘ K"}
          </Kbd>
        ))}
      </div>
      {(["default", "secondary", "tertiary"] as const).map((variant) => (
        <div key={variant}>
          <VariantLabel>{variant}</VariantLabel>
          <Separator variant={variant} />
        </div>
      ))}
    </Demo>
  );
}

function NavigationDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="navigation"
      title="Breadcrumbs and Link"
      exportsList={["Breadcrumbs", "Link"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Breadcrumbs>
        <Breadcrumbs.Item href="#groundui-showcase">Showcase</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#groundui-fields">Fields</Breadcrumbs.Item>
        <Breadcrumbs.Item>Navigation</Breadcrumbs.Item>
      </Breadcrumbs>
      <Link href="#groundui-showcase">Back to showcase</Link>
    </Demo>
  );
}

function EmptyStateDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [visible, setVisible] = useState(true);
  return (
    <Demo
      id="empty-state"
      title="EmptyState and CloseButton"
      exportsList={["EmptyState", "CloseButton"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {visible ? (
        <EmptyState>
          <div className="flex items-start justify-between gap-3">
            <div>
              <Heading level={5}>No results</Heading>
              <Paragraph size="sm" color="muted">
                Try changing your search.
              </Paragraph>
            </div>
            <CloseButton onPress={() => setVisible(false)} />
          </div>
        </EmptyState>
      ) : (
        <Button variant="secondary" onPress={() => setVisible(true)}>
          Show empty state
        </Button>
      )}
    </Demo>
  );
}

function ScrollShadowDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="scroll-shadow"
      title="ScrollShadow"
      exportsList={["ScrollShadow"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <ScrollShadow className="h-36 space-y-2 overflow-y-auto" aria-label="Scrollable sample">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="shape-pill bg-surface-secondary px-3 py-2 text-sm">
            Scrollable row {index + 1}
          </div>
        ))}
      </ScrollShadow>
    </Demo>
  );
}

function TypographyDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="typography"
      title="Typography, Prose and Code"
      exportsList={["Typography", "Heading", "Paragraph", "Prose", "Code"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Typography type="h4">Heading style</Typography>
      <Paragraph>Paragraph component text.</Paragraph>
      <Code>const ready = true;</Code>
      <Prose>
        <p>
          Prose applies reading styles to <strong>formatted text</strong> and links.
        </p>
        <a href="#groundui-showcase">Example link</a>
      </Prose>
    </Demo>
  );
}

function DropdownDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [action, setAction] = useState("Choose an action");
  const [standaloneSelected, setStandaloneSelected] = useState<string>("copy");
  return (
    <Demo
      id="dropdown"
      title="Dropdown and Menu"
      exportsList={["Dropdown", "Menu", "MenuItem", "MenuSection"]}
      description="Droplet-animated Dropdown popover and standalone Menu with sections and item indicators."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Dropdown>
        <Button variant="secondary">{action}</Button>
        <Dropdown.Popover>
          <Dropdown.Menu aria-label="Actions" onAction={(key) => setAction(String(key))}>
            {(["Edit", "Duplicate", "Archive"] as const).map((name) => (
              <Dropdown.Item key={name} id={name} textValue={name}>
                {name}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
      <Value>Selected: {action}</Value>

      <VariantLabel>Standalone Menu, Menu.Section & Menu.Item</VariantLabel>
      <div className="shape-squircle shape-radius-control border border-separator bg-surface p-1.5">
        <Menu
          aria-label="Standalone menu actions"
          selectionMode="single"
          selectedKeys={new Set([standaloneSelected])}
          onSelectionChange={(keys) => {
            if (keys !== "all") {
              const first = Array.from(keys)[0];
              if (first) setStandaloneSelected(String(first));
            }
          }}
        >
          <Menu.Section>
            <Header>Clipboard</Header>
            <Menu.Item id="copy" textValue="Copy token">
              Copy token
              <Menu.ItemIndicator />
            </Menu.Item>
            <Menu.Item id="duplicate" textValue="Duplicate layer">
              Duplicate layer
              <Menu.ItemIndicator />
            </Menu.Item>
          </Menu.Section>
          <Separator />
          <Menu.Section>
            <Header>Danger zone</Header>
            <Menu.Item id="delete" textValue="Delete item" variant="danger">
              Delete item
              <Menu.ItemIndicator />
            </Menu.Item>
          </Menu.Section>
        </Menu>
      </div>
      <Value>Menu active key: {standaloneSelected}</Value>
    </Demo>
  );
}

function InputDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="input"
      title="Input, TextField, InputGroup and TextArea"
      exportsList={["Input", "TextField", "InputGroup", "TextArea", "Label"]}
      description="Each field is editable; glass uses dynamic press no hover."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_VARIANTS.map((variant) => (
          <div key={variant} className="space-y-2 border-l-2 border-separator/70 pl-3">
            <VariantLabel>{variant}</VariantLabel>
            <Input aria-label={`${variant} input`} placeholder="Standalone input" variant={variant} />
            <TextField
              aria-label={`${variant} text field`}
              defaultValue="Example value"
              variant={variant}
            >
              <Label>Text field</Label>
              <Input placeholder="Enter text" />
            </TextField>
            <InputGroup fullWidth variant={variant}>
              <InputGroup.Prefix>
                <FileText className="size-4" />
              </InputGroup.Prefix>
              <InputGroup.Input aria-label={`${variant} grouped input`} placeholder="Grouped input" />
            </InputGroup>
            <TextField aria-label={`${variant} multiline`}>
              <Label>Multiline</Label>
              <TextArea className="min-h-20 w-full" variant={variant} placeholder="Add a description" />
            </TextField>
          </div>
        ))}
      </div>
    </Demo>
  );
}

function SearchDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [query, setQuery] = useState("");
  return (
    <Demo
      id="search-field"
      title="SearchField"
      exportsList={["SearchField"]}
      description="Filter the color choices with the primary field."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {FIELD_VARIANTS.map((variant) => (
        <SearchField
          key={variant}
          aria-label={`${variant} search`}
          variant={variant}
          {...(variant === "primary" ? { value: query, onChange: setQuery } : {})}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={`${variant} search`} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      ))}
      <Value>
        {OPTIONS.filter((option) => option.name.toLowerCase().includes(query.toLowerCase()))
          .map((option) => option.name)
          .join(", ") || "No matches"}
      </Value>
    </Demo>
  );
}

function SelectSample({
  variant,
  options = OPTIONS,
  label,
  placement = "bottom",
}: {
  variant: (typeof FIELD_VARIANTS)[number];
  options?: typeof OPTIONS;
  label: string;
  placement?: "top" | "bottom";
}) {
  const [selected, setSelected] = useState<string | null>("coral");
  return (
    <div>
      <VariantLabel>{label}</VariantLabel>
      <Select
        aria-label={label}
        variant={variant}
        selectedKey={selected}
        onSelectionChange={(key) => setSelected(key == null ? null : String(key))}
        fullWidth
      >
        <Label className="sr-only">{label}</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover aria-label={`${label} choices`} placement={placement}>
          <ListBox>
            {options.map((option) => (
              <ListBox.Item key={option.id} id={option.id} textValue={option.name}>
                {option.name}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      <Value>Selected: {selected ?? "none"}</Value>
    </div>
  );
}

function SelectDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");
  return (
    <Demo
      id="select"
      title="Select"
      exportsList={["Select"]}
      description="The popup's precursor is the trigger itself: it starts at the trigger's exact dimensions, position, background color, and G2 Pill corner curvature, then genuinely expands in-place into the popup (and shrinks back to the trigger on close) while morphing its corner curvature from G2 Pill into the intended G2 Squircle radius in the later half of the motion."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex gap-2" aria-label="Select popup placement">
        {(["bottom", "top"] as const).map((value) => (
          <Button
            key={value}
            size="sm"
            variant="secondary"
            aria-pressed={placement === value}
            onPress={() => setPlacement(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_VARIANTS.map((variant) => (
          <SelectSample key={variant} variant={variant} label={variant} placement={placement} />
        ))}
        <SelectSample variant="primary" options={OPTIONS.slice(0, 1)} label="1 option" placement={placement} />
        <SelectSample variant="primary" options={OPTIONS.slice(0, 2)} label="2 options" placement={placement} />
      </div>
    </Demo>
  );
}

function AutocompleteSample({ variant }: { variant: (typeof FIELD_VARIANTS)[number] }) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div>
      <Autocomplete
        aria-label={`${variant} autocomplete`}
        className="w-full"
        placeholder="Choose an animal"
        selectionMode="single"
        value={selected}
        onChange={(key) => setSelected(key == null ? null : String(key))}
        variant={variant}
      >
        <Label>{variant}</Label>
        <Autocomplete.Trigger>
          <Autocomplete.Value />
          <Autocomplete.ClearButton />
          <Autocomplete.Indicator />
        </Autocomplete.Trigger>
        <Autocomplete.Popover aria-label={`${variant} animal choices`}>
          <Autocomplete.Filter
            filter={(text, query) => text.toLowerCase().includes(query.trim().toLowerCase())}
          >
            <SearchField aria-label={`${variant} animal filter`} dynamicPress={false}>
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input placeholder="Filter animals" />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            <ListBox aria-label={`${variant} animals`}>
              {ANIMALS.map((animal) => (
                <ListBox.Item key={animal.id} id={animal.id} textValue={animal.name}>
                  {animal.name}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Autocomplete.Filter>
        </Autocomplete.Popover>
      </Autocomplete>
      <Value>Selected: {ANIMALS.find((animal) => animal.id === selected)?.name ?? "None"}</Value>
    </div>
  );
}

function AutocompleteDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="autocomplete"
      title="Autocomplete"
      exportsList={["Autocomplete"]}
      description="Filter, select, and clear each variant independently. The popup opens with the same droplet motion as Select."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_VARIANTS.map((variant) => (
          <AutocompleteSample key={variant} variant={variant} />
        ))}
      </div>
    </Demo>
  );
}

function ChoiceDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="choice"
      title="Checkbox, RadioGroup, Switch and SwitchGroup"
      exportsList={["Checkbox", "CheckboxGroup", "Radio", "RadioGroup", "Switch", "SwitchGroup"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {(["primary", "secondary"] as const).map((variant) => (
        <div key={variant} className="space-y-2">
          <VariantLabel>{variant}</VariantLabel>
          <Checkbox aria-label={`${variant} checkbox`} variant={variant} defaultSelected>
            <Checkbox.Content className="flex items-center gap-2">
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <span>Checkbox</span>
            </Checkbox.Content>
          </Checkbox>
          <RadioGroup aria-label={`${variant} choices`} variant={variant} defaultValue="one">
            <Radio aria-label="One" value="one">
              <Radio.Control>
                <Radio.Indicator />
              </Radio.Control>
              <Radio.Content>One</Radio.Content>
            </Radio>
            <Radio aria-label="Two" value="two">
              <Radio.Control>
                <Radio.Indicator />
              </Radio.Control>
              <Radio.Content>Two</Radio.Content>
            </Radio>
          </RadioGroup>
        </div>
      ))}
      <CheckboxGroup aria-label="Notifications" defaultValue={["email"]}>
        <Checkbox aria-label="Email" value="email">
          <Checkbox.Content className="flex items-center gap-2">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Email
          </Checkbox.Content>
        </Checkbox>
        <Checkbox aria-label="Push" value="push">
          <Checkbox.Content className="flex items-center gap-2">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Push
          </Checkbox.Content>
        </Checkbox>
      </CheckboxGroup>
      <SwitchSizeShowcase />
      <VariantLabel>SwitchGroup (horizontal & vertical)</VariantLabel>
      <SwitchGroup orientation="horizontal" className="gap-3">
        <Switch aria-label="Auto-sync" size="sm" defaultSelected>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <span className="text-xs">Auto-sync</span>
          </Switch.Content>
        </Switch>
        <Switch aria-label="Haptics" size="sm">
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <span className="text-xs">Haptics</span>
          </Switch.Content>
        </Switch>
      </SwitchGroup>
    </Demo>
  );
}

function NumberDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="number-otp"
      title="NumberField and InputOTP"
      exportsList={["NumberField", "InputOTP"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {FIELD_VARIANTS.map((variant) => (
        <div key={variant} className="space-y-2">
          <NumberField
            aria-label={`${variant} quantity`}
            variant={variant}
            defaultValue={3}
            minValue={0}
            maxValue={10}
          >
            <Label>Quantity · {variant}</Label>
            <NumberField.Group>
              <NumberField.DecrementButton />
              <NumberField.Input />
              <NumberField.IncrementButton />
            </NumberField.Group>
          </NumberField>
          <InputOTP aria-label={`${variant} code`} variant={variant} maxLength={4}>
            <InputOTP.Group>
              {Array.from({ length: 4 }, (_, index) => (
                <InputOTP.Slot key={index} index={index} />
              ))}
            </InputOTP.Group>
          </InputOTP>
        </div>
      ))}
    </Demo>
  );
}

function DateTimeFieldDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="date-time-field"
      title="DateField, DateInputGroup and TimeField"
      exportsList={["DateField", "DateInputGroup", "TimeField"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {FIELD_VARIANTS.map((variant) => (
        <div key={variant} className="space-y-2">
          <DateField aria-label={`${variant} date field`} defaultValue={today(getLocalTimeZone())}>
            <Label>Date · {variant}</Label>
            <DateInputGroup fullWidth variant={variant}>
              <DateInputGroup.Prefix>
                <CalendarIcon className="size-3.5 text-muted" />
              </DateInputGroup.Prefix>
              <DateInputGroup.Input>
                {(segment) => <DateInputGroup.Segment segment={segment} />}
              </DateInputGroup.Input>
            </DateInputGroup>
          </DateField>
          <TimeField aria-label={`${variant} time field`} defaultValue={new Time(9, 30)}>
            <Label className="sr-only">Time · {variant}</Label>
            <TimeField.Group fullWidth variant={variant}>
              <TimeField.Input>{(segment) => <TimeField.Segment segment={segment} />}</TimeField.Input>
            </TimeField.Group>
          </TimeField>
        </div>
      ))}
    </Demo>
  );
}

function DatePickerSample({ variant }: { variant: (typeof FIELD_VARIANTS)[number] }) {
  const [date, setDate] = useState(today(getLocalTimeZone()));
  return (
    <div>
      <VariantLabel>{variant}</VariantLabel>
      <DatePicker
        aria-label={`${variant} date picker`}
        value={date}
        onChange={(value) => value && setDate(value)}
        variant={variant}
      >
        <Label className="sr-only">{variant} date picker</Label>
        <DateField.Group fullWidth variant={variant}>
          <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <DatePicker.Trigger aria-label={`Open ${variant} calendar`}>
              <DatePicker.TriggerIndicator />
            </DatePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <DatePicker.Popover aria-label={`${variant} calendar`}>
          <CalendarContents label={`${variant} calendar`} />
        </DatePicker.Popover>
      </DatePicker>
      <Value>Selected: {date.toString()}</Value>
    </div>
  );
}

function DatePickerDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="date-picker"
      title="DatePicker"
      exportsList={["DatePicker"]}
      description="The calendar popup opens with the same subtle motion as Select."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_VARIANTS.map((variant) => (
          <DatePickerSample key={variant} variant={variant} />
        ))}
      </div>
    </Demo>
  );
}

function TimePickerSample({ variant }: { variant: (typeof FIELD_VARIANTS)[number] }) {
  const [time, setTime] = useState(() => new Time(9, 30));
  return (
    <div>
      <VariantLabel>{variant}</VariantLabel>
      <TimePicker
        aria-label={`${variant} time picker`}
        value={time}
        onChange={(value) => value && setTime(value)}
        variant={variant}
      >
        <Label className="sr-only">{variant} time picker</Label>
        <DateField.Group fullWidth variant={variant}>
          <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
          <DateField.Suffix>
            <TimePicker.Trigger aria-label={`Open ${variant} time picker`}>
              <TimePicker.TriggerIndicator />
            </TimePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <TimePicker.Popover aria-label={`${variant} time selector`} />
      </TimePicker>
      <Value>Selected: {time.toString()}</Value>
    </div>
  );
}

function TimePickerDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="time-picker"
      title="TimePicker"
      exportsList={["TimePicker"]}
      description="Matches DatePicker with a scrollable time column popup across all field variants."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_VARIANTS.map((variant) => (
          <TimePickerSample key={variant} variant={variant} />
        ))}
      </div>
    </Demo>
  );
}

function RangePickerSample({ variant }: { variant: (typeof FIELD_VARIANTS)[number] }) {
  const [range, setRange] = useState(() => {
    const start = today(getLocalTimeZone());
    return { start, end: start.add({ days: 4 }) };
  });
  return (
    <div>
      <VariantLabel>{variant}</VariantLabel>
      <DateRangePicker
        aria-label={`${variant} date range picker`}
        value={range}
        onChange={(value) => value && setRange(value as typeof range)}
        variant={variant}
      >
        <Label className="sr-only">{variant} date range picker</Label>
        <DateField.Group fullWidth variant={variant}>
          <DateField.Input slot="start">
            {(segment) => <DateField.Segment segment={segment} />}
          </DateField.Input>
          <DateRangePicker.RangeSeparator />
          <DateField.Input slot="end">
            {(segment) => <DateField.Segment segment={segment} />}
          </DateField.Input>
          <DateField.Suffix>
            <DateRangePicker.Trigger aria-label={`Open ${variant} range calendar`}>
              <DateRangePicker.TriggerIndicator />
            </DateRangePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>
        <DateRangePicker.Popover aria-label={`${variant} range calendar`}>
          <RangeCalendarContents label={`${variant} date range`} />
        </DateRangePicker.Popover>
      </DateRangePicker>
      <Value>
        {range.start.toString()} – {range.end.toString()}
      </Value>
    </div>
  );
}

function RangePickerDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="date-range-picker"
      title="DateRangePicker"
      exportsList={["DateRangePicker"]}
      description="The range calendar popup opens with the same droplet motion as Select."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_VARIANTS.map((variant) => (
          <RangePickerSample key={variant} variant={variant} />
        ))}
      </div>
    </Demo>
  );
}

function CalendarDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [date, setDate] = useState(today(getLocalTimeZone()));
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  return (
    <Demo
      id="calendar"
      title="Calendar, RangeCalendar and CalendarYearPicker"
      exportsList={["Calendar", "RangeCalendar", "CalendarYearPicker"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Calendar
        aria-label="Interactive calendar"
        value={date}
        onChange={(value) => value && setDate(value)}
        isYearPickerOpen={yearPickerOpen}
        onYearPickerOpenChange={setYearPickerOpen}
      >
        <Calendar.Header>
          <CalendarYearPicker.Trigger>
            <CalendarYearPicker.TriggerHeading />
            <CalendarYearPicker.TriggerIndicator />
          </CalendarYearPicker.Trigger>
          <Calendar.NavButton slot="previous" />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>{(day) => <Calendar.Cell date={day} />}</Calendar.GridBody>
        </Calendar.Grid>
        <CalendarYearPicker.Grid>
          <CalendarYearPicker.GridBody>
            {({ year }) => <CalendarYearPicker.Cell year={year} />}
          </CalendarYearPicker.GridBody>
        </CalendarYearPicker.Grid>
      </Calendar>
      <div className="flex items-center justify-between">
        <Value>Selected: {date.toString()}</Value>
        <Button size="sm" variant="secondary" onPress={() => setYearPickerOpen((v) => !v)}>
          {yearPickerOpen ? "Show Month Grid" : "Open YearPicker Grid"}
        </Button>
      </div>
    </Demo>
  );
}

function ListBoxDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [selected, setSelected] = useState("new-file");
  return (
    <Demo
      id="list-box"
      title="ListBox, ListBox.Item and sections"
      exportsList={["ListBox", "ListBoxItem", "ListBoxSection", "Header"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <ListBox
        aria-label="File actions"
        selectionMode="single"
        selectedKeys={new Set([selected])}
        onSelectionChange={(keys) =>
          setSelected(keys === "all" ? "new-file" : String(Array.from(keys)[0] ?? "new-file"))
        }
      >
        <ListBox.Section>
          <Header>Actions</Header>
          <ListBox.Item id="new-file" textValue="New file">
            New file
            <ListBox.ItemIndicator />
          </ListBox.Item>
          <ListBox.Item id="open-file" textValue="Open file">
            Open file
            <ListBox.ItemIndicator />
          </ListBox.Item>
        </ListBox.Section>
        <Separator />
        <ListBox.Section>
          <Header>More</Header>
          <ListBox.Item id="duplicate-file" textValue="Duplicate" variant="danger">
            Duplicate
            <ListBox.ItemIndicator />
          </ListBox.Item>
        </ListBox.Section>
      </ListBox>
      <Value>Selected: {selected}</Value>
      <VariantLabel>List variants</VariantLabel>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["default", "danger"] as const).map((variant) => (
          <ListBox
            key={variant}
            aria-label={`${variant} list variant`}
            variant={variant}
            selectionMode="single"
          >
            <ListBox.Item id={`${variant}-first`} textValue="First">
              First
              <ListBox.ItemIndicator />
            </ListBox.Item>
            <ListBox.Item id={`${variant}-second`} textValue="Danger" variant="danger">
              Danger
              <ListBox.ItemIndicator />
            </ListBox.Item>
          </ListBox>
        ))}
      </div>
    </Demo>
  );
}

function TagDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [selected, setSelected] = useState<string[]>(["calendar"]);
  return (
    <Demo
      id="tag-group"
      title="TagGroup and Tag"
      exportsList={["TagGroup", "Tag"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {(["default", "surface"] as const).map((variant) => (
        <div key={variant}>
          <VariantLabel>{variant}</VariantLabel>
          <TagGroup
            aria-label={`${variant} tags`}
            variant={variant}
            selectionMode="multiple"
            selectedKeys={selected}
            onSelectionChange={(keys) =>
              setSelected(
                keys === "all" ? ["calendar", "forms", "collections"] : Array.from(keys, String),
              )
            }
          >
            <TagGroup.List>
              <Tag id="calendar">Calendar</Tag>
              <Tag id="forms">Forms</Tag>
              <Tag id="collections">Collections</Tag>
            </TagGroup.List>
          </TagGroup>
        </div>
      ))}
      <VariantLabel>Sizes</VariantLabel>
      <div className="flex flex-wrap gap-2">
        {SIZES.map((size) => (
          <TagGroup key={size} aria-label={`${size} tag`} size={size} selectionMode="single">
            <TagGroup.List>
              <Tag id={size}>{size}</Tag>
            </TagGroup.List>
          </TagGroup>
        ))}
      </div>
      <Value>Selected: {selected.join(", ") || "None"}</Value>
    </Demo>
  );
}

function ColorPickerDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [color, setColor] = useState(parseColor("#1E293B"));
  const [oklch, setOklch] = useState(() => fromColor(parseColor("#1E293B")));
  const [format, setFormat] = useState<"hex" | "rgb" | "hsl" | "hsb" | "oklch">("oklch");
  const changeOklch = (next: OklchValue) => {
    setOklch(next);
    setColor(parseColor(srgbHex(next)).toFormat("rgba").withChannelValue("alpha", color.getChannelValue("alpha")));
  };
  return (
    <Demo
      id="color-picker"
      title="ColorPicker, ColorArea and ColorSlider"
      exportsList={["ColorPicker", "ColorArea", "ColorSlider"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <label className="flex items-center gap-2 text-sm text-muted">
        Color format
        <select className="shape-pill bg-default px-3 py-1.5 text-foreground" value={format}
          onChange={(event) => setFormat(event.target.value as typeof format)}>
          {(["hex", "rgb", "hsl", "hsb", "oklch"] as const).map((item) => (
            <option key={item} value={item}>{item.toUpperCase()}</option>
          ))}
        </select>
      </label>
      <ColorPicker format={format} value={color} onChange={(next) => {setColor(next); setOklch(fromColor(next));}}>
        <ColorPicker.Trigger>
          <ColorSwatch color={color.toString("css")} size="md" />
          <Label>Choose a color</Label>
        </ColorPicker.Trigger>
        <ColorPicker.Popover className="glass-surface">
          <ColorSwatchPicker aria-label="Color presets" size="sm">
            {["#1E293B", "#F43F5E", "#D946EF", "#8B5CF6", "#3B82F6", "#10B981", "#F59E0B"].map((hex) => (
              <ColorSwatchPicker.Item key={hex} color={hex}>
                <ColorSwatchPicker.Swatch />
                <ColorSwatchPicker.Indicator />
              </ColorSwatchPicker.Item>
            ))}
          </ColorSwatchPicker>
          {format === "oklch" ? <OklchEditor value={oklch} onChange={changeOklch} /> : format === "hsl" ? <HslColorArea color={color} onChange={(next) => {setColor(next); setOklch(fromColor(next));}} /> : (
            <>
              <ColorArea
                key={format}
                aria-label={format === "rgb" ? "Red and green" : "Saturation and brightness"}
                className="w-full"
                colorSpace={format === "hex" ? "hsb" : format}
                xChannel={format === "rgb" ? "red" : "saturation"}
                yChannel={format === "rgb" ? "green" : "brightness"}
              >
                <ColorArea.Thumb />
              </ColorArea>
            </>
          )}
          {format === "hex" && <ColorPicker.ValueField format="hsb" />}
          {format !== "oklch" && <ColorPicker.ValueField />}
        </ColorPicker.Popover>
      </ColorPicker>
      <Value>{format === "oklch" ? `Current: oklch(${oklch.l}% ${oklch.c} ${oklch.h}) · sRGB: ${color.toString("hex")}` : `Current: ${color.toString("hex")}`}</Value>
    </Demo>
  );
}

function ColorFieldDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="color-field"
      title="ColorField and ColorInputGroup"
      exportsList={["ColorField", "ColorInputGroup"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {FIELD_VARIANTS.map((variant) => (
        <ColorField
          key={variant}
          aria-label={`${variant} color field`}
          defaultValue={parseColor("#3b82f6")}
        >
          <Label>{variant}</Label>
          <ColorInputGroup variant={variant}>
            <ColorInputGroup.Prefix>
              <Palette className="size-3.5 text-muted" />
            </ColorInputGroup.Prefix>
            <ColorInputGroup.Input />
          </ColorInputGroup>
        </ColorField>
      ))}
    </Demo>
  );
}

function SwatchDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="color-swatch"
      title="ColorSwatch and ColorSwatchPicker"
      exportsList={["ColorSwatch", "ColorSwatchPicker"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap gap-3">
        {(["circle", "square"] as const).map((shape) => (
          <div key={shape}>
            <VariantLabel>{shape}</VariantLabel>
            <div className="flex items-center gap-2">
              {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
                <ColorSwatch key={size} color="#3b82f6" shape={shape} size={size} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <ColorSwatchPicker aria-label="Pick a swatch" size="sm" defaultValue="#1E293B">
        {["#1E293B", "#f43f5e", "#8b5cf6", "#3b82f6", "#10b981"].map((hex) => (
          <ColorSwatchPicker.Item key={hex} color={hex}>
            <ColorSwatchPicker.Swatch />
            <ColorSwatchPicker.Indicator />
          </ColorSwatchPicker.Item>
        ))}
      </ColorSwatchPicker>
      <VariantLabel>Picker layouts and sizes</VariantLabel>
      <div className="flex flex-wrap gap-3">
        {(["grid", "stack"] as const).map((layout) => (
          <ColorSwatchPicker
            key={layout}
            aria-label={`${layout} swatch picker`}
            layout={layout}
            size="xs"
          >
            {["#f43f5e", "#3b82f6"].map((hex) => (
              <ColorSwatchPicker.Item key={hex} color={hex}>
                <ColorSwatchPicker.Swatch />
                <ColorSwatchPicker.Indicator />
              </ColorSwatchPicker.Item>
            ))}
          </ColorSwatchPicker>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
          <ColorSwatchPicker key={size} aria-label={`${size} swatch picker`} size={size}>
            {["#f43f5e", "#3b82f6"].map((hex) => (
              <ColorSwatchPicker.Item key={hex} color={hex}>
                <ColorSwatchPicker.Swatch />
                <ColorSwatchPicker.Indicator />
              </ColorSwatchPicker.Item>
            ))}
          </ColorSwatchPicker>
        ))}
      </div>
    </Demo>
  );
}

function SliderDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [value, setValue] = useState(62);
  return (
    <Demo
      id="slider-progress"
      title="Slider, ProgressBar, Meter and ProgressCircle"
      exportsList={["Slider", "ProgressBar", "Meter", "ProgressCircle"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Slider
        aria-label="Upload progress"
        minValue={0}
        maxValue={100}
        value={value}
        onChange={(next) => setValue(Array.isArray(next) ? (next[0] ?? 0) : next)}
      >
        <Label>Upload progress</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <ProgressBar aria-label="Upload progress" value={value}>
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      <Meter aria-label="Storage usage" value={value} minValue={0} maxValue={100}>
        <div className="flex justify-between text-xs">
          <Label>Storage used</Label>
          <Meter.Output>{value}%</Meter.Output>
        </div>
        <Meter.Track>
          <Meter.Fill />
        </Meter.Track>
      </Meter>
      <div className="flex items-center gap-3">
        <ProgressCircle aria-label="Storage used" value={value} maxValue={100}>
          <ProgressCircle.Track>
            <ProgressCircle.TrackCircle cx={18} cy={18} r={14} strokeWidth={3} />
            <ProgressCircle.FillCircle cx={18} cy={18} r={14} strokeWidth={3} />
          </ProgressCircle.Track>
        </ProgressCircle>
        <Value>{value}%</Value>
      </div>
      <VariantLabel>Progress colors</VariantLabel>
      <div className="space-y-2">
        {COLORS.map((color) => (
          <ProgressBar key={color} aria-label={`${color} progress`} color={color} size="sm" value={68}>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        ))}
      </div>
      <VariantLabel>Progress sizes</VariantLabel>
      <div className="space-y-2">
        {SIZES.map((size) => (
          <ProgressBar key={size} aria-label={`${size} progress`} size={size} value={68}>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        ))}
      </div>
      <VariantLabel>Meter colors and sizes</VariantLabel>
      <div className="space-y-2">
        {COLORS.map((color) => (
          <Meter key={color} aria-label={`${color} meter`} color={color} size="sm" value={68}>
            <Meter.Track>
              <Meter.Fill />
            </Meter.Track>
          </Meter>
        ))}
      </div>
      <div className="space-y-2">
        {SIZES.map((size) => (
          <Meter key={size} aria-label={`${size} meter`} size={size} value={68}>
            <Meter.Track>
              <Meter.Fill />
            </Meter.Track>
          </Meter>
        ))}
      </div>
      <VariantLabel>Progress circle colors and sizes</VariantLabel>
      <div className="flex flex-wrap gap-3">
        {COLORS.map((color) => (
          <ProgressCircle
            key={color}
            aria-label={`${color} circle`}
            color={color}
            size="sm"
            value={68}
          >
            <ProgressCircle.Track>
              <ProgressCircle.TrackCircle cx={18} cy={18} r={14} strokeWidth={3} />
              <ProgressCircle.FillCircle cx={18} cy={18} r={14} strokeWidth={3} />
            </ProgressCircle.Track>
          </ProgressCircle>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {SIZES.map((size) => (
          <ProgressCircle key={size} aria-label={`${size} circle`} size={size} value={68}>
            <ProgressCircle.Track>
              <ProgressCircle.TrackCircle cx={18} cy={18} r={14} strokeWidth={3} />
              <ProgressCircle.FillCircle cx={18} cy={18} r={14} strokeWidth={3} />
            </ProgressCircle.Track>
          </ProgressCircle>
        ))}
      </div>
    </Demo>
  );
}

function SpinnerDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="spinner-skeleton"
      title="Spinner and Skeleton"
      exportsList={["Spinner", "Skeleton"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap items-center gap-3">
        {COLORS.map((color) => (
          <Spinner
            key={color}
            aria-label={`${color} spinner`}
            color={color === "default" ? "current" : color}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {SIZES.map((size) => (
          <Spinner key={size} aria-label={`${size} spinner`} size={size} />
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="size-11" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-full" />
        </div>
      </div>
    </Demo>
  );
}

function TableDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="table"
      title="Table"
      exportsList={["Table"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {(["primary", "secondary"] as const).map((variant) => (
        <Table key={variant} aria-label={`${variant} token table`} variant={variant}>
          <Table.Content aria-label={`${variant} token table`}>
            <Table.Header>
              <Table.Column isRowHeader>Name</Table.Column>
              <Table.Column>Role</Table.Column>
            </Table.Header>
            <Table.Body>
              <Table.Row id={`${variant}-sample`}>
                <Table.Cell>Sample</Table.Cell>
                <Table.Cell>{variant}</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Content>
        </Table>
      ))}
    </Demo>
  );
}

function PaginationDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [page, setPage] = useState(1);
  return (
    <Demo
      id="pagination"
      title="Pagination"
      exportsList={["Pagination"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      {SIZES.map((size) => (
        <Pagination key={size} size={size}>
          <Pagination.Summary>Page {page} of 5</Pagination.Summary>
          <Pagination.Content>
            <Pagination.Item>
              <Pagination.Previous
                isDisabled={page === 1}
                onPress={() => setPage((current) => Math.max(1, current - 1))}
              >
                <Pagination.PreviousIcon />
                <span>Previous</span>
              </Pagination.Previous>
            </Pagination.Item>
            {[1, 2, 3, 4, 5].map((number) => (
              <Pagination.Item key={number}>
                <Pagination.Link isActive={page === number} onPress={() => setPage(number)}>
                  {number}
                </Pagination.Link>
              </Pagination.Item>
            ))}
            <Pagination.Item>
              <Pagination.Next
                isDisabled={page === 5}
                onPress={() => setPage((current) => Math.min(5, current + 1))}
              >
                <span>Next</span>
                <Pagination.NextIcon />
              </Pagination.Next>
            </Pagination.Item>
          </Pagination.Content>
        </Pagination>
      ))}
    </Demo>
  );
}

function PopoverDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Demo
      id="popover"
      title="Popover"
      exportsList={["Popover"]}
      description="Test controlled Popover and multi-placement / glass surface popovers."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Popover isOpen={open} onOpenChange={setOpen}>
        <Button variant="secondary">Open popover</Button>
        <Popover.Content placement="bottom start">
          <Popover.Dialog aria-label="Quick choice" className="flex flex-col gap-3">
            <Popover.Heading className="text-sm font-semibold">Quick choice</Popover.Heading>
            <p className="text-xs text-muted">Choose an action and close this popup.</p>
            <Button
              size="sm"
              variant="primary"
              onPress={() => {
                Toast.toast.success("Applied");
                setOpen(false);
              }}
            >
              Apply
            </Button>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
      <VariantLabel>Placements & glass surfaces</VariantLabel>
      <div className="flex flex-wrap gap-2">
        {PLACEMENTS.map((placement) => (
          <Popover key={placement}>
            <Button size="sm" variant="glass">
              {placement}
            </Button>
            <Popover.Content placement={placement} className="glass-surface">
              <Popover.Dialog aria-label={`${placement} popover`} className="space-y-1">
                <Popover.Heading className="text-xs font-semibold">
                  Placement: {placement}
                </Popover.Heading>
                <p className="text-xs text-muted">Droplet morphs along {placement} axis.</p>
              </Popover.Dialog>
            </Popover.Content>
          </Popover>
        ))}
      </div>
    </Demo>
  );
}

function ModalScrollSelectDemo() {
  return (
    <div className="mt-3 h-52 overflow-auto" aria-label="Modal scroll test">
      <div className="relative space-y-3 p-1" data-overlay-scroll-content="">
        <SelectSample variant="secondary" label="Scroll-linked select" />
        {Array.from({ length: 12 }, (_, index) => (
          <p key={index} className="py-2 text-sm text-muted">
            Scroll row {index + 1}
          </p>
        ))}
      </div>
    </div>
  );
}

function ModalDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [animation, setAnimation] = useState<"none" | "scale" | "trigger">("scale");
  const [surface, setSurface] = useState<"glass" | "opaque">("glass");
  return (
    <Demo
      id="modal"
      title="Modal"
      exportsList={["Modal"]}
      description="Compare glass and opaque dialog surfaces with each animation and backdrop."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap gap-2" aria-label="Modal animation mode">
        {(["none", "scale", "trigger"] as const).map((mode) => (
          <Button
            key={mode}
            size="sm"
            variant={animation === mode ? "primary" : "secondary"}
            aria-pressed={animation === mode}
            onPress={() => setAnimation(mode)}
          >
            animation: {mode}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Modal surface">
        {(["glass", "opaque"] as const).map((option) => (
          <Button key={option} size="sm" variant={surface === option ? "primary" : "secondary"}
            aria-pressed={surface === option} onPress={() => setSurface(option)}>
            surface: {option}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {BACKDROPS.map((variant) => (
          <Modal key={`${variant}-${animation}`} animation={animation}>
            <Button size="sm" variant="secondary">
              {variant}
            </Button>
            <Modal.Backdrop variant={variant}>
              <Modal.Container>
                <Modal.Dialog aria-label={`${variant} modal`} surface={surface}>
                  <Modal.Header>
                    <Modal.Heading>
                      {variant} modal ({animation})
                    </Modal.Heading>
                  </Modal.Header>
                  <Modal.Body>
                    <p className="text-sm text-muted">
                      Backdrop interaction and Escape close this dialog. Open the Select and scroll this body
                      to check native tracking and clipping.
                    </p>
                    <ModalScrollSelectDemo />
                  </Modal.Body>
                  <Modal.Footer>
                    <Button slot="close" variant="secondary">
                      Close
                    </Button>
                  </Modal.Footer>
                </Modal.Dialog>
              </Modal.Container>
            </Modal.Backdrop>
          </Modal>
        ))}
      </div>
    </Demo>
  );
}

function DrawerDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [placement, setPlacement] = useState<(typeof PLACEMENTS)[number]>("bottom");
  return (
    <Demo
      id="drawer"
      title="Drawer"
      exportsList={["Drawer"]}
      description="Rises with a spring when opening and slides out on close; opaque and fixed-radius blur backdrops use the same opacity-only 200ms fade. Compare all placements and backdrops."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap gap-1.5" aria-label="Drawer placement">
        {PLACEMENTS.map((side) => (
          <Button
            key={side}
            size="sm"
            variant={placement === side ? "primary" : "tertiary"}
            onPress={() => setPlacement(side)}
          >
            side: {side}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {BACKDROPS.map((variant) => (
          <Drawer key={`${variant}-${placement}`}>
            <Button size="sm" variant="secondary">
              {variant}
            </Button>
            <Drawer.Backdrop variant={variant}>
              <Drawer.Content placement={placement}>
                <Drawer.Dialog className="glass-surface">
                  <Drawer.Handle />
                  <Drawer.Header>
                    <Drawer.Heading>
                      {variant} drawer ({placement})
                    </Drawer.Heading>
                  </Drawer.Header>
                  <Drawer.Body>
                    <p className="text-sm text-muted">
                      A drawer can hold filters or details from the {placement} edge.
                    </p>
                  </Drawer.Body>
                  <Drawer.Footer>
                    <Button slot="close" variant="secondary">
                      Close
                    </Button>
                  </Drawer.Footer>
                </Drawer.Dialog>
              </Drawer.Content>
            </Drawer.Backdrop>
          </Drawer>
        ))}
      </div>
    </Demo>
  );
}

function AlertDialogDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [animation, setAnimation] = useState<"none" | "scale" | "trigger">("scale");
  return (
    <Demo
      id="alert-dialog"
      title="AlertDialog"
      exportsList={["AlertDialog"]}
      description="Compare scale spring vs center-symmetric trigger droplet morph across backdrop variants. Uses glass (Adaptive Glassmorphism) by default."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={animation === "scale" ? "primary" : "tertiary"}
          onPress={() => setAnimation("scale")}
        >
          Scale spring
        </Button>
        <Button
          size="sm"
          variant={animation === "trigger" ? "primary" : "tertiary"}
          onPress={() => setAnimation("trigger")}
        >
          Trigger morph
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {BACKDROPS.map((variant) => (
          <AlertDialog key={variant} animation={animation}>
            <AlertDialog.Trigger>
              <Button size="sm" variant="danger-soft">
                {variant}
              </Button>
            </AlertDialog.Trigger>
            <AlertDialog.Backdrop variant={variant}>
              <AlertDialog.Container>
                <AlertDialog.Dialog aria-label={`${variant} confirmation`}>
                  <AlertDialog.Header>
                    <AlertDialog.Icon status="warning" />
                    <AlertDialog.Heading>Confirm sample action</AlertDialog.Heading>
                  </AlertDialog.Header>
                  <AlertDialog.Body>
                    <p>This is a demo; no data will be deleted.</p>
                  </AlertDialog.Body>
                  <AlertDialog.Footer>
                    <Button slot="close" variant="secondary">
                      Cancel
                    </Button>
                    <Button
                      slot="close"
                      variant="danger"
                      onPress={() => Toast.toast.success("Confirmed")}
                    >
                      Confirm
                    </Button>
                  </AlertDialog.Footer>
                </AlertDialog.Dialog>
              </AlertDialog.Container>
            </AlertDialog.Backdrop>
          </AlertDialog>
        ))}
      </div>
    </Demo>
  );
}

function FormDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  const [name, setName] = useState("Design system");
  return (
    <Demo
      id="form"
      title="Form"
      exportsList={["Form", "Fieldset", "Description", "ErrorMessage", "FieldError"]}
      description="Edit the value and submit to show a toast."
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          Toast.toast.success(`Saved: ${name}`);
        }}
      >
        <Fieldset>
          <Fieldset.Legend>Project details</Fieldset.Legend>
          <Fieldset.Group>
            <TextField
              fullWidth
              aria-label="Project name"
              value={name}
              onChange={setName}
              isRequired
            >
              <Label>Project name</Label>
              <Description>Give this project a short name.</Description>
              <InputGroup fullWidth variant="secondary">
                <InputGroup.Input placeholder="Enter a name" />
              </InputGroup>
              <ErrorMessage>A project name is required.</ErrorMessage>
              <FieldError>Enter a valid project name.</FieldError>
            </TextField>
          </Fieldset.Group>
          <Fieldset.Actions>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </Fieldset.Actions>
        </Fieldset>
      </Form>
      <Value>Value: {name || "(empty)"}</Value>
    </Demo>
  );
}

function ToolbarDemo({
  onFocusComponent,
  isFocused,
}: {
  onFocusComponent?: (id: string) => void;
  isFocused?: boolean;
}) {
  return (
    <Demo
      id="toolbar"
      title="Toolbar and controls"
      exportsList={["Toolbar"]}
      onFocusComponent={onFocusComponent}
      isFocused={isFocused}
    >
      <Toolbar aria-label="Editing tools" className="flex items-center gap-2">
        <Button
          isIconOnly
          aria-label="Previous"
          variant="ghost"
          onPress={() => Toast.toast("Previous")}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button isIconOnly aria-label="Next" variant="ghost" onPress={() => Toast.toast("Next")}>
          <ChevronRight className="size-4" />
        </Button>
        <Separator orientation="vertical" className="h-6" />
        <Button isIconOnly aria-label="Search" variant="ghost" onPress={() => Toast.toast("Search")}>
          <Search className="size-4" />
        </Button>
        <Button
          isIconOnly
          aria-label="New file"
          variant="ghost"
          onPress={() => Toast.toast("New file")}
        >
          <FileText className="size-4" />
        </Button>
      </Toolbar>
    </Demo>
  );
}

export interface GroundUIShowcaseProps {
  activeCategory?: ComponentCategoryId;
  focusedComponentId?: string;
  searchQuery?: string;
  onSelectComponent?: (id: string) => void;
  hideG2LabSection?: boolean;
}

export function GroundUIShowcase({
  activeCategory = "all",
  focusedComponentId = "",
  searchQuery = "",
  onSelectComponent,
  hideG2LabSection = false,
}: GroundUIShowcaseProps = {}) {
  const visibleIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return new Set(
      GROUNDUI_COMPONENT_CATALOG.filter((item) => {
        if (focusedComponentId) {
          return item.id === focusedComponentId;
        }
        if (activeCategory !== "all" && item.category !== activeCategory) {
          return false;
        }
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.exports.some((exp) => exp.toLowerCase().includes(q)) ||
          item.subpathExports.some((sub) => sub.toLowerCase().includes(q))
        );
      }).map((item) => item.id),
    );
  }, [activeCategory, focusedComponentId, searchQuery]);

  const isVisible = (id: string) => visibleIds.has(id);
  const isFocused = Boolean(focusedComponentId);

  const actionsHasAny = [
    "button",
    "toggle-button",
    "feedback",
    "identity",
    "surface",
    "accordion",
    "disclosure",
    "tabs",
    "tooltip",
    "dropdown",
    "navigation",
  ].some(isVisible);

  const fieldsHasAny = [
    "input",
    "search-field",
    "select",
    "autocomplete",
    "choice",
    "number-otp",
    "date-time-field",
    "form",
  ].some(isVisible);

  const datesColorsHasAny = [
    "date-picker",
    "date-range-picker",
    "calendar",
    "color-picker",
    "color-field",
    "color-swatch",
  ].some(isVisible);

  const collectionsHasAny = [
    "list-box",
    "tag-group",
    "slider-progress",
    "spinner-skeleton",
    "table",
    "pagination",
    "toolbar",
    "scroll-shadow",
    "typography",
    "empty-state",
  ].some(isVisible);

  const overlaysHasAny = ["popover", "modal", "drawer", "alert-dialog"].some(isVisible);

  return (
    <div className="space-y-8" id="groundui-showcase">
      <InteractivePropPlayground />

      {actionsHasAny && (
        <Section title="Actions and surfaces" categoryId="actions-surfaces">
          {isVisible("button") && (
            <ButtonDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("toggle-button") && (
            <ToggleDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("feedback") && (
            <FeedbackDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("identity") && (
            <IdentityDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("surface") && (
            <SurfaceDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("accordion") && (
            <AccordionDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("disclosure") && (
            <DisclosureDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("tabs") && <TabsDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />}
          {isVisible("tooltip") && (
            <TooltipDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("dropdown") && (
            <DropdownDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("navigation") && (
            <NavigationDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
        </Section>
      )}

      {fieldsHasAny && (
        <Section title="Fields and selection" categoryId="fields-selection">
          {isVisible("input") && (
            <InputDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("search-field") && (
            <SearchDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("select") && (
            <SelectDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("autocomplete") && (
            <AutocompleteDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("choice") && (
            <ChoiceDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("number-otp") && (
            <NumberDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("date-time-field") && (
            <DateTimeFieldDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("form") && <FormDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />}
        </Section>
      )}

      {datesColorsHasAny && (
        <Section title="Dates and colors" categoryId="dates-colors">
          {isVisible("date-picker") && (
            <DatePickerDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("time-picker") && (
            <TimePickerDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("date-range-picker") && (
            <RangePickerDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("calendar") && (
            <CalendarDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("color-picker") && (
            <ColorPickerDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("color-field") && (
            <ColorFieldDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("color-swatch") && (
            <SwatchDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
        </Section>
      )}

      {collectionsHasAny && (
        <Section title="Collections and data" categoryId="collections-data">
          {isVisible("list-box") && (
            <ListBoxDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("tag-group") && (
            <TagDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("slider-progress") && (
            <SliderDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("spinner-skeleton") && (
            <SpinnerDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("table") && (
            <TableDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("pagination") && (
            <PaginationDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("toolbar") && (
            <ToolbarDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("scroll-shadow") && (
            <ScrollShadowDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("typography") && (
            <TypographyDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("empty-state") && (
            <EmptyStateDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
        </Section>
      )}

      {overlaysHasAny && (
        <Section title="Overlays" categoryId="overlays">
          {isVisible("popover") && (
            <PopoverDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("modal") && (
            <ModalDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("drawer") && (
            <DrawerDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
          {isVisible("alert-dialog") && (
            <AlertDialogDemo onFocusComponent={onSelectComponent} isFocused={isFocused} />
          )}
        </Section>
      )}

      {!hideG2LabSection && !focusedComponentId && activeCategory === "all" && !searchQuery && (
        <UnifiedG2MorphShowcase />
      )}
    </div>
  );
}
