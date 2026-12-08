"use client";

import { useEffect, useId, useState } from "react";
import { controlClasses } from "../ui/Field";
import { Switch } from "../ui/Switch";
import { currentMonth } from "@/lib/admin/dates";

const MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

function split(value: string): { year: string; month: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  return match ? { year: match[1], month: match[2] } : { year: "", month: "" };
}

/**
 * A month ("2025-06") picked with a month list and a year list, so it cannot be mistyped. With `emptyLabel` the month
 * may be left out (stored as ""), for example "Pågår" for an assignment that has not ended.
 */
export function MonthField({
  label,
  value,
  onChange,
  hint,
  emptyLabel,
  warning,
  notBefore,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  /** When set, a switch with this text stores "" instead of a month. */
  emptyLabel?: string;
  /** Shown in amber under the field, e.g. when the month is missing or before the start. */
  warning?: string;
  /** The month this one may not be before ("YYYY-MM"): switching "ongoing" off starts no earlier. */
  notBefore?: string;
}) {
  const id = useId();
  const stored = split(value);
  // A half-picked month (only the year so far) lives here until both parts are chosen.
  const [draft, setDraft] = useState(stored);
  useEffect(() => setDraft(split(value)), [value]);

  const thisYear = new Date().getFullYear();
  const pickedYear = Number(draft.year) || thisYear;
  const years: number[] = [];
  for (let y = Math.max(thisYear + 10, pickedYear); y >= Math.min(1990, pickedYear); y--) years.push(y);

  function pick(next: { year: string; month: string }) {
    setDraft(next);
    if (next.year && next.month) onChange(`${next.year}-${next.month}`);
  }

  const empty = emptyLabel !== undefined && value === "";

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[14px] font-semibold text-admin-ink">{label}</legend>
      {emptyLabel !== undefined && (
        <div className="mb-2">
          <Switch label={emptyLabel} checked={empty} onChange={(on) => onChange(on ? "" : notBefore && notBefore > currentMonth() ? notBefore : currentMonth())} />
        </div>
      )}
      {!empty && (
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
          <label htmlFor={`${id}-m`} className="sr-only">
            {label}: månad
          </label>
          <select
            id={`${id}-m`}
            value={draft.month}
            onChange={(event) => pick({ ...draft, month: event.target.value, year: draft.year || String(thisYear) })}
            className={`${controlClasses} min-h-11`}
          >
            {!draft.month && <option value="">Välj månad</option>}
            {MONTHS.map((name, index) => (
              <option key={name} value={String(index + 1).padStart(2, "0")}>
                {name}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-y`} className="sr-only">
            {label}: år
          </label>
          <select
            id={`${id}-y`}
            value={draft.year}
            onChange={(event) => pick({ ...draft, year: event.target.value })}
            className={`${controlClasses} min-h-11`}
          >
            {!draft.year && <option value="">Välj år</option>}
            {years.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>
        </div>
      )}
      {warning ? (
        <p className="mt-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">{warning}</p>
      ) : (
        hint && <p className="mt-1.5 text-[13px] text-admin-muted">{hint}</p>
      )}
    </fieldset>
  );
}
