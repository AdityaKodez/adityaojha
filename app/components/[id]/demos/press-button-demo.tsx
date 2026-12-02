"use client";

import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { PressButton, type PressButtonProps } from "@/components/ui/press-button";

type DemoProps = Partial<PressButtonProps>;

export function PressButtonDemo({ state = "idle", size, ...props }: DemoProps = {}) {
  const [phase, setPhase] = useState<NonNullable<PressButtonProps["state"]>>("idle");
  const visibleState = state === "idle" ? phase : state;
  const iconOnly = size === "icon";

  useEffect(() => {
    if (phase === "idle") return;
    const timer = phase === "loading"
      ? window.setTimeout(() => setPhase("success"), 1250)
      : window.setTimeout(() => setPhase("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  return (
    <div className="flex min-h-28 w-full items-center justify-center">
      <PressButton
        {...props}
        size={size}
        state={visibleState}
        aria-label={iconOnly ? (visibleState === "success" ? "Saved" : "Save") : undefined}
        onClick={() => { if (state === "idle") setPhase("loading"); }}
      >
        {iconOnly ? <Bookmark aria-hidden="true" /> : "Save"}
      </PressButton>
      <span role="status" className="sr-only">
        {visibleState === "loading" ? "Saving" : visibleState === "success" ? "Saved" : ""}
      </span>
    </div>
  );
}
