import { readFile } from "node:fs/promises";
import path from "node:path";

import { findComponent, getEnabledComponents } from "@/config/components";
import { formatComponentPageMarkdown } from "@/lib/markdown/component-page-markdown";

export const dynamic = "force-static";

export function generateStaticParams() {
  return getEnabledComponents().map(({ id }) => ({ id }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const component = findComponent(id);
  if (!component) {
    return new Response("Component not found.", { status: 404 });
  }

  const docs = await readFile(
    path.join(
      process.cwd(),
      "content",
      "components",
      path.basename(component.docPath),
    ),
    "utf8",
  );
  return new Response(formatComponentPageMarkdown(component, docs), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `inline; filename="${component.id}.md"`,
    },
  });
}
