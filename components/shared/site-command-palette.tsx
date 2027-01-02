"use client";

import {
  Contrast,
  BookmarkCheckIcon,
  FolderOpen,
  HeartHandshake,
  Layers,
  Link,
  MessageSquareQuote,
  Monitor,
  Moon,
  Sun,
} from "@/components/shared/site-icons";
import { FaGithub } from "@/components/shared/brand-icons";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useMemo, useState } from "react";

import { AoLogo } from "@/components/shared/ao-logo";
import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import {
  CommandPalette,
  type CommandPaletteGroup,
  type CommandPaletteItem,
  type CommandPalettePage,
} from "@/components/ui/command-palette";
import { getEnabledComponents } from "@/config/components";
import { navigationItems } from "@/config/navigation";
import { getPainting } from "@/config/paintings";
import projectFavicons from "@/config/project-favicons.generated.json";
import { projectsConfig } from "@/config/projects";
import { bannerClientConfig, siteUrl } from "@/config/site-client";
import type { Project } from "@/config/types";
import { playSound } from "@/lib/site-sounds";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";
import styles from "./site-command-palette.module.css";

const destinations: Record<string, Pick<CommandPaletteItem, "icon" | "keywords">> = {
  work: { icon: <AoLogo size={12} />, keywords: ["home", "projects", "portfolio"] },
  components: { icon: <Layers />, keywords: ["registry", "catalog", "showcase"] },
  "kind-words": { icon: <MessageSquareQuote />, keywords: ["testimonials", "feedback", "quotes"] },
  library: { icon: <BookmarkCheckIcon />, keywords: ["books", "bookshelf", "bookmarks", "reading"] },
};

const faviconByProject = new Map(Object.entries(projectFavicons));

function ProjectIcon({
  src,
  tone,
}: {
  src?: string;
  tone?: Project["faviconTone"];
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <FolderOpen aria-hidden className="size-4" />;
  }

  return (
    <Image
      src={src}
      alt=""
      width={16}
      height={16}
      className={cn(
        "size-4 rounded-sm object-contain",
        tone === "dark" && "dark:invert",
        tone === "light" && "invert dark:invert-0",
      )}
      unoptimized
      onError={() => setFailed(true)}
    />
  );
}

/** Site search shares the registry palette's filtering, recents and keyboard navigation. */
export function SiteCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, copy } = useCopy();
  const { theme, setTheme, resolvedTheme, systemTheme } = useTheme();

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    const go = (href: string) => () => router.push(href);

    const componentItems: CommandPaletteItem[] = getEnabledComponents().map(
      (component) => {
        return {
          id: `component-${component.id}`,
          label: component.title,
          icon: <PortfolioSticker name={component.icon} className="size-4" />,
          keywords: ["component", "showcase", component.id],
          onSelect: go(`/components/${component.id}`),
        };
      },
    );

    const projectItems: CommandPaletteItem[] = projectsConfig
      .filter((project) => project.enabled !== false)
      .sort((a, b) => a.order - b.order)
      .map((project) => {
        const painting = getPainting(project.id);
        return {
          id: `project-${project.id}`,
          label: project.title,
          icon: (
            <ProjectIcon
              src={faviconByProject.get(project.id)}
              tone={project.faviconTone}
            />
          ),
          keywords: [
            "project", "case study", project.category, project.id,
            ...(painting ? [painting.title, painting.artist] : []),
          ],
          onSelect: go(`/project/${project.id}`),
        };
      });

    return [
      {
        label: "Pages",
        items: [
          ...navigationItems.map(({ id, label, href }) => ({
            ...destinations[id],
            id: `go-${href.slice(1) || "home"}`,
            label,
            badge: pathname === href ? "Current" : undefined,
            onSelect: go(href),
          })),
          {
            id: "go-sponsor",
            label: "Sponsor",
            badge: pathname === "/sponsor" ? "Current" : undefined,
            icon: <HeartHandshake className="size-4" />,
            keywords: ["orbit", "seat", "support", "back the work", "donate"],
            onSelect: go("/sponsor"),
          },
        ],
      },
      { label: "Projects", items: projectItems },
      { label: "Components", items: componentItems },
      {
        label: "Actions",
        items: [
          {
            id: "open-github",
            label: "Open GitHub",
            icon: <FaGithub className="size-4" />,
            badge: "External",
            keywords: ["repo", "source", "repository", "code", "stars"],
            onSelect: () =>
              window.open(bannerClientConfig.openSourceUrl, "_blank", "noopener,noreferrer"),
          },
          {
            id: "copy-url",
            label: "Copy site URL",
            icon: <Link className="size-4" />,
            keywords: ["link", "share", "address", "copy"],
            onSelect: () => void copy(siteUrl),
          },
          {
            id: "change-theme",
            label: "Change theme…",
            icon: <Contrast className="size-4" />,
            keywords: ["dark", "light", "system", "appearance", "mode"],
            page: "theme",
          },
        ],
      },
    ];
  }, [copy, pathname, router]);

  const pages = useMemo<CommandPalettePage[]>(() => {
    const selectTheme = (theme: "light" | "dark" | "system") => {
      const next = theme === "system" ? systemTheme : theme;
      if (next && next !== resolvedTheme) playSound(next);
      setTheme(theme);
    };
    return [
      {
        id: "theme",
        label: "Theme",
        placeholder: "Search themes…",
        items: [
          {
            id: "theme-light",
            label: "Light",
            badge: theme === "light" ? "Current" : undefined,
            icon: <Sun className="size-4" />,
            onSelect: () => selectTheme("light"),
          },
          {
            id: "theme-dark",
            label: "Dark",
            badge: theme === "dark" ? "Current" : undefined,
            icon: <Moon className="size-4" />,
            onSelect: () => selectTheme("dark"),
          },
          {
            id: "theme-system",
            label: "System",
            badge: theme === "system" ? "Current" : undefined,
            icon: <Monitor className="size-4" />,
            onSelect: () => selectTheme("system"),
          },
        ],
      },
    ];
  }, [resolvedTheme, setTheme, systemTheme, theme]);

  return (
    <>
      <CommandPalette
        className={styles.palette}
        placeholder="Search pages, projects, and more…"
        groups={groups}
        pages={pages}
        open={open}
        onOpenChange={onOpenChange}
        recents
        hotkey={false}
      />
      <div role="status" className={styles.feedback}>
        {status === "copied" ? "Site URL copied" : status === "error" ? "Copy failed" : null}
      </div>
    </>
  );
}
