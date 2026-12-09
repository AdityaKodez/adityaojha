// Server-only reader for the registry catalog at the project root.
//
// Reads file metadata and an 18-line collapsed preview from disk at request
// or build time; full multi-file source loads lazily on the client from the
// built `public/r/<id>.json` artifact (keep it synced via `npm run registry:build`).

import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { highlightCode } from "@/lib/markdown/highlight";

type RegistryFileEntry = {
  path: string;
  target?: string;
  type?: string;
};

type RegistryItem = {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files?: RegistryFileEntry[];
  meta?: { source?: string };
};

type RegistryCatalog = {
  items?: RegistryItem[];
};

export type RegistryManualFile = {
  /** Destination path in a consumer project, shown as the block header. */
  path: string;
  /** Language identifier for highlighting. */
  lang: string;
  /** Total line count of the source file. */
  lineCount: number;
  /** Shiki-highlighted HTML for the collapsed preview (primary file only). */
  previewHtml?: string;
  /** Inline raw source only when the file is short enough not to bloat SSR HTML. */
  raw?: string;
};

export type RegistryManualSource = {
  dependencies: string[];
  registryDependencies: string[];
  files: RegistryManualFile[];
  assets: string[];
};

const CODE_LANGS: Record<string, string> = {
  ".tsx": "tsx",
  ".ts": "ts",
  ".jsx": "jsx",
  ".js": "js",
  ".css": "css",
  ".json": "json",
};

const PREVIEW_LINE_LIMIT = 18;
const INLINE_SHORT_FILE_LINES = 24;

// The catalog is cached for the life of the process in production only. In dev
// every call re-reads it, because the module-level cache would otherwise pin a
// registry.json from before the server started and no HMR event clears it.
let catalogPromise: Promise<RegistryCatalog> | null = null;
const cacheCatalog = process.env.NODE_ENV === "production";

function readCatalog(): Promise<RegistryCatalog> {
  if (catalogPromise) return catalogPromise;

  const request = readFile(
    path.join(/*turbopackIgnore: true*/ process.cwd(), "registry.json"),
    "utf8",
  ).then((raw) => JSON.parse(raw) as RegistryCatalog);

  if (cacheCatalog) catalogPromise = request;
  return request;
}

function splitEntries(entries: RegistryFileEntry[]) {
  const assets: string[] = [];
  const codeEntries: Array<{ entry: RegistryFileEntry; lang: string }> = [];

  for (const entry of entries) {
    const lang = CODE_LANGS[path.extname(entry.path).toLowerCase()];
    if (lang) {
      codeEntries.push({ entry, lang });
    } else {
      assets.push(entry.target ?? entry.path);
    }
  }

  return { assets, codeEntries };
}

/**
 * Lightweight manual-install metadata for SSR.
 *
 * Highlights only a collapsed preview of the primary file so full multi-file
 * source code is never duplicated across SSR DOM and RSC flight payloads. The
 * client fetches full source on demand from the static `/r/<id>.json` asset.
 */
export async function getRegistryManualSource(
  id: string,
): Promise<RegistryManualSource | null> {
  const catalog = await readCatalog();
  const item = catalog.items?.find((entry) => entry.name === id);
  if (!item) return null;

  const { assets, codeEntries } = splitEntries(item.files ?? []);

  const files = await Promise.all(
    codeEntries.map(async ({ entry, lang }, index) => {
      const raw = (
        await readFile(
          path.join(/*turbopackIgnore: true*/ process.cwd(), entry.path),
          "utf8",
        )
      ).replace(/\r\n/g, "\n");
      const lines = raw.trimEnd().split("\n");
      const lineCount = lines.length;
      const filePath = entry.target ?? entry.path;

      if (index === 0) {
        const isShort = lineCount <= INLINE_SHORT_FILE_LINES;
        const previewSnippet = isShort
          ? raw
          : lines.slice(0, PREVIEW_LINE_LIMIT).join("\n");
        const previewHtml = await highlightCode(previewSnippet, lang);
        return {
          path: filePath,
          lang,
          lineCount,
          previewHtml,
          ...(isShort ? { raw } : {}),
        } satisfies RegistryManualFile;
      }

      return {
        path: filePath,
        lang,
        lineCount,
      } satisfies RegistryManualFile;
    }),
  );

  return {
    dependencies: item.dependencies ?? [],
    registryDependencies: item.registryDependencies ?? [],
    files,
    assets,
  };
}

/** GitHub URL of a registry item's source file, or null when the id is not published. */
export async function getRegistrySourceUrl(id: string): Promise<string | null> {
  const catalog = await readCatalog();
  return catalog.items?.find((entry) => entry.name === id)?.meta?.source ?? null;
}
