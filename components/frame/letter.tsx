import { StickyLetter } from "./sticky-letter";
import Link from "next/link";

import { Signature } from "@/components/landing/signature";
import { letterConfig, letterCopy } from "@/config/letter";
import type { LetterData } from "@/lib/letter";
import { countWord } from "@/lib/letter";
import { cn } from "@/lib/utils";

import { LetterDetails } from "./letter-details";
import styles from "./frame.module.css";

export type LetterProps = {
  data: LetterData;
  home: boolean;
  className?: string;
};

/**
 * Aditya's letter: name, the two fixed sentences with the live numbers,
 * the signature, then affiliations, supporters and links. On `/` the name
 * is the page's h1; everywhere else it links home.
 */
export function Letter({ data, home, className }: LetterProps) {
  const numbersSentence = (
    <>
      In {data.year} I shipped{" "}
      <Link href="/#projects" className={styles.linkUnderline}>
        {countWord(data.productCount)} products
      </Link>{" "}
      and gave away{" "}
      <Link href="/components" className={styles.linkUnderline}>
        {data.componentCount} components
      </Link>
      .
      {data.winkfoldStars !== null ? (
        <> Winkfold has {data.winkfoldStars} stars on GitHub.</>
      ) : null}
    </>
  );

  /* In letterCopy.share the words "on X" are the link. */
  const [shareBefore, shareAfter] = letterCopy.share.split("on X");
  const shareSentence = (
    <>
      {shareBefore}
      <a
        href={letterConfig.xUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.linkUnderline}
      >
        on X
      </a>
      {shareAfter}
    </>
  );

  return (
    <StickyLetter className={cn(styles.letter, className)}>
      <div className={styles.me}>
        <div>
          {home ? (
            <h1 className={styles.name}>{letterConfig.name}</h1>
          ) : (
            <p className={styles.name}>
              <Link href="/">{letterConfig.name}</Link>
            </p>
          )}
          <p className={styles.title}>{letterConfig.title}</p>
        </div>
        <p className={styles.copy}>{letterCopy.intro}</p>
        <p className={styles.copy}>{numbersSentence}</p>
        <p className={styles.copy}>{shareSentence}</p>
        <Signature className={styles.signature} />
      </div>
      <LetterDetails visitors={data.visitors} home={home} />
    </StickyLetter>
  );
}
