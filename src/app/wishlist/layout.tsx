import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Wishlist",
  description:
    "Your locally saved Elevora demonstration residences. Guest shortlist stored in this browser only.",
  alternates: {
    canonical: "/wishlist",
  },
};

export default function WishlistLayout({ children }: { children: ReactNode }) {
  return children;
}
