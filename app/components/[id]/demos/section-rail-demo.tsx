"use client";

import { useEffect, useMemo, useRef } from "react";
import ReactMarkdown from "react-markdown";

import {
  SectionRail,
  type RailItem,
  type SectionRailProps,
} from "@/components/section-rail";

const sections = [
  {
    id: "rail-demo-overview",
    label: "Overview",
    cardTitle: "A calmer table of contents",
    cardDescription: "Quiet edge navigation that expands as you hover or scroll.",
    markdown: `## A calmer table of contents

Long-form pages should stay readable without making navigation feel heavy. The rail turns the document outline into a quiet waveform at the edge of the page.

- hover a mark to reveal its label
- select one to jump to that section
- scroll to watch the active mark travel`,
  },
  {
    id: "rail-demo-structure",
    label: "Structure",
    cardTitle: "Heading outline",
    cardDescription: "Each mark binds to a matching section id in the document.",
    markdown: `## Structure

Each rail item points to an element with the same \`id\`. The content can come from Markdown, MDX, a CMS, or ordinary React components.

> Keep section IDs unique when more than one document appears on a page.`,
  },
  {
    id: "rail-demo-behavior",
    label: "Behavior",
    cardTitle: "Scroll tracking",
    cardDescription: "Intersection observer picks the section nearest the reading band.",
    markdown: `## Scroll behavior

An intersection observer follows the section nearest the reading band. Selecting a mark scrolls smoothly, while **reduced motion preferences** switch the jump to instant scrolling.

The contained variant can track an overflow panel like this preview instead of the browser viewport.`,
  },
  {
    id: "rail-demo-finish",
    label: "Finish",
    cardTitle: "Ready to publish",
    cardDescription: "Works for full-page articles or embedded overflow panels.",
    markdown: `## Ready to publish

Use the default viewport variant for articles and documentation pages. Use \`variant="contained"\` with a \`scrollRootRef\` for dialogs, side panels, and component previews.

That is the whole pattern: stable IDs, useful labels, and content worth navigating.`,
  },
] as const;

export type SectionRailDemoProps = Pick<SectionRailProps, "activeId"> & {
  sectionCount?: number;
  richCards?: boolean;
};

export function SectionRailDemo({
  activeId,
  sectionCount = 4,
  richCards = false,
}: SectionRailDemoProps = {}) {
  const scrollRootRef = useRef<HTMLDivElement>(null);

  const visibleSections = useMemo(
    () => sections.slice(0, Math.max(2, Math.min(sections.length, sectionCount))),
    [sectionCount],
  );

  const railItems: RailItem[] = useMemo(
    () =>
      visibleSections.map(({ id, label, cardTitle, cardDescription }) =>
        richCards
          ? {
              id,
              label,
              card: { title: cardTitle, description: cardDescription },
            }
          : { id, label },
      ),
    [visibleSections, richCards],
  );

  const resolvedActiveId =
    activeId && visibleSections.some((section) => section.id === activeId)
      ? activeId
      : undefined;

  useEffect(() => {
    if (!resolvedActiveId) return;
    const scrollRoot = scrollRootRef.current;
    const target = document.getElementById(resolvedActiveId);
    if (!scrollRoot || !target || !scrollRoot.contains(target)) return;
    const rootRect = scrollRoot.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    scrollRoot.scrollTo({
      top: scrollRoot.scrollTop + targetRect.top - rootRect.top,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [resolvedActiveId]);

  return (
    <>
      <SectionRail
        items={railItems}
        activeId={resolvedActiveId}
        variant="contained"
        scrollRootRef={scrollRootRef}
        className="left-3"
      />
      <div
        ref={scrollRootRef}
        className="h-[360px] overflow-y-auto scroll-smooth pl-24 pr-7"
      >
        {visibleSections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="flex min-h-[310px] scroll-mt-0 items-center border-b border-dashed py-12 last:min-h-[360px] last:border-b-0"
          >
            <div className="prose max-w-none text-sm">
              <ReactMarkdown>{section.markdown}</ReactMarkdown>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
