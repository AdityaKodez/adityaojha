import Link from "next/link";

import { formatStars } from "@/lib/github/stars";
import { getProjectCardHref, shouldShowStars } from "@/lib/work";
import type { Project } from "@/config/types";

import { ProjectPlate } from "./project-plate";

function StarIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m8 1.6 2 4.1 4.5.6-3.3 3.1.8 4.5L8 11.7l-4 2.2.8-4.5L1.5 6.3 6 5.7z" />
    </svg>
  );
}

/* One work card: the plate, then the name, year, stars and description.
   The whole card is a single link whose accessible name is only the project
   name, so the details below stay part of the visual row without reading
   out loud twice. */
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
    <Link
      href={getProjectCardHref(project.id)}
      aria-label={project.title}
      className="scroll-rise group block rounded outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
    >
      <ProjectPlate project={project} priority={priority} sizes={sizes} />
      <div className="mt-3.5 flex items-baseline gap-2.5 font-normal">
        <h2 className="text-xl">{project.title}</h2>
        <span className="text-base font-light text-muted-foreground">
          {project.year}
        </span>
        {stars !== null && shouldShowStars(stars) ? (
          <span className="ml-auto flex items-center gap-1.5 text-base font-light text-muted-foreground">
            <StarIcon />
            {formatStars(stars)}
          </span>
        ) : null}
      </div>
      <p className="text-lg font-light leading-[1.4] text-muted-foreground text-pretty">
        {project.description}
      </p>
    </Link>
  );
}
