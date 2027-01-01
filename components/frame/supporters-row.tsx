"use client";

import { useState, type ReactElement } from "react";

import Image from "next/image";
import Link from "next/link";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getEnabledSponsors } from "@/config/sponsors";
import { navigationConfig } from "@/config/navigation";
import type { Sponsor } from "@/config/types";
import { trackEvent } from "@/lib/analytics";
import { getSponsorInitial, withSponsorReferral } from "@/lib/sponsor-links";
import { cn } from "@/lib/utils";

import styles from "./frame.module.css";

function SponsorLogo({ sponsor }: { sponsor: Sponsor }) {
  const [failed, setFailed] = useState(false);

  if (!sponsor.logo || failed) {
    return <span aria-hidden="true">{getSponsorInitial(sponsor.name)}</span>;
  }

  return (
    <Image
      src={sponsor.logo}
      alt=""
      width={34}
      height={34}
      sizes="34px"
      loading="lazy"
      unoptimized={sponsor.logo.endsWith(".svg")}
      onError={() => setFailed(true)}
    />
  );
}

function SponsorTip({ name, children }: { name: string; children: ReactElement }) {
  return (
    <Tooltip delayDuration={180} disableHoverableContent>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent hideArrow sideOffset={9} className={styles.sponsorTip}>
        {name}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The "Supported by" row: 34px circles with the supporter's name as the
 * tooltip. A supporter without a logo shows their initial on Wash; one
 * without a link is a plain circle instead of an empty anchor. The "+"
 * joins `/sponsor`.
 */
export function SupportersRow({ home }: { home?: boolean }) {
  const sponsors = getEnabledSponsors();

  return (
    <span className={styles.sponsors} id={home ? "sponsors" : undefined}>
      {sponsors.map((sponsor) => {
        const logo = <SponsorLogo sponsor={sponsor} />;
        if (!sponsor.url) {
          return (
            <span
              key={sponsor.id}
              title={sponsor.name}
              className={styles.sponsor}
            >
              {logo}
            </span>
          );
        }
        const url = sponsor.url;
        const href = withSponsorReferral(url);
        return (
          <SponsorTip key={sponsor.id} name={sponsor.name}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={sponsor.name}
              onClick={() =>
                trackEvent("sponsor_link_clicked", {
                  sponsor_name: sponsor.name,
                  seat: sponsor.seat,
                  url,
                  location: window.location.pathname,
                })
              }
            >
              <span className={styles.sponsor}>{logo}</span>
            </a>
          </SponsorTip>
        );
      })}
      <SponsorTip name={navigationConfig.sponsorLabel}>
        <Link href="/sponsor" aria-label={navigationConfig.sponsorLabel}>
          <span className={cn(styles.sponsor, styles.sponsorPlus)}>+</span>
        </Link>
      </SponsorTip>
    </span>
  );
}
