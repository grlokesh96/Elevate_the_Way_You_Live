"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LogIn, ShieldCheck, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { useAuth } from "@/components/auth/auth-provider";
import { DEMO_PASSWORD, DEMO_PROFILE_SEEDS } from "@/constants/auth";
import { loginSchema, type LoginFormValues } from "@/lib/validations";

export function LoginForm() {
  const { signIn, mode } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [demoLoading, setDemoLoading] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const getNextPath = () => {
    if (typeof window === "undefined") return "/dashboard";
    const next = new URLSearchParams(window.location.search).get("next");
    return next && next.startsWith("/") ? next : "/dashboard";
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError("");
    const result = await signIn(values);
    if (!result.ok) {
      setServerError(result.error ?? "Unable to sign in.");
      return;
    }
    router.push(getNextPath());
    router.refresh();
  };

  const signInAsDemo = async (email: string) => {
    setServerError("");
    setDemoLoading(email);
    try {
      const result = await signIn({ email, password: DEMO_PASSWORD });
      if (!result.ok) {
        setServerError(result.error ?? "Unable to sign in.");
        return;
      }
      router.push(getNextPath());
      router.refresh();
    } finally {
      setDemoLoading("");
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-5">
          <div>
            <Label htmlFor="login-email" className="text-ivory/70">
              Email
            </Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="you@example.com"
              aria-invalid={errors.email ? true : undefined}
              {...register("email")}
            />
            {errors.email ? (
              <p className="mt-2 text-xs text-[#e0a29a]">{errors.email.message}</p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="login-password" className="text-ivory/70">
              Password
            </Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="Your password"
              aria-invalid={errors.password ? true : undefined}
              {...register("password")}
            />
            {errors.password ? (
              <p className="mt-2 text-xs text-[#e0a29a]">
                {errors.password.message}
              </p>
            ) : null}
          </div>
        </div>

        {serverError ? (
          <p
            role="alert"
            className="mt-5 border border-[#9b4d45]/50 bg-[#9b4d45]/15 px-4 py-3 text-xs leading-6 text-[#efb7b0]"
          >
            {serverError}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="mt-7 w-full"
          disabled={isSubmitting}
        >
          <LogIn aria-hidden="true" className="h-4 w-4" />
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between gap-4 text-xs">
        <Link
          href="/forgot-password"
          className="text-ivory/60 underline underline-offset-4 transition-colors hover:text-champagne"
        >
          Forgot password?
        </Link>
        <Link
          href="/register"
          className="text-ivory/60 underline underline-offset-4 transition-colors hover:text-champagne"
        >
          Create an account
        </Link>
      </div>

      {mode === "local" ? (
        <div className="mt-10 border border-white/12 bg-white/[0.035] p-5">
          <p className="flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            Local demo profiles
          </p>
          <p className="mt-3 text-xs leading-6 text-ivory/55">
            No Supabase keys are configured, so authentication runs locally.
            Use one of these fictional profiles or register your own. Data is
            isolated per profile in this browser.
          </p>
          <div className="mt-5 space-y-2">
            {DEMO_PROFILE_SEEDS.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => signInAsDemo(profile.email)}
                disabled={demoLoading !== ""}
                className="flex w-full items-center justify-between gap-4 border border-white/12 bg-white/5 px-4 py-3 text-left transition-colors hover:border-champagne disabled:opacity-50"
              >
                <span className="flex items-center gap-3">
                  <UserRound
                    aria-hidden="true"
                    className="h-4 w-4 text-champagne"
                  />
                  <span>
                    <span className="block text-sm text-ivory">
                      {profile.fullName}
                    </span>
                    <span className="mt-1 block text-[10px] uppercase tracking-[0.16em] text-ivory/45">
                      {profile.role} · {profile.email}
                    </span>
                  </span>
                </span>
                <span className="font-sans text-[9px] uppercase tracking-[0.18em] text-champagne">
                  {demoLoading === profile.email ? "Signing in…" : "Use profile"}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-[10px] leading-5 text-ivory/40">
            Demo password for all profiles: {DEMO_PASSWORD}. These credentials
            are intentionally public and must never be used in production.
          </p>
        </div>
      ) : (
        <p className="mt-8 border border-white/12 bg-white/[0.035] px-5 py-4 text-xs leading-6 text-ivory/55">
          Supabase authentication is configured. Local demo profiles are
          disabled so real and demo accounts remain separate.
        </p>
      )}
    </div>
  );
}

export default LoginForm;