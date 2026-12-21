import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Password Reset",
  description:
    "Reset your Elevora demonstration account password. Local demo mode prepares a reset link without sending email.",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      title="A simple way back."
      description="Request a password reset. In local demo mode the link is shown directly because no email service is configured."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
