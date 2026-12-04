/**
 * Render the demo episodes from the scene engine.
 *   pnpm media:episodes                         all series
 *   pnpm media:episodes kissaten-tantei         one series
 *   pnpm media:episodes kissaten-tantei 3       one episode
 *   pnpm media:episodes kissaten-tantei 3 --stills 2,10.5,30   PNG stills only (fast check; "auto" = one per shot)
 *   pnpm media:episodes --thumbs                thumbnails only
 * Env: PAGES (parallel pages, default 4), FFMPEG (path to ffmpeg).
 * Output (git-ignored): public/media/<slug>/ep-<n>.mp4 and .jpg, public/media/manifest.json.
 */
import { chromium, type Browser } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const FPS = 30;
const ROOT = __dirname;
const OUT = path.join(ROOT, "../public/media");
const FFMPEG = process.env.FFMPEG || (process.platform === "darwin" ? "/opt/homebrew/bin/ffmpeg" : "ffmpeg");
const PAGES = Number(process.env.PAGES) || 4;
const ALL = ["kissaten-tantei", "shinya-konbini", "oshi-no-rinjin"];

const args = process.argv.slice(2);
const stillsArg = args.includes("--stills") ? args[args.indexOf("--stills") + 1] : null;
// "auto" takes one still near the end of each shot.
const stillsAt = stillsArg ? (stillsArg === "auto" ? [] : stillsArg.split(",").map(Number)) : null;
const pos = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--stills");
const slugs = pos[0] ? [pos[0]] : ALL;
const onlyEp = pos[1] ? Number(pos[1]) : null;
for (const s of slugs) if (!ALL.includes(s)) throw new Error(`unknown series: ${s}`);

type Info = { title: string; number: number; durationSec: number; count: number; thumb: number; fontsOk: boolean; shots: string; shotTimes: number[] };
// What engine.html puts on window.
type Engine = { ready?: boolean; info: Info; renderAt(t: number): void; renderAudio(): Promise<string> };

async function open(browser: Browser, slug: string, ep: number) {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error(`[${slug} ${ep}] page error:`, e.message));
  const url = pathToFileURL(path.join(ROOT, "engine.html")).href + `?series=${slug}&ep=${ep}`;
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as Engine).ready === true, null, { timeout: 60_000 });
  const info: Info = await page.evaluate(() => (window as unknown as Engine).info);
  if (!info.fontsOk) throw new Error(`${slug} ${ep}: web fonts did not load`);
  return { page, info };
}

function run(cmd: string, argv: string[], input?: (stdin: NodeJS.WritableStream) => Promise<void>) {
  const p = spawn(cmd, argv, { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise<void>((ok, fail) => p.on("close", (c) => (c === 0 ? ok() : fail(new Error(`${cmd} exited ${c}`)))));
  return (input ? input(p.stdin) : Promise.resolve()).then(() => { p.stdin.end(); return done; });
}

async function renderEpisode(browser: Browser, slug: string, ep: number) {
  const t0 = Date.now();
  const { page, info } = await open(browser, slug, ep);
  const dir = path.join(OUT, slug);
  await mkdir(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const shot = async (t: number, format: "jpeg" | "png" = "jpeg") => {
    await page.evaluate((x) => (window as unknown as Engine).renderAt(x), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format, quality: format === "jpeg" ? 94 : undefined, optimizeForSpeed: true });
    return Buffer.from(data, "base64");
  };

  if (stillsAt) {
    console.log(`${slug} ${ep} 「${info.title}」 ${info.durationSec.toFixed(1)}s: ${info.shots}`);
    const sdir = path.join(tmpdir(), "tsuzuki-stills");
    await mkdir(sdir, { recursive: true });
    for (const t of stillsArg === "auto" ? info.shotTimes : stillsAt) {
      const f = path.join(sdir, `${slug}-${ep}-${t}.png`);
      await writeFile(f, await shot(t, "png"));
      console.log(f);
    }
    await page.close();
    return { number: ep, title: info.title, durationSec: info.durationSec };
  }

  if (args.includes("--thumbs")) {
    await writeFile(path.join(dir, `ep-${ep}.jpg`), await shot(info.thumb));
    await page.close();
    return { number: ep, title: info.title, durationSec: Math.round(info.durationSec * 10) / 10 };
  }

  // Audio first: render in the page, then normalize loudness in the encode.
  const wav = path.join(tmpdir(), `tsuzuki-${slug}-${ep}.wav`);
  await writeFile(wav, Buffer.from(await page.evaluate(() => (window as unknown as Engine).renderAudio()), "base64"));

  const frames = Math.round(info.durationSec * FPS);
  const out = path.join(dir, `ep-${ep}.mp4`);
  await run(FFMPEG, [
    "-y", "-loglevel", "error",
    "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
    "-i", wav,
    "-map", "0:v", "-map", "1:a",
    "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-tune", "animation", "-r", String(FPS),
    "-af", "loudnorm=I=-18:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart", "-shortest", out,
  ], async (stdin) => {
    for (let f = 0; f < frames; f++) {
      const buf = await shot(f / FPS);
      if (!stdin.write(buf)) await new Promise((r) => stdin.once("drain", r));
    }
  });
  await writeFile(path.join(dir, `ep-${ep}.jpg`), await shot(info.thumb));
  await page.close();
  await rm(wav, { force: true });
  console.log(`${slug} ep-${ep} 「${info.title}」 ${info.durationSec.toFixed(1)}s, ${frames} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  return { number: ep, title: info.title, durationSec: Math.round(info.durationSec * 10) / 10 };
}

async function main() {
  const started = Date.now();
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    // List the jobs. Each series script knows its episode count.
    const jobs: { slug: string; ep: number }[] = [];
    for (const slug of slugs) {
      const { page, info } = await open(browser, slug, 1);
      await page.close();
      for (let ep = 1; ep <= info.count; ep++) if (!onlyEp || ep === onlyEp) jobs.push({ slug, ep });
    }
    const results: Record<string, { number: number; title: string; durationSec: number }[]> = {};
    const queue = [...jobs];
    await Promise.all(Array.from({ length: Math.min(PAGES, jobs.length) }, async () => {
      for (let j = queue.shift(); j; j = queue.shift()) (results[j.slug] ??= []).push(await renderEpisode(browser, j.slug, j.ep));
    }));
    if (!stillsAt) {
      // Merge into the manifest, so one series or one episode does not drop the others.
      const file = path.join(OUT, "manifest.json");
      const manifest: Record<string, { episodes: { number: number; title: string; durationSec: number }[] }> =
        JSON.parse(await readFile(file, "utf8").catch(() => "{}"));
      for (const [slug, eps] of Object.entries(results)) {
        const byNum = new Map((manifest[slug]?.episodes ?? []).map((e) => [e.number, e]));
        for (const e of eps) byNum.set(e.number, e);
        manifest[slug] = { episodes: [...byNum.values()].sort((a, b) => a.number - b.number) };
      }
      await writeFile(file, JSON.stringify(manifest, null, 2) + "\n");
    }
    console.log(`done: ${jobs.length} episode(s) in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
