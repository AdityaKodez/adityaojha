import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();
const MAX_BYTES = 90 * 1024;

describe("config/paintings", () => {
  it("every enabled project has a code-drawn SVG painting at 1.87:1", async () => {
    const { projectsConfig } = await import("@/config/projects");
    const { getPainting } = await import("@/config/paintings");
    const enabled = projectsConfig.filter((project) => project.enabled !== false);
    assert.ok(enabled.length >= 8);

    for (const project of enabled) {
      const painting = getPainting(project.id);
      assert.ok(painting, `no painting for ${project.id}`);
      assert.ok(painting.title.length > 0);
      assert.ok(painting.artist.length > 0);
      assert.ok(painting.year.length > 0);
      assert.ok(Number.isSafeInteger(painting.metObjectId));
      assert.match(painting.src, /\.svg$/);

      const filePath = path.join(ROOT, "public", painting.src.replace(/^\//, ""));
      assert.ok(existsSync(filePath), `missing file ${painting.src}`);
      const svg = readFileSync(filePath, "utf8");
      assert.ok(svg.length < MAX_BYTES, `${painting.src} is over 90 kB`);
      assert.ok(svg.includes('viewBox="0 0 187 100"'), `${painting.src} is not 1.87:1`);
    }
  });

  it("getPainting returns null for unknown projects", async () => {
    const { getPainting } = await import("@/config/paintings");
    assert.equal(getPainting("not-a-project"), null);
  });
});
