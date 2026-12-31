import "@/app/prose.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { MarkdownAsync } from "react-markdown";
import rehypePrettyCode from "rehype-pretty-code";
import remarkGfm from "remark-gfm";

import { Footer } from "@/components/landing/footer";
import { HomeSectionRail } from "@/components/landing/home-section-rail";
import type { RailItem } from "@/components/section-rail";
import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import {
  ComponentSponsorStrip,
  type RelatedComponentItem,
} from "@/components/showcase/component-sponsor-strip";
import { InstallCommand } from "@/components/showcase/copy-block";
import { CopyPageMenu } from "@/components/showcase/copy-page-menu";
import { ManualInstall } from "@/components/showcase/manual-install";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { findComponent, getEnabledComponents } from "@/config/components";
import { getAddCommands, repoBlobUrl } from "@/config/registry";
import { siteConfig } from "@/config/site";
import { previewFontClassName } from "@/lib/preview-fonts";
import { formatComponentPageMarkdown } from "@/lib/markdown/component-page-markdown";
import { markdownComponents } from "@/lib/markdown/markdown-components";
import { getRegistrySourceUrl } from "@/lib/registry/registry-source";
import { ComponentPlayground } from "./playground";

export async function generateStaticParams() {
  return getEnabledComponents().map((c) => ({ id: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const component = findComponent(id);
  if (!component) {
    return { title: "Component Not Found" };
  }
  const url = `${siteConfig.meta.url}/components/${component.id}`;
  const pageTitle = `${component.title} | shadcn/ui React Component`;
  const socialTitle = `${pageTitle} | ${siteConfig.meta.shortTitle}`;
  return {
    title: pageTitle,
    description: component.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: socialTitle,
      description: component.description,
      siteName: siteConfig.meta.shortTitle,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: component.description,
    },
  };
}

function getRelatedComponents(
  currentId: string,
  allComponents: ReturnType<typeof getEnabledComponents>,
  count = 3,
): RelatedComponentItem[] {
  const currentIndex = allComponents.findIndex((c) => c.id === currentId);
  if (currentIndex === -1 || allComponents.length <= 1) return [];

  const result: RelatedComponentItem[] = [];
  const total = allComponents.length;
  for (let step = 1; step < total && result.length < count; step++) {
    const candidate = allComponents[(currentIndex + step) % total];
    if (candidate.id !== currentId) {
      result.push({
        id: candidate.id,
        title: candidate.title,
        summary: candidate.summary ?? candidate.description,
        icon: candidate.icon,
      });
    }
  }
  return result;
}

export default async function ComponentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const component = findComponent(id);
  if (!component) {
    notFound();
  }

  const componentIcon = (
    <PortfolioSticker name={component.icon} className="size-4 shrink-0" />
  );
  const root = process.cwd();

  const demoSourcePath = path.join(/*turbopackIgnore: true*/ root, component.demoPath);
  const [demoRaw, docsMd, registrySourceUrl] = await Promise.all([
    readFile(demoSourcePath, "utf8"),
    readFile(path.join(/*turbopackIgnore: true*/ root, component.docPath), "utf8"),
    getRegistrySourceUrl(component.id),
  ]);


  const renderedDocs = await MarkdownAsync({
    remarkPlugins: [remarkGfm],
    components: markdownComponents,
    rehypePlugins: [
      [
        rehypePrettyCode,
        {
          theme: {
            light: "github-light",
            dark: "github-dark-dimmed",
          },
          keepBackground: false,
          defaultLang: { block: "tsx" },
        },
      ],
    ],
    children: docsMd,
  });

  const enabledComponents = getEnabledComponents();
  const relatedComponents = getRelatedComponents(
    component.id,
    enabledComponents,
    3,
  );
  const githubUrl =
    registrySourceUrl ??
    `${repoBlobUrl}/${component.demoPath.split("/").map(encodeURIComponent).join("/")}`;
  const pageUrl = `${siteConfig.meta.url}/components/${component.id}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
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
            name: "Components",
            item: `${siteConfig.meta.url}/components`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: component.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "SoftwareSourceCode",
        "@id": `${pageUrl}#source`,
        name: `${component.title} (@akoder/${component.id})`,
        alternateName: `@akoder/${component.id}`,
        description: component.description,
        url: pageUrl,
        codeRepository: githubUrl,
        programmingLanguage: ["TypeScript", "React"],
        runtimePlatform: "React",
        license: "https://opensource.org/licenses/MIT",
        author: {
          "@id": `${siteConfig.meta.url}/#person`,
        },
        isPartOf: {
          "@type": "CollectionPage",
          name: "@akoder shadcn/ui Registry",
          url: `${siteConfig.meta.url}/components`,
        },
      },
    ],
  };

  const railItems: RailItem[] = enabledComponents.map((c) => ({
    id: c.id,
    label: c.title,
    href: `/components/${c.id}`,
    card: {
      title: c.title,
      description: c.description,
      icon: (
        <span className="relative inline-flex">
          <PortfolioSticker name={c.icon} className="size-4" />
          {c.new && (
            <span
              className="absolute -top-1.5 -right-1.5 size-2 rounded-full bg-sky-500 ring-2 ring-background"
              aria-label="New component"
            />
          )}
        </span>
      ),
    },
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomeSectionRail items={railItems} activeId={component.id} />
      <main
        id="main-content"
        className={`relative flex min-h-dvh flex-col gap-y-4 overflow-x-clip bg-background pt-14 pb-12 ${previewFontClassName}`}
      >
        {/* Breadcrumb */}
        <div className="px-6 pt-4">
          <Breadcrumb>
            <BreadcrumbList className="text-xs">
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/components">Components</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="inline-flex items-center gap-1.5">
                  {componentIcon}
                  {component.title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Title bar */}
        <div className="section-heading border-t-0 flex flex-wrap items-center justify-between gap-2">
          <h1>{component.title}</h1>
          <CopyPageMenu
            componentId={component.id}
            componentTitle={component.title}
            githubUrl={githubUrl}
            markdown={formatComponentPageMarkdown(component, docsMd)}
          />
        </div>

        {/* Description */}
        <div className="px-6 mt-3">
          <p className="text-base text-muted-foreground leading-relaxed">
            {component.description}
          </p>
        </div>

        {/* Preview / Code box, plus the live props panel when the component has
            a control schema. */}
        <ComponentPlayground
          componentId={component.id}
          ariaLabel={`${component.title} preview`}
          rawCode={demoRaw}
        />

        {/* Installation: registry CLI command */}
        <section className="px-6 py-6">
          <h2 className="text-base font-medium tracking-tight">Installation</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {component.title} is published as a shadcn registry item. The CLI
            drops the file into your project, installs its dependencies, and adds
            any primitives it relies on.
          </p>
          <InstallCommand
            className="mt-4"
            componentId={component.id}
            location="component_detail_page"
            commands={getAddCommands(component.id)}
          />
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            The{" "}
            <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
              @akoder
            </code>{" "}
            namespace ships with the shadcn CLI, so there is nothing to configure
            first. Install any other component the same way from the{" "}
            <Link
              href="/components"
              className="text-foreground underline decoration-dashed underline-offset-4 transition-colors hover:text-primary"
            >
              Components page
            </Link>
            .
          </p>
        </section>

        {/* Docs: usage, props, notes. */}
        <div className="prose prose-neutral dark:prose-invert max-w-none px-6 py-6 [&_a]:text-primary [&_code]:text-foreground [&_table]:w-full">
          {renderedDocs}
        </div>

        {/* Manual installation: dependencies and source, from registry.json. */}
        <ManualInstall
          componentId={component.id}
          componentTitle={component.title}
        />

        {/* Support bridge and related components */}
        <ComponentSponsorStrip
          componentId={component.id}
          related={relatedComponents}
        />
      </main>
      {/* Source files are only available at build time on Workers. */}
      <Footer staticCount />
    </>
  );
}
