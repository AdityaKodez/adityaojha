import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import sitemap from "@/app/sitemap";
import { openGraphConfig } from "@/config/opengraph";
import { siteUrl } from "@/config/registry";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";

const ROOT = process.cwd();

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8");
}

describe("the /books route entries", () => {
  it("sitemap() includes the books page", () => {
    const urls = sitemap().map((entry) => entry.url);
    assert.ok(urls.includes(`${siteUrl}/books`), "sitemap missing /books");
  });

  it("llms.txt links to the books page", () => {
    const indexTxt = buildLlmsTxt();
    assert.ok(
      indexTxt.includes(`${siteUrl}/books`),
      "llms.txt missing the Books link",
    );
    assert.match(indexTxt, /\[Books\]/);
  });

  it("llms-full.txt lists the books page", async () => {
    const fullTxt = await buildLlmsFullTxt();
    assert.ok(
      fullTxt.includes(`${siteUrl}/books`),
      "llms-full.txt missing the Books entry",
    );
  });

  it("openGraphConfig carries a books entry with a title and description", () => {
    const books = openGraphConfig.routes.books;
    assert.ok(books, "openGraphConfig.routes.books is missing");
    assert.equal(typeof books.title, "string");
    assert.ok(books.title.length > 0);
    assert.equal(typeof books.description, "string");
    assert.ok(books.description.length > 0);
  });

  it("ships a books share image route", () => {
    const source = read("app/books/opengraph-image.tsx");
    assert.match(
      source,
      /renderOgCard\(openGraphConfig\.routes\.books\.title\)/,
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
    assert.equal(openGraphConfig.colors.foreground, "rgb(255, 255, 255)");
    assert.equal(openGraphConfig.colors.background, "rgb(0, 0, 0)");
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
