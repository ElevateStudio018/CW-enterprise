"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CANNOT_WRITE_MESSAGE, cleanKey, getToken, GitHubError, setToken, verifyToken } from "@/lib/admin/github";

export interface Profile {
  id: string;
  email: string;
  role: "admin" | "none";
  fullName: string;
}

interface AuthState {
  /** "loading" until the stored key has been checked. */
  status: "loading" | "signed-out" | "signed-in" | "not-admin";
  profile: Profile | null;
  /**
   * Set when the stored key could not be checked because GitHub could not be reached (no connection, an error at
   * GitHub or too many calls). The key is kept and the panel stays open; `refreshProfile` checks again.
   */
  connectionProblem: string | null;
  /** Signs in with the site's key (a GitHub token allowed to change this site's repository). */
  signIn: (key: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Only a definite "this key is wrong" answer may sign out and forget the key, never a network or GitHub hiccup. */
function isBadKey(error: unknown): boolean {
  if (!(error instanceof GitHubError)) return false;
  if (error.status === 401 || error.status === 404) return true;
  // 403 is also GitHub's answer when too many calls have been made; only verifyToken's own "no push" answer is final.
  return error.status === 403 && error.message === "Nyckeln får läsa men inte ändra hemsidan.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<AuthState["status"]>("loading");
  const [connectionProblem, setConnectionProblem] = useState<string | null>(null);

  // Bumped by signIn/signOut so a check of the previously stored key that finishes later (for example while a
  // login link signs in during "loading") cannot overwrite the new state or clear the new key.
  const generation = useRef(0);

  const check = useCallback(async () => {
    const started = generation.current;
    const token = getToken();
    if (!token) {
      setProfile(null);
      setConnectionProblem(null);
      setStatus("signed-out");
      return;
    }
    try {
      const name = await verifyToken(token);
      if (generation.current !== started) return;
      setProfile({ id: "github", email: "", role: "admin", fullName: name });
      setConnectionProblem(null);
      setStatus("signed-in");
    } catch (error) {
      if (generation.current !== started) return;
      // A key that may read but not save: stay in the panel (the unpublished changes are here) and say what is missing.
      if (error instanceof GitHubError && error.message.startsWith(CANNOT_WRITE_MESSAGE)) {
        setProfile((current) => current ?? { id: "github", email: "", role: "admin", fullName: "Admin" });
        setConnectionProblem(error.message);
        setStatus("signed-in");
        return;
      }
      if (isBadKey(error)) {
        setToken(null);
        setProfile(null);
        setConnectionProblem(null);
        setStatus("signed-out");
        return;
      }
      // Could not reach GitHub: keep the key and the panel (the draft is in this browser) and say what happened.
      setProfile((current) => current ?? { id: "github", email: "", role: "admin", fullName: "Admin" });
      setConnectionProblem(
        error instanceof GitHubError && error.status === 0
          ? "Ingen kontakt med GitHub just nu. Kontrollera internetanslutningen och försök igen."
          : "GitHub svarar inte som det ska just nu. Vänta en stund och försök igen."
      );
      setStatus("signed-in");
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  // When the connection comes back, check the key again by itself.
  useEffect(() => {
    if (!connectionProblem) return;
    const onOnline = () => void check();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [connectionProblem, check]);

  const signIn = useCallback(async (key: string) => {
    const token = cleanKey(key);
    const name = await verifyToken(token);
    generation.current += 1;
    setToken(token);
    setProfile({ id: "github", email: "", role: "admin", fullName: name });
    setConnectionProblem(null);
    setStatus("signed-in");
  }, []);

  const signOut = useCallback(async () => {
    generation.current += 1;
    setToken(null);
    setProfile(null);
    setConnectionProblem(null);
    setStatus("signed-out");
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, profile, connectionProblem, signIn, signOut, refreshProfile: check }),
    [status, profile, connectionProblem, signIn, signOut, check]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
