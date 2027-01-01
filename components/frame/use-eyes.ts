"use client";

import { useEffect, useRef, type RefObject } from "react";

import { playSound } from "@/lib/site-sounds";

import { useNight } from "./night-clock";
import { createShakeDetector } from "./pointer-shake";

const MOTION = "(prefers-reduced-motion: no-preference)";
const NAP_AFTER_MS = 5 * 60_000;
const WAKE_MOVE_PX = 8;
const WAKE_EVENTS = ["pointerdown", "keydown", "wheel"] as const;
const FACE_IN_VIEW = 0.3;

/* The navbar owns one tracker for both pairs of eyes. Keep following the folding
   menu briefly after the pointer stops, then let the loop sleep. */
function trackPointer(bar: HTMLElement) {
  const eyes = Array.from(document.querySelectorAll<HTMLElement>("[data-eye]"));
  const isShake = createShakeDetector();
  let x = 0;
  let y = 0;
  let lastMove = 0;
  let frameId = 0;
  let gazeTimer = 0;
  let shyTarget: HTMLElement | undefined;

  function look(gaze: "left" | "right" | "crossed") {
    window.clearTimeout(gazeTimer);
    bar.dataset.gaze = gaze;
    gazeTimer = window.setTimeout(() => {
      bar.dataset.gaze = "returning";
      gazeTimer = window.setTimeout(() => delete bar.dataset.gaze, 420);
    }, gaze === "crossed" ? 720 : 560);
  }

  function frame() {
    frameId = 0;
    if (performance.now() - lastMove > 450) return;
    for (const eye of eyes) {
      const rect = eye.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const dx = x - rect.left - rect.width / 2;
      const dy = y - rect.top - rect.height / 2;
      const distance = Math.hypot(dx, dy);
      const reach = 66 / Math.max(distance, 90, rect.width * 0.7);
      eye.style.setProperty("--ex", `${dx * reach}%`);
      eye.style.setProperty("--ey", `${dy * reach}%`);

      // A larger exit radius lets the pointer rest on a pupil without
      // repeatedly startling it. The big footer eyes only follow the gaze.
      if (!bar.contains(eye)) continue;
      if (eye === shyTarget && distance > rect.width * 0.6) shyTarget = undefined;
      if (distance < rect.width * 0.33 && eye !== shyTarget) {
        shyTarget = eye;
        if (bar.dataset.gaze !== "crossed") {
          look(eye.dataset.eye === "menu" ? "right" : "left");
        }
      }
    }
    frameId = requestAnimationFrame(frame);
  }

  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    x = event.clientX;
    y = event.clientY;
    lastMove = performance.now();
    if (!event.buttons && isShake(x, y, lastMove)) look("crossed");
    if (!frameId) frameId = requestAnimationFrame(frame);
  }

  window.addEventListener("pointermove", move, { passive: true });
  return () => {
    window.removeEventListener("pointermove", move);
    cancelAnimationFrame(frameId);
    window.clearTimeout(gazeTimer);
    delete bar.dataset.gaze;
    for (const eye of eyes) {
      eye.style.removeProperty("--ex");
      eye.style.removeProperty("--ey");
    }
  };
}

/* Back after five minutes in a hidden tab, the navbar eyes are still asleep.
   They open on the first key, tap, scroll or real pointer move. A move has
   to cover some distance, so a stray event on return does not count. */
function watchNaps(bar: HTMLElement) {
  let hiddenAt = document.hidden ? Date.now() : 0;
  let start: { x: number; y: number } | undefined;

  function wake() {
    stopWaking();
    delete bar.dataset.nap;
    playSound("wake");
  }

  function move(event: PointerEvent) {
    if (!start) {
      start = { x: event.clientX, y: event.clientY };
      return;
    }
    const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (distance >= WAKE_MOVE_PX) wake();
  }

  function startWaking() {
    start = undefined;
    window.addEventListener("pointermove", move, { passive: true });
    for (const type of WAKE_EVENTS) {
      window.addEventListener(type, wake, { passive: true });
    }
  }

  function stopWaking() {
    window.removeEventListener("pointermove", move);
    for (const type of WAKE_EVENTS) window.removeEventListener(type, wake);
  }

  function sync() {
    if (document.hidden) {
      if (!hiddenAt) hiddenAt = Date.now();
      return;
    }
    const away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    if (away >= NAP_AFTER_MS && bar.dataset.nap === undefined) {
      bar.dataset.nap = "";
      startWaking();
    }
  }

  document.addEventListener("visibilitychange", sync);
  return () => {
    document.removeEventListener("visibilitychange", sync);
    stopWaking();
    delete bar.dataset.nap;
  };
}

/* One pair of eyes is awake at a time: while the footer face is on screen,
   the navbar eyes close so the two read as one character. Pages without the
   footer face, such as the 404, have nothing to watch. */
function watchFace(bar: HTMLElement) {
  const face = document.querySelector("[data-sleeping-face]");
  if (!face) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry && entry.intersectionRatio >= FACE_IN_VIEW) {
        bar.dataset.resting = "";
      } else {
        delete bar.dataset.resting;
      }
    },
    { threshold: FACE_IN_VIEW },
  );
  observer.observe(face);
  return () => {
    observer.disconnect();
    delete bar.dataset.resting;
  };
}

export function useEyes(
  barRef: RefObject<HTMLDivElement | null>,
  theme: string | undefined,
) {
  const previousTheme = useRef(theme);
  const night = useNight();

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const pointer = window.matchMedia(`(pointer: fine) and ${MOTION}`);
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = pointer.matches && !document.hidden ? trackPointer(bar) : undefined;
    };
    sync();
    pointer.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop?.();
      pointer.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [barRef]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    return watchNaps(bar);
  }, [barRef]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    return watchFace(bar);
  }, [barRef]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    if (night) bar.dataset.night = "";
    else delete bar.dataset.night;
  }, [barRef, night]);

  // React to the resolved theme so the palette, shortcut and system setting
  // all get the same response. Never squint on the initial theme resolution.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const before = previousTheme.current;
    previousTheme.current = theme;
    const motion = window.matchMedia(MOTION);
    let reopen = 0;
    const blink = (squint = false) => {
      if (!motion.matches || document.hidden) return;
      bar.dataset.blink = squint ? "squint" : "blink";
      reopen = window.setTimeout(
        () => delete bar.dataset.blink,
        squint ? 800 : 130,
      );
    };
    if (before && theme && before !== theme) {
      blink(theme === "light");
    }
    const interval = window.setInterval(() => {
      if (!bar.dataset.gaze) blink();
    }, 5200);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(reopen);
      delete bar.dataset.blink;
    };
  }, [barRef, theme]);
}
