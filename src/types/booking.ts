export type VisitType = "physical" | "virtual";

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "rescheduled"
  | "cancelled"
  | "completed";

export type TimeSlotId =
  | "10:00"
  | "11:00"
  | "12:00"
  | "14:00"
  | "15:00"
  | "16:00"
  | "17:00";

export interface Booking {
  id: string;
  reference: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  propertyId: string;
  propertyTitle: string;
  preferredDate: string;
  timeSlot: TimeSlotId;
  visitors: number;
  visitType: VisitType;
  message: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  rescheduledFrom: {
    date: string;
    timeSlot: TimeSlotId;
  } | null;
}

export interface BookingInput {
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  propertyId: string;
  propertyTitle: string;
  preferredDate: string;
  timeSlot: TimeSlotId;
  visitors: number;
  visitType: VisitType;
  message: string;
}

export interface SlotAvailability {
  date: string;
  timeSlot: TimeSlotId;
  capacity: number;
  booked: number;
  available: number;
  isPast: boolean;
  isClosed: boolean;
}

export interface BookingResult {
  ok: boolean;
  booking?: Booking;
  error?: string;
  message?: string;
}