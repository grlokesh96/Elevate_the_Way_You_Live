import { getSupabaseBrowserClient } from "@/services/auth/supabase-auth";
import { buildDashboardFromRows } from "@/services/admin/types";
import type { AdminGateway, AdminCustomerRow } from "@/services/admin/types";
import type { AccountEnquiry } from "@/types/auth";
import type { Booking } from "@/types/booking";
import { mapBooking } from "@/services/booking/supabase-booking";
import { useAdminDataStore } from "@/store/use-admin-data-store";

function mapEnquiry(row: Record<string, unknown>): AccountEnquiry {
  return {
    id: String(row.id),
    reference: String(row.reference),
    name: String(row.name),
    email: String(row.email),
    summary: String(row.summary),
    status:
      row.status === "in-progress" || row.status === "closed"
        ? row.status
        : row.status === "local"
          ? "local"
          : "new",
    createdAt: String(row.created_at),
  };
}

export const supabaseAdminGateway: AdminGateway = {
  async listBookings() {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapBooking(row as Record<string, unknown>));
  },

  async listEnquiries() {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapEnquiry(row as Record<string, unknown>));
  },

  async listCustomers() {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("profiles")
      .select(
        "id, email, full_name, phone, role, created_at, wishlists(count), enquiries(count), bookings(count)",
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => {
      const record = row as unknown as {
        id: string;
        email: string;
        full_name: string | null;
        phone: string | null;
        role: string | null;
        created_at: string;
        wishlists?: { count: number }[];
        enquiries?: { count: number }[];
        bookings?: { count: number }[];
      };
      return {
        id: record.id,
        email: record.email,
        fullName: record.full_name ?? "Elevora Resident",
        phone: record.phone,
        role: record.role === "admin" ? "admin" : "customer",
        isDemo: false,
        createdAt: record.created_at,
        bookings: record.bookings?.[0]?.count ?? 0,
        enquiries: record.enquiries?.[0]?.count ?? 0,
        wishlist: record.wishlists?.[0]?.count ?? 0,
      } satisfies AdminCustomerRow;
    });
  },

  async updateEnquiryStatus(id, status) {
    const client = getSupabaseBrowserClient();
    const { error } = await client
      .from("enquiries")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async updateBookingStatus(id, status) {
    const client = getSupabaseBrowserClient();
    const { error } = await client
      .from("bookings")
      .update({
        status,
        updated_at: new Date().toISOString(),
        cancelled_at:
          status === "cancelled" ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async dashboard() {
    const state = useAdminDataStore.getState();
    const [enquiries, bookings, customers] = await Promise.all([
      this.listEnquiries(),
      this.listBookings(),
      this.listCustomers(),
    ]);
    return buildDashboardFromRows({
      properties: state.properties,
      inventory: state.inventoryUnits,
      enquiries,
      bookings,
      customers,
    });
  },

  async saveProperty(input) {
    const client = getSupabaseBrowserClient();
    const id = input.id ?? `listing-admin-${Date.now().toString(36)}`;
    const { error } = await client.from("properties").upsert(
      {
        id,
        slug: input.slug,
        title: input.title,
        category: input.category,
        status: input.status,
        price_inr: input.priceInr,
        area_sqft: input.areaSqft,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        locality: input.locality,
        city: "Hyderabad",
        state: "Telangana",
        country: "India",
        postal_code: input.postalCode ?? null,
        summary: input.summary,
        description: input.description,
        image_src: input.imageSrc,
        image_alt: input.imageAlt,
        construction_status: input.constructionStatus,
        possession_label: input.possessionLabel,
        possession_date: input.possessionDate ?? null,
        project_id: input.projectId ?? null,
        featured: input.featured ?? false,
        is_demo: true,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    useAdminDataStore.getState().upsertProperty({ ...input, id });
    return id;
  },

  async deleteProperty(id) {
    const client = getSupabaseBrowserClient();
    const { error } = await client.from("properties").delete().eq("id", id);
    if (error) throw new Error(error.message);
    useAdminDataStore.getState().deleteProperty(id);
  },

  async saveProject(input) {
    const client = getSupabaseBrowserClient();
    const id = input.id ?? `project-admin-${Date.now().toString(36)}`;
    const { error } = await client.from("projects").upsert(
      {
        id,
        slug: input.slug,
        name: input.name,
        category: input.category,
        status: input.status,
        locality: input.locality,
        city: "Hyderabad",
        state: "Telangana",
        country: "India",
        postal_code: input.postalCode ?? null,
        summary: input.summary,
        image_src: input.imageSrc,
        image_alt: input.imageAlt,
        is_demo: true,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    useAdminDataStore.getState().upsertProject({ ...input, id });
    return id;
  },

  async deleteProject(id) {
    const client = getSupabaseBrowserClient();
    const { error } = await client.from("projects").delete().eq("id", id);
    if (error) throw new Error(error.message);
    useAdminDataStore.getState().deleteProject(id);
  },

  async setApartmentStatus(id, status) {
    const client = getSupabaseBrowserClient();
    const { error } = await client
      .from("apartments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(error.message);
    useAdminDataStore.getState().setApartmentStatus(id, status);
  },
};

export default supabaseAdminGateway;