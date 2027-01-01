import Image from "next/image";
import Link from "next/link";

import { Signature } from "@/components/landing/signature";
import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import { letterConfig, letterCopy } from "@/config/letter";
import projectFavicons from "@/config/project-favicons.generated.json";
import { handwriting } from "@/lib/fonts";
import { countWord, letterProducts, type LetterData } from "@/lib/letter";
import { cn } from "@/lib/utils";

import { LetterDetails } from "./letter-details";
import { PresenceLine } from "./presence-line";
import { StickyLetter } from "./sticky-letter";
import styles from "./frame.module.css";
import links from "./letter-links.module.css";

const faviconByProject = new Map(Object.entries(projectFavicons));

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
      <Link href="/#projects" className={cn(links.link, links.products)}>
        {countWord(data.productCount)} products
        <span aria-hidden="true" className={links.line} />
        <span aria-hidden="true" className={links.preview}>
          {letterProducts.map(({ id, faviconTone }) => {
            const src = faviconByProject.get(id);
            return src ? (
              <Image
                key={id}
                src={src}
                alt=""
                width={32}
                height={32}
                data-tone={faviconTone}
                draggable={false}
                unoptimized
              />
            ) : null;
          })}
        </span>
      </Link>{" "}
      and gave away{" "}
      <Link href="/components" className={cn(links.link, links.components)}>
        {data.componentCount} components
        <span aria-hidden="true" className={links.line} />
        <span aria-hidden="true" className={links.preview}>
          <PortfolioSticker name="command" size={44} />
          <PortfolioSticker name="nav-components" size={52} />
          <PortfolioSticker name="snake" size={44} />
        </span>
      </Link>
      .
      {data.winkfoldStars !== null ? (
        <span className={links.stars}>
          {" "}Winkfold has {data.winkfoldStars} stars on GitHub.
        </span>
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
        className={cn(links.link, links.share)}
      >
        on X
        <span aria-hidden="true" className={links.line} />
        <span aria-hidden="true" className={cn(links.note, handwriting.className)}>
          <svg width="32" height="20" viewBox="0 0 32 20" fill="none">
            <path
              d="M30 15Q13 20 2 4m1 9L2 3l10 1"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Say hi!
          <PortfolioSticker name="nav-sponsor" size={28} />
        </span>
      </a>
      {shareAfter}
      <PresenceLine />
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
        <Signature className={styles.signature} animate={home} />
      </div>
      <LetterDetails visitors={data.visitors} home={home} />
    </StickyLetter>
  );
}
