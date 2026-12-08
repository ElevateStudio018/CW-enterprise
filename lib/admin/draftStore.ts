// The editor's copy of the draft and everything that keeps it safe:
//
// - Edits show at once (optimistic) and go into an outbox, kept in IndexedDB so they survive a reload or going offline.
// - The outbox is sent field by field after 600 ms of quiet, and at once on blur, on leaving the page and before
//   publishing. Failed sends retry with growing pauses; the text stays on screen meanwhile ("Ej sparat – försöker igen").
// - Saved edits are kept in this browser (the draft) until they are published; publishing commits content/site.json
//   to the site's GitHub repository, which rebuilds the site (lib/admin/github.ts).
// - The draft remembers the published content it was made on. When someone else publishes meanwhile, only this
//   browser's own changes are moved onto their version (lib/admin/merge.ts), so nothing they published is reverted.
// - Each save applies just that edit to the stored draft, so two open tabs never overwrite each other's edits.
// - The last 20 edits can be undone; a burst of typing in one field is one step.
import type { SiteData } from "@/lib/site/schema.ts";
import { applyPatches, getAt, pathKey, setAt, type ContentPath, type Patch } from "@/lib/site/paths.ts";
import { CONTENT_PATH, VERSION_PATH, blobSha, commitFiles, headSha, readBlob, readFile, repository } from "./github";
import { errorMessage } from "./errors";
import { publishIssues, type PublishIssue } from "./issues";
import { rebase, sameValue } from "./merge";
import { outboxDelete, outboxLoad, outboxPut, type OutboxRecord } from "./outbox";

export type { PublishIssue } from "./issues";

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

export type Entry =
  | { kind: "patch"; key: string; patches: Patch[]; queuedAt: number }
  | { kind: "color"; key: string; scope: "site" | "admin"; role: string; value: string; queuedAt: number }
  | { kind: "font"; key: string; role: string; family: string; category: string; queuedAt: number };

export interface Conflict {
  key: string;
  label: string;
  mine: unknown;
  theirs: unknown;
}

export interface DraftState {
  status: "loading" | "ready" | "error";
  loadError: string | null;
  draft: SiteData | null;
  /** The published version the draft builds on. */
  version: number;
  publishedAt: string | null;
  marker: string;
  knownAt: string;
  /** Unpublished changes on the server plus those still on their way. */
  pendingChanges: number;
  themeChanged: boolean;
  adminColors: Record<string, string>;
  saveState: SaveState;
  saveError: string | null;
  conflict: Conflict | null;
  canUndo: boolean;
  publishing: boolean;
  publishIssues: PublishIssue[];
}

type UndoStep =
  | { kind: "patch"; patches: Patch[] }
  | {
      kind: "theme";
      colors: { scope: "site" | "admin"; role: string; value: string }[];
      fonts: { role: string; family: string; category: string }[];
    };

const DEBOUNCE_MS = 600;
const MAX_UNDO = 20;
/** Typing in one field with pauses shorter than this is one step to undo. */
const UNDO_BURST_MS = 2000;

function clientId(): string {
  try {
    let id = localStorage.getItem("cwe-admin-client");
    if (!id) {
      id = `c-${crypto.randomUUID()}`;
      localStorage.setItem("cwe-admin-client", id);
    }
    return id;
  } catch {
    return `c-${Math.random().toString(36).slice(2)}`;
  }
}

const DRAFT_KEY = `site-draft:${repository}`;
const ADMIN_COLORS_KEY = `site-admin-colors:${repository}`;

interface StoredDraft {
  /** The blob sha of the published content/site.json the draft was made on. */
  baseSha: string;
  /** That published content itself (older drafts lack it; it is then fetched by its sha). */
  base?: SiteData;
  draft: SiteData;
  /** Older drafts kept the admin panel's own colours here. */
  adminColors?: Record<string, string>;
}

function readAdminColors(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ADMIN_COLORS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, string>;
  } catch {
    // Blocked storage: the default colour.
  }
  return readStored()?.adminColors ?? {};
}

function writeAdminColors(colors: Record<string, string>) {
  try {
    localStorage.setItem(ADMIN_COLORS_KEY, JSON.stringify(colors));
  } catch {
    // Blocked storage: the colour lasts as long as the tab.
  }
}

function readStored(): StoredDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as StoredDraft) : null;
  } catch {
    return null;
  }
}

function writeStored(value: StoredDraft | null): boolean {
  try {
    if (value) localStorage.setItem(DRAFT_KEY, JSON.stringify({ baseSha: value.baseSha, base: value.base, draft: value.draft }));
    else localStorage.removeItem(DRAFT_KEY);
    return true;
  } catch {
    // Storage full or blocked: the edits stay in the tab (and in the outbox) until published.
    return false;
  }
}

/** How many fields differ between the published content and the draft. */
function countChanges(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    let n = 0;
    for (const key of keys) n += countChanges((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]);
    return n;
  }
  return JSON.stringify(a) === JSON.stringify(b) ? 0 : 1;
}

function errorText(error: unknown, fallback: string): string {
  return errorMessage(error, fallback);
}

const CONFLICT_MESSAGE =
  "Någon annan publicerade under tiden. Dina ändringar ligger nu ovanpå deras – titta igenom förhandsvisningen och tryck Publicera igen.";

export class DraftStore {
  private published: SiteData | null = null;
  private contentSha = "";
  private state: DraftState = {
    status: "loading",
    loadError: null,
    draft: null,
    version: 0,
    publishedAt: null,
    marker: "",
    knownAt: "",
    pendingChanges: 0,
    themeChanged: false,
    adminColors: {},
    saveState: "idle",
    saveError: null,
    conflict: null,
    canUndo: false,
    publishing: false,
    publishIssues: [],
  };
  private listeners = new Set<() => void>();
  private outbox = new Map<string, Entry>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private ready = new Set<string>();
  private sending = false;
  private retryDelay = 1000;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private undoStack: UndoStep[] = [];
  private serverChanges = 0;
  private readonly client = clientId();
  private channel: BroadcastChannel | null = null;
  private reloadTimer: ReturnType<typeof setTimeout> | null = null;
  private savedTimer: ReturnType<typeof setTimeout> | null = null;

  private savedListeners = new Set<(entry: Entry) => void>();

  /** Called after each edit reaches the server (the onboarding checklist ticks itself off with it). */
  onSaved(listener: (entry: Entry) => void): () => void {
    this.savedListeners.add(listener);
    return () => {
      this.savedListeners.delete(listener);
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getState = () => this.state;

  private set(partial: Partial<DraftState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((listener) => listener());
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Loading

  async start() {
    if (typeof window === "undefined") return;
    window.addEventListener("online", () => this.kick());
    window.addEventListener("beforeunload", (event) => {
      // Everything waiting is written to this browser at once; only if that fails is there anything to warn about.
      if (this.outbox.size > 0 && !this.saveAllNow()) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") this.saveAllNow();
    });
    window.addEventListener("pagehide", () => this.saveAllNow());
    try {
      this.channel = new BroadcastChannel("cwe-admin");
      this.channel.onmessage = (message) => {
        const type = message.data?.type;
        if (type === "saved") this.refreshFromStored();
        if (type === "published" || type === "discarded") {
          // Undoing past a publish or a discard in another tab would bring back what was published or thrown away.
          this.undoStack = [];
          this.lastUndo = null;
          this.set({ canUndo: false, publishIssues: [] });
          this.scheduleReload();
        }
      };
    } catch {
      this.channel = null;
    }
    this.set({ adminColors: readAdminColors() });

    const stored = await outboxLoad();
    for (const record of stored) {
      this.outbox.set(record.key, record.entry as Entry);
      this.ready.add(record.key);
    }
    await this.load();
  }

  /** Fetches the published content and lays this browser's saved draft and any unsent edits over it. */
  async load(): Promise<boolean> {
    try {
      const file = await readFile(CONTENT_PATH);
      if (!file) throw new Error("Hemsidans innehåll hittades inte i GitHub.");
      const published = JSON.parse(file.text) as SiteData;
      const versionFile = await readFile(VERSION_PATH);
      const info = versionFile ? (JSON.parse(versionFile.text) as { version?: number; publishedAt?: string }) : {};
      const saved = await this.storedOnTopOf(published, file.sha);
      let draft = saved ?? published;
      for (const entry of this.sortedOutbox()) {
        try {
          draft = this.applyLocally(draft, entry);
        } catch {
          // An edit that cannot be applied (e.g. to something removed since) is dropped rather than blocking the panel.
          this.dropEntry(entry.key);
        }
      }
      this.published = published;
      this.contentSha = file.sha;
      this.serverChanges = countChanges(published, saved ?? published);
      this.set({
        status: "ready",
        loadError: null,
        draft,
        version: Number(info.version ?? 0),
        publishedAt: info.publishedAt ?? null,
        marker: file.sha,
        knownAt: "",
        themeChanged: JSON.stringify(draft.theme) !== JSON.stringify(published.theme),
        pendingChanges: this.serverChanges + this.outbox.size,
      });
      if (this.state.publishIssues.length > 0) this.revalidate();
      if (this.outbox.size > 0) this.kick();
      return true;
    } catch (error) {
      if (this.state.status !== "ready") this.set({ status: "error", loadError: errorText(error, "Hemsidans innehåll kunde inte hämtas.") });
      return false;
    }
  }

  /**
   * This browser's saved draft, moved onto the published content if that has changed since the draft was made, or
   * null when there is no draft (or nothing is left of it).
   */
  private async storedOnTopOf(published: SiteData, sha: string): Promise<SiteData | null> {
    const stored = readStored();
    if (!stored) return null;
    if (stored.baseSha === sha) return stored.draft;
    let base = stored.base ?? null;
    if (!base) {
      try {
        base = JSON.parse(await readBlob(stored.baseSha)) as SiteData;
      } catch {
        base = null;
      }
    }
    // Without the old version there is no telling which changes were this browser's; keep the draft as it is.
    if (!base) return stored.draft;
    // Another tab may have saved meanwhile; only move what is still the same draft.
    const latest = readStored();
    if (latest && latest.baseSha !== stored.baseSha) return this.storedOnTopOf(published, sha);
    const draft = rebase(base, (latest ?? stored).draft, published);
    if (sameValue(draft, published)) {
      writeStored(null);
      return null;
    }
    writeStored({ baseSha: sha, base: published, draft });
    return draft;
  }

  /** Shows what another tab saved, keeping this tab's own edits that are still on their way. */
  private refreshFromStored() {
    if (!this.published || this.state.status !== "ready") return;
    const stored = readStored();
    // Another tab has loaded newer published content: fetch it too.
    if (stored && stored.baseSha !== this.contentSha) return this.scheduleReload();
    let draft = stored?.draft ?? this.published;
    for (const entry of this.sortedOutbox()) {
      try {
        draft = this.applyLocally(draft, entry);
      } catch {
        // Ignored here; load() drops it.
      }
    }
    this.serverChanges = countChanges(this.published, stored?.draft ?? this.published);
    const partial: Partial<DraftState> = { pendingChanges: this.serverChanges + this.outbox.size };
    if (!sameValue(draft, this.state.draft)) {
      partial.draft = draft;
      partial.themeChanged = JSON.stringify(draft.theme) !== JSON.stringify(this.published.theme);
    }
    this.set(partial);
  }

  private dropEntry(key: string) {
    this.outbox.delete(key);
    this.ready.delete(key);
    const timer = this.timers.get(key);
    if (timer) clearTimeout(timer);
    this.timers.delete(key);
    void outboxDelete(key);
  }

  private countTimer: ReturnType<typeof setTimeout> | null = null;

  /** Refreshes how many unpublished changes the server holds, a moment after saves settle. */
  private scheduleCount() {
    if (this.countTimer) clearTimeout(this.countTimer);
    this.countTimer = setTimeout(() => {
      if (!this.published || !this.state.draft) return;
      this.serverChanges = countChanges(this.published, readStored()?.draft ?? this.published);
      this.set({ pendingChanges: this.serverChanges + this.outbox.size });
    }, 300);
  }

  private scheduleReload() {
    if (this.reloadTimer) clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(() => {
      if (this.sending || this.outbox.size > 0) return this.scheduleReload();
      void this.load();
    }, 1500);
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Editing

  /** Sets one field. Edits to the same field within 600 ms are saved as one. */
  edit(path: ContentPath, value: unknown) {
    const draft = this.state.draft;
    // A line in a list of texts (a paragraph, one of a service's "includes"): lists are saved whole.
    const list = draft ? path.findIndex((_, i) => i > 0 && Array.isArray(getAt(draft, path.slice(0, i)))) : -1;
    if (draft && list > 0) {
      const listPath = path.slice(0, list);
      const items = [...(getAt(draft, listPath) as unknown[])];
      const index = Number(path[list]);
      if (!Number.isInteger(index) || index < 0 || index >= items.length) return;
      items[index] = path.length === list + 1 ? value : setAt(items[index], path.slice(list + 1), value);
      this.change([{ path: listPath, op: "set", value: items }], pathKey(listPath));
      return;
    }
    this.change([{ path, op: "set", value }], pathKey(path));
  }

  /** Several changes that belong together (an item and its place in a list), saved all or nothing. */
  editMany(patches: Patch[]) {
    this.change(patches, `group:${crypto.randomUUID()}`);
  }

  remove(path: ContentPath) {
    this.change([{ path, op: "delete" }], pathKey(path));
  }

  private lastUndo: { key: string; at: number } | null = null;

  private change(patches: Patch[], key: string, recordUndo = true) {
    const draft = this.state.draft;
    if (!draft) return;
    let next: SiteData;
    try {
      next = applyPatches(draft, patches);
    } catch (error) {
      // A change that does not fit the content is never saved (it would break every later load).
      console.error(error);
      return;
    }
    if (recordUndo) {
      const now = Date.now();
      // Typing in a field sends every keystroke; until a pause or another field, it is all one step.
      const sameBurst = !key.startsWith("group:") && this.lastUndo?.key === key && now - this.lastUndo.at < UNDO_BURST_MS;
      if (!sameBurst) {
        const inverse: Patch[] = patches
          .map((patch) => {
            const before = getAt(draft, patch.path);
            return before === undefined ? ({ path: patch.path, op: "delete" } as Patch) : ({ path: patch.path, op: "set", value: before } as Patch);
          })
          .reverse();
        this.pushUndo({ kind: "patch", patches: inverse });
      }
      this.lastUndo = { key, at: now };
    }
    const existing = this.outbox.get(key);
    const entry: Entry = { kind: "patch", key, patches, queuedAt: existing?.queuedAt ?? Date.now() };
    this.queue(entry);
    this.set({ draft: next, canUndo: this.undoStack.length > 0 });
    if (this.state.publishIssues.length > 0) this.revalidate();
  }

  private validateTimer: ReturnType<typeof setTimeout> | null = null;

  /** While problems from a publish attempt are shown, they follow the draft (fixed ones disappear). */
  private revalidate() {
    if (this.validateTimer) clearTimeout(this.validateTimer);
    this.validateTimer = setTimeout(() => {
      if (!this.state.draft || this.state.publishIssues.length === 0) return;
      this.set({ publishIssues: publishIssues(this.state.draft).issues });
    }, 300);
  }

  private pushUndo(step: UndoStep) {
    this.undoStack.push(step);
    if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
  }

  private colorNow(scope: "site" | "admin", role: string): string | undefined {
    this.lastUndo = null;
    if (scope === "admin") return this.state.adminColors[role];
    return (this.state.draft?.theme.colors as Record<string, string> | undefined)?.[role];
  }

  /** Sets one colour. While a colour is dragged in the picker, the changes count as one step to undo. */
  setColor(scope: "site" | "admin", role: string, value: string, recordUndo = true) {
    if (recordUndo) this.recordColors(scope, [role]);
    this.applyColor(scope, role, value);
    this.set({ canUndo: this.undoStack.length > 0 });
  }

  /** Sets many colours at once (a palette): one step to undo. */
  setColors(scope: "site" | "admin", values: Record<string, string>) {
    this.recordColors(scope, Object.keys(values), true);
    for (const [role, value] of Object.entries(values)) this.applyColor(scope, role, value);
    this.set({ canUndo: this.undoStack.length > 0 });
  }

  private lastColorStep: { key: string; at: number } | null = null;

  private recordColors(scope: "site" | "admin", roles: string[], separate = false) {
    const key = `${scope}:${roles.join(",")}`;
    const now = Date.now();
    // Dragging through a colour picker sends dozens of values; a pause of a second starts a new step.
    if (!separate && this.lastColorStep?.key === key && now - this.lastColorStep.at < 1000) {
      this.lastColorStep.at = now;
      return;
    }
    this.lastColorStep = separate ? null : { key, at: now };
    const colors = roles.flatMap((role) => {
      const value = this.colorNow(scope, role);
      return value ? [{ scope, role, value }] : [];
    });
    if (colors.length > 0) this.pushUndo({ kind: "theme", colors, fonts: [] });
  }

  private applyColor(scope: "site" | "admin", role: string, value: string) {
    const key = `color:${scope}:${role}`;
    const draft = this.state.draft;
    if (scope === "admin") {
      // The panel's own colour is not part of the site: it is kept in this browser at once and never published.
      const adminColors = { ...this.state.adminColors, [role]: value };
      writeAdminColors(adminColors);
      this.set({ adminColors });
      return;
    }
    if (draft) this.set({ draft: setAt(draft, ["theme", "colors", role], value), themeChanged: true });
    this.queue({ kind: "color", key, scope, role, value, queuedAt: this.outbox.get(key)?.queuedAt ?? Date.now() });
  }

  setFont(role: string, family: string, category: string, recordUndo = true) {
    const key = `font:${role}`;
    const draft = this.state.draft;
    const before = (draft?.theme.fonts as Record<string, { family: string; category: string }> | undefined)?.[role];
    if (recordUndo && before) this.pushUndo({ kind: "theme", colors: [], fonts: [{ role, ...before }] });
    if (draft) this.set({ draft: setAt(draft, ["theme", "fonts", role], { family, category }), themeChanged: true });
    this.queue({ kind: "font", key, role, family, category, queuedAt: this.outbox.get(key)?.queuedAt ?? Date.now() });
    this.set({ canUndo: this.undoStack.length > 0 });
  }

  undo() {
    const step = this.undoStack.pop();
    this.lastUndo = null;
    if (!step) return;
    if (step.kind === "patch") {
      this.change(step.patches, step.patches.length === 1 ? pathKey(step.patches[0].path) : `group:${crypto.randomUUID()}`, false);
    } else {
      this.lastColorStep = null;
      for (const color of step.colors) this.applyColor(color.scope, color.role, color.value);
      for (const font of step.fonts) this.setFont(font.role, font.family, font.category, false);
    }
    this.set({ canUndo: this.undoStack.length > 0 });
  }

  private applyLocally(draft: SiteData, entry: Entry): SiteData {
    if (entry.kind === "patch") return applyPatches(draft, entry.patches);
    if (entry.kind === "color" && entry.scope === "site") return setAt(draft, ["theme", "colors", entry.role], entry.value);
    if (entry.kind === "font") return setAt(draft, ["theme", "fonts", entry.role], { family: entry.family, category: entry.category });
    return draft;
  }

  // -------------------------------------------------------------------------------------------------------------------
  // The outbox

  private queue(entry: Entry) {
    this.outbox.set(entry.key, entry);
    this.ready.delete(entry.key);
    void outboxPut({ key: entry.key, entry } as OutboxRecord);
    const timer = this.timers.get(entry.key);
    if (timer) clearTimeout(timer);
    this.timers.set(
      entry.key,
      setTimeout(() => {
        this.timers.delete(entry.key);
        this.ready.add(entry.key);
        this.kick();
      }, DEBOUNCE_MS)
    );
    this.set({ saveState: this.state.saveState === "error" ? "error" : "dirty", pendingChanges: this.serverChanges + this.outbox.size });
  }

  /** Sends everything waiting, now (on blur, leaving the page, before publishing). */
  flush() {
    for (const [key, timer] of this.timers) {
      clearTimeout(timer);
      this.ready.add(key);
    }
    this.timers.clear();
    this.kick();
  }

  private sortedOutbox(): Entry[] {
    return Array.from(this.outbox.values()).sort((a, b) => a.queuedAt - b.queuedAt);
  }

  private kick() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    void this.pump();
  }

  private async pump() {
    if (this.sending || this.state.conflict || this.state.status !== "ready") return;
    const next = this.sortedOutbox().find((entry) => this.ready.has(entry.key));
    if (!next) {
      if (this.outbox.size === 0 && (this.state.saveState === "saving" || this.state.saveState === "dirty")) this.markSaved();
      return;
    }
    this.sending = true;
    this.set({ saveState: this.state.saveState === "error" ? "error" : "saving" });
    try {
      const outcome = await this.send(next);
      if (outcome.status === "conflict") {
        this.set({
          conflict: { key: next.key, label: this.describe(next), mine: this.mineOf(next), theirs: outcome.serverValue },
          saveState: "dirty",
        });
        return;
      }
      // Saved. Unless the field changed again meanwhile, it is done.
      if (this.outbox.get(next.key) === next) {
        this.outbox.delete(next.key);
        this.ready.delete(next.key);
        await outboxDelete(next.key);
        this.scheduleCount();
      }
      this.retryDelay = 1000;
      this.channel?.postMessage({ type: "saved" });
      this.savedListeners.forEach((listener) => listener(next));
      this.set({ saveError: null, pendingChanges: this.serverChanges + this.outbox.size });
    } catch (error) {
      this.set({ saveState: "error", saveError: errorText(error, "Ändringen kunde inte sparas än.") });
      this.retryTimer = setTimeout(() => this.kick(), this.retryDelay);
      this.retryDelay = Math.min(this.retryDelay * 2, 30_000);
      return;
    } finally {
      this.sending = false;
    }
    void this.pump();
  }

  private markSaved() {
    this.set({ saveState: "saved", saveError: null });
    if (this.savedTimer) clearTimeout(this.savedTimer);
    this.savedTimer = setTimeout(() => {
      if (this.state.saveState === "saved") this.set({ saveState: "idle" });
    }, 4000);
  }

  /**
   * "Sends" an edit: it is applied to the draft stored in this browser, which is kept until it is published. Only the
   * edit itself is applied, on top of whatever is stored now, so a save from one tab never overwrites another tab's.
   */
  private async send(entry: Entry, _force = false): Promise<{ status: string; serverValue?: unknown }> {
    if (!this.persist([entry])) throw new Error("Ändringen kunde inte sparas i webbläsaren. Är lagringen full eller blockerad?");
    this.refreshFromStored();
    return { status: "saved" };
  }

  /** Applies edits to the stored draft right away. False when the browser would not store it. */
  private persist(entries: Entry[]): boolean {
    if (!this.published) return false;
    const stored = readStored();
    const base = stored ? stored.base : this.published;
    const baseSha = stored ? stored.baseSha : this.contentSha;
    let draft = stored?.draft ?? this.published;
    for (const entry of entries) {
      try {
        draft = this.applyLocally(draft, entry);
      } catch {
        // Cannot be applied to the stored draft (removed meanwhile in another tab): skipped.
      }
    }
    if (base && sameValue(draft, base)) return writeStored(null);
    return writeStored({ baseSha, base, draft });
  }

  /** Writes every waiting edit to this browser at once (leaving the page). True when nothing is left unsaved. */
  private saveAllNow(): boolean {
    if (this.outbox.size === 0) return true;
    const entries = this.sortedOutbox();
    if (!this.persist(entries)) return false;
    for (const entry of entries) {
      if (this.outbox.get(entry.key) === entry) this.dropEntry(entry.key);
      this.savedListeners.forEach((listener) => listener(entry));
    }
    this.channel?.postMessage({ type: "saved" });
    this.scheduleCount();
    this.kick();
    return true;
  }

  private mineOf(entry: Entry): unknown {
    if (entry.kind === "patch") return entry.patches.length === 1 ? entry.patches[0].value : entry.patches.map((p) => p.value);
    if (entry.kind === "color") return entry.value;
    return entry.family;
  }

  private describe(entry: Entry): string {
    return entry.kind === "patch" ? entry.patches.map((p) => pathKey(p.path)).join(", ") : entry.key;
  }

  /** After another device changed the same field: keep this one ("mine") or take theirs. */
  async resolveConflict(choice: "mine" | "theirs") {
    const conflict = this.state.conflict;
    if (!conflict) return;
    const entry = this.outbox.get(conflict.key);
    if (choice === "mine" && entry) {
      this.set({ conflict: null, saveState: "saving" });
      try {
        await this.send(entry, true);
        if (this.outbox.get(entry.key) === entry) {
          this.outbox.delete(entry.key);
          this.ready.delete(entry.key);
          await outboxDelete(entry.key);
        }
      } catch (error) {
        this.set({ saveState: "error", saveError: errorText(error, "Ändringen kunde inte sparas än.") });
      }
    } else if (entry) {
      this.outbox.delete(entry.key);
      this.ready.delete(entry.key);
      await outboxDelete(entry.key);
      this.set({ conflict: null });
    }
    await this.load();
    this.kick();
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Publishing

  /** Waits until every edit has reached the server (or fails fast if one cannot). */
  private async drain(): Promise<void> {
    this.flush();
    const started = Date.now();
    while (this.outbox.size > 0 || this.sending) {
      if (this.state.conflict) throw new Error("Lös först konflikten med ändringen från en annan enhet.");
      if (this.state.saveState === "error" && Date.now() - started > 8000) throw new Error("Alla ändringar har inte kunnat sparas än. Kontrollera anslutningen.");
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }

  async publish(): Promise<{ version: number; summary: string; deploy: { started: boolean; message?: string } }> {
    this.set({ publishing: true, publishIssues: [] });
    try {
      await this.drain();
      const draft = this.state.draft;
      if (!draft) throw new Error("Innehållet är inte laddat än.");
      const checked = publishIssues(draft);
      if (!checked.data) {
        this.set({ publishIssues: checked.issues });
        throw new Error(
          checked.issues.length === 1 ? "Ett fält behöver rättas innan du kan publicera." : `${checked.issues.length} fält behöver rättas innan du kan publicera.`
        );
      }
      // Someone else published since this draft was loaded: move this draft onto their version instead of
      // overwriting it, and let the person look before publishing.
      const head = await headSha();
      const current = await readFile(CONTENT_PATH, head);
      if (current && current.sha !== this.contentSha) {
        await this.load();
        throw new Error(CONFLICT_MESSAGE);
      }
      const changes = this.state.pendingChanges;
      const version = this.state.version + 1;
      const publishedAt = new Date().toISOString();
      const text = JSON.stringify(checked.data, null, 2) + "\n";
      try {
        await commitFiles(
          [
            { path: CONTENT_PATH, text },
            { path: VERSION_PATH, text: JSON.stringify({ version, publishedAt }) + "\n" },
          ],
          `Publicera ändringar från adminpanelen (version ${version})`,
          head
        );
      } catch (error) {
        if (error && typeof error === "object" && "status" in error && (error as { status: number }).status === 409) {
          await this.load();
          throw new Error(CONFLICT_MESSAGE);
        }
        throw error;
      }
      // Published. What was typed while publishing is in the stored draft too: keep that as the new draft.
      const sha = await blobSha(text);
      const stored = readStored();
      if (!stored || sameValue(stored.draft, draft)) writeStored(null);
      else writeStored({ baseSha: sha, base: checked.data, draft: rebase(draft, stored.draft, checked.data) });
      this.published = checked.data;
      this.contentSha = sha;
      this.undoStack = [];
      this.lastUndo = null;
      const remaining = readStored()?.draft;
      this.serverChanges = countChanges(checked.data, remaining ?? checked.data);
      this.set({ version, publishedAt, marker: sha, canUndo: false });
      this.refreshFromStored();
      this.channel?.postMessage({ type: "published" });
      // Read it back from GitHub; if that fails now, the state above is already right.
      await this.load();
      return { version, summary: `${changes} ${changes === 1 ? "ändring" : "ändringar"}`, deploy: { started: true } };
    } finally {
      this.set({ publishing: false });
    }
  }

  /** Throws away every unpublished change (after the person confirmed). */
  async discard() {
    await this.drain();
    writeStored(null);
    this.serverChanges = 0;
    this.undoStack = [];
    this.lastUndo = null;
    this.set({ canUndo: false, publishIssues: [] });
    this.channel?.postMessage({ type: "discarded" });
    if (this.published) {
      const published = this.published;
      this.set({ draft: published, themeChanged: false, pendingChanges: this.outbox.size });
    }
    await this.load();
  }

}
