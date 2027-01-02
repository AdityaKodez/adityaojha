import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import sitemap from "@/app/sitemap";
import { openGraphConfig } from "@/config/opengraph";
import { siteUrl } from "@/config/registry";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";
import nextConfig from "@/next.config";

const ROOT = process.cwd();

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8");
}

describe("the /library route entries", () => {
  it("sitemap() includes the library page", () => {
    const urls = sitemap().map((entry) => entry.url);
    assert.ok(urls.includes(`${siteUrl}/library`), "sitemap missing /library");
  });

  it("permanently redirects the old /books address", async () => {
    const redirects = await nextConfig.redirects?.();
    assert.deepEqual(redirects, [
      { source: "/books", destination: "/library", permanent: true },
    ]);
  });

  it("llms.txt links to the library page", () => {
    const indexTxt = buildLlmsTxt();
    assert.ok(
      indexTxt.includes(`${siteUrl}/library`),
      "llms.txt missing the Library link",
    );
    assert.match(indexTxt, /\[Library\]/);
  });

  it("llms-full.txt lists the library page and its bookmarks", async () => {
    const fullTxt = await buildLlmsFullTxt();
    assert.ok(
      fullTxt.includes(`${siteUrl}/library`),
      "llms-full.txt missing the Library entry",
    );
    assert.match(fullTxt, /\[Attention Is All You Need\]\(https:\/\/arxiv\.org/);
  });

  it("openGraphConfig carries a library entry with a title and description", () => {
    const library = openGraphConfig.routes.library;
    assert.ok(library, "openGraphConfig.routes.library is missing");
    assert.equal(typeof library.title, "string");
    assert.ok(library.title.length > 0);
    assert.equal(typeof library.description, "string");
    assert.ok(library.description.length > 0);
  });

  it("ships a library share image route", () => {
    const source = read("app/library/opengraph-image.tsx");
    assert.match(
      source,
      /renderOgCard\(\s*openGraphConfig\.routes\.library\.title,\s*openGraphConfig\.routes\.library\.description,?\s*\)/,
    );
  });

  it("ships the Figtree font used by the share images with its licence", () => {
    const font = readFileSync(path.join(ROOT, "lib/fonts/Figtree-Medium.ttf"));
    assert.ok(font.length > 20000, "Figtree TTF looks truncated");
    const licence = read("lib/fonts/Figtree-OFL.txt");
    assert.match(licence, /SIL OPEN FONT LICENSE/i);
  });

  it("renders share images with the ao mark, not the old single-letter favicon", () => {
    const card = read("lib/og/card.tsx");
    assert.match(card, /Figtree/);
    assert.match(card, /<AoLogo /);
    assert.equal(openGraphConfig.colors.foreground, "rgb(0, 0, 0)");
    assert.equal(openGraphConfig.colors.background, "rgb(255, 255, 255)");
    assert.equal(
      card.includes("public/favicon.svg"),
      false,
      "share images must not reuse the old single-letter favicon",
    );
  });

  it("keeps the home share image as a static png", () => {
    const home = readFileSync(path.join(ROOT, "public/images/og/home.png"));
    // PNG magic bytes.
    assert.equal(home[0], 0x89);
    assert.equal(home[1], 0x50);
    assert.ok(
      home.length > 5000,
      "home.png looks too small for a 1200x630 card",
    );
  });
});
