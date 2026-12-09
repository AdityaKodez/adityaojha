import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = process.cwd();
const EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs", ".json"];

function resolveFilePath(basePath) {
  if (existsSync(basePath) && statSync(basePath).isFile()) {
    return basePath;
  }
  for (const ext of EXTENSIONS) {
    const candidate = basePath + ext;
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  if (existsSync(basePath) && statSync(basePath).isDirectory()) {
    for (const ext of EXTENSIONS) {
      const candidate = path.join(basePath, "index" + ext);
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        return candidate;
      }
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    return {
      shortCircuit: true,
      url: "data:text/javascript,export {};",
    };
  }

  if (specifier === "next/server") {
    return nextResolve("next/server.js", context);
  }

  if (specifier.startsWith("@/")) {
    const resolved = resolveFilePath(path.join(ROOT, specifier.slice(2)));
    if (resolved) {
      return {
        shortCircuit: true,
        url: pathToFileURL(resolved).href,
      };
    }
  }

  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file://")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = resolveFilePath(path.resolve(parentDir, specifier));
    if (resolved) {
      return {
        shortCircuit: true,
        url: pathToFileURL(resolved).href,
      };
    }
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("file://")) {
    const filePath = fileURLToPath(url);

    if (filePath.endsWith(".json")) {
      const json = readFileSync(filePath, "utf-8");
      return {
        format: "module",
        shortCircuit: true,
        source: `export default ${json};`,
      };
    }

    if (
      filePath.endsWith(".ts") ||
      filePath.endsWith(".tsx") ||
      filePath.endsWith(".mts")
    ) {
      const raw = readFileSync(filePath, "utf-8");
      const { outputText } = ts.transpileModule(raw, {
        fileName: filePath,
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
          verbatimModuleSyntax: false,
        },
      });
      return {
        format: "module",
        shortCircuit: true,
        source: outputText,
      };
    }
  }

  return nextLoad(url, context);
}
