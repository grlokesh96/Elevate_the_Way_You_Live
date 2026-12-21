"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Checkbox, Label } from "@/components/ui/form-primitives";
import { useAuth } from "@/components/auth/auth-provider";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/lib/validations";

export function RegisterForm() {
  const { signUp, mode } = useAuth();
  const router = useRouter();
  const [serverMessage, setServerMessage] = useState("");
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      consent: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError("");
    setServerMessage("");
    const result = await signUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      phone: values.phone,
    });

    if (!result.ok) {
      setServerError(result.error ?? "Unable to create account.");
      return;
    }

    if (result.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setServerMessage(
      result.message ?? "Account created. You can now sign in.",
    );
  };

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-5">
          <div>
            <Label htmlFor="register-name" className="text-ivory/70">
              Full name
            </Label>
            <Input
              id="register-name"
              autoComplete="name"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="Your name"
              {...register("fullName")}
            />
            {errors.fullName ? (
              <p className="mt-2 text-xs text-[#e0a29a]">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="register-email" className="text-ivory/70">
              Email
            </Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email ? (
              <p className="mt-2 text-xs text-[#e0a29a]">
                {errors.email.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="register-phone" className="text-ivory/70">
              Phone (optional)
            </Label>
            <Input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="+91"
              {...register("phone")}
            />
            {errors.phone ? (
              <p className="mt-2 text-xs text-[#e0a29a]">
                {errors.phone.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="register-password" className="text-ivory/70">
              Password
            </Label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="At least 10 characters"
              {...register("password")}
            />
            {errors.password ? (
              <p className="mt-2 text-xs text-[#e0a29a]">
                {errors.password.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="register-confirm" className="text-ivory/70">
              Confirm password
            </Label>
            <Input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              className="mt-2 border-white/20 bg-white/5 text-ivory placeholder:text-ivory/35"
              placeholder="Repeat your password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword ? (
              <p className="mt-2 text-xs text-[#e0a29a]">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>
          <Controller
            control={control}
            name="consent"
            render={({ field }) => (
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-6 text-ivory/65">
                <Checkbox
                  checked={field.value === true}
                  onCheckedChange={(checked) =>
                    field.onChange(checked === true)
                  }
                  className="mt-0.5 border-white/35 bg-white/5"
                />
                <span>
                  I understand this is a demonstration and my account is
                  {mode === "local" ? " stored in this browser only" : " managed by Supabase"}.
                </span>
              </label>
            )}
          />
          {errors.consent ? (
            <p className="text-xs text-[#e0a29a]">{errors.consent.message}</p>
          ) : null}
        </div>

        {serverError ? (
          <p
            role="alert"
            className="mt-5 border border-[#9b4d45]/50 bg-[#9b4d45]/15 px-4 py-3 text-xs leading-6 text-[#efb7b0]"
          >
            {serverError}
          </p>
        ) : null}
        {serverMessage ? (
          <p
            role="status"
            className="mt-5 border border-champagne/40 bg-champagne/10 px-4 py-3 text-xs leading-6 text-champagne"
          >
            {serverMessage}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="mt-7 w-full"
          disabled={isSubmitting}
        >
          <UserPlus aria-hidden="true" className="h-4 w-4" />
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-7 text-center text-xs text-ivory/55">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-champagne underline underline-offset-4 hover:text-ivory"
        >
          Sign in
        </Link>
      </p>

      {mode === "local" ? (
        <p className="mt-7 border border-white/12 bg-white/[0.035] px-5 py-4 text-xs leading-6 text-ivory/55">
          Local registration creates a fictional customer profile in this
          browser. It does not create a real account or send an email.
        </p>
      ) : null}
    </div>
  );
}

export default RegisterForm;