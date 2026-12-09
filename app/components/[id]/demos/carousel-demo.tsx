"use client";

import { useMemo } from "react";
import {
  Carousel,
  type CarouselItem,
  type CarouselProps,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Clock3,
  FileText,
  Gauge,
  MessageSquareText,
} from "lucide-react";

const RELEASE_UPDATES: CarouselItem[] = [
  {
    id: "release-checklist",
    title: "Release checklist",
    description:
      "Keep the final handoff focused on the few checks that prevent avoidable regressions.",
    content: (
      <div className="w-full overflow-hidden rounded-md border bg-card">
        <div className="flex items-center justify-between border-b border-dashed px-4 py-3">
          <div>
            <p className="text-sm font-medium">v2.4 launch</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Ready for the production window
            </p>
          </div>
          <span className="rounded-sm bg-emerald-500/10 px-2 py-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
            3 of 3 clear
          </span>
        </div>
        <ul className="divide-y divide-dashed px-4">
          {[
            "Database migration reviewed",
            "Error states verified on mobile",
            "Release notes shared with support",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2 py-3 text-xs">
              <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    id: "handoff-brief",
    title: "Team handoff",
    description:
      "Package context, ownership, and the next action inside one reviewable surface.",
    content: (
      <div className="w-full overflow-hidden rounded-md border bg-card">
        <div className="flex items-center justify-between border-b border-dashed px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium">Design QA brief</span>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">
            UPDATED 12M AGO
          </span>
        </div>
        <div className="space-y-3 p-4 text-xs leading-relaxed text-muted-foreground">
          <p>
            Navigation spacing is locked for desktop and tablet. Remaining
            feedback is isolated to keyboard focus visibility in compact tables.
          </p>
          <div className="flex items-center justify-between rounded-sm bg-muted/40 px-3 py-2">
            <span className="font-mono text-[10px] text-muted-foreground">
              OWNER
            </span>
            <span className="rounded-sm bg-background px-2 py-1 text-xs text-foreground">
              Maya
            </span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "customer-signal",
    title: "Customer signal",
    description:
      "Use a slide to isolate the one finding worth carrying into the next planning cycle.",
    content: (
      <div className="w-full rounded-md border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-primary">
            <MessageSquareText className="size-3.5" />
            Interview note #18
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
            <Clock3 className="size-3" />
            6 min read
          </div>
        </div>
        <blockquote className="mt-4 text-sm leading-relaxed">
          “I do not need more dashboards. I need to know what deserves attention
          before the day gets away from me.”
        </blockquote>
        <p className="mt-3 text-xs text-muted-foreground">
          Next action: test a priority digest before adding another reporting
          view.
        </p>
      </div>
    ),
  },
  {
    id: "latency-budget",
    title: "Performance budget",
    description:
      "Track core response thresholds alongside each milestone before rollout.",
    content: (
      <div className="w-full overflow-hidden rounded-md border bg-card">
        <div className="flex items-center justify-between border-b border-dashed px-4 py-3">
          <div className="flex items-center gap-2">
            <Gauge className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium">P95 latency</span>
          </div>
          <span className="rounded-sm bg-emerald-500/10 px-2 py-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
            Within budget
          </span>
        </div>
        <div className="grid grid-cols-2 divide-x divide-dashed px-4 py-3 text-xs">
          <div className="pr-3">
            <p className="font-mono text-[10px] text-muted-foreground">
              EDGE TTFB
            </p>
            <p className="mt-1 text-base font-medium tabular-nums">48 ms</p>
          </div>
          <div className="pl-3">
            <p className="font-mono text-[10px] text-muted-foreground">
              API P95
            </p>
            <p className="mt-1 text-base font-medium tabular-nums">142 ms</p>
          </div>
        </div>
      </div>
    ),
  },
];

export type CarouselDemoProps = Pick<CarouselProps, "ariaLabel" | "className"> & {
  slideCount?: number;
  showDescriptions?: boolean;
};

export function CarouselDemo({
  ariaLabel = "Product operations carousel",
  className = "max-w-xl",
  slideCount = 3,
  showDescriptions = true,
}: CarouselDemoProps = {}) {
  const clampedCount = Math.max(
    2,
    Math.min(RELEASE_UPDATES.length, slideCount),
  );

  const items = useMemo(
    () =>
      RELEASE_UPDATES.slice(0, clampedCount).map((item) =>
        showDescriptions ? item : { ...item, description: undefined },
      ),
    [clampedCount, showDescriptions],
  );

  return (
    <div className={cn("w-full", className)}>
      <Carousel key={clampedCount} items={items} ariaLabel={ariaLabel} />
    </div>
  );
}
