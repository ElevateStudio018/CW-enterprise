// Images: checked by their contents (never their name), cropped in the browser, stored as WebP in several widths so
// phones load small copies, committed to the site's repository under public/photos/uploads and listed with their alt
// text and focus point in content/images.json.
import type { SiteImage } from "@/lib/site/schema.ts";
import { GitHubError, UPLOADS_DIR, branch, commitFiles, headSha, readFile, repository } from "./github";

const IMAGES_PATH = "content/images.json";

export const MAX_BYTES = 10 * 1024 * 1024;
const WIDTHS = [480, 800, 1200, 1600, 2400];

export interface ImageRow {
  id: string;
  storage_path: string;
  usage_key: string;
  file_name: string;
  alt_text: string;
  focal_point: { x: number; y: number };
  width: number;
  height: number;
  variants: { width: number; path: string }[];
  byte_size: number;
  created_at: string;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const aspectOptions = [
  { id: "hero", label: "Bred", ratio: 16 / 9 },
  { id: "photo", label: "Liggande", ratio: 4 / 3 },
  { id: "portrait", label: "Stående", ratio: 4 / 5 },
  { id: "square", label: "Kvadrat", ratio: 1 },
  { id: "free", label: "Original", ratio: 0 },
] as const;
export type AspectId = (typeof aspectOptions)[number]["id"];

/** Which crop suits a place in the layout. */
export function aspectForUsage(usage?: string): AspectId {
  if (usage === "card" || usage === "favicon") return "square";
  if (usage === "hero" || usage === "photo" || usage === "portrait" || usage === "square") return usage;
  return "free";
}

/** The file's real type from its first bytes; null if it is not a picture this site accepts. */
export async function sniffImageType(file: File): Promise<string | null> {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  if (ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, 12))) return "image/avif";
  return null;
}

export async function checkFile(file: File): Promise<string | null> {
  if (file.size > MAX_BYTES) return "Bilden är större än 10 MB. Välj en mindre bild.";
  const type = await sniffImageType(file);
  if (!type) return "Filen är ingen bild som går att använda (JPG, PNG, WebP, GIF eller AVIF).";
  return null;
}

export async function decode(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Whether any pixel on the canvas is see-through (a logo on a transparent background). */
function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number): boolean {
  const data = context.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

/**
 * One cropped copy at a given width; WebP where the browser can make it. Safari cannot, so there a see-through picture
 * becomes PNG (JPEG would turn the transparent parts black) and any other picture JPEG.
 */
async function render(source: ImageBitmap, crop: CropRect, width: number): Promise<{ blob: Blob; ext: string; height: number }> {
  const height = Math.round((crop.height / crop.width) * width);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  const webp = await toBlob(canvas, "image/webp", 0.82);
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp", height };
  if (hasTransparency(context, width, height)) {
    const png = await toBlob(canvas, "image/png", 1);
    if (png && png.type === "image/png") return { blob: png, ext: "png", height };
  }
  // JPEG has no transparency: put white behind the picture rather than let it turn black.
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  const jpeg = await toBlob(canvas, "image/jpeg", 0.86);
  if (!jpeg) throw new Error("Bilden kunde inte sparas i webbläsaren.");
  return { blob: jpeg, ext: "jpg", height };
}

/** Where the site serves an uploaded copy (path inside the uploads folder). */
export function publicUrl(path: string): string {
  return `/photos/uploads/${path}`;
}

/** The same file straight from the repository: available at once, before the site has been rebuilt. */
export function rawUrl(src: string): string {
  return `https://raw.githubusercontent.com/${repository}/${branch}/public${src}`;
}

async function readRows(ref?: string): Promise<ImageRow[]> {
  const file = await readFile(IMAGES_PATH, ref);
  return file ? (JSON.parse(file.text) as ImageRow[]) : [];
}

/**
 * Changes the image list and commits it, with any files, in one commit. The list is read at the branch's newest commit
 * right before writing, and if someone else commits in between it is read and changed again, so no other change to the
 * list (an upload in another tab) is lost.
 */
async function writeRows(
  change: (rows: ImageRow[]) => ImageRow[],
  files: { path: string; base64?: string; remove?: boolean }[],
  message: string
): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const head = await headSha();
    const rows = change(await readRows(head));
    try {
      await commitFiles([...files, { path: IMAGES_PATH, text: JSON.stringify(rows, null, 2) + "\n" }], message, head);
      return;
    } catch (error) {
      if (!(error instanceof GitHubError) || error.status !== 409 || attempt >= 3) throw error;
    }
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("Bilden kunde inte läsas i webbläsaren."));
    reader.readAsDataURL(blob);
  });
}

/** Crops, makes the copies, uploads them and records the image. */
export async function uploadImage(options: {
  source: ImageBitmap;
  crop: CropRect;
  fileName: string;
  alt: string;
  focus: { x: number; y: number };
  usage: string;
  onProgress?: (done: number, total: number) => void;
}): Promise<ImageRow> {
  const { source, crop } = options;
  const widths = WIDTHS.filter((w) => w < crop.width);
  widths.push(Math.min(Math.round(crop.width), 2400));
  const unique = Array.from(new Set(widths)).sort((a, b) => a - b);
  const id = crypto.randomUUID();
  const variants: { width: number; path: string }[] = [];
  let bytes = 0;
  let finalHeight = 0;
  const files: { path: string; base64: string }[] = [];
  for (const [index, width] of unique.entries()) {
    const { blob, ext, height } = await render(source, crop, width);
    const path = `${id}/${width}.${ext}`;
    files.push({ path: `${UPLOADS_DIR}/${path}`, base64: await blobToBase64(blob) });
    variants.push({ width, path });
    bytes += blob.size;
    finalHeight = height;
    options.onProgress?.(index + 1, unique.length);
  }
  const row: ImageRow = {
    id,
    storage_path: id,
    usage_key: options.usage,
    file_name: options.fileName.slice(0, 200),
    alt_text: options.alt,
    focal_point: options.focus,
    width: unique[unique.length - 1],
    height: finalHeight,
    variants,
    byte_size: bytes,
    created_at: new Date().toISOString(),
  };
  await writeRows((rows) => [row, ...rows.filter((r) => r.id !== row.id)], files, `Ladda upp bild: ${row.file_name}`);
  return row;
}

export async function listImages(): Promise<ImageRow[]> {
  return readRows();
}

/** Removes the image's files and its row in one commit, so the list never shows an image whose files are gone. */
export async function deleteImage(row: ImageRow): Promise<void> {
  await writeRows(
    (rows) => rows.filter((r) => r.id !== row.id),
    row.variants.map((v) => ({ path: `${UPLOADS_DIR}/${v.path}`, remove: true })),
    `Ta bort bild: ${row.file_name}`
  );
}

export async function updateImageDetails(id: string, details: { alt_text?: string; focal_point?: { x: number; y: number } }): Promise<void> {
  await writeRows((rows) => rows.map((r) => (r.id === id ? { ...r, ...details } : r)), [], "Uppdatera bildtext");
}

/** How wide a copy a place on the site needs to look sharp (full-width pictures need more). */
export function minWidthForUsage(usage?: string): number {
  if (usage === "hero") return 1200;
  if (usage === "favicon") return 64;
  if (usage === "logo") return 300;
  return 600;
}

/** The thumbnail of an uploaded image (its smallest copy), straight from the repository so new uploads show at once. */
export function rowThumbnail(row: ImageRow): string {
  const smallest = [...row.variants].sort((a, b) => a.width - b.width)[0];
  return rawUrl(publicUrl(smallest.path));
}

/** The image as the content refers to it: every copy for the srcset, the alt text and the focus point. */
export function toSiteImage(row: ImageRow, focus = row.focal_point, alt = row.alt_text): SiteImage {
  const sorted = [...row.variants].sort((a, b) => a.width - b.width);
  return {
    src: publicUrl(sorted[sorted.length - 1].path),
    variants: sorted.map((v) => ({ width: v.width, src: publicUrl(v.path) })),
    alt,
    focus: `${Math.round(focus.x)}% ${Math.round(focus.y)}%`,
    imageId: row.id,
  };
}

/** The smallest copy, for thumbnails in the admin. */
export function thumbnail(image: SiteImage): string {
  const smallest = [...image.variants].sort((a, b) => a.width - b.width)[0];
  const src = smallest?.src ?? image.src;
  if (src.startsWith("/photos/uploads/")) return rawUrl(src);
  return src.startsWith("/") ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${src}` : src;
}

export function parseFocus(focus?: string): { x: number; y: number } {
  const match = focus?.match(/^([\d.]+)% ([\d.]+)%$/);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 50, y: 50 };
}
