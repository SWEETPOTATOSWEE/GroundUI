import { afterAll, afterEach } from "vitest";

type ConsoleExpectation = {
  matcher: string | RegExp;
  count: number;
  type: "warn" | "error";
};

const INSTALLED_KEY = Symbol.for("__TEST_WARNING_GATE_INSTALLED__");
const EXPECTATIONS_KEY = Symbol.for("__TEST_WARNING_GATE_EXPECTATIONS__");
const VIOLATIONS_KEY = Symbol.for("__TEST_WARNING_GATE_VIOLATIONS__");

interface WarningGateGlobalState {
  [INSTALLED_KEY]?: boolean;
  [EXPECTATIONS_KEY]?: ConsoleExpectation[];
  [VIOLATIONS_KEY]?: string[];
}

const state = globalThis as unknown as WarningGateGlobalState;

if (!state[EXPECTATIONS_KEY]) {
  state[EXPECTATIONS_KEY] = [];
}
if (!state[VIOLATIONS_KEY]) {
  state[VIOLATIONS_KEY] = [];
}

const activeExpectations: ConsoleExpectation[] = state[EXPECTATIONS_KEY]!;
const violations: string[] = state[VIOLATIONS_KEY]!;

export async function withExpectedConsoleWarn<T>(
  matcher: string | RegExp,
  fn: () => Promise<T> | T,
  count = 1,
): Promise<T> {
  const expectation: ConsoleExpectation = { matcher, count, type: "warn" };
  activeExpectations.push(expectation);
  try {
    const result = await fn();
    if (expectation.count > 0) {
      throw new Error(
        `[WarningGate] Scoped expectation was not fulfilled: warn "${String(matcher)}" (remaining: ${expectation.count})`,
      );
    }
    return result;
  } finally {
    const idx = activeExpectations.indexOf(expectation);
    if (idx !== -1) activeExpectations.splice(idx, 1);
  }
}

export async function withExpectedConsoleError<T>(
  matcher: string | RegExp,
  fn: () => Promise<T> | T,
  count = 1,
): Promise<T> {
  const expectation: ConsoleExpectation = { matcher, count, type: "error" };
  activeExpectations.push(expectation);
  try {
    const result = await fn();
    if (expectation.count > 0) {
      throw new Error(
        `[WarningGate] Scoped expectation was not fulfilled: error "${String(matcher)}" (remaining: ${expectation.count})`,
      );
    }
    return result;
  } finally {
    const idx = activeExpectations.indexOf(expectation);
    if (idx !== -1) activeExpectations.splice(idx, 1);
  }
}

function matchesExpectation(text: string, type: "warn" | "error"): boolean {
  for (let i = 0; i < activeExpectations.length; i += 1) {
    const exp = activeExpectations[i];
    if (exp.type !== type) continue;
    let isMatch = false;
    if (typeof exp.matcher === "string") {
      isMatch = text.includes(exp.matcher);
    } else if (exp.matcher instanceof RegExp) {
      if (exp.matcher.global || exp.matcher.sticky) {
        exp.matcher.lastIndex = 0;
      }
      isMatch = exp.matcher.test(text);
    }
    if (isMatch) {
      exp.count -= 1;
      if (exp.count <= 0) {
        activeExpectations.splice(i, 1);
      }
      return true;
    }
  }
  return false;
}

function formatConsoleArgs(args: unknown[]): string {
  return args
    .map((a) => {
      if (typeof a === "string") return a;
      if (a === undefined) return "undefined";
      if (a === null) return "null";
      if (a instanceof Error) return a.stack || a.message;
      if (typeof a === "symbol" || typeof a === "bigint" || typeof a === "function") {
        return a.toString();
      }
      try {
        const json = JSON.stringify(a);
        return json !== undefined ? json : String(a);
      } catch {
        return String(a);
      }
    })
    .join(" ");
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Auto-install immediately upon module evaluation in jsdom environment
if (typeof window !== "undefined" && !state[INSTALLED_KEY]) {
  state[INSTALLED_KEY] = true;

  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);

  console.error = (...args: unknown[]) => {
    originalError(...args);
    const text = formatConsoleArgs(args);

    if (!matchesExpectation(text, "error")) {
      violations.push(`Unexpected console.error:\n${text}`);
    }
  };

  console.warn = (...args: unknown[]) => {
    originalWarn(...args);
    const text = formatConsoleArgs(args);

    if (!matchesExpectation(text, "warn")) {
      violations.push(`Unexpected console.warn:\n${text}`);
    }
  };

  afterEach(() => {
    const unfulfilled = activeExpectations.filter((exp) => exp.count > 0);
    activeExpectations.length = 0;

    if (violations.length > 0) {
      const messages = [...violations];
      violations.length = 0;
      throw new Error(
        `[WarningGate] Test failed due to unexpected console warnings/errors:\n${messages.join("\n")}`,
      );
    }

    if (unfulfilled.length > 0) {
      throw new Error(
        `[WarningGate] Test had unfulfilled console expectations:\n${unfulfilled
          .map((e) => `${e.type}: ${String(e.matcher)} (remaining: ${e.count})`)
          .join("\n")}`,
      );
    }
  });

  afterAll(async () => {
    // Flush microtasks
    await new Promise<void>((resolve) => queueMicrotask(resolve));

    if (violations.length > 0) {
      const messages = [...violations];
      violations.length = 0;
      throw new Error(
        `[WarningGate] Test suite failed due to residual console warnings/errors:\n${messages.join("\n")}`,
      );
    }
  });
}
