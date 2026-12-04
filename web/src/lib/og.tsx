import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { halftoneSvg } from "./halftone";

export { ramp } from "./halftone";

/* Shared parts for the Open Graph images (next/og). Satori has no CSS filters, so the halftone is SVG circles. */

export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
  night: "#14162e",
  abyss: "#0c0d1f",
  surface: "#1e2146",
  line: "#33376e",
  paper: "#f4efe6",
  mute: "#a4a7d0",
  watch: "#ffc53d",
  watchInk: "#2a1d00",
  fund: "#ff7a93",
};

// Read the fonts once per server process. Satori needs TTF or OTF, not WOFF2.
const dir = join(process.cwd(), "assets/fonts");
const fontData = Promise.all([
  readFile(join(dir, "DelaGothicOne-Regular.ttf")),
  readFile(join(dir, "ZenKakuGothicNew-Bold.ttf")),
]);

export async function ogFonts() {
  const [dela, zen] = await fontData;
  return [
    { name: "Dela", data: dela, weight: 400 as const, style: "normal" as const },
    { name: "Zen", data: zen, weight: 700 as const, style: "normal" as const },
  ];
}

/** Halftone as an SVG data URI for <img>. See halftoneSvg. */
export const halftone = (...args: Parameters<typeof halftoneSvg>) =>
  `data:image/svg+xml;base64,${Buffer.from(halftoneSvg(...args)).toString("base64")}`;
