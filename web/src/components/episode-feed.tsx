"use client";

import { ChevronLeft, Loader2, Lock, ListVideo, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { saveProgress } from "@/app/actions";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BACK, Poster } from "./brand";
import { PayPanel, type PayProps } from "./pay-panel";

type Episode = { number: number; title: string; src: string | null; thumbnail: string | null };

export type FeedProps = Omit<PayProps, "ep" | "passOnly" | "returnPath"> & {
  title: string;
  posterTitle: string;
  hue: number;
  startEp: number;
  episodes: Episode[];
};

/**
 * Full-screen vertical feed of one series. Swipe or scroll to the next
 * episode, as in other short-drama apps. Locked episodes show the paywall in
 * place, so the viewer never leaves the story to pay.
 */
export function EpisodeFeed(p: FeedProps) {
  const t = getDict(p.lang);
  const feed = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(p.startEp);
  const [muted, setMuted] = useState(false);
  const [menu, setMenu] = useState(false);
  const [ended, setEnded] = useState(false);

  const scrollTo = useCallback((n: number, smooth = true) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    feed.current?.querySelector(`[data-ep="${n}"]`)?.scrollIntoView({ behavior: smooth && !still ? "smooth" : "instant" });
  }, []);

  useEffect(() => scrollTo(p.startEp, false), [p.startEp, scrollTo]);

  // The episode that fills most of the screen is the active one.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            setActive(Number((e.target as HTMLElement).dataset.ep));
            // A new episode on screen closes the "last episode" overlay.
            setEnded(false);
          }
      },
      { root: feed.current, threshold: 0.6 },
    );
    feed.current?.querySelectorAll("[data-ep]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const activeEp = p.episodes.find((e) => e.number === active);
  useEffect(() => {
    // Shareable URL for the current episode, without a navigation.
    window.history.replaceState(null, "", `/${p.lang}/s/${p.slug}/${active}`);
    if (p.loggedIn && activeEp?.src) void saveProgress(p.slug, active);
  }, [active, activeEp?.src, p.lang, p.slug, p.loggedIn]);

  return (
    <div className="relative h-dvh bg-abyss">
      {/* Top bar: first in the DOM, so Tab reaches it before the episode. Inside the video column on large screens. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex max-w-full items-center sm:w-[calc(100dvh*9/16)] justify-between gap-2 bg-gradient-to-b from-black/60 to-transparent p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link href={`/${p.lang}/s/${p.slug}`} transitionTypes={BACK} aria-label={t.common.back} className="pointer-events-auto grid size-10 place-items-center rounded-full bg-black/40 backdrop-blur hover:bg-black/60">
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <p className="flex min-w-0 gap-2 truncate px-2 text-sm font-semibold">
          <span className="truncate">{p.title}</span>
          <span className="shrink-0 text-paper/70">{t.player.episode(active)}</span>
        </p>
        <span className="flex gap-2">
          {activeEp?.src && (
            <button
              onClick={() => setMuted(!muted)}
              aria-label={muted ? t.player.soundOn : t.player.soundOff}
              className="pointer-events-auto grid size-10 place-items-center rounded-full bg-black/40 backdrop-blur hover:bg-black/60"
            >
              {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
            </button>
          )}
          <button
            onClick={() => setMenu(true)}
            aria-label={t.player.episodesMenu}
            className="pointer-events-auto grid size-10 place-items-center rounded-full bg-black/40 backdrop-blur hover:bg-black/60"
          >
            <ListVideo className="size-5" aria-hidden />
          </button>
        </span>
      </div>

      <div ref={feed} className="no-scrollbar h-dvh snap-y snap-mandatory overflow-y-scroll overscroll-none">
        {p.episodes.map((e) => (
          <section
            key={e.number}
            data-ep={e.number}
            aria-label={t.player.episode(e.number)}
            // Only the episode on screen takes focus, so Tab never scrolls the feed to another episode.
            inert={e.number !== active}
            // Chrome shows the start episode at the first paint, before the scroll effect runs.
            className={cn("relative h-dvh snap-start snap-always", e.number === p.startEp && "[scroll-initial-target:nearest]")}
          >
            <div className="relative mx-auto h-full max-w-full overflow-hidden bg-black sm:aspect-[9/16]">
              {/* A purchase turns the paywall into the video in place: crossfade between the two. */}
              <ViewTransition key={e.src ? "open" : "locked"} enter="swap" exit="swap" default="none">
              <div className="absolute inset-0">
              {e.src ? (
                Math.abs(e.number - active) <= 1 ? (
                  <EpisodeVideo
                    lang={p.lang}
                    src={e.src}
                    poster={e.thumbnail}
                    active={e.number === active}
                    muted={muted}
                    setMuted={setMuted}
                    onEnded={() => (e.number < p.episodes.length ? scrollTo(e.number + 1) : setEnded(true))}
                  />
                ) : (
                  <Still e={e} p={p} />
                )
              ) : (
                <>
                  <Still e={e} p={p} blur />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-abyss via-abyss/80 to-abyss/10 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
                    <span className="mb-4 grid size-12 place-items-center rounded-full bg-paper/10 backdrop-blur">
                      <Lock className="size-5" aria-hidden />
                    </span>
                    <p className="text-sm font-bold text-watch">
                      {t.player.episode(e.number)}
                      <span className="ml-2 font-medium text-paper/80">{e.title}</span>
                    </p>
                    <p className="mb-6 mt-1 font-display text-2xl leading-snug">{t.player.locked}</p>
                    <PayPanel {...p} ep={e.number} returnPath={`/${p.lang}/s/${p.slug}/${e.number}`} />
                  </div>
                </>
              )}
              </div>
              </ViewTransition>
              {e.src && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-16">
                  <p className="text-sm font-bold">{p.title}</p>
                  <p className="mt-0.5 flex gap-2 text-xs text-paper/80">
                    <span>{t.player.episode(e.number)}</span>
                    <span>{e.title}</span>
                  </p>
                </div>
              )}
              {ended && e.number === active && (
                // A click on the overlay outside its controls closes it.
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-abyss/80 p-8 text-center backdrop-blur-sm"
                  onClick={(ev) => !(ev.target as Element).closest("a, button") && setEnded(false)}
                >
                  <p className="font-display text-xl">{t.player.ended}</p>
                  <button
                    onClick={() => {
                      setEnded(false);
                      const v = feed.current?.querySelector<HTMLVideoElement>(`[data-ep="${e.number}"] video`);
                      if (v) {
                        v.currentTime = 0;
                        void v.play().catch(() => {});
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-watch px-5 py-2 text-sm font-bold text-watch-ink"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    {t.player.replay}
                  </button>
                  <Link href={`/${p.lang}/s/${p.slug}`} transitionTypes={BACK} className="rounded-full border border-paper/30 px-5 py-2 text-sm hover:bg-paper/10">
                    {t.player.backToSeries}
                  </Link>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>

      {muted && activeEp?.src && (
        <button
          onClick={() => setMuted(false)}
          className="absolute left-1/2 top-16 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs font-semibold backdrop-blur"
        >
          <VolumeX className="size-4" aria-hidden />
          {t.player.tapForSound}
        </button>
      )}

      <Drawer open={menu} onOpenChange={setMenu}>
        <DrawerContent className="border-line bg-surface sm:mx-auto sm:max-w-md">
          <DrawerHeader>
            <DrawerTitle>{t.player.episodesMenu}</DrawerTitle>
          </DrawerHeader>
          <ol className="max-h-[60dvh] overflow-y-auto px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {p.episodes.map((e) => (
              <li key={e.number}>
                <button
                  onClick={() => {
                    setMenu(false);
                    scrollTo(e.number, false);
                  }}
                  aria-current={e.number === active ? "true" : undefined}
                  className={cn("flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-paper/5", e.number === active && "bg-paper/10")}
                >
                  <span className="relative aspect-[9/16] w-10 shrink-0 overflow-hidden rounded bg-raised">
                    {e.thumbnail && <Image src={e.thumbnail} alt="" fill sizes="40px" className={cn("object-cover", !e.src && "opacity-50")} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-xs font-bold", e.number === active ? "text-watch" : "text-mute")}>{t.player.episode(e.number)}</span>
                    <span className="block truncate text-sm">{e.title}</span>
                  </span>
                  {e.src ? (
                    <Play className={cn("size-4", e.number === active ? "fill-watch text-watch" : "text-mute")} aria-hidden />
                  ) : (
                    <>
                      <Lock className="size-4 text-mute" aria-hidden />
                      <span className="sr-only">{t.player.lockedShort}</span>
                    </>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

/** Still image of an episode, or the poster when the episode has none. */
function Still({ e, p, blur = false }: { e: Episode; p: FeedProps; blur?: boolean }) {
  return e.thumbnail ? (
    <Image src={e.thumbnail} alt="" fill priority={e.number === p.startEp} sizes="(min-width: 640px) 480px, 100vw" className={cn("object-cover", blur && "scale-110 blur-md")} />
  ) : (
    <Poster title={p.posterTitle} hue={p.hue} seed={p.slug} size="lg" className="h-full w-full rounded-none" />
  );
}

function EpisodeVideo({
  lang,
  src,
  poster,
  active,
  muted,
  setMuted,
  onEnded,
}: {
  lang: FeedProps["lang"];
  src: string;
  poster: string | null;
  active: boolean;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  onEnded: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  // Player state: loading until the first frame, then playing/paused; "waiting" while it buffers.
  const [buffering, setBuffering] = useState(true);
  const [failed, setFailed] = useState(false);
  // Retry count: a retry sets up the source again (a new hls.js instance too) and plays.
  const [attempt, setAttempt] = useState(0);
  const t = getDict(lang);

  // HLS: Safari plays it natively. Other browsers load hls.js on demand.
  useEffect(() => {
    const v = ref.current!;
    if (!src.includes(".m3u8") || v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = src;
      return;
    }
    let hls: import("hls.js").default | undefined;
    void import("hls.js").then(({ default: Hls }) => {
      hls = new Hls();
      // hls.js errors do not reach the <video> onError, so show the retry state here.
      hls.on(Hls.Events.ERROR, (_, d) => d.fatal && setFailed(true));
      hls.loadSource(src);
      hls.attachMedia(v);
    });
    return () => hls?.destroy();
  }, [src, attempt]);

  useEffect(() => {
    const v = ref.current!;
    v.muted = muted;
    if (!active) {
      v.pause();
      return;
    }
    v.play().catch(() => {
      // The browser blocks autoplay with sound. Play muted and offer "tap for sound".
      v.muted = true;
      setMuted(true);
      void v.play().catch(() => setPaused(true));
    });
  }, [active, muted, setMuted, attempt]);

  return (
    <>
      <video
        ref={ref}
        playsInline
        poster={poster ?? undefined}
        preload={active ? "auto" : "metadata"}
        className="h-full w-full bg-black object-cover"
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onError={() => setFailed(true)}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        onEnded={onEnded}
      />
      {/* A real button over the video, so keyboard users can also play and pause. */}
      <button
        aria-label={paused ? t.player.play : t.player.pause}
        className="absolute inset-0 focus-visible:-outline-offset-4"
        onClick={() => {
          const v = ref.current!;
          if (v.paused) void v.play().catch(() => setPaused(true));
          else v.pause();
        }}
      />
      {failed ? (
        <div className="absolute inset-0 grid place-items-center bg-abyss/80 p-8 text-center" role="alert">
          <div>
            <p className="text-sm">{t.common.error}</p>
            <button
              onClick={() => {
                setFailed(false);
                setBuffering(true);
                setAttempt((n) => n + 1);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-paper/10 px-4 py-2 text-sm hover:bg-paper/20"
            >
              <RotateCw className="size-4" aria-hidden />
              {t.common.retry}
            </button>
          </div>
        </div>
      ) : (
        buffering &&
        active && (
          <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" role="status">
            <Loader2 className="size-9 animate-spin text-paper/80" aria-hidden />
          </span>
        )
      )}
      {paused && active && !buffering && !failed && (
        <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/50 backdrop-blur">
          <Play className="size-7 fill-paper" aria-hidden />
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-paper/20">
        <div className="h-full bg-watch" style={{ width: `${progress * 100}%` }} />
      </div>
    </>
  );
}
