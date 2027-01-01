import { DM_Sans, Instrument_Serif } from "next/font/google";

/**
 * The pre-redesign typefaces, loaded only by the component routes.
 *
 * The site now reads in Figtree, but registry previews keep the fonts the
 * published components were built with, so the stage shows what consumers
 * actually install. `.component-preview` (app/component-preview.css) remaps
 * `--font-sans` onto `--font-dm-sans` inside the stage; demos that use the
 * `font-serif` utility read `--font-instrument-serif` the same way.
 */
const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const previewFontClassName = `${dmSans.variable} ${instrumentSerif.variable}`;
