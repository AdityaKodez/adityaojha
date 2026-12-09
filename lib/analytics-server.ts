import "server-only";

import type { EventMap } from "@/lib/analytics";

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";
const CAPTURE_TIMEOUT_MS = 2000;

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
    await fetch(`${host}/capture/`, {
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
  } catch {
    // Analytics must never fail or delay webhook/API execution.
  }
}
