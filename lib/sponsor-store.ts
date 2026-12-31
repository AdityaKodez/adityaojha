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

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function isValidPng(bytes: Uint8Array): boolean {
  if (
    bytes.length < 45 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return false;
  }

  // First chunk must be 13-byte IHDR with non-zero dimensions.
  if (
    readUint32BE(bytes, 8) !== 13 ||
    bytes[12] !== 0x49 ||
    bytes[13] !== 0x48 ||
    bytes[14] !== 0x44 ||
    bytes[15] !== 0x52
  ) {
    return false;
  }
  const width = readUint32BE(bytes, 16);
  const height = readUint32BE(bytes, 20);
  if (width === 0 || height === 0) return false;

  let offset = 8;
  let sawIdat = false;
  while (offset + 12 <= bytes.length) {
    const length = readUint32BE(bytes, offset);
    const nextOffset = offset + 12 + length;
    if (nextOffset > bytes.length) return false;

    const t0 = bytes[offset + 4];
    const t1 = bytes[offset + 5];
    const t2 = bytes[offset + 6];
    const t3 = bytes[offset + 7];

    if (t0 === 0x49 && t1 === 0x44 && t2 === 0x41 && t3 === 0x54) {
      sawIdat = true;
    } else if (t0 === 0x49 && t1 === 0x45 && t2 === 0x4e && t3 === 0x44) {
      return length === 0 && sawIdat;
    }

    offset = nextOffset;
  }

  return false;
}

function isValidJpeg(bytes: Uint8Array): boolean {
  if (bytes.length < 16 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return false;
  }

  let offset = 2;
  let hasSof = false;

  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) return false;
    while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
    if (offset >= bytes.length) return false;

    const marker = bytes[offset];
    offset += 1;

    if (marker === 0x00) return false;
    if (marker === 0xd9) return false;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;

    if (offset + 2 > bytes.length) return false;
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return false;

    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isSof) {
      if (segmentLength < 7) return false;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      if (width === 0 || height === 0) return false;
      hasSof = true;
    }

    offset += segmentLength;

    if (marker === 0xda) {
      if (!hasSof) return false;
      // Entropy-coded scan follows; locate EOI (FF D9) skipping stuffed FF 00.
      for (let i = offset; i + 1 < bytes.length; i += 1) {
        if (bytes[i] === 0xff) {
          if (bytes[i + 1] === 0x00) {
            i += 1;
            continue;
          }
          if (bytes[i + 1] === 0xd9) return true;
        }
      }
      return false;
    }
  }

  return false;
}

function isValidWebp(bytes: Uint8Array): boolean {
  if (
    bytes.length < 20 ||
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 ||
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x45 ||
    bytes[10] !== 0x42 ||
    bytes[11] !== 0x50
  ) {
    return false;
  }

  const riffSize = readUint32LE(bytes, 4);
  if (riffSize < 12 || 8 + riffSize > bytes.length) return false;

  // First chunk must be VP8 , VP8L, or VP8X and fit inside the RIFF payload.
  const isVp8Prefix =
    bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38;
  const fourth = bytes[15];
  if (!isVp8Prefix || (fourth !== 0x20 && fourth !== 0x4c && fourth !== 0x58)) {
    return false;
  }

  const chunkSize = readUint32LE(bytes, 16);
  return chunkSize > 0 && 20 + chunkSize <= 8 + riffSize;
}

function isValidGif(bytes: Uint8Array): boolean {
  if (
    bytes.length < 14 ||
    bytes[0] !== 0x47 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x38 ||
    (bytes[4] !== 0x37 && bytes[4] !== 0x39) ||
    bytes[5] !== 0x61
  ) {
    return false;
  }

  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  return width > 0 && height > 0 && bytes[bytes.length - 1] === 0x3b;
}

/** Validates image magic bytes and container structure without native parsers. */
export function detectImageContentType(
  bytes: Uint8Array,
): DetectedImageType | null {
  if (isValidPng(bytes)) return "image/png";
  if (isValidJpeg(bytes)) return "image/jpeg";
  if (isValidWebp(bytes)) return "image/webp";
  if (isValidGif(bytes)) return "image/gif";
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
      // GitHub rejects requests without one, and Workers does not add it.
      "User-Agent": "akoder.xyz",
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

    // Never treat a 200 response lacking string content/sha as a 404/empty file,
    // otherwise a malformed or oversized response could erase existing records.
    if (typeof body.content !== "string" || typeof body.sha !== "string") {
      return null;
    }

    return {
      contentBase64: body.content,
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
  const contentBase64 = bytes.toString("base64");
  const outcome = await putFileWithRetry(repoPath, () => ({
    action: "write",
    contentBase64,
    message: `Add sponsor logo for ${paymentId}`,
  }));

  if (outcome.status !== "committed") return null;

  return {
    publicPath: `/sponsors/${filename}`,
    repoPath,
    sha: outcome.sha,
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
