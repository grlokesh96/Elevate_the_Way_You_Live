import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getServerSession } from "@/lib/server/auth";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create an Elevora demonstration account or a local demo profile.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const session = await getServerSession();
  if (session) redirect("/dashboard");

  return (
    <AuthShell
      eyebrow="Begin your collection"
      title="A home for your shortlist."
      description="Create a demonstration profile to save properties, comparisons, interior customizations and EMI calculations. Guest choices are preserved on first sign-in."
    >
      <RegisterForm />
    </AuthShell>
  );
}
