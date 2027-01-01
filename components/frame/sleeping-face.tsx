"use client";

import { useEffect, useRef, useState } from "react";

import type { DiscordStatus } from "@/lib/discord-status";
import { playSound } from "@/lib/site-sounds";

import { useDiscordPresence } from "./use-discord-presence";
import styles from "./frame.module.css";

const presenceTitles: Record<DiscordStatus, string> = {
  online: "Online on Discord",
  idle: "Idle on Discord",
  dnd: "Busy on Discord",
  offline: "Offline on Discord",
};

/* The eyes follow Aditya's Discord status: open while online or busy,
   drowsy while idle, asleep while offline or unknown. */
export function SleepingFace() {
  const [wake, setWake] = useState<"wink" | "awake">();
  const timer = useRef<number>(0);
  const status = useDiscordPresence()?.discord_status;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function wink() {
    playSound("wake");
    window.clearTimeout(timer.current);
    setWake("wink");
    const sleep = () => setWake(undefined);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timer.current = window.setTimeout(sleep, 1200);
      return;
    }
    timer.current = window.setTimeout(() => {
      setWake("awake");
      timer.current = window.setTimeout(sleep, 980);
    }, 220);
  }

  return (
    <footer className={styles.footer}>
      <div className={styles.scene} data-sleeping-face="">
        <button
          type="button"
          aria-label="Wake the sleepy eyes"
          className={styles.face}
          data-wake={wake}
          data-presence={status}
          title={status ? presenceTitles[status] : undefined}
          onClick={wink}
        >
          <span data-eye="" aria-hidden="true" className={styles.faceEye}>
            <span data-eye-pupil="" className={styles.facePupil} />
          </span>
          <span data-eye="" aria-hidden="true" className={styles.faceEye}>
            <span data-eye-pupil="" className={styles.facePupil} />
          </span>
        </button>
      </div>
    </footer>
  );
}
