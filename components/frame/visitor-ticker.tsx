"use client";

import { useState } from "react";

import { useQuery } from "@/lib/react-query";

import styles from "./visitor-ticker.module.css";

const POLL_MS = 15_000;
const format = new Intl.NumberFormat("en-US");

async function fetchVisitors(): Promise<number> {
  const response = await fetch("/api/visitors");
  if (!response.ok) {
    throw new Error(`Visitor count request failed with ${response.status}.`);
  }
  const data = (await response.json()) as { visitors?: unknown } | null;
  const visitors = data?.visitors;
  if (typeof visitors !== "number" || !Number.isSafeInteger(visitors)) {
    throw new Error("Visitor count response has an unexpected shape.");
  }
  return visitors;
}

/**
 * The live visitor number. Starts from the server rendered value, polls for
 * newer ones and rolls only the digits that changed. It never counts down.
 */
export function VisitorTicker({ initial }: { initial: number }) {
  const { data } = useQuery("visitor-count", fetchVisitors, {
    staleTime: POLL_MS,
    refetchInterval: POLL_MS,
  });
  const value = Math.max(initial, data ?? initial);

  const [shown, setShown] = useState({ value, previous: value });
  if (shown.value !== value) setShown({ value, previous: shown.value });

  const next = format.format(shown.value);
  const previous = format.format(shown.previous).padStart(next.length, " ");

  return (
    <>
      <span className="sr-only">{next}</span>
      <span aria-hidden="true" className={styles.ticker}>
        {[...next].map((char, index) => {
          const place = next.length - index;
          const old = previous[index];
          if (char === old) return <span key={place}>{char}</span>;
          return (
            <span key={`${place}-${shown.value}`} className={styles.slot}>
              <span className={styles.out}>{old}</span>
              <span className={styles.in}>{char}</span>
            </span>
          );
        })}
      </span>
    </>
  );
}
