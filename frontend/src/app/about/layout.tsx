import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "About MILA GLOBAL",
  description: "Learn about MILA GLOBAL and our international sourcing, supply and trade partnerships.",
};

export default function PageLayout({ children }: { children: ReactNode }) {
  return children;
}
