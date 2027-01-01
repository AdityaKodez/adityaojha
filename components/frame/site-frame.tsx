import type { ReactNode } from "react";

import Link from "next/link";

import { letterConfig } from "@/config/letter";
import { getLetterData } from "@/lib/letter";
import { cn } from "@/lib/utils";

import { Letter } from "./letter";
import { LetterDetails } from "./letter-details";
import { SiteNavbar } from "./site-navbar";
import { SleepingFace } from "./sleeping-face";
import styles from "./frame.module.css";

export type SiteFrameVariant = "home" | "page" | "component";

/**
 * The shared frame every page lives in: Aditya's letter on the left, the
 * page moving beside it, the stretch navbar on top of the content, and the
 * sleeping face closing the page.
 *
 * `home` keeps the full letter at the top on phones. `page` and `component`
 * show only the letter's details (name, affiliations, sponsors and links)
 * after the content there; `component` switches at 1280px instead of 820px
 * and renders the letter from values fixed at build time, so component
 * pages stay fully static. Exactly one copy of the letter is visible and
 * reachable at a time: the sticky one on wide layouts, the inline details
 * below the switch point.
 *
 * `fit` lets a short page end with its content: the letter stops stretching
 * to the window height, so no empty band opens above the sleeping face.
 */
export async function SiteFrame({
  children,
  variant = "page",
  staticData,
  fit,
}: {
  children: ReactNode;
  variant?: SiteFrameVariant;
  staticData?: boolean;
  fit?: boolean;
}) {
  const data = await getLetterData({
    staticData: variant === "component" || staticData,
  });
  const home = variant === "home";
  const switchClass =
    variant === "component"
      ? styles.componentSwitch
      : home
        ? undefined
        : styles.pageSwitch;

  return (
    <>
      <div
        className={cn(
          styles.wrap,
          home && styles.home,
          fit && styles.fit,
          switchClass,
        )}
      >
        <Letter data={data} home={home} />
        <div className={styles.content}>
          <SiteNavbar placement="column" />
          <main id="main-content" tabIndex={-1} className={styles.page}>
            {children}
          </main>
          {!home ? (
            <div className={styles.detailsAfter}>
              <div>
                <p className={styles.name}>
                  <Link href="/">{letterConfig.name}</Link>
                </p>
                <p className={styles.title}>{letterConfig.title}</p>
              </div>
              <LetterDetails visitors={data.visitors} />
            </div>
          ) : null}
        </div>
      </div>
      <SleepingFace />
    </>
  );
}

/** The skip link, rendered once in the root layout. */
export function SkipLink() {
  return (
    <a href="#main-content" className={styles.skip}>
      Skip to content
    </a>
  );
}
