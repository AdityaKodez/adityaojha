"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { useEyes } from "./use-eyes";
import styles from "./frame.module.css";

/**
 * The footer: only the sleeping face, in the page colour. It sleeps with
 * flattened pupils, wakes while pointed at or keyboard-focused, and shares
 * the page's single eye-tracking loop. Decorative, so it never intercepts
 * a screen reader.
 */
export function SleepingFace() {
  const [awake, setAwake] = useState(false);
  useEyes();

  return (
    <footer className={styles.footer} aria-hidden="true">
      <div
        className={cn(styles.face, !awake && styles.faceAsleep)}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setAwake(true);
        }}
        onPointerLeave={() => setAwake(false)}
      >
        <span data-eye="" className={styles.faceEye}>
          <span data-eye-pupil="" className={styles.facePupil} />
        </span>
        <span data-eye="" className={styles.faceEye}>
          <span data-eye-pupil="" className={styles.facePupil} />
        </span>
      </div>
    </footer>
  );
}
