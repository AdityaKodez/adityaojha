"use client";

import { LazyMotion, m, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { reveal, revealDelay } from "@/lib/motion";
import styles from "./bookshelf.module.css";

// Load layout-projection features only once the bookshelf approaches the
// viewport or is interacted with, so below-the-fold shelves do not download
// domMax or force layout reads during initial page load.
type DomMaxBundle = typeof import("motion/react").domMax;
let domMaxPromise: Promise<DomMaxBundle> | null = null;
const domMaxWaiters = new Set<(bundle: DomMaxBundle) => void>();

function triggerDomMaxLoad() {
  if (!domMaxPromise) {
    domMaxPromise = import("motion/react").then((mod) => mod.domMax);
  }
  if (domMaxWaiters.size > 0) {
    domMaxPromise.then((bundle) => {
      for (const resolve of domMaxWaiters) resolve(bundle);
      domMaxWaiters.clear();
    });
  }
}

const loadDomMax = () =>
  domMaxPromise ??
  new Promise<DomMaxBundle>((resolve) => {
    domMaxWaiters.add(resolve);
  });

const TRANSITION = { duration: 0.38, ease: [0.22, 1, 0.36, 1] as const };
const LIFT_TRANSITION = {
  type: "spring",
  stiffness: 340,
  damping: 25,
  mass: 0.7,
} as const;

export interface BookshelfBook {
  id: string;
  title: string;
  author: string;
  cover: { src: string; width: number; height: number; alt: string };
  spine: { src: string; height: number; width: number };
  /** Optional line shown under the shelf while this book is open. */
  note?: string;
}

export interface BookshelfProps {
  /** Books render in the supplied order. IDs must be unique and stable. */
  books: readonly BookshelfBook[];
  /** Initially open book. Missing or unknown IDs start with every book closed. */
  defaultBookId?: string | null;
  label?: string;
  emptyMessage?: string;
  coverUnavailableMessage?: string;
  /** Closed-book hover lift in pixels, clamped to 0 through 20. */
  liftAmount?: number;
  /** Optional once-only entrance for shelves below the fold. */
  revealOnScroll?: boolean;
  /** Row alignment. "start" lines the first spine up with the content edge. */
  align?: "center" | "start";
  /** Show the open book's title, author and note under the shelf. */
  showDetails?: boolean;
  /** Hint shown under the shelf when no book is open. */
  detailsHint?: string;
  className?: string;
}

function BookCover({
  book,
  unavailableMessage,
}: {
  book: BookshelfBook;
  unavailableMessage: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={styles.cover}>
      {failed ? (
        <span className={styles.fallback}>
          <span>{book.title}</span>
          <span>{book.author}</span>
          <span>{unavailableMessage}</span>
        </span>
      ) : (
        // Consumer artwork needs no Next.js loader or domain configuration.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={book.cover.src}
          width={book.cover.width}
          height={book.cover.height}
          alt={book.cover.alt}
          loading="lazy"
          decoding="async"
          className={styles.coverImage}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export function Bookshelf({
  books,
  defaultBookId = null,
  label = "Bookshelf",
  emptyMessage = "More books will find their way here.",
  coverUnavailableMessage = "Cover unavailable",
  liftAmount = 10,
  revealOnScroll = false,
  align = "center",
  showDetails = false,
  detailsHint = "Pick a spine to open a book.",
  className,
}: BookshelfProps) {
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    books.some((book) => book.id === defaultBookId) ? defaultBookId : null,
  );
  const activeId = books.some((book) => book.id === selectedId)
    ? selectedId
    : null;
  const activeBook = books.find((book) => book.id === activeId) ?? null;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const instant = reduceMotion !== false;
  const transition = instant ? { duration: 0 } : TRANSITION;
  const lift = Number.isFinite(liftAmount)
    ? Math.min(20, Math.max(0, liftAmount))
    : 10;

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      triggerDomMaxLoad();
      const id = window.requestAnimationFrame(() => setNearViewport(true));
      return () => window.cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          triggerDomMaxLoad();
          observer.disconnect();
        }
      },
      { rootMargin: "450px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      const target = event.target;
      if (
        target instanceof Element &&
        root.current?.contains(target) &&
        target.closest("[data-bookshelf-book]")
      ) {
        return;
      }
      // The header floats over the page; pressing its controls (theme,
      // search, GitHub, menu) must not close an open book.
      if (target instanceof Element && target.closest("header")) {
        return;
      }
      setSelectedId(null);
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setSelectedId(null);
      setHoveredId(null);
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, []);

  useEffect(() => {
    if (!activeId || !nearViewport) return;
    const frameId = window.requestAnimationFrame(() => {
      const book = root.current?.querySelector<HTMLElement>(
        `[data-bookshelf-book="${CSS.escape(activeId)}"]`,
      );
      const position = book?.parentElement;
      const railElement = rail.current;
      if (!position || !railElement) return;
      const max = railElement.scrollWidth - railElement.clientWidth;
      const centered =
        position.offsetLeft -
        (railElement.clientWidth - position.offsetWidth) / 2;
      const next = Math.max(0, Math.min(max, centered));
      if (Math.abs(next - railElement.scrollLeft) > 1) {
        railElement.scrollLeft = next;
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [activeId, books, nearViewport]);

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

  return (
    <LazyMotion features={loadDomMax}>
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn(styles.shelf, className)}
      data-align={align}
      onPointerEnter={triggerDomMaxLoad}
      onFocusCapture={triggerDomMaxLoad}
    >
      <noscript>
        <style>{`.${styles.reveal} { opacity: 1 !important; transform: none !important; }`}</style>
      </noscript>
      <div ref={rail} className={styles.rail}>
        <div className={styles.books}>
          {books.map((book, index) => {
            const active = activeId === book.id;
            const bookStyle = {
              "--book-height": `${book.spine.height}px`,
              "--spine-width": `${book.spine.width}px`,
              "--cover-ratio": book.cover.width / book.cover.height,
            } as CSSProperties;

            return (
              <m.div
                key={book.id}
                className={styles.reveal}
                {...(revealOnScroll && !reduceMotion
                  ? reveal({
                      y: 28,
                      delay: revealDelay(index, 0.06, 0.36),
                      margin: "0px 0px -120px 0px",
                      amount: 0.3,
                    })
                  : { initial: false })}
              >
                <m.button
                  type="button"
                  layout="position"
                  layoutDependency={activeId}
                  transition={transition}
                  data-bookshelf-book={book.id}
                  data-open={active}
                  className={styles.book}
                  style={bookStyle}
                  aria-label={`${book.title}, by ${book.author}`}
                  aria-pressed={active}
                  onPointerEnter={(event) => {
                    if (
                      event.pointerType === "mouse" &&
                      window.matchMedia("(hover: hover) and (pointer: fine)")
                        .matches
                    ) {
                      setHoveredId(book.id);
                    }
                  }}
                  onPointerLeave={() => setHoveredId(null)}
                  onClick={() =>
                    setSelectedId((current) =>
                      current === book.id ? null : book.id,
                    )
                  }
                >
                  <m.span
                    className={styles.artwork}
                    initial={false}
                    animate={{
                      y:
                        !instant && !active && hoveredId === book.id
                          ? -lift
                          : 0,
                    }}
                    transition={
                      instant
                        ? { duration: 0 }
                        : active
                          ? TRANSITION
                          : LIFT_TRANSITION
                    }
                  >
                    <m.span
                      className={styles.volume}
                      initial={false}
                      animate={{ opacity: active ? 1 : 0 }}
                      transition={{ duration: instant ? 0 : 0.18 }}
                      aria-hidden="true"
                    >
                      <BookCover
                        key={book.cover.src}
                        book={book}
                        unavailableMessage={coverUnavailableMessage}
                      />
                    </m.span>
                    <m.span
                      className={styles.spine}
                      initial={false}
                      animate={{ opacity: active ? 0 : 1 }}
                      transition={{ duration: instant ? 0 : 0.18 }}
                      aria-hidden="true"
                    >
                      {/* Artwork uses the supplied URL without a framework image loader. */}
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
                    </m.span>
                  </m.span>
                </m.button>
              </m.div>
            );
          })}
        </div>
      </div>
      <div className={styles.baseline} aria-hidden="true" />
      {showDetails ? (
        <div className={styles.details} aria-live="polite">
          {activeBook ? (
            <>
              <p className={styles.detailsTitle}>{activeBook.title}</p>
              <p className={styles.detailsAuthor}>{activeBook.author}</p>
              {activeBook.note ? (
                <p className={styles.detailsNote}>{activeBook.note}</p>
              ) : null}
            </>
          ) : (
            <p className={styles.detailsAuthor}>{detailsHint}</p>
          )}
        </div>
      ) : null}
    </div>
    </LazyMotion>
  );
}
