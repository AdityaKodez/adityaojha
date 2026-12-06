## Usage

```tsx
import { CodeBlock } from "@/components/ui/code-block";

export function Example() {
  return (
    <CodeBlock
      language="tsx"
      filename="hello.tsx"
      code={'export const Hello = () => <p>Hello, world!</p>;'}
    />
  );
}
```

## Compact commands

Use `compact` for short commands and inline examples. It places the copy button beside the code.

```tsx
<CodeBlock language="bash" code="npx shadcn add @akoder/code-block" compact />
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | Required | Snippet to highlight and copy. Leading and trailing line breaks are trimmed. |
| `language` | `CodeLanguage` | Required | One of `tsx`, `jsx`, `ts`, `js`, `bash`, `json`, `html` or `css`. |
| `label` | `string` | Language name | Overrides the header text and the accessible name for the snippet. |
| `filename` | `string` | | Optional filename shown in the full header. |
| `compact` | `boolean` | `false` | Hides the header and moves the copy button beside the code. |

The three source files include the stylesheet and a lightweight tokenizer. Dark mode follows a parent `.dark` class. Long lines scroll horizontally, and the copy button respects reduced motion. Clipboard access requires a secure context such as HTTPS or localhost.
