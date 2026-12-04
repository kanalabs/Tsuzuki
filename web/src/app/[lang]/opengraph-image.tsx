import { ImageResponse } from "next/og";
import { getDict } from "@/lib/i18n";
import { C, halftone, OG_SIZE, ogFonts, ramp } from "@/lib/og";

export const contentType = "image/png";

// The alt text follows the page language. A static `alt` export cannot do that.
export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const t = getDict(params.lang);
  return [{ id: "og", alt: `${t.brand}: ${t.tagline}`, size: OG_SIZE, contentType }];
}

const sub = { ja: "ファンが生む、縦型ドラマ。", en: "Vertical dramas, made by fans." };

// Three episode cards fan out at the right: the story continues.
const CARDS = [
  { ep: "第一話", hue: 205, x: 700, y: 150, r: -9 },
  { ep: "第二話", hue: 345, x: 820, y: 110, r: -2 },
  { ep: "第三話", hue: 44, x: 945, y: 92, r: 6 },
];
const CW = 210;
const CH = 373; // 9:16

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const field = halftone(1200, 630, 18, C.paper, (x, y) => 0.55 * ramp(x * 0.8 + y * 0.6, 520, 1300));
  const shade = halftone(CW, CH, 11, C.abyss, (_x, y) => ramp(y, CH * 0.3, CH * 0.98));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.night, position: "relative", fontFamily: "Zen" }}>
        <img src={field} width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, opacity: 0.16 }} alt="" />

        {CARDS.map((c, i) => (
          <div
            key={c.ep}
            style={{
              position: "absolute",
              left: c.x,
              top: c.y,
              width: CW,
              height: CH,
              display: "flex",
              borderRadius: 14,
              overflow: "hidden",
              transform: `rotate(${c.r}deg)`,
              background:
                i === 2
                  ? `linear-gradient(165deg, ${C.watch}, #e09a00 70%, #8a5a00)`
                  : `linear-gradient(165deg, hsl(${c.hue} 78% 52%), hsl(${c.hue} 60% 20%))`,
              boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
              border: `2px solid ${i === 2 ? C.watch : "rgba(244,239,230,0.18)"}`,
            }}
          >
            <img src={shade} width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, opacity: i === 2 ? 0.45 : 0.8 }} alt="" />
            <div
              style={{
                position: "absolute",
                right: 18,
                top: 18,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                fontFamily: "Dela",
                fontSize: 34,
                lineHeight: 1.05,
                color: i === 2 ? C.watchInk : C.paper,
              }}
            >
              {[...c.ep].map((ch, k) => (
                <span key={k}>{ch}</span>
              ))}
            </div>
          </div>
        ))}

        {/* Play button on the 第三話 card. It is outside the card, because Satori draws SVG wrong in a rotated box. */}
        <div
          style={{
            position: "absolute",
            left: 951,
            top: 375,
            width: 64,
            height: 64,
            borderRadius: 32,
            background: C.watchInk,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width={28} height={28} viewBox="0 0 28 28" style={{ marginLeft: 5 }}>
            <path d="M4 2L27 14L4 26Z" fill={C.watch} />
          </svg>
        </div>

        <div style={{ position: "absolute", left: 80, top: 84, display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Dela", fontSize: 210, lineHeight: 1, color: C.watch, letterSpacing: -6 }}>続き</div>
          <div style={{ marginTop: 34, fontFamily: "Dela", fontSize: 50, color: C.paper }}>続きは、あなたが決める。</div>
          <div style={{ marginTop: 18, fontSize: 28, color: C.mute }}>{lang === "en" ? sub.en : sub.ja}</div>
        </div>

        <div style={{ position: "absolute", left: 80, bottom: 62, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: C.fund }} />
          <div style={{ fontFamily: "Dela", fontSize: 26, color: C.paper }}>Tsuzuki</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}
