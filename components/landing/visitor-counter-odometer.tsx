"use client";

import { useEffect, useState } from "react";
import { SiteSticker } from "@/components/shared/site-sticker";

/* Odometer digits roll inside a fixed-height cell with a subtle spring settle
   so the counter speaks the site's motion language without a JS runtime. */
const CELL_HEIGHT = "28px";

function Digit({ digit, rolled }: { digit: number; rolled: boolean }) {
  // Keep the same markup during hydration, even when the browser prefers
  // reduced motion. CSS disables the transition so the wheel resolves at once.
  return (
    <span
      className="inline-block overflow-hidden"
      style={{ height: CELL_HEIGHT }}
    >
      <span
        className="flex flex-col transition-transform duration-[480ms] ease-[cubic-bezier(0.22,1.08,0.36,1)] motion-reduce:transition-none"
        style={{
          transform: rolled
            ? `translateY(calc(${digit} * -${CELL_HEIGHT}))`
            : "translateY(0)",
        }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span
            key={n}
            className="flex items-center justify-center leading-none"
            style={{ height: CELL_HEIGHT }}
          >
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}

export function VisitorCounterOdometer({ visitors }: { visitors: number }) {
  const [rolled, setRolled] = useState(false);
  const chars = visitors.toLocaleString("en-US").split("");

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setRolled(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <p
      className="liquid-glass flex flex-wrap items-center justify-center rounded-full px-5 py-1.5 font-mono text-[11px] tracking-[0.15em] text-muted-foreground"
    >
      {/* The odometer stacks all numerals 0-9 per column to animate the roll,
          so assistive tech / crawlers would otherwise read the entire digit
          wheel. Hide the animated visual and expose the real number below. */}
      <span aria-hidden="true" className="flex flex-wrap items-center justify-center">
        <span>Say hi to</span>
        <SiteSticker
          name="app-badge"
          width={37}
          height={18}
          loading="lazy"
          className="ml-1.5"
          aria-hidden="true"
        />
        {/* tracking-normal plus an explicit gap: the digits are separate flex
            items, so inherited letter-spacing would space them unevenly. The
            gap mirrors the 0.15em rhythm of the surrounding text. */}
        <span className="ml-1.5 flex items-center gap-[0.15em] font-medium tracking-normal text-foreground">
          <span className="leading-none">+</span>
          {chars.map((char, index) =>
            char >= "0" && char <= "9" ? (
              <Digit
                key={`${chars.length}-${index}`}
                digit={Number(char)}
                rolled={rolled}
              />
            ) : (
              <span key={index} className="leading-none">
                {char}
              </span>
            ),
          )}
        </span>
        <span className="ml-1.5">peeps</span>
      </span>
      <span className="sr-only">
        Say hi to {visitors.toLocaleString("en-US")} peeps
      </span>
    </p>
  );
}
