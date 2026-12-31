import { affiliations, letterLinks } from "@/config/letter";
import { cn } from "@/lib/utils";

import { SupportersRow } from "./supporters-row";
import styles from "./frame.module.css";

/**
 * The letter's lower half: affiliations, the supporter row, the contact
 * links and the visitor line. Rendered inside the sticky letter on wide
 * layouts and after the page content on small ones; CSS guarantees exactly
 * one copy is visible and reachable at a time.
 */
export function LetterDetails({
  visitors,
  home,
  className,
}: {
  visitors: number;
  home?: boolean;
  className?: string;
}) {
  return (
    <div className={cn(styles.details, className)}>
      <dl>
        {affiliations.map((group) => (
          <div key={group.id} className="contents">
            <dt>{group.label}</dt>
            <dd>
              {group.items.map((item) => (
                <span key={item.name} className="contents">
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.brand}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.logo}
                      alt=""
                      width={24}
                      height={24}
                      loading="lazy"
                    />
                    {item.name}
                  </a>
                  {item.note ? (
                    <span className={styles.brandNote}>{item.note}</span>
                  ) : null}
                </span>
              ))}
            </dd>
          </div>
        ))}
        <div className="contents">
          <dt>Supported by</dt>
          <dd>
            <SupportersRow home={home} />
          </dd>
        </div>
      </dl>
      <ul className={styles.links}>
        {letterLinks.map((link) => (
          <li key={link.id}>
            {link.id === "email" ? (
              <a href={link.href}>{link.label}</a>
            ) : (
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className={styles.visitors}>
        {new Intl.NumberFormat("en-US").format(visitors)} people have stopped by
      </p>
    </div>
  );
}
