import { AoLogo } from "@/components/shared/ao-logo";
import { openGraphConfig } from "@/config/opengraph";
import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import path from "node:path";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const INSET_X = 88;
const INSET_Y = 76;
const TITLE_SIZE = 100;
const FULL_SIZE_TITLE_LENGTH = 20;
const DESCRIPTION_LENGTH = 110;
const TEXT_WIDTH = OG_SIZE.width - INSET_X * 2;
const { colors } = openGraphConfig;

function font(file: string) {
  return readFileSync(path.join(process.cwd(), "lib/fonts", file));
}

const fonts = [
  { name: "Figtree", data: font("Figtree-Light.ttf"), style: "normal" as const, weight: 300 as const },
  { name: "Figtree", data: font("Figtree-Medium.ttf"), style: "normal" as const, weight: 500 as const },
  { name: "Quicksand", data: font("Quicksand-Bold.ttf"), style: "normal" as const, weight: 700 as const },
];

function clip(text: string, length: number) {
  if (text.length <= length) return text;
  return `${text.slice(0, text.lastIndexOf(" ", length)).replace(/[,.;:]$/, "")}…`;
}

/**
 * One share card for every inner route, in the site's light letter style:
 * Aditya's name in Quicksand and the ao mark across the top, then the page
 * title in Figtree Medium with an optional Figtree Light description at the
 * bottom left. Titles shrink as they get longer so even the longest
 * component name clears the edges at 1200x630 and at thumbnail widths.
 */
export function renderOgCard(title: string, description?: string) {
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
          flexDirection: "column",
          width: "100%",
          height: "100%",
          padding: `${INSET_Y}px ${INSET_X}px`,
          backgroundColor: colors.background,
          color: colors.foreground,
          fontFamily: "Figtree",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", fontFamily: "Quicksand", fontWeight: 700, fontSize: 30 }}>
            Aditya Ojha
          </div>
          <AoLogo size={48} />
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: "auto",
            maxWidth: TEXT_WIDTH,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize,
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            {heading}
          </div>
          {description ? (
            <div
              style={{
                display: "flex",
                marginTop: 24,
                maxWidth: 880,
                fontSize: 32,
                fontWeight: 300,
                lineHeight: 1.4,
                color: colors.muted,
              }}
            >
              {clip(description, DESCRIPTION_LENGTH)}
            </div>
          ) : null}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
