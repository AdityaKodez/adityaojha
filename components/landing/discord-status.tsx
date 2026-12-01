"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

export function PresenceSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse items-center gap-2.5"
    >
      <div className="size-7 shrink-0 rounded-md bg-muted" />
      <div className="flex-1 space-y-1.5">
        <div className="h-2 w-20 rounded bg-muted" />
        <div className="h-2.5 w-32 rounded bg-muted" />
      </div>
    </div>
  );
}

const PresenceCard = dynamic(
  () =>
    import("@/components/landing/discord-presence-card").then(
      (mod) => mod.PresenceCard,
    ),
  { ssr: false, loading: () => <PresenceSkeleton /> },
);

/* The footer is the last thing on the page, so polling Lanyard from first
   paint wastes requests and JS for visitors who never scroll that far. The
   query and card chunk only mount once the card is about to enter the viewport. */
export function DiscordStatus() {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  /* Polls stay active only while the card sits near the viewport; the card
     itself stays mounted so the cached presence never flashes a skeleton. */
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => {
        setMounted(true);
        setNearViewport(true);
      });
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        setNearViewport(isVisible);
        if (isVisible) {
          setMounted(true);
        }
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref}>
      {mounted ? (
        <PresenceCard poll={nearViewport} />
      ) : (
        <PresenceSkeleton />
      )}
    </div>
  );
}

export default DiscordStatus;
