// @vitest-environment jsdom
import React, { useState } from "react";
import { describe, it, expect, beforeAll, vi, afterEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Providers } from "./providers";
import {
  Modal,
  Button,
  Autocomplete,
  SearchField,
  ListBox,
  toast,
} from "@groundui/react";
import {
  THEME_TOKEN_NAMES,
  THEME_TOKEN_DEFAULT_STORAGE_KEYS,
  THEME_TOKEN_STORAGE_KEYS,
  THEME_TOKEN_UPDATE_EVENT,
} from "./lib/brandTokens";
import ThemeTokenProvider from "./app/components/ThemeTokenProvider";

beforeAll(() => {
  if (typeof window.CSS === "undefined") {
    // @ts-expect-error Mocking CSS namespace
    window.CSS = {};
  }
  if (typeof window.CSS.escape !== "function") {
    window.CSS.escape = (value: string) => value.replace(/([^\w-])/g, "\\$1");
  }
  if (typeof window.CSS.supports !== "function") {
    window.CSS.supports = () => false;
  }

  if (typeof window.ResizeObserver === "undefined") {
    class MockResizeObserver {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    global.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  }

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => {
  act(() => {
    toast.clear();
  });
});

function GroundUIV3ModalTest() {
  return (
    <Modal>
      <Modal.Trigger data-testid="open-modal-trigger">
        <Button data-testid="open-modal-btn">Open Modal</Button>
      </Modal.Trigger>
      <Modal.Backdrop data-testid="modal-backdrop">
        <Modal.Container>
          <Modal.Dialog aria-label="Test Characterization Dialog" data-testid="modal-dialog">
            {({ close }) => (
              <>
                <Modal.Header>
                  <Modal.Heading>Test Heading</Modal.Heading>
                  <Modal.CloseTrigger data-testid="modal-close-icon">
                    Close Icon
                  </Modal.CloseTrigger>
                </Modal.Header>
                <Modal.Body>
                  <p>Modal body content</p>
                </Modal.Body>
                <Modal.Footer>
                  <Button data-testid="close-modal-btn" onPress={close}>
                    Close Button
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

function GroundUIV3AutocompleteTest({
  onSelectionChange,
  variant,
}: {
  onSelectionChange?: (val: string | null) => void;
  variant?: React.ComponentProps<typeof Autocomplete>["variant"];
}) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Autocomplete
      aria-label="Timezone"
      placeholder="Select timezone"
      variant={variant}
      dynamicPress={false}
      value={selectedKey}
      onChange={(key) => {
        const val = key === null ? null : String(key);
        setSelectedKey(val);
        onSelectionChange?.(val);
      }}
    >
      <Autocomplete.Trigger data-testid="autocomplete-trigger">
        <Autocomplete.Value data-testid="autocomplete-value" />
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <Autocomplete.Popover aria-label="Timezone Popover">
        <Autocomplete.Filter
          filter={(text, inputValue) =>
            text.toLowerCase().includes(inputValue.trim().toLowerCase())
          }
        >
          <SearchField aria-label="Timezone search">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input
                data-testid="autocomplete-search-input"
                placeholder="Search timezone"
              />
            </SearchField.Group>
          </SearchField>
          <ListBox data-testid="autocomplete-listbox">
            <ListBox.Item id="UTC" textValue="UTC">
              UTC
            </ListBox.Item>
            <ListBox.Item id="Asia/Seoul" textValue="Asia/Seoul">
              Asia/Seoul
            </ListBox.Item>
            <ListBox.Item id="America/New_York" textValue="America/New_York">
              America/New_York
            </ListBox.Item>
          </ListBox>
        </Autocomplete.Filter>
      </Autocomplete.Popover>
    </Autocomplete>
  );
}

describe("Providers Characterization", () => {
  it("renders children, ToastProvider, and ThemeTokenProvider", async () => {
    await act(async () => {
      render(
        <Providers>
          <div data-testid="child-element">Hello World</div>
        </Providers>,
      );
    });

    expect(screen.getByTestId("child-element")).toBeTruthy();
    expect(screen.getByTestId("child-element").textContent).toBe("Hello World");
  });

  describe("Modal GroundUI v3 Official Structure", () => {
    it("handles Modal open, Escape close, and trigger focus restoration", async () => {
      const user = userEvent.setup();
      await act(async () => {
        render(
          <Providers>
            <GroundUIV3ModalTest />
          </Providers>,
        );
      });

      const trigger = screen.getByTestId("open-modal-trigger");
      expect(screen.queryByText("Modal body content")).toBeNull();

      await user.click(trigger);
      expect(screen.getByText("Modal body content")).toBeTruthy();
      expect(screen.getByLabelText("Test Characterization Dialog")).toBeTruthy();

      await user.keyboard("{Escape}");
      await waitFor(() => {
        expect(screen.queryByText("Modal body content")).toBeNull();
      });

      await waitFor(() => {
        expect(document.activeElement).toBe(trigger);
      });
    });

    it("handles Modal close via close button and close icon trigger paths", async () => {
      const user = userEvent.setup();
      await act(async () => {
        render(
          <Providers>
            <GroundUIV3ModalTest />
          </Providers>,
        );
      });

      const trigger = screen.getByTestId("open-modal-trigger");

      await user.click(trigger);
      expect(screen.getByText("Modal body content")).toBeTruthy();
      const closeBtn = screen.getByTestId("close-modal-btn");
      await user.click(closeBtn);
      await waitFor(() => {
        expect(screen.queryByText("Modal body content")).toBeNull();
      });

      await user.click(trigger);
      expect(screen.getByText("Modal body content")).toBeTruthy();
      const closeIcon = screen.getByTestId("modal-close-icon");
      await user.click(closeIcon);
      await waitFor(() => {
        expect(screen.queryByText("Modal body content")).toBeNull();
      });
    });
  });

  describe("Autocomplete Integration", () => {
    it.each(["primary", "secondary", "ghost", "glass", "liquid-glass"] as const)("focuses the %s autocomplete search on open and filters without clicking the input", async (variant) => {
      const user = userEvent.setup();
      const onSelectionChange = vi.fn();

      await act(async () => {
        render(
          <Providers>
            <GroundUIV3AutocompleteTest onSelectionChange={onSelectionChange} variant={variant} />
          </Providers>,
        );
      });

      const trigger = screen.getByTestId("autocomplete-trigger");
      expect(trigger).toBeTruthy();

      await user.click(trigger);

      const searchInput = await screen.findByTestId("autocomplete-search-input");
      expect(document.activeElement).toBe(searchInput);
      await waitFor(() => {
        expect(searchInput.closest('[data-slot="autocomplete-popover"]')?.style.pointerEvents).toBe("");
      });

      await user.keyboard("Seoul");

      const seoulOption = screen.getByRole("option", { name: "Asia/Seoul" });
      expect(seoulOption).toBeTruthy();
      expect(screen.queryByRole("option", { name: "UTC" })).toBeNull();

      await user.click(seoulOption);

      await waitFor(() => {
        expect(onSelectionChange).toHaveBeenCalledWith("Asia/Seoul");
      });
      expect(screen.getByTestId("autocomplete-value").textContent).toBe("Asia/Seoul");
    });
  });

  describe("ThemeTokenProvider Cleanup Fidelity", () => {
    it("cleans up legacy CSS variables and legacy localStorage keys on mount", async () => {
      const root = document.documentElement;

      THEME_TOKEN_NAMES.forEach((name) => {
        root.style.setProperty(`--${name}`, "rgb(1, 2, 3)");
        root.style.setProperty(`--${name}-raw`, "1, 2, 3");
        root.style.setProperty(`--${name}-h`, "200");
      });

      const legacyKeys = [
        THEME_TOKEN_STORAGE_KEYS.light,
        THEME_TOKEN_STORAGE_KEYS.dark,
        THEME_TOKEN_DEFAULT_STORAGE_KEYS.light,
        THEME_TOKEN_DEFAULT_STORAGE_KEYS.dark,
      ];
      legacyKeys.forEach((key) => {
        window.localStorage.setItem(key, "legacy_token_data");
      });

      await act(async () => {
        render(<ThemeTokenProvider />);
      });

      THEME_TOKEN_NAMES.forEach((name) => {
        expect(root.style.getPropertyValue(`--${name}`)).toBe("");
        expect(root.style.getPropertyValue(`--${name}-raw`)).toBe("");
        expect(root.style.getPropertyValue(`--${name}-h`)).toBe("");
      });

      legacyKeys.forEach((key) => {
        expect(window.localStorage.getItem(key)).toBeNull();
      });
    });
  });

  describe("ToastProvider Generation & Cleanup", () => {
    it("creates, queries, and clears toast notifications through ToastProvider", async () => {
      await act(async () => {
        render(
          <Providers>
            <div data-testid="toast-root">App Content</div>
          </Providers>,
        );
      });

      act(() => {
        toast("Appointment confirmed", {
          description: "Doctor visit tomorrow at 10:00 AM",
        });
      });

      await waitFor(() => {
        expect(screen.getByText("Appointment confirmed")).toBeTruthy();
        expect(screen.getByText("Doctor visit tomorrow at 10:00 AM")).toBeTruthy();
      });

      act(() => {
        toast.clear();
      });

      await waitFor(() => {
        expect(screen.queryByText("Appointment confirmed")).toBeNull();
      });
    });
  });
});
