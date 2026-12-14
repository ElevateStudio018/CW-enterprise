// The admin's only backend: this site's GitHub repository. The site is built from content/site.json, so publishing is
// a commit of that file (plus content/version.json, which the build turns into site-version.json for the "is it live
// yet" check); the push rebuilds the site (.github/workflows/deploy-pages.yml). Signing in means giving a GitHub token
// that may write to this repository's contents; it is kept in this browser only.

/** owner/name and branch of the repository the site is built from (set at build time from the GitHub Actions run). */
export const repository = process.env.NEXT_PUBLIC_CONTENT_REPOSITORY || "";
export const branch = process.env.NEXT_PUBLIC_CONTENT_BRANCH || "";
export const CONTENT_PATH = "content/site.json";
export const VERSION_PATH = "content/version.json";
export const UPLOADS_DIR = "public/photos/uploads";

const API = "https://api.github.com";
const TOKEN_KEY = `site-admin-token:${repository}`;

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Private mode: the token lasts as long as the tab.
  }
}

export class GitHubError extends Error {
  /** GitHub's own explanation, when it gave one (shown with a refusal so the cause can be found). */
  constructor(message: string, public status: number, public reason = "") {
    super(message);
  }
}

/** What kind of key this is, from its prefix: the fix for a key that may not save depends on it. */
function keyKind(token: string | null): string {
  if (!token) return "";
  if (token.startsWith("github_pat_")) return " Nyckeln är en fine-grained-nyckel (börjar med github_pat_).";
  if (token.startsWith("ghp_"))
    return " Nyckeln är en klassisk nyckel (börjar med ghp_). Den behöver behörigheten repo, eller så byter ni till en fine-grained-nyckel.";
  return " Nyckeln är inte en vanlig GitHub-nyckel (den börjar inte med github_pat_ eller ghp_).";
}

/** The message for a refused save: what the key needs, what kind of key it is and what GitHub said. */
function cannotWrite(token: string | null, reason: string): string {
  return `${CANNOT_WRITE_MESSAGE}${keyKind(token)}${reason ? ` GitHub svarade: "${reason}".` : ""}`;
}

/** The key reaches the site (a public repository can be read with any key) but may not save to it. */
export const CANNOT_WRITE_MESSAGE = `Nyckeln får läsa men inte spara ändringar på hemsidan. Den behöver tillgång till repot ${
  repository.split("/")[1] || "för hemsidan"
} med Contents: Read and write (under Repository access i nyckelns inställningar på GitHub).`;
const RATE_LIMIT_MESSAGE = "GitHub har tillfälligt stoppat för många anrop. Vänta några minuter och försök igen.";

function swedish(status: number, fallback: string): string {
  if (status === 401) return "Inloggningsnyckeln fungerar inte längre. Logga in igen.";
  if (status === 403) return CANNOT_WRITE_MESSAGE;
  if (status === 404) return "Hittade inte hemsidans innehåll. Kontrollera att nyckeln gäller rätt hemsida.";
  if (status === 409) return "Någon annan publicerade samtidigt. Ladda om och försök igen.";
  return fallback;
}

/** Removes spaces and invisible characters that copy-paste from messages and notes can add to a key. */
export function cleanKey(key: string): string {
  return key.replace(/[\s\u200B-\u200D\u2060\uFEFF\u00AD]/g, "");
}

export async function gh<T = any>(path: string, init: RequestInit = {}, token = getToken()): Promise<T> {
  // A key with characters outside Latin-1 cannot be sent in a header at all (fetch throws a TypeError, which would
  // otherwise read as "no connection"). It can never be a valid key.
  if (token && /[^\x21-\x7E]/.test(token)) throw new GitHubError("Nyckeln stämmer inte. Kontrollera att du klistrat in hela nyckeln.", 401);
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new GitHubError("Ingen kontakt med GitHub. Kontrollera internetanslutningen.", 0);
  }
  if (!response.ok) {
    const reason = await response.json().then((body: { message?: string }) => String(body?.message || "").slice(0, 200), () => "");
    // GitHub answers 403 both to a key without write access and to too many calls; its message tells them apart.
    if (response.status === 429 || (response.status === 403 && (response.headers.get("x-ratelimit-remaining") === "0" || /rate limit/i.test(reason))))
      throw new GitHubError(RATE_LIMIT_MESSAGE, 429, reason);
    if (response.status === 403) throw new GitHubError(cannotWrite(token, reason), 403, reason);
    throw new GitHubError(swedish(response.status, "Något gick fel hos GitHub. Försök igen."), response.status, reason);
  }
  return (response.status === 204 ? null : await response.json()) as T;
}

const repoPath = () => `/repos/${repository}`;

/** Checks a token: it must reach this repository and be allowed to push to it. Returns the account's name. */
export async function verifyToken(token: string): Promise<string> {
  const repo = await gh<{ permissions?: { push?: boolean } }>(repoPath(), {}, token).catch((error) => {
    if (error instanceof GitHubError && (error.status === 401 || error.status === 404))
      throw new GitHubError("Nyckeln stämmer inte. Kontrollera att du klistrat in hela nyckeln.", error.status);
    throw error;
  });
  // A public repository answers without a valid key too, but then without permissions.
  if (!repo.permissions) throw new GitHubError("Nyckeln stämmer inte. Kontrollera att du klistrat in hela nyckeln.", 401);
  if (!repo.permissions.push) throw new GitHubError("Nyckeln får läsa men inte ändra hemsidan.", 403);
  // The answer above is the account's role, not what this key may do: a fine-grained key that does not include this
  // repository can still read it when it is public. Making an empty blob is a write that changes nothing on the site.
  await gh(`${repoPath()}/git/blobs`, { method: "POST", body: JSON.stringify({ content: "", encoding: "utf-8" }) }, token).catch(
    (error) => {
      if (error instanceof GitHubError && (error.status === 403 || error.status === 404))
        throw new GitHubError(cannotWrite(token, error.reason), 403, error.reason);
      throw error;
    }
  );
  try {
    const user = await gh<{ login: string; name: string | null }>("/user", {}, token);
    return user.name || user.login;
  } catch {
    // Fine-grained tokens without account access cannot read /user; the repository check is what counts.
    return "Admin";
  }
}

function decodeBase64(base64: string): string {
  const binary = atob(base64.replace(/\n/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** A text file on the branch with its blob sha, or null when it does not exist. */
export async function readFile(path: string, ref?: string): Promise<{ text: string; sha: string } | null> {
  // Read at the branch's newest commit, not by branch name: a commit never changes, so no cached copy can be stale.
  ref ??= await headSha();
  try {
    const file = await gh<{ content: string; sha: string; encoding: string }>(`${repoPath()}/contents/${path}?ref=${encodeURIComponent(ref)}`);
    return { text: decodeBase64(file.content), sha: file.sha };
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

/**
 * Commits several files at once on the branch (one commit, one rebuild). Text files are given as strings, binary files
 * as base64, and `remove: true` deletes a file. Fails with 409 if the branch moved past `expectedHead` (someone else
 * committed meanwhile). Without `expectedHead` the files do not depend on what else is on the branch (an uploaded image),
 * so if another commit lands between reading the branch and moving it, the commit is simply rebuilt on top of it.
 */
export async function commitFiles(
  files: { path: string; text?: string; base64?: string; remove?: boolean }[],
  message: string,
  expectedHead?: string
): Promise<string> {
  // Blobs do not depend on the branch, so they are made once and reused if the commit has to be rebuilt.
  const blobs = await Promise.all(
    files.map(async (file) => {
      if (file.remove) return null;
      const blob = await gh<{ sha: string }>(`${repoPath()}/git/blobs`, {
        method: "POST",
        body: JSON.stringify(file.base64 !== undefined ? { content: file.base64, encoding: "base64" } : { content: encodeBase64(file.text ?? ""), encoding: "base64" }),
      });
      return blob.sha;
    })
  );
  for (let attempt = 0; ; attempt++) {
    const head = await headSha();
    if (expectedHead && expectedHead !== head) throw new GitHubError(swedish(409, ""), 409);
    const commit = await gh<{ tree: { sha: string } }>(`${repoPath()}/git/commits/${head}`);
    let tree = files.map((file, i) => ({ path: file.path, mode: "100644", type: "blob", sha: blobs[i] }));
    if (files.some((file) => file.remove)) {
      // Deleting a path that is not in the tree is an error on GitHub, so only delete what is still there.
      const existing = await gh<{ tree: { path: string }[] }>(`${repoPath()}/git/trees/${commit.tree.sha}?recursive=1`);
      const paths = new Set(existing.tree.map((entry) => entry.path));
      tree = tree.filter((entry) => entry.sha !== null || paths.has(entry.path));
    }
    const newTree = await gh<{ sha: string }>(`${repoPath()}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: commit.tree.sha, tree }) });
    const newCommit = await gh<{ sha: string }>(`${repoPath()}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message, tree: newTree.sha, parents: [head] }),
    });
    try {
      await gh(`${repoPath()}/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: JSON.stringify({ sha: newCommit.sha }) });
      return newCommit.sha;
    } catch (error) {
      // 422: the branch moved (not a fast-forward). With an expected head that is a real conflict.
      if (!(error instanceof GitHubError) || error.status !== 422) throw error;
      if (expectedHead) throw new GitHubError(swedish(409, ""), 409);
      if (attempt >= 3) throw new GitHubError("Någon annan ändrade hemsidan samtidigt. Försök igen.", 409);
    }
  }
}

/** The newest commit on the branch (to know whether someone else published in between). */
export async function headSha(): Promise<string> {
  const ref = await gh<{ object: { sha: string } }>(`${repoPath()}/git/ref/heads/${encodeURIComponent(branch)}`);
  return ref.object.sha;
}

export interface ContentCommit {
  sha: string;
  message: string;
  date: string;
  author: string;
}

/** The commits that changed the content, newest first. */
export async function contentHistory(limit = 30): Promise<ContentCommit[]> {
  const commits = await gh<{ sha: string; commit: { message: string; author: { date: string; name: string } } }[]>(
    `${repoPath()}/commits?sha=${encodeURIComponent(branch)}&path=${CONTENT_PATH}&per_page=${limit}`
  );
  return commits.map((c) => ({ sha: c.sha, message: c.commit.message.split("\n")[0], date: c.commit.author.date, author: c.commit.author.name }));
}

/** The files in a folder of the repository (empty when it does not exist yet). */
export async function listFolder(path: string): Promise<{ name: string; path: string; sha: string; size: number }[]> {
  try {
    return await gh(`${repoPath()}/contents/${path}?ref=${encodeURIComponent(await headSha())}`);
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return [];
    throw error;
  }
}

/** Removes files in one commit. */
export async function deleteFiles(paths: string[], message: string): Promise<void> {
  await commitFiles(paths.map((path) => ({ path, remove: true })), message);
}

/** A text file's content by its blob sha (an older version of a file, e.g. the content a draft was built on). */
export async function readBlob(sha: string): Promise<string> {
  const blob = await gh<{ content: string }>(`${repoPath()}/git/blobs/${sha}`);
  return decodeBase64(blob.content);
}

/** The sha GitHub gives a file with this text (git's blob hash), without asking GitHub. */
export async function blobSha(text: string): Promise<string> {
  const body = new TextEncoder().encode(text);
  const header = new TextEncoder().encode(`blob ${body.length}\0`);
  const bytes = new Uint8Array(header.length + body.length);
  bytes.set(header);
  bytes.set(body, header.length);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
