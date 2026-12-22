import type { AmenityId } from "@/types";

export interface AmenityShowcaseItem {
  id: AmenityId;
  title: string;
  description: string;
  image: string;
  alt: string;
  span: "wide" | "tall" | "standard";
}

export const AMENITY_SHOWCASE: AmenityShowcaseItem[] = [
  {
    id: "swimming-pool",
    title: "Swimming pool",
    description: "A temperature-aware leisure pool and shallow deck for unhurried evenings.",
    image: "/images/residence-aurum.jpg",
    alt: "Fictional residence pool deck at dusk",
    span: "wide",
  },
  {
    id: "clubhouse",
    title: "Clubhouse",
    description: "Quiet lounges, a reading room and spaces for long conversations.",
    image: "/images/about-elevora.jpg",
    alt: "Original architectural material study for an Elevora clubhouse",
    span: "standard",
  },
  {
    id: "gymnasium",
    title: "Gymnasium",
    description: "A daylight studio for strength, mobility and personal training.",
    image: "/images/residence-ivory.jpg",
    alt: "Fictional refined interior for wellness and movement",
    span: "standard",
  },
  {
    id: "landscaped-gardens",
    title: "Landscaped gardens",
    description: "Native planting, shaded courts and walking paths designed for the climate.",
    image: "/images/residences/verde-narsingi.jpg",
    alt: "Fictional landscaped villa garden in Narsingi",
    span: "tall",
  },
  {
    id: "childrens-play-area",
    title: "Children's play area",
    description: "Safe, visible play pockets close to the family lawns.",
    image: "/images/residence-courtyard.jpg",
    alt: "Fictional family-friendly courtyard residence",
    span: "standard",
  },
  {
    id: "jogging-track",
    title: "Jogging track",
    description: "A soft, tree-lined loop for morning runs and evening walks.",
    image: "/images/residences/eden-shamirpet.jpg",
    alt: "Fictional tree-lined walking avenue in a plotted community",
    span: "standard",
  },
  {
    id: "indoor-games",
    title: "Indoor games",
    description: "Billiards, table tennis and informal game tables for all ages.",
    image: "/images/about-elevora.jpg",
    alt: "Original architectural detail representing indoor recreation",
    span: "standard",
  },
  {
    id: "sports-facilities",
    title: "Sports facilities",
    description: "Multi-sport courts and practice nets within easy reach of home.",
    image: "/images/residences/verde-narsingi.jpg",
    alt: "Fictional premium sports and recreation landscape",
    span: "wide",
  },
  {
    id: "rooftop-garden",
    title: "Rooftop garden",
    description: "Elevated planting, shaded seating and open sky above the city.",
    image: "/images/residences/skyline-financial-district.jpg",
    alt: "Fictional sky terrace with a rooftop garden",
    span: "standard",
  },
  {
    id: "ev-charging",
    title: "EV charging",
    description: "Provisioned charging points for everyday electric mobility.",
    image: "/images/residences/meridian-kokapet.jpg",
    alt: "Fictional contemporary residence with EV-ready parking",
    span: "standard",
  },
  {
    id: "parking",
    title: "Parking",
    description: "Covered resident and visitor parking with clear wayfinding.",
    image: "/images/residences/atelier-hitec-city.jpg",
    alt: "Fictional commercial arrival court and parking frontage",
    span: "standard",
  },
  {
    id: "security",
    title: "Security",
    description: "Controlled access, well-lit arrival courts and 24-hour demonstration staffing.",
    image: "/images/hero-elevora.jpg",
    alt: "Fictional secure residential arrival at blue hour",
    span: "wide",
  },
];

export interface LocationAdvantage {
  id: string;
  name: string;
  category:
    | "school"
    | "hospital"
    | "metro"
    | "it-park"
    | "mall"
    | "restaurant"
    | "airport"
    | "highway";
  locality: string;
  travelTime: string;
  coordinates: { lat: number; lng: number };
}

export const LOCATION_CATEGORY_LABELS: Record<
  LocationAdvantage["category"],
  string
> = {
  school: "Schools",
  hospital: "Hospitals",
  metro: "Metro stations",
  "it-park": "IT parks",
  mall: "Shopping malls",
  restaurant: "Restaurants",
  airport: "Airports",
  highway: "Major highways",
};

/** Fictional demonstration places. Coordinates and travel times are illustrative. */
export const LOCATION_ADVANTAGES: LocationAdvantage[] = [
  {
    id: "place-school-oakridge",
    name: "Oakridge International School (sample)",
    category: "school",
    locality: "Gachibowli",
    travelTime: "8 min",
    coordinates: { lat: 17.434, lng: 78.34 },
  },
  {
    id: "place-school-chirec",
    name: "CHIREC School (sample)",
    category: "school",
    locality: "Jubilee Hills",
    travelTime: "18 min",
    coordinates: { lat: 17.43, lng: 78.42 },
  },
  {
    id: "place-hospital-care",
    name: "CARE Hospitals (sample)",
    category: "hospital",
    locality: "Gachibowli",
    travelTime: "10 min",
    coordinates: { lat: 17.438, lng: 78.36 },
  },
  {
    id: "place-hospital-continental",
    name: "Continental Hospitals (sample)",
    category: "hospital",
    locality: "Gachibowli",
    travelTime: "12 min",
    coordinates: { lat: 17.428, lng: 78.34 },
  },
  {
    id: "place-metro-raidurg",
    name: "Raidurg Metro (sample)",
    category: "metro",
    locality: "HITEC City",
    travelTime: "9 min",
    coordinates: { lat: 17.44, lng: 78.38 },
  },
  {
    id: "place-metro-hitech",
    name: "HITEC City Metro (sample)",
    category: "metro",
    locality: "HITEC City",
    travelTime: "11 min",
    coordinates: { lat: 17.45, lng: 78.38 },
  },
  {
    id: "place-it-park-knowledge-city",
    name: "Knowledge City (sample)",
    category: "it-park",
    locality: "Gachibowli",
    travelTime: "7 min",
    coordinates: { lat: 17.45, lng: 78.37 },
  },
  {
    id: "place-it-park-financial",
    name: "Financial District IT Park (sample)",
    category: "it-park",
    locality: "Financial District",
    travelTime: "6 min",
    coordinates: { lat: 17.42, lng: 78.34 },
  },
  {
    id: "place-mall-inorbit",
    name: "Inorbit Mall (sample)",
    category: "mall",
    locality: "HITEC City",
    travelTime: "13 min",
    coordinates: { lat: 17.435, lng: 78.382 },
  },
  {
    id: "place-restaurant-olive",
    name: "Olive Bistro (sample)",
    category: "restaurant",
    locality: "Gachibowli",
    travelTime: "5 min",
    coordinates: { lat: 17.442, lng: 78.352 },
  },
  {
    id: "place-airport-rgia",
    name: "Rajiv Gandhi International Airport (sample)",
    category: "airport",
    locality: "Shamshabad",
    travelTime: "38 min",
    coordinates: { lat: 17.2403, lng: 78.4294 },
  },
  {
    id: "place-highway-orr",
    name: "Outer Ring Road (sample)",
    category: "highway",
    locality: "Gachibowli",
    travelTime: "4 min",
    coordinates: { lat: 17.46, lng: 78.33 },
  },
];

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  context: string;
}

/** Sample testimonials — every person and statement is fictional. */
export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  {
    id: "testimonial-01",
    quote:
      "The 3D walkthrough made it easy to understand how the light would move through the home. It felt considered rather than sales-led.",
    name: "Ananya & Vikram",
    context: "Fictional demonstration residents, Aurum Sky",
  },
  {
    id: "testimonial-02",
    quote:
      "We loved that every detail was labelled as a concept. The courtyard planning exercise gave us a clear language for our own brief.",
    name: "S. Reddy",
    context: "Fictional demonstration resident, Courtyard Villas",
  },
  {
    id: "testimonial-03",
    quote:
      "The materials, the quiet typography and the floor-by-floor view are a refreshing way to explore a future home.",
    name: "Meera K.",
    context: "Fictional design enthusiast, Hyderabad",
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-real-properties",
    question: "Are the properties on Elevora real?",
    answer:
      "No. Elevora is a demonstration luxury real estate website. All 15 listings, projects, towers, floors, units, prices, availability, testimonials and contact details are fictional and must not be used for purchasing or investment decisions.",
  },
  {
    id: "faq-enquiry",
    question: "What happens when I submit an enquiry?",
    answer:
      "The form is validated in your browser and saved to this device's local storage. You receive a local-save receipt with a reference. Nothing is transmitted to Elevora, a developer, a broker or any server.",
  },
  {
    id: "faq-3d",
    question: "Do I need special hardware for the 3D experience?",
    answer:
      "A device with WebGL support is enough. If WebGL is unavailable, Elevora displays a lightweight architectural poster and keeps every search, filter, enquiry and property detail fully usable. You can also pause animations at any time.",
  },
  {
    id: "faq-search",
    question: "Can I search by budget, possession and amenities?",
    answer:
      "Yes. The in-page search filters the 15 demonstration listings by location, property type, budget, bedrooms, area, construction status, possession and amenities. Results update instantly and can be reset with one click.",
  },
  {
    id: "faq-wishlist",
    question: "Are my wishlist and compare selections saved?",
    answer:
      "Yes, on this device only. Wishlist and compare selections use local browser storage so you can revisit them during the demonstration. They are not synced to an account and no personal information is collected.",
  },
  {
    id: "faq-map",
    question: "Is the location map showing live travel information?",
    answer:
      "No. Nearby places and travel times are sample data for demonstration. The map uses free OpenStreetMap tiles when available; if the service or WebGL cannot load, an interactive schematic map and the full list remain available.",
  },
];

export const CATEGORY_COLORS: Record<LocationAdvantage["category"], string> = {
  school: "#c8a96b",
  hospital: "#b96b62",
  metro: "#7e9eb2",
  "it-park": "#8ea47a",
  mall: "#b393bd",
  restaurant: "#d29a68",
  airport: "#8a8f98",
  highway: "#d2c46d",
};
