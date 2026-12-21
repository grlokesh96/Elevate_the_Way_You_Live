"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import {
  CalendarCheck2,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  Monitor,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { Checkbox, Label } from "@/components/ui/form-primitives";
import { useAuth } from "@/components/auth/auth-provider";
import { getAccountGateway } from "@/services/account";
import {
  BOOKING_DEMO_NOTICE,
  BOOKING_MAX_VISITORS,
  BOOKING_STATUS_LABELS,
  VISIT_TYPE_LABELS,
} from "@/constants/booking";
import { demoListings, getListingById } from "@/data";
import {
  formatBookingDate,
  formatBookingSlot,
  getEarliestBookableDate,
  getLatestBookableDate,
} from "@/lib/booking-schedule";
import {
  bookingSchema,
  type BookingFormValues,
} from "@/lib/validations";
import type {
  Booking,
  SlotAvailability,
  TimeSlotId,
} from "@/types/booking";

function getBookableDates(start: string, end: string): string[] {
  const dates: string[] = [];
  let current = start;
  while (current <= end) {
    const [year, month, day] = current.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if (date.getUTCDay() !== 0) dates.push(current);
    const next = new Date(Date.UTC(year, month - 1, day + 1, 12));
    current = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
  }
  return dates;
}

export function BookingForm({
  initialPropertyId = "",
  initialVisitType = "physical",
  compact = false,
  onBooked,
}: {
  initialPropertyId?: string;
  initialVisitType?: "physical" | "virtual";
  compact?: boolean;
  onBooked?: (booking: Booking) => void;
}) {
  const { session, mode } = useAuth();
  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [confirmation, setConfirmation] = useState<Booking | null>(null);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      fullName: session?.user.fullName ?? "",
      email: session?.user.email ?? "",
      phone: session?.user.phone ?? "",
      propertyId: initialPropertyId || demoListings[0]?.id || "",
      preferredDate: getEarliestBookableDate(),
      timeSlot: "11:00",
      visitors: 2,
      visitType: initialVisitType,
      message: "",
      consent: false,
    },
  });

  const propertyId = useWatch({ control, name: "propertyId" });
  const preferredDate = useWatch({ control, name: "preferredDate" });
  const selectedSlot = useWatch({ control, name: "timeSlot" });
  const visitType = useWatch({ control, name: "visitType" });
  const property = getListingById(propertyId);

  const dates = useMemo(
    () => getBookableDates(getEarliestBookableDate(), getLatestBookableDate()),
    [],
  );

  useEffect(() => {
    if (session?.user) {
      setValue("fullName", session.user.fullName);
      setValue("email", session.user.email);
      if (session.user.phone) setValue("phone", session.user.phone);
    }
  }, [session, setValue]);

  useEffect(() => {
    if (!propertyId || !preferredDate) return;
    let cancelled = false;

    const load = async () => {
      setLoadingSlots(true);
      try {
        const availability = await getAccountGateway().getSlotAvailability(
          propertyId,
          preferredDate,
        );
        if (!cancelled) setSlots(availability);
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [preferredDate, propertyId, session?.user.id]);

  const selectedAvailability = slots.find(
    (slot) => slot.timeSlot === selectedSlot,
  );

  useEffect(() => {
    if (
      selectedAvailability &&
      selectedAvailability.available <= 0 &&
      slots.length > 0
    ) {
      const next = slots.find((slot) => slot.available > 0);
      if (next) setValue("timeSlot", next.timeSlot);
    }
  }, [selectedAvailability, setValue, slots]);

  const onSubmit = async (values: BookingFormValues) => {
    setServerError("");
    const listing = getListingById(values.propertyId);
    if (!listing) {
      setServerError("Select a valid demonstration property.");
      return;
    }

    const result = await getAccountGateway().createBooking(
      session?.user.id ?? "guest-local",
      {
        customerName: values.fullName,
        email: values.email,
        phone: values.phone,
        propertyId: values.propertyId,
        propertyTitle: listing.title,
        preferredDate: values.preferredDate,
        timeSlot: values.timeSlot as TimeSlotId,
        visitors: values.visitors,
        visitType: values.visitType,
        message: values.message ?? "",
      },
    );

    if (!result.ok || !result.booking) {
      setServerError(result.error ?? "Unable to create the booking.");
      return;
    }

    setConfirmation(result.booking);
    onBooked?.(result.booking);
  };

  if (confirmation) {
    return (
      <motion.div
        role="status"
        aria-live="polite"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="border border-champagne/50 bg-champagne/10 p-6 sm:p-8"
      >
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-champagne text-midnight">
          <Check aria-hidden="true" className="h-5 w-5" strokeWidth={2.2} />
        </span>
        <p className="mt-5 font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-charcoal">
          Booking confirmed locally
        </p>
        <h3 className="mt-3 font-display text-3xl text-midnight sm:text-4xl">
          {confirmation.reference}
        </h3>
        <p className="mt-4 text-sm leading-7 text-charcoal/70">
          {mode === "local"
            ? BOOKING_DEMO_NOTICE
            : "Your visit request has been saved to your account. No email or WhatsApp message is sent by this demonstration."}
        </p>
        <dl className="mt-6 grid gap-4 border-t border-midnight/15 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-stone">Property</dt>
            <dd className="mt-1 text-midnight">{confirmation.propertyTitle}</dd>
          </div>
          <div>
            <dt className="text-stone">Visit type</dt>
            <dd className="mt-1 text-midnight">
              {VISIT_TYPE_LABELS[confirmation.visitType]}
            </dd>
          </div>
          <div>
            <dt className="text-stone">Date</dt>
            <dd className="mt-1 text-midnight">
              {formatBookingDate(confirmation.preferredDate)}
            </dd>
          </div>
          <div>
            <dt className="text-stone">Time (Asia/Kolkata)</dt>
            <dd className="mt-1 text-midnight">
              {formatBookingSlot(confirmation.timeSlot)}
            </dd>
          </div>
          <div>
            <dt className="text-stone">Visitors</dt>
            <dd className="mt-1 text-midnight">{confirmation.visitors}</dd>
          </div>
          <div>
            <dt className="text-stone">Status</dt>
            <dd className="mt-1 text-midnight">
              {BOOKING_STATUS_LABELS[confirmation.status]}
            </dd>
          </div>
        </dl>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="dark">
            <a href="/dashboard/bookings">
              <CalendarCheck2 aria-hidden="true" className="h-4 w-4" />
              View booking history
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-midnight/25 text-midnight hover:border-champagne"
            onClick={() => {
              setConfirmation(null);
              reset();
            }}
          >
            Book another visit
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={`grid gap-5 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div>
          <Label htmlFor="booking-name">Full name</Label>
          <Input
            id="booking-name"
            autoComplete="name"
            className="mt-2"
            aria-invalid={errors.fullName ? true : undefined}
            {...register("fullName")}
          />
          {errors.fullName ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.fullName.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="booking-email">Email address</Label>
          <Input
            id="booking-email"
            type="email"
            autoComplete="email"
            className="mt-2"
            aria-invalid={errors.email ? true : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.email.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="booking-phone">Mobile number</Label>
          <Input
            id="booking-phone"
            type="tel"
            autoComplete="tel"
            className="mt-2"
            placeholder="+91 90000 00000"
            aria-invalid={errors.phone ? true : undefined}
            {...register("phone")}
          />
          {errors.phone ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.phone.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="booking-property">Selected property</Label>
          <Select
            id="booking-property"
            className="mt-2"
            {...register("propertyId")}
          >
            {demoListings.map((listing) => (
              <option key={listing.id} value={listing.id}>
                {listing.title} · {listing.location.locality}
              </option>
            ))}
          </Select>
          {errors.propertyId ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.propertyId.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="booking-date">Preferred date</Label>
          <Select
            id="booking-date"
            className="mt-2"
            {...register("preferredDate")}
          >
            {dates.map((date) => (
              <option key={date} value={date}>
                {formatBookingDate(date)}
              </option>
            ))}
          </Select>
          <p className="mt-2 text-xs text-stone">
            Future dates only · Asia/Kolkata · Sundays closed
          </p>
          {errors.preferredDate ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.preferredDate.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="booking-visitors">Number of visitors</Label>
          <Input
            id="booking-visitors"
            type="number"
            min={1}
            max={BOOKING_MAX_VISITORS}
            className="mt-2"
            {...register("visitors", { valueAsNumber: true })}
          />
          {errors.visitors ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.visitors.message}
            </p>
          ) : null}
        </div>
        <div className={compact ? "" : "sm:col-span-2"}>
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/75">
            Available time slots (Asia/Kolkata)
          </p>
          {loadingSlots ? (
            <p className="mt-3 text-sm text-stone">Checking slot capacity…</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
                const selected = selectedSlot === slot.timeSlot;
                const full = slot.available <= 0 || slot.isClosed;
                return (
                  <button
                    key={slot.timeSlot}
                    type="button"
                    disabled={full}
                    onClick={() => setValue("timeSlot", slot.timeSlot)}
                    aria-pressed={selected}
                    className={`border p-3 text-left transition-colors ${
                      selected
                        ? "border-champagne bg-champagne/15"
                        : full
                          ? "border-midnight/10 bg-midnight/[0.03] opacity-50"
                          : "border-midnight/15 hover:border-champagne"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-display text-lg text-midnight">
                      <Clock3 aria-hidden="true" className="h-4 w-4 text-champagne" />
                      {formatBookingSlot(slot.timeSlot)}
                    </span>
                    <span className="mt-1 block text-[10px] uppercase tracking-[0.16em] text-stone">
                      {slot.isPast
                        ? "Past"
                        : slot.isClosed
                          ? "Closed"
                          : `${slot.available} of ${slot.capacity} left`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {errors.timeSlot ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.timeSlot.message}
            </p>
          ) : null}
        </div>
        <div className={compact ? "" : "sm:col-span-2"}>
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/75">
            Visit type
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(["physical", "virtual"] as const).map((type) => (
              <label
                key={type}
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  visitType === type
                    ? "border-champagne bg-champagne/10"
                    : "border-midnight/15 hover:border-champagne/60"
                }`}
              >
                <input
                  type="radio"
                  value={type}
                  className="mt-1 accent-[#c8a96b]"
                  {...register("visitType")}
                />
                <span>
                  <span className="flex items-center gap-2 font-display text-xl text-midnight">
                    {type === "physical" ? (
                      <MapPin aria-hidden="true" className="h-4 w-4 text-champagne" />
                    ) : (
                      <Monitor aria-hidden="true" className="h-4 w-4 text-champagne" />
                    )}
                    {VISIT_TYPE_LABELS[type]}
                  </span>
                  <span className="mt-1 block text-xs leading-6 text-charcoal/60">
                    {type === "physical"
                      ? "Walk the property with a demonstration host."
                      : "A local virtual appointment request — no video link is sent."}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {errors.visitType ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.visitType.message}
            </p>
          ) : null}
        </div>
        <div className={compact ? "" : "sm:col-span-2"}>
          <Label htmlFor="booking-message">Additional message</Label>
          <Textarea
            id="booking-message"
            className="mt-2"
            placeholder="Anything you would like to focus on during the visit?"
            {...register("message")}
          />
          {errors.message ? (
            <p className="mt-2 text-xs text-[#9b4d45]">
              {errors.message.message}
            </p>
          ) : null}
        </div>
      </div>

      <Controller
        control={control}
        name="consent"
        render={({ field }) => (
          <label className="mt-6 flex cursor-pointer items-start gap-3 text-xs leading-6 text-charcoal/70">
            <Checkbox
              checked={field.value === true}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              className="mt-0.5"
            />
            <span>
              I understand this is a demonstration booking. {mode === "local"
                ? "It is stored on this device only; no message is sent and no real appointment is created."
                : "It is saved to my account, but no email, SMS or WhatsApp message is sent."}
            </span>
          </label>
        )}
      />
      {errors.consent ? (
        <p className="mt-2 text-xs text-[#9b4d45]">{errors.consent.message}</p>
      ) : null}

      {serverError ? (
        <p
          role="alert"
          className="mt-5 border border-[#9b4d45]/40 bg-[#9b4d45]/10 px-4 py-3 text-xs leading-6 text-[#7c3b34]"
        >
          {serverError}
        </p>
      ) : null}

      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          <CalendarDays aria-hidden="true" className="h-4 w-4" />
          {isSubmitting ? "Booking…" : "Confirm booking"}
        </Button>
        <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-stone">
          <Users aria-hidden="true" className="h-4 w-4" />
          {property?.title ?? "Select a property"}
        </p>
      </div>
      {selectedAvailability && selectedAvailability.available <= 0 ? (
        <p className="mt-3 text-xs text-[#9b4d45]">
          The selected slot is full. Choose another available time.
        </p>
      ) : null}
    </form>
  );
}

export default BookingForm;