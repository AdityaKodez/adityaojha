import Image from "next/image";

import { getPainting } from "@/config/paintings";
import type { Project } from "@/config/types";

import styles from "./project-plate.module.css";

/* The plate is the painting with the project screenshot on top, shared by
   the home grid and the project page. The painting is decorative and a
   project without one gets the plain Wash frame. */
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
      <div className={styles.frame}>
        {painting ? (
          <Image
            src={painting.src}
            alt=""
            fill
            priority={priority}
            sizes={sizes}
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
          width={2336}
          height={1211}
          priority={priority}
          sizes={sizes}
          className={styles.shot}
        />
      </div>
    </div>
  );
}
