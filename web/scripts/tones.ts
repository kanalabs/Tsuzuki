/**
 * Makes the static halftone backgrounds in public/tone/ (`pnpm tsx scripts/tones.ts`).
 * The dot grid is 45°, step 12√2, so its period across is 24 px: 288 px tiles repeat without a seam.
 */
import { writeFileSync } from "node:fs";
import { halftoneSvg, ramp } from "../src/lib/halftone";

const STEP = 12 * Math.SQRT2;
const INK = "rgba(244,239,230,0.07)"; // paper at 7%: visible on the night ground, never louder than text

// Top of each page: dots fade out downward. The header sits on it.
writeFileSync("public/tone/top.svg", halftoneSvg(288, 560, STEP, INK, (_x, y) => 0.95 * (1 - ramp(y, 0, 560))));
// Footer: dots grow toward the bottom edge.
writeFileSync("public/tone/footer.svg", halftoneSvg(288, 240, STEP, INK, (_x, y) => 0.95 * ramp(y, 0, 240)));
