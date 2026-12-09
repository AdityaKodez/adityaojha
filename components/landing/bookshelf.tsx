import { BookshelfLazy } from "@/components/landing/bookshelf-lazy";
import type { BookshelfBook } from "@/components/ui/bookshelf";
import { bookshelfConfig } from "@/config/books";

export function Bookshelf({ books }: { books: readonly BookshelfBook[] }) {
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
