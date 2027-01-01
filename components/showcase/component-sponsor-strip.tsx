"use client";

import Link from "next/link";
import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import { ArrowRight, ArrowUpRight } from "@/components/shared/site-icons";
import { sponsorTiers } from "@/config/sponsors";
import type { ComponentIcon } from "@/config/types";
import { trackEvent } from "@/lib/analytics";
import styles from "./showcase.module.css";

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
    <section aria-label="Support and related components" className="space-y-10 pt-6">
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-4 md:grid-cols-[auto_1fr_auto] md:gap-x-5">
        <PortfolioSticker
          name="nav-sponsor"
          size={72}
          className="size-12 self-start md:size-[72px] md:self-center"
        />
        <div>
          <h2 className="text-base font-medium tracking-tight">
            Using this in a project?
          </h2>
          <p className="mt-1 max-w-[52ch] text-sm leading-relaxed text-pretty text-muted-foreground">
            A one-time {SEAT_PRICE_LABEL} contribution helps me keep these
            components free and gives you a permanent spot on this site.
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
          className="micro-transition col-start-2 inline-flex h-11 items-center gap-2 justify-self-start rounded-full bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:col-start-3"
        >
          Become a supporter
          <ArrowRight size={16} />
        </Link>
      </div>

      {related.length > 0 && (
        <div>
          <h2 className="mb-4 text-base font-medium tracking-tight">
            More from @akoder
          </h2>
          <div className="grid gap-3 md:grid-cols-3 md:gap-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/components/${item.id}`}
                aria-label={item.title}
                className={`group relative flex gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:block ${styles.tray}`}
              >
                <div className="grid min-h-20 w-20 shrink-0 place-items-center rounded-[14px] bg-background md:h-36 md:w-full">
                  <PortfolioSticker
                    name={item.icon}
                    size={96}
                    className="size-14 md:size-24"
                  />
                </div>
                <span className="micro-transition absolute top-3 right-3 grid size-7 place-items-center rounded-full bg-background group-hover:bg-foreground group-hover:text-background group-focus-visible:bg-foreground group-focus-visible:text-background md:top-5 md:right-5 md:size-9 md:bg-muted">
                  <ArrowUpRight size={16} />
                </span>
                <div className="self-center py-1 pr-1 md:px-1 md:pt-3">
                  <h3 className="pr-8 text-[15px] font-medium tracking-[-0.01em] underline-offset-3 group-hover:underline group-focus-visible:underline md:pr-0">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-sm leading-snug text-pretty text-muted-foreground md:text-[15px]">
                    {item.summary}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
