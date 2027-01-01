import Link from "next/link";

import { formatStars } from "@/lib/github/stars";
import { getProjectCardHref, shouldShowStars } from "@/lib/work";
import { ArrowUpRight } from "@/components/shared/site-icons";
import type { Project } from "@/config/types";

import styles from "./project-card.module.css";
import { ProjectPlate } from "./project-plate";

function StarIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      className={styles.star}
      aria-hidden="true"
    >
      <path
        className={styles.starShape}
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        d="m8 1.6 2 4.1 4.5.6-3.3 3.1.8 4.5L8 11.7l-4 2.2.8-4.5L1.5 6.3 6 5.7z"
      />
      <path
        className={styles.glint}
        d="M0 0Q.5 3 3 3.5Q.5 4 0 7Q-.5 4-3 3.5Q-.5 3 0 0Z"
      />
      <path
        className={styles.glint}
        d="M15-2Q15.5 0 17.5.5Q15.5 1 15 3Q14.5 1 12.5.5Q14.5 0 15-2Z"
      />
    </svg>
  );
}

/* One work card, in the same shape as the component cards: a Wash tray
   holding the plate as its stage, a round open arrow over the plate, then
   the name, year, stars and description. The title link stretches over the
   whole card and opens the project page, and its accessible name is only the
   project name. The arrow sits above it and opens the live site directly. */
export function ProjectCard({
  project,
  stars,
  priority,
  sizes,
}: {
  project: Project;
  stars: number | null;
  priority?: boolean;
  sizes: string;
}) {
  return (
    <div className={`scroll-rise group ${styles.tray}`}>
      <div className={styles.stage}>
        <ProjectPlate project={project} priority={priority} sizes={sizes} />
        {project.liveUrl ? (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${project.title} live site`}
            className={styles.openButton}
          >
            <ArrowUpRight size={16} />
          </a>
        ) : (
          <span className={styles.openButton} aria-hidden="true">
            <ArrowUpRight size={16} />
          </span>
        )}
      </div>
      <div className={styles.footer}>
        <h2 className={styles.title}>
          <Link href={getProjectCardHref(project.id)} className={styles.cardLink}>
            {project.title}
          </Link>
        </h2>
        <span className="text-[15px] font-light text-muted-foreground">
          {project.year}
        </span>
        {stars !== null && shouldShowStars(stars) ? (
          <span className="ml-auto flex items-center gap-1.5 text-[15px] font-light text-muted-foreground group-hover:text-foreground group-focus-within:text-foreground">
            <StarIcon />
            {formatStars(stars)}
          </span>
        ) : null}
      </div>
      <p className={styles.description}>
        {project.description}
      </p>
    </div>
  );
}
