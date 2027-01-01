"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/* Holds the plate back until every image inside it has settled, so the
   painting and the screenshot arrive together instead of popping in one after
   the other. Errors count as settled, so a broken image never hides the
   plate. The hiding itself lives in CSS behind `scripting: enabled`, so the
   plate renders normally without JavaScript. */
export function PlateFrame({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;

    const images = Array.from(frame.querySelectorAll("img"));
    const settle = () => {
      if (images.every((image) => image.complete)) setReady(true);
    };

    for (const image of images) {
      image.addEventListener("load", settle);
      image.addEventListener("error", settle);
    }
    settle();

    return () => {
      for (const image of images) {
        image.removeEventListener("load", settle);
        image.removeEventListener("error", settle);
      }
    };
  }, []);

  return (
    <div ref={ref} className={className} data-ready={ready || undefined}>
      {children}
    </div>
  );
}
