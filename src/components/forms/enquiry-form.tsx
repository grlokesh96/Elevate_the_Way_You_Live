"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Check, Mail, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useOptionalAuth } from "@/components/auth/auth-provider";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { Checkbox, Label } from "@/components/ui/form-primitives";
import { demoListings } from "@/data";
import {
  ENQUIRY_EVENT,
  type EnquiryEventDetail,
  type EnquiryMode,
} from "@/lib/enquiry-events";
import { formatReceiptDate, saveLocalReceipt } from "@/lib/local-receipts";
import { getAccountGateway } from "@/services/account";
import {
  enquirySchema,
  newsletterSchema,
  type EnquiryFormValues,
  type NewsletterFormValues,
} from "@/lib/validations";
import type { LocalSaveReceipt } from "@/types";

export function LocalReceiptCard({
  receipt,
  onReset,
}: {
  receipt: LocalSaveReceipt;
  onReset: () => void;
}) {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="border border-champagne/60 bg-champagne/10 p-6 sm:p-8"
    >
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-champagne text-midnight">
        <Check aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
      </span>
      <p className="mt-5 font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-charcoal">
        Local-save receipt
      </p>
      <h3 className="mt-3 font-display text-3xl text-midnight">
        Saved on this device only.
      </h3>
      <p className="mt-4 text-sm leading-7 text-charcoal/70">
        No enquiry, visit request or subscription has been sent. This receipt
        is stored in your browser so you can confirm what was saved locally.
      </p>
      <dl className="mt-6 space-y-3 border-t border-midnight/15 pt-5 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-stone">Reference</dt>
          <dd className="font-mono text-xs text-midnight">{receipt.reference}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-stone">Saved</dt>
          <dd className="text-midnight">{formatReceiptDate(receipt.savedAt)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-stone">For</dt>
          <dd className="text-midnight">
            {receipt.name} · {receipt.email}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-stone">Interest</dt>
          <dd className="max-w-[70%] text-right text-midnight">
            {receipt.summary}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={onReset}
        className="mt-7 inline-flex h-11 items-center border-b border-midnight/30 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal transition-colors hover:border-champagne hover:text-midnight"
      >
        Save another response
      </button>
    </motion.div>
  );
}

export interface EnquiryContextOption {
  value: string;
  label: string;
}

export function EnquiryForm({
  initialMode = "enquiry",
  initialListingId = "",
  initialMessage = "",
  contextOption = null,
}: {
  initialMode?: EnquiryMode;
  initialListingId?: string;
  initialMessage?: string;
  contextOption?: EnquiryContextOption | null;
}) {
  const [mode, setMode] = useState<EnquiryMode>(initialMode);
  const [listingId, setListingId] = useState(initialListingId);
  const [receipt, setReceipt] = useState<LocalSaveReceipt | null>(null);
  const auth = useOptionalAuth();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      preferredDate: "",
      message: initialMessage,
      consent: false,
    },
  });

  useEffect(() => {
    const handleEnquiry = (event: Event) => {
      const detail = (event as CustomEvent<EnquiryEventDetail>).detail;
      setMode(detail.mode);
      setListingId(detail.listingId ?? "");
      if (detail.message) setValue("message", detail.message);
      setReceipt(null);
    };

    window.addEventListener(ENQUIRY_EVENT, handleEnquiry);
    return () => window.removeEventListener(ENQUIRY_EVENT, handleEnquiry);
  }, [setValue]);

  const onSubmit = (values: EnquiryFormValues) => {
    const listing = demoListings.find((item) => item.id === listingId);
    const saved = saveLocalReceipt({
      kind: mode,
      name: values.name,
      email: values.email,
      summary: listing
        ? `${mode === "visit" ? "Visit request" : "Enquiry"}: ${listing.title}${
            values.preferredDate ? ` · Preferred date ${values.preferredDate}` : ""
          }`
        : mode === "visit"
          ? "Demonstration site visit"
          : "General Elevora demonstration enquiry",
    });
    setReceipt(saved);
  };

  if (receipt) {
    return (
      <LocalReceiptCard
        receipt={receipt}
        onReset={() => {
          setReceipt(null);
          reset();
        }}
      />
    );
  }

  return (
    <div>
      <div className="mb-7 flex gap-2" role="group" aria-label="Enquiry type">
        <button
          type="button"
          onClick={() => setMode("enquiry")}
          aria-pressed={mode === "enquiry"}
          className={`h-11 flex-1 border font-sans text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors ${
            mode === "enquiry"
              ? "border-midnight bg-midnight text-ivory"
              : "border-midnight/20 text-charcoal/65 hover:border-champagne"
          }`}
        >
          Property enquiry
        </button>
        <button
          type="button"
          onClick={() => setMode("visit")}
          aria-pressed={mode === "visit"}
          className={`h-11 flex-1 border font-sans text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors ${
            mode === "visit"
              ? "border-midnight bg-midnight text-ivory"
              : "border-midnight/20 text-charcoal/65 hover:border-champagne"
          }`}
        >
          Schedule a visit
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="enquiry-name">Name</Label>
            <Input
              id="enquiry-name"
              autoComplete="name"
              className="mt-2"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "enquiry-name-error" : undefined}
              {...register("name")}
            />
            {errors.name ? (
              <p id="enquiry-name-error" className="mt-2 text-xs text-[#9b4d45]">
                {errors.name.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="enquiry-email">Email</Label>
            <Input
              id="enquiry-email"
              type="email"
              autoComplete="email"
              className="mt-2"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "enquiry-email-error" : undefined}
              {...register("email")}
            />
            {errors.email ? (
              <p id="enquiry-email-error" className="mt-2 text-xs text-[#9b4d45]">
                {errors.email.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="enquiry-phone">Phone (optional)</Label>
            <Input
              id="enquiry-phone"
              type="tel"
              autoComplete="tel"
              className="mt-2"
              placeholder="+91"
              {...register("phone")}
            />
          </div>
          <div>
            <Label htmlFor="enquiry-property">Residence of interest</Label>
            <Select
              id="enquiry-property"
              value={listingId}
              onChange={(event) => setListingId(event.target.value)}
              className="mt-2"
            >
              <option value="">General Elevora enquiry</option>
              {contextOption ? (
                <option value={contextOption.value}>
                  {contextOption.label}
                </option>
              ) : null}
              {demoListings.map((listing) => (
                <option key={listing.id} value={listing.id}>
                  {listing.title}
                </option>
              ))}
            </Select>
          </div>
          {mode === "visit" ? (
            <div className="sm:col-span-2">
              <Label htmlFor="enquiry-date">Preferred date (optional)</Label>
              <Input
                id="enquiry-date"
                type="date"
                className="mt-2"
                {...register("preferredDate")}
              />
              <p className="mt-2 text-xs text-stone">
                A preferred date is only stored in the receipt; no appointment is
                confirmed.
              </p>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <Label htmlFor="enquiry-message">Message</Label>
            <Textarea
              id="enquiry-message"
              className="mt-2"
              placeholder="Tell us what you would like to explore in this demonstration."
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={errors.message ? "enquiry-message-error" : undefined}
              {...register("message")}
            />
            {errors.message ? (
              <p id="enquiry-message-error" className="mt-2 text-xs text-[#9b4d45]">
                {errors.message.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          <Controller
            control={control}
            name="consent"
            render={({ field }) => (
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-6 text-charcoal/70">
                <Checkbox
                  checked={field.value === true}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  aria-invalid={errors.consent ? true : undefined}
                  className="mt-0.5"
                />
                <span>
                  I understand this is a demonstration and my response will be
                  saved in this browser only. It will not be sent to Elevora or
                  any third party.
                </span>
              </label>
            )}
          />
          {errors.consent ? (
            <p className="mt-2 text-xs text-[#9b4d45]">{errors.consent.message}</p>
          ) : null}
        </div>

        <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {mode === "visit" ? (
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Send aria-hidden="true" className="h-4 w-4" />
            )}
            {mode === "visit" ? "Save visit request" : "Save local enquiry"}
          </Button>
          <Button asChild variant="outline">
            <Link href="/schedule-visit">
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              Book a time slot
            </Link>
          </Button>
          <p className="text-[10px] uppercase tracking-[0.18em] text-stone">
            Local-save receipt only · Nothing transmitted
          </p>
        </div>
      </form>
    </div>
  );
}

export function NewsletterForm() {
  const [receipt, setReceipt] = useState<LocalSaveReceipt | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<NewsletterFormValues>({
    resolver: zodResolver(newsletterSchema),
  });

  const auth = useOptionalAuth();

  const onSubmit = (values: NewsletterFormValues) => {
    const summary = "Elevora demonstration journal · Local subscription";
    const saved = saveLocalReceipt({
      kind: "newsletter",
      name: values.name,
      email: values.email,
      summary,
      userId: auth?.session?.user.id,
    });

    if (auth?.session) {
      void getAccountGateway()
        .saveEnquiry(auth.session.user.id, {
          reference: saved.reference,
          name: values.name,
          email: values.email,
          summary,
          status: "local",
        })
        .catch(() => {
          // The local receipt is still available in this browser.
        });
    }

    setReceipt(saved);
  };

  if (receipt) {
    return (
      <AnimatePresence>
        <LocalReceiptCard
          receipt={receipt}
          onReset={() => {
            setReceipt(null);
            reset();
          }}
        />
      </AnimatePresence>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="newsletter-name">Name</Label>
          <Input
            id="newsletter-name"
            autoComplete="name"
            className="mt-2"
            {...register("name")}
          />
          {errors.name ? (
            <p className="mt-2 text-xs text-[#9b4d45]">{errors.name.message}</p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="newsletter-email">Email</Label>
          <Input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            className="mt-2"
            {...register("email")}
          />
          {errors.email ? (
            <p className="mt-2 text-xs text-[#9b4d45]">{errors.email.message}</p>
          ) : null}
        </div>
      </div>
      <Controller
        control={control}
        name="consent"
        render={({ field }) => (
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-6 text-charcoal/70">
            <Checkbox
              checked={field.value === true}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              className="mt-0.5"
            />
            <span>
              Save this demonstration subscription in my browser only. I
              understand no emails will be sent.
            </span>
          </label>
        )}
      />
      {errors.consent ? (
        <p className="mt-2 text-xs text-[#9b4d45]">{errors.consent.message}</p>
      ) : null}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Button type="submit" variant="dark">
          <Mail aria-hidden="true" className="h-4 w-4" />
          Save local subscription
        </Button>
        <Button asChild variant="outline">
          <Link href="/schedule-visit">Schedule a visit</Link>
        </Button>
      </div>
    </form>
  );
}

export default EnquiryForm;