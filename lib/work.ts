/* Pure helpers for the work grid and project cards. */

import { MIN_VISIBLE_STARS } from "@/lib/github/stars";

/* Star counts under the minimum undersell a project, so they are hidden,
   as is a null count when GitHub cannot be reached. */
export function shouldShowStars(count: number | null): boolean {
  return count !== null && count >= MIN_VISIBLE_STARS;
}

/* A card always opens the project page, so visitors read what Aditya built
   before leaving for the live site. */
export function getProjectCardHref(projectId: string): string {
  return `/project/${projectId}`;
}
