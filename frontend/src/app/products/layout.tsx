import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Products | MILA GLOBAL",
  description: "Explore MILA GLOBAL motorcycles, parts, and accessories for international markets.",
};

export default function PageLayout({ children }: { children: ReactNode }) {
  return children;
}
