"use client";

import { cn } from "@/lib/utils";
import { previewFontClassName } from "@/lib/preview-fonts";
import { trackEvent } from "@/lib/analytics";
import { playCopySound } from "@/lib/copy-sound";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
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
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({
    preview: null,
    code: null,
  });
  const baseId = useId();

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

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % TABS.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = TABS.length - 1;
      }
      if (nextIndex === null) return;
      event.preventDefault();
      const nextTab = TABS[nextIndex];
      selectTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    },
    [selectTab],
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
      .catch(() => {
        setCopied(false);
      });
  }, [rawCode, componentId]);

  const tabId = (tab: Tab) => `${baseId}-tab-${tab}`;
  const panelId = (tab: Tab) => `${baseId}-panel-${tab}`;

  return (
    <div
      className={cn(
        "preview-box relative mx-6 mt-5 overflow-hidden rounded-2xl border bg-muted/20",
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
          {TABS.map((tab, index) => (
            <button
              key={tab}
              ref={(el) => {
                tabRefs.current[tab] = el;
              }}
              id={tabId(tab)}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              aria-controls={panelId(tab)}
              tabIndex={activeTab === tab ? 0 : -1}
              onClick={() => selectTab(tab)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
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
          id={panelId("preview")}
          role="tabpanel"
          aria-labelledby={tabId("preview")}
          data-active={activeTab === "preview"}
          className={cn(
            "preview-pane component-preview flex px-4 py-4 sm:px-6 sm:py-5",
            previewFontClassName,
          )}
        >
          <div className="m-auto flex w-full justify-center">{preview}</div>
        </div>

        <div
          id={panelId("code")}
          role="tabpanel"
          aria-labelledby={tabId("code")}
          data-active={activeTab === "code"}
          className="preview-pane preview-pane--code no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {codeMounted ? (
            <div className="overflow-x-auto px-3 py-3 font-mono text-[12.5px] leading-relaxed sm:px-4 no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ClientHighlightedCode raw={rawCode} lang="tsx" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
