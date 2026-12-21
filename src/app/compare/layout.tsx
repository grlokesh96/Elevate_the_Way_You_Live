import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Compare Properties",
  description:
    "Compare up to four fictional Elevora properties side by side, including price per square foot, carpet area, amenities and possession.",
  alternates: {
    canonical: "/compare",
  },
};

export default function CompareLayout({ children }: { children: ReactNode }) {
  return children;
}
