import "@/app/prose.css";
import { MotionProvider } from "@/components/shared/motion-provider";
import { projectsConfig } from "@/config/projects";
import { siteConfig } from "@/config/site";
import type { Project } from "@/config/types";
import { markdownComponents } from "@/lib/markdown/markdown-components";
import { getNpmWeeklyDownloads } from "@/lib/npm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ProjectContent } from "./project-content";

export const revalidate = 3600;

function getEnabledProjects(): Project[] {
  return projectsConfig.filter((p) => p.enabled !== false);
}

function getEnabledProject(id: string): Project | undefined {
  return getEnabledProjects().find((p) => p.id === id);
}

function mapApplicationCategory(category: string): string {
  const normalized = category.toLowerCase();
  if (normalized.includes("education")) return "EducationalApplication";
  if (normalized.includes("developer") || normalized.includes("open source")) {
    return "DeveloperApplication";
  }
  if (normalized.includes("analytics") || normalized.includes("saas")) {
    return "BusinessApplication";
  }
  return "WebApplication";
}

function buildJsonLd(project: Project) {
  const pageUrl = `${siteConfig.meta.url}/project/${project.id}`;
  const title = `${project.title}: ${project.tagline}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteConfig.meta.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Work",
            item: `${siteConfig.meta.url}/#projects`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${pageUrl}#software`,
        name: project.title,
        description: project.description,
        url: project.liveUrl ?? pageUrl,
        mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
        applicationCategory: mapApplicationCategory(project.category),
        operatingSystem: "Web",
        image: `${siteConfig.meta.url}${project.image}`,
        author: { "@id": `${siteConfig.meta.url}/#person` },
        datePublished: String(project.year),
        ...(project.updatedAt ? { dateModified: project.updatedAt } : {}),
        ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
        keywords: project.tags.join(", "),
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${title} | ${siteConfig.meta.shortTitle}`,
        description: project.description,
        isPartOf: { "@id": `${siteConfig.meta.url}/#website` },
        about: { "@id": `${pageUrl}#software` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
    ],
  };
}

export async function generateStaticParams() {
  return getEnabledProjects().map((project) => ({
    id: project.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const project = getEnabledProject(resolvedParams.id);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  const url = `${siteConfig.meta.url}/project/${project.id}`;
  const title = `${project.title}: ${project.tagline}`;

  return {
    title,
    description: project.description,
    keywords: [
      ...siteConfig.meta.keywords,
      ...project.tags,
      "portfolio project",
      "developer project",
    ],
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "article",
      url,
      title,
      description: project.description,
      siteName: siteConfig.meta.shortTitle,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: project.description,
      creator: siteConfig.meta.twitterCreator,
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const project = getEnabledProject(resolvedParams.id);

  if (!project) {
    notFound();
  }

  const [weeklyDownloads, renderedContent] = await Promise.all([
    project.npmPackage
      ? getNpmWeeklyDownloads(project.npmPackage)
      : Promise.resolve(null),
    project.content
      ? MarkdownAsync({
          remarkPlugins: [remarkGfm],
          components: markdownComponents,
          children: project.content,
        })
      : Promise.resolve(null),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildJsonLd(project)).replace(/</g, "\\u003c"),
        }}
      />
      <MotionProvider>
        <ProjectContent
          project={project}
          weeklyDownloads={weeklyDownloads}
          renderedContent={renderedContent}
        />
      </MotionProvider>
    </>
  );
}
