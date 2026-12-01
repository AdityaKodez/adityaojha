"use client";

import { ArrowUpRightCircle } from "@/components/shared/site-icons";
import {
  getAllTestimonials,
  getEnabledTestimonials,
  testimonialsSectionConfig,
} from "@/config/testimonials";
import type { Testimonial } from "@/config/types";
import { cn } from "@/lib/utils";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

const MARQUEE_SPEED = 64;
const MARQUEE_SPEED_HOVER = 24;
const MARQUEE_GAP = 15;
/* Must match the slide's w-85 / md:w-87.5 classes. */
const SLIDE_WIDTH = 340;
const SLIDE_WIDTH_MD = 350;

const enabledTestimonials = getEnabledTestimonials();
const allTestimonialsCount = getAllTestimonials().length;
const marqueeSplit = Math.ceil(enabledTestimonials.length / 2);
const marqueeTop = enabledTestimonials.slice(0, marqueeSplit);
const marqueeBottom = enabledTestimonials.slice(marqueeSplit);

/* One copy of the row plus the gap that follows it, at the shared px/s. */
function marqueeDuration(count: number, slideWidth: number) {
  return (count * (slideWidth + MARQUEE_GAP)) / MARQUEE_SPEED;
}

/* The marquee is a CSS animation, so hover only changes its playback rate
   instead of writing a transform every frame. */
function setPlaybackRate(element: HTMLElement, rate: number) {
  for (const animation of element.getAnimations()) {
    animation.playbackRate = rate;
  }
}

function handlePointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  setPlaybackRate(event.currentTarget, MARQUEE_SPEED_HOVER / MARQUEE_SPEED);
}

function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  setPlaybackRate(event.currentTarget, 1);
}

function TestimonialSlide({ testimonial }: { testimonial: Testimonial }) {
  return (
    <figure
      className={cn(
        "group relative flex w-85 shrink-0 flex-col border-x border-border px-4 py-3.5 transition-colors hover:bg-muted/10 md:w-87.5",
        testimonial.href && "cursor-pointer",
      )}
    >
      <div className="blueprint-bg pointer-events-none absolute inset-0 opacity-50 transition-opacity group-hover:opacity-100" />

      <div className="relative z-10 flex flex-1 flex-col">
        {testimonial.href ? (
          <a
            href={testimonial.href}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 z-20"
            aria-label={`Open original post from ${testimonial.name}`}
          />
        ) : null}
        <blockquote className="line-clamp-2 text-sm leading-snug text-muted-foreground">
          {testimonial.content}
        </blockquote>

        <figcaption className="mt-auto flex items-center gap-3 pt-3">
          <span className="group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten">
            {testimonial.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={testimonial.image}
                alt={testimonial.name}
                width={32}
                height={32}
                loading="lazy"
                decoding="async"
                className="aspect-square size-full rounded-full object-cover"
              />
            ) : (
              <span className="flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground">
                {testimonial.avatar}
              </span>
            )}
          </span>

          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium tracking-tight">
              {testimonial.name}
            </span>
            <span className="truncate font-mono text-[10px] tracking-wider text-muted-foreground/60">
              {testimonial.role}
            </span>
          </div>
        </figcaption>
      </div>
    </figure>
  );
}

function MarqueeTrack({
  items,
  reverse,
  loopReady,
  paused,
}: {
  items: Testimonial[];
  reverse?: boolean;
  loopReady: boolean;
  paused: boolean;
}) {
  const copies = loopReady ? [0, 1] : [0];

  return (
    <div
      className={loopReady ? "testimonial-marquee" : "flex w-max"}
      data-reverse={loopReady && reverse ? "true" : undefined}
      data-paused={loopReady && paused ? "true" : undefined}
      style={
        loopReady
          ? ({
              "--marquee-duration": `${marqueeDuration(items.length, SLIDE_WIDTH)}s`,
              "--marquee-duration-md": `${marqueeDuration(items.length, SLIDE_WIDTH_MD)}s`,
            } as CSSProperties)
          : undefined
      }
      onPointerEnter={loopReady ? handlePointerEnter : undefined}
      onPointerLeave={loopReady ? handlePointerLeave : undefined}
    >
      {copies.map((copy) => (
        <div
          key={copy}
          aria-hidden={copy === 1 ? "true" : undefined}
          className="flex shrink-0 gap-[15px] pr-[15px]"
        >
          {items.map((testimonial) => (
            <TestimonialSlide
              key={`${copy}-${testimonial.id}`}
              testimonial={testimonial}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Testimonials() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loopReady, setLoopReady] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => {
        setLoopReady(true);
        setInView(true);
      });
      return () => window.cancelAnimationFrame(id);
    }

    const mountObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLoopReady(true);
          mountObserver.disconnect();
        }
      },
      { rootMargin: "450px 0px" },
    );
    mountObserver.observe(node);

    const playObserver = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "120px 0px" },
    );
    playObserver.observe(node);

    return () => {
      mountObserver.disconnect();
      playObserver.disconnect();
    };
  }, []);

  const paused = !inView;

  return (
    <section className="cv-auto border-t border-dashed pt-8">
      <h2 className="no-js-visible section-heading mb-3">
        Community
      </h2>
      <div ref={containerRef} className="relative mb-[15px] flex flex-col">
        <div className="overflow-clip border-y border-border">
          <MarqueeTrack
            items={marqueeTop}
            loopReady={loopReady}
            paused={paused}
          />
        </div>

        {marqueeBottom.length > 0 && (
          <div className="overflow-clip border-b border-border">
            <MarqueeTrack
              items={marqueeBottom}
              reverse
              loopReady={loopReady}
              paused={paused}
            />
          </div>
        )}

        {/* pointer-events-none: these sit at z-10 above the slider and would
            otherwise swallow interaction in the outer 32px on each side. */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-linear-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-linear-to-l from-background to-transparent" />
      </div>

      <div className="flex justify-center items-center border-y py-4">
        <Link
          href="/testimonials"
          className="flex items-center gap-2 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {`${testimonialsSectionConfig.seeMoreLabel} ${allTestimonialsCount} testimonials`}
          <ArrowUpRightCircle className="size-3.5" />
        </Link>
      </div>
    </section>
  );
}
