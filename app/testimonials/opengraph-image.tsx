import { openGraphConfig } from "@/config/opengraph";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/card";

export const runtime = "nodejs";
export const alt = "Testimonials about Aditya Ojha's work";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard(
    openGraphConfig.routes.testimonials.title,
    openGraphConfig.routes.testimonials.description,
  );
}
