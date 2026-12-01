"use client";

import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";

/**
 * Decoration for the dead space either side of the centered column.
 *
 * A fixed, inert layer that hangs a dot field off each frame edge. Both bands
 * are anchored to `--frame-max-w`, so they track the column rather than the
 * viewport and stay aligned on routes that widen the frame.
 *
 * The grid is drawn twice per band — a muted base layer and an accent layer
 * revealed through a soft circle that follows the pointer, so the dots light up
 * under the cursor. Pointer coordinates are written straight to the accent
 * layer's style as CSS variables, which keeps the effect off React's render
 * path.
 *
 * Only shown from `xl` up: below that the gutter is narrower than the section
 * rail's reach and the bands would crowd it.
 */

/** 12rem of band, faded top and bottom so it never runs into the header. */
const BAND =
  "absolute inset-y-0 w-48 [mask-image:linear-gradient(to_bottom,transparent,black_6rem,black_calc(100%_-_6rem),transparent)]";

/** Fades the field out toward the viewport edge. Sits on the wrapper so the
 *  lit layer can spend its own mask on the pointer circle. */
const FIELD_FADE = {
  left: "[mask-image:linear-gradient(to_left,black,transparent_78%)]",
  right: "[mask-image:linear-gradient(to_right,black,transparent_78%)]",
};

export function FrameGutters() {
  const leftLit = useRef<HTMLDivElement>(null);
  const rightLit = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Match the xl visibility breakpoint as well as pointer capability, so
    // hidden bands never schedule pointer work.
    const query = window.matchMedia(
      "(min-width: 80rem) and (hover: hover) and (pointer: fine)",
    );

    // The bands are fixed, so their boxes only move on resize — measure once
    // and reuse instead of reading layout on every pointer sample.
    const MASK_REACH_PX = 128;
    let boxes: {
      el: HTMLDivElement;
      left: number;
      right: number;
      top: number;
      lit: boolean;
    }[] = [];
    const measure = () => {
      boxes = [];
      for (const el of [leftLit.current, rightLit.current]) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        boxes.push({
          el,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          lit: false,
        });
      }
    };

    let frame = 0;
    let clientX = 0;
    let clientY = 0;

    const paint = () => {
      frame = 0;
      for (const box of boxes) {
        const nearBand =
          clientX >= box.left - MASK_REACH_PX &&
          clientX <= box.right + MASK_REACH_PX;
        if (nearBand) {
          box.el.style.setProperty("--gutter-x", `${clientX - box.left}px`);
          box.el.style.setProperty("--gutter-y", `${clientY - box.top}px`);
          if (!box.lit) {
            box.el.style.setProperty("--gutter-lit", "1");
            box.lit = true;
          }
        } else if (box.lit) {
          box.el.style.setProperty("--gutter-lit", "0");
          box.lit = false;
        }
      }
    };

    let measured = false;
    const invalidateMeasure = () => {
      measured = false;
      boxes = [];
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!measured) {
        measure();
        measured = true;
      }
      clientX = event.clientX;
      clientY = event.clientY;
      if (frame === 0) frame = requestAnimationFrame(paint);
    };

    const dim = () => {
      for (const box of boxes) {
        if (box.lit) {
          box.el.style.setProperty("--gutter-lit", "0");
          box.lit = false;
        }
      }
    };

    const stopListening = () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", invalidateMeasure);
      document.documentElement.removeEventListener("pointerleave", dim);
      window.removeEventListener("blur", dim);
      dim();
      invalidateMeasure();
    };

    const updateListeners = () => {
      if (!query.matches) {
        stopListening();
        return;
      }

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("resize", invalidateMeasure);
      document.documentElement.addEventListener("pointerleave", dim);
      window.addEventListener("blur", dim);
    };

    updateListeners();
    query.addEventListener("change", updateListeners);

    return () => {
      query.removeEventListener("change", updateListeners);
      stopListening();
    };
  }, []);

  return (
    <div
      aria-hidden
      data-frame-gutters=""
      className="pointer-events-none fixed inset-0 z-0 hidden select-none overflow-hidden xl:block"
    >
      <div className="relative mx-auto h-full w-full max-w-[var(--frame-max-w)]">
        <div className={cn(BAND, "right-full")}>
          <div className={cn("absolute inset-0", FIELD_FADE.left)}>
            <div className="frame-gutter-dots absolute inset-0" />
            <div
              ref={leftLit}
              className="frame-gutter-dots-lit absolute inset-0"
            />
          </div>
        </div>

        <div className={cn(BAND, "left-full")}>
          <div className={cn("absolute inset-0", FIELD_FADE.right)}>
            <div className="frame-gutter-dots absolute inset-0" />
            <div
              ref={rightLit}
              className="frame-gutter-dots-lit absolute inset-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
