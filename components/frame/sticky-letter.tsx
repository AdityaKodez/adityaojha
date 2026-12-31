"use client";

import { useEffect, useRef } from "react";

/* A letter taller than the window sticks by its bottom edge, so nothing is
   ever cut off. Without JavaScript it scrolls normally. */
function useStickyFit(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const letter = ref.current;
    if (!letter) return;
    const fit = () => {
      letter.style.top = `${Math.min(0, window.innerHeight - letter.offsetHeight)}px`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(letter);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [ref]);
}

export function StickyLetter({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useStickyFit(ref);
  return (
    <header ref={ref} className={className}>
      {children}
    </header>
  );
}
