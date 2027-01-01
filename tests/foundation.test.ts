import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf-8");
}

/** Extract the body of a single flat rule like `:root { ... }` (no nested braces). */
function ruleBody(css: string, selectorPattern: RegExp): string {
  const match = css.match(selectorPattern);
  assert.ok(match, `selector ${selectorPattern} not found`);
  const open = css.indexOf("{", (match.index ?? 0) + match[0].length);
  assert.ok(open !== -1, `no block after ${selectorPattern}`);
  const close = css.indexOf("}", open);
  assert.ok(close !== -1, `no closing brace for ${selectorPattern}`);
  return css.slice(open + 1, close);
}

describe("redesign foundation tokens", () => {
  const globals = read(path.join("app", "globals.css"));
  const previewPath = path.join("app", "component-preview.css");
  let preview = "";
  try {
    preview = read(previewPath);
  } catch {
    preview = "";
  }

  it("maps light tokens to the black and white palette", () => {
    const root = ruleBody(globals, /(^|\n):root\s*(?=\{)/);
    assert.match(root, /--background:\s*#ffffff/);
    assert.match(root, /--foreground:\s*#000000/);
    assert.match(root, /--muted:\s*#f4f4f4/);
    assert.match(root, /--border:\s*#e4e4e4/);
    assert.match(root, /--muted-foreground:\s*#666666/);
    assert.match(root, /--primary:\s*#000000/);
    assert.match(root, /--primary-foreground:\s*#ffffff/);
  });

  it("maps dark tokens to the black and white palette", () => {
    const dark = ruleBody(globals, /(^|\n)\.dark\s*(?=\{)/);
    assert.match(dark, /--background:\s*#000000/);
    assert.match(dark, /--foreground:\s*#ffffff/);
    assert.match(dark, /--muted:\s*#141414/);
    assert.match(dark, /--border:\s*#262626/);
    assert.match(dark, /--muted-foreground:\s*#999999/);
    assert.match(dark, /--primary:\s*#ffffff/);
    assert.match(dark, /--primary-foreground:\s*#000000/);
  });

  it("keeps site imagery colourful by default", () => {
    for (const file of [
      path.join("components", "frame", "frame.module.css"),
      path.join("components", "work", "project-plate.module.css"),
      path.join("components", "landing", "testimonials-grid.tsx"),
      path.join("components", "ui", "bookshelf.module.css"),
    ]) {
      assert.doesNotMatch(read(file), /grayscale/);
    }
  });

  it("scopes the pre-redesign colors inside .component-preview", () => {
    const light = ruleBody(preview, /(^|\n)\.component-preview\s*(?=\{)/);
    assert.match(light, /--primary:\s*oklch\(0\.488 0\.243 264\.376\)/);
    const dark = ruleBody(preview, /(^|\n)\.dark \.component-preview\s*(?=\{)/);
    assert.match(dark, /--primary:\s*oklch\(0\.707 0\.165 254\.624\)/);
  });

  it("keeps the pre-redesign fonts available inside .component-preview", () => {
    const light = ruleBody(preview, /(^|\n)\.component-preview\s*(?=\{)/);
    assert.match(light, /--font-sans:\s*var\(--font-dm-sans\)/);
    assert.match(light, /font-family:\s*var\(--font-sans\)/);
  });

  it("imports the preview token scope from globals.css", () => {
    assert.match(globals, /@import\s+["']\.\/component-preview\.css["']/);
  });

  it("ships a theme-aware favicon.svg", () => {
    const favicon = read(path.join("public", "favicon.svg"));
    assert.match(favicon, /prefers-color-scheme/);
  });
});
