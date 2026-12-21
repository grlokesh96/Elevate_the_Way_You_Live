"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  AuthResult,
  AuthSession,
  Profile,
  ProfileUpdateInput,
  SignInInput,
  SignUpInput,
} from "@/types/auth";
import {
  getAuthGateway,
  getAuthMode,
} from "@/services/auth";
import { getSupabaseBrowserClient } from "@/services/auth/supabase-auth";
import { getAccountGateway } from "@/services/account";
import {
  applyAccountToLocalStores,
  captureGuestAccountSnapshot,
  restoreGuestAccountSnapshot,
} from "@/lib/account-sync";
import { useElevoraStore } from "@/store/use-elevora-store";
import { useVirtualTourStore } from "@/store/use-virtual-tour-store";
import { getRecentlyViewed } from "@/lib/recently-viewed";

interface AuthContextValue {
  session: AuthSession | null;
  profile: Profile | null;
  loading: boolean;
  mode: "local" | "supabase";
  signIn: (input: SignInInput) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  resetPassword: (token: string, password: string) => Promise<AuthResult>;
  updateProfile: (input: ProfileUpdateInput) => Promise<Profile>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const gateway = useMemo(() => getAuthGateway(), []);
  const mode = useMemo(() => getAuthMode(), []);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const loadedUserRef = useRef<string | null>(null);

  const loadAccount = useCallback(async (nextSession: AuthSession) => {
    const accountGateway = getAccountGateway();
    const data = await accountGateway.load(nextSession.user.id);
    applyAccountToLocalStores(data);
    loadedUserRef.current = nextSession.user.id;
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const nextSession = await gateway.getSession();
      if (nextSession) {
        captureGuestAccountSnapshot();
        if (loadedUserRef.current !== nextSession.user.id) {
          await loadAccount(nextSession);
        }
      }
      setSession(nextSession);
    } finally {
      setLoading(false);
    }
  }, [gateway, loadAccount]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(handle);
  }, [refresh]);

  useEffect(() => {
    if (mode !== "supabase") return;
    const { data } = getSupabaseBrowserClient().auth.onAuthStateChange(
      (event) => {
        if (event === "SIGNED_OUT") {
          restoreGuestAccountSnapshot();
          loadedUserRef.current = null;
          setSession(null);
          return;
        }
        void refresh();
      },
    );
    return () => data.subscription.unsubscribe();
  }, [mode, refresh]);

  const signIn = useCallback(
    async (input: SignInInput) => {
      captureGuestAccountSnapshot();
      const result = await gateway.signIn(input);
      if (result.ok && result.session) {
        await loadAccount(result.session);
        setSession(result.session);
      }
      return result;
    },
    [gateway, loadAccount],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      captureGuestAccountSnapshot();
      const result = await gateway.signUp(input);
      if (result.ok && result.session) {
        await loadAccount(result.session);
        setSession(result.session);
      }
      return result;
    },
    [gateway, loadAccount],
  );

  const signOut = useCallback(async () => {
    await gateway.signOut();
    restoreGuestAccountSnapshot();
    loadedUserRef.current = null;
    setSession(null);
  }, [gateway]);

  useEffect(() => {
    if (!session) return;
    const account = getAccountGateway();
    let ready = false;

    const unsubscribeCollection = useElevoraStore.subscribe(
      (state, previous) => {
        if (!ready) return;
        if (state.wishlistIds !== previous.wishlistIds) {
          void account.saveWishlist(session.user.id, state.wishlistIds);
        }
        if (state.compareIds !== previous.compareIds) {
          void account.saveCompare(session.user.id, state.compareIds);
        }
        if (state.emiListingId !== previous.emiListingId) {
          void account.saveEmiListing(session.user.id, state.emiListingId);
        }
      },
    );

    const unsubscribeTour = useVirtualTourStore.subscribe(
      (state, previous) => {
        if (!ready) return;
        for (const [key, record] of Object.entries(state.records)) {
          if (previous.records[key] === record) continue;
          const config = record as {
            propertyKey: string;
            layoutId: string;
            wallColor: string;
            flooring: string;
            furnitureStyle: string;
            lighting: string;
          };
          void account.saveInteriorConfiguration(session.user.id, {
            propertyKey: config.propertyKey,
            layoutId: config.layoutId,
            wallColor: config.wallColor,
            flooring: config.flooring,
            furnitureStyle: config.furnitureStyle,
            lighting: config.lighting,
          });
        }
      },
    );

    const handleRecentlyViewed = () => {
      if (!ready) return;
      void account.saveRecentlyViewed(
        session.user.id,
        getRecentlyViewed(),
      );
    };
    window.addEventListener("elevora:recently-viewed", handleRecentlyViewed);

    const handle = window.setTimeout(() => {
      ready = true;
    }, 0);

    return () => {
      window.clearTimeout(handle);
      unsubscribeCollection();
      unsubscribeTour();
      window.removeEventListener(
        "elevora:recently-viewed",
        handleRecentlyViewed,
      );
    };
  }, [session]);

  const updateProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      if (!session) throw new Error("You must be signed in.");
      const profile = await gateway.updateProfile(session.user.id, input);
      const nextSession = { ...session, user: profile };
      setSession(nextSession);
      return profile;
    },
    [gateway, session],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!session) throw new Error("You must be signed in.");
      await gateway.changePassword(
        session.user.id,
        currentPassword,
        newPassword,
      );
    },
    [gateway, session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile: session?.user ?? null,
      loading,
      mode,
      signIn,
      signUp,
      signOut,
      requestPasswordReset: gateway.requestPasswordReset.bind(gateway),
      resetPassword: gateway.resetPassword.bind(gateway),
      updateProfile,
      changePassword,
      refresh,
    }),
    [
      changePassword,
      gateway,
      loading,
      mode,
      refresh,
      session,
      signIn,
      signOut,
      signUp,
      updateProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}

/** Returns the auth context when available, or null outside the provider. */
export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}

export { getAccountGateway };
