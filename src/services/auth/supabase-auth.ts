import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";

import type {
  AuthGateway,
  AuthResult,
  AuthSession,
  Profile,
  ProfileUpdateInput,
  SignInInput,
  SignUpInput,
} from "@/types/auth";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or use local demo mode.",
    );
  }

  if (!browserClient) {
    browserClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      },
    );
  }

  return browserClient;
}

function mapProfile(
  userId: string,
  email: string,
  metadata: Record<string, unknown>,
  row?: {
    full_name?: string | null;
    phone?: string | null;
    avatar_url?: string | null;
    role?: string | null;
    email_verified?: boolean | null;
    created_at?: string | null;
    updated_at?: string | null;
  } | null,
): Profile {
  const now = new Date().toISOString();
  return {
    id: userId,
    email,
    fullName:
      row?.full_name ??
      (typeof metadata.full_name === "string" ? metadata.full_name : "Elevora Resident"),
    phone: row?.phone ?? (typeof metadata.phone === "string" ? metadata.phone : null),
    role: row?.role === "admin" ? "admin" : "customer",
    avatarUrl:
      row?.avatar_url ??
      (typeof metadata.avatar_url === "string" ? metadata.avatar_url : null),
    emailVerified: row?.email_verified ?? false,
    isDemo: false,
    createdAt: row?.created_at ?? now,
    updatedAt: row?.updated_at ?? now,
  };
}

async function syncSupabaseCookie(session: AuthSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session?.accessToken) {
      await fetch("/api/auth/session", { method: "DELETE" });
      return;
    }

    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "supabase",
        token: session.accessToken,
        expiresAt: session.expiresAt,
      }),
    });
  } catch {
    // Client auth remains available; protected server routes may ask the user
    // to sign in again if the cookie could not be refreshed.
  }
}

async function fetchProfile(
  client: SupabaseClient,
  userId: string,
  email: string,
  metadata: Record<string, unknown>,
): Promise<Profile> {
  const { data, error } = await client
    .from("profiles")
    .select(
      "full_name, phone, avatar_url, role, email_verified, created_at, updated_at",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    // RLS may not be ready during first sign-in. Fall back to auth metadata
    // and create the row on a best-effort basis below.
  }

  if (!data) {
    const profile = mapProfile(userId, email, metadata, null);
    await client.from("profiles").upsert(
      {
        id: userId,
        email,
        full_name: profile.fullName,
        phone: profile.phone,
        avatar_url: profile.avatarUrl,
        role: "customer",
        email_verified: false,
      },
      { onConflict: "id" },
    );
    return profile;
  }

  return mapProfile(userId, email, metadata, data);
}

export function createSupabaseAuthGateway(): AuthGateway {
  return {
    provider: "supabase",

    async getSession() {
      const client = getSupabaseBrowserClient();
      const {
        data: { session },
      } = await client.auth.getSession();
      if (!session?.user) return null;

      const profile = await fetchProfile(
        client,
        session.user.id,
        session.user.email ?? "",
        session.user.user_metadata ?? {},
      );
      profile.emailVerified = Boolean(session.user.email_confirmed_at);

      const authSession: AuthSession = {
        user: profile,
        provider: "supabase",
        expiresAt: new Date(
          (session.expires_at ?? Math.floor(Date.now() / 1000) + 3600) * 1000,
        ).toISOString(),
        accessToken: session.access_token,
      };
      await syncSupabaseCookie(authSession);
      return authSession;
    },

    async signIn({ email, password }: SignInInput) {
      const client = getSupabaseBrowserClient();
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.session?.user) {
        return {
          ok: false,
          error: error?.message ?? "Unable to sign in with Supabase.",
        };
      }

      const profile = await fetchProfile(
        client,
        data.session.user.id,
        data.session.user.email ?? email,
        data.session.user.user_metadata ?? {},
      );
      profile.emailVerified = Boolean(data.session.user.email_confirmed_at);

      const session: AuthSession = {
        user: profile,
        provider: "supabase",
        expiresAt: new Date(
          (data.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600) *
            1000,
        ).toISOString(),
        accessToken: data.session.access_token,
      };
      await syncSupabaseCookie(session);
      return { ok: true, session, message: "Signed in with Supabase." };
    },

    async signUp({ email, password, fullName, phone }: SignUpInput) {
      const client = getSupabaseBrowserClient();
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone?.trim() || null,
          },
          emailRedirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/login`
              : undefined,
        },
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (!data.session) {
        return {
          ok: true,
          message:
            "Account created. Check your email to confirm the address before signing in.",
        };
      }

      const profile = await fetchProfile(
        client,
        data.session.user.id,
        data.session.user.email ?? email,
        data.session.user.user_metadata ?? {},
      );
      const session: AuthSession = {
        user: profile,
        provider: "supabase",
        expiresAt: new Date(
          (data.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600) *
            1000,
        ).toISOString(),
        accessToken: data.session.access_token,
      };
      await syncSupabaseCookie(session);
      return { ok: true, session, message: "Supabase account created." };
    },

    async signOut() {
      const client = getSupabaseBrowserClient();
      await client.auth.signOut();
      await syncSupabaseCookie(null);
    },

    async requestPasswordReset(email: string) {
      const client = getSupabaseBrowserClient();
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/forgot-password`
          : undefined;
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) return { ok: false, error: error.message };
      return {
        ok: true,
        message: "Password reset email sent by Supabase.",
      };
    },

    async resetPassword(_token: string, password: string): Promise<AuthResult> {
      const client = getSupabaseBrowserClient();
      const { error } = await client.auth.updateUser({ password });
      if (error) return { ok: false, error: error.message };
      const session = await this.getSession();
      return {
        ok: true,
        session: session ?? undefined,
        message: "Password updated with Supabase.",
      };
    },

    async updateProfile(userId: string, input: ProfileUpdateInput) {
      const client = getSupabaseBrowserClient();
      const { data, error } = await client
        .from("profiles")
        .update({
          full_name: input.fullName,
          phone: input.phone,
          avatar_url: input.avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select(
          "id, email, full_name, phone, avatar_url, role, email_verified, created_at, updated_at",
        )
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Unable to update profile.");
      }

      return mapProfile(userId, data.email ?? "", {}, data);
    },

    async changePassword(
      _userId: string,
      _currentPassword: string,
      newPassword: string,
    ) {
      const client = getSupabaseBrowserClient();
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
    },

    async getProfile(userId: string) {
      const client = getSupabaseBrowserClient();
      const { data } = await client
        .from("profiles")
        .select(
          "id, email, full_name, phone, avatar_url, role, email_verified, created_at, updated_at",
        )
        .eq("id", userId)
        .maybeSingle();

      if (!data) return null;
      return mapProfile(userId, data.email ?? "", {}, data);
    },
  };
}

export default createSupabaseAuthGateway;