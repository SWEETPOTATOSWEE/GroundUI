"use client";

import dynamic from "next/dynamic";
import type { ColorsPageViewProps } from "./ColorsPageView";

export const ColorsWorkbench = dynamic<ColorsPageViewProps>(
  () => import("./ColorsPageView").then((module) => module.ColorsPageView),
  { ssr: false },
);
