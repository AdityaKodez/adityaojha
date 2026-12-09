/* Persistence for the sponsor pipeline: commits sponsor data and logos to
   the repo through the GitHub Contents API. The deploy that follows the
   push is what makes a new seat visible, so every commit must land on the
   branch Vercel builds from. Without SPONSOR_GITHUB_TOKEN every call here
   returns null/false and the routes degrade instead of throwing. */

import "server-only";

import type { Sponsor } from "@/config/types";

const TOKEN = process.env.SPONSOR_GITHUB_TOKEN;
const OWNER = process.env.SPONSOR_REPO_OWNER ?? "AdityaKodez";
const REPO = process.env.SPONSOR_REPO_NAME ?? "adityaojha";
const BRANCH = "main";
const SPONSORS_JSON_PATH = "config/sponsors.generated.json";
const LOGO_DIR = "public/sponsors";

const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}/contents`;

export const PAYMENT_ID_RE = /^pay_[a-zA-Z0-9]+$/;
const MAX_PAYMENT_ID_LENGTH = 100;

export function isValidPaymentId(value: string): boolean {
  return value.length <= MAX_PAYMENT_ID_LENGTH && PAYMENT_ID_RE.test(value);
}

export type DetectedImageType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/gif";

/** Inspects file magic bytes to identify supported raster image formats. */
export function detectImageContentType(
  bytes: Uint8Array,
): DetectedImageType | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }

  return null;
}

function isConfigured() {
  return Boolean(TOKEN);
}

async function githubFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  return fetch(`${API_BASE}/${path}`, {
    ...init,
    signal: controller.signal,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
  }).finally(() => clearTimeout(timeout));
}

export interface RemoteFileSnapshot {
  contentBase64: string | null;
  sha: string | undefined;
}

/** Reads any remote file's base64 content and current sha. */
async function readRemoteFile(
  path: string,
): Promise<RemoteFileSnapshot | null> {
  if (!isConfigured()) return null;

  try {
    const response = await githubFetch(`${path}?ref=${BRANCH}`);

    if (response.status === 404) {
      return { contentBase64: null, sha: undefined };
    }
    if (!response.ok) return null;

    const body = (await response.json()) as {
      sha?: string;
      content?: string;
    };

    return {
      contentBase64: typeof body.content === "string" ? body.content : null,
      sha: body.sha,
    };
  } catch {
    return null;
  }
}

function parseSponsorsContent(contentBase64: string | null): Sponsor[] | null {
  if (contentBase64 === null) return [];

  try {
    const decoded = Buffer.from(contentBase64, "base64").toString("utf-8");
    const sponsors = JSON.parse(decoded) as Sponsor[];
    return Array.isArray(sponsors) ? sponsors : null;
  } catch {
    return null;
  }
}

/** Reads the generated sponsors JSON plus the sha needed to update it. */
async function readSponsorsFile(): Promise<{
  sponsors: Sponsor[];
  sha: string | undefined;
} | null> {
  const remote = await readRemoteFile(SPONSORS_JSON_PATH);
  if (!remote) return null;

  const sponsors = parseSponsorsContent(remote.contentBase64);
  if (!sponsors) return null;

  return { sponsors, sha: remote.sha };
}

export type PutFileAttemptResult =
  | { ok: true; sha?: string }
  | { ok: false; conflict: boolean; status: number };

/** PUTs one file; `sha` must be present when the file already exists. */
async function putFile(
  path: string,
  contentBase64: string,
  sha: string | undefined,
  message: string,
): Promise<PutFileAttemptResult> {
  try {
    const response = await githubFetch(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        content: contentBase64,
        branch: BRANCH,
        ...(sha ? { sha } : {}),
      }),
    });

    if (response.ok) {
      const body = (await response.json().catch(() => null)) as {
        content?: { sha?: string };
      } | null;
      return { ok: true, sha: body?.content?.sha };
    }

    return {
      ok: false,
      conflict: response.status === 409 || response.status === 422,
      status: response.status,
    };
  } catch {
    return { ok: false, conflict: false, status: 0 };
  }
}

export type PutFileTransformResult<TAbort = never> =
  | { action: "write"; contentBase64: string; message: string }
  | { action: "abort"; result: TAbort };

export type PutFileWithRetryResult<TAbort = never> =
  | { status: "committed"; sha?: string }
  | { status: "aborted"; result: TAbort }
  | { status: "failed" };

const MAX_PUT_ATTEMPTS = 3;

/**
 * Reads the remote file, applies `transform` to produce the next content,
 * and PUTs it with optimistic concurrency. On a 409/422 SHA conflict, it
 * re-reads the latest remote file and re-runs `transform` so concurrent
 * writes are merged rather than overwritten with stale state.
 */
export async function putFileWithRetry<TAbort = never>(
  path: string,
  transform: (current: RemoteFileSnapshot) => PutFileTransformResult<TAbort>,
  options?: {
    maxAttempts?: number;
    readFile?: (path: string) => Promise<RemoteFileSnapshot | null>;
    writeFile?: (
      path: string,
      contentBase64: string,
      sha: string | undefined,
      message: string,
    ) => Promise<PutFileAttemptResult>;
  },
): Promise<PutFileWithRetryResult<TAbort>> {
  const maxAttempts = options?.maxAttempts ?? MAX_PUT_ATTEMPTS;
  const readFile = options?.readFile ?? readRemoteFile;
  const writeFile = options?.writeFile ?? putFile;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const remote = await readFile(path);
    if (!remote) return { status: "failed" };

    const decision = transform(remote);
    if (decision.action === "abort") {
      return { status: "aborted", result: decision.result };
    }

    const written = await writeFile(
      path,
      decision.contentBase64,
      remote.sha,
      decision.message,
    );
    if (written.ok) {
      return { status: "committed", sha: written.sha };
    }
    if (!written.conflict) {
      return { status: "failed" };
    }
  }

  return { status: "failed" };
}

export interface NewSponsorInput {
  paymentId: string;
  name: string;
  date: string;
}

/**
 * Appends a paid sponsor to the generated file and commits it. Returns
 * "committed", "duplicate" (already recorded, treat as success) or null on
 * any failure, in which case the caller should error so Dodo retries.
 */
export async function commitSponsor(
  input: NewSponsorInput,
): Promise<"committed" | "duplicate" | null> {
  const outcome = await putFileWithRetry<"duplicate" | null>(
    SPONSORS_JSON_PATH,
    ({ contentBase64 }) => {
      const sponsors = parseSponsorsContent(contentBase64);
      if (!sponsors) return { action: "abort", result: null };

      if (sponsors.some((s) => s.paymentId === input.paymentId)) {
        return { action: "abort", result: "duplicate" };
      }

      const takenSeats = new Set(sponsors.map((s) => s.seat));
      let seat = 0;
      while (takenSeats.has(seat)) seat += 1;

      const maxOrder = sponsors.reduce(
        (max, s) =>
          typeof s.order === "number" && s.order > max ? s.order : max,
        0,
      );

      const entry: Sponsor = {
        id: input.paymentId,
        name: input.name,
        date: input.date,
        seat,
        order: Math.max(sponsors.length + 1, maxOrder + 1),
        enabled: true,
        paymentId: input.paymentId,
        claimed: false,
      };

      const next = [...sponsors, entry];
      return {
        action: "write",
        contentBase64: Buffer.from(JSON.stringify(next, null, 2)).toString(
          "base64",
        ),
        message: `Add sponsor seat for ${input.name}`,
      };
    },
  );

  if (outcome.status === "committed") return "committed";
  if (outcome.status === "aborted") return outcome.result;
  return null;
}

export type ClaimPatch = {
  name?: string;
  url?: string;
  logo?: string;
};

export type ClaimResult =
  | "committed"
  | "not-found"
  | "already-claimed"
  | null;

export type ResolvedClaim =
  | { paymentId: string }
  | "not-found"
  | "already-claimed"
  | null;

/**
 * Picks the first candidate payment that has an unclaimed seat in the
 * generated file. Used by the claim route to turn "the email I paid with"
 * into a concrete payment id without exposing any payment data.
 */
export async function resolveClaimablePayment(
  candidates: string[],
): Promise<ResolvedClaim> {
  const file = await readSponsorsFile();
  if (!file) return null;

  for (const paymentId of candidates) {
    const entry = file.sponsors.find((s) => s.paymentId === paymentId);
    if (entry && !entry.claimed) return { paymentId };
  }

  const anyKnown = candidates.some((paymentId) =>
    file.sponsors.some((s) => s.paymentId === paymentId),
  );
  return anyKnown ? "already-claimed" : "not-found";
}

/** Patches a paid sponsor with the claim-form fields and commits. */
export async function commitSponsorClaim(
  paymentId: string,
  patch: ClaimPatch,
): Promise<ClaimResult> {
  const outcome = await putFileWithRetry<Exclude<ClaimResult, "committed">>(
    SPONSORS_JSON_PATH,
    ({ contentBase64 }) => {
      const sponsors = parseSponsorsContent(contentBase64);
      if (!sponsors) return { action: "abort", result: null };

      const entry = sponsors.find((s) => s.paymentId === paymentId);
      if (!entry) return { action: "abort", result: "not-found" };
      if (entry.claimed) return { action: "abort", result: "already-claimed" };

      const next = sponsors.map((s) =>
        s.paymentId === paymentId ? { ...s, ...patch, claimed: true } : s,
      );

      return {
        action: "write",
        contentBase64: Buffer.from(JSON.stringify(next, null, 2)).toString(
          "base64",
        ),
        message: `Claim sponsor seat for ${patch.name ?? entry.name}`,
      };
    },
  );

  if (outcome.status === "committed") return "committed";
  if (outcome.status === "aborted") return outcome.result;
  return null;
}

const LOGO_EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;

export function logoExtension(contentType: string): string | null {
  return LOGO_EXTENSIONS[contentType as keyof typeof LOGO_EXTENSIONS] ?? null;
}

export interface CommittedLogo {
  publicPath: string;
  repoPath: string;
  sha?: string;
}

/** Commits the uploaded logo to a request-unique path and returns its public src path and git metadata. */
export async function commitLogo(
  paymentId: string,
  bytes: Buffer,
  contentType: string,
): Promise<CommittedLogo | null> {
  if (!isValidPaymentId(paymentId)) return null;

  const ext = logoExtension(contentType);
  if (!ext) return null;

  const uploadId = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const filename = `${paymentId}-${uploadId}.${ext}`;
  const repoPath = `${LOGO_DIR}/${filename}`;
  const written = await putFile(
    repoPath,
    bytes.toString("base64"),
    undefined,
    `Add sponsor logo for ${paymentId}`,
  );

  if (!written.ok) return null;

  return {
    publicPath: `/sponsors/${filename}`,
    repoPath,
    sha: written.sha,
  };
}

/**
 * Best-effort cleanup of a newly committed request-unique logo when the
 * matching claim commit did not land. Because each upload writes to its own
 * path, deleting it cannot affect a concurrent winning claim's image.
 */
export async function deleteLogoIfOrphaned(
  logo: CommittedLogo,
  paymentId: string,
): Promise<void> {
  if (!isConfigured() || !logo.sha) return;

  try {
    const file = await readSponsorsFile();
    if (!file) return;

    const inUse = file.sponsors.some(
      (s) =>
        s.paymentId === paymentId &&
        s.claimed &&
        s.logo === logo.publicPath,
    );
    if (inUse) return;

    await githubFetch(logo.repoPath, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Remove orphaned sponsor logo for ${paymentId}`,
        sha: logo.sha,
        branch: BRANCH,
      }),
    });
  } catch {
    // Cleanup is best-effort; callers still return the claim failure response.
  }
}
