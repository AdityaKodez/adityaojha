"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { DiscordStatus } from "@/components/landing/discord-status";
import { TrazoColophon } from "@/components/landing/trazo-colophon";
import { SiteSticker } from "@/components/shared/site-sticker";
import { footerClientConfig as footerConfig } from "@/config/site-client";
import styles from "./footer-scene.module.css";

const FooterEarth = dynamic(
  () =>
    import("@/components/landing/footer-earth").then((mod) => mod.FooterEarth),
  { ssr: false },
);

const QUOTE_WORDS = (() => {
  const seen = new Map<string, number>();
  return footerConfig.quote.split(" ").map((word, delayStep) => {
    const count = (seen.get(word) ?? 0) + 1;
    seen.set(word, count);
    return {
      id: `${word}-${count}`,
      word,
      delayMs: delayStep * 75,
    };
  });
})();

export function FooterScene({ children }: { children: ReactNode }) {
  const stackRef = useRef<HTMLDivElement>(null);
  const earthStageRef = useRef<HTMLDivElement>(null);
  const earthParallaxRef = useRef<HTMLDivElement>(null);
  const [stackVisible, setStackVisible] = useState(false);
  const [earthVisible, setEarthVisible] = useState(false);
  const [earthMounted, setEarthMounted] = useState(false);

  useEffect(() => {
    const stackNode = stackRef.current;
    const earthNode = earthStageRef.current;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => {
        setStackVisible(true);
        setEarthVisible(true);
        setEarthMounted(true);
      });
      return () => window.cancelAnimationFrame(id);
    }

    const observers: IntersectionObserver[] = [];

    if (stackNode) {
      const stackObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setStackVisible(true);
            stackObserver.disconnect();
          }
        },
        { rootMargin: "0px 0px -120px 0px", threshold: 0.5 },
      );
      stackObserver.observe(stackNode);
      observers.push(stackObserver);
    }

    if (earthNode) {
      const mountObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setEarthMounted(true);
            mountObserver.disconnect();
          }
        },
        { rootMargin: "400px 0px" },
      );
      mountObserver.observe(earthNode);
      observers.push(mountObserver);

      const revealObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setEarthVisible(true);
            revealObserver.disconnect();
          }
        },
        { rootMargin: "0px 0px -80px 0px", threshold: 0.1 },
      );
      revealObserver.observe(earthNode);
      observers.push(revealObserver);
    }

    return () => {
      for (const observer of observers) observer.disconnect();
    };
  }, []);

  const resetEarth = () => {
    const node = earthParallaxRef.current;
    if (!node) return;
    node.style.setProperty("--earth-x", "0px");
    node.style.setProperty("--earth-y", "0px");
    node.style.setProperty("--earth-r", "0deg");
  };

  return (
    <footer
      data-footer-reveal=""
      className="relative w-full overflow-hidden bg-background"
    >
      <noscript>
        <style>{`[data-footer-reveal] [data-reveal] { opacity: 1 !important; transform: none !important; filter: none !important; }`}</style>
      </noscript>
      <div
        ref={stackRef}
        data-visible={stackVisible ? "true" : undefined}
        className={`${styles.stack} relative z-10 mx-auto flex max-w-[var(--frame-max-w)] flex-col items-center px-6 pt-14 sm:pt-20`}
      >
        <figure className="max-w-sm text-center">
          <blockquote className="text-balance font-serif text-2xl italic leading-snug text-foreground">
            <p>
              {QUOTE_WORDS.map((item) => (
                <Fragment key={item.id}>
                  {item.delayMs > 0 && " "}
                  <span
                    data-reveal=""
                    className={`${styles.word} inline-block`}
                    style={{ "--word-delay": `${item.delayMs}ms` } as CSSProperties}
                  >
                    {item.word}
                  </span>
                </Fragment>
              ))}
            </p>
          </blockquote>
          <figcaption
            data-reveal=""
            className={`${styles.item} mt-4 font-mono text-[10px] tracking-[0.12em] text-muted-foreground`}
            style={{ "--item-delay": "0ms" } as CSSProperties}
          >
            {footerConfig.attribution}
          </figcaption>
        </figure>

        <div
          data-reveal=""
          className={`${styles.item} mt-7 w-full max-w-[19rem]`}
          style={{ "--item-delay": "160ms" } as CSSProperties}
        >
          <DiscordStatus />
        </div>

        <div
          data-reveal=""
          className={`${styles.item} mt-5 flex flex-col items-center gap-1 sm:flex-row sm:gap-6`}
          style={{ "--item-delay": "320ms" } as CSSProperties}
        >
          <p className="text-center font-mono text-[11px] leading-relaxed tracking-[0.06em] text-muted-foreground">
            {footerConfig.credit}
            <SiteSticker
              name="coffee"
              size="1.6em"
              loading="lazy"
              className="ml-1.5 align-middle"
              aria-hidden="true"
            />
          </p>
        </div>

        <div
          data-reveal=""
          className={`${styles.item} mt-4`}
          style={{ "--item-delay": "480ms" } as CSSProperties}
        >
          <TrazoColophon />
        </div>
      </div>

      <div
        ref={earthStageRef}
        aria-hidden="true"
        data-reveal=""
        data-visible={earthVisible ? "true" : undefined}
        onPointerMove={(event) => {
          if (event.pointerType === "touch") return;
          const node = earthParallaxRef.current;
          if (!node) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
          const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
          node.style.setProperty("--earth-x", `${(horizontal * 16).toFixed(2)}px`);
          node.style.setProperty("--earth-y", `${(vertical * 8).toFixed(2)}px`);
          node.style.setProperty("--earth-r", `${(horizontal * 1.2).toFixed(2)}deg`);
        }}
        onPointerLeave={resetEarth}
        onPointerCancel={resetEarth}
        className={`${styles.earthStage} relative mt-2 h-48 select-none overflow-hidden sm:h-52`}
      >
        <div className="relative left-1/2 h-full w-[calc(100%+24px)] min-w-180 -translate-x-1/2">
          <div
            ref={earthParallaxRef}
            className={`${styles.earthParallax} h-full origin-bottom`}
          >
            {earthMounted ? <FooterEarth /> : null}
          </div>
        </div>

        <div className="absolute inset-x-4 top-1/2 z-10 flex -translate-y-1/2 justify-center">
          {children}
        </div>
      </div>
    </footer>
  );
}
