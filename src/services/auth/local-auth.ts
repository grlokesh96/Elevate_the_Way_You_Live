import type {
  AuthGateway,
  AuthResult,
  AuthSession,
  Profile,
  ProfileUpdateInput,
  SignInInput,
  SignUpInput,
} from "@/types/auth";
import {
  DEMO_AUTH_STORAGE,
  DEMO_PASSWORD,
  DEMO_PROFILE_SEEDS,
  AUTH_COOKIE_MAX_AGE,
} from "@/constants/auth";
import {
  createLocalUserId,
  createRandomToken,
  hashPassword,
  verifyPassword,
} from "@/lib/local-auth-crypto";

interface LocalAccount {
  profile: Profile;
  salt: string;
  passwordHash: string;
  resetToken: string | null;
  resetExpiresAt: string | null;
}

interface LocalSessionRecord {
  userId: string;
  token: string;
  expiresAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Demo storage may be unavailable; the session still works in memory.
  }
}

function removeStored(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}

async function seedAccounts(): Promise<LocalAccount[]> {
  const existing = readJson<LocalAccount[] | null>(
    DEMO_AUTH_STORAGE.accounts,
    null,
  );
  if (existing && existing.length > 0) return existing;

  const now = new Date().toISOString();
  const accounts: LocalAccount[] = [];

  for (const seed of DEMO_PROFILE_SEEDS) {
    const salt = `elevora-demo-${seed.id}`;
    accounts.push({
      profile: {
        id: seed.id,
        email: seed.email,
        fullName: seed.fullName,
        phone: seed.phone,
        role: seed.role,
        avatarUrl: null,
        emailVerified: true,
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      },
      salt,
      passwordHash: await hashPassword(DEMO_PASSWORD, salt),
      resetToken: null,
      resetExpiresAt: null,
    });
  }

  writeJson(DEMO_AUTH_STORAGE.accounts, accounts);
  return accounts;
}

async function getAccounts(): Promise<LocalAccount[]> {
  return seedAccounts();
}

async function saveAccounts(accounts: LocalAccount[]) {
  writeJson(DEMO_AUTH_STORAGE.accounts, accounts);
}

async function syncSessionCookie(session: AuthSession | null) {
  if (typeof window === "undefined") return;

  try {
    if (!session) {
      await fetch("/api/auth/session", { method: "DELETE" });
      return;
    }

    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "local",
        token: session.accessToken,
        userId: session.user.id,
        email: session.user.email,
        name: session.user.fullName,
        role: session.user.role,
        expiresAt: session.expiresAt,
      }),
    });
  } catch {
    // The session remains valid in local storage; server routes will ask the
    // visitor to sign in again if the cookie could not be written.
  }
}

function toSession(account: LocalAccount): AuthSession {
  const token = createRandomToken();
  const expiresAt = new Date(
    Date.now() + AUTH_COOKIE_MAX_AGE * 1000,
  ).toISOString();
  const record: LocalSessionRecord = {
    userId: account.profile.id,
    token,
    expiresAt,
  };
  writeJson(DEMO_AUTH_STORAGE.session, record);

  return {
    user: { ...account.profile },
    provider: "local",
    expiresAt,
    accessToken: token,
  };
}

export const localAuthGateway: AuthGateway = {
  provider: "local",

  async getSession() {
    if (typeof window === "undefined") return null;
    const record = readJson<LocalSessionRecord | null>(
      DEMO_AUTH_STORAGE.session,
      null,
    );
    if (!record) return null;
    if (new Date(record.expiresAt).getTime() <= Date.now()) {
      removeStored(DEMO_AUTH_STORAGE.session);
      await syncSessionCookie(null);
      return null;
    }

    const accounts = await getAccounts();
    const account = accounts.find(
      (item) => item.profile.id === record.userId,
    );
    if (!account) return null;

    return {
      user: { ...account.profile },
      provider: "local",
      expiresAt: record.expiresAt,
      accessToken: record.token,
    };
  },

  async signIn({ email, password }) {
    const accounts = await getAccounts();
    const account = accounts.find(
      (item) => item.profile.email.toLowerCase() === email.trim().toLowerCase(),
    );

    if (!account) {
      return {
        ok: false,
        error: "No local demo account matches that email. Try one of the demo profiles below.",
      };
    }

    const valid = await verifyPassword(
      password,
      account.salt,
      account.passwordHash,
    );
    if (!valid) {
      return { ok: false, error: "Incorrect demo password." };
    }

    const session = toSession(account);
    await syncSessionCookie(session);
    return {
      ok: true,
      session,
      message: "Signed in to your local demo profile.",
    };
  },

  async signUp({ email, password, fullName, phone }) {
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = await getAccounts();
    if (
      accounts.some(
        (item) => item.profile.email.toLowerCase() === normalizedEmail,
      )
    ) {
      return {
        ok: false,
        error: "A local demo account already exists for that email.",
      };
    }

    const salt = `local-${createLocalUserId(normalizedEmail)}`;
    const now = new Date().toISOString();
    const profile: Profile = {
      id: createLocalUserId(normalizedEmail),
      email: normalizedEmail,
      fullName: fullName.trim(),
      phone: phone?.trim() || null,
      role: "customer",
      avatarUrl: null,
      emailVerified: true,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    };
    const account: LocalAccount = {
      profile,
      salt,
      passwordHash: await hashPassword(password, salt),
      resetToken: null,
      resetExpiresAt: null,
    };

    await saveAccounts([...accounts, account]);
    const session = toSession(account);
    await syncSessionCookie(session);
    return {
      ok: true,
      session,
      message: "Local demo account created. Email verification is simulated.",
    };
  },

  async signOut() {
    removeStored(DEMO_AUTH_STORAGE.session);
    await syncSessionCookie(null);
  },

  async requestPasswordReset(email) {
    const accounts = await getAccounts();
    const account = accounts.find(
      (item) => item.profile.email.toLowerCase() === email.trim().toLowerCase(),
    );

    if (!account) {
      // Do not reveal whether an address exists, even in demo mode.
      return {
        ok: true,
        message:
          "If a matching local demo account exists, a reset link has been prepared.",
      };
    }

    account.resetToken = createRandomToken(18);
    account.resetExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await saveAccounts(accounts);

    const resetUrl = `/forgot-password?email=${encodeURIComponent(
      account.profile.email,
    )}&token=${account.resetToken}`;

    return {
      ok: true,
      message:
        "Local demo reset link prepared. No email is sent in demo mode.",
      resetUrl,
    };
  },

  async resetPassword(token, password) {
    const accounts = await getAccounts();
    const account = accounts.find(
      (item) =>
        item.resetToken === token &&
        item.resetExpiresAt &&
        new Date(item.resetExpiresAt).getTime() > Date.now(),
    );

    if (!account) {
      return {
        ok: false,
        error: "This reset link is invalid or has expired. Request a new one.",
      };
    }

    account.passwordHash = await hashPassword(password, account.salt);
    account.resetToken = null;
    account.resetExpiresAt = null;
    account.profile.updatedAt = new Date().toISOString();
    await saveAccounts(accounts);

    const session = toSession(account);
    await syncSessionCookie(session);
    return {
      ok: true,
      session,
      message: "Password updated. You are signed in to the local demo profile.",
    };
  },

  async updateProfile(userId, input) {
    const accounts = await getAccounts();
    const account = accounts.find((item) => item.profile.id === userId);
    if (!account) throw new Error("Local demo profile not found.");

    const next: Profile = {
      ...account.profile,
      fullName: input.fullName?.trim() || account.profile.fullName,
      phone: input.phone !== undefined ? input.phone.trim() || null : account.profile.phone,
      avatarUrl:
        input.avatarUrl !== undefined
          ? input.avatarUrl
          : account.profile.avatarUrl,
      updatedAt: new Date().toISOString(),
    };
    account.profile = next;
    await saveAccounts(accounts);
    return { ...next };
  },

  async changePassword(userId, currentPassword, newPassword) {
    const accounts = await getAccounts();
    const account = accounts.find((item) => item.profile.id === userId);
    if (!account) throw new Error("Local demo profile not found.");

    const valid = await verifyPassword(
      currentPassword,
      account.salt,
      account.passwordHash,
    );
    if (!valid) throw new Error("Current password is incorrect.");

    account.passwordHash = await hashPassword(newPassword, account.salt);
    account.profile.updatedAt = new Date().toISOString();
    await saveAccounts(accounts);
  },

  async getProfile(userId) {
    const accounts = await getAccounts();
    const account = accounts.find((item) => item.profile.id === userId);
    return account ? { ...account.profile } : null;
  },

  async listDemoProfiles() {
    const accounts = await getAccounts();
    return accounts.map((account) => ({ ...account.profile }));
  },
};

export default localAuthGateway;