import "server-only";

import type { EventMap } from "@/lib/analytics";

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";
const CAPTURE_TIMEOUT_MS = 2000;
const DISTINCT_ID_PATTERN = /^[\x21-\x7e]{1,128}$/;

export function isValidDistinctId(value: unknown): value is string {
  return typeof value === "string" && DISTINCT_ID_PATTERN.test(value);
}

/**
 * Extracts the browser PostHog distinct_id from the first-party PostHog cookie
 * so server-side webhook events stay stitched to the same anonymous funnel.
 */
export function extractPostHogDistinctId(
  cookieHeader: string | null,
): string | null {
  if (!cookieHeader) return null;

  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!posthogKey) return null;

  const targetName = `ph_${posthogKey}_posthog`;
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name !== targetName) continue;

    const rawValue = part.slice(eqIndex + 1).trim();
    if (!rawValue || rawValue.length > 8192) return null;

    try {
      const parsed = JSON.parse(decodeURIComponent(rawValue)) as {
        distinct_id?: unknown;
      };
      return isValidDistinctId(parsed?.distinct_id) ? parsed.distinct_id : null;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Lightweight server-side PostHog capture over the HTTP API.
 * Safe no-op when no API key is configured, and strictly bounded by a short
 * timeout so server routes and webhooks never stall on analytics delivery.
 */
export async function captureServerEvent<K extends keyof EventMap>(
  event: K,
  distinctId: string,
  properties: EventMap[K],
): Promise<void> {
  const apiKey =
    process.env.POSTHOG_API_KEY || process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!apiKey) return;

  const rawHost =
    process.env.POSTHOG_HOST ||
    process.env.NEXT_PUBLIC_POSTHOG_HOST ||
    DEFAULT_POSTHOG_HOST;
  const host = rawHost.replace(/\/+$/, "");

  try {
    const response = await fetch(`${host}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        event,
        distinct_id: distinctId,
        properties: {
          ...properties,
          $lib: "nextjs-server",
        },
      }),
      signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(
        `posthog capture failed (${event}): HTTP ${response.status}`,
      );
    }
  } catch (error) {
    console.error(`posthog capture failed (${event}):`, error);
  }
}
