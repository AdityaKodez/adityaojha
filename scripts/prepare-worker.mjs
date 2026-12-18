import { writeFileSync } from "node:fs";

// OpenNext embeds all local .env files, including development credentials.
// Use only Worker bindings at runtime. Public variables are inlined by Next.
writeFileSync(
  ".open-next/cloudflare/next-env.mjs",
  ["production", "development", "test"]
    .map((mode) => `export const ${mode} = {};\n`)
    .join(""),
);
