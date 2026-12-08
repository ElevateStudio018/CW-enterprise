// Moving a draft onto newer published content: only what this browser changed is re-applied, so a change someone else
// published in the meantime (another device, Elevate Studio, a developer) is kept instead of being reverted.
import { getAt, applyPatches, type ContentPath, type Patch } from "@/lib/site/paths.ts";

type Obj = Record<string, unknown>;

const isObject = (value: unknown): value is Obj => value !== null && typeof value === "object" && !Array.isArray(value);

export function sameValue(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** The changes that turn `base` into `draft`, as set/delete patches on the smallest objects that differ. */
export function diff(base: unknown, draft: unknown, path: ContentPath = []): Patch[] {
  if (sameValue(base, draft)) return [];
  if (isObject(base) && isObject(draft)) {
    const patches: Patch[] = [];
    for (const key of new Set([...Object.keys(base), ...Object.keys(draft)])) {
      if (!(key in draft)) patches.push({ path: [...path, key], op: "delete" });
      else if (!(key in base)) patches.push({ path: [...path, key], op: "set", value: draft[key] });
      else patches.push(...diff(base[key], draft[key], [...path, key]));
    }
    return patches;
  }
  return [{ path, op: "set", value: draft }];
}

/** A list item (…/items/<id>) on the way to `path` that was there in `base` but has since been removed in `next`. */
function goesThroughRemovedItem(path: ContentPath, base: unknown, next: unknown): boolean {
  for (let i = 0; i < path.length - 1; i++) {
    if (path[i] !== "items") continue;
    const item = path.slice(0, i + 2);
    if (item.length === path.length) return false;
    if (getAt(base, item) !== undefined && getAt(next, item) === undefined) return true;
  }
  return false;
}

/** Keeps every ordered list consistent: the order names each item once, and nothing else. */
export function repairCollections<T>(doc: T): T {
  if (Array.isArray(doc)) return doc;
  if (!isObject(doc)) return doc;
  const out: Obj = {};
  for (const [key, value] of Object.entries(doc)) out[key] = repairCollections(value);
  if (Array.isArray(out.order) && isObject(out.items)) {
    const items = out.items;
    const seen = new Set<string>();
    const order = (out.order as unknown[]).filter((id): id is string => typeof id === "string" && id in items && !seen.has(id) && Boolean(seen.add(id)));
    for (const id of Object.keys(items)) if (!seen.has(id)) order.push(id);
    out.order = order;
  }
  return out as T;
}

/** `draft` was made on top of `base`; the same changes made on top of `next` instead. */
export function rebase<T>(base: T, draft: T, next: T): T {
  const patches = diff(base, draft).filter((patch) => !goesThroughRemovedItem(patch.path, base, next));
  return repairCollections(applyPatches(next, patches));
}
