// The first-login checklist: things that make the site the owner's own. Each ticks itself off when the content shows
// it is done or the relevant save happens (wherever in the panel it happens); when all are done the list goes away for
// good. Every item links to something that exists on this site.
import type { SiteData } from "@/lib/site/schema.ts";
import { list } from "@/lib/site/collection.ts";
import type { Entry } from "./draftStore";
import { originalColors } from "./palettes";

export interface OnboardingState {
  done: string[];
  completed?: boolean;
}

export interface OnboardingItem {
  id: string;
  label: string;
  hint: string;
  href: string;
}

const ABOUT_TYPES = new Set(["about", "aboutIntro"]);

/**
 * Where the company's own words about itself are on this site: an "om oss" page, else an about section, else the text
 * at the top of the start page. Null when the site has none of them.
 */
function aboutTarget(draft: SiteData): { pageId: string; sectionId?: string; label: string; hint: string } | null {
  const pages = list(draft.pages);
  const aboutPage = pages.find((page) => page.id === "om-oss" || page.slug === "om-oss");
  if (aboutPage) return { pageId: aboutPage.id, label: "Skriv om-oss-text", hint: "Berätta vilka ni är" };
  for (const page of pages) {
    const section = list(page.sections).find((candidate) => ABOUT_TYPES.has(candidate.type));
    if (section) return { pageId: page.id, sectionId: section.id, label: "Skriv om-oss-text", hint: "Berätta vilka ni är" };
  }
  const home = pages.find((page) => page.slug === "") ?? pages[0];
  if (!home) return null;
  const hero = list(home.sections).find((candidate) => candidate.type === "hero");
  if (!hero) return null;
  return { pageId: home.id, sectionId: hero.id, label: "Skriv om företaget", hint: "Rubriken och texten överst på startsidan" };
}

/** The checklist for this site. Without the content yet, the items that do not depend on it. */
export function onboardingItemsFor(draft: SiteData | null): OnboardingItem[] {
  const items: OnboardingItem[] = [
    { id: "contact", label: "Lägg till kontaktuppgifter", hint: "Telefon, e-post och adress", href: "/admin/installningar?flik=foretag" },
    { id: "logo", label: "Ladda upp din logga", hint: "Visas i menyn och sidfoten", href: "/admin/installningar?flik=hemsida" },
  ];
  const about = draft ? aboutTarget(draft) : null;
  if (about) {
    const query = new URLSearchParams({ sida: about.pageId, ...(about.sectionId ? { sektion: about.sectionId } : {}) });
    items.push({ id: "about", label: about.label, hint: about.hint, href: `/admin/hemsidan?${query.toString()}` });
  }
  items.push({ id: "colors", label: "Välj färger", hint: "Hemsidans färger och adminpanelens egen", href: "/admin/hemsidan?flik=farger" });
  return items;
}

/** Which items the content itself shows are done. */
export function doneFromContent(draft: SiteData | null, conversations: number): string[] {
  if (!draft) return [];
  const done: string[] = [];
  const { company } = draft;
  if (company.phone && company.email && company.address.street) done.push("contact");
  // The built-in wordmark is CW Enterprise's name set in the heading font (components/Wordmark.tsx), so the site has a logo either way.
  if (draft.settings.logo.kind === "image" || draft.settings.logo.kind === "wordmark") done.push("logo");
  // Colours other than the ones the site was delivered with.
  const colors = draft.theme.colors as Record<string, string>;
  if (Object.entries(originalColors).some(([role, value]) => (colors[role] ?? "").toUpperCase() !== value.toUpperCase())) done.push("colors");
  if (conversations > 0) done.push("ai");
  return done;
}

/** Which item a save completes, if any. */
export function itemForSave(entry: Entry, draft: SiteData | null): string | null {
  if (entry.kind === "color" && entry.scope === "site") return "colors";
  if (entry.kind !== "patch" || !draft) return null;
  const about = aboutTarget(draft);
  if (!about) return null;
  for (const patch of entry.patches) {
    const [root, , pageId, , , sectionId] = patch.path;
    if (root !== "pages" || pageId !== about.pageId) continue;
    if (!about.sectionId || sectionId === about.sectionId) return "about";
  }
  return null;
}

// Kept in this browser: the checklist is a help on the way in, not shared state.
const KEY = "site-admin-onboarding";
const listeners = new Set<() => void>();

export function readOnboarding(): OnboardingState {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as OnboardingState | null;
    return stored && Array.isArray(stored.done) ? stored : { done: [] };
  } catch {
    return { done: [] };
  }
}

// The last state read or written, so React gets the same object until something changes.
let cached: OnboardingState | null = null;

/** The stored state, unchanged between writes (for useSyncExternalStore). */
export function onboardingSnapshot(): OnboardingState {
  cached ??= readOnboarding();
  return cached;
}

function writeOnboarding(state: OnboardingState) {
  cached = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Not saved: the list shows again next time.
  }
  listeners.forEach((listener) => listener());
}

/** Ticks an item off (read and written at once, so two parts of the panel cannot overwrite each other). */
export function recordOnboardingDone(item: string) {
  const current = readOnboarding();
  if (current.done.includes(item)) return;
  writeOnboarding({ ...current, done: [...current.done, item] });
}

/** Marks the whole list as done: it is not shown again. */
export function completeOnboarding(done: string[]) {
  const current = readOnboarding();
  if (current.completed) return;
  writeOnboarding({ done: Array.from(new Set([...current.done, ...done])), completed: true });
}

export function subscribeOnboarding(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function loadOnboarding(): Promise<OnboardingState> {
  return readOnboarding();
}

export async function saveOnboarding(state: OnboardingState): Promise<void> {
  writeOnboarding(state);
}
