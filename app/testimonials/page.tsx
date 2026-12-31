import { SiteFrame } from "@/components/frame/site-frame";
import { TestimonialsGrid } from "@/components/landing/testimonials-grid";
import { getAllTestimonials } from "@/config/testimonials";
import { openGraphConfig } from "@/config/opengraph";
import { siteConfig } from "@/config/site";
import { Metadata } from "next";

const PAGE_URL = `${siteConfig.meta.url}/testimonials`;

const PAGE_DESCRIPTION = openGraphConfig.routes.testimonials.description;

export const metadata: Metadata = {
  title: "Testimonials",
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: "website",
    title: "Testimonials | Aditya Ojha",
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: siteConfig.meta.shortTitle,
  },
  twitter: {
    card: "summary_large_image",
    title: "Testimonials | Aditya Ojha",
    description: PAGE_DESCRIPTION,
  },
};

/**
 * Collection page plus a breadcrumb, wired into the WebSite and Person nodes
 * the root layout already publishes. The quotes are typed as Quotation inside
 * an ItemList: Review and AggregateRating are deliberately absent, since
 * Google treats reviews hosted on the subject's own site as self-serving.
 */
function buildJsonLd(testimonials: ReturnType<typeof getAllTestimonials>) {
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
            name: "Testimonials",
            item: PAGE_URL,
          },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${PAGE_URL}#webpage`,
        url: PAGE_URL,
        name: "Testimonials | Aditya Ojha",
        description: PAGE_DESCRIPTION,
        isPartOf: { "@id": `${siteConfig.meta.url}/#website` },
        about: { "@id": `${siteConfig.meta.url}/#person` },
        breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: testimonials.length,
          itemListElement: testimonials.map((testimonial, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "Quotation",
              text: testimonial.content,
              author: {
                "@type": "Person",
                name: testimonial.name,
                jobTitle: testimonial.role,
              },
            },
          })),
        },
      },
    ],
  };
}

export default function TestimonialsPage() {
  const testimonials = getAllTestimonials();

  return (
    <SiteFrame variant="page">
      <div className="relative flex flex-col gap-y-4 overflow-x-clip bg-background">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildJsonLd(testimonials)).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />

        <section>
          <h1 className="mb-8 text-xl font-medium">Kind words</h1>
          <TestimonialsGrid testimonials={testimonials} />
        </section>
      </div>
    </SiteFrame>
  );
}
