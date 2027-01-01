import { SiteFrame } from "@/components/frame/site-frame";
import { ComponentsCatalog } from "@/components/showcase/components-catalog";
import { RegistryStatus } from "@/components/showcase/registry-status";
import { RotatingInstallCommand } from "@/components/showcase/rotating-install-command";
import { getEnabledComponents } from "@/config/components";
import { openGraphConfig } from "@/config/opengraph";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: openGraphConfig.routes.components.title,
  description: openGraphConfig.routes.components.description,
  alternates: {
    canonical: "/components",
  },
  openGraph: {
    title: "Components | Aditya Ojha",
    description: openGraphConfig.routes.components.description,
    url: "/components",
  },
  twitter: {
    card: "summary_large_image",
    title: "Components | Aditya Ojha",
    description: openGraphConfig.routes.components.description,
  },
};

export default function ComponentsPage() {
  const components = getEnabledComponents();
  return (
    <SiteFrame>
      <section id="components" className="space-y-8">
        <h1 className="text-xl font-normal">Components you can try and install</h1>
        <RotatingInstallCommand ids={components.map((component) => component.id)} />
        <ComponentsCatalog components={components} />
        <RegistryStatus />
      </section>
    </SiteFrame>
  );
}
