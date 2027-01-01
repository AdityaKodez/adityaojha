"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";

import { FaGithub } from "@/components/shared/brand-icons";
import { Volume2, VolumeX } from "@/components/shared/site-icons";
import {
  isNavigationItemActive,
  navigationConfig,
  navigationItems,
} from "@/config/navigation";
import { bannerClientConfig } from "@/config/site-client";
import { trackEvent } from "@/lib/analytics";
import {
  playSound,
  setSoundsEnabled,
  useSoundsEnabled,
} from "@/lib/site-sounds";
import { cn } from "@/lib/utils";

import { useEyes } from "./use-eyes";
import styles from "./site-navbar.module.css";

const SMALL_QUERY = "(max-width: 820px)";

const SiteCommandPalette = dynamic(() =>
  import("@/components/shared/site-command-palette").then(
    (mod) => mod.SiteCommandPalette,
  ),
);

function Eye() {
  return (
    <span data-eye-pupil="" aria-hidden="true" className={styles.eyeInner} />
  );
}

/**
 * The stretch navbar. The "a" holds the tabs: open at the top, closing on
 * scroll down and opening on scroll up, on press or on keyboard focus. The
 * "o" switches the theme with a blink. On phones the bar sits at the bottom
 * and grows upwards into a menu with search and sound controls. Without
 * JavaScript the server-rendered open state stays, so every link works.
 */
export function SiteNavbar({
  placement = "column",
}: {
  placement?: "column" | "page";
}) {
  const pathname = usePathname();
  const { setTheme, resolvedTheme } = useTheme();
  const soundsEnabled = useSoundsEnabled();
  const SoundIcon = soundsEnabled ? Volume2 : VolumeX;
  const barRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  /* Rendered open so a browser without JavaScript keeps every link. */
  const [open, setOpen] = useState(true);
  const [ready, setReady] = useState(false);
  const [palette, setPalette] = useState<"unloaded" | "open" | "closed">("unloaded");
  const returnFocus = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  const manuallyClosed = useRef(false);

  useEyes(barRef, resolvedTheme);

  const applyOpen = useCallback((value: boolean) => {
    if (value && manuallyClosed.current) return;
    openRef.current = value;
    setOpen(value);
  }, []);

  // Only another press of the menu button can undo a manual close.
  const toggleMenu = () => {
    const nextOpen = !openRef.current;
    playSound(nextOpen ? "open" : "close");
    manuallyClosed.current = !nextOpen;
    applyOpen(nextOpen);
  };

  /* Phones start closed; the small menu never auto-opens on scroll. */
  useEffect(() => {
    const small = window.matchMedia(SMALL_QUERY);
    const sync = () => {
      applyOpen(!small.matches);
      setReady(true);
    };
    sync();
    small.addEventListener("change", sync);
    return () => small.removeEventListener("change", sync);
  }, [applyOpen]);

  /* Close on scroll down, open on scroll up; phones only ever close. */
  useEffect(() => {
    let last = window.scrollY;
    const small = window.matchMedia(SMALL_QUERY);
    const face = document.querySelector("[data-sleeping-face]");
    // The phone bar stops just above the face so both eyes remain tappable.
    const positionBar = () => {
      if (!small.matches || !face) return;
      const overlap = Math.max(
        0,
        window.innerHeight - face.getBoundingClientRect().top,
      );
      rowRef.current?.style.setProperty("--face-overlap", `${overlap}px`);
    };
    const onScroll = () => {
      const y = window.scrollY;
      positionBar();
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
    positionBar();
    window.addEventListener("resize", positionBar);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", positionBar);
      window.removeEventListener("scroll", onScroll);
    };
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
        playSound("close");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyOpen]);

  const toggleTheme = useCallback(
    (method: "button" | "shortcut_key" = "button") => {
      const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
      playSound(nextTheme);
      trackEvent("theme_toggled", { theme: nextTheme, method });
      setTheme(nextTheme);
    },
    [resolvedTheme, setTheme],
  );

  const openPalette = useCallback(() => {
    const small = window.matchMedia(SMALL_QUERY).matches;
    returnFocus.current = small && openRef.current
      ? barRef.current?.querySelector("[data-eye=menu]") ?? null
      : document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (small) applyOpen(false);
    playSound("search");
    setPalette("open");
  }, [applyOpen]);

  const closePalette = useCallback(() => {
    setPalette("closed");
    returnFocus.current?.focus({ preventScroll: true });
  }, []);

  /* Keep the palette chunk off the initial page. The navbar owns its shortcut. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      const search = (event.metaKey || event.ctrlKey) && !event.altKey &&
        !event.shiftKey && event.key.toLowerCase() === "k";
      if (palette === "open") {
        if (search) {
          event.preventDefault();
          closePalette();
        }
        return;
      }
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement ||
        document.querySelector('[role="dialog"][data-state="open"]') ||
        (event.target as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if (search) {
        event.preventDefault();
        openPalette();
        return;
      }
      if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() ===
          bannerClientConfig.themeShortcut.toLowerCase()
      ) {
        // Snake can register its window listener after ours. Give it the
        // entire key event to claim D before switching the site theme.
        requestAnimationFrame(() => {
          if (!event.defaultPrevented) toggleTheme("shortcut_key");
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closePalette, openPalette, palette, toggleTheme]);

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
        ref={rowRef}
        className={cn(
          styles.barRow,
          placement === "page" && styles.standaloneRow,
          open && styles.rowOpen,
        )}
      >
        <div
          ref={barRef}
          className={cn(
            styles.navbar,
            placement === "page" && styles.standalone,
            open && styles.open,
          )}
          data-ready={ready ? "" : undefined}
          onFocusCapture={onFocusCapture}
        >
          <div className={styles.a}>
            <button
              type="button"
              data-eye="menu"
              className={styles.eye}
              aria-label={navigationConfig.menu}
              aria-expanded={open}
              onClick={toggleMenu}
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
                    className={styles.search}
                    aria-label={navigationConfig.search}
                    aria-haspopup="dialog"
                    aria-keyshortcuts="Control+k Meta+k"
                    title={navigationConfig.searchTooltip}
                    onClick={openPalette}
                  >
                    {navigationConfig.search}
                  </button>
                </nav>
              </div>
            </div>
          </div>
          <button
            type="button"
            data-eye="theme"
            className={styles.o}
            aria-label={bannerClientConfig.themeToggleLabel}
            title={bannerClientConfig.themeTooltip}
            onClick={() => toggleTheme("button")}
          >
            <Eye />
          </button>
        </div>
        <div className={styles.side}>
          <a
            href={navigationConfig.githubHref}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(styles.roundButton, styles.github)}
            aria-label={navigationConfig.githubLabel}
            title={navigationConfig.githubTooltip}
            onClick={() =>
              trackEvent("github_repo_clicked", {
                repo_url: navigationConfig.githubHref,
              })
            }
          >
            <FaGithub size={20} aria-hidden="true" className="shrink-0" />
          </a>
          <button
            type="button"
            className={cn(styles.roundButton, styles.soundToggle)}
            aria-label="Sound effects"
            aria-pressed={soundsEnabled}
            title={soundsEnabled ? "Mute sounds" : "Enable sounds"}
            onClick={() => setSoundsEnabled(!soundsEnabled)}
          >
            <SoundIcon
              key={soundsEnabled ? "sound-on" : "sound-off"}
              size={21}
              className="shrink-0"
            />
          </button>
        </div>
      </div>
      {palette !== "unloaded" && (
        <SiteCommandPalette
          open={palette === "open"}
          onOpenChange={(next) => (next ? openPalette() : closePalette())}
        />
      )}
    </>
  );
}
