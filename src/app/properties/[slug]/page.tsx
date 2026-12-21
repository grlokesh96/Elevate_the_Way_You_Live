import type { Metadata } from "next";

import { demoListings, getListingBySlug } from "@/data";
import { formatInrCrore } from "@/lib/utils";
import PropertyDetailClient from "./property-detail-client";

export function generateStaticParams() {
  return demoListings.map((listing) => ({ slug: listing.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = getListingBySlug(slug);

  if (!listing) {
    return {
      title: "Property",
      description:
        "Fictional Elevora demonstration property in Hyderabad.",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: listing.title,
    description: `${listing.summary} Fictional demonstration property in ${listing.location.locality}, Hyderabad. Price ${formatInrCrore(listing.priceInr)}.`,
    alternates: { canonical: `/properties/${listing.slug}` },
    openGraph: {
      title: `${listing.title} · Elevora`,
      description: listing.summary,
      images: [
        {
          url: listing.image.src,
          width: 1448,
          height: 1086,
          alt: listing.image.alt,
        },
      ],
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PropertyDetailClient slug={slug} />;
}
