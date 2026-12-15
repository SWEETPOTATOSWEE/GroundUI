import {readFileSync, readdirSync} from "node:fs";
import {resolve, join} from "node:path";
import postcss from "postcss";
import {describe, expect, it, vi} from "vitest";
import {ToastQueue} from "../../vendor/groundui/packages/react/src/components/toast/toast-queue";

const stylesRoot = resolve("../vendor/groundui/packages/styles");
function cssFiles(directory: string): string[] {
  return readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) return ["dist", "node_modules"].includes(entry.name) ? [] : cssFiles(file);
    return entry.name.endsWith(".css") ? [file] : [];
  });
}

describe("GroundUI motion replacement baseline", () => {
  it("paints shared glass side outlines inside the border box throughout mask animation", () => {
    const css = postcss.parse(readFileSync(join(stylesRoot, "components/surface.css"), "utf8"));
    const glass = css.nodes.find((node) => node.type === "rule" && node.selector === ".glass-surface") as postcss.Rule;
    const outline = glass.nodes.find((node) => node.type === "rule" && node.selector === '& > [data-slot="glass-outline"]') as postcss.Rule;
    expect(outline.nodes.find((node) => node.type === "decl" && node.prop === "inset")).toMatchObject({value: "0"});
  });
  it.each(["select", "autocomplete"])("keeps %s hover shapes out of redundant curved scroll masks without adding spacing", (component) => {
    const css = postcss.parse(readFileSync(join(stylesRoot, "components", `${component}.css`), "utf8"));
    const popup = css.nodes.find((node) => node.type === "rule" && node.selector === `.${component}__popover`) as postcss.Rule;
    const outerUtilities = popup.nodes.filter((node) => node.type === "atrule" && node.name === "apply")
      .map((node) => (node as postcss.AtRule).params).join(" ");
    expect(outerUtilities).toContain("overflow-visible");
    expect(outerUtilities).toContain("shape-squircle shape-radius-select-popup");
    expect(popup.nodes.find((node) => node.type === "decl" && node.prop === "padding")).toMatchObject({value: "var(--shape-inset-select-popup)"});
    const collections: postcss.Rule[] = [];
    popup.walkRules((rule) => {if (rule.selector.includes("list-box") && !rule.selector.includes("item")) collections.push(rule);});
    const utilities = collections.flatMap((rule) => rule.nodes.filter((node) => node.type === "atrule" && node.name === "apply")
      .map((node) => (node as postcss.AtRule).params)).join(" ");
    expect(utilities).toContain("shape-none");
    expect(utilities).not.toContain("shape-concentric");
    expect(utilities).toContain("p-0");
    const scrolls = utilities.includes("overflow-y-auto") || collections.some((rule) => rule.nodes.some(
      (node) => node.type === "decl" && node.prop === "overflow-y" && node.value === "auto",
    ));
    expect(scrolls).toBe(true);
    expect(readFileSync(join(stylesRoot, "themes/default/variables.css"), "utf8")).toContain("--shape-inset-select-popup: 0.375rem;");
  });

  it("keeps keyboard rings outside collection items", () => {
    for (const component of ["list-box-item", "menu-item"]) {
      const css = postcss.parse(readFileSync(join(stylesRoot, "components", `${component}.css`), "utf8"));
      const focus: postcss.Rule[] = [];
      css.walkRules((rule) => {if (rule.selector.includes('data-focus-visible="true"')) focus.push(rule);});
      expect(focus.some((rule) => rule.nodes.some((node) => node.type === "atrule" && node.name === "apply" && node.params.includes("status-focused") && !node.params.includes("ring-inset")))).toBe(true);
    }
  });

  it("has no legacy CSS playback or animation utilities in the fork sources", () => {
    const violations: string[] = [];
    for (const file of cssFiles(stylesRoot)) {
      const root = postcss.parse(readFileSync(file, "utf8"));
      root.walkDecls((d) => {
        if (/^(animation|transition)(-|$)|^--animate-/.test(d.prop) && !(file === join(stylesRoot, "utilities/index.css") && d.prop === "animation" && (d.value.startsWith("focus-ring-enter ") || d.value === "none"))) violations.push(`${file}: ${d.prop}`);
      });
      root.walkAtRules((r) => {
        if ((/keyframes$/.test(r.name) && !(file === join(stylesRoot, "utilities/index.css") && r.params === "focus-ring-enter")) || r.name === "starting-style") violations.push(`${file}: @${r.name}`);
        if (r.name === "apply" && /(?:^|\s|:)(animate-|transition(?:-|\s)|duration-|delay-|fade-(in|out)|slide-(in|out)|zoom-(in|out))/.test(r.params)) violations.push(`${file}: ${r.params}`);
      });
    }
    expect(violations).toEqual([]);
  });

  it("removes a dismissed toast immediately and calls onClose once", () => {
    const queue = new ToastQueue<{title: string}>();
    const onClose = vi.fn();
    try {
      const key = queue.add({title: "Immediate"}, {timeout: 0, onClose});
      queue.close(key);
      queue.close(key);
      expect(queue.visibleToasts).toHaveLength(0);
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      queue.destroy();
    }
  });

  it("preserves in-place toast updates and drains the stack without exit waits", () => {
    const queue = new ToastQueue<{title: string}>();
    const closed = vi.fn();
    try {
      const first = queue.add({title: "First"}, {timeout: 0, onClose: closed});
      queue.add({title: "Second"}, {timeout: 0, onClose: closed});
      expect(queue.update(first, {title: "Updated"})).toBe(true);
      expect(queue.visibleToasts.find((toast) => toast.key === first)?.content.title).toBe("Updated");
      queue.clear();
      expect(queue.visibleToasts).toHaveLength(0);
      expect(closed).toHaveBeenCalledTimes(2);
    } finally {
      queue.destroy();
    }
  });
});
