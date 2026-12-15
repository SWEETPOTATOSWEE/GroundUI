import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const tabsVariants = tv({
  defaultVariants: {
    align: "center",
    variant: "primary",
  },
  slots: {
    base: "tabs",
    scrollNext: "tabs__list-container__scroll-next",
    scrollPrev: "tabs__list-container__scroll-prev",
    scroller: "tabs__list-container__scroller",
    separator: "tabs__separator",
    tab: "tabs__tab",
    tabIcon: "tabs__tab-icon",
    tabIndicator: "tabs__indicator",
    tabLabel: "tabs__tab-label",
    tabList: "tabs__list",
    tabListContainer: "tabs__list-container",
    tabPanel: "tabs__panel",
  },
  variants: {
    align: {
      center: {}, // No class as the base already centers tab content
      end: {
        base: "tabs--align-end",
      },
      start: {
        base: "tabs--align-start",
      },
    },
    noScroll: {
      true: {
        base: "tabs--no-scroll",
      },
    },
    variant: {
      ghost: {base: "tabs--ghost", tab: "tabs__tab--ghost", tabListContainer: "tabs__list-container--ghost", tabIndicator: "tabs__indicator--ghost"},
      glass: {
        base: "tabs--glass",
      },
      "liquid-glass": {
        base: "tabs--liquid-glass",
      },
      primary: {},
      secondary: {
        base: "tabs--secondary",
      },
    },
  },
});

// Render props that should be excluded from TabsVariants (framework-specific)
type TabsRenderPropsKeys = "selectedKey";

export type TabsVariants = Omit<VariantProps<typeof tabsVariants>, TabsRenderPropsKeys>;
