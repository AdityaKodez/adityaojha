import { projectsConfig } from "@/config/projects";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/card";
import { notFound } from "next/navigation";

export const runtime = "nodejs";
export const alt = "A project case study by Aditya Ojha";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return projectsConfig
    .filter((project) => project.enabled !== false)
    .map((project) => ({ id: project.id }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = projectsConfig.find(
    (project) => project.id === id && project.enabled !== false,
  );
  if (!project) notFound();

  return renderOgCard(project.title, project.tagline);
}
