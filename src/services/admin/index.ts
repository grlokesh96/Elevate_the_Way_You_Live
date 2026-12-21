import type { AdminGateway } from "@/services/admin/types";
import { getAuthMode } from "@/services/auth";
import { localAdminGateway } from "@/services/admin/local-admin";
import { supabaseAdminGateway } from "@/services/admin/supabase-admin";

let local: AdminGateway | null = null;
let supabase: AdminGateway | null = null;

export function getAdminGateway(): AdminGateway {
  if (getAuthMode() === "supabase") {
    if (!supabase) supabase = supabaseAdminGateway;
    return supabase;
  }
  if (!local) local = localAdminGateway;
  return local;
}

export default getAdminGateway;
