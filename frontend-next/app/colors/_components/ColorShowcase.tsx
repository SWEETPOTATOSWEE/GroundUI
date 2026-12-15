"use client";

import { Filter, Layers } from "lucide-react";
import { ColorScaleRibbon } from "./ColorScaleRibbon";
import { ColorTokenCard } from "./ColorTokenCard";
import {
  SCALE_FAMILIES,
  type ColorTokenItem,
  type TokenCategory,
} from "../_lib/tokenCatalog";
import type { ThemeMode } from "@/app/theme/theme-mode";

const CATEGORY_NAMES: Record<Exclude<TokenCategory, "all">, string> = {
  brand: "Brand & Primary Colors",
  "calendar-priority": "Calendar & Priority Colors",
  "groundui-surfaces": "GroundUI Surfaces & Base",
  "groundui-feedback": "GroundUI Feedback & Status",
  "groundui-forms": "GroundUI Forms & Controls",
  scales: "Color Scales (50–900)",
  gcal: "Google Calendar Tokens",
};

const CATEGORY_ORDER: Array<Exclude<TokenCategory, "all">> = [
  "brand",
  "calendar-priority",
  "groundui-surfaces",
  "groundui-feedback",
  "groundui-forms",
  "scales",
  "gcal",
];

interface ColorShowcaseProps {
  tokens: ColorTokenItem[];
  themeMode: ThemeMode;
}

interface TokenSection {
  title: string;
  description?: string;
  tokens: ColorTokenItem[];
}

interface TokenGroup {
  category: Exclude<TokenCategory, "all">;
  sections: TokenSection[];
  tokens: ColorTokenItem[];
}

export function ColorShowcase({ tokens, themeMode }: ColorShowcaseProps) {
  const groups = new Map<
    Exclude<TokenCategory, "all">,
    { tokens: ColorTokenItem[]; sections: Map<string, TokenSection> }
  >();

  tokens.forEach((token) => {
    if (token.category === "all") return;

    if (!groups.has(token.category)) {
      groups.set(token.category, { tokens: [], sections: new Map() });
    }

    const group = groups.get(token.category)!;
    group.tokens.push(token);

    if (token.isScale) return;

    if (!group.sections.has(token.sectionTitle)) {
      group.sections.set(token.sectionTitle, {
        title: token.sectionTitle,
        description: token.sectionDescription,
        tokens: [],
      });
    }
    group.sections.get(token.sectionTitle)!.tokens.push(token);
  });

  const orderedGroups: TokenGroup[] = [];
  CATEGORY_ORDER.forEach((category) => {
    const group = groups.get(category);
    if (group) {
      orderedGroups.push({
        category,
        tokens: group.tokens,
        sections: Array.from(group.sections.values()),
      });
    }
  });

  if (tokens.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center shape-squircle shape-radius-surface border border-dashed border-separator py-16 text-center">
        <Filter className="mb-2 size-8 text-muted opacity-50" />
        <p className="text-sm font-semibold text-foreground">No color tokens found</p>
        <p className="mt-1 text-xs text-muted">Clear the search or choose another group.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12" data-testid="color-showcase">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Showing <strong className="text-foreground">{tokens.length}</strong> tokens across{" "}
          <strong className="text-foreground">{orderedGroups.length}</strong> groups
        </span>
      </div>

      {orderedGroups.map((group) => (
        <section key={group.category} className="space-y-6">
          <div className="flex items-center gap-2 border-b-2 border-primary/20 pb-2">
            <Layers className="size-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">{CATEGORY_NAMES[group.category]}</h2>
            <span className="shape-pill bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
              {group.tokens.length}
            </span>
          </div>

          {group.category === "scales" ? (
            <div className="divide-y divide-separator">
              {SCALE_FAMILIES.filter((family) =>
                group.tokens.some((token) => token.scaleGroup === family),
              ).map((family) => (
                <ColorScaleRibbon key={family} family={family} />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-separator">
              {group.sections.map((section) => (
                <section
                  key={section.title}
                  className="grid gap-4 py-5 first:pt-1 lg:grid-cols-12"
                >
                  <div className="space-y-1 lg:col-span-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-foreground">{section.title}</h3>
                      <span className="shape-pill bg-background px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {section.tokens.length} tokens
                      </span>
                    </div>
                    {section.description && (
                      <p className="text-xs leading-5 text-muted">{section.description}</p>
                    )}
                  </div>

                  <div className="divide-y divide-separator/60 lg:col-span-9 lg:border-l lg:border-separator/60 lg:pl-6">
                    {section.tokens.map((token) => (
                      <ColorTokenCard key={token.id} token={token} themeMode={themeMode} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
