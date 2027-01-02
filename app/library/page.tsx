import type { Metadata } from "next";
import { SiteFrame } from "@/components/frame/site-frame";
import { ArrowUpRight } from "@/components/shared/site-icons";
import { Bookshelf } from "@/components/ui/bookshelf";
import { bookmarksConfig } from "@/config/bookmarks";
import { bookshelfConfig, getEnabledBooks } from "@/config/books";
import { openGraphConfig } from "@/config/opengraph";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import styles from "./library.module.css";

const { title, description } = openGraphConfig.routes.library;
const url = siteConfig.meta.url + bookshelfConfig.href;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    title,
    description,
    url,
    siteName: siteConfig.meta.shortTitle,
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function LibraryPage() {
  const books = getEnabledBooks();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url,
    isPartOf: { "@id": siteConfig.meta.url + "/#website" },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: siteConfig.meta.url,
        },
        { "@type": "ListItem", position: 2, name: title, item: url },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: books.map((book, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Book",
          name: book.title,
          author: { "@type": "Person", name: book.author },
          url: book.sourceUrl,
        },
      })),
    },
  };

  return (
    <SiteFrame>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\u003c"),
        }}
      />
      <h1 className="mb-2 text-xl font-medium">
        {bookshelfConfig.pageHeading}
      </h1>
      <Bookshelf
        books={books}
        defaultBookId={bookshelfConfig.defaultBookId}
        label={bookshelfConfig.title}
        emptyMessage={bookshelfConfig.empty}
        coverUnavailableMessage={bookshelfConfig.coverUnavailable}
        showDetails
        detailsHint={bookshelfConfig.detailsHint}
        className={cn("w-full min-w-0", styles.shelf)}
      />
      <section aria-labelledby="bookmarks-heading" className="mt-6">
        <h2 id="bookmarks-heading" className="mb-2 text-xl font-medium">
          {bookmarksConfig.title}
        </h2>
        <ul className={styles.bookmarks}>
          {bookmarksConfig.items.map((bookmark) => (
            <li key={bookmark.id}>
              <a
                href={bookmark.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.bookmark}
              >
                <span className={styles.title}>{bookmark.title}</span>
                <span className={styles.domain}>{bookmark.domain}</span>
                <ArrowUpRight size={16} />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </SiteFrame>
  );
}
