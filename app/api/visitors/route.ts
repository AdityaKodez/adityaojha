import { NextResponse } from "next/server";

import { getLiveVisitorCount } from "@/lib/visitor-count";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const visitors = await getLiveVisitorCount();
  if (visitors === null) {
    return NextResponse.json(
      { error: "Visitor count is unavailable." },
      { status: 503, headers: HEADERS },
    );
  }
  return NextResponse.json({ visitors }, { headers: HEADERS });
}
