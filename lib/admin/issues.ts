// What stops a publish, in the customer's words: where the field is ("Startsidan › Teamet › Anna › E-post"), what is
// wrong with it in Swedish, and a link that opens it in the editor.
import { describePath } from "@/lib/site/changes.ts";
import { siteDataSchema, type SiteData } from "@/lib/site/schema.ts";

/** The editor's "del" for each root part (components/admin/editor/PartEditor.tsx). */
const partIds: Record<string, string> = {
  services: "tjanster",
  uppdrag: "uppdrag",
  certificates: "certifikat",
  navigation: "meny",
  footer: "sidfot",
  form: "formular",
  servicePage: "tjanstesidor",
  notFound: "saknad-sida",
  ui: "texter",
};

export interface PublishIssue {
  path: string[];
  where: string;
  message: string;
  /** Opens the field in the panel (relative to /admin), when there is a place for it. */
  href: string | null;
}

interface RawIssue {
  code: string;
  path: PropertyKey[];
  message: string;
  format?: string;
  origin?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
}

const number = (n: number | bigint | undefined) => Number(n ?? 0).toLocaleString("sv-SE");

function messageFor(issue: RawIssue): string {
  const key = String(issue.path[issue.path.length - 1] ?? "");
  // Messages the schema already gives in Swedish ("Ange en färg som #RRGGBB", "Ogiltig länk") are kept.
  if (issue.code === "custom" || /[åäöÅÄÖ]/.test(issue.message)) {
    if (/ordning och innehåll/.test(issue.message)) return "Listan är trasig. Ladda om sidan och försök igen.";
    return issue.message.endsWith(".") ? issue.message : `${issue.message}.`;
  }
  switch (issue.code) {
    case "too_big":
      if (issue.origin === "string") return `Texten är för lång – högst ${number(issue.maximum)} tecken.`;
      if (issue.origin === "array" || issue.origin === "set") return `Högst ${number(issue.maximum)} st.`;
      if (issue.origin === "number") return `Högst ${number(issue.maximum)}.`;
      return "Värdet är för stort.";
    case "too_small":
      if (issue.origin === "string") return Number(issue.minimum) <= 1 ? "Får inte vara tomt." : `Minst ${number(issue.minimum)} tecken.`;
      if (issue.origin === "array" || issue.origin === "set") return `Minst ${number(issue.minimum)} st.`;
      if (issue.origin === "number") return `Minst ${number(issue.minimum)}.`;
      return "Värdet är för litet.";
    case "invalid_format":
      if (issue.format === "email") return "Skriv en hel e-postadress, till exempel info@foretag.se.";
      if (issue.format === "url") return "Skriv en hel webbadress som börjar med https://, till exempel https://www.foretag.se.";
      if (key === "slug") return "Adressen får bara innehålla små bokstäver a–z, siffror och bindestreck.";
      if (key === "analyticsId") return "Google Analytics-ID ska se ut som G-ABC1234 (eller lämnas tomt).";
      if (key === "start" || key === "end") return "Välj månad och år.";
      if (key === "anchor") return "Ankaret får bara innehålla små bokstäver a–z, siffror och bindestreck.";
      return "Värdet har fel form.";
    case "invalid_type":
      return "Fältet saknar ett giltigt värde.";
    case "invalid_value":
      return "Välj ett av alternativen.";
    default:
      return "Värdet är inte giltigt.";
  }
}

/** A link that opens the place a content path belongs to. */
export function hrefFor(path: string[]): string | null {
  const [root, , id, , , sectionId] = path;
  if (root === "pages" && id) {
    const query = new URLSearchParams({ sida: id });
    if (path[3] === "sections" && path[4] === "items" && sectionId) query.set("sektion", sectionId);
    return `hemsidan/?${query}`;
  }
  if (root === "company") return "installningar/?flik=foretag";
  if (root === "settings") return "installningar/?flik=hemsida";
  if (root === "theme") return "hemsidan/?flik=farger";
  return partIds[root] ? `hemsidan/?del=${partIds[root]}` : null;
}

type Items = { order: string[]; items: Record<string, Record<string, unknown>> };

/** Checks the schema cannot make: two pages or services at one address, two sections with one anchor, dates in order. */
function extraIssues(draft: SiteData): RawIssue[] {
  const out: RawIssue[] = [];
  const duplicates = (collection: Items, key: string, base: string[], message: string) => {
    const seen = new Map<string, string>();
    for (const id of collection.order ?? []) {
      const value = String(collection.items?.[id]?.[key] ?? "");
      if (!value && key !== "slug") continue;
      if (seen.has(value)) out.push({ code: "custom", path: [...base, "items", id, key], message });
      else seen.set(value, id);
    }
  };
  duplicates(draft.services as unknown as Items, "slug", ["services"], "Adressen används redan av en annan tjänst. Välj en annan adress");
  duplicates(draft.pages as unknown as Items, "slug", ["pages"], "Adressen används redan av en annan sida. Välj en annan adress");
  for (const pageId of draft.pages?.order ?? []) {
    const sections = draft.pages.items[pageId]?.sections as unknown as Items | undefined;
    if (!sections) continue;
    duplicates(sections, "anchor", ["pages", "items", pageId, "sections"], "Ankaret används redan av en annan sektion på sidan");
    for (const sectionId of sections.order ?? []) {
      const section = sections.items[sectionId];
      if (section?.type !== "timeline") continue;
      const posts = section.items as Items | undefined;
      for (const postId of posts?.order ?? []) {
        const post = posts!.items[postId];
        const start = String(post?.start ?? "");
        const end = String(post?.end ?? "");
        if (start && end && end < start)
          out.push({ code: "custom", path: ["pages", "items", pageId, "sections", "items", sectionId, "items", "items", postId, "end"], message: "Slutmånaden ligger före startmånaden" });
      }
    }
  }
  return out;
}

/** Every reason the draft cannot be published, at most `limit`, or none. */
export function publishIssues(draft: SiteData, limit = 20): { issues: PublishIssue[]; data: SiteData | null } {
  const checked = siteDataSchema.safeParse(draft);
  const extra = extraIssues(draft);
  if (checked.success && extra.length === 0) return { issues: [], data: checked.data };
  const seen = new Set<string>();
  const issues: PublishIssue[] = [];
  const raws = [...(checked.success ? [] : (checked.error.issues as unknown as RawIssue[])), ...extra];
  for (const raw of raws) {
    const path = raw.path.map(String);
    const key = path.join(".");
    if (seen.has(key)) continue;
    seen.add(key);
    issues.push({ path, where: describePath(draft, path), message: messageFor(raw), href: hrefFor(path) });
    if (issues.length >= limit) break;
  }
  return { issues, data: null };
}
