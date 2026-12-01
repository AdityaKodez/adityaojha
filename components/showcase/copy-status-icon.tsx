"use client";

import type { ReactNode } from "react";
import { Copy, X } from "@/components/shared/site-icons";
import type { CopyStatus } from "@/lib/use-copy";
import { cn } from "@/lib/utils";

/**
 * Clipboard feedback for the icon-only copy buttons.
 *
 * The status change morphs instead of snapping: the outgoing glyph fades and
 * shrinks away while the incoming one pops in with a spring-like curve, and
 * the check draws itself on. Only transform, opacity, and stroke-dashoffset
 * animate, so the swap never touches layout. Reduced motion drops to an
 * instant swap.
 */
export function CopyStatusIcon({
  status,
  className,
  idleIcon,
}: {
  status: CopyStatus;
  /** Extra classes for the glyph box. Size defaults to the shared icon size. */
  className?: string;
  /** Glyph shown while idle. Defaults to the copy icon. */
  idleIcon?: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-flex size-3.5 shrink-0", className)}
    >
      <span
        className={cn(
          "absolute inset-0 inline-flex items-center justify-center motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
          status === "idle"
            ? "opacity-100 scale-100 rotate-0"
            : "pointer-events-none opacity-0 scale-70",
        )}
      >
        {idleIcon ?? <Copy className="size-full" />}
      </span>
      <span
        className={cn(
          "absolute inset-0 inline-flex items-center justify-center text-green-500 motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
          status === "copied"
            ? "opacity-100 scale-100 rotate-0"
            : "pointer-events-none opacity-0 scale-50 -rotate-12",
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-full"
        >
          <path
            d="M5 14L8.5 17.5L19 6.5"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={status === "copied" ? 0 : 1}
            className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-250 motion-safe:delay-50 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
        </svg>
      </span>
      <span
        className={cn(
          "absolute inset-0 inline-flex items-center justify-center text-destructive motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
          status === "error"
            ? "opacity-100 scale-100 rotate-0"
            : "pointer-events-none opacity-0 scale-50 -rotate-12",
        )}
      >
        <X className="size-full" />
      </span>
    </span>
  );
}
