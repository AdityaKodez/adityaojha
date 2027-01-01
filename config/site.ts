import {
  bannerClientConfig,
  personalClientConfig,
  siteUrl,
} from "@/config/site-client";
import type {
  AboutItem,
  PortfolioConfig,
} from "@/config/types";

export const aboutItems: AboutItem[] = [
  {
    id: "build",
    lead: "I'm Aditya. I build SaaS products",
    illustration: "browser",
    body: "from the first rough idea to product flows, data models, and the moment real people use them.",
  },
  {
    id: "share",
    lead: "I share the decisions, mistakes, and lessons",
    illustration: "notebook",
    body: "along the way, because the process is often more useful than a polished launch announcement.",
  },
  {
    id: "learn",
    lead: "Right now, I'm shipping small, useful software",
    illustration: "plane",
    body: "and becoming a sharper product engineer with every release.",
  },
];

export const siteConfig: PortfolioConfig = {
  meta: {
    url: siteUrl,
    title: "Aditya Ojha | Building SaaS in Public",
    titleTemplate: "%s | Aditya Ojha",
    shortTitle: "Aditya Ojha",
    description:
      "Aditya builds SaaS products end to end and shares the product decisions, technical tradeoffs, mistakes, and lessons in public.",
    keywords: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Product Development",
      "India",
      "Aditya",
      "Aditya Ojha",
      "AdityaKodez",
      "SaaS",
    ],
    authors: [{ name: "Aditya", url: siteUrl }],
    creator: "Aditya",
    publisher: "Aditya",
    classification: "Portfolio",
    category: "technology",
    locale: "en_US",
    ogImage: {
      url: "/opengraph-image",
      width: 1200,
      height: 630,
      alt: "A letter from Aditya Ojha with the ao logo and his signature on white",
    },
    twitterCreator: "@AdiKodez",
    icon: "/favicon.svg",
    appleIcon: "/apple-touch-icon.png",
    googleVerification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? "",
    manifest: {
      name: "Aditya Ojha | Building SaaS in Public",
      short_name: "Aditya",
      description: "Aditya builds SaaS products and shares the process in public.",
      start_url: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#000000",
      icons: [
        {
          src: "/favicon.ico",
          sizes: "any",
          type: "image/x-icon",
        },
        {
          src: "/android-chrome-192x192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/android-chrome-512x512.png",
          sizes: "512x512",
          type: "image/png",
        },
      ],
    },
    robots: {
      rules: {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
      sitemap: `${siteUrl}/sitemap.xml`,
    },
    sitemap: [
      { url: siteUrl, changeFrequency: "monthly", priority: 1 },
      {
        url: `${siteUrl}/testimonials`,
        changeFrequency: "monthly",
        priority: 0.6,
      },
      {
        url: `${siteUrl}/books`,
        changeFrequency: "monthly",
        priority: 0.6,
      },
      {
        url: `${siteUrl}/sponsor`,
        changeFrequency: "monthly",
        priority: 0.6,
      },
    ],
  },
  personal: personalClientConfig,
  banner: bannerClientConfig,
  about: {
    title: "Hello there !",
    body: aboutItems.map(({ lead, body }) => `${lead} ${body}`).join(" "),
  },
};
