import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";

import type { Profile, UserRole } from "@/types/auth";
import { AUTH_COOKIE_NAME } from "@/constants/auth";
import { isSupabaseConfigured } from "@/services/auth/supabase-auth";

interface AuthCookiePayload {
  provider: "local" | "supabase";
  token: string;
  userId?: string;
  email?: string;
  name?: string;
  role?: UserRole;
  expiresAt: string;
}

export interface ServerSession {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  provider: "local" | "supabase";
  isDemo: boolean;
  expiresAt: string;
}

export function encodeAuthCookie(payload: AuthCookiePayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeAuthCookie(value: string): AuthCookiePayload | null {
  try {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    ) as AuthCookiePayload;
    if (!parsed.provider || !parsed.expiresAt) return null;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function verifySupabaseCookie(
  payload: AuthCookiePayload,
): Promise<ServerSession | null> {
  if (!isSupabaseConfigured()) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const client = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${payload.token}` } },
  });

  const { data, error } = await client.auth.getUser(payload.token);
  if (error || !data.user) return null;

  const { data: profile } = await client
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    userId: data.user.id,
    email: data.user.email ?? payload.email ?? "",
    fullName:
      profile?.full_name ??
      (typeof data.user.user_metadata?.full_name === "string"
        ? data.user.user_metadata.full_name
        : "Elevora Resident"),
    role: profile?.role === "admin" ? "admin" : "customer",
    provider: "supabase",
    isDemo: false,
    expiresAt: payload.expiresAt,
  };
}

export async function getServerSession(): Promise<ServerSession | null> {
  const store = await cookies();
  const cookie = store.get(AUTH_COOKIE_NAME)?.value;
  if (!cookie) return null;

  const payload = decodeAuthCookie(cookie);
  if (!payload) return null;

  if (payload.provider === "local") {
    // Local demo sessions are intentionally disabled when Supabase is
    // configured so demo profiles never mix with real accounts.
    if (isSupabaseConfigured()) return null;
    if (!payload.userId || !payload.email) return null;
    return {
      userId: payload.userId,
      email: payload.email,
      fullName: payload.name ?? "Elevora Demo Resident",
      role: payload.role === "admin" ? "admin" : "customer",
      provider: "local",
      isDemo: true,
      expiresAt: payload.expiresAt,
    };
  }

  return verifySupabaseCookie(payload);
}

export async function getServerProfile(): Promise<Profile | null> {
  const session = await getServerSession();
  if (!session) return null;
  return {
    id: session.userId,
    email: session.email,
    fullName: session.fullName,
    phone: null,
    role: session.role,
    avatarUrl: null,
    emailVerified: true,
    isDemo: session.isDemo,
    createdAt: session.expiresAt,
    updatedAt: session.expiresAt,
  };
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    priority: "high" as const,
    path: "/",
  };
}