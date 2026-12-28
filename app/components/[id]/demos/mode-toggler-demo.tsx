"use client";

import {
  ModeToggler,
  type ModeTogglerProps,
} from "@/components/ui/mode-toggler";

export function ModeTogglerDemo({
  audioSrc,
  audioDelay = 200,
  className,
}: Partial<ModeTogglerProps> = {}) {
  return (
    <div className="flex flex-col items-center justify-center gap-6">
      <ModeToggler
        audioSrc={audioSrc}
        audioDelay={audioDelay}
        className={className}
      />
      <span className="font-mono text-xs text-muted-foreground">
        {audioSrc ? "Click to toggle with sound" : "Click to toggle"}
      </span>
    </div>
  );
}
