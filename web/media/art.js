/*
 * Art for the episode engine: characters, sets and props as SVG strings.
 * All art is original and drawn from code. The stage is 720 x 1280.
 * A set returns { bg, fg, tones, tick }: bg is under the characters, fg is
 * over them, tones are halftone layers, tick(root, t) moves animated parts.
 */
(function () {
  const INK = "#0c0d1f", PAPER = "#f4efe6", MUTE = "#a4a7d0", YEL = "#ffc53d", PINK = "#ff7a93";
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

  // Seeded random numbers. The same seed always gives the same art.
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Characters ----------
  // A character is a bust silhouette. Origin is bottom center; the bust is
  // about 430 wide and 520 high. spec: { hair, hat, acc: [...], accent }.
  const HAIR = {
    short: "M-94,-356 C-104,-452 -44,-490 8,-486 C70,-484 106,-442 96,-352 C90,-398 70,-420 38,-428 C0,-410 -58,-418 -84,-390 Z",
    bob: "M-114,-276 C-130,-420 -82,-494 0,-494 C82,-494 130,-420 114,-276 L86,-278 C94,-340 86,-398 62,-420 C22,-398 -42,-396 -70,-412 C-90,-380 -92,-330 -86,-278 Z",
    long: "M-110,-196 C-134,-420 -86,-496 0,-496 C86,-496 134,-420 110,-196 C102,-166 72,-166 64,-196 C82,-300 82,-380 60,-422 C12,-400 -40,-402 -68,-416 C-84,-370 -80,-300 -64,-196 C-72,-166 -102,-166 -110,-196 Z",
    pony: "M-96,-350 C-106,-452 -50,-492 4,-490 C66,-488 104,-450 98,-350 C90,-396 66,-420 30,-426 C-10,-404 -58,-410 -88,-382 Z M64,-470 C160,-486 186,-380 158,-262 C146,-318 124,-372 84,-424 Z",
    messy: "M-98,-350 L-118,-424 L-82,-416 L-88,-474 L-42,-452 L-22,-506 L16,-464 L50,-500 L62,-454 L108,-466 L90,-412 L116,-398 L98,-350 C88,-396 60,-416 20,-422 C-20,-406 -60,-412 -90,-380 Z",
    swept: "M-98,-336 C-114,-442 -62,-498 12,-496 C92,-494 122,-432 102,-338 C98,-380 82,-402 68,-408 C22,-378 -40,-356 -98,-336 Z",
    thin: "M-90,-382 C-84,-462 84,-462 90,-382 C72,-432 -72,-432 -90,-382 Z",
  };
  const HAT = {
    fedora: "M-150,-436 C-150,-454 150,-454 150,-436 C150,-420 -150,-420 -150,-436 Z M-86,-440 C-92,-502 -60,-534 0,-532 C60,-534 92,-502 86,-440 Z",
    cap: "M-94,-404 C-98,-492 94,-492 94,-404 Z M-30,-416 C40,-428 150,-420 182,-398 C130,-388 40,-392 -30,-402 Z",
    hood: "M-136,-226 C-158,-424 -104,-516 0,-516 C104,-516 158,-424 136,-226 L98,-236 C114,-330 104,-424 0,-434 C-104,-424 -114,-330 -98,-236 Z",
  };
  const TORSO = "M-216,0 C-213,-140 -166,-206 -70,-224 L-38,-234 L38,-234 L70,-224 C166,-206 213,-140 216,0 Z M-34,-302 L34,-302 L40,-222 L-40,-222 Z";

  function silhouette(spec, look) {
    const lx = look * 8;
    let s = `<path d="${TORSO}"/><ellipse cx="${lx}" cy="-372" rx="86" ry="102"/>`;
    if (spec.hair) s += `<path d="${HAIR[spec.hair]}" transform="translate(${lx},0)"/>`;
    if (spec.hat) s += `<path d="${HAT[spec.hat]}" transform="translate(${lx},0) scale(${spec.hat === "cap" && look < 0 ? -1 : 1},1)"/>`;
    return s;
  }

  function eyes(kind, lx, hue) {
    const y = -360, xs = [lx - 34, lx + 34];
    const e = (f) => xs.map(f).join("");
    switch (kind) {
      case "none": return "";
      case "closed": return e((x) => `<path d="M${x - 14},${y} Q${x},${y + 10} ${x + 14},${y}" stroke="${PAPER}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
      case "narrow": return e((x) => `<rect x="${x - 15}" y="${y - 3}" width="30" height="6" rx="3" fill="${PAPER}"/>`);
      case "wide": return e((x) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="19" fill="none" stroke="${PAPER}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="4" fill="${PAPER}"/>`);
      case "sad": return e((x, i) => `<path d="M${x - 14},${y + (i ? -4 : 4)} L${x + 14},${y + (i ? 4 : -4)}" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/><ellipse cx="${x}" cy="${y + 10}" rx="8" ry="9" fill="${PAPER}"/>`);
      case "smile": return e((x) => `<path d="M${x - 14},${y + 6} Q${x},${y - 10} ${x + 14},${y + 6}" stroke="${PAPER}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
      case "glare": return e((x, i) => `<path d="M${x - 16},${y - (i ? 0 : 8)} L${x + 16},${y - (i ? 8 : 0)} L${x + 12},${y + 6} L${x - 12},${y + 6} Z" fill="${hsl(hue, 100, 80)}"/>`);
      default: return e((x) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="13" fill="${PAPER}"/>`);
    }
  }

  // Draw one character. o: { look, eyes, mark, blush, sweat, glint, lit }
  function figure(spec, o, hue) {
    const look = o.look ?? 0, lx = look * 8, lit = o.lit ?? -1;
    const acc = spec.accent || hsl(hue, 80, 60);
    const rim = hsl(hue, 95, 76);
    const sil = silhouette(spec, look);
    let d = "";
    const has = (a) => (spec.acc || []).includes(a);
    if (has("apron")) d += `<path d="M-64,-222 L-104,0 M64,-222 L104,0" stroke="${acc}" stroke-width="12" fill="none"/><path d="M-104,-120 L104,-120 L112,0 L-112,0 Z" fill="${acc}" opacity=".9"/><path d="M-104,-120 L104,-120" stroke="${INK}" stroke-width="4"/>`;
    if (has("scarf")) d += `<path d="M-70,-244 C-30,-214 30,-214 70,-244 L84,-196 C30,-170 -30,-170 -84,-196 Z M30,-200 L60,-90 L22,-96 L10,-190 Z" fill="${acc}"/>`;
    if (has("uniform")) d += `<path d="M-200,-60 L200,-60 L206,-20 L-206,-20 Z" fill="${acc}"/><path d="M-40,-230 L0,-150 L40,-230" stroke="${acc}" stroke-width="10" fill="none"/><rect x="70" y="-160" width="70" height="34" rx="4" fill="${PAPER}"/><rect x="78" y="-150" width="40" height="5" fill="${INK}"/><rect x="78" y="-140" width="54" height="5" fill="${INK}"/>`;
    if (has("tie")) d += `<path d="M-48,-226 L0,-180 L48,-226 M-10,-190 L10,-190 L18,-60 L0,-40 L-18,-60 Z" stroke="${PAPER}" stroke-width="5" fill="${acc}"/>`;
    if (has("coat")) d += `<path d="M-60,-226 L-20,-100 L-140,-170 M60,-226 L20,-100 L140,-170" stroke="${rim}" stroke-opacity=".5" stroke-width="5" fill="none"/>`;
    if (has("jacket")) d += `<path d="M-50,-228 L-10,-40 M50,-228 L10,-40" stroke="${acc}" stroke-width="9" fill="none"/>`;
    if (has("scrunchie")) d += `<circle cx="${lx + 80}" cy="-452" r="16" fill="${acc}"/>`;
    if (has("band")) d += `<path d="M${lx - 86},-446 L${lx + 86},-446 L${lx + 84},-432 L${lx - 84},-432 Z" fill="${acc}"/>`;
    if (has("mask")) d += `<path d="M${lx - 66},-334 C${lx - 30},-344 ${lx + 30},-344 ${lx + 66},-334 L${lx + 58},-290 C${lx + 30},-272 ${lx - 30},-272 ${lx - 58},-290 Z" fill="${PAPER}"/><path d="M${lx - 50},-318 L${lx + 50},-318 M${lx - 46},-302 L${lx + 46},-302" stroke="#c9c4d8" stroke-width="3"/>`;
    if (has("beard")) d += `<path d="M${lx - 60},-320 C${lx - 40},-262 ${lx + 40},-262 ${lx + 60},-320 C${lx + 30},-300 ${lx - 30},-300 ${lx - 60},-320 Z" fill="${hsl(hue, 10, 70)}" opacity=".55"/>`;
    if (has("grey")) d += `<path d="M${lx - 84},-392 C${lx - 60},-424 ${lx - 10},-430 ${lx + 30},-424" stroke="${hsl(hue, 8, 78)}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${lx - 90},-370 L${lx - 92},-330" stroke="${hsl(hue, 8, 78)}" stroke-width="7" stroke-linecap="round"/>`;
    d += eyes(o.glint && has("glasses") ? "none" : o.eyes || "open", lx, hue);
    if (has("glasses")) {
      const fill = o.glint ? PAPER : "none";
      d += [lx - 36, lx + 36].map((x) => `<rect x="${x - 30}" y="-384" width="60" height="44" rx="12" fill="${fill}" stroke="${rim}" stroke-width="5"/>`).join("")
        + `<path d="M${lx - 6},-364 L${lx + 6},-364" stroke="${rim}" stroke-width="5"/>`
        + (o.glint ? "" : [lx - 36, lx + 36].map((x) => `<path d="M${x + 8},-378 L${x + 20},-366" stroke="${PAPER}" stroke-width="4" opacity=".8"/>`).join(""));
    }
    if (o.blush) d += [lx - 40, lx + 40].map((x) => [0, 1, 2].map((i) => `<path d="M${x - 22 + i * 14},-318 l12,-14" stroke="${PINK}" stroke-width="5" stroke-linecap="round"/>`).join("")).join("");
    if (o.sweat) d += `<path d="M${lx + 96},-440 C${lx + 80},-410 ${lx + 84},-392 ${lx + 98},-392 C${lx + 112},-392 ${lx + 114},-410 ${lx + 96},-440 Z" fill="${hsl(200, 80, 85)}" stroke="${INK}" stroke-width="3"/>`;
    if (o.mark) {
      const m = o.mark === "heart" ? "♡" : o.mark;
      d += `<text x="${lx + (look >= 0 ? 120 : -120)}" y="-470" font-family="Dela Gothic One" font-size="92" fill="${o.mark === "heart" ? PINK : YEL}" stroke="${INK}" stroke-width="10" paint-order="stroke" text-anchor="middle" transform="rotate(${look >= 0 ? 12 : -12} ${lx + 120} -470)">${m}</text>`;
    }
    return `<g class="rim" fill="${rim}" transform="translate(${lit * 9},-5)">${sil}</g>`
      + `<g fill="url(#figfill)">${sil}</g><g fill="url(#figdots)" mask="url(#figmask)">${sil}</g>${d}`;
  }

  // ---------- Small parts ----------
  const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const glow = (id, cx, cy, r, color, op = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`;
  const lin = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  let uid = 0;
  const id = (p) => `${p}${++uid}`;

  function rain(R, n, x0, x1, y0, y1, color, w = 2) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), l = 30 + R() * 50;
      s += `<path d="M${x},${y} l-6,${l}" stroke="${color}" stroke-width="${w}" opacity="${0.35 + R() * 0.5}"/>`;
    }
    // Two copies, one above the other, so the loop has no seam.
    const h = y1 - y0;
    return `<g class="rain" data-h="${h}"><g>${s}</g><g transform="translate(0,${-h})">${s}</g></g>`;
  }
  function tickRain(root, t, speed = 1400) {
    root.querySelectorAll(".rain").forEach((g) => {
      const h = +g.dataset.h;
      g.setAttribute("transform", `translate(${((t * speed * 0.18) % 60)},${(t * speed) % h})`);
    });
  }
  function bokeh(R, n, x0, x1, y0, y1, hues) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const h = hues[i % hues.length];
      s += `<circle cx="${x0 + R() * (x1 - x0)}" cy="${y0 + R() * (y1 - y0)}" r="${10 + R() * 34}" fill="${hsl(h, 90, 65, 0.25 + R() * 0.3)}"/>`;
    }
    return s;
  }
  function steam(x, y, s = 1, color = PAPER) {
    return `<g class="steam" data-x="${x}" data-y="${y}" transform="translate(${x},${y}) scale(${s})">`
      + [0, 1, 2].map((i) => `<path class="st${i}" d="M${-30 + i * 30},0 C${-60 + i * 30},-60 ${0 + i * 30},-100 ${-30 + i * 30},-170 C${-60 + i * 30},-230 ${-10 + i * 30},-260 ${-30 + i * 30},-320" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round" opacity=".35"/>`).join("")
      + "</g>";
  }
  function tickSteam(root, t) {
    root.querySelectorAll(".steam path").forEach((p, i) => {
      const k = (t * 0.45 + i * 0.33) % 1;
      p.setAttribute("transform", `translate(${Math.sin(t * 1.3 + i) * 10},${-k * 60}) scale(1,${0.9 + k * 0.2})`);
      p.setAttribute("opacity", (Math.sin(k * Math.PI) * 0.45).toFixed(3));
    });
  }
  const T = (x, y, txt, size, fill, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Zen Kaku Gothic New" font-weight="700" ${extra}>${txt}</text>`;

  // ---------- Sets ----------
  const SETS = {
    cafe(h, d = {}) {
      const R = rng(11), g = id("cg"), w = id("cw");
      let shelf = "";
      for (const y of [420, 560]) {
        shelf += rect(400, y, 320, 12, hsl(h, 30, 22));
        for (let x = 420; x < 720; x += 44 + R() * 20) {
          const tall = R() > 0.55;
          shelf += tall ? `<path d="M${x},${y} l0,-70 l8,-14 l8,0 l8,14 l0,70 Z" fill="${hsl(h + 140 * R(), 25, 26)}"/>` : `<path d="M${x},${y} l4,-38 l34,0 l4,38 Z" fill="${hsl(h, 20, 70)}" opacity=".55"/>`;
        }
      }
      const bg = `<defs>${lin(w, [[0, hsl(h, 28, 20)], [1, hsl(h, 35, 7)]])}${lin(g, [[0, hsl(225, 50, 22)], [1, hsl(240, 55, 9)]])}</defs>`
        + rect(0, 0, 720, 1280, `url(#${w})`)
        + Array.from({ length: 9 }, (_, i) => rect(i * 84 + 20, 780, 3, 400, hsl(h, 30, 6), 'opacity=".6"')).join("")
        + rect(0, 770, 720, 8, hsl(h, 30, 24))
        + shelf
        // Window with rain and city light.
        + rect(30, 230, 300, 520, hsl(h, 25, 5))
        + rect(44, 244, 272, 492, `url(#${g})`)
        + bokeh(R, 14, 50, 310, 300, 720, [h + 10, 330, 45, 200])
        + `<g clip-path="inset(0)"><svg x="44" y="244" width="272" height="492" overflow="hidden">${rain(R, 40, 0, 272, 0, 492, hsl(210, 60, 85))}</svg></g>`
        + rect(178, 244, 6, 492, hsl(h, 25, 5)) + rect(44, 486, 272, 6, hsl(h, 25, 5))
        + T(66, 300, "珈琲 灯", 34, hsl(45, 90, 62), 'opacity=".85" font-weight="900"')
        // Pendant lamp.
        + `<path d="M470,0 L470,220" stroke="${INK}" stroke-width="4"/>`
        + glow(id("lg"), 470, 300, 430, hsl(h + 16, 100, 62), 0.55)
        + `<path d="M400,280 C410,226 530,226 540,280 Z" fill="${INK}"/><ellipse cx="470" cy="282" rx="58" ry="10" fill="${hsl(45, 100, 80)}"/>`
        // Menu board.
        + rect(520, 620, 150, 120, hsl(150, 15, 12), `stroke="${hsl(h, 30, 30)}" stroke-width="8"`)
        + T(538, 666, "本日の", 24, PAPER, 'opacity=".8"') + T(538, 706, "ブレンド", 28, YEL, 'opacity=".85"');
      const fg = `<defs>${lin(id("ct"), [[0, hsl(h, 45, 24)], [1, hsl(h, 40, 8)]])}</defs>`
        + rect(0, 1040, 720, 240, `url(#ct${uid})`) + rect(0, 1034, 720, 10, hsl(h + 10, 70, 55), 'opacity=".7"')
        + (d.cup === false ? "" : `<path d="M548,1036 l10,-70 l80,0 l10,70 Z" fill="${PAPER}"/><path d="M646,980 c34,0 34,40 0,40" stroke="${PAPER}" stroke-width="9" fill="none"/><ellipse cx="598" cy="1040" rx="70" ry="10" fill="${hsl(h, 10, 80)}"/>` + steam(598, 960, 0.5));
      return {
        bg, fg,
        tones: [{ k: "shade", ang: "180deg", from: "50%", to: "135%", dot: "9px", op: 0.75 }, { k: "light", radial: true, cx: "65%", cy: "23%", from: "0%", to: "40%", dot: "8px", op: 0.18 }],
        tick: (r, t) => { tickRain(r, t); tickSteam(r, t); },
      };
    },

    "cafe-night"(h) {
      const s = SETS.cafe(h, { cup: false });
      s.bg += rect(0, 0, 720, 1280, hsl(240, 60, 4), 'opacity=".42"');
      s.tones = [{ k: "shade", ang: "180deg", from: "10%", to: "100%", dot: "9px" }];
      return s;
    },

    street(h) {
      const R = rng(5);
      let bg = `<defs>${lin(id("sk"), [[0, hsl(235, 55, 8)], [1, hsl(h, 35, 14)]])}</defs>${rect(0, 0, 720, 1280, `url(#sk${uid})`)}`;
      // Building with the shop front.
      bg += rect(60, 180, 600, 900, hsl(h, 20, 9)) + rect(120, 560, 480, 360, hsl(h + 14, 90, 58), 'opacity=".85"')
        + glow(id("sw"), 360, 740, 420, hsl(h + 14, 100, 60), 0.4)
        + rect(120, 560, 480, 360, "none", `stroke="${INK}" stroke-width="14"`) + rect(354, 560, 12, 360, INK)
        + `<path d="M90,520 L630,520 L600,580 L120,580 Z" fill="${hsl(h, 60, 30)}"/>`
        + Array.from({ length: 9 }, (_, i) => `<path d="M${120 + i * 60},520 l-6,60 l30,0 l-4,-60 Z" fill="${PAPER}" opacity=".18"/>`).join("")
        + rect(250, 420, 220, 70, INK) + `<text x="360" y="470" font-size="42" text-anchor="middle" fill="${YEL}" font-family="Dela Gothic One">喫茶 灯</text>`
        + rect(0, 1080, 720, 200, hsl(h, 25, 6)) + rect(120, 1090, 480, 60, hsl(h + 14, 90, 58), 'opacity=".15"')
        + rain(R, 90, 0, 720, 0, 1280, hsl(210, 60, 85), 2.5);
      return { bg, fg: "", tones: [{ k: "shade", ang: "0deg", from: "40%", to: "140%", dot: "10px" }], tick: (r, t) => tickRain(r, t, 1800) };
    },

    konbini(h) {
      const R = rng(7);
      let bg = rect(0, 0, 720, 1280, hsl(h, 30, 92));
      // Ceiling lights.
      bg += rect(0, 0, 720, 150, hsl(h, 20, 84));
      for (const x of [60, 420]) bg += rect(x, 60, 240, 26, "#fff", `filter="url(#soft)"`) + rect(x, 60, 240, 26, "#fff");
      // Shelves with goods.
      for (let row = 0; row < 5; row++) {
        const y = 300 + row * 130;
        bg += rect(0, y + 100, 720, 16, hsl(h, 15, 70));
        for (let x = 6; x < 720;) {
          const w = 34 + R() * 40, hh = 50 + R() * 46, c = hsl([h, 20, 140, 350, 45, 200][Math.floor(R() * 6)], 55, 55 + R() * 20);
          bg += `<rect x="${x}" y="${y + 100 - hh}" width="${w - 6}" height="${hh}" rx="5" fill="${c}"/>`;
          x += w;
        }
      }
      bg += rect(0, 250, 720, 50, hsl(h, 60, 52)) + `<text x="360" y="288" text-anchor="middle" font-size="34" fill="#fff" font-family="Dela Gothic One">24 HOURS · ムーンマート</text>`;
      const fg = rect(0, 1010, 720, 270, hsl(h, 25, 28)) + rect(0, 1004, 720, 12, hsl(h, 60, 60))
        + rect(470, 900, 180, 110, hsl(h, 20, 18)) + rect(484, 912, 152, 70, hsl(170, 60, 55))
        + `<text x="560" y="958" text-anchor="middle" font-size="30" fill="${INK}" font-family="Dela Gothic One">¥ 130</text>`;
      return { bg, fg, tones: [{ k: "shade", ang: "0deg", from: "55%", to: "160%", dot: "8px" }], tick: null };
    },

    "konbini-door"(h, d = {}) {
      const R = rng(9);
      let bg = rect(0, 0, 720, 1280, hsl(h, 25, 88));
      bg += rect(100, 260, 520, 860, hsl(240, 55, 7))
        + bokeh(R, 10, 120, 600, 500, 900, [h, 40, 200])
        + rect(150, 700, 30, 420, hsl(240, 30, 14)) + glow(id("pl"), 165, 700, 160, hsl(45, 100, 70), 0.5)
        + rect(100, 260, 520, 860, "none", `stroke="${hsl(h, 10, 60)}" stroke-width="22"`) + rect(352, 260, 16, 860, hsl(h, 10, 60))
        + `<path d="M120,280 L340,280 L190,1100 L120,1100 Z" fill="#fff" opacity=".07"/>`
        + `<text x="230" y="640" text-anchor="middle" font-size="26" fill="${hsl(h, 20, 80)}" font-family="Zen Kaku Gothic New" font-weight="700" opacity=".6">自動ドア</text>`
        // Wall clock.
        + rect(250, 120, 220, 100, INK, 'rx="14"') + `<text class="clock" x="360" y="196" text-anchor="middle" font-size="72" fill="${hsl(0, 90, 62)}" font-family="Dela Gothic One">${d.time || "0:00"}</text>`;
      if (d.figure) bg += `<g transform="translate(470,1120) scale(.55)" opacity=".85">${figure({ hair: "long" }, { eyes: "none" }, h).replace(/url\(#figfill\)/g, hsl(240, 50, 4))}</g>`;
      const fg = rect(0, 1120, 720, 160, hsl(h, 15, 75));
      return { bg, fg, tones: [{ k: "shade", ang: "0deg", from: "60%", to: "170%", dot: "8px" }], tick: null };
    },

    bridge(h) {
      const R = rng(3);
      let stars = "";
      for (let i = 0; i < 60; i++) stars += `<circle cx="${R() * 720}" cy="${R() * 600}" r="${1 + R() * 2}" fill="#fff" opacity="${0.3 + R() * 0.6}"/>`;
      let city = "";
      for (let x = 0; x < 720;) { const w = 40 + R() * 70, hh = 120 + R() * 260; city += rect(x, 900 - hh, w - 4, hh, hsl(h, 30, 10)); for (let k = 0; k < 6; k++) city += rect(x + 6 + R() * (w - 20), 900 - hh + 10 + R() * (hh - 30), 6, 8, hsl(45, 90, 70), `opacity="${R()}"`); x += w; }
      const bg = `<defs>${lin(id("bs"), [[0, hsl(h, 55, 8)], [0.7, hsl(h, 45, 22)], [1, hsl(h + 40, 60, 40)]])}</defs>${rect(0, 0, 720, 1280, `url(#bs${uid})`)}${stars}`
        + glow(id("mn"), 540, 260, 200, hsl(50, 100, 85), 0.35) + `<circle cx="540" cy="260" r="54" fill="${PAPER}"/>`
        + city + bokeh(R, 16, 0, 720, 780, 960, [h, 30, 330]) + rect(0, 900, 720, 380, hsl(h, 40, 6));
      let rail = rect(0, 980, 720, 14, hsl(h, 20, 40)) + rect(0, 1110, 720, 10, hsl(h, 20, 30));
      for (let x = 10; x < 720; x += 70) rail += rect(x, 980, 10, 300, hsl(h, 20, 24));
      return { bg, fg: rail, tones: [{ k: "light", ang: "180deg", from: "0%", to: "70%", dot: "7px", op: 0.1 }], tick: null };
    },

    rooftop(h) {
      // A summer memory. The engine adds the memory filter.
      let fence = "";
      for (let x = -40; x < 760; x += 36) fence += `<path d="M${x},560 l300,520 M${x + 300},560 l-300,520" stroke="${hsl(h, 10, 55)}" stroke-width="3" opacity=".6"/>`;
      const bg = `<defs>${lin(id("sky"), [[0, hsl(200, 70, 70)], [1, hsl(40, 80, 92)]])}</defs>${rect(0, 0, 720, 1280, `url(#sky${uid})`)}`
        + `<path d="M-40,420 C40,330 160,340 200,400 C250,330 380,340 400,420 Z" fill="#fff" opacity=".9"/><path d="M380,250 C430,190 520,200 540,250 C580,210 680,230 680,290 Z" fill="#fff" opacity=".8"/>`
        + rect(0, 1080, 720, 200, hsl(40, 15, 70)) + `<g clip-path="inset(0)">${fence}</g>` + rect(0, 550, 720, 12, hsl(h, 10, 50));
      return { bg, fg: "", tones: [{ k: "shade", ang: "0deg", from: "60%", to: "180%", dot: "8px" }], tick: null };
    },

    hall(h) {
      const bg = `<defs>${lin(id("hw"), [[0, hsl(h, 12, 26)], [1, hsl(h, 20, 10)]])}</defs>${rect(0, 0, 720, 1280, `url(#hw${uid})`)}`
        + rect(0, 0, 720, 120, hsl(h, 10, 14)) + glow(id("hl"), 360, 120, 480, hsl(48, 100, 80), 0.45) + rect(310, 110, 100, 18, PAPER, 'rx="9"')
        + [[70, "203", "春野"], [420, "204", ""]].map(([x, n, name]) => rect(x, 300, 230, 760, hsl(h, 20, 18), `stroke="${INK}" stroke-width="8"`)
          + rect(x + 40, 360, 150, 54, PAPER, 'rx="4"') + `<text x="${x + 115}" y="400" text-anchor="middle" font-size="34" font-family="Dela Gothic One" fill="${INK}">${n}</text>`
          + rect(x + 180, 700, 26, 70, hsl(45, 70, 60), 'rx="6"') + (name ? T(x + 70, 470, name, 26, PAPER, 'opacity=".7"') : "")).join("")
        + rect(0, 1060, 720, 220, hsl(h, 10, 12));
      return { bg, fg: "", tones: [{ k: "shade", ang: "180deg", from: "30%", to: "120%", dot: "9px" }], tick: null };
    },

    room(h, d = {}) {
      const R = rng(21);
      let bg = `<defs>${lin(id("rw"), [[0, hsl(h, 30, 30)], [1, hsl(h, 35, 10)]])}</defs>${rect(0, 0, 720, 1280, `url(#rw${uid})`)}`;
      // The poster of the idol.
      bg += `<g transform="translate(410,180) rotate(3)">${rect(0, 0, 260, 380, hsl(h, 70, 62))}`
        + `<g transform="translate(130,330) scale(.5)">${figure({ hair: "swept" }, { eyes: "smile" }, h).replace(/url\(#figfill\)/g, INK)}</g>`
        + `<text x="130" y="66" text-anchor="middle" font-size="52" font-family="Dela Gothic One" fill="${PAPER}">REN</text>`
        + `<text x="130" y="366" text-anchor="middle" font-size="22" font-family="Dela Gothic One" fill="${INK}">NOVA LINE</text></g>`;
      // Window and moving boxes.
      bg += rect(40, 200, 300, 420, hsl(240, 50, 9)) + bokeh(R, 8, 60, 320, 260, 600, [h, 45]) + rect(40, 200, 300, 420, "none", `stroke="${hsl(h, 20, 20)}" stroke-width="14"`)
        + `<path d="M30,190 L120,190 C100,400 120,560 90,640 L30,640 Z" fill="${hsl(h, 40, 45)}" opacity=".9"/>`;
      const fg = d.boxes === false ? "" : `<g>${rect(30, 1000, 260, 200, hsl(35, 45, 45))}${rect(30, 1000, 260, 30, hsl(35, 45, 55))}${T(70, 1110, "本・グッズ", 34, INK, 'opacity=".7"')}${rect(500, 1060, 220, 160, hsl(35, 45, 40))}</g>`;
      return { bg, fg, tones: [{ k: "light", radial: true, cx: "80%", cy: "25%", from: "0%", to: "45%", dot: "8px", op: 0.14 }, { k: "shade", ang: "180deg", from: "45%", to: "130%", dot: "9px" }], tick: null };
    },

    wall(h) {
      // Two rooms and the wall between them.
      let hatch = "";
      for (let y = -40; y < 1320; y += 28) hatch += `<path d="M330,${y} l60,40" stroke="${INK}" stroke-width="5"/>`;
      const bg = rect(0, 0, 360, 1280, hsl(h, 35, 24)) + rect(360, 0, 360, 1280, hsl(h - 40, 30, 18))
        + glow(id("wl"), 140, 300, 300, hsl(45, 100, 70), 0.3) + glow(id("wr"), 600, 300, 300, hsl(h, 100, 70), 0.3)
        + `<g transform="translate(60,200) rotate(-3)">${rect(0, 0, 180, 260, hsl(h, 70, 62))}<text x="90" y="54" text-anchor="middle" font-size="40" font-family="Dela Gothic One" fill="${PAPER}">REN</text></g>`
        + `<path d="M560,260 l0,500 M530,760 l60,0 M560,260 a26,34 0 1,1 0.1,0" stroke="${INK}" stroke-width="10" fill="${INK}"/>`
        + rect(330, 0, 60, 1280, hsl(h, 10, 70)) + `<g clip-path="inset(0)">${hatch}</g>` + rect(328, 0, 4, 1280, INK) + rect(388, 0, 4, 1280, INK);
      return { bg, fg: "", tones: [{ k: "shade", ang: "180deg", from: "35%", to: "130%", dot: "9px" }], tick: null };
    },

    stage(h) {
      const R = rng(4);
      let crowd = "";
      for (let i = 0; i < 70; i++) {
        const x = R() * 720, y = 1000 + R() * 280;
        crowd += `<g class="pl" data-p="${R() * 6}" transform="translate(${x},${y})"><rect x="-4" y="-60" width="8" height="60" rx="4" fill="${[PINK, YEL, PINK, hsl(h, 90, 75)][i % 4]}"/></g>`;
      }
      const bg = rect(0, 0, 720, 1280, hsl(h, 50, 6))
        + [120, 360, 600].map((x, i) => `<path d="M${x},0 L${x - 220},1100 L${x + 220},1100 Z" fill="${hsl(h + i * 20, 90, 70)}" opacity=".16"/>`).join("")
        + glow(id("sg"), 360, 760, 420, hsl(h, 100, 65), 0.45) + rect(0, 940, 720, 40, hsl(h, 30, 16))
        + crowd;
      return {
        bg, fg: "", tones: [{ k: "light", ang: "180deg", from: "0%", to: "80%", dot: "7px", op: 0.16 }],
        tick: (r, t) => r.querySelectorAll(".pl").forEach((g) => {
          const p = +g.dataset.p, tr = g.getAttribute("transform").replace(/ rotate.*/, "");
          g.setAttribute("transform", `${tr} rotate(${Math.sin(t * 5 + p) * 18})`);
        }),
      };
    },

    // ---------- Props: close-ups ----------
    cup(h, d = {}) {
      const bg = `<defs>${lin(id("tb"), [[0, hsl(h, 40, 18)], [1, hsl(h, 45, 6)]])}</defs>${rect(0, 0, 720, 1280, `url(#tb${uid})`)}`
        + glow(id("cg"), 360, 520, 520, hsl(h + 16, 100, 60), 0.35)
        + (d.note ? `<g transform="translate(360,300) rotate(-5)">${rect(-266, -72, 532, 150, PAPER, 'filter="url(#soft)" opacity=".6"')}${rect(-260, -70, 520, 140, PAPER)}<text x="0" y="22" text-anchor="middle" font-size="52" font-weight="900" font-family="Zen Kaku Gothic New" fill="${INK}">${d.note}</text></g>` : "")
        + `<ellipse cx="360" cy="880" rx="270" ry="70" fill="${hsl(h, 10, 86)}"/><ellipse cx="360" cy="870" rx="200" ry="44" fill="${hsl(h, 10, 76)}"/>`
        + `<path d="M200,560 L220,840 C240,900 480,900 500,840 L520,560 Z" fill="${PAPER}"/><path d="M510,620 c120,0 120,170 -10,170" stroke="${PAPER}" stroke-width="30" fill="none"/>`
        + `<ellipse cx="360" cy="560" rx="160" ry="38" fill="${hsl(h, 10, 88)}"/><ellipse cx="360" cy="566" rx="140" ry="28" fill="${hsl(h, 60, 14)}"/><ellipse cx="320" cy="560" rx="40" ry="8" fill="${hsl(h + 10, 60, 40)}" opacity=".6"/>`
        + (d.note ? "" : steam(360, 520, 1.1));
      return { bg, fg: "", tones: [{ k: "shade", radial: true, cx: "50%", cy: "55%", from: "70%", to: "135%", dot: "10px", op: 0.8 }], tick: tickSteam };
    },

    note(h, d = {}) {
      const lines = (d.text || "").split("/");
      const bg = rect(0, 0, 720, 1280, hsl(h, 35, 12)) + glow(id("ng"), 360, 600, 500, hsl(h + 16, 100, 60), 0.3)
        + `<g transform="translate(360,620) rotate(${d.rot ?? -4})">${rect(-250, -280, 500, 560, PAPER, `filter="url(#soft2)"`)}${rect(-250, -280, 500, 560, PAPER)}`
        + Array.from({ length: 7 }, (_, i) => rect(-220, -190 + i * 84, 440, 2, hsl(h, 30, 75))).join("")
        + lines.map((l, i) => T(-210, -130 + i * 84 + (4 - lines.length) * 40, l, 58, INK, 'font-weight="900"')).join("") + "</g>";
      return { bg, fg: "", tones: [{ k: "shade", radial: true, cx: "50%", cy: "50%", from: "75%", to: "135%", dot: "10px", op: 0.8 }], tick: null };
    },

    receipt(h, d = {}) {
      const items = d.items || [["鮭おにぎり", "¥130"]];
      let body = `<text x="0" y="-380" text-anchor="middle" font-size="40" font-family="Dela Gothic One" fill="${INK}">${d.shop || "ムーンマート"}</text>`
        + T(-170, -320, d.date || "", 30, INK, 'font-weight="700"')
        + rect(-180, -290, 360, 3, INK, 'opacity=".4"')
        + items.map(([a, b], i) => T(-170, -230 + i * 56, a, 38, INK) + T(170, -230 + i * 56, b, 38, INK, 'text-anchor="end"')).join("")
        + rect(-180, -196 + items.length * 56, 360, 3, INK, 'opacity=".4"')
        + T(-170, -130 + items.length * 56, "合計", 34, INK) + T(170, -130 + items.length * 56, d.total || "¥130", 34, INK, 'text-anchor="end"');
      if (d.mark) body += `<g class="mark"><text x="20" y="${d.markY || 260}" text-anchor="middle" font-size="${d.markSize || 230}" font-family="Dela Gothic One" fill="${hsl(h, 80, 50)}" transform="rotate(-8 20 ${d.markY || 260})">${d.mark}</text></g>`;
      if (d.memo) body += T(-160, d.memoY || 300, d.memo, 76, hsl(h, 60, 35), 'font-weight="900" transform="rotate(-4)"');
      const zig = Array.from({ length: 21 }, (_, i) => `${-200 + i * 20},${i % 2 ? 470 : 486}`).join(" ");
      const bg = rect(0, 0, 720, 1280, hsl(h, 30, 10)) + glow(id("rg"), 360, 600, 560, hsl(h, 100, 65), 0.3)
        + `<g transform="translate(360,600) rotate(${d.rot ?? 3}) scale(1.12)"><polygon points="-200,-470 200,-470 ${zig.split(" ").reverse().join(" ")}" fill="${PAPER}"/>${body}</g>`;
      return { bg, fg: "", tones: [{ k: "shade", radial: true, cx: "50%", cy: "50%", from: "78%", to: "135%", dot: "10px", op: 0.8 }], tick: null };
    },

    umbrella(h) {
      const bg = rect(0, 0, 720, 1280, hsl(h, 35, 12)) + glow(id("ug"), 360, 520, 520, hsl(h + 16, 100, 60), 0.35)
        + `<g transform="translate(380,640) rotate(-16)"><path d="M0,-520 L-120,300 C-60,330 60,330 120,300 Z" fill="${INK}" stroke="${hsl(h, 90, 70)}" stroke-width="5"/>`
        + `<path d="M0,-520 L-40,310 M0,-520 L40,310" stroke="${hsl(h, 40, 30)}" stroke-width="4"/><path d="M0,300 L0,480 C0,540 -70,540 -70,480" stroke="${hsl(h, 50, 30)}" stroke-width="22" fill="none" stroke-linecap="round"/>`
        + `<g transform="translate(18,400) rotate(16)"><path d="M0,0 L120,-30 L150,40 L30,70 Z" fill="${PAPER}"/><text x="78" y="32" text-anchor="middle" font-size="40" font-family="Dela Gothic One" fill="${INK}" transform="rotate(-14 78 32)">K.O.</text></g></g>`
        + rect(0, 1060, 720, 220, hsl(h, 30, 6)) + `<ellipse cx="300" cy="1100" rx="110" ry="16" fill="${hsl(210, 60, 70)}" opacity=".3"/>`;
      return { bg, fg: "", tones: [{ k: "shade", ang: "180deg", from: "60%", to: "150%", dot: "10px", op: 0.8 }], tick: null };
    },

    photo(h, d = {}) {
      const inner = SETS.street(h).bg.replace(/<g class="rain"[\s\S]*$/, "");
      const bg = rect(0, 0, 720, 1280, hsl(h, 30, 10))
        + `<g transform="translate(360,600) rotate(-5)">${rect(-280, -380, 560, 700, PAPER)}<svg x="-250" y="-350" width="500" height="560" viewBox="0 200 720 900" preserveAspectRatio="xMidYMid slice"><g filter="url(#sepia)">${inner}</g></svg>`
        + `<ellipse cx="-90" cy="-40" rx="84" ry="70" fill="none" stroke="${hsl(355, 85, 55)}" stroke-width="10" transform="rotate(-8 -90 -40)"/>`
        + T(-240, 290, d.caption || "2016.11.03", 34, hsl(h, 20, 30), 'font-weight="500"') + "</g>";
      return { bg, fg: "", tones: [{ k: "shade", radial: true, cx: "50%", cy: "50%", from: "78%", to: "135%", dot: "10px", op: 0.8 }], tick: null };
    },

    onigiri(h) {
      const bg = rect(0, 0, 720, 1280, hsl(h, 35, 24)) + glow(id("og"), 360, 600, 520, hsl(h, 80, 70), 0.45)
        + `<path d="M360,330 C420,330 600,700 560,780 C530,840 190,840 160,780 C120,700 300,330 360,330 Z" fill="#fff" stroke="${hsl(h, 20, 80)}" stroke-width="6"/>`
        + `<path d="M220,690 L500,690 L540,800 C500,840 220,840 180,800 Z" fill="${hsl(150, 30, 14)}"/>`
        + `<g transform="translate(360,560) rotate(-4)">${rect(-90, -40, 180, 80, hsl(10, 80, 58), 'rx="10"')}<text x="0" y="22" text-anchor="middle" font-size="56" font-family="Dela Gothic One" fill="#fff">鮭</text></g>`
        + `<g transform="translate(560,400) rotate(10)">${rect(-70, -34, 140, 68, YEL, 'rx="8"')}<text x="0" y="16" text-anchor="middle" font-size="40" font-family="Dela Gothic One" fill="${INK}">¥130</text></g>`;
      return { bg, fg: "", tones: [{ k: "shade", ang: "180deg", from: "55%", to: "150%", dot: "8px" }], tick: null };
    },

    clock(h, d = {}) {
      const bg = rect(0, 0, 720, 1280, hsl(h, 50, 6)) + glow(id("kg"), 360, 600, 460, hsl(0, 100, 55), 0.35)
        + rect(80, 440, 560, 300, INK, `rx="30" stroke="${hsl(h, 20, 30)}" stroke-width="10"`)
        + `<text class="clock" x="360" y="660" text-anchor="middle" font-size="190" fill="${hsl(0, 95, 62)}" font-family="Dela Gothic One">${d.time || "0:00"}</text>`;
      return { bg, fg: "", tones: [{ k: "light", radial: true, cx: "50%", cy: "47%", from: "0%", to: "40%", dot: "8px", op: 0.15 }], tick: null };
    },

    phone(h, d = {}) {
      const msgs = d.msgs || [];
      const bg = rect(0, 0, 720, 1280, hsl(h, 40, 10)) + glow(id("pg"), 360, 640, 520, hsl(h, 100, 65), 0.35)
        + `<g transform="translate(360,640) rotate(-3)">${rect(-230, -440, 460, 880, INK, 'rx="50"')}${rect(-206, -410, 412, 820, hsl(h, 20, 94), 'rx="30"')}`
        + T(-180, -350, d.from || "", 30, INK, 'font-weight="900"') + rect(-206, -330, 412, 3, hsl(h, 20, 80))
        + msgs.map((m, i) => `<g class="msg" data-i="${i}">${rect(-180, -280 + i * 130, 360, 100, i % 2 ? hsl(h, 80, 70) : "#fff", 'rx="24"')}${T(-156, -218 + i * 130, m, 34, INK)}</g>`).join("") + "</g>";
      return { bg, fg: "", tones: [{ k: "shade", radial: true, cx: "50%", cy: "50%", from: "78%", to: "135%", dot: "10px", op: 0.8 }], tick: null };
    },

    door(h) {
      const bg = rect(0, 0, 720, 1280, hsl(h, 15, 20)) + glow(id("dg"), 360, 200, 500, hsl(48, 100, 80), 0.35)
        + rect(150, 160, 420, 1000, hsl(h, 20, 26), `stroke="${INK}" stroke-width="12"`) + rect(190, 200, 340, 420, "none", `stroke="${hsl(h, 20, 18)}" stroke-width="6"`)
        + `<circle cx="360" cy="420" r="16" fill="${INK}"/><circle cx="360" cy="420" r="7" fill="${hsl(45, 80, 70)}"/>`
        + rect(480, 680, 40, 110, hsl(45, 70, 60), 'rx="8"') + rect(240, 260, 240, 60, PAPER, 'rx="4"') + `<text x="360" y="304" text-anchor="middle" font-size="40" font-family="Dela Gothic One" fill="${INK}">204</text>`;
      return { bg, fg: "", tones: [{ k: "shade", ang: "180deg", from: "35%", to: "130%", dot: "9px" }], tick: null };
    },

    // Plain grounds for impact frames and narration.
    paper() { return { bg: rect(0, 0, 720, 1280, PAPER), fg: "", tones: [], tick: null }; },
    night(h) { return { bg: rect(0, 0, 720, 1280, INK) + glow(id("ng"), 360, 640, 700, hsl(h, 70, 30), 0.5), fg: "", tones: [{ k: "light", ang: "180deg", from: "0%", to: "90%", dot: "8px", op: 0.1 }], tick: null }; },
  };

  window.ART = { figure, SETS, rng, hsl, INK, PAPER, MUTE, YEL, PINK };
})();
