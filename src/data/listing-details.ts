import { hashInventoryId } from "@/data/inventory";
import type {
  ConstructionStage,
  DemonstrationAgent,
  Listing,
  ListingDetail,
  NearbyLandmark,
  PaymentMilestone,
  PropertySpecification,
} from "@/types";

const AGENTS: DemonstrationAgent[] = [
  {
    id: "agent-elevora-01",
    name: "Anika Rao",
    role: "Senior Residence Consultant",
    phone: "+91 40 0000 0101",
    email: "anika.rao@elevora.example",
    languages: ["English", "Hindi", "Telugu"],
    isFictional: true,
  },
  {
    id: "agent-elevora-02",
    name: "Vikram Menon",
    role: "Villa & Land Specialist",
    phone: "+91 40 0000 0102",
    email: "vikram.menon@elevora.example",
    languages: ["English", "Hindi", "Malayalam"],
    isFictional: true,
  },
  {
    id: "agent-elevora-03",
    name: "Sara Qureshi",
    role: "Commercial & Investment Adviser",
    phone: "+91 40 0000 0103",
    email: "sara.qureshi@elevora.example",
    languages: ["English", "Hindi", "Urdu"],
    isFictional: true,
  },
];

const LANDMARKS_BY_LOCALITY: Record<
  string,
  Array<Omit<NearbyLandmark, "id">>
> = {
  Gachibowli: [
    { name: "Sample International School", category: "school", distanceKm: 2.1, travelTime: "8 min" },
    { name: "Sample Multispeciality Hospital", category: "hospital", distanceKm: 3.4, travelTime: "11 min" },
    { name: "Sample IT Park", category: "it-park", distanceKm: 1.8, travelTime: "7 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 4.2, travelTime: "13 min" },
    { name: "Sample Shopping District", category: "mall", distanceKm: 3.1, travelTime: "10 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 2.6, travelTime: "6 min" },
  ],
  "HITEC City": [
    { name: "Sample Public School", category: "school", distanceKm: 2.8, travelTime: "10 min" },
    { name: "Sample Women & Child Hospital", category: "hospital", distanceKm: 4.1, travelTime: "14 min" },
    { name: "Sample Technology Campus", category: "it-park", distanceKm: 1.2, travelTime: "5 min" },
    { name: "Sample Metro Interchange", category: "metro", distanceKm: 1.5, travelTime: "6 min" },
    { name: "Sample Mall & High Street", category: "mall", distanceKm: 2.2, travelTime: "9 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 3.6, travelTime: "10 min" },
  ],
  Kokapet: [
    { name: "Sample Global School", category: "school", distanceKm: 3.3, travelTime: "11 min" },
    { name: "Sample Care Hospital", category: "hospital", distanceKm: 5.2, travelTime: "16 min" },
    { name: "Financial District IT Park (sample)", category: "it-park", distanceKm: 3.8, travelTime: "12 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 6.1, travelTime: "19 min" },
    { name: "Sample Neighbourhood Market", category: "mall", distanceKm: 2.9, travelTime: "10 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 1.9, travelTime: "5 min" },
  ],
  "Financial District": [
    { name: "Sample International School", category: "school", distanceKm: 3.8, travelTime: "12 min" },
    { name: "Sample Emergency Hospital", category: "hospital", distanceKm: 4.6, travelTime: "14 min" },
    { name: "Sample Financial District Campus", category: "it-park", distanceKm: 0.9, travelTime: "4 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 5.4, travelTime: "16 min" },
    { name: "Sample Mall", category: "mall", distanceKm: 4.4, travelTime: "14 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 1.4, travelTime: "4 min" },
  ],
  Kondapur: [
    { name: "Sample High School", category: "school", distanceKm: 1.6, travelTime: "6 min" },
    { name: "Sample General Hospital", category: "hospital", distanceKm: 2.7, travelTime: "9 min" },
    { name: "HITEC City IT Park (sample)", category: "it-park", distanceKm: 3.1, travelTime: "11 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 2.2, travelTime: "8 min" },
    { name: "Sample Retail Street", category: "mall", distanceKm: 1.3, travelTime: "5 min" },
    { name: "Sample Highway Link", category: "highway", distanceKm: 4.1, travelTime: "12 min" },
  ],
  Madhapur: [
    { name: "Sample CBSE School", category: "school", distanceKm: 1.9, travelTime: "7 min" },
    { name: "Sample Multispeciality Hospital", category: "hospital", distanceKm: 2.4, travelTime: "9 min" },
    { name: "Sample IT Campus", category: "it-park", distanceKm: 1.7, travelTime: "6 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 1.1, travelTime: "4 min" },
    { name: "Sample Market & Mall", category: "mall", distanceKm: 1.5, travelTime: "6 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 4.7, travelTime: "14 min" },
  ],
  Narsingi: [
    { name: "Sample International School", category: "school", distanceKm: 4.1, travelTime: "13 min" },
    { name: "Sample Care Hospital", category: "hospital", distanceKm: 5.6, travelTime: "17 min" },
    { name: "Financial District (sample)", category: "it-park", distanceKm: 5.2, travelTime: "16 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 7.3, travelTime: "22 min" },
    { name: "Sample Neighbourhood Centre", category: "mall", distanceKm: 2.8, travelTime: "9 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 3.3, travelTime: "9 min" },
  ],
  Tellapur: [
    { name: "Sample Residential School", category: "school", distanceKm: 3.5, travelTime: "12 min" },
    { name: "Sample Community Hospital", category: "hospital", distanceKm: 5.9, travelTime: "18 min" },
    { name: "Kokapet IT Park (sample)", category: "it-park", distanceKm: 6.4, travelTime: "20 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 8.2, travelTime: "24 min" },
    { name: "Sample Market", category: "mall", distanceKm: 2.1, travelTime: "7 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 2.4, travelTime: "7 min" },
  ],
  Manikonda: [
    { name: "Sample High School", category: "school", distanceKm: 2.2, travelTime: "8 min" },
    { name: "Sample Hospital", category: "hospital", distanceKm: 3.1, travelTime: "10 min" },
    { name: "HITEC City IT Park (sample)", category: "it-park", distanceKm: 3.4, travelTime: "12 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 4.8, travelTime: "15 min" },
    { name: "Sample Shopping Centre", category: "mall", distanceKm: 2.6, travelTime: "9 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 2.9, travelTime: "8 min" },
  ],
  "Jubilee Hills": [
    { name: "Sample International School", category: "school", distanceKm: 2.6, travelTime: "10 min" },
    { name: "Sample Specialty Hospital", category: "hospital", distanceKm: 3.2, travelTime: "11 min" },
    { name: "HITEC City IT Park (sample)", category: "it-park", distanceKm: 5.1, travelTime: "17 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 4.4, travelTime: "14 min" },
    { name: "Sample Boutique Retail", category: "mall", distanceKm: 1.7, travelTime: "6 min" },
    { name: "Sample City Highway", category: "highway", distanceKm: 3.6, travelTime: "12 min" },
  ],
  Gandipet: [
    { name: "Sample Lakeside School", category: "school", distanceKm: 3.2, travelTime: "11 min" },
    { name: "Sample Care Hospital", category: "hospital", distanceKm: 6.2, travelTime: "19 min" },
    { name: "Kokapet IT Park (sample)", category: "it-park", distanceKm: 5.8, travelTime: "18 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 9.1, travelTime: "26 min" },
    { name: "Sample Village Market", category: "mall", distanceKm: 2.4, travelTime: "8 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 2.7, travelTime: "8 min" },
  ],
  Shamirpet: [
    { name: "Sample Residential School", category: "school", distanceKm: 5.2, travelTime: "16 min" },
    { name: "Sample District Hospital", category: "hospital", distanceKm: 7.4, travelTime: "22 min" },
    { name: "Sample Industrial Park", category: "it-park", distanceKm: 9.2, travelTime: "25 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 14.1, travelTime: "36 min" },
    { name: "Sample Market", category: "mall", distanceKm: 4.1, travelTime: "12 min" },
    { name: "Sample Highway", category: "highway", distanceKm: 2.2, travelTime: "6 min" },
  ],
  Mokila: [
    { name: "Sample International School", category: "school", distanceKm: 4.6, travelTime: "15 min" },
    { name: "Sample Care Hospital", category: "hospital", distanceKm: 6.8, travelTime: "20 min" },
    { name: "Financial District (sample)", category: "it-park", distanceKm: 7.2, travelTime: "21 min" },
    { name: "Sample Metro Station", category: "metro", distanceKm: 10.4, travelTime: "29 min" },
    { name: "Sample Market", category: "mall", distanceKm: 3.4, travelTime: "11 min" },
    { name: "Outer Ring Road (sample)", category: "highway", distanceKm: 2.1, travelTime: "6 min" },
  ],
};

const DEFAULT_LANDMARKS: Array<Omit<NearbyLandmark, "id">> = [
  { name: "Sample Neighbourhood School", category: "school", distanceKm: 3, travelTime: "10 min" },
  { name: "Sample Multispeciality Hospital", category: "hospital", distanceKm: 4, travelTime: "13 min" },
  { name: "Sample Employment Hub", category: "it-park", distanceKm: 5, travelTime: "16 min" },
  { name: "Sample Metro Station", category: "metro", distanceKm: 6, travelTime: "19 min" },
  { name: "Sample Retail District", category: "mall", distanceKm: 3.5, travelTime: "12 min" },
  { name: "Sample Highway", category: "highway", distanceKm: 2.5, travelTime: "7 min" },
];

const PUBLISHED_DATES: Record<string, string> = {
  "listing-aurum-sky-1204": "2026-11-18",
  "listing-courtyard-villa-07": "2026-10-02",
  "listing-ivory-crest-ph01": "2026-09-12",
  "listing-meridian-302-kokapet": "2026-12-04",
  "listing-verde-villa-03-narsingi": "2026-08-21",
  "listing-skyline-penthouse-02-financial-district": "2026-12-16",
  "listing-eden-gardens-plot-18-shamirpet": "2026-07-08",
  "listing-arbor-plot-04-mokila": "2026-11-29",
  "listing-atelier-offices-801-hitec-city": "2026-12-11",
  "listing-commerce-court-12-gachibowli": "2026-06-26",
  "listing-mews-rowhouse-11-tellapur": "2026-10-22",
  "listing-cypress-enclave-06-gandipet": "2026-11-05",
  "listing-landmark-heights-1602-kondapur": "2026-12-19",
  "listing-madhapur-mews-05": "2026-12-08",
  "listing-manikonda-studio-loft-08": "2026-12-14",
};

const PAYMENT_PLANS: Record<string, PaymentMilestone[]> = {
  "ready-to-move": [
    { id: "booking", label: "Booking amount", percentage: 10, note: "On local demonstration selection" },
    { id: "agreement", label: "Agreement", percentage: 20, note: "Within 7 sample days" },
    { id: "possession", label: "On possession", percentage: 70, note: "Sample handover milestone" },
  ],
  "under-construction": [
    { id: "booking", label: "Booking amount", percentage: 10, note: "On local demonstration selection" },
    { id: "foundation", label: "Foundation complete", percentage: 20, note: "Sample construction milestone" },
    { id: "structure", label: "Structure complete", percentage: 35, note: "Sample construction milestone" },
    { id: "finishing", label: "Finishing stage", percentage: 25, note: "Sample construction milestone" },
    { id: "possession", label: "On possession", percentage: 10, note: "Sample handover milestone" },
  ],
  planned: [
    { id: "booking", label: "Booking amount", percentage: 15, note: "On local demonstration selection" },
    { id: "approval", label: "Layout approval milestone", percentage: 25, note: "Sample planning milestone" },
    { id: "development", label: "Development stage", percentage: 35, note: "Sample planning milestone" },
    { id: "possession", label: "On possession", percentage: 25, note: "Sample handover milestone" },
  ],
};

function buildSpecifications(listing: Listing): PropertySpecification[] {
  const residential = listing.category !== "commercial-property";
  const land = listing.category === "residential-plot";

  if (land) {
    return [
      { group: "Layout", label: "Plot demarcation", value: "Sample stone markers and survey plan" },
      { group: "Layout", label: "Road width", value: "30 ft internal avenue (indicative)" },
      { group: "Infrastructure", label: "Utilities", value: "Underground power and water provisions" },
      { group: "Infrastructure", label: "Drainage", value: "Planned stormwater network" },
      { group: "Landscape", label: "Avenue planting", value: "Native shade trees (sample)" },
      { group: "Approvals", label: "Regulatory status", value: "No registration number is claimed for this demonstration" },
    ];
  }

  return [
    {
      group: "Structure",
      label: "Structure",
      value: residential
        ? "RCC framed structure (demonstration specification)"
        : "Commercial RCC frame with efficient floor plates",
    },
    { group: "Structure", label: "Flooring", value: "Large-format vitrified tile and engineered timber accents" },
    {
      group: "Kitchen",
      label: "Kitchen",
      value: residential
        ? "Modular kitchen provision with granite counter and chimney point"
        : "Pantry provision with water and power points",
    },
    {
      group: "Bathrooms",
      label: "Bathrooms",
      value: `${listing.bathrooms ?? 2} bathrooms with wall-hung fixtures and premium fittings`,
    },
    { group: "Doors & Windows", label: "Windows", value: "Powder-coated aluminium frames with double glazing" },
    { group: "Doors & Windows", label: "Main door", value: "Engineered veneer finish with digital lock provision" },
    { group: "Services", label: "Power", value: "Backup for common areas and essential loads" },
    { group: "Services", label: "Water", value: "Treated water and rainwater-harvesting provision" },
    { group: "Approvals", label: "Regulatory status", value: "No registration number is claimed for this demonstration" },
  ];
}

function buildConstructionStages(
  listing: Listing,
  progress: number,
): ConstructionStage[] {
  if (listing.constructionStatus === "ready-to-move") {
    return [
      { id: "structure", label: "Structure", percentage: 100, status: "complete", date: "Completed" },
      { id: "finishes", label: "Finishes", percentage: 100, status: "complete", date: "Completed" },
      { id: "handover", label: "Handover readiness", percentage: 100, status: "complete", date: "Ready" },
    ];
  }

  const possession = listing.possessionDate
    ? new Date(listing.possessionDate).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })
    : "Sample 2028";

  return [
    {
      id: "foundation",
      label: "Foundation",
      percentage: 100,
      status: "complete",
      date: "Completed",
    },
    {
      id: "structure",
      label: "Structure",
      percentage: Math.min(100, progress + 15),
      status: progress >= 65 ? "complete" : "in-progress",
      date: "Sample milestone",
    },
    {
      id: "finishes",
      label: "Finishes",
      percentage: Math.max(0, progress - 25),
      status: progress >= 85 ? "complete" : progress >= 55 ? "in-progress" : "upcoming",
      date: "Sample milestone",
    },
    {
      id: "handover",
      label: "Handover",
      percentage: 0,
      status: "upcoming",
      date: possession,
    },
  ];
}

export function getListingDetail(listing: Listing): ListingDetail {
  const hash = hashInventoryId(listing.id);
  const agent = AGENTS[hash % AGENTS.length];
  const progress =
    listing.constructionStatus === "ready-to-move"
      ? 100
      : listing.constructionStatus === "planned"
        ? 12 + (hash % 9)
        : 48 + (hash % 37);
  const localityLandmarks =
    LANDMARKS_BY_LOCALITY[listing.location.locality] ?? DEFAULT_LANDMARKS;

  return {
    listingId: listing.id,
    publishedAt:
      PUBLISHED_DATES[listing.id] ??
      `2026-${String((hash % 12) + 1).padStart(2, "0")}-15`,
    updatedAt: "2026-12-21",
    brochureFile: `/brochures/elevora-${listing.slug}.pdf`,
    masterPlanFile: `/floor-plans/elevora-${listing.slug}-master-plan.svg`,
    supports3d:
      listing.category !== "residential-plot" &&
      listing.category !== "commercial-property",
    constructionProgress: progress,
    constructionStages: buildConstructionStages(listing, progress),
    specifications: buildSpecifications(listing),
    landmarks: localityLandmarks.map((landmark, index) => ({
      ...landmark,
      id: `${listing.id}-landmark-${index + 1}`,
    })),
    paymentPlan: PAYMENT_PLANS[listing.constructionStatus],
    agent,
  };
}

export function getListingDetailBySlug(
  slug: string,
  listings: Listing[],
): ListingDetail | undefined {
  const listing = listings.find((item) => item.slug === slug);
  return listing ? getListingDetail(listing) : undefined;
}

export { AGENTS, PUBLISHED_DATES };