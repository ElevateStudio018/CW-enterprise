// Password sign-in without a server. The site's key (a fine-grained GitHub token allowed to change only this site's
// content) is encrypted in the browser with the password and committed as public/admin-access.json, so the published
// site serves it. Signing in with the password downloads that file and decrypts the key in the browser; the password
// itself is never stored or sent anywhere. Because the file is public, the password must be long: PBKDF2 with many
// rounds makes each guess slow, and the settings demand at least 12 characters.
import { basePath } from "./config";
import { commitFiles, GitHubError, readFile } from "./github";

export const ACCESS_PATH = "public/admin-access.json";
const ITERATIONS = 600_000;
export const MIN_PASSWORD_LENGTH = 12;

interface AccessFile {
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  data: string;
  createdAt: string;
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Looks like a GitHub token rather than a password. */
export function isToken(value: string): boolean {
  return /^(github_pat_|ghp_|gho_|ghu_|ghs_)/.test(value.trim());
}

export async function encryptToken(token: string, password: string): Promise<AccessFile> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, ITERATIONS);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token)));
  return { version: 1, iterations: ITERATIONS, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(data), createdAt: new Date().toISOString() };
}

async function decrypt(file: AccessFile, password: string): Promise<string | null> {
  try {
    const key = await deriveKey(password, fromBase64(file.salt), file.iterations);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(file.iv) }, key, fromBase64(file.data));
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

function isAccessFile(value: unknown): value is AccessFile {
  const file = value as AccessFile;
  return Boolean(file) && file.version === 1 && typeof file.salt === "string" && typeof file.iv === "string" && typeof file.data === "string" && file.iterations > 0;
}

/** The key the password unlocks. Throws a Swedish message when there is no password or it is wrong. */
export async function tokenFromPassword(password: string): Promise<string> {
  let file: unknown = null;
  try {
    const response = await fetch(`${basePath}/admin-access.json?t=${Date.now()}`, { cache: "no-store" });
    if (response.ok) file = await response.json();
  } catch {
    throw new GitHubError("Ingen kontakt med hemsidan just nu. Kontrollera internetanslutningen och försök igen.", 0);
  }
  if (!isAccessFile(file)) throw new GitHubError("Inloggning med lösenord är inte påslagen för den här hemsidan. Hör av dig till Elevate Studio.", 401);
  const token = await decrypt(file, password);
  if (!token) throw new GitHubError("Fel lösenord. Kontrollera stora och små bokstäver och försök igen.", 401);
  return token;
}

/** When the password was set, or null when there is none (read from the repository, so a fresh change shows at once). */
export async function passwordSetAt(): Promise<string | null> {
  const file = await readFile(ACCESS_PATH);
  if (!file) return null;
  try {
    const parsed = JSON.parse(file.text);
    return isAccessFile(parsed) ? parsed.createdAt : null;
  } catch {
    return null;
  }
}

export async function savePassword(token: string, password: string): Promise<void> {
  const file = await encryptToken(token, password);
  await commitFiles([{ path: ACCESS_PATH, text: JSON.stringify(file, null, 2) + "\n" }], "Nytt lösenord till adminpanelen");
}

export async function removePassword(): Promise<void> {
  await commitFiles([{ path: ACCESS_PATH, remove: true }], "Ta bort lösenord till adminpanelen");
}

const WORDS = [
  "sommar", "hamnen", "segelbåt", "fyren", "klippan", "havsörn", "granen", "ekorre", "tallen", "bryggan", "måsen", "vågen",
  "stugan", "verktyg", "hammare", "spiken", "takpanna", "fönster", "trappan", "altanen", "kaffe", "kanelbulle", "blåbär",
  "lingon", "midsommar", "snöflinga", "norrsken", "solsken", "regnbåge", "skogen", "älgen", "räven", "bäcken", "stenen",
];

/** Four words and a number, easy to type and remember and long enough: "fyren-kaffe-älgen-bryggan-47". */
export function suggestPassword(): string {
  const pick = () => WORDS[crypto.getRandomValues(new Uint32Array(1))[0] % WORDS.length];
  const number = 10 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90);
  return `${pick()}-${pick()}-${pick()}-${pick()}-${number}`;
}
