import generatedSponsors from "@/config/sponsors.generated.json";
import type {
  Sponsor,
  SponsorPageConfig,
  SponsorSupportLink,
  SponsorTier,
  SponsorsSectionConfig,
} from "@/config/types";

/**
 * One tier, one price. Five dollars, paid once, seat stays up for good.
 *
 * Deliberately cheap because the traffic is small: about 120 unique visitors
 * a day, of which only a few dozen genuinely engage per week. Impulse
 * donations live in the $3-10 band, and flat payment fees eat a flat ~30c,
 * which makes $2 nearly pointless. A $5 seat that sells beats a $20 seat
 * that nobody buys.
 */
export const sponsorTiers: SponsorTier[] = [
  {
    id: "seat",
    name: "Supporter spot",
    price: 5,
    duration: "One-time, permanent",
    description:
      "Five dollars, once. Your name and logo (or generated avatar) stay permanently across 4 core surfaces: /, /components, /testimonials, and /sponsor.",
    perks: [
      "Your name and optional logo (or generated avatar) rendered permanently across 4 core surfaces (/, /components, /testimonials, and /sponsor)",
      "Direct link to your site, repo, or profile with referral attribution",
      "Permanent, never rotated out",
    ],
    order: 1,
    enabled: true,
  },
];

/**
 * The supporter list. Paid seats are committed automatically:
 * the Dodo webhook writes to `sponsors.generated.json` via the GitHub API
 * and the deploy picks it up. Hand-edited sponsors stay in `sponsorsConfig`
 * below and are merged ahead of the generated ones.
 */
export const sponsorsSectionConfig: SponsorsSectionConfig = {
  label: "Supporter",
  heading: "Sponsors",
  description:
    "You just scrolled to the most important section of the site. This tiny project is sponsored by:",
  thanks: "Thank you all.",
  supportLabel: "Become a supporter",
  supportNote: "Once. Here for good.",
  tiers: sponsorTiers,
};

/**
 * Copy for the dedicated /sponsor page. The home section stays a teaser;
 * this is the full pitch: why seats exist, what one includes, and how
 * claiming works. Prices still come from `sponsorTiers` at render time, so
 * the page never drifts from checkout.
 */
export const sponsorPageConfig: SponsorPageConfig = {
  title: "Sponsor the work.",
  tagline: "A little support goes a long way.",
  description:
    "Everything on this site is built and paid for out of pocket: the components, the case studies, the small experiments. Your support keeps it independent and ad free. Five dollars, once, and your name and logo stay permanently across 4 core surfaces: home, components, testimonials, and this sponsor page.",
  mascotCaption: "Your host",
  whyHeading: "What a seat does",
  why: [
    {
      label: "Keeps it free",
      description:
        "The registry, the writeups, the demos. Seats keep all of it open and ad free.",
    },
    {
      label: "Pays the bills",
      description:
        "Domain, hosting, and the tools behind the site. Boring costs, covered on time.",
    },
    {
      label: "Funds the weird stuff",
      description:
        "Small experiments and useful components exist because someone backed them early.",
    },
  ],
  tierHeading: "One tier, one price",
  stepsHeading: "How it works",
  steps: [
    {
      label: "Take a seat",
      description: "Checkout takes about a minute. $5 once, nothing recurring.",
    },
    {
      label: "Make it yours",
      description:
        "Right after payment, add your name, link, and logo on the claim page.",
    },
    {
      label: "Join the supporters",
      description:
        "One deploy later, your name and logo join the supporters permanently across /, /components, /testimonials, and /sponsor.",
    },
  ],
  ctaHeading: "Ready when you are.",
  ctaDescription:
    "One payment, no subscription. The seat stays up as long as the site does.",
};

/** Dodo product id for the $5 orbit seat, used to create checkout sessions. */
export const orbitSeatProductId = process.env.DODO_ORBIT_SEAT_PRODUCT_ID ?? "";

/** Tiles under the supporter list: a tip jar and a direct line to the author. */
export const sponsorSupportLinks: SponsorSupportLink[] = [
  {
    id: "buy-me-a-coffee",
    label: "Buy me a coffee",
    href: "https://buymeacoffee.com/adikodez",
    icon: "coffee",
    order: 1,
    enabled: true,
  },
  {
    id: "talk-on-x",
    label: "Talk on X",
    href: "https://x.com/messages/compose?recipient_id=1740734892550291456",
    icon: "x",
    order: 2,
    enabled: true,
  },
];

export const sponsorsConfig: Sponsor[] = [
  // Hand-edited sponsors. `logo` is an optional square image src; paid
  // sponsors that have not claimed yet fall back to an initial.
  {
    id: "hoody",
    name: "Hoody",
    url: "https://hoody.com/r/x2n9taw5",
    logo: "/sponsors/hoody.svg",
    order: -1,
    enabled: true,
  },
  {
    id: "talvess",
    name: "Talvess",
    url: "https://talvess.app",
    logo: "/sponsors/talvess.svg",
    order: 0,
    enabled: false,
  },
];

/** Every sponsor in authored order: hand-edited first, then webhook-paid. */
export function getAllSponsors(): Sponsor[] {
  const generated = generatedSponsors as Sponsor[];
  return [...sponsorsConfig, ...generated].sort((a, b) => a.order - b.order);
}

/** All enabled hand-edited and paid supporters. */
export function getEnabledSponsors(): Sponsor[] {
  return getAllSponsors().filter((sponsor) => sponsor.enabled !== false);
}

export function getEnabledSupportLinks(): SponsorSupportLink[] {
  return sponsorSupportLinks
    .filter((link) => link.enabled !== false)
    .sort((a, b) => a.order - b.order);
}
