import type { ProjectStatus } from "@/types";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planned: "New launch",
  "under-construction": "Under construction",
  "ready-to-move": "Ready to move",
};

export const POSSESSION_FILTER_OPTIONS = [
  { value: "any", label: "Any possession" },
  { value: "ready", label: "Ready to move" },
  { value: "2026", label: "By 2026" },
  { value: "2027", label: "By 2027" },
  { value: "2028", label: "By 2028" },
] as const;