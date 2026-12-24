import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { getEnabledComponents } from "@/config/components";
import { projectsConfig } from "@/config/projects";
import { siteUrl } from "@/config/registry";
import { buildLlmsFullTxt, buildLlmsTxt, llmsRoutes } from "@/lib/llms";

const ROOT = process.cwd();
const SOURCE_DIRS = ["app", "components"];
const CRAWLABLE_API_HREF =
  /href\s*=\s*(?:\{\s*)?(?:["'`]\/api\/|CHECKOUT_HREF|SPONSOR_CHECKOUT_PATH)/g;

function collectSourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      collectSourceFiles(fullPath, files);
      continue;
    }
    if (/\.(tsx|ts|jsx|js)$/.test(entry)) files.push(fullPath);
  }
  return files;
}

describe("SEO routes and llms.txt generators", () => {
  it("sitemap() returns non-empty, unique, valid HTTPS URLs covering core routes, components, and projects", () => {
    const entries = sitemap();
    assert.ok(entries.length > 0);

    const urls = entries.map((entry) => entry.url);
    assert.equal(new Set(urls).size, urls.length, "sitemap URLs must be unique");

    for (const url of urls) {
      const parsed = new URL(url);
      assert.equal(parsed.protocol, "https:");
      assert.equal(parsed.origin, siteUrl);
    }

    assert.ok(urls.includes(siteUrl));
    assert.ok(urls.includes(`${siteUrl}/components`));
    assert.ok(urls.includes(`${siteUrl}/testimonials`));
    assert.ok(urls.includes(`${siteUrl}/sponsor`));
    assert.equal(
      urls.some((url) => url.includes("/api/")),
      false,
      "sitemap must not list /api/ routes",
    );
    assert.equal(
      urls.includes(`${siteUrl}/sponsor/claim`),
      false,
      "sitemap must not list the noindex claim page",
    );

    for (const component of getEnabledComponents()) {
      assert.ok(
        urls.includes(`${siteUrl}/components/${component.id}`),
        `sitemap missing enabled component ${component.id}`,
      );
    }

    for (const project of projectsConfig.filter((p) => p.enabled !== false)) {
      assert.ok(
        urls.includes(`${siteUrl}/project/${project.id}`),
        `sitemap missing enabled project ${project.id}`,
      );
    }
  });

  it("robots() allows root crawling, disallows /api/, and points to sitemap.xml", () => {
    const result = robots();
    assert.equal(result.sitemap, `${siteUrl}/sitemap.xml`);

    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const wildcardRule = rules.find((rule) => rule.userAgent === "*");
    assert.ok(wildcardRule, "robots must include wildcard userAgent rule");
    assert.equal(wildcardRule.allow, "/");

    const disallowed = Array.isArray(wildcardRule.disallow)
      ? wildcardRule.disallow
      : wildcardRule.disallow
        ? [wildcardRule.disallow]
        : [];
    assert.ok(disallowed.includes("/api/"));
  });

  it("does not expose crawlable anchors to robots-disallowed /api/ routes", () => {
    const offenders: string[] = [];
    for (const dir of SOURCE_DIRS) {
      for (const file of collectSourceFiles(path.join(ROOT, dir))) {
        const source = readFileSync(file, "utf8");
        if (CRAWLABLE_API_HREF.test(source)) {
          offenders.push(path.relative(ROOT, file));
        }
        CRAWLABLE_API_HREF.lastIndex = 0;
      }
    }
    assert.deepEqual(
      offenders,
      [],
      `crawlable /api/ anchors found in: ${offenders.join(", ")}`,
    );
  });

  it("buildLlmsTxt() and buildLlmsFullTxt() emit non-empty markdown with expected routes and no em dashes", async () => {
    const indexTxt = buildLlmsTxt();
    assert.ok(indexTxt.length > 500);
    assert.match(indexTxt, /^# Aditya Ojha\n/);
    assert.ok(indexTxt.includes(llmsRoutes.full));
    assert.ok(indexTxt.includes(`${siteUrl}/r/registry.json`));
    assert.ok(indexTxt.includes(`${siteUrl}/sitemap.xml`));
    assert.equal(indexTxt.includes("\u2014"), false, "llms.txt must not contain em dashes");

    const fullTxt = await buildLlmsFullTxt();
    assert.ok(fullTxt.length > indexTxt.length);
    assert.match(fullTxt, /^# Aditya Ojha\n/);
    assert.ok(fullTxt.includes("## Projects"));
    assert.ok(fullTxt.includes("## Components"));
    assert.equal(fullTxt.includes("\u2014"), false, "llms-full.txt must not contain em dashes");

    for (const component of getEnabledComponents()) {
      assert.ok(
        indexTxt.includes(`${siteUrl}/components/${component.id}`),
        `llms.txt missing component ${component.id}`,
      );
    }
  });
});
