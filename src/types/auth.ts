export type UserRole = "customer" | "admin";
export type AuthProvider = "local" | "supabase";

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  avatarUrl: string | null;
  emailVerified: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: Profile;
  provider: AuthProvider;
  /** ISO timestamp. */
  expiresAt: string;
  accessToken?: string;
}

export interface AuthResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
  message?: string;
  /** Local demo only: the reset link is returned because no email is sent. */
  resetUrl?: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface ProfileUpdateInput {
  fullName?: string;
  phone?: string;
  avatarUrl?: string | null;
}

export interface AuthGateway {
  readonly provider: AuthProvider;
  getSession(): Promise<AuthSession | null>;
  signIn(input: SignInInput): Promise<AuthResult>;
  signUp(input: SignUpInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<AuthResult>;
  resetPassword(token: string, password: string): Promise<AuthResult>;
  updateProfile(userId: string, input: ProfileUpdateInput): Promise<Profile>;
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void>;
  getProfile(userId: string): Promise<Profile | null>;
  /** Local demo only. */
  listDemoProfiles?(): Promise<Profile[]>;
}

export interface AccountData {
  profile: Profile;
  wishlistIds: string[];
  compareIds: string[];
  recentlyViewedIds: string[];
  emiListingId: string | null;
  enquiries: AccountEnquiry[];
  bookings: AccountBooking[];
  interiorConfigurations: AccountInteriorConfiguration[];
  emiCalculations: AccountEmiCalculation[];
}

export interface AccountEnquiry {
  id: string;
  reference: string;
  name: string;
  email: string;
  summary: string;
  status: "local" | "new" | "in-progress" | "closed";
  createdAt: string;
}

export interface AccountBooking {
  id: string;
  reference: string;
  propertyId: string;
  propertyTitle: string;
  preferredDate: string;
  timeSlot: string;
  visitors: number;
  visitType: "physical" | "virtual";
  status: "requested" | "confirmed" | "rescheduled" | "cancelled" | "completed";
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
}

export interface AccountInteriorConfiguration {
  id: string;
  propertyKey: string;
  layoutId: string;
  wallColor: string;
  flooring: string;
  furnitureStyle: string;
  lighting: string;
  savedAt: string;
}

export interface AccountEmiCalculation {
  id: string;
  propertyKey: string | null;
  propertyPrice: number;
  downPayment: number;
  loanAmount: number;
  annualRate: number;
  tenureYears: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  savedAt: string;
}

export interface AccountGateway {
  load(userId: string): Promise<AccountData>;
  saveWishlist(userId: string, ids: string[]): Promise<void>;
  saveCompare(userId: string, ids: string[]): Promise<void>;
  saveEmiListing(userId: string, id: string | null): Promise<void>;
  saveRecentlyViewed(userId: string, ids: string[]): Promise<void>;
  saveEmiCalculation(
    userId: string,
    calculation: Omit<AccountEmiCalculation, "id" | "savedAt">,
  ): Promise<AccountEmiCalculation>;
  deleteEmiCalculation(userId: string, id: string): Promise<void>;
  saveEnquiry(
    userId: string,
    enquiry: Omit<AccountEnquiry, "id" | "createdAt">,
  ): Promise<AccountEnquiry>;
  saveInteriorConfiguration(
    userId: string,
    configuration: Omit<AccountInteriorConfiguration, "id" | "savedAt">,
  ): Promise<AccountInteriorConfiguration>;
  createBooking(
    userId: string,
    input: Omit<
      import("@/types/booking").BookingInput,
      "userId"
    >,
  ): Promise<import("@/types/booking").BookingResult>;
  rescheduleBooking(
    userId: string,
    bookingId: string,
    preferredDate: string,
    timeSlot: import("@/types/booking").TimeSlotId,
  ): Promise<import("@/types/booking").BookingResult>;
  cancelBooking(
    userId: string,
    bookingId: string,
  ): Promise<import("@/types/booking").BookingResult>;
  getSlotAvailability(
    propertyId: string,
    date: string,
  ): Promise<import("@/types/booking").SlotAvailability[]>;
}