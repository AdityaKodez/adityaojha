"use client";

import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  ImageIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";

export type ProjectStatus = "building" | "new" | "shipped";

export interface ProjectExplorerItem {
  id: string;
  title: string;
  /** Secondary text beside the name. Falls back to the part of `title` after " — ". */
  subtitle?: string;
  year: number;
  description?: string;
  category?: string;
  status?: ProjectStatus;
  href?: string;
  liveUrl?: string;
  githubUrl?: string;
  image?: string;
  imageAlt?: string;
  showImage?: boolean;
  enabled?: boolean;
  order?: number;
}

const defaultSampleProjects: ProjectExplorerItem[] = [
  {
    id: "zeno",
    title: "Zeno — AI Assistant for PostgreSQL",
    year: 2025,
    status: "building",
    category: "ai-tool",
    href: "https://zeno.example.com",
    image: "/zeno.png",
  },
  {
    id: "gridly",
    title: "Gridly — Modern UI Component Library",
    year: 2025,
    status: "new",
    category: "design-system",
    href: "https://gridly.example.com",
  },
  {
    id: "rixel",
    title: "Rixel — High Performance Pixel Canvas",
    year: 2024,
    status: "shipped",
    category: "webgl",
    href: "https://rixel.example.com",
    image: "/rixel.png",
  },
  {
    id: "aura",
    title: "Aura — Ambient Audio Workspace",
    year: 2024,
    status: "shipped",
    category: "audio",
    href: "https://aura.example.com",
  },
];

const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeMediaQuery(query: string, callback: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

const subscribeHoverCapability = (callback: () => void) =>
  subscribeMediaQuery(HOVER_QUERY, callback);
const getHoverSnapshot = () => window.matchMedia(HOVER_QUERY).matches;

const subscribeReducedMotion = (callback: () => void) =>
  subscribeMediaQuery(REDUCED_MOTION_QUERY, callback);
const getReducedMotionSnapshot = () =>
  window.matchMedia(REDUCED_MOTION_QUERY).matches;

const getServerSnapshot = () => false;

const PREVIEW_WIDTH = 300;
const PREVIEW_HEIGHT = 240;
const SPRING_STIFFNESS = 260;
const SPRING_DAMPING = 26;
const SPRING_MASS = 0.6;
const PAPER_EDGE =
  "polygon(1% 2%, 12% 0.5%, 25% 1.5%, 38% 0%, 54% 1%, 69% 0.5%, 83% 1.5%, 98% 0%, 99% 14%, 98.5% 31%, 100% 48%, 99% 65%, 99.5% 82%, 98% 99%, 84% 98%, 70% 100%, 55% 98.5%, 40% 99.5%, 25% 98%, 11% 99.5%, 0% 98%, 1% 82%, 0% 65%, 1.5% 48%, 0.5% 31%, 1% 15%)";
const PAPER_TEXTURE = {
  backgroundImage:
    "radial-gradient(var(--foreground, #171717) 0.45px, transparent 0.65px)",
  backgroundSize: "3px 3px",
};

function PaperFolderIcon({
  open,
  className,
}: {
  open: boolean;
  className?: string;
}) {
  const patternId = useId();
  const silhouette = "m4 7 15-2 5 5 17-1 2 5 3 1-6 21-33 1-3-5Z";
  const front = open
    ? "M4 17 15 16 18 18 43 15 37 33 8 34Z"
    : "M7 15 18 14 21 16 39 15 38 33 8 34Z";

  return (
    <svg
      viewBox="0 0 48 40"
      aria-hidden="true"
      focusable="false"
      color="var(--cutout-ink, var(--foreground))"
      className={cn(
        "h-8 w-10 shrink-0 overflow-visible",
        "[--cutout-paper:var(--background)] dark:[--cutout-paper:var(--foreground)] dark:[--cutout-ink:var(--background)]",
        className,
      )}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern
          id={patternId}
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r="0.5" className="fill-current opacity-30" />
        </pattern>
      </defs>
      <g stroke="currentColor">
        <path
          d={silhouette}
          transform="translate(1 2)"
          fill="currentColor"
          strokeWidth="4"
          opacity="0.1"
        />
        <path
          d={silhouette}
          fill="var(--cutout-paper, var(--background))"
          stroke="var(--cutout-paper, var(--background))"
          strokeWidth="4"
        />
        <path
          d={silhouette}
          fill="color-mix(in oklch, var(--chart-2, #3b82f6) 14%, var(--cutout-paper, var(--background)))"
        />
        {open && (
          <path
            d="m7 12 12-2 5 5 15-1-1 19-29 2Z"
            fill="currentColor"
            fillOpacity="0.12"
            strokeWidth="1"
          />
        )}
        <path
          d="m8 10 9-1 3 3-12 1Z"
          fill="var(--chart-2, #3b82f6)"
          fillOpacity="0.85"
          strokeWidth="0.8"
        />
        <path
          d={front}
          fill="var(--cutout-paper, var(--background))"
          strokeWidth="1.2"
        />
        <path d={front} fill={`url(#${patternId})`} stroke="none" />
        <path
          d="m12 21 10-1v4l-10 1Z"
          fill="var(--chart-1, #f97316)"
          fillOpacity="0.7"
          stroke="none"
        />
        <path
          d="m12 28 20-1m-20 3 14-1"
          strokeWidth="0.7"
          opacity="0.55"
        />
      </g>
    </svg>
  );
}

function StatusBadge({ status }: { status: ProjectStatus }) {
  if (status === "shipped") return null;

  if (status === "building") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-blue-500/10 px-1.5 py-0.5 font-sans text-[10px] leading-none text-blue-600 dark:text-blue-400">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex size-1.5 rounded-full bg-blue-500" />
        </span>
        building&hellip;
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center rounded-sm bg-amber-500/10 px-1.5 py-0.5 font-sans text-[10px] leading-none text-amber-600 dark:text-amber-400">
      new
    </span>
  );
}

interface PreviewHandlers {
  onPreviewStart: (
    project: ProjectExplorerItem,
    pointer?: { x: number; y: number },
    anchor?: DOMRect,
  ) => void;
  onPreviewEnd: () => void;
  showHoverPreview: boolean;
  onProjectClick?: (project: ProjectExplorerItem, targetType: "case_study" | "external_url", url: string) => void;
  linkIcon?: ReactNode;
}

function WorkRow({
  project,
  onPreviewStart,
  onPreviewEnd,
  showHoverPreview,
  onProjectClick,
  linkIcon,
}: { project: ProjectExplorerItem } & PreviewHandlers) {
  const [titleName, titleSubtitle] = project.title.split(" — ");
  const name = project.subtitle ? project.title : titleName;
  const subtitle = project.subtitle ?? titleSubtitle;
  const href = project.href ?? project.liveUrl ?? (project.id ? `/project/${project.id}` : "#");
  const isExternal = Boolean(
    project.liveUrl ||
      (project.href &&
        (project.href.startsWith("http://") ||
          project.href.startsWith("https://"))),
  );

  const handleClick = () => {
    onProjectClick?.(project, isExternal ? "external_url" : "case_study", href);
  };

  return (
    <li className="relative">
      <Link
        href={href}
        onClick={handleClick}
        {...(isExternal
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
        onMouseEnter={
          showHoverPreview
            ? (event) =>
                onPreviewStart(project, { x: event.clientX, y: event.clientY })
            : undefined
        }
        onMouseLeave={showHoverPreview ? onPreviewEnd : undefined}
        onFocus={
          showHoverPreview
            ? (event) =>
                onPreviewStart(
                  project,
                  undefined,
                  event.currentTarget.getBoundingClientRect(),
                )
            : undefined
        }
        onBlur={showHoverPreview ? onPreviewEnd : undefined}
        className="group micro-transition flex min-h-11 items-center gap-2 rounded-sm px-3 py-2 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/20"
      >
        <span className="min-w-0 flex-1 truncate text-sm font-medium transition-colors group-hover:text-primary group-focus-visible:text-primary">
          {subtitle ? (
            <>
              <span className="inline font-medium text-foreground group-hover:text-primary group-focus-visible:text-primary">
                {name}
              </span>
              <span className="ml-2 inline font-normal text-muted-foreground md:ml-4">
                {subtitle}
              </span>
            </>
          ) : (
            name
          )}
        </span>

        {project.status ? <StatusBadge status={project.status} /> : null}

        <span
          aria-hidden="true"
          className="inline-flex shrink-0 text-muted-foreground/30 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-focus-visible:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:text-primary"
        >
          {linkIcon ?? <ArrowUpRight className="size-3.5" />}
        </span>
      </Link>
    </li>
  );
}

export type ProjectExplorerProps = {
  /** The list of projects to display. If omitted, sample projects will be shown. */
  projects?: ProjectExplorerItem[];
  /** Section heading text. Default: "Featured Projects". */
  title?: string;
  /** Hide the section label when the explorer lives inside an already-labelled surface.
   *  Also drops the section's top rule. */
  showHeading?: boolean;
  /** Choose whether every year or only the most recent year starts expanded. */
  defaultOpen?: "all" | "latest";
  /** Enable or disable the floating cursor hover image preview card. Default: true */
  showHoverPreview?: boolean;
  /** Optional callback fired when a project link is clicked. */
  onProjectClick?: (project: ProjectExplorerItem, targetType: "case_study" | "external_url", url: string) => void;
  /** Optional callback fired when a year folder is expanded or collapsed. */
  onYearToggle?: (year: number, action: "expand" | "collapse") => void;
  /** Replace the arrow shown at the end of each row. Default: lucide `ArrowUpRight`. */
  linkIcon?: ReactNode;
  /** Artwork for the year toggle, with the current expanded state. */
  yearIcon?: ComponentType<{ open: boolean; className?: string }>;
  /** Optional DOM id for the section container */
  id?: string;
  /** Additional classes for the container section */
  className?: string;
};

export function ProjectExplorer({
  projects = defaultSampleProjects,
  title = "Featured Projects",
  showHeading = true,
  defaultOpen = "all",
  showHoverPreview = true,
  id,
  onProjectClick,
  onYearToggle,
  linkIcon,
  yearIcon: YearIcon = PaperFolderIcon,
  className,
}: ProjectExplorerProps) {
  const [activeProject, setActiveProject] = useState<ProjectExplorerItem | null>(null);
  const [renderedProject, setRenderedProject] = useState<ProjectExplorerItem | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const exitTimerRef = useRef<number | null>(null);
  const enterFrameRef = useRef<number | null>(null);
  const springRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    initialized: false,
    rafId: 0,
    lastTime: 0,
  });

  const projectsByYear = useMemo(() => {
    const enabledProjects = projects
      .filter((item) => item.enabled !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    return enabledProjects
      .reduce<{ year: number; projects: ProjectExplorerItem[] }[]>((groups, project) => {
        const group = groups.find((g) => g.year === project.year);
        if (group) {
          group.projects.push(project);
        } else {
          groups.push({ year: project.year, projects: [project] });
        }
        return groups;
      }, [])
      .sort((a, b) => b.year - a.year);
  }, [projects]);

  const [openYears, setOpenYears] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    projectsByYear.forEach((group, index) => {
      initial[group.year] = defaultOpen === "all" || index === 0;
    });
    return initial;
  });

  const toggleYear = useCallback((year: number) => {
    setOpenYears((prev) => {
      const willBeOpen = !prev[year];
      onYearToggle?.(year, willBeOpen ? "expand" : "collapse");
      return {
        ...prev,
        [year]: willBeOpen,
      };
    });
  }, [onYearToggle]);

  const canHover = useSyncExternalStore(
    subscribeHoverCapability,
    getHoverSnapshot,
    getServerSnapshot,
  );
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerSnapshot,
  );

  const stepSpring = useCallback(function tick(now: number) {
    const s = springRef.current;
    const dt = Math.min(0.05, Math.max(0.001, (now - s.lastTime) / 1000));
    s.lastTime = now;

    const ax = (-SPRING_STIFFNESS * (s.x - s.tx) - SPRING_DAMPING * s.vx) / SPRING_MASS;
    const ay = (-SPRING_STIFFNESS * (s.y - s.ty) - SPRING_DAMPING * s.vy) / SPRING_MASS;
    s.vx += ax * dt;
    s.vy += ay * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (previewRef.current) {
      previewRef.current.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
    }

    const settled =
      Math.abs(s.x - s.tx) < 0.25 &&
      Math.abs(s.y - s.ty) < 0.25 &&
      Math.abs(s.vx) < 0.5 &&
      Math.abs(s.vy) < 0.5;

    if (settled) {
      s.x = s.tx;
      s.y = s.ty;
      s.vx = 0;
      s.vy = 0;
      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
      }
      s.rafId = 0;
    } else {
      s.rafId = window.requestAnimationFrame(tick);
    }
  }, []);

  const setSpringTarget = useCallback(
    (tx: number, ty: number, snap = false) => {
      const s = springRef.current;
      s.tx = tx;
      s.ty = ty;
      if (snap || !s.initialized) {
        s.x = tx;
        s.y = ty;
        s.vx = 0;
        s.vy = 0;
        s.initialized = true;
        if (previewRef.current) {
          previewRef.current.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
        }
        return;
      }
      if (!s.rafId) {
        s.lastTime = performance.now();
        s.rafId = window.requestAnimationFrame(stepSpring);
      }
    },
    [stepSpring],
  );

  const handlePreviewEnd = useCallback(() => {
    setActiveProject(null);
    setPreviewVisible(false);
    if (enterFrameRef.current) {
      window.cancelAnimationFrame(enterFrameRef.current);
      enterFrameRef.current = null;
    }
    if (exitTimerRef.current) {
      window.clearTimeout(exitTimerRef.current);
    }
    exitTimerRef.current = window.setTimeout(() => {
      setRenderedProject(null);
      springRef.current.initialized = false;
      exitTimerRef.current = null;
    }, 180);
  }, []);

  useEffect(() => {
    const spring = springRef.current;
    window.addEventListener("scroll", handlePreviewEnd, { passive: true });
    return () => {
      window.removeEventListener("scroll", handlePreviewEnd);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      if (enterFrameRef.current) window.cancelAnimationFrame(enterFrameRef.current);
      if (spring.rafId) {
        window.cancelAnimationFrame(spring.rafId);
      }
    };
  }, [handlePreviewEnd]);

  const computePointerTarget = (clientX: number, clientY: number) => {
    const flip = clientX > window.innerWidth - PREVIEW_WIDTH - 48;
    return {
      x: clientX + (flip ? -(PREVIEW_WIDTH + 24) : 24),
      y: Math.max(
        16,
        Math.min(
          clientY - PREVIEW_HEIGHT / 2,
          window.innerHeight - PREVIEW_HEIGHT - 24,
        ),
      ),
    };
  };

  const handleMouseMove = useCallback(
    (event: React.MouseEvent) => {
      if (!showHoverPreview || !activeProject) return;
      const target = computePointerTarget(event.clientX, event.clientY);
      setSpringTarget(target.x, target.y);
    },
    [setSpringTarget, showHoverPreview, activeProject],
  );

  const handlePreviewStart = useCallback(
    (
      project: ProjectExplorerItem,
      pointer?: { x: number; y: number },
      anchor?: DOMRect,
    ) => {
      if (!showHoverPreview) return;
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      if (enterFrameRef.current) {
        window.cancelAnimationFrame(enterFrameRef.current);
        enterFrameRef.current = null;
      }

      const wasHidden = !activeProject;
      setActiveProject(project);
      setRenderedProject(project);

      if (anchor) {
        const flip = anchor.right > window.innerWidth - PREVIEW_WIDTH - 48;
        setSpringTarget(
          flip ? anchor.left - PREVIEW_WIDTH - 16 : anchor.right + 16,
          Math.max(
            16,
            Math.min(anchor.top, window.innerHeight - PREVIEW_HEIGHT - 24),
          ),
          wasHidden,
        );
      } else if (pointer) {
        const target = computePointerTarget(pointer.x, pointer.y);
        setSpringTarget(target.x, target.y, wasHidden);
      }

      if (wasHidden) {
        setPreviewVisible(false);
        enterFrameRef.current = window.requestAnimationFrame(() => {
          enterFrameRef.current = null;
          if (previewRef.current) {
            const s = springRef.current;
            previewRef.current.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
          }
          setPreviewVisible(true);
        });
      } else {
        setPreviewVisible(true);
      }
    },
    [activeProject, setSpringTarget, showHoverPreview],
  );

  const allowPreview = showHoverPreview && canHover && !prefersReducedMotion;
  const previewItem = allowPreview ? renderedProject : null;
  const hasImage = Boolean(
    previewItem?.image && previewItem?.showImage !== false,
  );

  return (
    <section
      id={id}
      className={cn(showHeading && "border-t border-dashed", "pt-6", className)}
    >
      {showHeading ? (
        <h2 className="no-js-visible section-heading mb-3">
          {title}
        </h2>
      ) : null}

      <div
        className="flex flex-col gap-5 px-4 sm:px-6"
        onMouseMove={handleMouseMove}
        onMouseLeave={handlePreviewEnd}
      >
        {projectsByYear.map((group) => {
          const isOpen = openYears[group.year] ?? true;

          return (
            <div key={group.year}>
              <button
                type="button"
                onClick={() => toggleYear(group.year)}
                aria-expanded={isOpen}
                className="group mb-1 flex min-h-10 cursor-pointer select-none items-center gap-1.5 rounded-sm px-1 py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/40"
              >
                <YearIcon
                  open={isOpen}
                  className="-rotate-6 transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:-rotate-12 motion-safe:group-focus-visible:-translate-y-0.5 motion-safe:group-focus-visible:-rotate-12 motion-reduce:rotate-0 motion-reduce:transition-none"
                />
                <span className="relative isolate -rotate-2 px-2.5 py-1 font-serif text-xl italic leading-none text-foreground transition-transform duration-200 motion-safe:group-hover:rotate-0 motion-safe:group-focus-visible:rotate-0 motion-reduce:rotate-0 motion-reduce:transition-none">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-muted/70"
                    style={{ clipPath: PAPER_EDGE }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 opacity-[0.08]"
                    style={{ ...PAPER_TEXTURE, clipPath: PAPER_EDGE }}
                  />
                  {group.year}
                </span>
              </button>

              <div
                aria-hidden={!isOpen}
                inert={!isOpen || undefined}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "pointer-events-none grid-rows-[0fr] opacity-0",
                )}
              >
                <ul className="ml-2 min-h-0 overflow-hidden">
                  {group.projects.map((project) => (
                    <WorkRow
                      key={project.id}
                      project={project}
                      onPreviewStart={handlePreviewStart}
                      onPreviewEnd={handlePreviewEnd}
                      showHoverPreview={showHoverPreview}
                      onProjectClick={onProjectClick}
                      linkIcon={linkIcon}
                    />
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {previewItem ? (
        <div
          ref={previewRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-50 w-[300px] drop-shadow-[2px_4px_6px_var(--border)] will-change-transform"
        >
          <div
            className={cn(
              "relative isolate bg-card p-3 text-card-foreground transition-[opacity,transform] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)]",
              previewVisible
                ? "scale-100 rotate-[1.5deg] opacity-100"
                : "scale-[0.92] -rotate-2 opacity-0",
            )}
            style={{ clipPath: PAPER_EDGE }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08]"
              style={PAPER_TEXTURE}
            />
            <div className="relative overflow-hidden bg-muted/40">
              {hasImage ? (
                <Image
                  src={previewItem.image!}
                  alt={previewItem.imageAlt ?? ""}
                  width={600}
                  height={338}
                  sizes="276px"
                  className="aspect-video w-full object-cover saturate-[0.7]"
                />
              ) : (
                <div className="flex aspect-video w-full items-center justify-center text-muted-foreground">
                  <ImageIcon aria-hidden="true" className="size-8 stroke-[1.25]" />
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-multiply dark:mix-blend-screen"
                style={PAPER_TEXTURE}
              />
            </div>
            <div className="flex items-start gap-3 pt-2">
              <div className="line-clamp-2 min-w-0 flex-1 font-serif text-lg italic leading-5">
                {previewItem.title}
              </div>
              <span className="shrink-0 pt-1 font-mono text-[10px] text-muted-foreground">
                {previewItem.year}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ProjectExplorer;
