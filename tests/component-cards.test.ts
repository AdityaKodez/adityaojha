import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8");
}

describe("live component cards", () => {
  it("press-to-play covers exactly snake and command-palette", async () => {
    const { PRESS_TO_PLAY } =
      await import("@/components/showcase/press-to-play");
    assert.deepEqual([...PRESS_TO_PLAY].sort(), ["command-palette", "snake"]);
  });

  it("registers a demo for every enabled component", async () => {
    const { getEnabledComponents } = await import("@/config/components");
    const demoSource = read(
      path.join("components", "showcase", "component-demo.tsx"),
    );
    for (const entry of getEnabledComponents()) {
      // Keys appear bare for single-word ids and quoted for hyphenated ones.
      const keyPattern = new RegExp(`(?:^|[\\s{])"?${entry.id}"?\\s*:`, "m");
      assert.ok(
        keyPattern.test(demoSource),
        `component-demo.tsx has no demo registered for ${entry.id}`,
      );
    }
  });

  it("paints the stage without borders, outlines or shadows", () => {
    const css = read(
      path.join("components", "showcase", "showcase.module.css"),
    );
    // Drop entire :focus-visible rules before scanning for outlines: focus
    // rings are the one place an outline is required.
    const withoutFocusVisible = css.replace(
      /[^{}]+:focus-visible[^{}]*\{[^}]*\}/g,
      "",
    );
    // Border radii are the shape of the card and stay allowed.
    const withoutRadii = css.replace(/border[a-z-]*radius\s*:[^;]+;/g, "");
    assert.equal(
      /(^|[\s{;])border\s*:/.test(withoutRadii) ||
        /(^|[\s{;])border-(?!radius)[a-z-]+\s*:/.test(withoutRadii),
      false,
      "showcase.module.css must not paint any border",
    );
    assert.equal(
      /(^|[\s{;])box-shadow\s*:/.test(css),
      false,
      "showcase.module.css must not paint any box-shadow",
    );
    assert.equal(
      /(^|[\s{;])outline\s*:/.test(withoutFocusVisible) ||
        /(^|[\s{;])outline-[a-z]+\s*:/.test(withoutFocusVisible),
      false,
      "showcase.module.css must not paint outlines outside :focus-visible",
    );
  });

  it("keeps the old preview colors and fonts around the demo", () => {
    const stage = read(path.join("components", "showcase", "live-stage.tsx"));
    assert.match(stage, /component-preview/);
    assert.match(stage, /previewFontClassName/);
    // The shared set is re-exported here, so both import paths stay identical.
    assert.match(stage, /export \{ PRESS_TO_PLAY \} from "\.\/press-to-play"/);
  });

  it("mounts demos lazily through an intersection observer", () => {
    const stage = read(path.join("components", "showcase", "live-stage.tsx"));
    assert.match(stage, /IntersectionObserver/);
    // 400px of lookahead so mounting never pops in view.
    assert.match(stage, /400px/);
  });

  it("lets vertical swipes scroll the page over live stages", () => {
    const css = read(
      path.join("components", "showcase", "showcase.module.css"),
    );
    assert.match(css, /touch-action:\s*pan-y/);
  });

  it("lays the catalog out in two columns from 1080px", () => {
    const catalog = read(
      path.join("components", "showcase", "components-catalog.tsx"),
    );
    assert.match(catalog, /1080px/);
    assert.match(catalog, /grid-cols-2/);
  });
});
