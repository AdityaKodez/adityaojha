import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { siteConfig } from "@/config/site";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";

const OFFER =
  /mvp development|mvp engagement|minimum engagement|typical mvp|founder-led|saas mvp|\$700|\$2\.5k|how a project runs|## services|## engagement/i;

describe("the site does not sell services", () => {
  it("keeps offers and pricing out of llms.txt and llms-full.txt", async () => {
    assert.doesNotMatch(buildLlmsTxt(), OFFER);
    assert.doesNotMatch(await buildLlmsFullTxt(), OFFER);
  });

  it("keeps offers out of the structured data, keywords, and project pages", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");
    assert.doesNotMatch(layout, /makesOffer|PriceSpecification|MVP/);
    assert.doesNotMatch(siteConfig.meta.keywords.join("\n"), /mvp|founder/i);
    const project = readFileSync("app/project/[id]/project-content.tsx", "utf8");
    assert.doesNotMatch(project, /mvp/i);
  });
});
