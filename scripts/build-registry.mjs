import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const registryPath = path.join(root, "registry.json");
const publicRDir = path.join(root, "public", "r");
const checkOnly = process.argv.includes("--check");

function normalizeLF(text) {
  return text.replace(/\r\n/g, "\n");
}

const registry = JSON.parse(readFileSync(registryPath, "utf-8"));

const outputs = new Map();

// 1. Prepare public/r/registry.json
outputs.set("registry.json", JSON.stringify(registry, null, 2));

// 2. Prepare each item for public/r/<name>.json
for (const item of registry.items) {
  const itemWithContent = {
    ...item,
    files: item.files.map((file) => {
      const filePath = path.join(root, file.path);
      const content = normalizeLF(readFileSync(filePath, "utf-8"));
      return {
        path: file.path,
        content,
        type: file.type || "registry:ui",
        ...(file.target ? { target: file.target } : {}),
      };
    }),
  };

  outputs.set(`${item.name}.json`, JSON.stringify(itemWithContent, null, 2));
}

if (checkOnly) {
  const drift = [];

  for (const [fileName, expected] of outputs) {
    const targetPath = path.join(publicRDir, fileName);
    if (!existsSync(targetPath)) {
      drift.push(`missing: public/r/${fileName}`);
      continue;
    }
    const actual = readFileSync(targetPath, "utf-8");
    if (actual !== expected) {
      drift.push(`out of date: public/r/${fileName}`);
    }
  }

  if (existsSync(publicRDir)) {
    for (const entry of readdirSync(publicRDir)) {
      if (entry.endsWith(".json") && !outputs.has(entry)) {
        drift.push(`unexpected: public/r/${entry}`);
      }
    }
  }

  if (drift.length > 0) {
    console.error("Registry drift detected in public/r/:");
    for (const issue of drift) {
      console.error(`  - ${issue}`);
    }
    console.error("Run `npm run registry:build` to regenerate public/r/.");
    process.exit(1);
  }

  console.log(`Registry check passed (${outputs.size} files up to date).`);
  process.exit(0);
}

mkdirSync(publicRDir, { recursive: true });

for (const entry of readdirSync(publicRDir)) {
  if (entry.endsWith(".json") && !outputs.has(entry)) {
    unlinkSync(path.join(publicRDir, entry));
    console.log(`Removed stale public/r/${entry}`);
  }
}

for (const [fileName, content] of outputs) {
  writeFileSync(path.join(publicRDir, fileName), content, "utf-8");
  console.log(`Emitted public/r/${fileName}`);
}

console.log(`Successfully built ${registry.items.length} registry items.`);
