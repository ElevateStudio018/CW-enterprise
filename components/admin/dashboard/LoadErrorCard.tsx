"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { AdminButton } from "../ui/Button";
import { Card } from "../ui/Card";
import { useDraft } from "@/contexts/admin/AdminDataContext";

/** The site's content could not be fetched: says so and offers to try again (the same card as on Hemsidan). */
export function LoadErrorCard({ className = "max-w-xl" }: { className?: string }) {
  const { loadError, store } = useDraft();
  const [busy, setBusy] = useState(false);
  return (
    <Card className={className}>
      <h2 className="text-[20px] font-semibold text-admin-ink">Hemsidans innehåll kunde inte hämtas</h2>
      <p className="mt-2 text-[15px] text-admin-muted">{loadError ?? "Kontrollera anslutningen och försök igen."}</p>
      <AdminButton
        className="mt-5"
        icon={RefreshCw}
        busy={busy}
        busyLabel="Hämtar…"
        onClick={() => {
          setBusy(true);
          void store.load().finally(() => setBusy(false));
        }}
      >
        Försök igen
      </AdminButton>
    </Card>
  );
}
