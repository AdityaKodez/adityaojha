import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Testimonial } from "@/config/types";

import styles from "./testimonials-grid.module.css";

/**
 * The /testimonials grid, in the same shape as the work cards: a Wash tray
 * holding the quote on a Paper stage, then the round picture, name and role
 * underneath. Quotes that link back to their original post get one link over
 * the whole card. A masonry flow, so short quotes stay short, with two
 * columns from 1080px like the work grid.
 */
export function TestimonialsGrid({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  return (
    <div className="columns-1 gap-5 min-[1080px]:columns-2">
      {testimonials.map((testimonial) => (
        <figure
          key={testimonial.id}
          className={`scroll-rise ${styles.tray}`}
        >
          {testimonial.href ? (
            <a
              href={testimonial.href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
              aria-label={`Open original post from ${testimonial.name}`}
            />
          ) : null}
          <div className={styles.stage}>
            <blockquote className={styles.quote}>
              {testimonial.content}
            </blockquote>
          </div>
          <figcaption className={styles.footer}>
            <Avatar className="size-7 after:hidden">
              <AvatarImage src={testimonial.image} alt={testimonial.name} />
              <AvatarFallback>{testimonial.avatar}</AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className={styles.name}>{testimonial.name}</span>{" "}
              <span className={styles.role}>{testimonial.role}</span>
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
