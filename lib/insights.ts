import "server-only";

import { insightsConfig } from "@/config/insights";
import type {
  InsightPoint,
  InsightReport,
  InsightSummary,
} from "@/config/types";

const DAY_MS = 86_400_000;
const projectId = "eb45380c-1776-4446-8518-ac56faa9b2d3";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function readSummary(value: unknown): InsightSummary | null {
  if (!isRecord(value)) return null;
  const { visitors, sessions, pageviews, averageEngagedSeconds } = value;
  if (
    !isCount(visitors) ||
    !isCount(sessions) ||
    !isCount(pageviews) ||
    (averageEngagedSeconds !== null && !isCount(averageEngagedSeconds))
  )
    return null;

  return {
    visitors,
    sessions,
    pageviews,
    averageEngagedSeconds,
  };
}

async function tracwellReport(key: string, from: string, to: string) {
  const response = await fetch("https://tracwell.app/mcp", {
    method: "POST",
    redirect: "error",
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "analytics_overview", arguments: { projectId, from, to } },
    }),
    cache: "force-cache",
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    console.error("Tracwell request failed:", response.status);
    return null;
  }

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
  if (
    message?.error ||
    message?.result?.isError ||
    report?.projectId !== projectId ||
    report.range?.from !== from ||
    report.range?.to !== to ||
    report.range?.timezone !== "UTC" ||
    !Array.isArray(report.trend)
  ) {
    console.error("Tracwell returned an invalid overview");
    return null;
  }

  const summary = (period: "value" | "previous") => {
    const metrics = report.metrics;
    const duration = metrics?.averageSessionDuration?.[period];
    return {
      visitors: metrics?.visitors?.[period],
      sessions: metrics?.sessions?.[period],
      pageviews: metrics?.views?.[period],
      averageEngagedSeconds:
        typeof duration === "number" && duration >= 0
          ? Math.round(duration)
          : duration,
    };
  };
  return {
    summary: summary("value"),
    previous: { summary: summary("previous") },
    series: report.trend.map((point: unknown) =>
      isRecord(point)
        ? { date: point.date, visitors: point.visitors, pageviews: point.views }
        : null,
    ),
  };
}

async function talvessReport(key: string, from: string, to: string) {
  const origin = process.env.TALVESS_ORIGIN ?? "https://talvess.app";
  const url = new URL("/api/v1/stats/traffic", origin);
  url.search = new URLSearchParams({
    startDate: from,
    endDate: to,
    interval: "daily",
    section: "summary",
  }).toString();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    cache: "force-cache",
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    console.error("Insights request failed:", response.status);
    return null;
  }
  const payload: unknown = await response.json();
  return isRecord(payload) ? payload.data : null;
}

export async function getInsights(): Promise<InsightReport | null> {
  const key = process.env.TRACWELL_API_KEY || process.env.TALVESS_STATS_KEY;
  if (!key) return null;

  const today = new Date().toISOString().slice(0, 10);
  const end = Date.parse(`${today}T00:00:00Z`);
  const dates = Array.from({ length: insightsConfig.days }, (_, index) =>
    new Date(end - (insightsConfig.days - 1 - index) * DAY_MS)
      .toISOString()
      .slice(0, 10),
  );

  try {
    const fetchReport = process.env.TRACWELL_API_KEY
      ? tracwellReport
      : talvessReport;
    const data = await fetchReport(key, dates[0], today);
    if (!data) return null;
    const series = isRecord(data) ? data.series : null;
    const summary = isRecord(data) ? readSummary(data.summary) : null;
    const previous =
      isRecord(data) && isRecord(data.previous)
        ? readSummary(data.previous.summary)
        : null;
    if (!summary || !previous) {
      console.error(
        "Insights report contains invalid current or previous totals",
      );
      return null;
    }
    if (!Array.isArray(series) || series.length !== dates.length) {
      console.error(
        `Insights report must contain ${insightsConfig.days} daily points`,
      );
      return null;
    }

    const points: InsightPoint[] = [];
    for (const [index, point] of series.entries()) {
      if (
        !isRecord(point) ||
        point.date !== dates[index] ||
        !isCount(point.visitors) ||
        !isCount(point.pageviews)
      ) {
        console.error("Insights report contains an invalid daily point");
        return null;
      }
      points.push({
        date: point.date,
        visitors: point.visitors,
        pageviews: point.pageviews,
      });
    }
    return { points, summary, previous };
  } catch (error) {
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? ((error.cause as NodeJS.ErrnoException).code ?? error.cause.name)
        : null;
    console.error(
      "Insights request failed:",
      error instanceof Error ? error.name : "Unknown error",
      cause ?? "",
    );
    return null;
  }
}
