import type {
  AccountBooking,
  AccountData,
  AccountEmiCalculation,
  AccountEnquiry,
  AccountGateway,
  AccountInteriorConfiguration,
  Profile,
} from "@/types/auth";
import { getSupabaseBrowserClient } from "@/services/auth/supabase-auth";
import {
  cancelSupabaseBooking,
  createSupabaseBooking,
  getSupabaseSlotAvailability,
  mapBooking,
  rescheduleSupabaseBooking,
} from "@/services/booking/supabase-booking";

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
        : "new",
    createdAt: String(row.created_at),
  };
}

export const supabaseAccountGateway: AccountGateway = {
  async load(userId: string): Promise<AccountData> {
    const client = getSupabaseBrowserClient();
    const [
      profileResult,
      wishlistResult,
      comparisonResult,
      enquiryResult,
      bookingResult,
      interiorResult,
      emiResult,
      recentResult,
    ] = await Promise.all([
      client.from("profiles").select("*").eq("id", userId).single(),
      client.from("wishlists").select("property_id").eq("user_id", userId),
      client.from("comparisons").select("property_id").eq("user_id", userId),
      client
        .from("enquiries")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      client
        .from("bookings")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      client
        .from("interior_customizations")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
      client
        .from("emi_calculations")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      client
        .from("recently_viewed")
        .select("property_id, viewed_at")
        .eq("user_id", userId)
        .order("viewed_at", { ascending: false })
        .limit(8),
    ]);

    if (profileResult.error) throw new Error(profileResult.error.message);

    const profileRow = profileResult.data as Record<string, unknown>;
    const profile: Profile = {
      id: String(profileRow.id),
      email: String(profileRow.email),
      fullName: String(profileRow.full_name ?? "Elevora Resident"),
      phone: (profileRow.phone as string | null) ?? null,
      role: profileRow.role === "admin" ? "admin" : "customer",
      avatarUrl: (profileRow.avatar_url as string | null) ?? null,
      emailVerified: Boolean(profileRow.email_verified),
      isDemo: false,
      createdAt: String(profileRow.created_at),
      updatedAt: String(profileRow.updated_at),
    };

    return {
      profile,
      wishlistIds: (wishlistResult.data ?? []).map((row) =>
        String(row.property_id),
      ),
      compareIds: (comparisonResult.data ?? []).map((row) =>
        String(row.property_id),
      ),
      recentlyViewedIds: (recentResult.data ?? []).map((row) =>
        String(row.property_id),
      ),
      emiListingId:
        (emiResult.data ?? []).length > 0
          ? String((emiResult.data ?? [])[0].property_id ?? "")
          : null,
      enquiries: (enquiryResult.data ?? []).map((row) =>
        mapEnquiry(row as Record<string, unknown>),
      ),
      bookings: (bookingResult.data ?? []).map((row) => ({
        id: String(row.id),
        reference: String(row.reference),
        propertyId: String(row.property_id),
        propertyTitle: String(row.property_title),
        preferredDate: String(row.preferred_date),
        timeSlot: String(row.time_slot),
        visitors: Number(row.visitors),
        visitType: row.visit_type === "virtual" ? "virtual" : "physical",
        status: row.status as AccountBooking["status"],
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        cancelledAt: (row.cancelled_at as string | null) ?? null,
      })),
      interiorConfigurations: (interiorResult.data ?? []).map((row) => ({
        id: String(row.id),
        propertyKey: String(row.property_key),
        layoutId: String(row.layout_id),
        wallColor: String(row.wall_color),
        flooring: String(row.flooring),
        furnitureStyle: String(row.furniture_style),
        lighting: String(row.lighting),
        savedAt: String(row.updated_at),
      })),
      emiCalculations: (emiResult.data ?? []).map((row) => ({
        id: String(row.id),
        propertyKey: (row.property_id as string | null) ?? null,
        propertyPrice: Number(row.property_price),
        downPayment: Number(row.down_payment),
        loanAmount: Number(row.loan_amount),
        annualRate: Number(row.annual_rate),
        tenureYears: Number(row.tenure_years),
        monthlyEmi: Number(row.monthly_emi),
        totalInterest: Number(row.total_interest),
        totalPayment: Number(row.total_payment),
        savedAt: String(row.created_at),
      })),
    };
  },

  async saveWishlist(userId: string, ids: string[]) {
    const client = getSupabaseBrowserClient();
    await client.from("wishlists").delete().eq("user_id", userId);
    if (ids.length > 0) {
      const { error } = await client.from("wishlists").insert(
        ids.map((propertyId) => ({
          user_id: userId,
          property_id: propertyId,
        })),
      );
      if (error) throw new Error(error.message);
    }
  },

  async saveCompare(userId: string, ids: string[]) {
    const client = getSupabaseBrowserClient();
    await client.from("comparisons").delete().eq("user_id", userId);
    if (ids.length > 0) {
      const { error } = await client.from("comparisons").insert(
        ids.slice(0, 4).map((propertyId, index) => ({
          user_id: userId,
          property_id: propertyId,
          position: index,
        })),
      );
      if (error) throw new Error(error.message);
    }
  },

  async saveEmiListing(userId: string, id: string | null) {
    if (!id) return;
    const client = getSupabaseBrowserClient();
    await client.from("recently_viewed").upsert(
      {
        user_id: userId,
        property_id: id,
        viewed_at: new Date().toISOString(),
        context: "emi",
      },
      { onConflict: "user_id,property_id" },
    );
  },

  async saveRecentlyViewed(userId: string, ids: string[]) {
    const client = getSupabaseBrowserClient();
    if (ids.length === 0) return;
    const now = new Date().toISOString();
    const { error } = await client.from("recently_viewed").upsert(
      ids.slice(0, 8).map((propertyId) => ({
        user_id: userId,
        property_id: propertyId,
        context: "view",
        viewed_at: now,
      })),
      { onConflict: "user_id,property_id" },
    );
    if (error) throw new Error(error.message);
  },

  async saveEmiCalculation(
    userId: string,
    calculation: Omit<AccountEmiCalculation, "id" | "savedAt">,
  ) {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("emi_calculations")
      .insert({
        user_id: userId,
        property_id: calculation.propertyKey,
        property_price: calculation.propertyPrice,
        down_payment: calculation.downPayment,
        loan_amount: calculation.loanAmount,
        annual_rate: calculation.annualRate,
        tenure_years: calculation.tenureYears,
        monthly_emi: calculation.monthlyEmi,
        total_interest: calculation.totalInterest,
        total_payment: calculation.totalPayment,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "Unable to save.");
    return {
      id: String(data.id),
      propertyKey: (data.property_id as string | null) ?? null,
      propertyPrice: Number(data.property_price),
      downPayment: Number(data.down_payment),
      loanAmount: Number(data.loan_amount),
      annualRate: Number(data.annual_rate),
      tenureYears: Number(data.tenure_years),
      monthlyEmi: Number(data.monthly_emi),
      totalInterest: Number(data.total_interest),
      totalPayment: Number(data.total_payment),
      savedAt: String(data.created_at),
    };
  },

  async deleteEmiCalculation(userId: string, id: string) {
    const client = getSupabaseBrowserClient();
    const { error } = await client
      .from("emi_calculations")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async saveEnquiry(
    userId: string,
    enquiry: Omit<AccountEnquiry, "id" | "createdAt">,
  ) {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("enquiries")
      .insert({
        user_id: userId,
        reference: enquiry.reference,
        name: enquiry.name,
        email: enquiry.email,
        summary: enquiry.summary,
        status: enquiry.status,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "Unable to save.");
    return mapEnquiry(data as Record<string, unknown>);
  },

  async createBooking(
    userId: string,
    input: Omit<import("@/types/booking").BookingInput, "userId">,
  ) {
    return createSupabaseBooking({ ...input, userId });
  },

  async rescheduleBooking(
    userId: string,
    bookingId: string,
    preferredDate: string,
    timeSlot: import("@/types/booking").TimeSlotId,
  ) {
    return rescheduleSupabaseBooking(
      userId,
      bookingId,
      preferredDate,
      timeSlot,
    );
  },

  async cancelBooking(userId: string, bookingId: string) {
    return cancelSupabaseBooking(userId, bookingId);
  },

  async getSlotAvailability(propertyId: string, date: string) {
    return getSupabaseSlotAvailability(propertyId, date);
  },

  async saveInteriorConfiguration(
    userId: string,
    configuration: Omit<AccountInteriorConfiguration, "id" | "savedAt">,
  ) {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("interior_customizations")
      .upsert(
        {
          user_id: userId,
          property_key: configuration.propertyKey,
          layout_id: configuration.layoutId,
          wall_color: configuration.wallColor,
          flooring: configuration.flooring,
          furniture_style: configuration.furnitureStyle,
          lighting: configuration.lighting,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,property_key,layout_id" },
      )
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "Unable to save.");
    return {
      id: String(data.id),
      propertyKey: String(data.property_key),
      layoutId: String(data.layout_id),
      wallColor: String(data.wall_color),
      flooring: String(data.flooring),
      furnitureStyle: String(data.furniture_style),
      lighting: String(data.lighting),
      savedAt: String(data.updated_at),
    };
  },
};

export default supabaseAccountGateway;