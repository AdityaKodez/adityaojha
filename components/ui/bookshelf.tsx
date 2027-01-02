"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/utils";
import styles from "./bookshelf.module.css";

/* Layout values are in spine pixels, before the shelf is scaled to fit. */
const BOOK_GAP = 1.5;
const OPEN_GAP = 34;
const EDGE_ROOM = 24;
const MIN_SCALE = 0.8;
const MAX_SCALE = 1.3;

const SWIPE_DISTANCE = 40;
const WHEEL_DISTANCE = 60;
const WHEEL_PAUSE_MS = 350;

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

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getCoverWidth(book: BookshelfBook) {
  return book.spine.height * (book.cover.width / book.cover.height);
}

/** Places every spine in a row, leaving room around the open cover. */
function layoutBooks(books: readonly BookshelfBook[], activeId: string | null) {
  let cursor = 0;
  const placed = books.map((book, index) => {
    const open = book.id === activeId;
    if (index > 0) {
      cursor += open || books[index - 1].id === activeId ? OPEN_GAP : BOOK_GAP;
    }
    const x = cursor;
    const coverWidth = getCoverWidth(book);
    const footprint = open ? coverWidth : book.spine.width;
    cursor += footprint;
    return { book, open, x, coverWidth, footprint };
  });
  return { placed, rowWidth: cursor };
}

/** The widest the row can get, so the scale holds still between books. */
function getWidestRow(books: readonly BookshelfBook[]) {
  const closed =
    books.reduce((total, book) => total + book.spine.width, 0) +
    BOOK_GAP * Math.max(0, books.length - 1);
  const opening = Math.max(
    0,
    ...books.map((book) => getCoverWidth(book) - book.spine.width),
  );
  return closed + opening + 2 * (OPEN_GAP - BOOK_GAP) + EDGE_ROOM;
}

function BookCover({
  book,
  open,
  unavailableMessage,
}: {
  book: BookshelfBook;
  open: boolean;
  unavailableMessage: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={cn(styles.face, styles.cover)}>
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
          loading={open ? "eager" : "lazy"}
          decoding="async"
          className={styles.image}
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
  const [shelf, setShelf] = useState(() => {
    const initial = books.some((book) => book.id === defaultBookId)
      ? defaultBookId
      : null;
    return { selected: initial, anchor: initial };
  });
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const empty = books.length === 0;
  const activeBook = books.find((book) => book.id === shelf.selected) ?? null;
  const lift = Number.isFinite(liftAmount) ? clamp(liftAmount, 0, 20) : 10;

  const { placed, rowWidth } = layoutBooks(books, activeBook?.id ?? null);
  const tallest = Math.max(0, ...books.map((book) => book.spine.height));
  const scale =
    viewportWidth === null
      ? null
      : clamp(viewportWidth / getWidestRow(books), MIN_SCALE, MAX_SCALE);

  // A row wider than its container slides to keep the current book in view.
  let shift = 0;
  if (scale !== null && viewportWidth !== null) {
    const overflow = viewportWidth - rowWidth * scale;
    const focus =
      placed.find((item) => item.book.id === shelf.anchor) ?? placed[0];
    if (overflow < 0 && focus) {
      const center = (focus.x + focus.footprint / 2) * scale;
      shift = clamp(viewportWidth / 2 - center, overflow, 0);
    }
  }

  const step = useCallback(
    (delta: number) => {
      setShelf((current) => {
        const from = books.findIndex(
          (book) => book.id === (current.selected ?? current.anchor),
        );
        const next = from < 0 ? 0 : clamp(from + delta, 0, books.length - 1);
        const id = books[next]?.id ?? null;
        return { selected: id, anchor: id };
      });
    },
    [books],
  );

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      setViewportWidth(entry.contentRect.width);
      // Transitions start only after the first fitted frame has painted.
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => setReady(true));
      });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [empty]);

  // Sideways scrolling turns the shelf. Vertical scrolling stays with the page.
  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    let travelled = 0;
    let pausedUntil = 0;
    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (event.timeStamp < pausedUntil) return;
      travelled += event.deltaX;
      if (Math.abs(travelled) < WHEEL_DISTANCE) return;
      step(Math.sign(travelled));
      travelled = 0;
      pausedUntil = event.timeStamp + WHEEL_PAUSE_MS;
    }
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [step, empty]);

  useEffect(() => {
    const node = root.current;
    if (!node || !revealOnScroll) return;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      return;
    }
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    node.dataset.shelfReveal = "pending";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        node.dataset.shelfReveal = "done";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -120px 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      delete node.dataset.shelfReveal;
    };
  }, [revealOnScroll, empty]);

  useEffect(() => {
    function close() {
      setShelf((current) => ({ ...current, selected: null }));
    }

    function dismissOutside(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element) {
        // Presses inside the shelf pick books or start a swipe.
        if (viewport.current?.contains(target)) return;
        // The header floats over the page; pressing its controls (theme,
        // search, GitHub, menu) must not close an open book.
        if (target.closest("header")) return;
      }
      close();
    }

    function dismissOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") close();
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, []);

  function moveWithKeys(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const targets: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: books.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = clamp(targets[event.key], 0, books.length - 1);
    setShelf({ selected: books[next].id, anchor: books[next].id });
    root.current
      ?.querySelectorAll<HTMLButtonElement>("[data-bookshelf-book]")
      [next]?.focus({ preventScroll: true });
  }

  if (empty) {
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
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn(styles.shelf, className)}
      data-align={align}
      data-ready={ready}
      style={
        {
          ...(scale !== null && { "--book-scale": scale }),
          "--lift": `${lift}px`,
        } as CSSProperties
      }
    >
      <div
        ref={viewport}
        className={styles.viewport}
        onPointerDown={(event) => {
          swiped.current = false;
          swipeStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const start = swipeStart.current;
          swipeStart.current = null;
          if (!start) return;
          const x = event.clientX - start.x;
          const y = event.clientY - start.y;
          if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) < Math.abs(y)) return;
          swiped.current = true;
          step(x < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onClickCapture={(event) => {
          // The click that ends a swipe must not also toggle a book.
          if (!swiped.current) return;
          swiped.current = false;
          event.stopPropagation();
        }}
      >
        <div className={styles.stage}>
          <div
            className={styles.books}
            style={
              {
                "--row": rowWidth,
                "--tallest": tallest,
                "--shift": `${shift}px`,
              } as CSSProperties
            }
          >
            {placed.map(({ book, open, x, coverWidth }, index) => (
              <div
                key={book.id}
                className={styles.slot}
                data-open={open}
                style={
                  {
                    "--x": x,
                    "--w": book.spine.width,
                    "--h": book.spine.height,
                    "--c": coverWidth,
                    "--binding": `url(${JSON.stringify(book.spine.src)})`,
                  } as CSSProperties
                }
              >
                <button
                  type="button"
                  data-bookshelf-book={book.id}
                  className={styles.hit}
                  aria-label={`${book.title}, by ${book.author}`}
                  aria-pressed={open}
                  onClick={() =>
                    setShelf({
                      selected: open ? null : book.id,
                      anchor: book.id,
                    })
                  }
                  onFocus={(event) => {
                    if (!event.currentTarget.matches(":focus-visible")) return;
                    setShelf((current) => ({ ...current, anchor: book.id }));
                  }}
                  onKeyDown={(event) => moveWithKeys(event, index)}
                />
                <span className={styles.shadow} aria-hidden="true" />
                <span className={styles.pull} aria-hidden="true">
                  <span className={styles.box}>
                    <span className={cn(styles.face, styles.spine)}>
                      {/* Artwork uses the supplied URL without a framework image loader. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={book.spine.src}
                        alt=""
                        width={book.spine.width}
                        height={book.spine.height}
                        loading="lazy"
                        decoding="async"
                        className={styles.image}
                      />
                    </span>
                    <BookCover
                      key={book.cover.src}
                      book={book}
                      open={open}
                      unavailableMessage={coverUnavailableMessage}
                    />
                    <span className={cn(styles.face, styles.back)} />
                    <span className={cn(styles.face, styles.top)} />
                    <span className={cn(styles.face, styles.edge)} />
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {showDetails ? (
        <div className={styles.details} aria-live="polite">
          {activeBook ? (
            <div key={activeBook.id} className={styles.caption}>
              <p className={styles.detailsTitle}>{activeBook.title}</p>
              <p className={styles.detailsAuthor}>{activeBook.author}</p>
              {activeBook.note ? (
                <p className={styles.detailsNote}>{activeBook.note}</p>
              ) : null}
            </div>
          ) : (
            <p className={styles.detailsAuthor}>{detailsHint}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
