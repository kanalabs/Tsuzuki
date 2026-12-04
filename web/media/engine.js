/*
 * Tsuzuki episode engine. A series script calls defineSeries() with scenes
 * as data. boot() builds every shot as DOM once. renderAt(t) then sets every
 * style from the time value only, so each frame is exact and repeatable.
 *
 * Shot types:  panel (default): a set, a cast and beats (lines).
 *              page: two or three koma (manga panels) on a paper page.
 *              title and end: the engine adds these.
 * Line types:  say / think / shout (with who), narr, kin, big, sfx, label, wait.
 */
const W = 720, H = 1280, TR = 0.4, LEAD = 0.45, TAIL = 0.35;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, d) => clamp((t - a) / d);
const E = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Reading time. Short lines still stay long enough to read on a phone.
const readTime = (s) => clamp(0.85 + s.replace(/[\s/*]/g, "").length * 0.14, 1.8, 4.4);

let S, EP, HUE, SHOTS = [], TOTAL = 0, CUES = [], STAGE, GUTTER, FLASH;
window.defineSeries = (s) => { S = s; };

function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
const svgWrap = (inner) => `<svg viewBox="0 0 720 1280" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

// Text: "/" breaks a line (a column in tategaki), *word* is the key color.
function fmt(s, tate) {
  let h = esc(s).replace(/\//g, "\n").replace(/\*(.+?)\*/g, '<b class="em">$1</b>');
  if (tate) h = h.replace(/(?<![0-9A-Za-z])([0-9]{1,2}|[!?！？]{2})(?![0-9A-Za-z])/g, '<span style="text-combine-upright:all">$1</span>');
  return h;
}

// ---------- Halftone layers ----------
function toneHTML(t0) {
  // Values may come as "35%", "180deg" or "9px"; use the numbers.
  const tn = Object.fromEntries(Object.entries(t0).map(([k, v]) => [k, typeof v === "string" && k !== "k" ? parseFloat(v) : v]));
  if (typeof t0.cx === "string") tn.cx /= 100;
  if (typeof t0.cy === "string") tn.cy /= 100;
  const dot = tn.dot || 9, light = tn.k === "light";
  // The dot ramp starts at light grey, so a white gradient gives no dots and
  // the dots grow only where the gradient gets darker.
  const c0 = light ? "#6a6a6a" : "#fff", c1 = light ? "#fff" : "#6a6a6a";
  let grad;
  if (tn.radial) {
    const dx = (tn.cx ?? 0.5) * W - W / 2, dy = (tn.cy ?? 0.5) * H - H / 2, r = Math.SQRT1_2;
    grad = `radial-gradient(circle ${tn.r || 1000}px at ${1.1 * W + (dx + dy) * r}px ${1.1 * H + (dy - dx) * r}px, ${c0} ${tn.from}%, ${c1} ${tn.to}%)`;
  } else grad = `linear-gradient(${(tn.ang ?? 180) - 45}deg, ${c0} ${tn.from}%, ${c1} ${tn.to}%)`;
  return `<div class="tone ${tn.k}" style="opacity:${tn.op ?? 1}"><div style="position:absolute;left:-60%;top:-60%;width:220%;height:220%;`
    + `background:radial-gradient(circle,#999 0,#fff ${dot * 0.72}px) 0 0/${dot}px ${dot}px,${grad};background-blend-mode:multiply;`
    + `filter:contrast(40)${light ? " invert(1)" : ""};transform:rotate(45deg)"></div></div>`;
}

// ---------- Speech bubbles ----------
function bubbleShape(a, b, kind, seed) {
  const R = ART.rng(seed), n = kind === "shout" ? 34 : 64, pts = [];
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    let k = 1;
    if (kind === "shout") k = i % 2 ? 1.0 : 1.18 + R() * 0.14;
    else if (kind === "think") k = 1 + 0.05 * Math.abs(Math.sin(th * 9));
    else k = 1 + (R() - 0.5) * 0.015;
    const p = 2.6;
    pts.push([a * k * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), b * k * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]);
  }
  return pts;
}
const ptsPath = (pts) => "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L") + " Z";

// Make a bubble. Returns { el, a, b }; place with placeBubble.
function makeBubble(parent, line, seed) {
  const kind = line.shout ? "shout" : line.think ? "think" : "say";
  const text = line.shout || line.think || line.say;
  const tate = !line.h && !/[0-9A-Za-z:¥]{3,}/.test(text);
  const box = el("div", "bubble", parent);
  const svg = el("div", "", box);
  const tx = el("div", `btext ${tate ? "tate" : ""} ${kind}`, box, fmt(text, tate));
  box.style.display = "block";
  const w = tx.offsetWidth, h = tx.offsetHeight;
  const a = (tate ? w / 2 * 1.3 + 30 : w / 2 * 1.16 + 34) * (kind === "shout" ? 1.1 : 1);
  const b = (tate ? h / 2 * 1.14 + 30 : h / 2 * 1.32 + 26) * (kind === "shout" ? 1.12 : 1);
  tx.style.left = -w / 2 + "px";
  tx.style.top = -h / 2 + "px";
  tx.style.position = "absolute";
  return { box, svg, a, b, kind, seed, line };
}

// Draw the bubble at center (cx, cy) with a tail to (tx, ty) or no tail.
function placeBubble(bb, cx, cy, tx, ty) {
  const { a, b, kind } = bb;
  const pts = bubbleShape(a, b, kind, bb.seed);
  let tail = "", cover = "";
  if (tx != null) {
    const dx = tx - cx, dy = ty - cy, th = Math.atan2(dy / b, dx / a);
    const on = (t, k = 1) => { const c = Math.cos(t), s = Math.sin(t); return [a * k * Math.sign(c) * Math.pow(Math.abs(c), 0.77), b * k * Math.sign(s) * Math.pow(Math.abs(s), 0.77)]; };
    const p0 = on(th - 0.2), p1 = on(th + 0.2), edge = on(th);
    const len = Math.min(110, Math.max(40, Math.hypot(dx - edge[0], dy - edge[1]) - 30));
    const ang = Math.atan2(dy - edge[1], dx - edge[0]);
    const tip = [edge[0] + Math.cos(ang) * len, edge[1] + Math.sin(ang) * len];
    if (kind === "think") {
      tail = [0.45, 0.8].map((k, i) => `<circle cx="${edge[0] + Math.cos(ang) * len * k}" cy="${edge[1] + Math.sin(ang) * len * k}" r="${14 - i * 6}" fill="#f4efe6" stroke="#0c0d1f" stroke-width="5"/>`).join("");
    } else {
      const q0 = on(th - 0.2, 0.9), q1 = on(th + 0.2, 0.9);
      tail = `<path d="M${p0} L${tip} L${p1} Z" fill="#f4efe6" stroke="#0c0d1f" stroke-width="5" stroke-linejoin="round"/>`;
      cover = `<path d="M${q0} L${tip.map((v) => v * 0.98)} L${q1} Z" fill="#f4efe6"/>`;
    }
  }
  const pad = 160;
  bb.svg.innerHTML = `<svg width="${2 * (a + pad)}" height="${2 * (b + pad)}" viewBox="${-a - pad} ${-b - pad} ${2 * (a + pad)} ${2 * (b + pad)}" style="left:${-a - pad}px;top:${-b - pad}px;position:absolute">`
    + `<path d="${ptsPath(pts.map(([x, y]) => [x + 7, y + 8]))}" fill="#0c0d1f" opacity=".35"/>`
    + tail + `<path d="${ptsPath(pts)}" fill="#f4efe6" stroke="#0c0d1f" stroke-width="${kind === "shout" ? 6 : 5}" stroke-linejoin="round"/>` + cover + "</svg>";
  bb.cx = cx; bb.cy = cy;
}

// ---------- Speed lines (shuuchuusen) ----------
function speedLines(seed, cx, cy, inner) {
  const R = ART.rng(seed);
  let s = "";
  for (let i = 0; i < 150; i++) {
    const th = R() * Math.PI * 2, w = 0.004 + R() * 0.012, r0 = inner * (0.85 + R() * 0.6);
    const p = (t, r) => `${(cx + Math.cos(t) * r).toFixed(1)},${(cy + Math.sin(t) * r).toFixed(1)}`;
    s += `<path d="M${p(th - w, 1700)} L${p(th, r0)} L${p(th + w, 1700)} Z"/>`;
  }
  return s;
}

// ---------- Scene: set + cast ----------
function makeScene(parent, spec, shotIndex) {
  const set = ART.SETS[spec.set || "night"](HUE, spec.d || {});
  const world = el("div", "world", parent);
  const bgL = el("div", "layer", world, svgWrap(set.bg) + (set.tones || []).map(toneHTML).join(""));
  let speed = null;
  if (spec.speed) {
    const ink = spec.set === "paper" ? "#0c0d1f" : "#f4efe6";
    speed = el("div", "layer", world, [0, 1, 2].map((k) => `<svg viewBox="0 0 720 1280" style="display:none" fill="${ink}" opacity="${spec.set === "paper" ? 1 : 0.5}">${speedLines(shotIndex * 7 + k, 360, spec.speedY ?? 560, spec.speedR ?? 300)}</svg>`).join(""));
  }
  const figL = el("div", "layer", world);
  const cast = (spec.cast || []).map((c, i) => {
    const s = c.s ?? 1, x = (c.x ?? 0.5) * W, y = H + (c.y ?? 0);
    const wrap = el("div", "layer", figL, `<svg viewBox="0 0 720 1280"><g transform="translate(${x},${y}) scale(${s})"><g class="fi"></g></g></svg>`);
    return { c, i, s, x, y, wrap, g: wrap.querySelector(".fi"), key: "", head: [x, y - 372 * s], top: y - 500 * s };
  });
  const fgL = el("div", "layer", world, svgWrap(set.fg || ""));
  if (spec.mood === "memory") {
    world.style.filter = "sepia(.6) saturate(.75) brightness(1.04) contrast(.95)";
    el("div", "layer", parent).style.cssText = "box-shadow: inset 0 0 160px 60px rgba(244,239,230,.55)";
  }
  return { set, world, bgL, fgL, figL, cast, speed };
}

const CAMS = {
  in: [[1.03, 0, 0], [1.12, 0, -16]],
  out: [[1.14, 0, -18], [1.03, 0, 0]],
  left: [[1.12, 34, -6], [1.12, -34, -6]],
  right: [[1.12, -34, -6], [1.12, 34, -6]],
  push: [[1.0, 0, 0], [1.22, 0, -30]],
  still: [[1.04, 0, 0], [1.07, 0, -6]],
};
function applyCam(sc, spec, lt, dur, shake) {
  const [a, b] = CAMS[spec.cam] || CAMS.still;
  const p = E.inOut(clamp(lt / (dur + TR)));
  const s = lerp(a[0], b[0], p), x = lerp(a[1], b[1], p) + shake[0], y = lerp(a[2], b[2], p) + shake[1];
  sc.world.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  // Parallax: the background moves less, the foreground moves more.
  sc.bgL.style.transform = `translate(${-x * 0.35}px,${-y * 0.35}px)`;
  sc.fgL.style.transform = `translate(${x * 0.3}px,${y * 0.3}px) scale(${1 + (s - 1) * 0.4})`;
}

// The state of each cast member at beat k: persistent looks plus a mark on this beat.
function castState(spec, cm, beats, k) {
  const st = { look: cm.c.look ?? 0, lit: cm.c.lit, eyes: cm.c.eyes, blush: cm.c.blush, sweat: cm.c.sweat, glint: cm.c.glint, mark: null };
  for (let j = 0; j <= k && j < beats.length; j++) {
    const ln = beats[j].line;
    const fx = ln.who === cm.c.id ? ln : (ln.fx || {})[cm.c.id];
    if (!fx) continue;
    for (const p of ["look", "eyes", "blush", "sweat", "glint"]) if (fx[p] !== undefined) st[p] = fx[p];
    if (j === k && fx.mark) st.mark = fx.mark;
  }
  return st;
}

function updateCast(sc, spec, beats, k, lt, speaker) {
  for (const cm of sc.cast) {
    const st = castState(spec, cm, beats, k);
    const key = JSON.stringify(st);
    if (key !== cm.key) { cm.g.innerHTML = ART.figure(S.cast[cm.c.id], st, HUE); cm.key = key; }
    const from = cm.c.from != null ? (beats[cm.c.from]?.t0 ?? 0) : 0;
    const e = E.out(seg(lt, from, 0.55));
    const dir = cm.c.enter === "l" ? -1 : cm.c.enter === "r" ? 1 : 0;
    const breathe = Math.sin(lt * 1.7 + cm.i * 2) * 3;
    const dx = cm.c.enter ? (1 - e) * dir * 260 : 0, dy = cm.c.enter === "up" ? (1 - e) * 200 : 0;
    cm.g.setAttribute("transform", `translate(${dx},${breathe + dy})`);
    cm.wrap.style.opacity = cm.c.from != null || cm.c.enter ? e : 1;
    const rim = cm.g.querySelector(".rim");
    if (rim) rim.setAttribute("opacity", speaker == null ? 0.85 : speaker === cm.c.id ? 1 : 0.4);
  }
  if (sc.set.tick) sc.set.tick(sc.world, lt);
}

// ---------- Beats ----------
function beatDur(ln) {
  if (ln.d != null) return ln.d;
  if (ln.sfx || ln.label) return 0.5;
  if (ln.wait) return ln.wait;
  if (ln.big) return Math.max(1.9, readTime(ln.big) - 0.2);
  return readTime(ln.say || ln.think || ln.shout || ln.narr || ln.kin || "");
}
const isBubble = (ln) => ln.say != null || ln.think != null || ln.shout != null;
const isBlock = (ln) => ln.narr != null || ln.kin != null || ln.big != null;

function schedule(lines, start) {
  let t = start;
  const beats = lines.map((line) => { const b = { line, t0: t, d: beatDur(line) }; t += b.d; return b; });
  return { beats, end: t };
}

// When each beat hides. Bubbles show in pairs, one on each side.
function hideTimes(beats, sideOf, endT) {
  beats.forEach((b, j) => {
    const ln = b.line;
    b.t1 = endT;
    if (ln.sfx) { b.t1 = Math.min(endT, b.t0 + 1.8); return; }
    if (ln.label) { b.t1 = Math.min(endT, b.t0 + 2.8); return; }
    let count = 0;
    for (let k = j + 1; k < beats.length; k++) {
      const o = beats[k].line;
      if (o.sfx || o.label || o.wait) continue;
      if (isBubble(ln)) {
        if (isBlock(o) || (isBubble(o) && (sideOf(o) === sideOf(ln) || ++count >= 2))) { b.t1 = beats[k].t0; break; }
      } else if (ln.narr != null) { b.t1 = beats[k].t0; break; }
      else if (ln.big != null && (o.big != null || o.narr != null || o.kin != null)) { b.t1 = beats[k].t0; break; }
      else if (ln.kin != null && (o.big != null || o.narr != null)) { b.t1 = beats[k].t0; break; }
    }
  });
}

// Build the UI element for a beat. Returns an object with update(lt).
function makeBeatUI(ui, b, j, ctx) {
  const ln = b.line;
  const fade = (lt) => E.out(seg(lt, b.t0, 0.22)) * (1 - seg(lt, b.t1 - 0.15, 0.15));
  if (isBubble(ln)) {
    const bb = makeBubble(ui, ln, ctx.seed + j * 13);
    const pos = ctx.bubblePos(ln, bb);
    placeBubble(bb, pos.cx, pos.cy, pos.tx, pos.ty);
    return (lt) => {
      const vis = lt >= b.t0 && lt < b.t1;
      bb.box.style.display = vis ? "block" : "none";
      if (!vis) return;
      const p = seg(lt, b.t0, 0.26), s = lerp(0.55, 1, E.back(p));
      const bob = Math.sin((lt - b.t0) * 2.2 + j) * 2;
      const jit = bb.kind === "shout" && lt - b.t0 < 0.3 ? Math.sin(lt * 90) * 4 : 0;
      bb.box.style.transform = `translate(${bb.cx + jit}px,${bb.cy + bob}px) scale(${s}) rotate(${(1 - p) * (j % 2 ? 4 : -4)}deg)`;
      bb.box.style.opacity = fade(lt);
    };
  }
  if (ln.narr != null) {
    const c = el("div", "caption" + (ln.paper ? " paper" : ""), ui, fmt(ln.narr));
    const at = ln.at || [40, 150];
    return (lt) => {
      const vis = lt >= b.t0 && lt < b.t1;
      c.style.display = vis ? "block" : "none";
      if (!vis) return;
      const p = E.out(seg(lt, b.t0, 0.35));
      c.style.transform = `translate(${at[0] - (1 - p) * 60}px,${at[1]}px)`;
      c.style.opacity = fade(lt);
    };
  }
  if (ln.label != null) {
    const c = el("div", "label", ui, `${esc(ln.label)}${ln.sub ? `<small>${esc(ln.sub)}</small>` : ""}`);
    c.style.display = "block";
    const at = ln.at || (ctx.labelPos && ctx.labelPos(ln, c.offsetWidth, c.offsetHeight)) || [40, 880];
    return (lt) => {
      const vis = lt >= b.t0 && lt < b.t1;
      c.style.display = vis ? "block" : "none";
      if (!vis) return;
      const p = E.out(seg(lt, b.t0, 0.4));
      c.style.transform = `translate(${at[0]}px,${at[1] + (1 - p) * 30}px)`;
      c.style.opacity = p;
    };
  }
  if (ln.sfx != null) {
    const c = el("div", "sfx", ui, fmt(ln.sfx));
    c.style.fontSize = (ln.size || 110) + "px";
    if (ln.color) c.style.color = ln.color;
    const x = (ln.x ?? 0.7) * W, y = (ln.y ?? 0.3) * H;
    return (lt) => {
      const vis = lt >= b.t0 && lt < b.t1;
      c.style.display = vis ? "block" : "none";
      if (!vis) return;
      const p = seg(lt, b.t0, 0.2);
      c.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${ln.rot ?? -10}deg) scale(${lerp(1.7, 1, E.out(p)) + (lt - b.t0) * 0.03})`;
      c.style.opacity = Math.min(p * 2, 1) * (1 - seg(lt, b.t1 - 0.4, 0.4));
    };
  }
  if (ln.kin != null || ln.big != null) {
    const big = ln.big != null, text = big ? ln.big : ln.kin;
    const rows = text.split("/");
    const longest = Math.max(...rows.map((r) => r.replace(/\*/g, "").length));
    const size = big ? Math.min(ln.size || 150, Math.floor(640 / longest)) : Math.min(ln.size || 58, Math.floor(640 / longest));
    const box = el("div", "kin" + (big ? " dela" : ""), ui);
    const ink = ln.ink ?? ctx.ink;
    box.style.cssText += `font-size:${size}px;line-height:1.25;font-weight:900;color:${ink ? "#0c0d1f" : "#f4efe6"};`
      + (big ? `-webkit-text-stroke:${Math.round(size / 9)}px ${ink ? "#f4efe6" : "#0c0d1f"};paint-order:stroke fill;` : ink ? "" : "text-shadow:0 4px 24px rgba(0,0,0,.6);");
    let n = 0;
    box.innerHTML = rows.map((r) => {
      let em = false;
      return [...r].map((ch) => {
        if (ch === "*") { em = !em; return ""; }
        return `<span data-i="${n++}" style="${em ? `color:var(--key-hi)` : ""}">${esc(ch)}</span>`;
      }).join("");
    }).join("<br>");
    const spans = [...box.querySelectorAll("span")];
    const y = (ln.y ?? (big ? 0.36 : 0.4)) * H;
    box.style.top = "0px";
    box.style.display = "block";
    const bh = box.offsetHeight;
    const stag = big ? 0.05 : Math.min(0.045, 1.0 / n);
    return (lt) => {
      const vis = lt >= b.t0 && lt < b.t1;
      box.style.display = vis ? "block" : "none";
      if (!vis) return;
      const out = 1 - seg(lt, b.t1 - 0.2, 0.2);
      box.style.transform = `translateY(${y - bh / 2}px) scale(${big ? 1 + (lt - b.t0) * 0.02 : 1})`;
      spans.forEach((sp, i) => {
        const p = seg(lt, b.t0 + i * stag, big ? 0.16 : 0.3);
        if (big) {
          sp.style.transform = `scale(${lerp(1.9, 1, E.out(p))}) rotate(${(1 - p) * (i % 2 ? 8 : -8)}deg)`;
          sp.style.opacity = Math.min(1, p * 3) * out;
        } else {
          sp.style.transform = `translateY(${(1 - E.out(p)) * 26}px)`;
          sp.style.filter = p < 1 ? `blur(${(1 - p) * 8}px)` : "none";
          sp.style.opacity = E.out(p) * out;
        }
      });
    };
  }
  return () => {};
}

// ---------- Shot builders ----------
function shotBase() {
  const s = el("div", "shot", STAGE);
  s.style.display = "block";
  return s;
}

function buildPanel(spec, idx) {
  const root = shotBase();
  const sc = makeScene(root, spec, idx);
  const ui = el("div", "ui", root);
  const { beats, end } = schedule(spec.lines || [], LEAD);
  const dur = spec.dur ?? end + TAIL;
  const castBy = Object.fromEntries(sc.cast.map((c) => [c.c.id, c]));
  const sideOf = (ln) => {
    if (ln.side) return ln.side;
    const cm = castBy[ln.who];
    if (!cm) return ln.off || "R";
    return cm.x < 340 ? "L" : cm.x > 380 ? "R" : "C";
  };
  hideTimes(beats, sideOf, dur + TR);
  const ctx = {
    seed: idx * 101, ink: spec.set === "paper",
    labelPos(ln, w, h) {
      const cm = castBy[ln.who];
      return cm && [clamp(cm.x - w / 2, 24, W - 24 - w), clamp(cm.top - h - 24, 150, 1000 - h)];
    },
    bubblePos(ln, bb) {
      const cm = castBy[ln.who], side = sideOf(ln);
      let cx = side === "L" ? 30 + bb.a : side === "R" ? W - 30 - bb.a : (cm && cm.x < 360 ? cm.x + 210 : W - 30 - bb.a);
      if (side === "C" && cm) cx = cm.x >= 360 ? Math.max(30 + bb.a, cm.x - 190 - bb.a * 0.3) : Math.min(W - 30 - bb.a, cm.x + 190 + bb.a * 0.3);
      let cy = 150 + bb.b;
      if (ln.at) { cx = ln.at[0] * W; cy = ln.at[1] * H; }
      cx = clamp(cx, 24 + bb.a, W - 24 - bb.a);
      if (ln.noTail) return { cx, cy };
      if (cm) return { cx, cy, tx: cm.head[0] + (cx < cm.head[0] ? -30 : 30) * cm.s, ty: cm.top + 40 };
      const off = ln.off || "R";
      return { cx, cy, tx: off === "L" ? -40 : off === "R" ? W + 40 : cx, ty: off === "T" ? -60 : cy + bb.b + 120 };
    },
  };
  const ups = beats.map((b, j) => makeBeatUI(ui, b, j, ctx));
  root.style.display = "none";
  const shakes = beats.filter((b) => b.line.big != null || b.line.shout != null || b.line.shake).map((b) => b.t0);
  const cues = beats.filter((b) => b.line.snd || b.line.big != null).map((b) => ({ t: b.t0, snd: b.line.snd || "thump" }));
  return {
    root, dur, cues,
    update(lt) {
      let k = -1;
      beats.forEach((b, j) => { if (lt >= b.t0 && !b.line.sfx && !b.line.label) k = j; });
      const cur = beats[k]?.line;
      updateCast(sc, spec, beats, Math.max(k, 0), lt, cur && isBubble(cur) ? cur.who : null);
      let sh = [0, 0];
      for (const t0 of shakes) {
        const p = lt - t0;
        if (p >= 0 && p < 0.35) { const a = (1 - p / 0.35) * 10; sh = [Math.sin(lt * 97) * a, Math.cos(lt * 83) * a]; }
      }
      applyCam(sc, spec, lt, dur, sh);
      if (sc.speed) [...sc.speed.children].forEach((s, i) => { s.style.display = Math.floor(lt * 12) % 3 === i ? "block" : "none"; });
      ups.forEach((u) => u(lt));
    },
  };
}

const LAYOUTS = {
  2: [[[18, 18], [702, 18], [702, 600], [18, 680]], [[18, 700], [702, 620], [702, 1262], [18, 1262]]],
  3: [[[18, 18], [702, 18], [702, 530], [18, 590]], [[18, 610], [390, 576], [334, 1262], [18, 1262]], [[410, 574], [702, 548], [702, 1262], [354, 1262]]],
};
function buildPage(spec, idx) {
  const root = shotBase();
  root.style.background = "#f4efe6";
  const polys = LAYOUTS[spec.koma.length];
  let t = LEAD;
  const all = [];
  const komas = spec.koma.map((k, i) => {
    const poly = polys[i];
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
    const holder = el("div", "koma", root);
    holder.style.clipPath = `polygon(${poly.map((p) => `${p[0]}px ${p[1]}px`).join(",")})`;
    const inner = el("div", "layer", holder);
    const sc = makeScene(inner, k, idx * 10 + i);
    const ks = Math.max(bw / W, bh / H) * (k.zoom || 1);
    const ox = bx - (W * ks - bw) * (k.fx ?? 0.5), oy = by - (H * ks - bh) * (k.fy ?? 0.62);
    inner.style.transformOrigin = "0 0";
    inner.style.transform = `translate(${ox}px,${oy}px) scale(${ks})`;
    // The first koma is there from the start, so the cut never shows a blank page.
    const enter = i === 0 ? -1 : t;
    if (i > 0) t += 0.35;
    const { beats, end } = schedule(k.lines || [], t);
    t = end;
    return { k, i, poly, bx, by, bw, bh, holder, sc, ks, ox, oy, enter, beats };
  });
  const dur = spec.dur ?? t + TAIL + 0.4;
  const ui = el("div", "ui", root);
  // Ink borders of the koma. Each border shows with its koma.
  const borders = el("div", "layer", root, svgWrap(polys.map((p) => `<polygon points="${p.join(" ")}" fill="none" stroke="#0c0d1f" stroke-width="6" stroke-linejoin="round"/>`).join("")));
  const borderEls = [...borders.querySelectorAll("polygon")];
  root.appendChild(ui);
  for (const km of komas) {
    const castBy = Object.fromEntries(km.sc.cast.map((c) => [c.c.id, c]));
    const map = ([x, y]) => [km.ox + x * km.ks, km.oy + y * km.ks];
    hideTimes(km.beats, (ln) => ln.side || (castBy[ln.who] && map(castBy[ln.who].head)[0] < km.bx + km.bw / 2 ? "L" : "R"), dur + TR);
    const ctx = {
      seed: idx * 101 + km.i * 31, ink: km.k.set === "paper",
      bubblePos(ln, bb) {
        const cm = castBy[ln.who];
        const head = cm ? map([cm.head[0], cm.top + 40]) : null;
        let cx = ln.at ? km.bx + ln.at[0] * km.bw : head ? (head[0] < km.bx + km.bw / 2 ? km.bx + km.bw - 20 - bb.a : km.bx + 20 + bb.a) : km.bx + km.bw / 2;
        let cy = ln.at ? km.by + ln.at[1] * km.bh : km.by + 26 + bb.b;
        cx = clamp(cx, 24 + bb.a, W - 24 - bb.a);
        cy = clamp(cy, 140 + bb.b, 1010 - bb.b);
        return head && !ln.noTail ? { cx, cy, tx: head[0], ty: head[1] } : { cx, cy };
      },
    };
    km.ups = km.beats.map((b, j) => makeBeatUI(ui, b, j, ctx));
    all.push(...km.beats);
  }
  root.style.display = "none";
  return {
    root, dur, cues: komas.slice(1).map((k) => ({ t: k.enter, snd: "swish" })),
    update(lt) {
      for (const km of komas) {
        const p = E.out(seg(lt, km.enter, 0.45));
        km.holder.style.opacity = p;
        km.holder.style.transform = `translate(${(1 - p) * (km.i % 2 ? 90 : -90)}px,0)`;
        borderEls[km.i].setAttribute("opacity", p);
        borderEls[km.i].setAttribute("transform", `translate(${(1 - p) * (km.i % 2 ? 90 : -90)},0)`);
        let k = -1;
        km.beats.forEach((b, j) => { if (lt >= b.t0) k = j; });
        const cur = km.beats[k]?.line;
        updateCast(km.sc, km.k, km.beats, Math.max(k, 0), lt - km.enter, cur && isBubble(cur) ? cur.who : null);
        applyCam(km.sc, km.k, lt, dur, [0, 0]);
        km.ups.forEach((u) => u(lt));
      }
    },
  };
}

function kinChars(text, cls, style) {
  return `<div class="${cls}" style="${style}">${[...text].map((c) => `<span>${esc(c)}</span>`).join("")}</div>`;
}

function buildTitle(spec, idx) {
  const root = shotBase();
  const sc = makeScene(root, { set: "night" }, idx);
  const lines = S.titleLines || [S.title];
  const size = Math.min(118, Math.floor(620 / Math.max(...lines.map((l) => l.length))));
  const ui = el("div", "ui", root);
  ui.innerHTML = `<div class="layer" style="background:radial-gradient(ellipse at 50% 42%, hsla(${HUE},80%,45%,.45), transparent 65%)"></div>`
    + `<svg class="frame" viewBox="0 0 720 1280" style="position:absolute;inset:0"><rect x="60" y="230" width="600" height="760" fill="none" stroke="hsl(${HUE},90%,70%)" stroke-width="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`
    + `<div class="tag dela" style="position:absolute;top:300px;left:0;right:0;text-align:center;font-size:24px;letter-spacing:.5em;color:var(--mute)">TSUZUKI ORIGINAL</div>`
    + lines.map((l, i) => kinChars(l, "tl dela", `position:absolute;left:0;right:0;text-align:center;top:${400 + i * size * 1.15}px;font-size:${size}px;line-height:1;color:#f4efe6`)).join("")
    + `<div class="brush" style="position:absolute;left:150px;width:420px;height:18px;top:${420 + lines.length * size * 1.15}px;background:hsl(${HUE},90%,62%);transform-origin:0 50%;border-radius:9px"></div>`
    + `<div class="badge dela" style="position:absolute;left:0;right:0;top:${480 + lines.length * size * 1.15}px;text-align:center"><span style="display:inline-block;background:#ffc53d;color:#2a1d00;font-size:44px;padding:8px 28px 12px;border-radius:6px">第${EP.number}話</span></div>`
    + `<div class="ept" style="position:absolute;left:0;right:0;top:${580 + lines.length * size * 1.15}px;text-align:center;font-weight:900;font-size:60px;color:#f4efe6">「${esc(EP.title)}」</div>`;
  const chars = [...ui.querySelectorAll(".tl span")];
  const rect = ui.querySelector(".frame rect"), brush = ui.querySelector(".brush"), badge = ui.querySelector(".badge"), ept = ui.querySelector(".ept"), tag = ui.querySelector(".tag");
  root.style.display = "none";
  const dur = 3.0;
  return {
    root, dur, cues: [{ t: 0.15, snd: "chime" }],
    update(lt) {
      applyCam(sc, { cam: "in" }, lt, dur, [0, 0]);
      rect.setAttribute("stroke-dashoffset", 1 - E.inOut(seg(lt, 0.1, 1.0)));
      tag.style.opacity = E.out(seg(lt, 0.2, 0.5));
      chars.forEach((c, i) => {
        const p = seg(lt, 0.25 + i * 0.07, 0.4);
        c.style.transform = `translateY(${(1 - E.back(p)) * -70}px)`;
        c.style.opacity = Math.min(1, p * 2.5);
      });
      brush.style.transform = `scaleX(${E.out(seg(lt, 0.8, 0.5))})`;
      const pb = seg(lt, 1.0, 0.35);
      badge.style.transform = `scale(${lerp(1.6, 1, E.out(pb))})`;
      badge.style.opacity = pb;
      const pe = seg(lt, 1.25, 0.5);
      ept.style.transform = `translateY(${(1 - E.out(pe)) * 30}px)`;
      ept.style.opacity = pe;
    },
  };
}

function buildEnd(spec, idx) {
  const root = shotBase();
  const sc = makeScene(root, { set: "night" }, idx);
  const ui = el("div", "ui", root);
  const next = EP.next;
  ui.innerHTML = `<div class="layer" style="background:radial-gradient(ellipse at 50% 80%, hsla(${HUE},80%,45%,.5), transparent 60%)"></div>`
    + kinChars("つづく", "tz dela", "position:absolute;left:0;right:0;top:430px;text-align:center;font-size:170px;line-height:1;color:#ffc53d;text-shadow:0 10px 0 #0c0d1f")
    + `<div class="dots dela" style="position:absolute;left:0;right:0;top:640px;text-align:center;font-size:60px;color:#ffc53d;letter-spacing:.3em">・・・</div>`
    + (next ? `<div class="nx" style="position:absolute;left:0;right:0;top:780px;text-align:center;font-size:40px;font-weight:700;color:#f4efe6"><span style="color:var(--mute);font-size:32px">次回</span><br>${esc(next)}</div>` : "");
  const chars = [...ui.querySelectorAll(".tz span")], dots = ui.querySelector(".dots"), nx = ui.querySelector(".nx");
  root.style.display = "none";
  const dur = 3.5;
  return {
    root, dur, cues: [{ t: 0.25, snd: "bell" }],
    update(lt) {
      applyCam(sc, { cam: "out" }, lt, dur, [0, 0]);
      chars.forEach((c, i) => {
        const p = seg(lt, 0.25 + i * 0.16, 0.22);
        c.style.transform = `scale(${lerp(2.2, 1, E.out(p))}) rotate(${(1 - p) * -12}deg)`;
        c.style.opacity = Math.min(1, p * 3);
      });
      dots.style.opacity = E.out(seg(lt, 0.9, 0.4));
      dots.style.transform = `translateX(${(1 - E.out(seg(lt, 0.9, 0.5))) * -60}px)`;
      if (nx) { const p = E.out(seg(lt, 1.3, 0.6)); nx.style.opacity = p; nx.style.transform = `translateY(${(1 - p) * 24}px)`; }
    },
  };
}

// ---------- Timeline ----------
window.boot = async function (slug, n) {
  EP = S.episodes[n - 1];
  EP.number = n;
  HUE = S.hue;
  STAGE = document.getElementById("stage");
  document.documentElement.style.setProperty("--key", `hsl(${HUE},85%,62%)`);
  document.documentElement.style.setProperty("--key-hi", `hsl(${HUE},95%,75%)`);
  el("style", "", document.head, `.em{color:hsl(${HUE},85%,${50}%);font-weight:900}.caption .em,.kin .em{color:hsl(${HUE},95%,75%)}`);
  const defs = `<svg width="0" height="0" style="position:absolute"><defs>
    <linearGradient id="figfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2042"/><stop offset="1" stop-color="#0a0b1a"/></linearGradient>
    <pattern id="figdots" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="5.5" cy="5.5" r="2.6" fill="hsl(${HUE},70%,70%)"/></pattern>
    <linearGradient id="figmaskg" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>
    <mask id="figmask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#figmaskg)"/></mask>
    <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="soft2"><feGaussianBlur stdDeviation="20"/></filter>
    <filter id="sepia"><feColorMatrix type="matrix" values=".5 .5 .2 0 0  .4 .45 .15 0 0  .3 .3 .1 0 0  0 0 0 1 0"/></filter>
  </defs></svg>`;
  // Build once to collect every glyph, load the fonts for those glyphs, then build again.
  const build = () => {
    STAGE.innerHTML = defs;
    GUTTER = null;
    SHOTS = [];
    const list = [...EP.hook.map((s) => ({ ...s, cam: s.cam || "push" })), { t: "title" }, ...EP.shots, { t: "end" }];
    let t = 0;
    list.forEach((spec, i) => {
      const fn = { title: buildTitle, end: buildEnd, page: buildPage }[spec.t] || buildPanel;
      const sh = fn(spec, i);
      sh.root.style.zIndex = i + 1;
      Object.assign(sh, { spec, start: t, i, dir: i % 2 ? -1 : 1 });
      SHOTS.push(sh);
      t += sh.dur;
    });
    TOTAL = t;
    GUTTER = el("div", "", STAGE);
    GUTTER.style.cssText = "position:absolute;width:24px;height:2000px;background:#f4efe6;border-left:5px solid #0c0d1f;border-right:5px solid #0c0d1f;z-index:999;display:none";
    FLASH = el("div", "layer", STAGE);
    FLASH.style.cssText += ";background:#fff;z-index:1000;opacity:0";
    el("div", "layer", STAGE).style.cssText += ";z-index:998;background:radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(5,6,18,.35) 100%)";
  };
  build();
  const text = STAGE.textContent + S.title + EP.title + "第話つづく次回・「」0123456789";
  await Promise.all(["400 40px 'Dela Gothic One'", "500 40px 'Zen Kaku Gothic New'", "700 40px 'Zen Kaku Gothic New'", "900 40px 'Zen Kaku Gothic New'"].map((f) => document.fonts.load(f, text)));
  await document.fonts.ready;
  build();
  CUES = [];
  SHOTS.forEach((sh, i) => {
    if (i > 0 && !["hard", "flash"].includes(sh.spec.cut) && sh.spec.t !== "end") CUES.push({ t: sh.start, snd: "whoosh" });
    for (const c of sh.cues || []) CUES.push({ t: sh.start + c.t, snd: c.snd });
  });
  const thumbShot = SHOTS.find((s) => s.spec.thumb) || SHOTS[0];
  window.info = {
    title: EP.title, number: n, durationSec: TOTAL, shotTimes: SHOTS.map((s) => +(s.start + s.dur - 0.5).toFixed(2)), shots: SHOTS.map((s) => `${s.spec.t || s.spec.set}@${s.start.toFixed(1)}+${s.dur.toFixed(1)}`).join(" "), count: S.episodes.length, slug,
    // The thumbnail is the cold open: it teases and does not spoil the cliffhanger.
    thumb: thumbShot.start + (typeof thumbShot.spec.thumb === "number" ? thumbShot.spec.thumb : 1.6),
    fontsOk: ["400 40px 'Dela Gothic One'", "700 40px 'Zen Kaku Gothic New'"].every((f) => document.fonts.check(f, S.title)),
  };
  window.ready = true;
};

window.renderAt = function (t) {
  let wipe = null, flash = 0;
  SHOTS.forEach((sh, i) => {
    const next = SHOTS[i + 1];
    const lt = t - sh.start;
    const until = next ? sh.dur + (["hard", "flash"].includes(next.spec.cut) ? 0 : TR) : sh.dur + 1;
    const vis = lt >= 0 && lt < until;
    sh.root.style.display = vis ? "block" : "none";
    if (!vis) return;
    sh.update(lt);
    if (i > 0 && !["hard", "flash"].includes(sh.spec.cut) && lt < TR) {
      // Diagonal panel cut. The new shot slides in behind a paper gutter.
      const p = E.inOut(lt / TR), k = 0.21, m = k * H / 2 + 40;
      const xc = sh.dir > 0 ? lerp(W + m, -m, p) : lerp(-m, W + m, p);
      const x0 = xc + k * H / 2, x1 = xc - k * H / 2;
      sh.root.style.clipPath = sh.dir > 0 ? `polygon(${x0}px 0,${W + 60}px 0,${W + 60}px ${H}px,${x1}px ${H}px)` : `polygon(-60px 0,${x0}px 0,${x1}px ${H}px,-60px ${H}px)`;
      wipe = xc;
    } else sh.root.style.clipPath = "none";
    if (sh.spec.cut === "flash" && lt < 0.3) flash = 1 - lt / 0.3;
  });
  GUTTER.style.display = wipe == null ? "none" : "block";
  if (wipe != null) GUTTER.style.transform = `translate(${wipe - 12}px,${H / 2 - 1000}px) rotate(${Math.atan(0.21) * 180 / Math.PI}deg)`;
  FLASH.style.opacity = flash;
};

// ---------- Audio: a quiet pad, soft keys and a few transition sounds ----------
window.renderAudio = async function () {
  const sr = 48000, len = Math.ceil(TOTAL * sr);
  const ctx = new OfflineAudioContext(2, len, sr);
  const R = ART.rng(S.hue * 7 + EP.number);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 3;
  // A high-pass keeps the bed light; loudness normalization would otherwise lift the lows.
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 70; hp.Q.value = 0.7;
  master.connect(hp).connect(comp).connect(ctx.destination);
  // Reverb from decaying noise.
  const ir = ctx.createBuffer(2, sr * 3, sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  const rev = ctx.createConvolver(); rev.buffer = ir;
  const revOut = ctx.createGain(); revOut.gain.value = 0.5;
  rev.connect(revOut).connect(master);
  const noise = ctx.createBuffer(1, sr * 2, sr);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const env = (g, t0, a, hold, r, peak) => {
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.setValueAtTime(peak, t0 + a + hold); g.gain.linearRampToValueAtTime(0, t0 + a + hold + r);
  };
  const M = S.music;
  // Pad.
  const padF = ctx.createBiquadFilter(); padF.type = "lowpass"; padF.frequency.value = M.cutoff || 900; padF.Q.value = 0.4;
  const padG = ctx.createGain(); padG.gain.value = 1;
  padF.connect(padG); padG.connect(master); padG.connect(rev);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoG = ctx.createGain(); lfoG.gain.value = (M.cutoff || 900) * 0.3;
  lfo.connect(lfoG).connect(padF.frequency); lfo.start(0);
  for (let t0 = 0, i = 0; t0 < TOTAL; t0 += M.bar, i++) {
    const ch = M.chords[i % M.chords.length];
    ch.forEach((m, j) => {
      // One sine for the root (two would beat), two detuned triangles for the others.
      for (const det of j === 0 ? [0] : [-7, 7]) {
        const o = ctx.createOscillator(); o.type = j === 0 ? "sine" : "triangle";
        o.frequency.value = hz(m + (j === 0 ? 12 : 0)); o.detune.value = det;
        const g = ctx.createGain(); env(g, t0, 1.6, M.bar - 1.2, 2.4, (j === 0 ? 0.02 : 0.03));
        const pan = ctx.createStereoPanner(); pan.pan.value = det > 0 ? 0.35 : -0.35;
        o.connect(g).connect(pan).connect(padF); o.start(t0); o.stop(t0 + M.bar + 4.5);
      }
    });
    // Soft keys: a few notes of the chord, an octave up.
    const notes = M.keys || 3;
    for (let k = 0; k < notes; k++) {
      const tk = t0 + 0.4 + (k * M.bar) / notes + R() * 0.25;
      if (tk > TOTAL - 1) continue;
      const m = ch[1 + Math.floor(R() * (ch.length - 1))] + 12;
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = hz(m);
      const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = hz(m) * 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, tk); g.gain.linearRampToValueAtTime(0.05, tk + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, tk + 2.4);
      const g2 = ctx.createGain(); g2.gain.value = 0.18;
      const pan = ctx.createStereoPanner(); pan.pan.value = R() * 0.8 - 0.4;
      o.connect(g); o2.connect(g2).connect(g); g.connect(pan); pan.connect(master); pan.connect(rev);
      o.start(tk); o2.start(tk); o.stop(tk + 2.6); o2.stop(tk + 2.6);
    }
  }
  // Room texture: rain for the cafe, a low hum of the city for the others.
  if (M.texture) {
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = M.texture === "rain" ? "bandpass" : "lowpass"; f.frequency.value = M.texture === "rain" ? 2600 : 380; f.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.value = M.texture === "rain" ? 0.035 : 0.05;
    src.connect(f).connect(g).connect(master); src.start(0);
  }
  const noiseHit = (t0, type, f0, f1, d, peak, q = 1) => {
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + d * 0.45); g.gain.linearRampToValueAtTime(0, t0 + d);
    src.connect(f).connect(g); g.connect(master); g.connect(rev); src.start(t0, R()); src.stop(t0 + d + 0.05);
  };
  const tone = (t0, f, d, peak, type = "sine", toRev = true) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t0 + d);
    o.connect(g); g.connect(master); if (toRev) g.connect(rev); o.start(t0); o.stop(t0 + d + 0.05);
    return o;
  };
  const bell = (t0, m, peak) => { tone(t0, hz(m), 2.6, peak); tone(t0, hz(m) * 2.76, 1.2, peak * 0.25); tone(t0, hz(m) * 5.4, 0.6, peak * 0.1); };
  const root = M.chords[0][0] + 24;
  for (const c of CUES) {
    const t0 = c.t;
    if (t0 >= TOTAL - 0.1) continue;
    switch (c.snd) {
      case "whoosh": noiseHit(t0 - 0.05, "bandpass", 500, 2600, 0.42, 0.07, 0.8); break;
      case "swish": noiseHit(t0, "bandpass", 900, 3200, 0.3, 0.04, 1); break;
      case "thump": { const o = tone(t0, 130, 0.7, 0.3, "sine", false); o.frequency.exponentialRampToValueAtTime(65, t0 + 0.5); noiseHit(t0, "lowpass", 900, 200, 0.25, 0.08); break; }
      case "chime": [0, 7, 12, 16].forEach((d, i) => bell(t0 + i * 0.11, root + d, 0.06)); break;
      case "bell": [12, 7, 4, 0].forEach((d, i) => bell(t0 + i * 0.16, root + d, 0.07)); break;
      case "cafebell": [0, 0.13, 0.31].forEach((d, i) => bell(t0 + d, 96 - i * 2, 0.045)); break;
      case "door": [0, 0.45].forEach((d, i) => bell(t0 + d, i ? 76 : 80, 0.06)); break;
      case "knock": [0, 0.22, 0.44].forEach((d) => { const o = tone(t0 + d, 160, 0.12, 0.3, "sine", false); o.frequency.exponentialRampToValueAtTime(90, t0 + d + 0.1); noiseHit(t0 + d, "lowpass", 1200, 300, 0.06, 0.12); }); break;
      case "beep": tone(t0, 1320, 0.16, 0.04, "sine", false); break;
      case "heart": [0, 0.28].forEach((d) => { const o = tone(t0 + d, 110, 0.25, 0.3, "sine", false); o.frequency.exponentialRampToValueAtTime(70, t0 + d + 0.2); }); break;
      case "sting": [0, 1, 6].forEach((d) => tone(t0, hz(root - 12 + d), 1.8, 0.03, "triangle")); break;
    }
  }
  const buf = await ctx.startRendering();
  // 16-bit PCM WAV, as base64.
  const L = buf.getChannelData(0), Rt = buf.getChannelData(1), n = buf.length;
  const ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true);
    v.setInt16(46 + i * 4, clamp(Rt[i], -1, 1) * 32767, true);
  }
  const bytes = new Uint8Array(ab);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
