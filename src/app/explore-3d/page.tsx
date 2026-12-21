import type { Metadata } from "next";

import { ExplorerClient } from "@/components/explorer/explorer-client";

export const metadata: Metadata = {
  title: "3D Explorer · Elevora Sky Gardens",
  description:
    "Explore 240 fictional residences across three towers and 20 floors in the interactive Elevora Sky Gardens 3D masterplan.",
  alternates: {
    canonical: "/explore-3d",
  },
};

export default function Explore3DPage() {
  return (
    <main id="main-content">
      <ExplorerClient />
    </main>
  );
}
