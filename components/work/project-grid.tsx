import { projectsConfig } from "@/config/projects";
import { getRepoStars } from "@/lib/github/stars";

import { ProjectCard } from "./project-card";
import styles from "./project-grid.module.css";

/* The work grid is two columns from 1080px and one below. The sizes hint
   mirrors the frame's column widths in the shared layout: under 820px the
   page is one column, and above it the right column never grows past its
   two-column share of the 1560px wide frame. */
const CARD_SIZES =
  "(min-width: 1560px) 454px, (min-width: 1080px) calc(42vw - 188px), (min-width: 821px) calc(84vw - 350px), calc(100vw - 36px)";

/* Stars for every project are fetched in parallel server-side. getRepoStars
   resolves to null when GitHub fails, so the grid always renders and cards
   without a count simply hide the star row. */
export async function ProjectGrid() {
  const projects = projectsConfig
    .filter((project) => project.enabled !== false)
    .sort((a, b) => a.order - b.order);

  const stars = await Promise.all(
    projects.map((project) =>
      project.githubUrl ? getRepoStars(project.githubUrl) : null,
    ),
  );

  return (
    <section
      id="projects"
      aria-label="Work"
      className={`${styles.grid} scroll-mt-24 grid grid-cols-1 gap-5 min-[1080px]:grid-cols-2`}
    >
      {projects.map((project, index) => (
        <ProjectCard
          key={project.id}
          project={project}
          stars={stars[index]}
          priority={index < 2}
          sizes={CARD_SIZES}
        />
      ))}
    </section>
  );
}
