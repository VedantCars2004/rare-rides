"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useUser } from "./AuthProvider";
import type { Garage } from "@/lib/game";
const Context = createContext<{
  data: Garage | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
}>({ data: null, loading: false, error: "", refresh: async () => {} });
export function GameProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useUser();
  const [state, setState] = useState<{
    uid: string;
    data: Garage | null;
    loading: boolean;
    error: string;
  }>({ uid: "", data: null, loading: false, error: "" });
  const refresh = useCallback(async () => {
    if (!user || authLoading) return;
    setState((s) => ({
      uid: user.uid,
      data: s.uid === user.uid ? s.data : null,
      loading: true,
      error: "",
    }));
    try {
      const response = await fetch("/api/garage", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok)
        throw Error(payload.error || "Unable to load your collection.");
      setState({ uid: user.uid, data: payload, loading: false, error: "" });
    } catch (error) {
      setState((s) => ({
        ...s,
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to load your collection.",
      }));
    }
  }, [user, authLoading]);
  useEffect(() => {
    if (!user) {
      setState({ uid: "", data: null, loading: false, error: "" });
      return;
    }
    void refresh();
  }, [user, refresh]);
  const current = state.uid === user?.uid;
  return (
    <Context.Provider
      value={{
        data: current ? state.data : null,
        loading: authLoading || (!!user && (!current || state.loading)),
        error: current ? state.error : "",
        refresh,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useGarage = () => useContext(Context);
