"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  AccountData,
  AccountEmiCalculation,
  AccountEnquiry,
  AccountInteriorConfiguration,
} from "@/types/auth";
import { useAuth, getAccountGateway } from "@/components/auth/auth-provider";

export function useAccountData() {
  const { session } = useAuth();
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!session) {
      setData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const account = await getAccountGateway().load(session.user.id);
      setData(account);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to load account data.",
      );
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void reload();
    }, 0);
    return () => window.clearTimeout(handle);
  }, [reload]);

  const saveEmiCalculation = useCallback(
    async (
      calculation: Omit<AccountEmiCalculation, "id" | "savedAt">,
    ) => {
      if (!session) throw new Error("Sign in to save calculations.");
      const saved = await getAccountGateway().saveEmiCalculation(
        session.user.id,
        calculation,
      );
      await reload();
      return saved;
    },
    [reload, session],
  );

  const deleteEmiCalculation = useCallback(
    async (id: string) => {
      if (!session) throw new Error("Sign in to manage calculations.");
      await getAccountGateway().deleteEmiCalculation(session.user.id, id);
      await reload();
    },
    [reload, session],
  );

  const saveEnquiry = useCallback(
    async (enquiry: Omit<AccountEnquiry, "id" | "createdAt">) => {
      if (!session) throw new Error("Sign in to save enquiries.");
      const saved = await getAccountGateway().saveEnquiry(
        session.user.id,
        enquiry,
      );
      await reload();
      return saved;
    },
    [reload, session],
  );

  const saveInteriorConfiguration = useCallback(
    async (
      configuration: Omit<AccountInteriorConfiguration, "id" | "savedAt">,
    ) => {
      if (!session) throw new Error("Sign in to save configurations.");
      const saved = await getAccountGateway().saveInteriorConfiguration(
        session.user.id,
        configuration,
      );
      await reload();
      return saved;
    },
    [reload, session],
  );

  return {
    data,
    loading,
    error,
    reload,
    saveEmiCalculation,
    deleteEmiCalculation,
    saveEnquiry,
    saveInteriorConfiguration,
  };
}

export default useAccountData;