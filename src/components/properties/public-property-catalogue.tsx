"use client";

import { useAdminDataStore } from "@/store/use-admin-data-store";
import { PropertyCatalogue } from "@/components/properties/property-catalogue";

export function PublicPropertyCatalogue() {
  const properties = useAdminDataStore((state) => state.properties);
  return <PropertyCatalogue listings={properties} />;
}

export default PublicPropertyCatalogue;
