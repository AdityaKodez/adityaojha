import { useId } from "react";

import { cn } from "@/lib/utils";
import styles from "./ao-logo.module.css";

export type AoLogoProps = {
  className?: string;
  /** Height in px. Width scales with the mark's aspect ratio. */
  size?: number;
  /** Accessible name. Omit for a decorative mark. */
  title?: string;
};

/**
 * The "ao" mark from plans/redesign-2027/logo/final/ao-black.svg, redrawn in
 * `currentColor` so it follows the theme's ink. The pupils are cut out of the
 * fill with `fill-rule="evenodd"`, so whatever sits behind the logo shows
 * through them. Server-safe: no client hooks, no motion.
 */
export function AoLogo({ className, size = 20, title }: AoLogoProps) {
  const titleId = useId();
  const width = Math.round(size * (194 / 94) * 100) / 100;
  return (
    <svg
      viewBox="0 2 194 96"
      width={width}
      height={size}
      fill="currentColor"
      fillRule="evenodd"
      role={title ? "img" : undefined}
      aria-labelledby={title ? titleId : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className={cn(styles.logo, className)}
    >
      {title ? <title id={titleId}>{title}</title> : null}
      <path d="M48 4H94V96H48A46 46 0 0 1 48 4ZM44 38a15 15 0 1 0 30 0a15 15 0 1 0-30 0ZM100 50a46 46 0 1 0 92 0a46 46 0 1 0-92 0ZM142 38a15 15 0 1 0 30 0a15 15 0 1 0-30 0Z" />
    </svg>
  );
}
