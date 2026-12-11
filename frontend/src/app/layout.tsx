import CmsBackgrounds from "../components/cms-backgrounds";
import QuickEdit from "../components/quick-edit";

import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import "./mila-logo-grid.css";
import "./column-alignment-fix.css";
import "./interaction-effects.css";

const geist = Geist({
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MILA GLOBAL | Your Trusted Partner in Global Trade",
  description:
    "MILA GLOBAL connects businesses with global sourcing, supply chain, distribution and trade opportunities.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={geist.className}>
        {children}
        <QuickEdit />
          <CmsBackgrounds />
        </body>
    </html>
  );
}
