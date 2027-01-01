import { useSyncExternalStore } from "react";

import { personalClientConfig } from "@/config/site-client";

/* The eyes keep Aditya's hours: from 1am until 6am in New Delhi they are
   too sleepy to open fully. */
const NIGHT_FROM_HOUR = 1;
const NIGHT_UNTIL_HOUR = 6;
const CHECK_MS = 60_000;

const { timeZone } = personalClientConfig.location;
const hourFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "numeric",
  hourCycle: "h23",
});
const clockFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "numeric",
  minute: "2-digit",
});

export function isNightAt(date: Date) {
  const hour = Number(hourFormat.format(date));
  return hour >= NIGHT_FROM_HOUR && hour < NIGHT_UNTIL_HOUR;
}

/** Aditya's local time, for example "3:12 AM". */
export function formatClockAt(date: Date) {
  return clockFormat.format(date);
}

function subscribe(onChange: () => void) {
  const interval = window.setInterval(onChange, CHECK_MS);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** True during Aditya's night. The server always renders daytime. */
export function useNight() {
  return useSyncExternalStore(
    subscribe,
    () => isNightAt(new Date()),
    () => false,
  );
}
