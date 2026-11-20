import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Global Markets | MILA GLOBAL",
  description: "Explore international markets and long-term trade opportunities with MILA GLOBAL.",
};

export default function PageLayout({ children }: { children: ReactNode }) {
  return children;
}
