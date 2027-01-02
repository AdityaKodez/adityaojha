import type { SiteNavigationItem } from "@/config/types";

export const navigationConfig = {
  label: "Site navigation",
  menu: "Menu",
  close: "Close navigation",
  search: "Search",
  searchTooltip: "Open command palette",
  backToTop: "Back to top",
  githubLabel: "View source on GitHub (opens in a new tab)",
  githubTooltip: "GitHub",
  githubHref: "https://github.com/AdityaKodez/adityaojha",
  sponsorLabel: "Become a sponsor",
};

/**
 * The stretch navbar's tabs. Each one is a real page, so the current route
 * is marked with `aria-current` instead of swapping content client-side.
 */
export const navigationItems: SiteNavigationItem[] = [
  { id: "work", label: "Work", href: "/", order: 0 },
  { id: "components", label: "Components", href: "/components", order: 1 },
  { id: "kind-words", label: "Kind words", href: "/testimonials", order: 2 },
  { id: "library", label: "Library", href: "/library", order: 3 },
];

/** `/project/*` belongs to the Work tab; every other tab matches its subtree. */
export function isNavigationItemActive(
  item: SiteNavigationItem,
  pathname: string,
): boolean {
  if (item.href === "/") {
    return pathname === "/" || pathname.startsWith("/project/");
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
