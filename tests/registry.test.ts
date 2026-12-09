import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

interface RegistryFileRef {
  path: string;
  type?: string;
  target?: string;
  content?: string;
}

interface RegistryItem {
  name: string;
  type: string;
  files: RegistryFileRef[];
}

interface RegistryIndex {
  name: string;
  homepage: string;
  items: RegistryItem[];
}

const ROOT = process.cwd();
const PUBLIC_R_DIR = path.join(ROOT, "public", "r");

describe("@akoder registry integrity", () => {
  const rawRootRegistry = readFileSync(path.join(ROOT, "registry.json"), "utf-8");
  const rootRegistry = JSON.parse(rawRootRegistry) as RegistryIndex;

  it("matches registry.json items to public/r/*.json 1:1", () => {
    assert.equal(rootRegistry.name, "akoder");
    assert.equal(rootRegistry.homepage, "https://akoder.xyz");
    assert.ok(rootRegistry.items.length > 0, "registry.json must contain items");

    const itemNames = rootRegistry.items.map((item) => item.name);
    assert.equal(new Set(itemNames).size, itemNames.length, "item names must be unique");

    const expectedFiles = new Set(["registry.json", ...itemNames.map((name) => `${name}.json`)]);
    const actualFiles = new Set(
      readdirSync(PUBLIC_R_DIR).filter((entry) => entry.endsWith(".json")),
    );

    assert.deepEqual(actualFiles, expectedFiles);
  });

  it("keeps public/r/registry.json index in sync with root registry.json", () => {
    const publicIndexRaw = readFileSync(path.join(PUBLIC_R_DIR, "registry.json"), "utf-8");
    assert.equal(publicIndexRaw.includes("\r\n"), false, "public/r/registry.json must use LF line endings");
    assert.deepEqual(JSON.parse(publicIndexRaw), rootRegistry);
  });

  it("publishes valid JSON with LF-only line endings and matching source contents for every item", () => {
    for (const item of rootRegistry.items) {
      const targetPath = path.join(PUBLIC_R_DIR, `${item.name}.json`);
      assert.equal(existsSync(targetPath), true, `missing public/r/${item.name}.json`);

      const raw = readFileSync(targetPath, "utf-8");
      assert.equal(raw.includes("\r\n"), false, `CRLF detected in public/r/${item.name}.json`);

      const published = JSON.parse(raw) as RegistryItem;
      assert.equal(published.name, item.name);
      assert.equal(published.type, item.type);
      assert.equal(published.files.length, item.files.length);

      for (const file of published.files) {
        assert.equal(typeof file.content, "string");
        assert.ok((file.content ?? "").length > 0, `empty content for ${file.path}`);
        assert.equal((file.content ?? "").includes("\r\n"), false, `CRLF in embedded ${file.path}`);

        const diskContent = readFileSync(path.join(ROOT, file.path), "utf-8").replace(/\r\n/g, "\n");
        assert.equal(file.content, diskContent, `drift between ${file.path} and public/r/${item.name}.json`);
      }
    }
  });
});
