"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { KeyRound, Sparkles } from "lucide-react";
import { Card, CardHeader } from "../ui/Card";
import { AdminButton } from "../ui/Button";
import { TextField } from "../ui/Field";
import { Dialog } from "../ui/Dialog";
import { useToast } from "../ui/Toast";
import { errorMessage } from "@/lib/admin/errors";
import { getToken } from "@/lib/admin/github";
import { formatDateTime } from "@/lib/admin/dates";
import { MIN_PASSWORD_LENGTH, passwordSetAt, removePassword, savePassword, suggestPassword } from "@/lib/admin/password";

/** Settings → Lösenord: a password to sign in with instead of the long key. */
export function PasswordTab() {
  const toast = useToast();
  const [setAt, setSetAt] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [saved, setSaved] = useState("");

  const load = useCallback(async () => {
    try {
      setSetAt(await passwordSetAt());
    } catch (problem) {
      toast.error(errorMessage(problem, "Kunde inte kontrollera lösenordet."));
      setSetAt(null);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const token = getToken() ?? "";
  const classic = token.startsWith("ghp_");

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD_LENGTH) return setError(`Lösenordet måste ha minst ${MIN_PASSWORD_LENGTH} tecken.`);
    if (password !== repeat) return setError("Lösenorden är inte likadana.");
    if (!token) return setError("Logga in igen och försök sedan.");
    setBusy(true);
    try {
      await savePassword(token, password);
      setSaved(password);
      setPassword("");
      setRepeat("");
      toast.success("Lösenordet är sparat. Det fungerar om ett par minuter, när hemsidan har byggts om.");
      await load();
    } catch (problem) {
      setError(errorMessage(problem, "Lösenordet kunde inte sparas. Försök igen."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removePassword();
      toast.success("Lösenordet är borttaget. Det slutar fungera om ett par minuter.");
      setConfirmRemove(false);
      setSaved("");
      await load();
    } catch (problem) {
      toast.error(errorMessage(problem, "Lösenordet kunde inte tas bort."));
    } finally {
      setBusy(false);
    }
  }

  function suggest() {
    const value = suggestPassword();
    setPassword(value);
    setRepeat(value);
    setError("");
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Logga in med lösenord"
          description="Ett lösenord att logga in med i stället för den långa inloggningsnyckeln. Samma lösenord fungerar på alla datorer och mobiler."
        />
        <p className="mb-5 flex items-center gap-2 rounded-xl bg-admin-canvas px-4 py-3 text-[14px] text-admin-ink">
          <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
          {setAt === undefined
            ? "Kontrollerar…"
            : setAt
              ? `Lösenord är påslaget sedan ${formatDateTime(setAt)}.`
              : "Inget lösenord är satt ännu. Inloggning sker med nyckeln."}
        </p>

        {classic ? (
          <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-[14px] text-amber-900">
            Du är inloggad med en nyckel som når hela GitHub-kontot. Logga in med en fine-grained-nyckel som bara gäller hemsidorna innan du sätter ett lösenord.
          </p>
        ) : (
          <form onSubmit={save} noValidate className="space-y-4">
            <TextField
              label={setAt ? "Nytt lösenord" : "Lösenord"}
              type="text"
              autoComplete="new-password"
              spellCheck={false}
              value={password}
              onChange={setPassword}
              hint={`Minst ${MIN_PASSWORD_LENGTH} tecken. Gärna några ord med bindestreck, till exempel fyren-kaffe-älgen-bryggan-47.`}
            />
            <TextField label="Upprepa lösenordet" type="text" autoComplete="new-password" spellCheck={false} value={repeat} onChange={setRepeat} />
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[14px] text-red-800">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <AdminButton type="submit" variant="primary" busy={busy} busyLabel="Sparar…">
                {setAt ? "Byt lösenord" : "Spara lösenord"}
              </AdminButton>
              <AdminButton type="button" variant="secondary" onClick={suggest}>
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Föreslå ett lösenord
              </AdminButton>
              {setAt && (
                <AdminButton type="button" variant="ghost" onClick={() => setConfirmRemove(true)}>
                  Ta bort lösenordet
                </AdminButton>
              )}
            </div>
          </form>
        )}

        {saved && (
          <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-[14px] text-emerald-900">
            <p className="font-medium">Lösenordet är sparat:</p>
            <p className="mt-1 select-all font-mono text-[15px]">{saved}</p>
            <p className="mt-2">Skriv upp det nu, det visas inte igen. Det fungerar om ett par minuter.</p>
          </div>
        )}

        <ul className="mt-6 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-admin-muted">
          <li>Lösenordet låser upp nyckeln du är inloggad med nu. Byter ni nyckel behöver lösenordet sparas igen.</li>
          <li>Inloggningsnyckeln och inloggningslänken fungerar som vanligt även med lösenord påslaget.</li>
          <li>Ett nytt lösenord ersätter det gamla, som slutar fungera.</li>
        </ul>
      </Card>

      {confirmRemove && (
        <Dialog
          open
          title="Ta bort lösenordet?"
          onClose={() => setConfirmRemove(false)}
          footer={
            <>
              <AdminButton variant="secondary" onClick={() => setConfirmRemove(false)}>
                Avbryt
              </AdminButton>
              <AdminButton variant="danger" busy={busy} busyLabel="Tar bort…" onClick={() => void remove()}>
                Ta bort
              </AdminButton>
            </>
          }
        >
          <p className="text-[14px] text-admin-ink">Efter det går det bara att logga in med nyckeln eller inloggningslänken.</p>
        </Dialog>
      )}
    </div>
  );
}
