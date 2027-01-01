import { useSyncExternalStore } from "react";

import { siteSounds } from "@/config/site-client";

const preference = "akoder:sounds";
let sessionEnabled: boolean | undefined;
const clips = new Map<keyof typeof siteSounds, HTMLAudioElement>();
let playing: HTMLAudioElement | undefined;

function soundsEnabled() {
  if (sessionEnabled !== undefined) return sessionEnabled;
  try {
    return window.localStorage.getItem(preference) !== "off";
  } catch {
    return true;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(preference, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(preference, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useSoundsEnabled() {
  return useSyncExternalStore(subscribe, soundsEnabled, () => true);
}

export function setSoundsEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(preference, enabled ? "on" : "off");
    sessionEnabled = undefined;
  } catch {
    // Keep mute working for this page even if storage is blocked.
    sessionEnabled = enabled;
  }
  window.dispatchEvent(new Event(preference));
  if (enabled) playSound("wake");
  else playing?.pause();
}

export function playSound(name: keyof typeof siteSounds) {
  if (typeof window === "undefined" || !soundsEnabled()) return;

  try {
    const clip = clips.get(name) ?? new Audio(siteSounds[name]);
    clips.set(name, clip);
    // A quick second action supersedes the first, even during a cold load.
    playing?.pause();
    playing = clip;
    clip.volume = 0.35;
    if (clip.readyState > 0) clip.currentTime = 0;
    void clip.play().catch(() => {});
  } catch {
    // Optional feedback must never interrupt navigation or clipboard actions.
  }
}

export function playCopySound() {
  playSound("copied");
}

export function useCopySoundSrc() {
  return useSoundsEnabled() ? siteSounds.copied : undefined;
}
