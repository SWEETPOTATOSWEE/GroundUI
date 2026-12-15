"use client";

import { useEffect, type ReactNode } from "react";
import { ToastProvider } from "@groundui/react";
import ThemeTokenProvider from "./app/components/ThemeTokenProvider";
import { installShapeRuntime } from "./lib/shape-system/runtime";

type ProvidersProps = {
  children: ReactNode;
};

export function Providers({ children }: ProvidersProps) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    return installShapeRuntime(document);
  }, []);

  return (
    <>
      <ThemeTokenProvider />
      <ToastProvider placement="bottom" />
      {children}
    </>
  );
}
