"use client";

import { useEffect } from "react";

/* One shared pointer listener and one animation loop for the whole page.
   Every pupil on the page (the navbar letters, the sleeping face) carries
   `data-eye-pupil` inside a `data-eye` box. While the pointer moves, the
   loop pushes each pupil toward it; after a quiet beat the loop stops, so
   an idle page does no work. Touch and reduced motion skip the tracking
   entirely. */

const IDLE_STOP_MS = 900;

let listening = false;
let rafId = 0;
let lastMove = 0;
let pointerX = 0;
let pointerY = 0;
let users = 0;

function pupils(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-eye-pupil]"));
}

function frame() {
  rafId = 0;
  const now = performance.now();
  if (now - lastMove > IDLE_STOP_MS) {
    return;
  }
  for (const pupil of pupils()) {
    const box = pupil.closest("[data-eye]");
    if (!(box instanceof HTMLElement)) continue;
    const rect = box.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    const dx = pointerX - rect.left - rect.width / 2;
    const dy = pointerY - rect.top - rect.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, distance / Math.max(90, rect.width * 0.7)) * 66;
    pupil.style.setProperty("--ex", `${(dx / distance) * reach}%`);
    pupil.style.setProperty("--ey", `${(dy / distance) * reach}%`);
  }
  rafId = requestAnimationFrame(frame);
}

function kick() {
  if (rafId === 0) {
    rafId = requestAnimationFrame(frame);
  }
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  lastMove = performance.now();
  kick();
}

function start() {
  if (listening) return;
  listening = true;
  lastMove = performance.now();
  window.addEventListener("pointermove", onPointerMove, { passive: true });
}

function stop() {
  if (!listening) return;
  listening = false;
  window.removeEventListener("pointermove", onPointerMove);
  if (rafId !== 0) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function eyesEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  return window.matchMedia("(pointer: fine)").matches;
}

/**
 * Registers this page for shared eye tracking. Cheap to mount once per
 * frame: the listener and the loop exist at most once no matter how many
 * callers use the hook.
 */
export function useEyes(): void {
  useEffect(() => {
    if (!eyesEnabled()) return;
    users += 1;
    start();
    return () => {
      users -= 1;
      if (users <= 0) {
        users = 0;
        stop();
      }
    };
  }, []);
}
