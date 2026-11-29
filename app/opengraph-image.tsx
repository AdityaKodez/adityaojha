import { siteConfig } from "@/config/site";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const alt = siteConfig.meta.ogImage.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const artwork = await readFile(
    path.join(process.cwd(), "public/images/og/home.png"),
  );

  return new Response(new Uint8Array(artwork), {
    headers: { "Content-Type": contentType },
  });
}
