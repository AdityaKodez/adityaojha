export type CodeLanguage = "tsx" | "jsx" | "ts" | "js" | "bash" | "json" | "html" | "css";

export type TokenType =
  | "plain"
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "tag"
  | "component"
  | "attr"
  | "fn"
  | "punct"
  | "flag"
  | "property";

export interface SyntaxToken {
  type: TokenType;
  value: string;
}

const JS_KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "default",
  "function",
  "return",
  "const",
  "let",
  "var",
  "type",
  "interface",
  "as",
  "if",
  "else",
  "for",
  "of",
  "in",
  "new",
  "true",
  "false",
  "null",
  "undefined",
  "async",
  "await",
  "typeof",
  "readonly",
]);

const BASH_COMMANDS = new Set([
  "npm",
  "npx",
  "pnpm",
  "yarn",
  "bun",
  "bunx",
  "curl",
  "cd",
  "mkdir",
  "ls",
  "git",
  "node",
]);

const BASH_SUBCOMMANDS = new Set([
  "install",
  "i",
  "add",
  "run",
  "dev",
  "build",
  "start",
  "test",
  "pack",
]);

function tokenizeBash(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const lines = code.split("\n");

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) tokens.push({ type: "plain", value: "\n" });

    let i = 0;
    let isFirstWord = true;
    let expectSubcommand = false;

    while (i < line.length) {
      if (/\s/.test(line[i])) {
        let j = i;
        while (j < line.length && /\s/.test(line[j])) j++;
        tokens.push({ type: "plain", value: line.slice(i, j) });
        i = j;
        continue;
      }

      if (line[i] === "#") {
        tokens.push({ type: "comment", value: line.slice(i) });
        break;
      }

      if (line[i] === '"' || line[i] === "'") {
        const quote = line[i];
        let j = i + 1;
        while (j < line.length && line[j] !== quote) {
          if (line[j] === "\\") j++;
          j++;
        }
        if (j < line.length) j++;
        tokens.push({ type: "string", value: line.slice(i, j) });
        isFirstWord = false;
        expectSubcommand = false;
        i = j;
        continue;
      }

      let j = i;
      while (j < line.length && !/\s/.test(line[j])) j++;
      const word = line.slice(i, j);

      if (isFirstWord && BASH_COMMANDS.has(word)) {
        tokens.push({ type: "fn", value: word });
        isFirstWord = false;
        expectSubcommand = true;
      } else if (expectSubcommand && BASH_SUBCOMMANDS.has(word)) {
        tokens.push({ type: "keyword", value: word });
        expectSubcommand = false;
      } else if (word.startsWith("-")) {
        tokens.push({ type: "flag", value: word });
        expectSubcommand = false;
      } else if (word.startsWith("@") || word.startsWith("http") || word.startsWith("/")) {
        tokens.push({ type: "string", value: word });
        expectSubcommand = false;
      } else {
        tokens.push({ type: "plain", value: word });
        isFirstWord = false;
        expectSubcommand = false;
      }

      i = j;
    }
  });

  return tokens;
}

function tokenizeJson(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  let i = 0;

  while (i < code.length) {
    const ch = code[i];

    if (/\s/.test(ch)) {
      let j = i;
      while (j < code.length && /\s/.test(code[j])) j++;
      tokens.push({ type: "plain", value: code.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === '"') {
      let j = i + 1;
      while (j < code.length && code[j] !== '"') {
        if (code[j] === "\\") j++;
        j++;
      }
      if (j < code.length) j++;
      const str = code.slice(i, j);
      let k = j;
      while (k < code.length && /\s/.test(code[k])) k++;
      const isKey = code[k] === ":";
      tokens.push({ type: isKey ? "property" : "string", value: str });
      i = j;
      continue;
    }

    if (/[0-9-]/.test(ch)) {
      const match = code.slice(i).match(/^-?\d+(?:\.\d+)?/);
      if (match) {
        tokens.push({ type: "number", value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    if (code.startsWith("true", i) || code.startsWith("false", i) || code.startsWith("null", i)) {
      const match = code.slice(i).match(/^(?:true|false|null)\b/);
      if (match) {
        tokens.push({ type: "keyword", value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    if ("{}[]:,".includes(ch)) {
      tokens.push({ type: "punct", value: ch });
      i++;
      continue;
    }

    tokens.push({ type: "plain", value: ch });
    i++;
  }

  return tokens;
}

function tokenizeJsxTsx(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  let i = 0;
  let inTag = false;
  let tagBraceDepth = 0;

  while (i < code.length) {
    const ch = code[i];

    // Whitespace
    if (/\s/.test(ch)) {
      let j = i;
      while (j < code.length && /\s/.test(code[j])) j++;
      tokens.push({ type: "plain", value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Line comment
    if (ch === "/" && code[i + 1] === "/") {
      let j = i + 2;
      while (j < code.length && code[j] !== "\n") j++;
      tokens.push({ type: "comment", value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Block comment
    if (ch === "/" && code[i + 1] === "*") {
      const end = code.indexOf("*/", i + 2);
      const j = end === -1 ? code.length : end + 2;
      tokens.push({ type: "comment", value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Strings & template literals
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let j = i + 1;
      while (j < code.length && code[j] !== quote) {
        if (code[j] === "\\") j++;
        j++;
      }
      if (j < code.length) j++;
      tokens.push({ type: "string", value: code.slice(i, j) });
      i = j;
      continue;
    }

    // JSX opening or closing tag: <Component, <div, </Component
    if (ch === "<" && (!inTag || tagBraceDepth > 0)) {
      const closingMatch = code.slice(i).match(/^<\/([A-Za-z_][\w.-]*)/);
      if (closingMatch) {
        tokens.push({ type: "punct", value: "</" });
        const name = closingMatch[1];
        tokens.push({
          type: /^[A-Z]/.test(name) ? "component" : "tag",
          value: name,
        });
        inTag = true;
        tagBraceDepth = 0;
        i += closingMatch[0].length;
        continue;
      }

      const openMatch = code.slice(i).match(/^<([A-Za-z_][\w.-]*)/);
      if (openMatch) {
        tokens.push({ type: "punct", value: "<" });
        const name = openMatch[1];
        tokens.push({
          type: /^[A-Z]/.test(name) ? "component" : "tag",
          value: name,
        });
        inTag = true;
        tagBraceDepth = 0;
        i += openMatch[0].length;
        continue;
      }
    }

    // JSX self-closing or tag end (only when outside {...} expressions)
    if (inTag && tagBraceDepth === 0 && ch === "/" && code[i + 1] === ">") {
      tokens.push({ type: "punct", value: "/>" });
      inTag = false;
      i += 2;
      continue;
    }

    if (inTag && tagBraceDepth === 0 && ch === ">") {
      tokens.push({ type: "punct", value: ">" });
      inTag = false;
      i++;
      continue;
    }

    // Track brace depth inside JSX tag expressions like size={48}
    if (inTag && ch === "{") {
      tagBraceDepth++;
      tokens.push({ type: "punct", value: "{" });
      i++;
      continue;
    }

    if (inTag && ch === "}" && tagBraceDepth > 0) {
      tagBraceDepth--;
      tokens.push({ type: "punct", value: "}" });
      i++;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      const match = code.slice(i).match(/^\d+(?:\.\d+)?/);
      if (match) {
        tokens.push({ type: "number", value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // Identifiers, keywords, attributes, functions, components
    if (/[A-Za-z_$]/.test(ch)) {
      const match = code.slice(i).match(/^[A-Za-z_$][\w$-]*/);
      if (match) {
        const word = match[0];
        const nextChar = code[i + word.length];
        const prevNonSpace = (() => {
          for (let k = tokens.length - 1; k >= 0; k--) {
            if (tokens[k].value.trim() !== "") return tokens[k];
          }
          return null;
        })();

        if (inTag && tagBraceDepth === 0 && nextChar === "=") {
          tokens.push({ type: "attr", value: word });
        } else if (inTag && tagBraceDepth === 0 && !JS_KEYWORDS.has(word) && /^[a-z]/.test(word)) {
          tokens.push({ type: "attr", value: word });
        } else if (JS_KEYWORDS.has(word)) {
          tokens.push({ type: "keyword", value: word });
        } else if (nextChar === "(") {
          tokens.push({ type: "fn", value: word });
        } else if (prevNonSpace?.value === ".") {
          tokens.push({ type: "property", value: word });
        } else if (/^[A-Z]/.test(word)) {
          tokens.push({ type: "component", value: word });
        } else if (nextChar === ":" && prevNonSpace?.value !== "?") {
          tokens.push({ type: "property", value: word });
        } else {
          tokens.push({ type: "plain", value: word });
        }

        i += word.length;
        continue;
      }
    }

    // Multi-char operators & punctuation
    if (ch === "=" && code[i + 1] === ">") {
      tokens.push({ type: "keyword", value: "=>" });
      i += 2;
      continue;
    }

    if ("{}[]().,;:=<>+-*/!?&|".includes(ch)) {
      tokens.push({ type: "punct", value: ch });
      i++;
      continue;
    }

    tokens.push({ type: "plain", value: ch });
    i++;
  }

  return tokens;
}

export function highlightCode(code: string, language: CodeLanguage): SyntaxToken[] {
  switch (language) {
    case "bash":
      return tokenizeBash(code);
    case "json":
      return tokenizeJson(code);
    case "tsx":
    case "jsx":
    case "ts":
    case "js":
    case "html":
    case "css":
    default:
      return tokenizeJsxTsx(code);
  }
}
