import type {
  FlooringId,
  FurnitureStyleId,
  LightingModeId,
  VirtualTourPreferences,
  WallColorId,
} from "@/types/virtual-tour";

export const WALL_COLORS: Record<
  WallColorId,
  { label: string; value: string; rateSqft: number }
> = {
  ivory: { label: "Ivory", value: "#f8f5ef", rateSqft: 0 },
  beige: { label: "Beige", value: "#e5d8bd", rateSqft: 18 },
  white: { label: "White", value: "#ffffff", rateSqft: 8 },
  grey: { label: "Grey", value: "#b8b6af", rateSqft: 22 },
  "olive-green": { label: "Olive Green", value: "#7f8363", rateSqft: 32 },
};

export const FLOORING_OPTIONS: Record<
  FlooringId,
  { label: string; description: string; rateSqft: number }
> = {
  "italian-marble": {
    label: "Italian Marble",
    description: "Polished light marble with soft natural veining.",
    rateSqft: 420,
  },
  "wooden-flooring": {
    label: "Wooden Flooring",
    description: "Warm engineered timber planks with a satin finish.",
    rateSqft: 285,
  },
  granite: {
    label: "Granite",
    description: "Durable honed granite with a subtle mineral grain.",
    rateSqft: 195,
  },
  "ceramic-tiles": {
    label: "Ceramic Tiles",
    description: "Large-format ceramic tiles in a quiet neutral tone.",
    rateSqft: 110,
  },
};

export const FURNITURE_STYLES: Record<
  FurnitureStyleId,
  { label: string; description: string; rateSqft: number }
> = {
  modern: {
    label: "Modern",
    description: "Clean-lined furniture with warm timber and neutral fabric.",
    rateSqft: 520,
  },
  contemporary: {
    label: "Contemporary",
    description: "Sculptural seating, soft curves and layered textures.",
    rateSqft: 690,
  },
  minimalist: {
    label: "Minimalist",
    description: "Reduced pieces, light finishes and open circulation.",
    rateSqft: 380,
  },
  luxury: {
    label: "Luxury",
    description: "Rich upholstery, statement lighting and refined accents.",
    rateSqft: 1_050,
  },
};

export const LIGHTING_MODES: Record<
  LightingModeId,
  { label: string; description: string; rateSqft: number }
> = {
  morning: {
    label: "Morning",
    description: "Soft daylight with a gentle warm cast.",
    rateSqft: 25,
  },
  afternoon: {
    label: "Afternoon",
    description: "Bright neutral daylight and crisp interiors.",
    rateSqft: 25,
  },
  sunset: {
    label: "Sunset",
    description: "Low amber light and a cinematic evening atmosphere.",
    rateSqft: 45,
  },
  night: {
    label: "Night",
    description: "Warm interior lamps and a deep blue exterior.",
    rateSqft: 75,
  },
};

export const DEFAULT_TOUR_PREFERENCES: Omit<
  VirtualTourPreferences,
  "propertyKey" | "layoutId" | "savedAt" | "updatedAt"
> = {
  wallColor: "ivory",
  flooring: "italian-marble",
  furnitureStyle: "modern",
  lighting: "morning",
};

export const TOUR_ROOM_LABELS: Record<string, string> = {
  foyer: "Entrance",
  living: "Living Room",
  dining: "Dining Area",
  kitchen: "Modular Kitchen",
  "bedroom-1": "Master Bedroom",
  bedroom: "Master Bedroom",
  "bedroom-2": "Guest Bedroom",
  "bedroom-3": "Children's Bedroom",
  "bedroom-4": "Children's Bedroom",
  "bathroom-1": "Bathroom One",
  "bathroom-2": "Bathroom Two",
  "bathroom-3": "Family Bathroom",
  "bathroom-4": "Bathroom Four",
  bathroom: "Bathroom",
  balcony: "Balcony",
  terrace: "Terrace",
  "pool-terrace": "Pool Terrace",
  utility: "Utility Area",
  stair: "Internal Stair",
  courtyard: "Light Court",
  lounge: "Family Lounge",
  study: "Study",
};

export const TOUR_ROOM_FEATURES: Record<string, string[]> = {
  foyer: ["Arrival console", "Storage provision", "Warm welcome lighting"],
  living: ["Lounge seating", "Media wall", "Natural light"],
  dining: ["Six-seater dining table", "Pendant lighting", "Crockery storage"],
  kitchen: ["Modular cabinets", "Stone counter", "Chimney and hob provision"],
  "bedroom-1": ["Queen/king bed", "Wardrobe wall", "Dressing area"],
  bedroom: ["Double bed", "Wardrobe", "Study corner"],
  "bedroom-2": ["Guest bedding", "Wardrobe", "Reading light"],
  "bedroom-3": ["Single/twin beds", "Study desk", "Storage"],
  "bedroom-4": ["Flexible bedroom layout", "Wardrobe", "Study corner"],
  "bathroom-1": ["Wall-hung fixtures", "Vanity", "Shower enclosure"],
  "bathroom-2": ["Vanity", "Mirror lighting", "Storage niche"],
  "bathroom-3": ["Family bathroom", "Anti-skid flooring", "Ventilation"],
  bathroom: ["Vanity", "Mirror lighting", "Anti-skid flooring"],
  balcony: ["Outdoor seating", "Planter edge", "City/garden outlook"],
  terrace: ["Open sky deck", "Outdoor lounge", "Landscape edge"],
  "pool-terrace": ["Private plunge pool", "Sun deck", "Outdoor shower"],
  utility: ["Washer provision", "Storage shelves", "Utility sink"],
  stair: ["Internal connection", "Handrail", "Natural light"],
  courtyard: ["Open-to-sky court", "Planting", "Ventilation"],
  lounge: ["Informal seating", "Reading corner", "Soft lighting"],
  study: ["Work desk", "Book storage", "Task lighting"],
};

export const CUSTOMIZATION_DISCLAIMER =
  "Illustrative estimate only. Rates are fictional, exclude taxes and execution costs, and are not a quotation, invoice or financial advice.";