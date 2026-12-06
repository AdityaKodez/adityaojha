"use client";

import { CodeBlock } from "@/components/ui/code-block";

const AVATAR_EXAMPLE = `import Avatar from "@winkfold/avatars";

export function UserAvatar() {
  return (
    <Avatar
      name="Maria Mitchell"
      variant="blocks"
      size={56}
      interactive
    />
  );
}`;

export function CodeBlockDemo() {
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-md gap-3 px-3 py-7 sm:px-5">
      <CodeBlock language="tsx" filename="user-avatar.tsx" code={AVATAR_EXAMPLE} />
      <CodeBlock language="bash" code="npx shadcn add @akoder/code-block" compact />
    </div>
  );
}
