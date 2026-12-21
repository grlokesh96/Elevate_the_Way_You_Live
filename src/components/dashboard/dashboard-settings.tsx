"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Save, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";

import { DashboardSection, DashboardSkeleton, EmptyState } from "@/components/dashboard/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { useAuth } from "@/components/auth/auth-provider";
import { useAccountData } from "@/hooks/use-account-data";
import {
  changePasswordSchema,
  profileSchema,
} from "@/lib/validations";

export function DashboardSettings() {
  const { profile, mode, updateProfile, changePassword, signOut } =
    useAuth();
  const { data, loading, reload } = useAccountData();
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const profileForm = useForm<{
    fullName: string;
    phone?: string;
    avatarUrl?: string;
  }>({
    resolver: zodResolver(profileSchema),
    values: {
      fullName: profile?.fullName ?? "",
      phone: profile?.phone ?? "",
      avatarUrl: profile?.avatarUrl ?? "",
    },
  });

  const passwordForm = useForm<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  if (loading || !data || !profile) {
    return <DashboardSkeleton label="Loading settings" />;
  }

  const onProfileSubmit = async (values: {
    fullName: string;
    phone?: string;
    avatarUrl?: string;
  }) => {
    setProfileError("");
    setProfileMessage("");
    try {
      await updateProfile({
        fullName: values.fullName,
        phone: values.phone,
        avatarUrl: values.avatarUrl || null,
      });
      await reload();
      setProfileMessage("Profile updated for this demo session.");
    } catch (caught) {
      setProfileError(
        caught instanceof Error ? caught.message : "Unable to update profile.",
      );
    }
  };

  const onPasswordSubmit = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    setPasswordError("");
    setPasswordMessage("");
    try {
      await changePassword(values.currentPassword, values.newPassword);
      passwordForm.reset();
      setPasswordMessage(
        mode === "local"
          ? "Password updated for this local demo profile."
          : "Password updated with Supabase.",
      );
    } catch (caught) {
      setPasswordError(
        caught instanceof Error ? caught.message : "Unable to change password.",
      );
    }
  };

  const exportAccount = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode,
      profile,
      data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `elevora-${profile.id}-export.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-stone">
          Account settings
        </p>
        <h1 className="mt-3 font-display text-4xl text-midnight sm:text-5xl">
          Your profile, your way.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-charcoal/65">
          Manage your {mode === "local" ? "local demo" : "Supabase"} profile,
          password and data. Demo profile data never mixes with real accounts.
        </p>
      </div>

      <DashboardSection
        eyebrow="Profile"
        title="Personal details"
        description="This name and contact information appears across your dashboard and saved enquiries."
      >
        <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="settings-email">Email</Label>
              <Input
                id="settings-email"
                value={profile.email}
                disabled
                className="mt-2 bg-midnight/[0.03]"
              />
              <p className="mt-2 text-xs text-stone">
                {profile.emailVerified ? "Verified" : "Verification pending"} ·
                Email cannot be changed here.
              </p>
            </div>
            <div>
              <Label htmlFor="settings-role">Role</Label>
              <Input
                id="settings-role"
                value={profile.role}
                disabled
                className="mt-2 bg-midnight/[0.03] capitalize"
              />
            </div>
            <div>
              <Label htmlFor="settings-name">Full name</Label>
              <Input
                id="settings-name"
                className="mt-2"
                {...profileForm.register("fullName")}
              />
              {profileForm.formState.errors.fullName ? (
                <p className="mt-2 text-xs text-[#9b4d45]">
                  {profileForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="settings-phone">Phone</Label>
              <Input
                id="settings-phone"
                type="tel"
                className="mt-2"
                {...profileForm.register("phone")}
              />
              {profileForm.formState.errors.phone ? (
                <p className="mt-2 text-xs text-[#9b4d45]">
                  {profileForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="settings-avatar">Avatar URL (optional)</Label>
              <Input
                id="settings-avatar"
                type="url"
                className="mt-2"
                placeholder="https://"
                {...profileForm.register("avatarUrl")}
              />
              {profileForm.formState.errors.avatarUrl ? (
                <p className="mt-2 text-xs text-[#9b4d45]">
                  {profileForm.formState.errors.avatarUrl.message}
                </p>
              ) : null}
            </div>
          </div>

          {profileError ? (
            <p role="alert" className="mt-5 text-xs text-[#9b4d45]">
              {profileError}
            </p>
          ) : null}
          {profileMessage ? (
            <p role="status" className="mt-5 text-xs text-charcoal/70">
              {profileMessage}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="dark"
            className="mt-7"
            disabled={profileForm.formState.isSubmitting}
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            Save profile
          </Button>
        </form>
      </DashboardSection>

      <DashboardSection
        eyebrow="Security"
        title="Change password"
        description={
          mode === "local"
            ? "The demo password is hashed in this browser with a per-profile salt. This is demonstration security, not production credential storage."
            : "Supabase securely updates your password. You may be asked to reauthenticate depending on your project settings."
        }
      >
        <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} noValidate>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                className="mt-2"
                {...passwordForm.register("currentPassword")}
              />
              {passwordForm.formState.errors.currentPassword ? (
                <p className="mt-2 text-xs text-[#9b4d45]">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                className="mt-2"
                {...passwordForm.register("newPassword")}
              />
              {passwordForm.formState.errors.newPassword ? (
                <p className="mt-2 text-xs text-[#9b4d45]">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                className="mt-2"
                {...passwordForm.register("confirmPassword")}
              />
              {passwordForm.formState.errors.confirmPassword ? (
                <p className="mt-2 text-xs text-[#9b4d45]">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              ) : null}
            </div>
          </div>

          {passwordError ? (
            <p role="alert" className="mt-5 text-xs text-[#9b4d45]">
              {passwordError}
            </p>
          ) : null}
          {passwordMessage ? (
            <p role="status" className="mt-5 text-xs text-charcoal/70">
              {passwordMessage}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="dark"
            className="mt-7"
            disabled={passwordForm.formState.isSubmitting}
          >
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            Update password
          </Button>
        </form>
      </DashboardSection>

      <DashboardSection
        eyebrow="Data and privacy"
        title="Your information, portable."
        description="Download a JSON copy of the profile and account data available to this session."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-sm leading-7 text-charcoal/65">
            {mode === "local"
              ? "This export contains local demo data only. Clearing browser storage removes it. Logging out restores the guest shortlist that existed before sign-in."
              : "This export contains data returned by Supabase for your authenticated user. Row Level Security applies to every query."}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="dark" onClick={exportAccount}>
              <Download aria-hidden="true" className="h-4 w-4" />
              Export data
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void signOut()}
            >
              Sign out
            </Button>
          </div>
        </div>
      </DashboardSection>

      <EmptyState
        icon={<ShieldCheck aria-hidden="true" className="h-6 w-6" />}
        title="Demo and real accounts stay separate"
        description="Local demo profiles are available only when Supabase is not configured. Supabase sessions use their own authentication and database policies."
      />
    </div>
  );
}

export default DashboardSettings;