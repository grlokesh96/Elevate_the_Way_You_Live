import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getServerSession } from "@/lib/server/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to your Elevora demonstration account or a local demo profile.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const session = await getServerSession();
  if (session) redirect("/dashboard");

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Your Elevora, personally."
      description="Sign in to keep saved residences, comparisons, interior configurations and EMI estimates together in one place."
    >
      <LoginForm />
    </AuthShell>
  );
}
