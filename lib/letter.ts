import { projectsConfig } from "@/config/projects";
import { getEnabledComponents } from "@/config/components";
import { letterConfig } from "@/config/letter";
import { bannerClientConfig } from "@/config/site-client";
import { getRepoStars } from "@/lib/github/stars";
import { getVisitorCount } from "@/lib/visitor-count";

export const letterProducts = projectsConfig.filter(
  (project) => project.enabled !== false && project.year === letterConfig.year,
);

export type LetterData = {
  year: number;
  productCount: number;
  componentCount: number;
  winkfoldStars: number | null;
  siteStars: number | null;
  visitors: number;
};

const NUMBER_WORDS: Record<number, string> = {
  1: "one",
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
  7: "seven",
  8: "eight",
  9: "nine",
  10: "ten",
  11: "eleven",
  12: "twelve",
};

export function countWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

export async function getLetterData(options?: {
  staticData?: boolean;
}): Promise<LetterData> {
  const winkfold = projectsConfig.find((project) => project.id === "winkfold");

  const [winkfoldStars, siteStars, visitors] = await Promise.all([
    winkfold?.githubUrl
      ? getRepoStars(winkfold.githubUrl, options)
      : Promise.resolve(null),
    getRepoStars(bannerClientConfig.openSourceUrl, options),
    getVisitorCount(options?.staticData ?? false),
  ]);

  return {
    year: letterConfig.year,
    productCount: letterProducts.length,
    componentCount: getEnabledComponents().length,
    winkfoldStars,
    siteStars,
    visitors,
  };
}
