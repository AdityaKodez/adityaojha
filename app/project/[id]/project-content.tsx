"use client";

import { Button } from "@/components/ui/button";
import { ProjectPlate } from "@/components/work/project-plate";
import { projectsSectionConfig } from "@/config/projects";
import type { Project } from "@/config/types";
import { trackEvent } from "@/lib/analytics";
import Link from "next/link";
import type { ReactNode } from "react";

const pillClass = "h-11 rounded-full px-5 text-base font-medium";

export function ProjectContent({
  project,
  weeklyDownloads,
  renderedContent,
}: {
  project: Project;
  weeklyDownloads?: number | null;
  renderedContent?: ReactNode;
}) {
  return (
    <article>
      <ProjectPlate
        project={project}
        priority
        sizes="(min-width: 1560px) 932px, (min-width: 821px) calc(84vw - 350px), calc(100vw - 36px)"
      />
      <header className="mt-7">
        <h1 className="text-2xl font-medium tracking-tight">{project.title}</h1>
        <p className="text-lg text-muted-foreground">
          {project.tagline}, {project.year}
        </p>
      </header>
      <div className="mt-6 max-w-prose text-lg leading-relaxed">
        <p>{project.description}</p>
        {renderedContent && (
          <div className="prose mt-3 text-lg text-muted-foreground [&_p]:my-0">
            {renderedContent}
          </div>
        )}
      </div>
      <div className="mt-7 flex flex-wrap gap-3">
        {project.liveUrl && (
          <Button
            asChild
            className={`${pillClass} bg-foreground text-background hover:bg-foreground/85 [a]:hover:bg-foreground/85`}
          >
            <Link
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent("project_live_preview_clicked", {
                  project_id: project.id,
                  live_url: project.liveUrl!,
                });
              }}
            >
              {projectsSectionConfig.liveButtonLabel}
            </Link>
          </Button>
        )}
        {project.githubUrl && (
          <Button asChild variant="secondary" className={pillClass}>
            <Link
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent("project_source_code_clicked", {
                  project_id: project.id,
                  github_url: project.githubUrl!,
                });
              }}
            >
              {projectsSectionConfig.sourceButtonLabel}
            </Link>
          </Button>
        )}
      </div>
      {weeklyDownloads != null && project.npmPackage && (
        <a
          href={`https://www.npmjs.com/package/${project.npmPackage}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-block text-base text-muted-foreground hover:underline"
        >
          {weeklyDownloads.toLocaleString("en-US")} npm downloads last week
        </a>
      )}
    </article>
  );
}
