"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { clientAuth } from "@/lib/firebase/client";
const C = createContext<{
  user: User | null;
  loading: boolean;
  error: string;
  logout: () => Promise<void>;
}>({ user: null, loading: true, error: "", logout: async () => {} });
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true,
      version = 0;
    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(clientAuth(), async (current) => {
        const ticket = ++version;
        if (!alive) return;
        setLoading(true);
        setError("");
        if (current) {
          try {
            const token = await current.getIdToken();
            const response = await fetch("/api/auth/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token }),
            });
            if (!response.ok)
              throw Error("Your driver session expired. Please sign in again.");
            if (alive && ticket === version) setUser(current);
          } catch {
            if (alive && ticket === version) {
              setUser(null);
              setError(
                "Your driver session could not be opened. Please sign in again.",
              );
            }
          }
        } else {
          await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
          if (alive && ticket === version) setUser(null);
        }
        if (alive && ticket === version) setLoading(false);
      });
    } catch {
      setLoading(false);
    }
    return () => {
      alive = false;
      version++;
      unsubscribe();
    };
  }, []);
  async function logout() {
    try {
      await signOut(clientAuth());
      const response = await fetch("/api/auth/signout", { method: "POST" });
      if (!response.ok) throw Error();
      location.href = "/";
    } catch {
      setError(
        "Sign-out could not finish. Please check your connection and try again.",
      );
    }
  }
  return (
    <C.Provider value={{ user, loading, error, logout }}>
      {children}
      {error && (
        <div role="alert" className="auth-error">
          {error}
        </div>
      )}
    </C.Provider>
  );
}
export const useUser = () => useContext(C);
