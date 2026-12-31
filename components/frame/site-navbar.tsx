"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";

import {
  isNavigationItemActive,
  navigationConfig,
  navigationItems,
} from "@/config/navigation";
import { bannerClientConfig } from "@/config/site-client";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

import { useEyes } from "./use-eyes";
import styles from "./site-navbar.module.css";

const SiteCommandPalette = dynamic(
  () =>
    import("@/components/shared/site-command-palette").then(
      (mod) => mod.SiteCommandPalette,
    ),
  { ssr: false },
);

const SMALL_QUERY = "(max-width: 820px)";

function Eye() {
  return (
    <span data-eye-pupil="" aria-hidden="true" className={styles.eyeInner} />
  );
}

/**
 * The stretch navbar. The "a" holds the tabs: open at the top, closing on
 * scroll down and opening on scroll up, on press or on keyboard focus. The
 * "o" switches the theme with a blink. On phones the bar sits at the bottom
 * and grows upwards into a menu whose last item is Search. Without
 * JavaScript the server-rendered open state stays, so every link works.
 */
export function SiteNavbar({
  placement = "column",
}: {
  placement?: "column" | "page";
}) {
  const pathname = usePathname();
  const { setTheme, resolvedTheme } = useTheme();
  const themeAudioRef = useRef<HTMLAudioElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  /* Rendered open so a browser without JavaScript keeps every link. */
  const [open, setOpen] = useState(true);
  const [shut, setShut] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);
  const openRef = useRef(open);

  useEyes();

  const applyOpen = useCallback((value: boolean) => {
    openRef.current = value;
    setOpen(value);
  }, []);

  /* Phones start closed; the small menu never auto-opens on scroll. */
  useEffect(() => {
    const small = window.matchMedia(SMALL_QUERY);
    const sync = () => {
      applyOpen(!small.matches);
    };
    sync();
    small.addEventListener("change", sync);
    return () => small.removeEventListener("change", sync);
  }, [applyOpen]);

  /* Close on scroll down, open on scroll up; phones only ever close. */
  useEffect(() => {
    let last = window.scrollY;
    const small = window.matchMedia(SMALL_QUERY);
    const onScroll = () => {
      const y = window.scrollY;
      if (barRef.current?.querySelector(":focus-visible")) return;
      if (small.matches) {
        if (Math.abs(y - last) > 8) applyOpen(false);
      } else if (y < 140 || y < last - 4) {
        applyOpen(true);
      } else if (y > last + 4) {
        applyOpen(false);
      }
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [applyOpen]);

  /* Escape closes the phone menu. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        openRef.current &&
        window.matchMedia(SMALL_QUERY).matches
      ) {
        barRef.current?.querySelector("button")?.focus();
        applyOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyOpen]);

  /* An occasional blink across every eye on the bar. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const blink = window.setInterval(() => {
      setShut(true);
      window.setTimeout(() => setShut(false), 130);
    }, 5200);
    return () => window.clearInterval(blink);
  }, []);

  useEffect(() => {
    const audio = themeAudioRef.current;
    return () => audio?.pause();
  }, []);

  const playThemeAudio = () => {
    if (themeAudioRef.current) {
      themeAudioRef.current.currentTime = 0;
      themeAudioRef.current.play().catch(() => {});
    }
  };

  const toggleTheme = useCallback(
    (method: "button" | "shortcut_key" = "button") => {
      playThemeAudio();
      const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
      trackEvent("theme_toggled", { theme: nextTheme, method });
      setTheme(nextTheme);
    },
    [resolvedTheme, setTheme],
  );

  /* The theme switch blinks the eyes: shut first, swap, reopen. */
  const onThemePress = useCallback(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setShut(true);
    window.setTimeout(
      () => {
        toggleTheme("button");
        setShut(false);
      },
      calm ? 0 : 140,
    );
  }, [toggleTheme]);

  /* Ctrl/Cmd+K opens the palette everywhere, D switches the theme. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        (event.target as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteMounted(true);
        setPaletteOpen((previous) => !previous);
        return;
      }
      if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.repeat &&
        event.key.toLowerCase() ===
          bannerClientConfig.themeShortcut.toLowerCase()
      ) {
        event.preventDefault();
        toggleTheme("shortcut_key");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleTheme]);

  /* Focus inside the bar keeps it open; choosing an item closes the menu. */
  const onFocusCapture = () => {
    if (
      !openRef.current &&
      barRef.current?.querySelector(":focus-visible") &&
      !window.matchMedia(SMALL_QUERY).matches
    )
      applyOpen(true);
  };

  const onNavigate = () => {
    if (window.matchMedia(SMALL_QUERY).matches) applyOpen(false);
  };

  const sorted = navigationItems.slice().sort((a, b) => a.order - b.order);

  return (
    <>
      <div
        ref={barRef}
        className={cn(
          styles.navbar,
          placement === "page" && styles.standalone,
          open && styles.open,
          shut && styles.shut,
        )}
        onFocusCapture={onFocusCapture}
      >
        <div className={styles.a}>
          <button
            type="button"
            data-eye=""
            className={styles.eye}
            aria-label={navigationConfig.menu}
            aria-expanded={open}
            onClick={() => applyOpen(!openRef.current)}
          >
            <Eye />
          </button>
          <div className={styles.fold} inert={!open}>
            <div className={styles.foldInner}>
              <nav aria-label={navigationConfig.label} className="contents">
                {sorted.map((item) => {
                  const active = isNavigationItemActive(item, pathname);
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={styles.link}
                      onClick={onNavigate}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <button
                  type="button"
                  className={styles.searchItem}
                  onClick={() => {
                    applyOpen(false);
                    setPaletteMounted(true);
                    setPaletteOpen(true);
                  }}
                >
                  {navigationConfig.search}
                </button>
              </nav>
            </div>
          </div>
        </div>
        <button
          type="button"
          data-eye=""
          className={styles.o}
          aria-label={bannerClientConfig.themeToggleLabel}
          title={bannerClientConfig.themeTooltip}
          onClick={onThemePress}
        >
          <Eye />
        </button>
      </div>

      <audio
        ref={themeAudioRef}
        src={bannerClientConfig.switchAudioSrc}
        preload="none"
      />

      {paletteMounted && (
        <SiteCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      )}
    </>
  );
}
