import assert from "node:assert/strict";
import { describe, it } from "node:test";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { getEnabledComponents } from "@/config/components";
import { projectsConfig } from "@/config/projects";
import { siteUrl } from "@/config/registry";
import { buildLlmsFullTxt, buildLlmsTxt, llmsRoutes } from "@/lib/llms";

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
