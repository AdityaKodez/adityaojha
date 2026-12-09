import {
  ExpandableGrid,
  type ExpandableCardItem,
} from "@/components/landing/expandable-grid";
import { siteConfig } from "@/config/site";

const DEFAULT_VISIBLE_ITEMS = 4;

function bookmarkIconKey(domain: string): ExpandableCardItem["iconKey"] {
  if (domain === "x.com") return "x";
  if (domain === "youtube.com") return "youtube";
  return "bookmark";
}

export function Bookmarks() {
  const { title, items } = siteConfig.bookmarks;

  if (!items || items.length === 0) return null;

  const cards: ExpandableCardItem[] = items.map((item) => ({
    id: item.id,
    url: item.url,
    title: item.title,
    domain: item.domain,
    tracked: true,
    iconKey: bookmarkIconKey(item.domain),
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
        itemLabel="bookmarks"
        expandEventName="bookmarks_expanded_toggled"
      />
    </section>
  );
}
