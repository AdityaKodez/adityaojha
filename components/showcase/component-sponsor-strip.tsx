"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/shared/site-icons";
import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import { sponsorTiers } from "@/config/sponsors";
import type { ComponentIcon } from "@/config/types";
import { trackEvent } from "@/lib/analytics";

const SEAT_PRICE_LABEL = `$${sponsorTiers.find((tier) => tier.enabled !== false)?.price ?? sponsorTiers[0]?.price ?? 5}`;

export type RelatedComponentItem = {
  id: string;
  title: string;
  summary: string;
  icon: ComponentIcon;
};

export function ComponentSponsorStrip({
  componentId,
  related,
}: {
  componentId: string;
  related: RelatedComponentItem[];
}) {
  return (
    <section
      aria-label="Support and related components"
      className="border-t border-dashed"
    >
      <div className="px-6 py-6">
        <div className="relative overflow-hidden rounded-xl bg-background px-5 py-4 ring-1 ring-inset ring-border">
          <div
            aria-hidden="true"
            className="blueprint-bg pointer-events-none absolute inset-0 opacity-45"
          />
          <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium tracking-tight text-foreground">
                Using @akoder in production?
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Grab a {SEAT_PRICE_LABEL} permanent supporter seat and keep these components free and maintained.
              </p>
            </div>
            <Link
              href="/sponsor"
              onClick={() =>
                trackEvent("sponsor_cta_clicked", {
                  location: `/components/${componentId}`,
                  surface: "footer",
                  cta: "checkout",
                })
              }
              className="micro-transition inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-foreground px-3.5 text-xs font-medium text-background hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:self-center"
            >
              Grab a {SEAT_PRICE_LABEL} seat
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="border-t border-dashed">
          <h2 className="px-6 pt-5 pb-3 font-mono text-[10px] tracking-wider text-muted-foreground">
            More from @akoder
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/components/${item.id}`}
                className="group group/component-card relative flex items-stretch"
              >
                <div className="relative z-10 flex h-full w-full items-center gap-3 px-4 py-4 transition-colors hover:bg-muted/10">
                  <PortfolioSticker
                    name={item.icon}
                    className="micro-transition size-7 shrink-0 motion-safe:pointer-fine:group-hover/component-card:[transform:translateY(-2px)_rotate(6deg)]"
                  />
                  <div className="flex min-w-0 grow flex-col">
                    <span className="truncate text-sm font-medium tracking-tight text-foreground">
                      {item.title}
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {item.summary}
                    </span>
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-muted-foreground/5" />
                <div className="blueprint-bg pointer-events-none absolute inset-0 opacity-40 transition-opacity group-hover:opacity-90" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
