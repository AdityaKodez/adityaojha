/* Claim form backend: decorates a paid seat with display name, URL and an
   optional logo. The payment is re-verified against the Dodo API rather
   than trusting the form, and the seat must already exist (the webhook
   created it) and not be claimed yet. */

import { orbitSeatProductId } from "@/config/sponsors";
import {
  commitLogo,
  commitSponsorClaim,
  deleteLogoIfOrphaned,
  detectImageContentType,
  isValidPaymentId,
  resolveClaimablePayment,
  type ClaimPatch,
  type CommittedLogo,
} from "@/lib/sponsor-store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const API_KEY = process.env.DODO_PAYMENTS_API_KEY;
const DODO_BASE =
  process.env.DODO_PAYMENTS_MODE === "test"
    ? "https://test.dodopayments.com"
    : "https://live.dodopayments.com";

const MAX_LOGO_BYTES = 512 * 1024;
const ACCEPTED_LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Codes the claim form uses to offer checkout when nothing to claim exists. */
type ClaimErrorCode = "not-registered";

/**
 * One answer for every "we cannot find a claimable paid seat" outcome, so a
 * probe cannot tell an unknown payment id from a paid-but-unregistered seat.
 */
const NO_SEAT_MESSAGE =
  "We could not match that to a paid seat. Check the details and try again.";

function error(message: string, status: number, code?: ClaimErrorCode) {
  return NextResponse.json(
    code ? { error: message, code } : { error: message },
    { status },
  );
}

async function dodoGet(path: string): Promise<Response | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    return await fetch(`${DODO_BASE}${path}`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${API_KEY}` },
    }).finally(() => clearTimeout(timeout));
  } catch {
    return null;
  }
}

/** Dodo list endpoints may return `{ items: [...] }`; be defensive. */
function listItems(data: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: Array<Record<string, unknown>> }).items;
  }
  return [];
}

function hasOrbitSeat(payment: Record<string, unknown>): boolean {
  // Fail closed: without the configured product id there is no way to tell an
  // orbit seat payment from any other.
  if (!orbitSeatProductId) return false;
  const cart = payment.product_cart;
  return (
    Array.isArray(cart) &&
    cart.some(
      (item) =>
        item && (item as { product_id?: string }).product_id === orbitSeatProductId,
    )
  );
}

/**
 * Resolves an email to the newest succeeded orbit-seat payment ids, via
 * Dodo's customer lookup followed by their payment list. The email is
 * used for the lookup only, it is never stored anywhere.
 */
async function findPaidPaymentsByEmail(email: string): Promise<string[]> {
  const customersResponse = await dodoGet(
    `/customers?email=${encodeURIComponent(email)}`,
  );
  if (!customersResponse?.ok) return [];

  const customers = listItems(await customersResponse.json().catch(() => null));
  const customerId = customers[0]?.customer_id;
  if (typeof customerId !== "string") return [];

  const paymentsResponse = await dodoGet(
    `/payments?customer_id=${encodeURIComponent(customerId)}&status=succeeded&limit=100`,
  );
  if (!paymentsResponse?.ok) return [];

  const payments = listItems(await paymentsResponse.json().catch(() => null));
  return payments
    .filter(hasOrbitSeat)
    .sort((a, b) =>
      String(b.created_at ?? b.payment_time ?? "").localeCompare(
        String(a.created_at ?? a.payment_time ?? ""),
      ),
    )
    .map((payment) => payment.payment_id)
    .filter((id): id is string => typeof id === "string" && isValidPaymentId(id));
}

type PaymentCheck = { error: string; status?: number; code?: ClaimErrorCode } | null;

async function verifyPayment(paymentId: string): Promise<PaymentCheck> {
  if (!API_KEY || !orbitSeatProductId) {
    return { error: "Payments are not configured.", status: 503 };
  }
  if (!isValidPaymentId(paymentId)) {
    return { error: "A valid payment id is required.", status: 400 };
  }

  const response = await dodoGet(`/payments/${encodeURIComponent(paymentId)}`);
  if (!response) return { error: "The payment could not be verified. Try again." };

  if (response.status === 404) {
    return {
      error: NO_SEAT_MESSAGE,
      code: "not-registered",
    };
  }
  if (!response.ok) {
    return { error: "The payment could not be verified. Try again." };
  }

  const payment = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!payment) return { error: "The payment could not be verified. Try again." };

  if (payment.status !== "succeeded") {
    return { error: "This payment has not completed yet." };
  }
  if (!hasOrbitSeat(payment)) {
    return {
      error: NO_SEAT_MESSAGE,
      code: "not-registered",
    };
  }

  return null;
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error("Invalid form submission.", 400);
  }

  const paymentIdInput = String(form.get("paymentId") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return error("That email address does not look valid.", 400);
  }
  if (paymentIdInput && !isValidPaymentId(paymentIdInput)) {
    return error("A valid payment id is required.", 400);
  }
  if (!paymentIdInput && !email) {
    return error(
      "Add the email you paid with, or the payment id from your receipt.",
      400,
    );
  }

  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const rawUrl = String(form.get("url") ?? "").trim().slice(0, 300);
  let url: string | undefined;
  if (rawUrl) {
    const parsed = URL.parse(rawUrl);
    if (!parsed || !["http:", "https:"].includes(parsed.protocol)) {
      return error("The URL must start with http:// or https://.", 400);
    }
    url = parsed.toString();
  }

  const logo = form.get("logo");
  if (logo !== null && !(logo instanceof File)) {
    return error("Invalid logo upload.", 400);
  }
  let logoUpload: { bytes: Buffer; contentType: string } | null = null;
  if (logo instanceof File && logo.size > 0) {
    if (logo.size > MAX_LOGO_BYTES) {
      return error("Logos must be 512KB or smaller.", 413);
    }
    const bytes = Buffer.from(await logo.arrayBuffer());
    const detectedType = detectImageContentType(bytes);
    if (!detectedType || !ACCEPTED_LOGO_TYPES.includes(detectedType)) {
      return error("Logos must be PNG, JPEG or WebP.", 415);
    }
    logoUpload = { bytes, contentType: detectedType };
  }

  if (!API_KEY || !orbitSeatProductId) {
    if (!orbitSeatProductId) {
      console.error("sponsor-claim: DODO_ORBIT_SEAT_PRODUCT_ID is not set");
    }
    return error("Payments are not configured.", 503);
  }

  // Payment id wins when present (it arrives pre-filled from the checkout
  // redirect); otherwise the payment is found by the email paid with.
  let candidates: string[];
  if (paymentIdInput) {
    const paymentError = await verifyPayment(paymentIdInput);
    if (paymentError) {
      return error(paymentError.error, paymentError.status ?? 409, paymentError.code);
    }
    candidates = [paymentIdInput];
  } else {
    candidates = await findPaidPaymentsByEmail(email);
    if (!candidates.length) {
      return error(NO_SEAT_MESSAGE, 409, "not-registered");
    }
  }

  const resolved = await resolveClaimablePayment(candidates);
  // Identical answer for "never paid" and "paid but not registered yet" so a
  // probe cannot tell which emails or payment ids hold a seat.
  if (resolved === "not-found") {
    return error(NO_SEAT_MESSAGE, 409, "not-registered");
  }
  if (resolved === "already-claimed") {
    return error("This seat has already been claimed.", 409);
  }
  if (!resolved || !resolved.paymentId) {
    return error("The claim could not be saved. Try again.", 502);
  }
  const paymentId = resolved.paymentId;

  const patch: ClaimPatch = {};
  if (name) patch.name = name;
  if (url) patch.url = url;

  let committedLogo: CommittedLogo | null = null;
  if (logoUpload) {
    committedLogo = await commitLogo(
      paymentId,
      logoUpload.bytes,
      logoUpload.contentType,
    );
    if (!committedLogo) {
      return error("The logo could not be saved. Try again.", 502);
    }
    patch.logo = committedLogo.publicPath;
  }

  const result = await commitSponsorClaim(paymentId, patch);
  if (result === "committed") {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  if (committedLogo) {
    await deleteLogoIfOrphaned(committedLogo, paymentId);
  }

  switch (result) {
    case "not-found":
      return error(
        "The seat is not registered yet. It appears a minute or two after payment, then you can claim it.",
        409,
        "not-registered",
      );
    case "already-claimed":
      return error("This seat has already been claimed.", 409);
    default:
      return error("The claim could not be saved. Try again.", 502);
  }
}
