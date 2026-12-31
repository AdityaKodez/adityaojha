import { AoLogo } from "@/components/shared/ao-logo";
import { openGraphConfig } from "@/config/opengraph";
import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import path from "node:path";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const INSET_X = 80;
const INSET_Y = 72;
const TITLE_SIZE = 96;
const FULL_SIZE_TITLE_LENGTH = 24;
const TITLE_WIDTH = OG_SIZE.width - INSET_X * 2;
const { colors } = openGraphConfig;

const fonts = [
  {
    name: "Figtree",
    data: readFileSync(path.join(process.cwd(), "lib/fonts/Figtree-Medium.ttf")),
    style: "normal" as const,
    weight: 500 as const,
  },
];

/**
 * One share card for every inner route: black, the white ao mark at the top
 * right, and the page title in Figtree Medium at the bottom left. Titles
 * shrink proportionally as they get longer so even the longest component
 * name clears the edges at 1200x630 and at thumbnail widths.
 */
export function renderOgCard(title: string) {
  const heading = title.replace(/\s*—\s*/g, ", ").trim();
  const fontSize = Math.min(
    TITLE_SIZE,
    Math.round((TITLE_SIZE * FULL_SIZE_TITLE_LENGTH) / Math.max(1, heading.length)),
  );

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          width: "100%",
          height: "100%",
          backgroundColor: colors.background,
          color: colors.foreground,
          fontFamily: "Figtree",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: INSET_X,
            top: INSET_Y,
          }}
        >
          <AoLogo size={62} />
        </div>
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: INSET_X,
            bottom: INSET_Y,
            maxWidth: TITLE_WIDTH,
            fontSize,
            fontWeight: 500,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
          }}
        >
          {heading}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
