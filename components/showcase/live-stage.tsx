"use client";

import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { ComponentDemo } from "@/components/showcase/component-demo";
import { PRESS_TO_PLAY } from "@/components/showcase/press-to-play";
import { previewFontClassName } from "@/lib/preview-fonts";
import styles from "@/components/showcase/showcase.module.css";

export { PRESS_TO_PLAY } from "./press-to-play";

/** How far ahead of the viewport a card starts loading its demo. */
const NEAR_MARGIN = "400px";
/** Never scale a demo below this share of its natural size. */
const MIN_SCALE = 0.6;
/** Inner breathing room inside the stage, mirrored in the module css. */
const STAGE_PADDING = 40;

/**
 * Rescues the rest of the catalog when one demo throws: the failed card
 * shows a quiet notice instead of taking the page down with it. React
 * remounts the boundary when the card unmounts offscreen, so the demo gets
 * a fresh try the next time it is mounted.
 */
class DemoErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Component demo failed to render", error);
  }

  render() {
    if (this.state.failed) {
      return <div className={styles.unavailable}>Preview unavailable</div>;
    }
    return this.props.children;
  }
}

/**
 * The live heart of a component card: mounts the real demo lazily, scales it
 * down (never up) until it fits the fixed-height stage, and lets anything
 * still taller scroll inside the stage instead of stretching the card.
 *
 * Wide demos fill the stage width; small ones sit centered. The measurement
 * re-runs on resize, on content changes, and after theme or font swaps
 * because ResizeObserver covers all of those.
 */
export function LiveStage({ id, title }: { id: string; title: string }) {
  const pressToPlay = PRESS_TO_PLAY.has(id);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [scale, setScale] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState<number | null>(null);

  // Demos with global shortcuts stop as soon as their card leaves the viewport.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const handle = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(handle);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (pressToPlay) {
            if (!entry.isIntersecting) setPlaying(false);
          } else if (entry.isIntersecting) {
            setNear(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: pressToPlay ? "0px" : NEAR_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [pressToPlay]);

  const measure = useCallback(() => {
    const stage = scrollRef.current;
    const content = contentRef.current;
    if (!stage || !content) return;

    const availableWidth = stage.clientWidth - STAGE_PADDING;
    const availableHeight = stage.clientHeight - STAGE_PADDING;
    const naturalWidth = Math.max(content.offsetWidth, content.scrollWidth, 1);
    const naturalHeight = content.offsetHeight || 1;

    const fit = Math.min(
      1,
      availableWidth / naturalWidth,
      availableHeight / naturalHeight,
    );
    const next = Math.max(fit, MIN_SCALE);
    setScale((current) => (Math.abs(current - next) > 0.005 ? next : current));
    // A scaled element keeps its layout box, so collapse the leftover space
    // or the stage would scroll through empty air below the demo.
    setLayoutHeight((current) => {
      const compensated = naturalHeight * next;
      return current === null || Math.abs(current - compensated) > 1
        ? compensated
        : current;
    });
  }, []);

  useEffect(() => {
    const stage = scrollRef.current;
    const content = contentRef.current;
    if (!stage || !content || typeof ResizeObserver === "undefined") {
      measure();
      return;
    }
    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(stage);
    observer.observe(content);
    return () => observer.disconnect();
  }, [measure, near, playing]);

  const mounted = pressToPlay ? playing : near;
  const showOverlay = pressToPlay && !playing;

  return (
    <div ref={scrollRef} className={styles.stageScroll}>
      {mounted ? (
        <div className={styles.measure}>
          <div
            className={styles.scaled}
            data-ready={layoutHeight === null ? "false" : "true"}
            style={
              layoutHeight === null
                ? undefined
                : { height: layoutHeight, flexShrink: 0 }
            }
          >
            <div
              ref={contentRef}
              className={`${styles.demo} component-preview ${previewFontClassName}`}
              style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}
            >
              <DemoErrorBoundary key={id}>
                <ComponentDemo
                  id={id}
                  props={id === "contact-channels" ? { shortcuts: false } : undefined}
                />
              </DemoErrorBoundary>
            </div>
          </div>
        </div>
      ) : null}
      {showOverlay ? (
        <div className={styles.playOverlay}>
          <button
            type="button"
            className={styles.playButton}
            onClick={() => setPlaying(true)}
            aria-label={`Play the ${title} demo`}
          >
            <svg
              width="10"
              height="12"
              viewBox="0 0 10 12"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M0 0.5v11c0 0.6 0.7 1 1.2 0.7l8-5.5c0.4-0.3 0.4-1 0-1.3l-8-5.5C0.7-0.5 0-0.1 0 0.5z" />
            </svg>
            Play
          </button>
        </div>
      ) : null}
    </div>
  );
}
