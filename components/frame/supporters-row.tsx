"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";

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
          <a
            key={sponsor.id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={sponsor.name}
            aria-label={sponsor.name}
            className={styles.sponsor}
            onClick={() =>
              trackEvent("sponsor_link_clicked", {
                sponsor_name: sponsor.name,
                seat: sponsor.seat,
                url,
                location: window.location.pathname,
              })
            }
          >
            {logo}
          </a>
        );
      })}
      <Link
        href="/sponsor"
        title={navigationConfig.sponsorLabel}
        aria-label={navigationConfig.sponsorLabel}
        className={cn(styles.sponsor, styles.sponsorPlus)}
      >
        +
      </Link>
    </span>
  );
}
