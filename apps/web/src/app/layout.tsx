import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { RootShellRouter } from "@/components/site-header";
import "./globals.css";

const newsreader = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/newsreader/files/newsreader-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/newsreader/files/newsreader-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/newsreader/files/newsreader-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-newsreader",
  fallback: ["Georgia", "serif"],
  display: "swap",
});

const dmSans = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-dm-sans",
  fallback: ["system-ui", "-apple-system", "sans-serif"],
  display: "swap",
});

const ibmPlexMono = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-ibm-plex-mono",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "StayDrop",
    template: "%s | StayDrop",
  },
  description:
    "Compare hotel offers before booking. Keep checking whether your stay becomes cheaper after booking.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-dvh bg-[var(--sd-paper)] font-sans text-[var(--sd-ink)] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--sd-radius-md)] focus:border focus:border-[var(--sd-border)] focus:bg-[var(--sd-surface)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--sd-ink)] focus:underline"
        >
          Skip to main content
        </a>
        <RootShellRouter>{children}</RootShellRouter>
      </body>
    </html>
  );
}
