/* Dodo Payments webhook: the only place a paid seat is created. Verifies
   the Standard Webhooks signature, then commits a name-only sponsor entry
   to the repo. The claim form only decorates the seat afterwards. Returns
   2xx only after a successful (or duplicate) commit so Dodo retries on
   transient failures. */

import { orbitSeatProductId, sponsorTiers } from "@/config/sponsors";
import { captureServerEvent, isValidDistinctId } from "@/lib/analytics-server";
import { commitSponsor } from "@/lib/sponsor-store";
import { after, NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";

export const dynamic = "force-dynamic";

const WEBHOOK_KEY = process.env.DODO_WEBHOOK_KEY;

const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

interface PaymentPayload {
  type?: string;
  data?: {
    payment_id?: string;
    status?: string;
    created_at?: string;
    total_amount?: number;
    currency?: string;
    customer?: { name?: string };
    product_cart?: Array<{ product_id?: string }>;
    metadata?: Record<string, unknown>;
  };
}

export async function POST(request: Request) {
  if (!WEBHOOK_KEY) {
    console.error("dodo-webhook: DODO_WEBHOOK_KEY is not set");
    return new Response("Webhook is not configured.", { status: 500 });
  }

  const rawBody = await request.text();
  const webhook = new Webhook(WEBHOOK_KEY);

  try {
    webhook.verify(rawBody, {
      "webhook-id": request.headers.get("webhook-id") ?? "",
      "webhook-signature": request.headers.get("webhook-signature") ?? "",
      "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
    });
  } catch (error) {
    console.error("dodo-webhook: signature verification failed", error);
    return new Response("Invalid signature.", { status: 400 });
  }

  let payload: PaymentPayload;
  try {
    payload = JSON.parse(rawBody) as PaymentPayload;
  } catch {
    return new Response("Invalid payload.", { status: 400 });
  }

  // Non-terminal events (failed, processing, cancelled) are acknowledged
  // and ignored: only a succeeded payment earns a seat.
  if (payload.type !== "payment.succeeded") {
    return new Response(null, { status: 200 });
  }

  const data = payload.data;
  const paymentId = data?.payment_id;
  if (!data || !paymentId || data.status !== "succeeded") {
    return new Response(null, { status: 200 });
  }

  // Fail closed: without the configured product id there is no way to tell an
  // orbit seat payment from any other, so no seat is committed.
  if (!orbitSeatProductId) {
    console.error("dodo-webhook: DODO_ORBIT_SEAT_PRODUCT_ID is not set");
    return new Response("Could not record the sponsor.", { status: 500 });
  }

  if (
    !data.product_cart?.some((item) => item.product_id === orbitSeatProductId)
  ) {
    console.error(
      `dodo-webhook: payment ${paymentId} is not for the orbit seat product`,
    );
    return new Response(null, { status: 200 });
  }

  const result = await commitSponsor({
    paymentId,
    name: data.customer?.name?.trim().slice(0, 60) || "Sponsor",
    date: data.created_at?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
  });

  if (!result) {
    return new Response("Could not record the sponsor.", { status: 500 });
  }

  if (result === "committed") {
    const fallbackPrice =
      sponsorTiers.find((tier) => tier.enabled !== false)?.price ??
      sponsorTiers[0]?.price ??
      5;
    const currency =
      typeof data.currency === "string" && data.currency.trim()
        ? data.currency.trim().toUpperCase()
        : "USD";
    const amount =
      typeof data.total_amount === "number" &&
      Number.isFinite(data.total_amount) &&
      data.total_amount >= 0
        ? ZERO_DECIMAL_CURRENCIES.has(currency)
          ? data.total_amount
          : data.total_amount / 100
        : fallbackPrice;
    const rawDistinctId =
      typeof data.metadata?.posthog_distinct_id === "string"
        ? data.metadata.posthog_distinct_id.trim()
        : undefined;
    const distinctId = isValidDistinctId(rawDistinctId)
      ? rawDistinctId
      : `sponsor:${paymentId}`;
    const trackPayment = () =>
      captureServerEvent("sponsor_payment_completed", distinctId, {
        payment_id: paymentId,
        product_id: orbitSeatProductId,
        amount,
        currency,
        result,
      });

    try {
      after(trackPayment);
    } catch {
      void trackPayment();
    }
  }

  // "duplicate" is a retried webhook for an already-recorded payment, which
  // is success as far as Dodo is concerned.
  return NextResponse.json({ ok: true, result }, { status: 200 });
}
