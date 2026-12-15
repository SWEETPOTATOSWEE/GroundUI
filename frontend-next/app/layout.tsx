import type { Metadata } from "next";
import Script from "next/script";
import "../styles/global/entry.css";
import { getThemeTokenCss } from "./lib/brandTokens";
import { cn } from "@/lib/utils";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "Custom GroundUI & Shape System",
    template: "%s | Custom GroundUI",
  },
  description: "Vendored GroundUI fork with Unified G2 Shape System and spring motion showcase",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeTokenCss = getThemeTokenCss();
  const lowSpecModeEnabled = process.env.NEXT_PUBLIC_LOW_SPEC_MODE === "true";

  return (
    <html
      lang="ko"
      data-low-spec={lowSpecModeEnabled ? "true" : undefined}
      suppressHydrationWarning
      className={cn("font-sans")}
    >
      <head>
        <style id="theme-token-css" dangerouslySetInnerHTML={{ __html: themeTokenCss }} />
      </head>
      <body suppressHydrationWarning className="min-h-screen font-sans antialiased">
        <Script src="/bootstrap/theme-mode.js" strategy="beforeInteractive" />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
