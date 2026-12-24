import { NextResponse, type NextRequest } from "next/server";

// Lightweight, best-effort token-bucket rate limiting for API routes.
// This runs per function instance (module-level state is not shared across
// instances), so it is a first line of defense against abuse — complement it
// with a platform WAF / Vercel Firewall for stronger protection.
const RATE_LIMIT = 30; // requests
const RATE_WINDOW_MS = 60_000; // per minute

const buckets = new Map<string, { tokens: number; updatedAt: number }>();
const MAX_BUCKETS = 5000;
const BUCKET_TTL_MS = 300_000; // 5 minutes

function cleanupOldBuckets(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [ip, b] of buckets.entries()) {
    if (now - b.updatedAt > BUCKET_TTL_MS) {
      buckets.delete(ip);
    }
  }
}

function allowRequest(ip: string): boolean {
  const now = Date.now();
  cleanupOldBuckets(now);
  const refillPerMs = RATE_LIMIT / RATE_WINDOW_MS;

  const bucket = buckets.get(ip);
  if (!bucket) {
    buckets.set(ip, { tokens: RATE_LIMIT - 1, updatedAt: now });
    return true;
  }

  bucket.tokens = Math.min(
    RATE_LIMIT,
    bucket.tokens + (now - bucket.updatedAt) * refillPerMs,
  );
  bucket.updatedAt = now;

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return true;
  }
  return false;
}

// Webhooks are authenticated via signature verification and can legitimately
// arrive in retry bursts, so they bypass the per-IP API rate limiter.
const RATE_LIMIT_EXEMPT_PATHS = new Set(["/api/dodo-webhook"]);

const API_ROBOTS_HEADER = "noindex, nofollow";

function withApiRobotsTag(response: NextResponse) {
  response.headers.set("X-Robots-Tag", API_ROBOTS_HEADER);
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
  if (!normalizedPath.startsWith("/api/")) {
    return NextResponse.next();
  }

  if (RATE_LIMIT_EXEMPT_PATHS.has(normalizedPath)) {
    return withApiRobotsTag(NextResponse.next());
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (!allowRequest(ip)) {
    return withApiRobotsTag(
      NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429, headers: { "Retry-After": "60" } },
      ),
    );
  }

  return withApiRobotsTag(NextResponse.next());
}

export const config = {
  matcher: ["/api/:path*"],
};