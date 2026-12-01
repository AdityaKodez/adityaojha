import { BookshelfLazy } from "@/components/landing/bookshelf-lazy";
import { bookshelfConfig } from "@/config/books";
import type { Book } from "@/config/types";

export function Bookshelf({ books }: { books: Book[] }) {
  return (
    <section
      className="cv-auto border-t border-dashed pt-4"
      aria-label={bookshelfConfig.title}
    >
      <BookshelfLazy
        books={books}
        defaultBookId={bookshelfConfig.defaultBookId}
        label={bookshelfConfig.title}
        emptyMessage={bookshelfConfig.empty}
        coverUnavailableMessage={bookshelfConfig.coverUnavailable}
        revealOnScroll
      />
    </section>
  );
}
