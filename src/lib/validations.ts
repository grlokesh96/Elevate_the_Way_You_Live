import { z } from "zod";

export const enquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters.")
    .max(80, "Please keep your name under 80 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(20, "Please keep the phone number under 20 characters.")
    .optional(),
  preferredDate: z.string().optional(),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters so we can understand your interest.")
    .max(600, "Please keep your message under 600 characters."),
  consent: z
    .boolean()
    .refine((value) => value === true, {
      message: "Please acknowledge the local-only demonstration terms.",
    }),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;

export const newsletterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters.")
    .max(80, "Please keep your name under 80 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  consent: z
    .boolean()
    .refine((value) => value === true, {
      message: "Please acknowledge the local-only demonstration terms.",
    }),
});

export type NewsletterFormValues = z.infer<typeof newsletterSchema>;