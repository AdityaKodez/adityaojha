"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { playCopySound, useCopySoundSrc } from "@/lib/site-sounds";

/**
 * One chunk per demo. These used to be static imports, which meant every
 * detail page and the card-view catalog downloaded all of them, so viewing
 * "mode-toggler" also pulled in matter-js, cmdk, react-markdown and every
 * other demo's dependency graph.
 *
 * Server rendering stays on for standard UI demos via `demoChunk`, moving
 * their JavaScript into separate chunks while keeping the loading fallback.
 * Heavy procedural SVG/grid demos use `clientDemoChunk` (`ssr: false`) so
 * they do not inflate SSR HTML.
 */
const DEMOS: Record<string, ComponentType<Record<string, unknown>>> = {
  "code-block": demoChunk(() =>
    import("@/app/components/[id]/demos/code-block-demo").then(
      (m) => m.CodeBlockDemo,
    ),
  ),
  "press-button": demoChunk(() =>
    import("@/app/components/[id]/demos/press-button-demo").then(
      (m) => m.PressButtonDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "usage-card": demoChunk(() =>
    import("@/app/components/[id]/demos/usage-card-demo").then(
      (m) => m.UsageCardDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  bookshelf: demoChunk(() =>
    import("@/app/components/[id]/demos/bookshelf-demo").then(
      (m) => m.BookshelfDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "fluid-testimonial-card": demoChunk(() =>
    import("@/app/components/[id]/demos/fluid-testimonial-card-demo").then(
      (m) => m.FluidTestimonialCardDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "emoji-reactions": demoChunk(() =>
    import("@/app/components/[id]/demos/emoji-reactions-demo").then(
      (m) => m.EmojiReactionsDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  // Motion sets different button attributes when the browser prefers reduced motion.
  "todo-list": clientDemoChunk(() =>
    import("@/app/components/[id]/demos/todo-list-demo").then(
      (m) => m.TodoListDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "theme-switcher": demoChunk(() =>
    import("@/app/components/[id]/demos/theme-switcher-demo").then(
      (m) => m.ThemeSwitcherDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "prompt-bar": demoChunk(() =>
    import("@/app/components/[id]/demos/prompt-bar-demo").then(
      (m) => m.PromptBarDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "ask-ai": demoChunk(() =>
    import("@/app/components/[id]/demos/ask-ai-demo").then(
      (m) => m.AskAIDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "model-picker": demoChunk(() =>
    import("@/app/components/[id]/demos/model-picker-demo").then(
      (m) => m.ModelPickerDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "dotted-world-map": clientDemoChunk(() =>
    import("@/app/components/[id]/demos/dotted-world-map-demo").then(
      (m) => m.DottedWorldMapDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "copy-command-block": demoChunk(() =>
    import("@/app/components/[id]/demos/copy-command-block-demo").then(
      (m) => m.CopyCommandBlockDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "github-map": clientDemoChunk(() =>
    import("@/app/components/[id]/demos/github-map-demo").then(
      (m) => m.GitHubMapDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "project-explorer": demoChunk(() =>
    import("@/app/components/[id]/demos/project-explorer-demo").then(
      (m) => m.ProjectExplorerDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  carousel: demoChunk(() =>
    import("@/app/components/[id]/demos/carousel-demo").then(
      (m) => m.CarouselDemo,
    ),
  ),
  "infinite-slider": demoChunk(() =>
    import("@/app/components/[id]/demos/infinite-slider-demo").then(
      (m) => m.InfiniteSliderDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "mode-toggler": demoChunk(() =>
    import("@/app/components/[id]/demos/mode-toggler-demo").then(
      (m) => m.ModeTogglerDemo,
    ),
  ),
  "progressive-blur": demoChunk(() =>
    import("@/app/components/[id]/demos/progressive-blur-demo").then(
      (m) => m.ProgressiveBlurDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "interactive-skill-cloud": demoChunk(() =>
    import("@/app/components/[id]/demos/interactive-skill-cloud-demo").then(
      (m) =>
        m.InteractiveSkillCloudDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "contact-channels": demoChunk(() =>
    import("@/app/components/[id]/demos/contact-channels-demo").then(
      (m) => m.ContactChannelsDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "section-rail": demoChunk(() =>
    import("@/app/components/[id]/demos/section-rail-demo").then(
      (m) => m.SectionRailDemo,
    ),
  ),
  "progress-bars": demoChunk(() =>
    import("@/app/components/[id]/demos/progress-bars-demo").then(
      (m) => m.ProgressBarsDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "glyph-card": demoChunk(() =>
    import("@/app/components/[id]/demos/glyph-card-demo").then(
      (m) => m.GlyphCardDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "command-palette": demoChunk(() =>
    import("@/app/components/[id]/demos/command-palette-demo").then(
      (m) => m.CommandPaletteDemo,
    ),
  ),
  "workflow-status": demoChunk(() =>
    import("@/app/components/[id]/demos/workflow-status-demo").then(
      (m) => m.WorkflowStatusDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  snake: demoChunk(() =>
    import("@/app/components/[id]/demos/snake-demo").then(
      (m) => m.SnakeDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
  "stack-rolodex": demoChunk(() =>
    import("@/app/components/[id]/demos/stack-rolodex-demo").then(
      (m) => m.StackRolodexDemo as ComponentType<Record<string, unknown>>,
    ),
  ),
};

/**
 * Loads one demo as its own chunk, with the shared placeholder.
 *
 * The demos that take playground props declare a narrower prop type than the
 * map's `Record<string, unknown>`, so the channel is widened here rather than
 * narrowing every demo to an index signature.
 */
function demoChunk(load: () => Promise<ComponentType<Record<string, unknown>>>) {
  return dynamic(load, { loading: DemoFallback });
}

/**
 * Like demoChunk, but skips SSR. Use only for demos whose markup depends on
 * client-only state or generates heavy procedural SVG/grid DOM in server HTML.
 */
function clientDemoChunk(
  load: () => Promise<ComponentType<Record<string, unknown>>>,
) {
  return dynamic(load, { loading: DemoFallback, ssr: false });
}

/**
 * Placeholder while a demo chunk is still in flight, either during a
 * client-side navigation or when the card view mounts its demos. Shaped like
 * the demos themselves: a centered block with a bar under it.
 */
function DemoFallback() {
  return (
    <div
      aria-hidden
      className="flex min-h-[180px] w-full flex-col items-center justify-center"
    >
      <div className="flex w-full max-w-[18rem] flex-col items-center gap-3">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-2.5 w-24 rounded-full" />
      </div>
    </div>
  );
}

/**
 * Renders one demo. `props` is the live channel used by the detail page's
 * props panel; the home teaser omits it, so the demo keeps the defaults baked
 * into its own signature.
 */
export function ComponentDemo({
  id,
  props,
}: {
  id: string;
  props?: Record<string, unknown>;
}) {
  const Demo = DEMOS[id];
  const copySoundSrc = useCopySoundSrc();

  if (!Demo) {
    return (
      <div className="text-sm text-muted-foreground">
        No demo registered for &ldquo;{id}&rdquo;.
      </div>
    );
  }

  // Keep site-specific audio out of the source visitors copy from the Code tab.
  if (id === "ask-ai" || id === "contact-channels" || id === "copy-command-block") {
    return <Demo {...props} copySoundSrc={copySoundSrc} />;
  }
  if (id === "command-palette") {
    return <Demo {...props} onCopy={playCopySound} />;
  }
  return <Demo {...props} />;
}
