export const LANDMARK_CATEGORY_LABELS: Record<
  import("@/types").NearbyLandmark["category"],
  string
> = {
  school: "Schools",
  hospital: "Hospitals",
  metro: "Metro stations",
  "it-park": "IT parks",
  mall: "Shopping",
  airport: "Airport",
  highway: "Highways",
};

export const LANDMARK_COLORS: Record<
  import("@/types").NearbyLandmark["category"],
  string
> = {
  school: "#c8a96b",
  hospital: "#b96b62",
  metro: "#7e9eb2",
  "it-park": "#8ea47a",
  mall: "#b393bd",
  airport: "#8a8f98",
  highway: "#d2c46d",
};
