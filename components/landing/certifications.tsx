import {
  ExpandableGrid,
  type ExpandableCardItem,
} from "@/components/landing/expandable-grid";
import { siteConfig } from "@/config/site";
import type { Certification } from "@/config/types";
import SoloLearnIcon from "@/public/sololearn-icon";
import BrandNextjs from "@/public/stacks/nextjs";

const DEFAULT_VISIBLE_ITEMS = 4;

function resolveCertificationIconKey(
  icon: Certification["icon"],
): ExpandableCardItem["iconKey"] {
  if (icon === SoloLearnIcon) return "sololearn";
  if (icon === BrandNextjs) return "nextjs";
  return "nextjs";
}

export function Certifications() {
  const { title, items } = siteConfig.certifications;

  if (!items || items.length === 0) return null;

  const cards: ExpandableCardItem[] = items.map((item) => ({
    id: item.id,
    url: item.url,
    title: item.title,
    domain: item.domain,
    date: item.date,
    iconKey: resolveCertificationIconKey(item.icon),
  }));

  const initialCards = cards.slice(0, DEFAULT_VISIBLE_ITEMS);
  const extraCards =
    cards.length > DEFAULT_VISIBLE_ITEMS
      ? cards.slice(DEFAULT_VISIBLE_ITEMS)
      : undefined;

  return (
    <section className="cv-auto border-t border-dashed pt-8">
      <h2 className="no-js-visible section-heading mb-3">{title}</h2>

      <ExpandableGrid
        initialCards={initialCards}
        extraCards={extraCards}
        totalCount={items.length}
        itemLabel="certifications"
      />
    </section>
  );
}
