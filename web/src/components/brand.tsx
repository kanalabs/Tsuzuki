import { Check, ChevronRight, Circle, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, type ReactNode, Suspense, ViewTransition } from "react";
import type { Split } from "@/lib/db/schema";
import { percent, yen } from "@/lib/format";
import { getDict, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { LangLink, LangLinkView, NavLinks, NavLinksView, TabBar, TabBarView } from "./nav";

/* ------------------------------------------------------------------ */
/* Key art                                                            */
/* ------------------------------------------------------------------ */

/** Stable small number from a string, so each series keeps its own art. */
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Generated key art for a series until it has a real key visual: a color
 * field, one graphic motif, and soft shading (screentone with `tone`). `seed` picks the motif,
 * so a row of posters does not look the same.
 */
export function Art({
  hue,
  seed,
  dot = 6,
  tone = false,
  className,
  children,
}: {
  hue: number;
  seed: string;
  dot?: number;
  /** Screentone shading. Only for large backgrounds (billboard, backdrops); cards stay clean. */
  tone?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const v = hash(seed) % 4;
  const h2 = (hue + 28 + (hash(seed) % 24)) % 360;
  const motif = [
    // 0: a low sun
    <span key="m" className="absolute left-[12%] top-[38%] aspect-square w-[78%] rounded-full" style={{ background: `hsl(${hue} 70% 72% / 0.9)` }} />,
    // 1: a diagonal beam
    <span key="m" className="absolute -left-1/4 top-[18%] h-[34%] w-[160%] -rotate-[24deg]" style={{ background: `hsl(${hue} 65% 68% / 0.55)` }} />,
    // 2: a small moon and a horizon
    <span key="m">
      <span className="absolute left-[14%] top-[14%] aspect-square w-[30%] rounded-full" style={{ background: `hsl(${hue} 70% 80% / 0.9)` }} />
      <span className="absolute inset-x-0 bottom-0 h-[38%]" style={{ background: `hsl(${h2} 55% 14%)` }} />
    </span>,
    // 3: a lit doorway
    <span key="m" className="absolute bottom-0 left-[16%] h-[62%] w-[34%] rounded-t-full" style={{ background: `hsl(${hue} 70% 70% / 0.85)` }} />,
  ][v];

  return (
    <div
      className={cn("relative isolate overflow-hidden", className)}
      style={{
        // Muted, deep colors: a row of posters must not shout. The billboard adds screentone on top.
        background: `linear-gradient(165deg, hsl(${hue} 52% 42%), hsl(${h2} 45% 22%) 62%, hsl(${h2} 45% 10%))`,
      }}
    >
      {motif}
      {tone ? (
        <div
          className="ht-shade"
          style={{ "--ht-dot": `${dot}px`, "--ht-angle": `${[200, 160, 180, 215][v]}deg`, "--ht-from": "18%", "--ht-to": "125%" } as CSSProperties}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-abyss/10 to-abyss/70" />
      )}
      {children}
    </div>
  );
}

const POSTER_DOT = { sm: 4, md: 5, lg: 7 } as const;

/**
 * Vertical poster: key art plus the title in 縦書き, sized to fit any length.
 * With `image` (a still from the series), the still replaces the generated art.
 */
export function Poster({
  title,
  hue,
  seed,
  image,
  caption,
  size = "md",
  className,
  children,
}: {
  title: string;
  hue: number;
  seed: string;
  image?: string | null;
  /** Horizontal line at the bottom, for example the English title on English pages. */
  caption?: string | null;
  size?: keyof typeof POSTER_DOT;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Art hue={hue} seed={seed} dot={POSTER_DOT[size]} className={cn("aspect-[3/4] rounded-[var(--radius-card)] [container-type:size]", className)}>
      {image && (
        <>
          {/* A large poster is the main image of its page, so it loads at once. */}
          <Image
            src={image}
            alt=""
            fill
            sizes={{ sm: "140px", md: "200px", lg: "360px" }[size]}
            loading={size === "lg" ? "eager" : undefined}
            className="object-cover"
          />
          {/* Scrim under the vertical title, so it never sits on text inside the still. */}
          <span className="absolute inset-y-0 right-0 w-3/5 bg-gradient-to-l from-abyss from-45% via-abyss/80 via-70% to-transparent" />
        </>
      )}
      <span
        className="tate absolute right-[9%] top-[7%] font-brand leading-none text-paper [text-shadow:0_2px_12px_rgb(12_13_31/0.55)]"
        style={{ fontSize: `min(${Math.floor(78 / Math.max(title.length, 3))}cqh, 21cqw)` }}
      >
        {title}
      </span>
      {caption && (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-abyss/90 to-transparent px-[7%] pb-[6%] pt-[25%] text-[max(11px,8cqw)] font-bold leading-tight text-paper">
          <span className="line-clamp-2">{caption}</span>
        </span>
      )}
      {children}
    </Art>
  );
}

/** Quiet halftone texture for a background area. */
export function Tone({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cn("ht-light", className)} style={style} />;
}

/* ------------------------------------------------------------------ */
/* Layout                                                             */
/* ------------------------------------------------------------------ */

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1320px] px-4 sm:px-8", className)}>{children}</div>;
}

export function Shell({ lang, children, overlay = false }: { lang: Lang; children: ReactNode; overlay?: boolean }) {
  const t = getDict(lang);
  return (
    <>
      <header
        style={{ viewTransitionName: "site-header" }}
        className={cn(
          "inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)]",
          overlay ? "absolute bg-gradient-to-b from-abyss/80 to-transparent" : "sticky border-b border-line/50 bg-night/85 backdrop-blur-md",
        )}
      >
        <Container className="flex h-16 items-center gap-8">
          <Link href={`/${lang}`} className="flex items-center gap-2" aria-label={t.brand}>
            <span className="font-brand text-2xl leading-none text-watch">続き</span>
            <span className="hidden text-sm font-medium text-mute sm:inline">Tsuzuki</span>
          </Link>
          <Suspense fallback={<NavLinksView lang={lang} labels={t.nav} />}>
            <NavLinks lang={lang} labels={t.nav} />
          </Suspense>
        </Container>
      </header>
      <main className="min-h-dvh pb-28 sm:pb-20">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer lang={lang} />
      <Suspense fallback={<TabBarView lang={lang} labels={t.nav} />}>
        <TabBar lang={lang} labels={t.nav} />
      </Suspense>
    </>
  );
}

const NAV_MOTION = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };

/**
 * Slides the page in the direction of the navigation. Links into a series
 * carry `transitionTypes={FORWARD}`, links out of it `BACK`; other links swap
 * the page without motion.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={NAV_MOTION} exit={NAV_MOTION} default="none">
      {children}
    </ViewTransition>
  );
}
export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];

/** Suspense whose skeleton fades out and whose content rises in when the data arrives. */
export function Reveal({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="hide" default="none">
          {fallback}
        </ViewTransition>
      }
    >
      <ViewTransition enter="reveal" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  );
}

function Footer({ lang }: { lang: Lang }) {
  const t = getDict(lang);
  return (
    <footer className="hidden border-t border-line/50 bg-[url(/tone/footer.svg)] bg-bottom bg-repeat-x pb-16 pt-10 text-sm text-mute sm:block">
      <Container className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <span className="font-brand text-lg text-paper">続き</span>
          <span>{t.tagline}</span>
        </div>
        <nav className="flex gap-6">
          <Link href={`/${lang}/legal`} className="hover:text-paper">
            {t.legal.link}
          </Link>
          {/* The link keeps the current page. Without the URL (fallback), it goes to the other language's home. */}
          <Suspense fallback={<LangLinkView lang={lang} />}>
            <LangLink lang={lang} />
          </Suspense>
        </nav>
      </Container>
    </footer>
  );
}

/** A titled horizontal row of cards, as in streaming apps. */
export function Rail({
  title,
  icon: Icon,
  href,
  more,
  children,
  className,
}: {
  title: string;
  icon?: LucideIcon;
  href?: string;
  more?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mt-10 sm:mt-12", className)}>
      <Container className="mb-3 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
          {Icon && <Icon className="size-5 text-mute" aria-hidden />}
          {title}
        </h2>
        {href && more && (
          <Link href={href} className="flex items-center text-sm text-mute hover:text-paper">
            {more}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </Container>
      {/* overflow-y-hidden: a row scrolls sideways only, and the wheel scrolls the page. */}
      {/* Snap is on the scroll container: proximity, so a short scroll is not pulled back. */}
      <div className="no-scrollbar snap-x snap-proximity overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth scroll-px-[max(1rem,calc((100vw-1320px)/2+1rem))] sm:scroll-px-[max(2rem,calc((100vw-1320px)/2+2rem))]">
        {/* Left edge lines up with Container; the row can scroll past the right edge. */}
        <div className="flex w-max gap-3 py-1.5 px-[max(1rem,calc((100vw-1320px)/2+1rem))] sm:gap-4 sm:px-[max(2rem,calc((100vw-1320px)/2+2rem))]">
          {children}
        </div>
      </div>
    </section>
  );
}

function SectionTitle({ children, icon: Icon, action }: { children: ReactNode; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        {Icon && <Icon className="size-5 text-mute" aria-hidden />}
        {children}
      </h2>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small parts                                                        */
/* ------------------------------------------------------------------ */

/** Icon and text, for facts such as episode count or days left. */
export function Chip({ icon: Icon, children, tone = "default", className }: { icon?: LucideIcon; children: ReactNode; tone?: "default" | "watch" | "fund" | "ok"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "default" && "bg-paper/10 text-paper/90",
        tone === "watch" && "bg-watch text-watch-ink",
        tone === "fund" && "bg-fund/15 text-fund",
        tone === "ok" && "bg-ok/15 text-ok",
        className,
      )}
    >
      {Icon && <Icon className="size-3.5" aria-hidden />}
      {children}
    </span>
  );
}

/**
 * Progress bar. With `label` it is a named progressbar. Without `label` it is
 * hidden from screen readers: use that only when the page shows the value as text.
 */
export function Meter({ value, max, label, tone = "fund", className }: { value: number; max: number; label?: string; tone?: "fund" | "watch" | "ok"; className?: string }) {
  const p = percent(value, max);
  const a11y = label ? { role: "progressbar", "aria-label": label, "aria-valuenow": p, "aria-valuemin": 0, "aria-valuemax": 100 } : { "aria-hidden": true };
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-paper/10", className)} {...a11y}>
      <div className={cn("h-full rounded-full", { fund: "bg-fund", watch: "bg-watch", ok: "bg-ok" }[tone])} style={{ width: `${Math.min(100, p)}%` }} />
    </div>
  );
}

const ROLE_COLOR: Record<Split["role"], string> = {
  producer: "var(--watch)",
  writer: "var(--fund)",
  cast: "var(--ok)",
  platform: "#8b93ff",
};

export function SplitBar({ splits, lang, amounts }: { splits: Split[]; lang: Lang; amounts?: number[] }) {
  const t = getDict(lang);
  return (
    <div>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {splits.map((s) => (
          <div key={s.role} style={{ width: `${s.bps / 100}%`, background: ROLE_COLOR[s.role] }} />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        {splits.map((s, i) => (
          <li key={s.role} className="flex items-start gap-2">
            <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: ROLE_COLOR[s.role] }} />
            <span>
              <span className="block text-sm text-mute">{t.roles[s.role]}</span>
              <span className="block font-bold">{amounts ? yen(amounts[i]) : `${s.bps / 100}%`}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const MILESTONES = ["funded", "filming_started", "filming_finished", "episodes_released"] as const;

export function Milestones({ done, lang }: { done: { milestone: (typeof MILESTONES)[number]; at: Date }[]; lang: Lang }) {
  const t = getDict(lang);
  return (
    <ol className="grid gap-3 sm:grid-cols-4">
      {MILESTONES.map((m) => {
        const d = done.find((x) => x.milestone === m);
        return (
          <li key={m} className={cn("flex items-center gap-3 rounded-xl border p-3", d ? "border-ok/40 bg-ok/5" : "border-line/70")}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", d ? "bg-ok text-abyss" : "border border-line text-mute")}>
              {d ? <Check className="size-4" aria-hidden /> : <Circle className="size-2.5" aria-hidden />}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-sm font-medium", !d && "text-mute")}>{t.milestone[m]}</span>
              {d && (
                <span className="block text-xs text-mute">
                  {d.at.toLocaleDateString(lang === "ja" ? "ja-JP" : "en-GB", { timeZone: "Asia/Tokyo", month: "short", day: "numeric" })}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      <Icon className="size-7 text-mute" aria-hidden />
      <p className="font-medium">{title}</p>
      {children}
    </div>
  );
}

export { Skeleton } from "./ui/skeleton";

/** A titled block of a page. */
export function Section({ title, icon, action, className, children }: { title: string; icon?: LucideIcon; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("mt-10", className)}>
      {title && (
        <SectionTitle icon={icon} action={action}>
          {title}
        </SectionTitle>
      )}
      {children}
    </section>
  );
}
