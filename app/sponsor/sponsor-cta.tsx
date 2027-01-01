"use client";

import { SponsorCheckoutButton } from "@/components/landing/sponsor-checkout-form";
import { ArrowRight } from "@/components/shared/site-icons";
import { trackEvent } from "@/lib/analytics";
import { getEnabledSupportLinks } from "@/config/sponsors";
import Link from "next/link";

/**
 * Checkout uses a button, not a crawlable anchor, Next.js Link, or GET form:
 * the route 302s to Dodo's hosted checkout, which a client-side router would
 * try to render instead of following. robots.txt also disallows /api/, and
 * CSP form-action would block a form redirect to Dodo.
 */
const CLAIM_HREF = "/sponsor/claim";

const pillClass =
  "micro-transition inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const primaryClass = `${pillClass} bg-foreground text-background hover:bg-foreground/85`;
const secondaryClass = `${pillClass} bg-secondary text-secondary-foreground hover:bg-secondary/80`;

function trackCta(cta: "checkout" | "claim") {
  trackEvent("sponsor_cta_clicked", {
    location: "/sponsor",
    surface: "hero",
    cta,
  });
}

export function SponsorCta({ seatPrice }: { seatPrice: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SponsorCheckoutButton
        className={primaryClass}
        onClick={() => trackCta("checkout")}
      >
        Take a seat, ${seatPrice}
        <ArrowRight aria-hidden className="size-4" />
      </SponsorCheckoutButton>
      <Link
        href={CLAIM_HREF}
        className={secondaryClass}
        onClick={() => trackCta("claim")}
      >
        Already paid? Claim it
      </Link>
    </div>
  );
}

export function SupportLinks() {
  return (
    <div className="flex flex-wrap gap-6">
      {getEnabledSupportLinks().map((link) => (
        <a
          key={link.id}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
          onClick={() =>
            trackEvent("sponsor_support_link_clicked", {
              link_id: link.id,
              url: link.href,
              location: window.location.pathname,
            })
          }
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}
