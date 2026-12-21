import type { AmenityId } from "@/types";

export const AMENITY_LABELS: Record<AmenityId, string> = {
  "swimming-pool": "Swimming pool",
  clubhouse: "Clubhouse",
  gymnasium: "Gymnasium",
  "childrens-play-area": "Children's play area",
  "jogging-track": "Jogging track",
  "indoor-games": "Indoor games",
  "sports-facilities": "Sports facilities",
  "rooftop-garden": "Rooftop garden",
  "ev-charging": "EV charging",
  parking: "Parking",
  "landscaped-gardens": "Landscaped gardens",
  security: "Security",
};

export const AMENITY_IDS = Object.keys(AMENITY_LABELS) as AmenityId[];