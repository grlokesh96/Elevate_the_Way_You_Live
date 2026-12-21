import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import {
  AUTH_COOKIE_MAX_AGE,
  AUTH_COOKIE_NAME,
} from "@/constants/auth";
import {
  encodeAuthCookie,
  getSessionCookieOptions,
} from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/services/auth/supabase-auth";

export const dynamic = "force-dynamic";

interface SessionPayload {
  provider: "local" | "supabase";
  token: string;
  userId?: string;
  email?: string;
  name?: string;
  role?: "customer" | "admin";
  expiresAt?: string;
}

async function verifySupabaseToken(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;

  const client = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;

  const { data: profile } = await client
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    userId: data.user.id,
    email: data.user.email ?? "",
    name:
      profile?.full_name ??
      (typeof data.user.user_metadata?.full_name === "string"
        ? data.user.user_metadata.full_name
        : "Elevora Resident"),
    role: (profile?.role === "admin" ? "admin" : "customer") as
      | "admin"
      | "customer",
  };
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as SessionPayload;

    if (payload.provider === "local") {
      if (isSupabaseConfigured()) {
        return Response.json(
          {
            ok: false,
            error: "Local demo sign-in is disabled while Supabase is configured.",
          },
          { status: 403 },
        );
      }
      if (!payload.userId || !payload.email || !payload.token) {
        return Response.json({ ok: false, error: "Invalid session." }, { status: 400 });
      }

      const expiresAt =
        payload.expiresAt ??
        new Date(Date.now() + AUTH_COOKIE_MAX_AGE * 1000).toISOString();
      const cookie = encodeAuthCookie({
        provider: "local",
        token: payload.token,
        userId: payload.userId,
        email: payload.email,
        name: payload.name,
        role: payload.role === "admin" ? "admin" : "customer",
        expiresAt,
      });
      const response = NextResponse.json({ ok: true });
      response.cookies.set(AUTH_COOKIE_NAME, cookie, {
        ...getSessionCookieOptions(),
        maxAge: AUTH_COOKIE_MAX_AGE,
      });
      return response;
    }

    if (payload.provider === "supabase") {
      const verified = await verifySupabaseToken(payload.token);
      if (!verified) {
        return Response.json(
          { ok: false, error: "Unable to verify Supabase session." },
          { status: 401 },
        );
      }

      const expiresAt =
        payload.expiresAt ??
        new Date(Date.now() + AUTH_COOKIE_MAX_AGE * 1000).toISOString();
      const cookie = encodeAuthCookie({
        provider: "supabase",
        token: payload.token,
        ...verified,
        expiresAt,
      });
      const response = NextResponse.json({ ok: true });
      response.cookies.set(AUTH_COOKIE_NAME, cookie, {
        ...getSessionCookieOptions(),
        maxAge: AUTH_COOKIE_MAX_AGE,
      });
      return response;
    }

    return Response.json({ ok: false, error: "Unknown provider." }, { status: 400 });
  } catch {
    return Response.json(
      { ok: false, error: "Invalid session request." },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });
  return response;
}

export async function GET() {
  const { getServerSession } = await import("@/lib/server/auth");
  const session = await getServerSession();
  return Response.json({ ok: true, session });
}