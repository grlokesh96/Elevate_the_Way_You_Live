import type { AccountGateway } from "@/types/auth";
import { getAuthMode } from "@/services/auth";
import { localAccountGateway } from "@/services/account/local-account";
import { supabaseAccountGateway } from "@/services/account/supabase-account";

let local: AccountGateway | null = null;
let supabase: AccountGateway | null = null;

export function getAccountGateway(): AccountGateway {
  if (getAuthMode() === "supabase") {
    if (!supabase) supabase = supabaseAccountGateway;
    return supabase;
  }

  if (!local) local = localAccountGateway;
  return local;
}

export default getAccountGateway;
