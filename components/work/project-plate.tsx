import Image from "next/image";

import { getPainting } from "@/config/paintings";
import type { Project } from "@/config/types";

import { PlateFrame } from "./plate-frame";
import styles from "./project-plate.module.css";

/* The plate is the painting with the project screenshot on top, shared by
   the home grid and the project page. The painting is decorative SVG drawn
   by scripts/paint-plates.mjs, so it skips the image optimizer. A project
   without one gets the plain muted frame. PlateFrame keeps the frame hidden
   until its images have loaded, then fades it in as one piece. */
export function ProjectPlate({
  project,
  priority,
  sizes,
}: {
  project: Project;
  priority?: boolean;
  sizes: string;
}) {
  const painting = getPainting(project.id);

  return (
    <div className={styles.plate}>
      <PlateFrame className={styles.frame}>
        {painting ? (
          <Image
            src={painting.src}
            alt=""
            fill
            unoptimized
            priority={priority}
            className={styles.painting}
            style={
              painting.position
                ? { objectPosition: painting.position }
                : undefined
            }
          />
        ) : null}
        <Image
          src={project.image}
          alt={project.imageAlt}
          width={1600}
          height={833}
          priority={priority}
          sizes={sizes}
          className={styles.shot}
        />
      </PlateFrame>
    </div>
  );
}
