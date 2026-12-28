import { Suspense } from "react";
import type { Metadata } from "next";

import { ComponentsCatalog } from "@/components/showcase/components-catalog";
import { ComponentsShell } from "@/components/showcase/components-shell";
import { RegistryStatus } from "@/components/showcase/registry-status";
import { RotatingInstallCommand } from "@/components/showcase/rotating-install-command";
import { SponsorsSection } from "@/components/landing/sponsors";
import { Footer } from "@/components/landing/footer";
import { SideNote } from "@/components/shared/side-note";
import { CodeXml, Heart, Sparkle, Terminal } from "@/components/shared/site-icons";
import { componentsPageBenefits, getEnabledComponents } from "@/config/components";
import { openGraphConfig } from "@/config/opengraph";
import { sectionNotes } from "@/config/section-notes";
import { siteConfig } from "@/config/site";

const PAGE_URL = `${siteConfig.meta.url}/components`;
const PAGE_DESCRIPTION = openGraphConfig.routes.components.description;

export const metadata: Metadata = {
  title: openGraphConfig.routes.components.title,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: "website",
    title: "Components | Aditya Ojha",
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: siteConfig.meta.shortTitle,
  },
  twitter: {
    card: "summary_large_image",
    title: "Components | Aditya Ojha",
    description: PAGE_DESCRIPTION,
  },
};

function buildJsonLd(components: ReturnType<typeof getEnabledComponents>) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE_URL}#breadcrumb`,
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
            item: PAGE_URL,
          },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${PAGE_URL}#webpage`,
        url: PAGE_URL,
        name: "Components | Aditya Ojha",
        description: PAGE_DESCRIPTION,
        isPartOf: { "@id": `${siteConfig.meta.url}/#website` },
        about: { "@id": `${siteConfig.meta.url}/#person` },
        breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: components.length,
          itemListElement: components.map((component, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "SoftwareSourceCode",
              name: component.title,
              description: component.summary ?? component.description,
              url: `${PAGE_URL}/${component.id}`,
              programmingLanguage: "TypeScript",
              author: { "@id": `${siteConfig.meta.url}/#person` },
            },
          })),
        },
      },
    ],
  };
}

const benefitIcons = {
  heart: Heart,
  terminal: Terminal,
  code: CodeXml,
  sparkle: Sparkle,
};

export default function ComponentsPage() {
  const components = getEnabledComponents();
  const note = sectionNotes.components;

  return (
    <>
      <ComponentsShell>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildJsonLd(components)).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />

        <section className="border-t border-dashed pt-14">
          <div>
            <p className="px-6 py-2 text-xs">Components</p>
          </div>
          <h1 className="section-heading">
            Drop in.
            <br className="sm:hidden" /> Customize. Ship.
          </h1>

          <ul className="grid gap-x-8 gap-y-5 border-b px-6 py-5 sm:grid-cols-2">
            {componentsPageBenefits.map(({ icon, title, description }) => {
              const Icon = benefitIcons[icon];

              return (
                <li key={icon} className="flex items-start gap-3">
                  <Icon className="mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-sm leading-5 font-medium tracking-tight">
                      {title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <section className="px-6 py-2">
            <RotatingInstallCommand
              className="mt-4"
              ids={components.map((c) => c.id)}
            />
          </section>

          <div aria-hidden="true" className="blueprint-bg h-5 border-t" />

          <section className="relative">
            {note && <SideNote side={note.side}>{note.text}</SideNote>}
            <h2 className="sr-only">Available components</h2>
            <ComponentsCatalog components={components} />
          </section>

          <Suspense fallback={null}>
            <RegistryStatus />
          </Suspense>
        </section>

        <SponsorsSection />
      </ComponentsShell>
      <Footer />
    </>
  );
}
