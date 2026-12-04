import { ImageResponse } from "next/og";
import { C, halftone, OG_SIZE, ogFonts, ramp } from "@/lib/og";
import { getSeries } from "@/lib/queries";

export const contentType = "image/png";

// The alt text names the series in the page language. A static `alt` export cannot do that.
export async function generateImageMetadata({ params }: { params: { lang: string; slug: string } }) {
  // Next also calls this to list the image routes, without a slug. The id stays "og" in all cases.
  const s = params.slug ? await getSeries(params.slug) : null;
  const en = params.lang === "en";
  const title = s && (en && s.titleEn ? s.titleEn : s.title);
  const alt = !title ? "Tsuzuki" : en ? `${title}: poster on Tsuzuki` : `「${title}」のポスター｜続き`;
  return [{ id: "og", alt, size: OG_SIZE, contentType }];
}

const t = {
  ja: {
    episodes: (n: number) => `全${n}話`,
    perEp: "1話 2〜3分",
    status: { streaming: "配信中", funding: "応援募集中", production: "制作中", failed: "終了", draft: "" },
  },
  en: {
    episodes: (n: number) => `${n} episodes`,
    perEp: "2–3 min each",
    status: { streaming: "Now streaming", funding: "Back it now", production: "In production", failed: "Closed", draft: "" },
  },
};

// In vertical text, these marks turn 90°.
const TURN = new Set([..."ー―〜～…‥-–—()（）「」『』[]［］"]);

// In vertical text, these marks go to the top right of their cell.
const SHIFT = new Set([..."、。，．"]);

// Where to break a long vertical title into two columns: near the middle,
// after a particle or a comma, or where the script changes (kanji, kana, Latin).
const script = (ch: string) =>
  /[\u3040-\u309f]/.test(ch) ? 1 : /[\u30a0-\u30ff]/.test(ch) ? 2 : /[\u4e00-\u9fff々ヶ]/.test(ch) ? 3 : 4;
function splitAt(chars: string[]) {
  const mid = chars.length / 2;
  let best = Math.ceil(mid);
  let bestScore = -Infinity;
  for (let k = Math.max(2, Math.ceil(mid) - 3); k <= Math.min(chars.length - 2, Math.ceil(mid) + 3); k++) {
    const score =
      ("、。のはがをにでと".includes(chars[k - 1]) ? 3 : 0) +
      (script(chars[k - 1]) !== script(chars[k]) ? 2 : 0) -
      Math.abs(k - mid);
    if (score > bestScore) [best, bestScore] = [k, score];
  }
  return best;
}

const PW = 390;
const PH = 520; // 3:4, the poster ratio in the app

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const s = await getSeries(slug);
  if (!s) return new Response("Not found", { status: 404 });
  const l = lang === "en" ? t.en : t.ja;
  const title = lang === "en" && s.titleEn ? s.titleEn : s.title;
  const second = lang === "en" ? s.title : s.titleEn;
  const h = s.posterHue;
  // Vertical title: one column, or two columns (right to left) when it is long.
  const chars = [...s.title];
  const k = chars.length > 9 ? splitAt(chars) : chars.length;
  // Satori has no `order`, so put the second column first: it goes at the left.
  const cols = [chars.slice(k), chars.slice(0, k)].filter((c) => c.length);
  const per = Math.max(...cols.map((c) => c.length));
  const tate = Math.min(92, Math.floor((PH - 70) / Math.max(per, 3)));
  // Heading: one line if it stays large, else two lines of about 596px.
  // A Latin glyph in Dela is about 0.78 of a CJK glyph.
  const ems = [...title].reduce((n, ch) => n + (ch.charCodeAt(0) < 0x2e80 ? 0.78 : 1), 0);
  const oneLine = Math.floor(560 / ems); // Keep a margin: Dela digits are wide.
  const headSize = oneLine >= 52 ? Math.min(80, oneLine) : Math.max(40, Math.min(80, Math.floor(1050 / ems)));
  const statusColor = s.status === "streaming" ? C.watch : s.status === "funding" ? C.fund : C.mute;
  const statusInk = s.status === "streaming" ? C.watchInk : s.status === "funding" ? "#3a0613" : C.night;

  const field = halftone(1200, 630, 18, `hsl(${h} 80% 62%)`, (x, y) => 0.6 * ramp(x * 0.9 - y * 0.5, 600, 1250));
  const shade = halftone(PW, PH, 12, C.abyss, (x, y) => ramp(y * 0.9 - x * 0.25, PH * 0.25, PH * 0.95));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.night, position: "relative", fontFamily: "Zen" }}>
        <img src={field} width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, opacity: 0.22 }} alt="" />

        {/* Poster: hue gradient, dark halftone shade, vertical title. */}
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 55,
            width: PW,
            height: PH,
            display: "flex",
            borderRadius: 10,
            overflow: "hidden",
            background: `linear-gradient(160deg, hsl(${h} 82% 60%), hsl(${h} 70% 38%) 55%, hsl(${h} 60% 16%))`,
            boxShadow: "0 30px 70px rgba(0,0,0,0.6)",
          }}
        >
          <img src={shade} width={PW} height={PH} style={{ position: "absolute", left: 0, top: 0, opacity: 0.75 }} alt="" />
          <div style={{ position: "absolute", right: 30, top: 34, display: "flex", gap: Math.round(tate * 0.18) }}>
            {cols.map((col, c) => (
              <div
                key={c}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  fontFamily: "Dela",
                  fontSize: tate,
                  lineHeight: 1.04,
                  color: C.paper,
                  textShadow: "0 3px 14px rgba(0,0,0,0.45)",
                }}
              >
                {col.map((ch, i) => (
                  <span key={i} style={TURN.has(ch) ? { transform: "rotate(90deg)" } : SHIFT.has(ch) ? { transform: `translate(${tate * 0.45}px, -${tate * 0.45}px)` } : undefined}>
                    {ch}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 26, bottom: 22, fontFamily: "Dela", fontSize: 26, color: C.paper, opacity: 0.9 }}>
            続き
          </div>
        </div>

        <div style={{ position: "absolute", left: 532, top: 78, right: 72, bottom: 62, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 12 }}>
            <div
              style={{
                display: "flex",
                padding: "8px 20px",
                borderRadius: 999,
                border: `2px solid hsl(${h} 80% 66%)`,
                color: `hsl(${h} 85% 78%)`,
                fontSize: 26,
              }}
            >
              {s.genre}
            </div>
            {l.status[s.status] && (
              <div style={{ display: "flex", padding: "8px 20px", borderRadius: 999, background: statusColor, color: statusInk, fontSize: 26 }}>
                {l.status[s.status]}
              </div>
            )}
          </div>

          <div
            style={{
              marginTop: 34,
              fontFamily: "Dela",
              width: 596, // Satori wraps text only with a known width.
              fontSize: headSize,
              lineHeight: 1.15,
              color: C.paper,
            }}
          >
            {title}
          </div>
          {second && <div style={{ marginTop: 14, fontSize: 30, color: C.mute }}>{second}</div>}

          <div style={{ marginTop: 34, display: "flex", alignItems: "baseline", gap: 26, fontSize: 30, color: C.paper }}>
            <div style={{ fontFamily: "Dela", fontSize: 44, color: C.watch }}>{l.episodes(s.episodeCount)}</div>
            <div style={{ color: C.mute }}>{l.perEp}</div>
          </div>

          <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ fontFamily: "Dela", fontSize: 40, color: C.watch }}>続き</div>
            <div style={{ fontSize: 24, color: C.mute }}>続きは、あなたが決める。</div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}
