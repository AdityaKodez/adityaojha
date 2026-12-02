"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./press-button.module.css";

export interface PressButtonProps extends ComponentProps<"button"> {
  children: ReactNode;
  state?: "idle" | "loading" | "success";
  successLabel?: string;
  variant?: "default" | "secondary" | "outline" | "destructive" | "ghost" | "link" | "push";
  size?: "xs" | "sm" | "default" | "lg" | "icon";
  rounded?: boolean;
  flat?: boolean;
}

export function PressButton({
  children,
  state = "idle",
  successLabel = "Saved",
  variant = "default",
  size = "lg",
  rounded = false,
  flat = false,
  className,
  type = "button",
  onClick,
  "aria-disabled": ariaDisabled,
  ...props
}: PressButtonProps) {
  const busy = state === "loading";
  const blocked = busy || ariaDisabled === true || ariaDisabled === "true";
  const success = state === "success";

  return (
    <button
      {...props}
      type={type}
      data-slot="press-button"
      data-state={state}
      data-variant={variant}
      data-size={size}
      data-rounded={rounded || undefined}
      data-flat={flat || undefined}
      aria-busy={busy || undefined}
      aria-disabled={blocked || undefined}
      className={cn(styles.button, className)}
      onClick={(event) => {
        if (blocked) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClick?.(event);
      }}
    >
      <span className={styles.content}>
        <span className={styles.labelTrack} aria-hidden={success || undefined}>
          <span className={styles.clip}><span className={styles.label}>{children}</span></span>
        </span>
        <span className={styles.successTrack} aria-hidden={!success}>
          <span className={styles.clip}>
            <span className={styles.confirmation}>
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
                <path d="m3 8 3.2 3.3L13 4.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className={styles.successText}>{successLabel}</span>
            </span>
          </span>
        </span>
        <span className={styles.loader} aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none">
            {Array.from({ length: 12 }, (_, index) => (
              <path
                key={index}
                d="M10 2v3"
                transform={`rotate(${index * 30} 10 10)`}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity={(index + 1) / 12}
              />
            ))}
          </svg>
        </span>
      </span>
    </button>
  );
}
