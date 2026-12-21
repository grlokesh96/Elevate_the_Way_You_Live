import type { AuthGateway } from "@/types/auth";
import {
  createSupabaseAuthGateway,
  isSupabaseConfigured,
} from "@/services/auth/supabase-auth";
import { localAuthGateway } from "@/services/auth/local-auth";

let cachedGateway: AuthGateway | null = null;

/**
 * Returns the configured auth gateway.
 *
 * Supabase is used only when both public environment variables are present.
 * Otherwise the site runs fully in local demo mode with no external calls.
 */
export function getAuthGateway(): AuthGateway {
  if (cachedGateway) return cachedGateway;
  cachedGateway = isSupabaseConfigured()
    ? createSupabaseAuthGateway()
    : localAuthGateway;
  return cachedGateway;
}

export function getAuthMode(): "local" | "supabase" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

export { isSupabaseConfigured };

export default getAuthGateway;
