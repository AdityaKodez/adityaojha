"use client";

import {
  CodeBlock,
  type CodeBlockProps,
  type CodeLanguage,
} from "@/components/ui/code-block";

const CODE_EXAMPLES: Record<CodeLanguage, string> = {
  tsx: `import Avatar from "@winkfold/avatars";

export function UserAvatar() {
  return (
    <Avatar
      name="Maria Mitchell"
      variant="blocks"
      size={56}
      interactive
    />
  );
}`,
  jsx: `export function Greeting({ name }) {
  return <p>Hello, {name}.</p>;
}`,
  ts: `export type RegistryItem = {
  name: string;
  dependencies: string[];
  files: string[];
};

export function formatInstall(name: string) {
  return \`npx shadcn add @akoder/\${name}\`;
}`,
  js: `export function formatInstall(name) {
  return "npx shadcn add @akoder/" + name;
}`,
  bash: `npx shadcn add @akoder/code-block
npm run dev`,
  json: `{
  "$schema": "https://ui.shadcn.com/schema.json",
  "registries": {
    "@akoder": "https://akoder.xyz/r/{name}.json"
  }
}`,
  html: `<section aria-label="Snippet">
  <pre><code>Hello, world.</code></pre>
</section>`,
  css: `.tray {
  border-radius: 0.75rem;
  background: var(--muted);
}`,
};

const COMPACT_EXAMPLES: Partial<Record<CodeLanguage, string>> = {
  tsx: "export const UserAvatar = () => <Avatar name=\"Maria\" />;",
  ts: "const url = `https://akoder.xyz/r/${name}.json`;",
  bash: "npx shadcn add @akoder/code-block",
  json: '{ "registry": "@akoder", "version": "1.0.0" }',
};

export function CodeBlockDemo(props: Partial<CodeBlockProps> = {}) {
  const language = props.language ?? "tsx";
  const compact = props.compact ?? false;
  const filename = "filename" in props ? props.filename : "user-avatar.tsx";
  const code = compact
    ? (COMPACT_EXAMPLES[language] ?? CODE_EXAMPLES[language])
    : CODE_EXAMPLES[language];
  const showSecondaryCompact =
    language === "tsx" && !compact && filename === "user-avatar.tsx";

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-md gap-3 px-3 py-7 sm:px-5">
      <CodeBlock
        language={language}
        filename={compact ? undefined : filename}
        code={code}
        compact={compact}
      />
      {showSecondaryCompact ? (
        <CodeBlock
          language="bash"
          code="npx shadcn add @akoder/code-block"
          compact
        />
      ) : null}
    </div>
  );
}
