"use client";

import { ChevronDown } from "@/components/shared/site-icons";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { SiReact } from "react-icons/si";

import {
  highlightCode as tokenizeCode,
  type CodeLanguage,
  type TokenType,
} from "@/components/ui/code-block-highlight";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { trackEvent } from "@/lib/analytics";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";
import { CopyStatusIcon } from "@/components/showcase/copy-status-icon";
import styles from "./source-code-block.module.css";

export type SourceCodeFile = {
  /** Destination path in a consumer project, shown as the block header. */
  path: string;
  /** Language identifier for client-side syntax highlighting. */
  lang?: string;
  /** Total line count of the source file. */
  lineCount?: number;
  /** Pre-rendered Shiki markup for the collapsed preview (primary file). */
  previewHtml?: string;
  /** Optional full pre-rendered HTML if supplied directly. */
  html?: string;
  /** Optional raw source if supplied inline (short files). */
  raw?: string;
};

export type SourceCodeBlockProps = {
  files: SourceCodeFile[];
  /** Component identifier for analytics attribution and lazy source loading. */
  componentId?: string;
  className?: string;
};

type RegistryJsonFile = {
  path?: string;
  target?: string;
  content?: string;
};

type RegistryJsonPayload = {
  files?: RegistryJsonFile[];
};

const SUPPORTED_LANGS = new Set<CodeLanguage>([
  "tsx",
  "jsx",
  "ts",
  "js",
  "bash",
  "json",
  "html",
  "css",
]);

const TOKEN_CLASS: Partial<Record<TokenType, string>> = {
  keyword: styles.keyword,
  string: styles.string,
  comment: styles.comment,
  number: styles.number,
  tag: styles.tag,
  component: styles.component,
  attr: styles.attr,
  fn: styles.fn,
  punct: styles.punct,
  flag: styles.flag,
  property: styles.property,
};

const sourcePromiseCache = new Map<string, Promise<Map<string, string>>>();
const sourceResolvedCache = new Map<string, Map<string, string>>();

function fetchRegistrySources(componentId: string): Promise<Map<string, string>> {
  const existing = sourcePromiseCache.get(componentId);
  if (existing) return existing;

  const request = fetch(`/r/${encodeURIComponent(componentId)}.json`)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Registry source returned ${response.status}`);
      }
      return response.json() as Promise<RegistryJsonPayload>;
    })
    .then((payload) => {
      const map = new Map<string, string>();
      for (const file of payload.files ?? []) {
        if (typeof file.content !== "string") continue;
        if (file.target) map.set(file.target, file.content);
        if (file.path) map.set(file.path, file.content);
      }
      sourceResolvedCache.set(componentId, map);
      return map;
    })
    .catch((error) => {
      sourcePromiseCache.delete(componentId);
      throw error;
    });

  sourcePromiseCache.set(componentId, request);
  return request;
}

function resolveLanguage(file: SourceCodeFile): CodeLanguage {
  if (file.lang && SUPPORTED_LANGS.has(file.lang as CodeLanguage)) {
    return file.lang as CodeLanguage;
  }
  const ext = file.path.split(".").pop()?.toLowerCase();
  if (ext && SUPPORTED_LANGS.has(ext as CodeLanguage)) {
    return ext as CodeLanguage;
  }
  return "tsx";
}

function fileName(filePath: string) {
  return filePath.split("/").pop() ?? filePath;
}

function isReactFile(filePath: string) {
  return /\.(jsx|tsx)$/i.test(filePath);
}

function ReactFileIcon({ filePath }: { filePath: string }) {
  if (!isReactFile(filePath)) return null;

  return (
    <SiReact
      aria-hidden="true"
      className="size-3 shrink-0 text-[#61dafb]"
    />
  );
}

export function ClientHighlightedCode({
  raw,
  lang,
}: {
  raw: string;
  lang: CodeLanguage;
}) {
  const tokens = useMemo(() => tokenizeCode(raw, lang), [raw, lang]);

  return (
    <pre className={styles.pre}>
      <code className={styles.code}>
        {tokens.map((token, index) => {
          const cls = TOKEN_CLASS[token.type];
          return cls ? (
            <span key={index} className={cls}>
              {token.value}
            </span>
          ) : (
            token.value
          );
        })}
      </code>
    </pre>
  );
}

function SourceFileTabs({
  files,
  activeIndex,
  onSelect,
}: {
  files: SourceCodeFile[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  if (files.length <= 1) return null;

  return (
    <div className="flex w-fit flex-wrap items-center gap-1 rounded-t-lg border bg-background">
      {files.map((file, index) => (
        <button
          key={file.path}
          type="button"
          onClick={() => onSelect(index)}
          aria-pressed={index === activeIndex}
          className={cn(
            "relative flex items-center gap-1.5 rounded-t-lg px-2 py-1 text-[10px] tracking-wider micro-transition",
            index === activeIndex
              ? "bg-background text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <ReactFileIcon filePath={file.path} />
          {fileName(file.path)}
        </button>
      ))}
    </div>
  );
}

function SourceCodeViewport({
  active,
  activeRaw,
  needsFullSource,
  loading,
  loadError,
  onRetry,
}: {
  active: SourceCodeFile;
  activeRaw: string | undefined;
  needsFullSource: boolean;
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
}) {
  const staticHtml = active.html ?? active.previewHtml;

  if (!needsFullSource && staticHtml) {
    return <div dangerouslySetInnerHTML={{ __html: staticHtml }} />;
  }
  if (active.html) {
    return <div dangerouslySetInnerHTML={{ __html: active.html }} />;
  }
  if (activeRaw !== undefined) {
    return (
      <ClientHighlightedCode raw={activeRaw} lang={resolveLanguage(active)} />
    );
  }
  if (loadError) {
    return (
      <div className="flex items-center justify-between gap-3 py-4 text-xs text-muted-foreground">
        <span>Could not load full source.</span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-sm border px-2 py-1 text-foreground transition-colors hover:bg-muted/40"
        >
          Retry
        </button>
      </div>
    );
  }
  return (
    <p className="py-4 text-xs text-muted-foreground">
      {loading ? "Loading source..." : "Preparing source..."}
    </p>
  );
}

function useRegistrySources(
  componentId: string,
  containerRef: React.RefObject<HTMLDivElement | null>,
) {
  const [loadedMap, setLoadedMap] = useState<Map<string, string> | null>(
    () => sourceResolvedCache.get(componentId) ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const prefetch = useCallback(() => {
    if (componentId === "unknown" || sourceResolvedCache.has(componentId)) {
      return;
    }
    void fetchRegistrySources(componentId)
      .then((map) => setLoadedMap(map))
      .catch(() => {});
  }, [componentId]);

  const ensureSources = useCallback(async () => {
    if (componentId === "unknown") return null;
    const cached = sourceResolvedCache.get(componentId);
    if (cached) {
      setLoadedMap(cached);
      setLoadError(false);
      return cached;
    }
    setLoading(true);
    setLoadError(false);
    try {
      const map = await fetchRegistrySources(componentId);
      setLoadedMap(map);
      return map;
    } catch {
      setLoadError(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, [componentId]);

  useEffect(() => {
    const node = containerRef.current;
    if (
      !node ||
      componentId === "unknown" ||
      sourceResolvedCache.has(componentId) ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          prefetch();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [componentId, containerRef, prefetch]);

  return { loadedMap, loading, loadError, prefetch, ensureSources };
}

/**
 * The full source of a registry item, ready to paste.
 *
 * Initial SSR renders only a clipped preview of the primary file so full
 * multi-file source code never bloats page HTML. Full source is prefetched
 * from the static `/r/<id>.json` registry artifact on viewport approach or
 * interaction, keeping copy and expansion immediate.
 */
export function SourceCodeBlock({
  files,
  componentId = "unknown",
  className,
}: SourceCodeBlockProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { status, copy, copyAsync } = useCopy();
  const regionId = useId();
  const { loadedMap, loading, loadError, prefetch, ensureSources } =
    useRegistrySources(componentId, containerRef);

  const active = files[activeIndex];
  if (!active) return null;

  const activeRaw =
    active.raw ??
    loadedMap?.get(active.path) ??
    sourceResolvedCache.get(componentId)?.get(active.path);

  const lineCount =
    active.lineCount ??
    (activeRaw ? activeRaw.trimEnd().split("\n").length : 0);
  const isLong = lineCount > 24;
  const needsFullSource = expanded || activeIndex > 0 || !active.previewHtml;

  const selectFile = (index: number) => {
    setActiveIndex(index);
    setExpanded(false);
    if (index > 0 && !files[index]?.raw && !loadedMap) {
      void ensureSources();
    }
  };

  const handleCopy = () => {
    trackEvent("component_source_copied", {
      component_id: componentId,
      file: active.path,
    });
    if (activeRaw !== undefined) {
      void copy(activeRaw);
      return;
    }
    const targetPath = active.path;
    void copyAsync(async () => {
      const map = await ensureSources();
      const text = map?.get(targetPath);
      if (text === undefined) {
        throw new Error("Source file unavailable");
      }
      return text;
    });
  };

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next) {
      trackEvent("component_source_expanded", {
        component_id: componentId,
        file: active.path,
      });
      if (activeRaw === undefined && !active.html) {
        void ensureSources();
      }
    }
  };

  const copyTooltip =
    status === "copied"
      ? "Copied!"
      : status === "error"
        ? "Copy failed"
        : "Copy file";

  return (
    <div
      ref={containerRef}
      className={cn("relative", className)}
      onPointerEnter={prefetch}
      onFocusCapture={prefetch}
    >
      <SourceFileTabs
        files={files}
        activeIndex={activeIndex}
        onSelect={selectFile}
      />

      <div
        className={cn(
          "relative border p-0.5 bg-muted/30",
          files.length > 1
            ? "rounded-tl-none rounded-b-lg rounded-r-lg"
            : "rounded-lg",
        )}
      >
        <div className="relative overflow-hidden rounded-md border bg-muted/30">
          <div className="relative flex items-center gap-3 px-3 py-2 sm:px-4 mb-1">
            <span className="flex min-w-0 flex-1 items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <ReactFileIcon filePath={active.path} />
              <span className="truncate">{active.path}</span>
            </span>
            <span className="shrink-0 text-[8px] text-muted-foreground/60">
              {lineCount} lines
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy file to clipboard"
                  className="flex size-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground micro-transition hover:bg-muted/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <CopyStatusIcon status={status} />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{copyTooltip}</p>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="relative rounded-t-lg bg-background">
            <div
              id={regionId}
              className={cn(
                "no-scrollbar overflow-x-auto px-3 pb-3 pt-2 font-mono text-[12.5px] leading-relaxed sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                isLong && !expanded && "max-h-72 overflow-y-hidden",
                isLong && expanded && "max-h-[36rem] overflow-y-auto",
              )}
            >
              <SourceCodeViewport
                active={active}
                activeRaw={activeRaw}
                needsFullSource={needsFullSource}
                loading={loading}
                loadError={loadError}
                onRetry={() => void ensureSources()}
              />
            </div>

            {isLong && !expanded && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-background via-background/85 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 backdrop-blur-[2px] [mask-image:linear-gradient(to_top,black,transparent)]"
                />
              </>
            )}
          </div>

          {isLong && (
            <div className="relative flex justify-center border-dashed bg-background">
              <button
                type="button"
                onClick={toggle}
                aria-expanded={expanded}
                aria-controls={regionId}
                className="flex items-center gap-1.5 px-3 py-2 text-[10px] tracking-wider text-muted-foreground micro-transition hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {expanded ? "Show less" : "Show all"}
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-3 transition-transform duration-200 motion-reduce:transition-none",
                    expanded && "rotate-180",
                  )}
                />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
