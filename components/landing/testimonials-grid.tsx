import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import type { Testimonial } from "@/config/types";
import { cn } from "@/lib/utils";

/**
 * Plain two-column quote flow for /testimonials: no card boxes, borders or
 * hatching. Each note is a figure with the quote text, a small round grey
 * picture, and the name with its role. Quotes that link back to their
 * original post keep that link. One column on small screens.
 */
export function TestimonialsGrid({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  return (
    <div className="columns-1 gap-[26px] sm:columns-2">
      {testimonials.map((testimonial) => (
        <figure
          key={testimonial.id}
          className="group relative m-0 break-inside-avoid pb-[38px]"
        >
          {testimonial.href ? (
            <a
              href={testimonial.href}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 rounded-sm"
              aria-label={`Open original post from ${testimonial.name}`}
            />
          ) : null}
          <blockquote className="m-0 leading-snug">{testimonial.content}</blockquote>
          <figcaption className="mt-3.5 flex items-center gap-2.5 text-base">
            <Avatar
              className={cn(
                "size-[34px] grayscale transition-[filter] duration-200",
                "group-hover:grayscale-0 group-focus-within:grayscale-0 motion-reduce:transition-none",
                "after:hidden",
              )}
            >
              <AvatarImage src={testimonial.image} alt={testimonial.name} />
              <AvatarFallback>{testimonial.avatar}</AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              {testimonial.name}{" "}
              <span className="text-muted-foreground">{testimonial.role}</span>
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
