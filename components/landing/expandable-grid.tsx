"use client";

import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowUpRight,
  BookmarkCheckIcon,
} from "@/components/shared/site-icons";
import { trackEvent } from "@/lib/analytics";
import SoloLearnIcon from "@/public/sololearn-icon";
import BrandNextjs from "@/public/stacks/nextjs";
import X from "@/public/x-icon";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FaYoutube } from "@/components/shared/brand-icons";
import styles from "./expandable-grid.module.css";

export type ExpandableCardItem = {
  id: string;
  url: string;
  title: string;
  domain: string;
  date?: string;
  tracked?: boolean;
  iconKey: "x" | "youtube" | "bookmark" | "nextjs" | "sololearn";
};

function CardIcon({ iconKey }: { iconKey: ExpandableCardItem["iconKey"] }) {
  switch (iconKey) {
    case "x":
      return <X size={18} color="currentColor" />;
    case "youtube":
      return <FaYoutube size={18} color="currentColor" />;
    case "nextjs":
      return <BrandNextjs size={18} />;
    case "sololearn":
      return <SoloLearnIcon size={18} />;
    case "bookmark":
    default:
      return <BookmarkCheckIcon size={18} color="currentColor" />;
  }
}

function GridCard({ item }: { item: ExpandableCardItem }) {
  const inner = (
    <div className={styles.row}>
      <div className={styles.iconBox}>
        <CardIcon iconKey={item.iconKey} />
      </div>

      <div className={styles.meta}>
        <h3 className={styles.title}>{item.title}</h3>
        <p className={styles.domain}>
          {item.domain}
          {item.date ? ` • ${item.date}` : ""}
        </p>
      </div>

      <ArrowUpRight className={styles.arrow} />
    </div>
  );

  return (
    <div className={styles.card}>
      {item.tracked ? (
        <TrackedBookmarkLink
          href={item.url}
          itemId={item.id}
          title={item.title}
          domain={item.domain}
          className={styles.link}
        >
          {inner}
        </TrackedBookmarkLink>
      ) : (
        <Link
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.link}
        >
          {inner}
        </Link>
      )}
      <div className={styles.ring} />
      <div className={`blueprint-bg ${styles.hatch}`} />
      <div className={styles.shine} />
    </div>
  );
}

interface ExpandableGridProps {
  initialItems?: ReactNode;
  extraItems?: ReactNode;
  initialCards?: ExpandableCardItem[];
  extraCards?: ExpandableCardItem[];
  totalCount: number;
  itemLabel: string;
  expandEventName?: "bookmarks_expanded_toggled";
}

export function ExpandableGrid({
  initialItems,
  extraItems,
  initialCards,
  extraCards,
  totalCount,
  itemLabel,
  expandEventName,
}: ExpandableGridProps) {
  const [showAll, setShowAll] = useState(false);
  const hasExtra = Boolean(extraItems) || Boolean(extraCards?.length);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        {initialItems}
        {initialCards?.map((item) => (
          <GridCard key={item.id} item={item} />
        ))}
        {showAll && extraItems}
        {showAll &&
          extraCards?.map((item) => <GridCard key={item.id} item={item} />)}
      </div>

      {hasExtra && (
        <div className="flex items-center justify-center border-y py-4">
          <button
            type="button"
            onClick={() => {
              const nextShowAll = !showAll;
              setShowAll(nextShowAll);
              if (expandEventName) {
                trackEvent(expandEventName, {
                  expanded: nextShowAll,
                });
              }
            }}
            aria-expanded={showAll}
            className="flex cursor-pointer items-center gap-2 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {showAll ? "Show less" : `View all ${totalCount} ${itemLabel}`}
            {showAll ? (
              <ArrowBigUp className="size-3.5" />
            ) : (
              <ArrowBigDown className="size-3.5" />
            )}
          </button>
        </div>
      )}
    </>
  );
}

interface TrackedBookmarkLinkProps {
  href: string;
  itemId: string;
  title: string;
  domain: string;
  className?: string;
  children: ReactNode;
}

export function TrackedBookmarkLink({
  href,
  itemId,
  title,
  domain,
  className,
  children,
}: TrackedBookmarkLinkProps) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        trackEvent("bookmark_clicked", {
          item_id: itemId,
          title,
          domain,
        });
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
