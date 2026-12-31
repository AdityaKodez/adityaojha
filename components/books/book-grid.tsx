import type { Book } from "@/config/types";
import { bookshelfConfig } from "@/config/books";

/**
 * The ten covers in one grid for `/books`, mirroring the desk-letter layout:
 * covers align on their bottom edge, sit in grey until hovered or focused,
 * and carry title and author underneath. Site-only rendering, so it reads
 * the shared book data in `config/books.ts` and semantic color tokens.
 */
export function BookGrid({ books }: { books: readonly Book[] }) {
  if (books.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{bookshelfConfig.empty}</p>
    );
  }

  return (
    <ul className="grid list-none grid-cols-2 items-end gap-x-[22px] gap-y-[34px] p-0 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
      {books.map((book) => (
        <li key={book.id} className="scroll-rise">
          <a
            className="group block"
            href={book.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {/* Covers are already optimized webp assets; the Next.js image
              loader would only recompress them. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={book.cover.src}
              width={book.cover.width}
              height={book.cover.height}
              alt={book.cover.alt}
              loading="lazy"
              decoding="async"
              className="block w-full rounded-[4px] shadow-[0_0_0_1px_var(--border)] grayscale transition-[filter] duration-200 pointer-fine:group-hover:grayscale-0 group-focus-visible:grayscale-0 motion-reduce:transition-none"
            />
            <p className="mt-2.5 text-base leading-snug">
              {book.title}
              <br />
              <span className="text-muted-foreground">{book.author}</span>
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}
