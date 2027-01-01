import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();

describe("site icon sprites", () => {
  it("version every sprite URL by its current contents, so caches never serve a stale sprite", async () => {
    const { spriteVersions } = await import(
      "@/components/shared/site-icon-versions"
    );
    for (const sprite of ["site-icons", "sponsor-icons", "extra-icons"]) {
      const source = readFileSync(
        path.join(ROOT, "public", "icons", `${sprite}.svg`),
      );
      const expected = createHash("sha256")
        .update(source)
        .digest("hex")
        .slice(0, 10);
      assert.equal(
        spriteVersions[sprite as keyof typeof spriteVersions],
        expected,
        `${sprite} version is stale, run node scripts/build-site-icons.mjs`,
      );
    }
  });
});
