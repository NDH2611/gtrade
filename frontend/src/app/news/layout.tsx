import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "News & Updates | MILA GLOBAL",
  description: "Read news and updates from MILA GLOBAL.",
};

export default function PageLayout({ children }: { children: ReactNode }) {
  return children;
}
