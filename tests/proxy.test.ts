import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";

import { API_ROBOTS_TAG } from "@/lib/api-robots";
import { proxy } from "@/proxy";

function makeRequest(pathname: string, ip: string): NextRequest {
  return new NextRequest(`https://akoder.xyz${pathname}`, {
    headers: { "x-forwarded-for": `10.0.0.1, ${ip}` },
  });
}

describe("proxy rate limiting", () => {
  it("exempts /api/dodo-webhook (with or without trailing slash) from rate limiting", () => {
    const webhookIp = "198.51.100.10";
    for (let i = 0; i < 35; i += 1) {
      const path = i % 2 === 0 ? "/api/dodo-webhook" : "/api/dodo-webhook/";
      const response = proxy(makeRequest(path, webhookIp));
      assert.equal(response.status, 200);
    }
  });

  it("enforces the 30-request rate limit on other /api/* paths", async () => {
    const apiIp = "198.51.100.20";
    for (let i = 0; i < 30; i += 1) {
      const response = proxy(makeRequest("/api/component-suggestion", apiIp));
      assert.equal(response.status, 200);
    }

    const blocked = proxy(makeRequest("/api/component-suggestion", apiIp));
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get("Retry-After"), "60");
    const body = (await blocked.json()) as { error?: string };
    assert.match(body.error ?? "", /too many requests/i);
  });

  it("tracks rate-limit buckets per client IP and bypasses non-API routes", () => {
    const exhaustedIp = "198.51.100.30";
    const freshIp = "198.51.100.31";

    for (let i = 0; i < 30; i += 1) {
      assert.equal(proxy(makeRequest("/api/discord-status", exhaustedIp)).status, 200);
    }
    assert.equal(proxy(makeRequest("/api/discord-status", exhaustedIp)).status, 429);

    // A different IP still has a full bucket.
    assert.equal(proxy(makeRequest("/api/discord-status", freshIp)).status, 200);

    // Non-API paths bypass the rate limiter even for an exhausted IP.
    assert.equal(proxy(makeRequest("/components", exhaustedIp)).status, 200);
  });

  it("sets X-Robots-Tag: noindex, nofollow on /api/* responses", () => {
    const allowed = proxy(makeRequest("/api/discord-status", "198.51.100.40"));
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get("X-Robots-Tag"), API_ROBOTS_TAG);

    const webhook = proxy(makeRequest("/api/dodo-webhook", "198.51.100.41"));
    assert.equal(webhook.status, 200);
    assert.equal(webhook.headers.get("X-Robots-Tag"), API_ROBOTS_TAG);

    const limitedIp = "198.51.100.42";
    for (let i = 0; i < 30; i += 1) {
      proxy(makeRequest("/api/component-suggestion", limitedIp));
    }
    const blocked = proxy(makeRequest("/api/component-suggestion", limitedIp));
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get("X-Robots-Tag"), API_ROBOTS_TAG);

    const page = proxy(makeRequest("/components", "198.51.100.43"));
    assert.equal(page.headers.get("X-Robots-Tag"), null);
  });
});
