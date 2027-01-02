import "server-only";

import { visitorCountConfig } from "@/config/visitor-count";

const LIVE_TTL_MS = 15_000;

let live: { count: number | null; readAt: number } = { count: null, readAt: 0 };

async function readVisitorCount(
  caching: Pick<RequestInit, "cache" | "next">,
): Promise<number | null> {
  const { baseline, projectId, from } = visitorCountConfig;
  const key = process.env.TRACWELL_API_KEY;
  if (!key) return null;

  // Tracwell includes both dates. All earlier days are in the snapshot.
  const to = new Date().toISOString().slice(0, 10);
  if (to < from) return baseline;

  try {
    const response = await fetch("https://tracwell.app/mcp", {
      method: "POST",
      // Workers rejects "error". "manual" also keeps the key off redirects.
      redirect: "manual",
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "analytics_overview",
          arguments: { projectId, from, to },
        },
      }),
      ...caching,
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.error("Tracwell visitor request failed:", response.status);
      return null;
    }

    // The MCP endpoint can return its single reply as JSON or an SSE event.
    const body = await response.text();
    const json = response.headers.get("content-type")?.includes("text/event-stream")
      ? body
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5))
          .join("\n")
      : body;
    const message = JSON.parse(json);
    const report = message?.result?.structuredContent;
    const visitors = report?.metrics?.visitors?.value;
    if (
      message?.error ||
      message?.result?.isError ||
      report?.projectId !== projectId ||
      report.range?.from !== from ||
      report.range?.to !== to ||
      report.range?.timezone !== "UTC" ||
      typeof visitors !== "number" ||
      visitors < 0 ||
      !Number.isSafeInteger(visitors) ||
      !Number.isSafeInteger(baseline + visitors)
    ) {
      console.error("Tracwell returned an invalid visitor report");
      return null;
    }

    return baseline + visitors;
  } catch (error) {
    console.error(
      "Tracwell visitor request failed:",
      error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error",
    );
    return null;
  }
}

export async function getVisitorCount(staticCount = false): Promise<number> {
  const count = await readVisitorCount({
    cache: "force-cache",
    next: { revalidate: staticCount ? false : 900 },
  });
  return count ?? visitorCountConfig.baseline;
}

/**
 * The count for the polling endpoint, held in memory so each Worker isolate
 * asks Tracwell about once per TTL, including after a failure. A failed read
 * keeps the last good count. Null until one read has succeeded.
 */
export async function getLiveVisitorCount(): Promise<number | null> {
  if (Date.now() - live.readAt < LIVE_TTL_MS) return live.count;

  const count = await readVisitorCount({ cache: "no-store" });
  live = { count: count ?? live.count, readAt: Date.now() };
  return live.count;
}
