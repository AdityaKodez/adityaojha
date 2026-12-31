import { socialsConfig } from "@/config/socials";

function socialHref(id: string): string {
  const link = socialsConfig.find((entry) => entry.id === id);
  if (!link?.href) {
    throw new Error(`config/letter: social link "${id}" is missing`);
  }
  return link.href;
}

export const letterConfig = {
  name: "Aditya Ojha",
  title: "Product engineer, New Delhi",
  year: 2026,
  xUrl: socialHref("x"),
} as const;

export type LetterLink = {
  id: string;
  label: string;
  href: string;
};

export const letterLinks: LetterLink[] = [
  { id: "email", label: "Email", href: socialHref("email") },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://linkedin.com/in/adityakodez",
  },
  { id: "x", label: "X", href: socialHref("x") },
  { id: "github", label: "GitHub", href: socialHref("github") },
  { id: "peerlist", label: "Peerlist", href: socialHref("peerlist") },
  { id: "reddit", label: "Reddit", href: socialHref("reddit") },
];

export type Affiliation = {
  id: string;
  label: string;
  items: {
    name: string;
    href: string;
    logo: string;
    note?: string;
  }[];
};

export const affiliations: Affiliation[] = [
  {
    id: "ambassador",
    label: "Ambassador for",
    items: [
      {
        name: "Capy",
        href: "https://capy.ai",
        logo: "/images/affiliations/capy.webp",
      },
      {
        name: "InstaBox",
        href: "https://instabox.sh",
        logo: "/images/affiliations/instabox.svg",
      },
    ],
  },
  {
    id: "open-source",
    label: "Open source with",
    items: [
      {
        name: "Loops",
        href: "https://loops.so/open-source",
        logo: "/images/affiliations/loops.webp",
        note: "for Winkfold",
      },
    ],
  },
];

/* Letter copy, verbatim from the redesign. The live numbers are filled in
   by lib/letter.ts at render time. */
export const letterCopy = {
  intro:
    "I take SaaS products from a rough idea to something people use: design, code, payments and launch.",
  share: "I share the decisions, mistakes and lessons on X.",
} as const;
