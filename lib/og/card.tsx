import { openGraphConfig } from "@/config/opengraph";
import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const INSET_X = 96;
const INSET_Y = 64;
const LOGO_SIZE = 64;
const TITLE_SIZE = 88;
const FULL_SIZE_TITLE_LENGTH = 23;
const TITLE_WIDTH = OG_SIZE.width - INSET_X * 2;
const SHADE_FEATHER = 96;
const { colors, artwork } = openGraphConfig;

const fonts = [
  {
    name: "DM Sans",
    data: readFileSync(path.join(process.cwd(), "lib/fonts/DM-Sans-Semibold.ttf")),
    style: "normal" as const,
    weight: 600 as const,
  },
];

const clouds = readFileSync(path.join(process.cwd(), "public", artwork), "base64");
const logo = readFileSync(path.join(process.cwd(), "public/favicon.svg"), "base64");

export function renderOgCard(title: string) {
  const heading = title.replace(/\s*\u2014\s*/g, ", ").trim();
  const fontSize = Math.min(
    TITLE_SIZE,
    Math.round((TITLE_SIZE * FULL_SIZE_TITLE_LENGTH) / Math.max(1, heading.length)),
  );
  const shadeWidth = Math.min(
    OG_SIZE.width,
    INSET_X + Math.round(heading.length * fontSize * 0.54) + 130,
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
          fontFamily: "DM Sans",
        }}
      >
        {createElement("img", {
          src: `data:image/png;base64,${clouds}`,
          alt: "",
          ...OG_SIZE,
          style: { position: "absolute", left: 0, top: 0 },
        })}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 0,
            bottom: 0,
            width: shadeWidth,
            height: 250,
            backgroundImage:
              "linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.7) 110px)",
            maskImage: `linear-gradient(90deg, black 0px, black ${shadeWidth - SHADE_FEATHER}px, transparent ${shadeWidth}px)`,
          }}
        />
        {createElement("img", {
          src: `data:image/svg+xml;base64,${logo}`,
          alt: "",
          width: LOGO_SIZE,
          height: LOGO_SIZE,
          style: { position: "absolute", right: INSET_X, top: INSET_Y - 4 },
        })}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: INSET_X,
            bottom: INSET_Y + 4,
            maxWidth: TITLE_WIDTH,
            fontSize,
            fontWeight: 600,
            lineHeight: 1,
            overflowWrap: "break-word",
          }}
        >
          {heading}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
