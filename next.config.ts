import type { NextConfig } from "next";
import { API_ROBOTS_TAG } from "./lib/api-robots";

// <!-- next-upgrade: security; path="." -->
const isDev = process.env.NODE_ENV === "development";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://us-assets.i.posthog.com https://eu-assets.i.posthog.com https://talvess.vercel.app https://collect.tracwell.app`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://i.scdn.co https://cdn.discordapp.com https://wsrv.nl https://flagcdn.com https://us.i.posthog.com https://eu.i.posthog.com",
      "font-src 'self' data:",
      "connect-src 'self' https://api.github.com https://va.vercel-scripts.com https://vitals.vercel-insights.com https://us.i.posthog.com https://us-assets.i.posthog.com https://eu.i.posthog.com https://eu-assets.i.posthog.com https://talvess.vercel.app https://collect.tracwell.app",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/**": ["./lib/fonts/**/*"],
    "/opengraph-image": ["./public/images/og/home.png"],
    "/**/opengraph-image": ["./public/images/og/clouds.png", "./public/favicon.svg"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { hostname: "i.scdn.co" },
      { hostname: "cdn.discordapp.com" },
      { hostname: "wsrv.nl" },
    ],
  },
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: [
      "lucide-react",
      "react-icons",
      "motion",
      "radix-ui",
      "@base-ui/react",
      "trazo-stickers",
      "scribbles-icons",
    ],
  },
  async redirects() {
    return [{ source: "/books", destination: "/library", permanent: true }];
  },
  async headers() {
    const staticAssetCache = [
      {
        key: "Cache-Control",
        value: "public, max-age=604800, stale-while-revalidate=2592000",
      },
    ];
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/api/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: API_ROBOTS_TAG,
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: staticAssetCache,
      },
      {
        source: "/images/:path*",
        headers: staticAssetCache,
      },
      {
        source: "/testimonial/:path*",
        headers: staticAssetCache,
      },
      {
        source: "/sponsors/:path*",
        headers: staticAssetCache,
      },
    ];
  },
};

export default nextConfig;
