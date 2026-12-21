import type { TimeSlotId } from "@/types/booking";

export const BOOKING_TIMEZONE = "Asia/Kolkata";
export const BOOKING_SLOT_CAPACITY = 3;
export const BOOKING_MAX_VISITORS = 4;
export const BOOKING_LEAD_DAYS = 1;
export const BOOKING_HORIZON_DAYS = 90;

export const TIME_SLOTS: { id: TimeSlotId; label: string }[] = [
  { id: "10:00", label: "10:00 AM" },
  { id: "11:00", label: "11:00 AM" },
  { id: "12:00", label: "12:00 PM" },
  { id: "14:00", label: "2:00 PM" },
  { id: "15:00", label: "3:00 PM" },
  { id: "16:00", label: "4:00 PM" },
  { id: "17:00", label: "5:00 PM" },
];

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  rescheduled: "Rescheduled",
  cancelled: "Cancelled",
  completed: "Completed",
};

export const VISIT_TYPE_LABELS = {
  physical: "Physical site visit",
  virtual: "Virtual appointment",
} as const;

export const BOOKING_DEMO_NOTICE =
  "Local demo booking — saved on this device only. No appointment is sent to Elevora, an agent or any external service.";