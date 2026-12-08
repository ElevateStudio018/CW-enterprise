"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { Card } from "../ui/Card";
import { useDraft } from "@/contexts/admin/AdminDataContext";
import {
  completeOnboarding,
  doneFromContent,
  itemForSave,
  onboardingItemsFor,
  onboardingSnapshot,
  readOnboarding,
  recordOnboardingDone,
  subscribeOnboarding,
} from "@/lib/admin/onboarding";

/**
 * Ticks checklist items off as the saves happen, wherever in the panel they happen (colours and texts are changed
 * under Hemsidan, not on the Dashboard). Mounted once for the whole panel; renders nothing.
 */
export function OnboardingTracker() {
  const { store } = useDraft();
  useEffect(
    () =>
      store.onSaved((entry) => {
        if (readOnboarding().completed) return;
        const item = itemForSave(entry, store.getState().draft);
        if (item) recordOnboardingDone(item);
      }),
    [store]
  );
  return null;
}

/** "Kom igång": shown from the first login until every item is done, then never again. */
export function Onboarding() {
  const { draft, status } = useDraft();
  const state = useSyncExternalStore(subscribeOnboarding, onboardingSnapshot, () => null);
  const conversations = 0;

  const items = useMemo(() => onboardingItemsFor(draft), [draft]);
  const done = useMemo(() => new Set([...(state?.done ?? []), ...doneFromContent(draft, conversations)]), [state, draft, conversations]);
  const ready = status === "ready" && !!draft;
  const allDone = ready && items.every((item) => done.has(item.id));

  useEffect(() => {
    if (state && allDone && !state.completed) completeOnboarding(Array.from(done));
  }, [allDone, state, done]);

  // Until the content has loaded it is not known what is done, so nothing is claimed.
  if (!ready || !state || state.completed || allDone) return null;
  const count = items.filter((item) => done.has(item.id)).length;

  const remaining = items.filter((item) => !done.has(item.id));

  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-[16px] font-semibold text-admin-ink">Kom igång</h2>
          <p className="mt-0.5 text-[13px] text-admin-muted">
            {count} av {items.length} klara · listan försvinner när allt är gjort
          </p>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-admin/10 sm:w-48" aria-hidden="true">
          <div className="h-full rounded-full bg-admin transition-[width] duration-500" style={{ width: `${(count / items.length) * 100}%` }} />
        </div>
      </div>
      {/* Only what is left; done items drop off the list. */}
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {remaining.map((item) => (
          <li key={item.id} className="border-t border-admin-line">
            <Link
              href={item.href}
              className="group flex min-h-12 items-center gap-3 rounded-lg py-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-admin"
            >
              <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full ring-2 ring-inset ring-stone-300 transition group-hover:ring-admin/50" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold text-admin-ink">{item.label}</span>
                <span className="block text-[13px] text-admin-muted">{item.hint}</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-admin-subtle transition group-hover:translate-x-0.5 group-hover:text-admin-ink" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
