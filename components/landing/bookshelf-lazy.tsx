"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
} from "react";
import type { BookshelfProps } from "@/components/ui/bookshelf";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/bookshelf.module.css";

/* Renders the identical static SSR shelf markup so above-the-fold page loads
   do not download or hydrate motion/react's domMax layout engine. Once the
   shelf approaches the viewport or receives interaction, the interactive
   Bookshelf chunk loads and mounts seamlessly in place. */
export function BookshelfLazy(props: BookshelfProps) {
  const {
    books,
    defaultBookId = null,
    label = "Bookshelf",
    emptyMessage = "More books will find their way here.",
    className,
  } = props;

  const [InteractiveBookshelf, setInteractiveBookshelf] =
    useState<ComponentType<BookshelfProps> | null>(null);
  const [pendingSelectedId, setPendingSelectedId] = useState<
    string | null | undefined
  >(undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const loadInteractive = () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    import("@/components/ui/bookshelf").then((mod) => {
      setInteractiveBookshelf(() => mod.Bookshelf);
    });
  };

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      loadInteractive();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadInteractive();
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (InteractiveBookshelf) {
    return (
      <InteractiveBookshelf
        {...props}
        defaultBookId={
          pendingSelectedId !== undefined ? pendingSelectedId : defaultBookId
        }
      />
    );
  }

  if (books.length === 0) {
    return (
      <div
        role="group"
        aria-label={label}
        className={cn(styles.shelf, className)}
      >
        <p className="px-6 py-16 text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      </div>
    );
  }

  const activeId =
    pendingSelectedId !== undefined
      ? pendingSelectedId
      : books.some((book) => book.id === defaultBookId)
        ? defaultBookId
        : null;

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      className={cn(styles.shelf, className)}
      onPointerEnter={loadInteractive}
      onFocusCapture={loadInteractive}
    >
      <div className={styles.rail}>
        <div className={styles.books}>
          {books.map((book) => {
            const active = activeId === book.id;
            const bookStyle = {
              "--book-height": `${book.spine.height}px`,
              "--spine-width": `${book.spine.width}px`,
              "--cover-ratio": book.cover.width / book.cover.height,
            } as CSSProperties;

            return (
              <div key={book.id} className={styles.reveal}>
                <button
                  type="button"
                  data-bookshelf-book={book.id}
                  data-open={active}
                  className={styles.book}
                  style={bookStyle}
                  aria-label={`${book.title}, by ${book.author}`}
                  aria-pressed={active}
                  onClick={() => {
                    setPendingSelectedId((current) => {
                      const resolved =
                        current !== undefined ? current : activeId;
                      return resolved === book.id ? null : book.id;
                    });
                    loadInteractive();
                  }}
                >
                  <span className={styles.artwork}>
                    <span
                      className={styles.volume}
                      style={{ opacity: active ? 1 : 0 }}
                      aria-hidden="true"
                    >
                      <span className={styles.cover}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={book.cover.src}
                          width={book.cover.width}
                          height={book.cover.height}
                          alt={book.cover.alt}
                          loading="lazy"
                          decoding="async"
                          className={styles.coverImage}
                        />
                      </span>
                    </span>
                    <span
                      className={styles.spine}
                      style={{ opacity: active ? 0 : 1 }}
                      aria-hidden="true"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={book.spine.src}
                        alt=""
                        width={book.spine.width}
                        height={book.spine.height}
                        loading="lazy"
                        decoding="async"
                        className={styles.spineImage}
                      />
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div className={styles.baseline} aria-hidden="true" />
    </div>
  );
}
