import { findComponent, getEnabledComponents } from "@/config/components";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/card";

export const runtime = "nodejs";

export const alt = "A component from the akoder shadcn registry";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export async function generateStaticParams() {
  return getEnabledComponents().map((c) => ({ id: c.id }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const component = findComponent(id);

  return renderOgCard(
    component?.title ?? "Component not found",
    component?.description,
  );
}
