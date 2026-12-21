export const DEMO_AUTH_STORAGE = {
  accounts: "elevora-demo-auth-accounts",
  session: "elevora-demo-auth-session",
  accountDataPrefix: "elevora-demo-account:",
} as const;

export const DEMO_PASSWORD = "DemoElevora!2026";

export const DEMO_PROFILE_SEEDS = [
  {
    id: "demo-customer-01",
    email: "demo.customer@elevora.example",
    fullName: "Aarav Demo",
    phone: "+91 90000 00001",
    role: "customer" as const,
  },
  {
    id: "demo-customer-02",
    email: "demo.resident@elevora.example",
    fullName: "Meera Demo",
    phone: "+91 90000 00002",
    role: "customer" as const,
  },
  {
    id: "demo-admin-01",
    email: "demo.admin@elevora.example",
    fullName: "Elevora Demo Admin",
    phone: "+91 90000 00003",
    role: "admin" as const,
  },
];

export const AUTH_COOKIE_NAME = "elevora_auth";
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export const DEMO_SESSION_NOTICE =
  "Local demo account — data is isolated in this browser and is not a real Elevora account.";