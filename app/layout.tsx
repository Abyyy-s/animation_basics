/**
 * app/layout.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Root layout — sets up fonts, meta, and the global body style.
 *
 * Fonts:
 *   Display  → "Instrument Serif"  — elegant, editorial serif for headlines
 *   Body     → "DM Sans"           — clean, geometric sans for UI text
 *
 * Both are loaded from Google Fonts via next/font/google (zero-layout-shift).
 */

import type { Metadata } from "next";
import { Instrument_Serif, DM_Sans } from "next/font/google";
import "./globals.css";

// ─── Font definitions ─────────────────────────────────────────────────────────

const displayFont = Instrument_Serif({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display", // exposed as a CSS custom property
});

const bodyFont = DM_Sans({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
});

// ─── Metadata ─────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "WpDev Keyboard — Built for Precision",
  description:
    "A premium mechanical keyboard engineered for developers. Six-layer acoustic dampening, 8 000 Hz polling, and linear switches tuned to 45 g.",
  openGraph: {
    title: "WpDev Keyboard",
    description: "Built for Precision. Layered Engineering. Assembled. Ready.",
    // Add og:image once product photography is available
  },
};

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      // Apply both CSS variables to <html> so they cascade everywhere
      className={`${displayFont.variable} ${bodyFont.variable}`}
    >
      <body
        className="
          font-[family-name:var(--font-body)]
          bg-[#ECECEC]
          antialiased
          overflow-x-hidden
        "
      >
        {children}
      </body>
    </html>
  );
}
