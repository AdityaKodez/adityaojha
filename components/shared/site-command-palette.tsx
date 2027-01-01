"use client";

import {
  Contrast,
  BookmarkCheckIcon,
  FolderOpen,
  HeartHandshake,
  Home,
  Layers,
  Link,
  MessageSquareQuote,
  Monitor,
  Moon,
  Sun,
} from "@/components/shared/site-icons";
import { FaGithub } from "@/components/shared/brand-icons";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useMemo, useState } from "react";

import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import {
  CommandPalette,
  type CommandPaletteGroup,
  type CommandPaletteItem,
  type CommandPalettePage,
} from "@/components/ui/command-palette";
import { getEnabledComponents } from "@/config/components";
import { bookshelfConfig } from "@/config/books";
import projectFavicons from "@/config/project-favicons.generated.json";
import { projectsConfig } from "@/config/projects";
import { bannerClientConfig, siteUrl } from "@/config/site-client";
import type { Project } from "@/config/types";
import { playCopySound, playSound } from "@/lib/site-sounds";
import { cn } from "@/lib/utils";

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

/**
 * The site-wide command palette, mounted once in the header. Every route is a
 * couple of keystrokes away — top-level pages, each showcase component, each
 * case study — plus theme controls and quick actions.
 */
export function SiteCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme, resolvedTheme, systemTheme } = useTheme();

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

    const projectItems: CommandPaletteItem[] = projectsConfig.map((project) => ({
      id: `project-${project.id}`,
      label: project.title,
      icon: (
        <ProjectIcon
          src={faviconByProject.get(project.id)}
          tone={project.faviconTone}
        />
      ),
      keywords: ["project", "case study", project.category, project.id],
      onSelect: go(`/project/${project.id}`),
    }));

    return [
      {
        label: "Navigate",
        items: [
          {
            id: "go-home",
            label: "Home",
            icon: <Home className="size-4" />,
            keywords: ["landing", "start", "top"],
            onSelect: go("/"),
          },
          {
            id: "go-components",
            label: "All components",
            icon: <Layers className="size-4" />,
            keywords: ["registry", "catalog", "showcase"],
            onSelect: go("/components"),
          },
          {
            id: "go-testimonials",
            label: "All testimonials",
            icon: <MessageSquareQuote className="size-4" />,
            keywords: ["community", "kind words", "feedback", "quotes"],
            onSelect: go("/testimonials"),
          },
          {
            id: "go-books",
            label: "Books",
            icon: <BookmarkCheckIcon className="size-4" />,
            keywords: ["bookshelf", "books", "reading", "library", "shelf"],
            onSelect: go(bookshelfConfig.href),
          },
          {
            id: "go-sponsor",
            label: "Sponsor",
            icon: <HeartHandshake className="size-4" />,
            keywords: ["orbit", "seat", "support", "back the work", "donate"],
            onSelect: go("/sponsor"),
          },
        ],
      },
      { label: "Components", items: componentItems },
      { label: "Projects", items: projectItems },
      {
        label: "Actions",
        items: [
          {
            id: "open-github",
            label: "Open GitHub",
            icon: <FaGithub className="size-4" />,
            badge: "external",
            keywords: ["repo", "source", "repository", "code", "stars"],
            onSelect: () =>
              window.open(bannerClientConfig.openSourceUrl, "_blank"),
          },
          {
            id: "copy-url",
            label: "Copy site URL",
            icon: <Link className="size-4" />,
            keywords: ["link", "share", "address", "copy"],
            onSelect: () => {
              navigator.clipboard
                ?.writeText(siteUrl)
                .then(() => playCopySound())
                .catch(() => {});
            },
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
  }, [router]);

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
            icon: <Sun className="size-4" />,
            onSelect: () => selectTheme("light"),
          },
          {
            id: "theme-dark",
            label: "Dark",
            icon: <Moon className="size-4" />,
            onSelect: () => selectTheme("dark"),
          },
          {
            id: "theme-system",
            label: "System",
            icon: <Monitor className="size-4" />,
            onSelect: () => selectTheme("system"),
          },
        ],
      },
    ];
  }, [resolvedTheme, setTheme, systemTheme]);

  return (
    <CommandPalette
      groups={groups}
      pages={pages}
      open={open}
      onOpenChange={onOpenChange}
      recents
      hotkey={false}
    />
  );
}
