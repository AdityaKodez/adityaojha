import type { Metadata } from "next";
import { SiteFrame } from "@/components/frame/site-frame";
import { Bookshelf } from "@/components/ui/bookshelf";
import { bookshelfConfig, getEnabledBooks } from "@/config/books";
import { openGraphConfig } from "@/config/opengraph";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import styles from "./books.module.css";

const { title, description } = openGraphConfig.routes.books;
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

export default function BooksPage() {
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
    <SiteFrame fit>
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
        align="start"
        showDetails
        detailsHint={bookshelfConfig.detailsHint}
        className={cn("w-full min-w-0", styles.shelf)}
      />
    </SiteFrame>
  );
}
