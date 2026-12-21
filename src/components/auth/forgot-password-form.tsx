"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { KeyRound, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { useAuth } from "@/components/auth/auth-provider";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validations";

type ForgotValues = { email: string };

type ResetValues = {
  password: string;
  confirmPassword: string;
};

export function ForgotPasswordForm() {
  const { requestPasswordReset, resetPassword, mode } = useAuth();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resetUrl, setResetUrl] = useState("");

  const params =
    typeof window === "undefined"
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);
  const resetToken = params.get("token") ?? "";
  const resetEmail = params.get("email") ?? "";
  const isResetMode = Boolean(resetToken) || mode === "supabase" && (
    params.get("type") === "recovery" ||
    (typeof window !== "undefined" &&
      window.location.hash.includes("type=recovery"))
  );

  const requestForm = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: resetEmail },
  });

  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onRequest = async (values: { email: string }) => {
    setError("");
    setMessage("");
    const result = await requestPasswordReset(values.email);
    if (!result.ok) {
      setError(result.error ?? "Unable to prepare password reset.");
      return;
    }
    setMessage(
      result.message ??
        "If a matching account exists, reset instructions have been prepared.",
    );
    setResetUrl(result.resetUrl ?? "");
  };

  const onReset = async (values: ResetValues) => {
    setError("");
    const result = await resetPassword(resetToken, values.password);
    if (!result.ok) {
      setError(result.error ?? "Unable to reset password.");
      return;
    }
    if (result.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }
    setMessage(
      result.message ?? "Password updated. You can now sign in.",
    );
  };

  if (isResetMode) {
    return (
      <div>
        <p className="border border-white/12 bg-white/[0.035] px-5 py-4 text-xs leading-6 text-ivory/60">
          {mode === "local"
            ? `Choose a new password for ${resetEmail || "your local demo account"}.`
            : "Choose a new password for your Supabase account."}
        </p>
        <form onSubmit={resetForm.handleSubmit(onReset)} noValidate className="mt-7">
          <div className="space-y-5">
            <div>
              <Label htmlFor="reset-password" className="text-ivory/70">
                New password
              </Label>
              <Input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                className="mt-2 border-white/20 bg-white/5 text-ivory"
                {...resetForm.register("password")}
              />
              {resetForm.formState.errors.password ? (
                <p className="mt-2 text-xs text-[#e0a29a]">
                  {resetForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="reset-confirm" className="text-ivory/70">
                Confirm new password
              </Label>
              <Input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                className="mt-2 border-white/20 bg-white/5 text-ivory"
                {...resetForm.register("confirmPassword")}
              />
              {resetForm.formState.errors.confirmPassword ? (
                <p className="mt-2 text-xs text-[#e0a29a]">
                  {resetForm.formState.errors.confirmPassword.message}
                </p>
              ) : null}
            </div>
          </div>

          {error ? (
            <p role="alert" className="mt-5 border border-[#9b4d45]/50 bg-[#9b4d45]/15 px-4 py-3 text-xs leading-6 text-[#efb7b0]">
              {error}
            </p>
          ) : null}
          {message ? (
            <p role="status" className="mt-5 border border-champagne/40 bg-champagne/10 px-4 py-3 text-xs leading-6 text-champagne">
              {message}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="mt-7 w-full"
            disabled={resetForm.formState.isSubmitting}
          >
            <KeyRound aria-hidden="true" className="h-4 w-4" />
            Update password
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <form onSubmit={requestForm.handleSubmit(onRequest)} noValidate>
        <Label htmlFor="forgot-email" className="text-ivory/70">
          Account email
        </Label>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
          placeholder="you@example.com"
          {...requestForm.register("email")}
        />
        {requestForm.formState.errors.email ? (
          <p className="mt-2 text-xs text-[#e0a29a]">
            {requestForm.formState.errors.email.message}
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="mt-5 border border-[#9b4d45]/50 bg-[#9b4d45]/15 px-4 py-3 text-xs leading-6 text-[#efb7b0]">
            {error}
          </p>
        ) : null}
        {message ? (
          <div role="status" className="mt-5 border border-champagne/40 bg-champagne/10 px-4 py-3 text-xs leading-6 text-champagne">
            <p>{message}</p>
            {resetUrl ? (
              <Link
                href={resetUrl}
                className="mt-3 inline-flex items-center gap-2 font-semibold uppercase tracking-[0.18em] underline underline-offset-4"
              >
                <KeyRound aria-hidden="true" className="h-3.5 w-3.5" />
                Open local reset link
              </Link>
            ) : null}
          </div>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="mt-7 w-full"
          disabled={requestForm.formState.isSubmitting}
        >
          <Mail aria-hidden="true" className="h-4 w-4" />
          {mode === "local" ? "Prepare local reset link" : "Send reset email"}
        </Button>
      </form>

      <p className="mt-7 text-center text-xs text-ivory/55">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="text-champagne underline underline-offset-4 hover:text-ivory"
        >
          Back to sign in
        </Link>
      </p>

      {mode === "local" ? (
        <p className="mt-7 border border-white/12 bg-white/[0.035] px-5 py-4 text-xs leading-6 text-ivory/55">
          Demo mode never sends email. The reset link is shown here and expires
          after 30 minutes.
        </p>
      ) : null}
    </div>
  );
}

export default ForgotPasswordForm;