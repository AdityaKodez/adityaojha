import { MotionProvider } from "@/components/shared/motion-provider";
import { SiteNavbar } from "@/components/frame/site-navbar";
import { siteConfig } from "@/config/site";
import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClaimForm } from "./claim-form";

const PAGE_URL = `${siteConfig.meta.url}/sponsor/claim`;

export const metadata: Metadata = {
  title: "Claim Your Seat",
  description:
    "You paid for a supporter spot. Add your display name, link, and logo.",
  openGraph: {
    type: "website",
    title: "Claim Your Seat | Aditya Ojha",
    description:
      "You paid for a supporter spot. Add your display name, link, and logo.",
    url: `${siteConfig.meta.url}/sponsor/claim`,
    siteName: siteConfig.meta.shortTitle,
  },
  twitter: {
    card: "summary_large_image",
    title: "Claim Your Seat | Aditya Ojha",
    description:
      "You paid for a supporter spot. Add your display name, link, and logo.",
  },
  alternates: {
    canonical: PAGE_URL,
  },
  robots: { index: false, follow: true },
};

/** Keep in sync with COLUMN in claim-form.tsx. */
const COLUMN = "mx-auto w-full max-w-[30.5rem]";

export default function SponsorClaimPage() {
  return (
    <>
      <SiteNavbar placement="page" />
      <main
        id="main-content"
        className="relative flex min-h-dvh flex-col justify-center overflow-x-clip bg-background px-5 pt-24 pb-24 md:pb-12"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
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
                      name: "Sponsor",
                      item: `${siteConfig.meta.url}/sponsor`,
                    },
                    {
                      "@type": "ListItem",
                      position: 3,
                      name: "Claim Your Seat",
                      item: PAGE_URL,
                    },
                  ],
                },
                {
                  "@type": "WebPage",
                  "@id": `${PAGE_URL}#webpage`,
                  url: PAGE_URL,
                  name: "Claim Your Seat | Aditya Ojha",
                  isPartOf: { "@id": `${siteConfig.meta.url}/#website` },
                  breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
                },
              ],
            }).replace(/</g, "\\u003c"),
          }}
        />

        <header className={COLUMN}>
          <Link
            href="/sponsor"
            className="mb-8 inline-flex min-h-11 items-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <span className="text-base leading-none">Sponsor</span>
          </Link>
          <h1 className="text-2xl font-medium leading-6 text-foreground">
            Claim your seat
          </h1>
          <p className="pb-8 text-pretty text-[15px] leading-6 text-muted-foreground">
            Add your name, a link and a logo so people know who helps keep the
            work independent.
          </p>
        </header>

        {/* Keep the search-param reader behind Suspense for static rendering. */}
        <Suspense
          fallback={
            <div role="status" className={COLUMN}>
              <div aria-hidden className="flex flex-col gap-5">
                <div className="h-5 w-40 rounded-full bg-muted" />
                <div className="h-11 rounded-full bg-muted/60" />
                <div className="h-11 rounded-full bg-muted/60" />
                <div className="h-14 rounded-full bg-muted/40" />
              </div>
              <span className="sr-only">Loading your seat details…</span>
            </div>
          }
        >
          <MotionProvider>
            <ClaimForm />
          </MotionProvider>
        </Suspense>
      </main>
    </>
  );
}
