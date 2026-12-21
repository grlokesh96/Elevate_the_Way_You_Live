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
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z
  .object({
    fullName: z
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
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number.")
      .regex(/[^A-Za-z0-9]/, "Include at least one symbol."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
    consent: z
      .boolean()
      .refine((value) => value === true, {
        message: "Please accept the demonstration terms.",
      }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number.")
      .regex(/[^A-Za-z0-9]/, "Include at least one symbol."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters.")
    .max(80, "Please keep your name under 80 characters."),
  phone: z
    .string()
    .trim()
    .max(20, "Please keep the phone number under 20 characters.")
    .optional(),
  avatarUrl: z
    .string()
    .trim()
    .url("Enter a valid URL.")
    .optional()
    .or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(10, "Use at least 10 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number.")
      .regex(/[^A-Za-z0-9]/, "Include at least one symbol."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const bookingSchema = z.object({
  fullName: z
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
    .min(10, "Enter a valid mobile number.")
    .max(20, "Please keep the phone number under 20 characters.")
    .regex(/^[+0-9][0-9\s-]{8,18}$/, "Enter a valid mobile number."),
  propertyId: z.string().min(1, "Select a demonstration property."),
  preferredDate: z
    .string()
    .min(1, "Select a preferred date.")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date."),
  timeSlot: z.enum(
    ["10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00"],
    { error: "Select an available time slot." },
  ),
  visitors: z
    .number()
    .int("Use a whole number of visitors.")
    .min(1, "At least one visitor is required.")
    .max(4, "A maximum of four visitors is allowed."),
  visitType: z.enum(["physical", "virtual"], {
    error: "Select a visit type.",
  }),
  message: z
    .string()
    .trim()
    .max(600, "Please keep your message under 600 characters.")
    .optional(),
  consent: z
    .boolean()
    .refine((value) => value === true, {
      message: "Please acknowledge the demonstration booking terms.",
    }),
});

export type BookingFormValues = z.infer<typeof bookingSchema>;
