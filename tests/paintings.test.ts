import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();
const MAX_BYTES = 350 * 1024;

function webpSize(filePath: string): { width: number; height: number } {
  const buffer = readFileSync(filePath);
  assert.equal(buffer.toString("ascii", 0, 4), "RIFF");
  assert.equal(buffer.toString("ascii", 8, 12), "WEBP");
  const kind = buffer.toString("ascii", 12, 16);
  if (kind === "VP8 ") {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (kind === "VP8L") {
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8X") {
    return {
      width: (buffer.readUIntLE(24, 3)) + 1,
      height: (buffer.readUIntLE(27, 3)) + 1,
    };
  }
  throw new Error(`Unknown WebP chunk ${kind}`);
}

describe("config/paintings", () => {
  it("every enabled project has a painting on disk under 350 kB at about 1.87:1", async () => {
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

      const filePath = path.join(ROOT, "public", painting.src.replace(/^\//, ""));
      assert.ok(existsSync(filePath), `missing file ${painting.src}`);
      const bytes = readFileSync(filePath).byteLength;
      assert.ok(
        bytes < MAX_BYTES,
        `${painting.src} is ${Math.round(bytes / 1024)} kB, over 350 kB`,
      );

      const { width, height } = webpSize(filePath);
      assert.ok(Math.abs(width / height - 1.87) < 0.02, `${painting.src} is not 1.87:1`);
    }
  });

  it("getPainting returns null for unknown projects", async () => {
    const { getPainting } = await import("@/config/paintings");
    assert.equal(getPainting("not-a-project"), null);
  });
});
