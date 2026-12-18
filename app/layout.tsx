import { BottomNav } from "@/components/landing/bottom-nav";
import { BackToTop } from "@/components/shared/back-to-top";
import { FrameGutters } from "@/components/shared/frame-gutters";
import { PostHogProvider } from "@/components/shared/posthog-provider";
import { SiteHeader } from "@/components/shared/site-header";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { heroConfig } from "@/config/hero";
import { siteConfig } from "@/config/site";
import { socialsConfig } from "@/config/socials";
import { cn } from "@/lib/utils";
import { Analytics } from "@vercel/analytics/next";
import { Metadata, Viewport } from "next";
import Script from "next/script";
import { DM_Sans, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
  ],
};

const DmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.meta.url),
  title: {
    default: siteConfig.meta.title,
    template: siteConfig.meta.titleTemplate,
  },
  description: siteConfig.meta.description,
  keywords: siteConfig.meta.keywords,
  authors: siteConfig.meta.authors,
  creator: siteConfig.meta.creator,
  publisher: siteConfig.meta.publisher,
  classification: siteConfig.meta.classification,
  category: siteConfig.meta.category,
  alternates: {
    canonical: siteConfig.meta.url,
  },
  openGraph: {
    type: "website",
    locale: siteConfig.meta.locale,
    url: siteConfig.meta.url,
    title: siteConfig.meta.title,
    description: siteConfig.meta.description,
    siteName: siteConfig.meta.shortTitle,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.meta.title,
    description: siteConfig.meta.description,
    creator: siteConfig.meta.twitterCreator,
  },
  icons: {
    icon: siteConfig.meta.icon,
    shortcut: siteConfig.meta.icon,
    apple: siteConfig.meta.appleIcon,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: siteConfig.meta.googleVerification || undefined,
  },
};

const portfolioProfileUrl = "https://portfolios.here/aditya-ojha";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteConfig.meta.url}/#website`,
      url: siteConfig.meta.url,
      name: siteConfig.meta.title,
      description: siteConfig.meta.description,
      publisher: {
        "@id": `${siteConfig.meta.url}/#person`,
      },
    },
    {
      "@type": "Person",
      "@id": `${siteConfig.meta.url}/#person`,
      name: siteConfig.personal.fullName,
      alternateName: ["AdityaKodez", "@akoder", "@AdiKodez"],
      url: siteConfig.meta.url,
      jobTitle: "Product Engineer and SaaS Builder",
      description: heroConfig.description,
      knowsAbout: [
        "Next.js",
        "TypeScript",
        "React",
        "Prisma",
        "Tailwind CSS",
        "Node.js",
        "PostgreSQL",
        "AWS",
      ],
      makesOffer: {
        "@type": "Offer",
        name: "SaaS MVP Development",
        description:
          siteConfig.services.items[0] ??
          "Founder-led SaaS MVP builds with auth, onboarding, payments, dashboards, and admin tools.",
        url: siteConfig.meta.url,
        ...(siteConfig.contact.pricingRange
          ? {
              priceCurrency: siteConfig.contact.pricingRange.currency,
              priceSpecification: {
                "@type": "PriceSpecification",
                minPrice: siteConfig.contact.pricingRange.minPrice,
                maxPrice: siteConfig.contact.pricingRange.maxPrice,
                priceCurrency: siteConfig.contact.pricingRange.currency,
              },
            }
          : {}),
        itemOffered: {
          "@type": "Service",
          name: "Founder-Led SaaS MVP Development",
          serviceType: "SaaS MVP Development",
          description: siteConfig.services.items.join(" "),
        },
      },
      sameAs: [
        ...socialsConfig.flatMap((profile) =>
          profile.enabled !== false && profile.action === "external" && profile.href
            ? [profile.href]
            : [],
        ),
        "https://linkedin.com/in/adityakodez",
        portfolioProfileUrl,
      ],
      image: `${siteConfig.meta.url}${siteConfig.personal.avatar.src}`,
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "bg-background font-sans",
        DmSans.variable,
        instrumentSerif.variable,
      )}
      suppressHydrationWarning
    >
      <head>
        <script
          defer
          src="https://collect.tracwell.app/script.js"
          data-project-key="tw_live_3c128cfd52214512ac89ad7ad74003fa"
          data-collection-mode="private"
          data-respect-do-not-track="false"
        />
        <link rel="me" href={portfolioProfileUrl} />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs.txt"
          href="/llms.txt"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      </head>
      <body
        className={`${geistMono.variable} antialiased`}
      >
        <noscript>
          <style>{`.no-js-visible { opacity: 1 !important; transform: none !important; filter: none !important; stroke-dashoffset: 0 !important; stroke-dasharray: none !important; }`}</style>
        </noscript>
        <ThemeProvider>
          <TooltipProvider>
            <PostHogProvider>
              <div data-site-chrome="" className="contents">
                <SiteHeader />
                <FrameGutters />
              </div>
              <div data-site-frame="" className="relative mx-auto w-full max-w-[var(--frame-max-w)]">
                <div data-site-surface="" className="relative w-full border-x bg-muted/20">
                  {children}
                </div>
                <div data-site-chrome="" className="contents">
                  <BottomNav />
                  <BackToTop />
                </div>
              </div>
            </PostHogProvider>
          </TooltipProvider>
        </ThemeProvider>
        {process.env.VERCEL && <Analytics />}
        <Script
          strategy="lazyOnload"
          src="https://talvess.vercel.app/script.js"
          data-website-id="60de5aa9-eea8-4f05-b1d6-8a3d244d5644"
        />
      </body>
    </html>
  );
}
