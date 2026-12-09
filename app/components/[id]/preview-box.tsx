"use client";

import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { playCopySound } from "@/lib/copy-sound";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CopyStatusIcon } from "@/components/showcase/copy-status-icon";
import { ClientHighlightedCode } from "@/components/showcase/source-code-block";

type Tab = "preview" | "code";

const TABS = ["preview", "code"] as const;

const TAB_LABELS: Record<Tab, string> = {
  preview: "Preview",
  code: "Code",
};

export type PreviewBoxProps = {
  preview: ReactNode;
  /** Optional pre-rendered syntax-highlighted HTML for the Code tab. */
  codeHtml?: string;
  /** Raw source string for clipboard copy and lazy client highlighting. */
  rawCode: string;
  /** Optional title shown above the box (only used for accessibility). */
  ariaLabel?: string;
  /** Component identifier for analytics attribution. */
  componentId?: string;
  className?: string;
};

export function PreviewBox({
  preview,
  codeHtml,
  rawCode,
  ariaLabel,
  componentId = "unknown",
  className,
}: PreviewBoxProps) {
  const [activeTab, setActiveTab] = useState<Tab>("preview");
  const [copied, setCopied] = useState(false);

  // The highlighted markup is only useful on demand, so it isn't tokenized or
  // mounted until the Code tab is first opened.
  const [codeMounted, setCodeMounted] = useState(false);
  const copyResetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyResetTimer.current), []);

  const selectTab = useCallback(
    (tab: Tab) => {
      setActiveTab(tab);
      if (tab === "code") setCodeMounted(true);
      trackEvent("component_tab_switched", {
        component_id: componentId,
        tab,
      });
    },
    [componentId],
  );

  const handleCopy = useCallback(() => {
    if (typeof navigator === "undefined") return;
    navigator.clipboard
      .writeText(rawCode)
      .then(() => {
        playCopySound();
        setCopied(true);
        trackEvent("component_demo_source_copied", {
          component_id: componentId,
        });
        window.clearTimeout(copyResetTimer.current);
        copyResetTimer.current = window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  }, [rawCode, componentId]);

  return (
    <div
      className={cn(
        "relative mx-6 mt-5 overflow-hidden rounded-2xl border bg-muted/20",
        className,
      )}
      role="region"
      aria-label={ariaLabel}
    >
      {/* Top bar: subtle blueprint hatch behind the tabs */}
      <div className="relative flex items-center justify-between px-3 py-2">
        <div
          aria-hidden="true"
          className="blueprint-bg pointer-events-none absolute inset-0 opacity-40"
        />

        {/* Tabs: underline style */}
        <div
          role="tablist"
          aria-label="Preview mode"
          className="relative z-10 flex items-center gap-1"
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => selectTab(tab)}
              className={cn(
                "relative px-3 py-1.5 text-xs font-medium transition-colors",
                activeTab === tab
                  ? "text-foreground after:absolute after:inset-x-1.5 after:bottom-0 after:h-[1.5px] after:rounded-full after:bg-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>

        {/* Right icons */}
        <div className="relative z-10 flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy source to clipboard"
                className="flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
              >
                <CopyStatusIcon status={copied ? "copied" : "idle"} />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{copied ? "Copied!" : "Copy source"}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Stage: one surface, one edge. Inset 4px inside the frame so its
          radius stays concentric with the frame's (16px frame, 12px stage). */}
      <div className="preview-body relative mx-1 mb-1 overflow-hidden rounded-xl border bg-background shadow-xs">
        <div
          data-active={activeTab === "preview"}
          className="preview-pane flex px-4 py-4 sm:px-6 sm:py-5"
        >
          <div className="m-auto flex w-full justify-center">{preview}</div>
        </div>

        <div
          data-active={activeTab === "code"}
          className="preview-pane preview-pane--code no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {codeMounted ? (
            codeHtml ? (
              <div
                className="px-3 py-3 font-mono text-[12.5px] leading-relaxed sm:px-4 no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                dangerouslySetInnerHTML={{ __html: codeHtml }}
              />
            ) : (
              <div className="overflow-x-auto px-3 py-3 font-mono text-[12.5px] leading-relaxed sm:px-4 no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <ClientHighlightedCode raw={rawCode} lang="tsx" />
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
