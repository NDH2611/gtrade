import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Contact | MILA GLOBAL",
  description: "Contact MILA GLOBAL to discuss products, sourcing and business partnerships.",
};

export default function PageLayout({ children }: { children: ReactNode }) {
  return children;
}
