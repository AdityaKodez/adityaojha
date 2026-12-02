"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { SectionRailProps } from "@/components/section-rail";
import { trackEvent } from "@/lib/analytics";

const SectionRail = dynamic(
  () => import("@/components/section-rail").then((mod) => mod.SectionRail),
  { ssr: false },
);

const LG_QUERY = "(min-width: 64rem)";

function subscribeLg(callback: () => void) {
  const mql = window.matchMedia(LG_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

const getLgSnapshot = () => window.matchMedia(LG_QUERY).matches;
const getLgServerSnapshot = () => false;

export function HomeSectionRail(props: SectionRailProps) {
  const isLg = useSyncExternalStore(
    subscribeLg,
    getLgSnapshot,
    getLgServerSnapshot,
  );

  // Only load SectionRail (and its motion/react chunk) on lg+ desktop viewports
  // where the fixed viewport rail is actually visible.
  if ((props.variant ?? "viewport") === "viewport" && !isLg) {
    return null;
  }

  return (
    <SectionRail
      {...props}
      onSectionClick={(targetId, currentId) => {
        trackEvent("section_rail_clicked", {
          target_section_id: targetId,
          current_section_id: currentId,
        });
      }}
    />
  );
}
