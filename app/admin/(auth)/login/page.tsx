"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/admin/AuthCard";
import { AdminButton } from "@/components/admin/ui/Button";
import { TextField } from "@/components/admin/ui/Field";
import { useAuth } from "@/contexts/admin/AuthContext";
import { cleanKey } from "@/lib/admin/github";
import { isToken, tokenFromPassword } from "@/lib/admin/password";

/** Where to go after logging in: only a page inside the admin, never a path that climbs out of it. */
function safeDestination(next: string | null): string {
  if (!next) return "/admin";
  if (next !== "/admin" && !next.startsWith("/admin/")) return "/admin";
  if (next.includes("//") || next.includes("\\")) return "/admin";
  const path = next.split(/[?#]/)[0];
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return "/admin";
  }
  if (decoded.split("/").some((segment) => segment === ".." || segment === ".") || decoded.includes("\\") || decoded.includes("//")) return "/admin";
  return next;
}

function LoginForm() {
  const { status, signIn } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const destination = safeDestination(next);

  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "signed-in") router.replace(destination);
  }, [status, destination, router]);

  // Login link sent by text message: /admin/login/#nyckel=… The part after # never reaches any server, so the key
  // stays out of server logs. It is removed from the address bar at once so it is not left in the history. Opening the
  // link in a tab that already shows the login page only changes the part after #, so that is listened for too.
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(/(?:^#|&)nyckel=([^&]+)/);
      if (!match) return;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      let linkKey = "";
      try {
        linkKey = cleanKey(decodeURIComponent(match[1]));
      } catch {
        linkKey = cleanKey(match[1]);
      }
      if (!linkKey) return;
      setError("");
      setBusy(true);
      signIn(linkKey).catch((problem) => {
        setError(problem instanceof Error && problem.message ? problem.message : "Länken fungerade inte. Klistra in nyckeln i stället.");
        setBusy(false);
      });
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [signIn]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!cleanKey(key)) {
      setError("Fyll i ditt lösenord.");
      return;
    }
    setBusy(true);
    try {
      // A GitHub key signs in directly; anything else is a password, which unlocks the key.
      await signIn(isToken(key) ? key : await tokenFromPassword(key));
    } catch (problem) {
      setError(problem instanceof Error && problem.message ? problem.message : "Det gick inte att logga in. Försök igen.");
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Logga in" intro="Välkommen till hemsidans adminpanel.">
      <form onSubmit={handleLogin} noValidate className="space-y-4">
        <TextField
          label="Lösenord"
          type="password"
          autoComplete="current-password"
          value={key}
          onChange={setKey}
          hint="Lösenordet du fått av Elevate Studio. Inloggningsnyckeln fungerar också."
          data-autofocus
        />
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[14px] text-red-800">
            {error}
          </p>
        )}
        <AdminButton type="submit" variant="primary" className="w-full" busy={busy} busyLabel="Loggar in…">
          Logga in
        </AdminButton>
      </form>
      <p className="mt-4 text-center text-[13px] text-admin-muted">Glömt lösenordet? Hör av dig till Elevate Studio så får du ett nytt.</p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
