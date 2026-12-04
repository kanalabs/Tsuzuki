import { Clapperboard, Flame, HandHeart, Heart, Info, Play, Search, Sparkles, Trophy, Clock, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { connection } from "next/server";
import { type CSSProperties, type ReactNode } from "react";
import { Art, Chip, Container, FORWARD, Meter, Poster, Rail, Reveal, Shell, Tone } from "@/components/brand";
import { FundCard } from "@/components/fund-card";
import { Button } from "@/components/ui/button";
import { getDict, type Lang } from "@/lib/i18n";
import { type CatalogItem, continueWatching, listSeries } from "@/lib/queries";
import { getUser } from "@/lib/session";

const DAY = 86_400_000;
const ROMANCE = ["ラブストーリー", "ラブコメ", "青春"];
const THRILL = ["ミステリー", "サスペンス", "クライム", "ホラー"];

export default async function Home() {
  const lang = (await rootLang()) as Lang;
  return (
    <Shell lang={lang} overlay>
      <Reveal fallback={<HomeSkeleton />}>
        <Catalog lang={lang} />
      </Reveal>
    </Shell>
  );
}

const name = (lang: Lang, s: { title: string; titleEn: string | null }) => (lang === "en" && s.titleEn ? s.titleEn : s.title);

async function Catalog({ lang }: { lang: Lang }) {
  await connection();
  const t = getDict(lang);
  const [all, user] = await Promise.all([listSeries(), getUser()]);
  const progress = user ? await continueWatching(user.id) : [];
  const now = new Date().getTime(); // Request time: this component renders once per request.

  const streaming = all.filter((s) => s.status === "streaming");
  const ranked = [...streaming].sort((a, b) => b.sales - a.sales);
  const newest = [...streaming].sort((a, b) => +b.createdAt - +a.createdAt);
  const funding = all.filter((s) => s.status === "funding").sort((a, b) => +a.deadline - +b.deadline);
  const production = all.filter((s) => s.status === "production");
  // The billboard needs a real still: the best-selling series that has one.
  const featured = ranked.find((s) => s.cover) ?? ranked[0];
  const inGenres = (g: string[]) => newest.filter((s) => g.includes(s.genre));
  const isNew = (s: CatalogItem) => now - +s.createdAt < 14 * DAY;

  return (
    <>
      {featured ? (
        <Billboard s={featured} lang={lang} top={featured === ranked[0] && featured.sales > 0} />
      ) : (
        // Nothing streams yet: no billboard, but the funding and production rails still show.
        <Container className="pt-28">
          <p className="text-mute">{t.home.empty}</p>
        </Container>
      )}

      <div className={featured ? "relative z-10 -mt-10 sm:-mt-16" : undefined}>
        {progress.length > 0 && (
          <Rail title={t.home.continue} icon={Clock} className="mt-0 sm:mt-0">
            {progress.map((p) => (
              <Link transitionTypes={FORWARD} key={p.slug} href={`/${lang}/s/${p.slug}/${p.ep}`} className="group w-[124px] shrink-0 snap-start sm:w-[148px]">
                <Poster title={p.title} hue={p.posterHue} seed={p.slug} image={p.cover} size="sm" className="transition group-hover:brightness-110">
                  <span className="absolute inset-0 grid place-items-center opacity-0 transition group-hover:opacity-100">
                    <span className="grid size-11 place-items-center rounded-full bg-abyss/70 backdrop-blur">
                      <Play className="size-5 fill-paper" aria-hidden />
                    </span>
                  </span>
                </Poster>
                <Meter value={p.ep} max={p.episodeCount} label={t.home.progress(p.ep, p.episodeCount)} tone="watch" className="mt-2 h-1" />
                <p className="mt-1.5 truncate text-sm font-medium">{name(lang, p)}</p>
                <p className="text-xs text-mute">{t.series.resume(p.ep)}</p>
              </Link>
            ))}
          </Rail>
        )}

        {ranked.length > 0 && (
          <Rail title={t.home.ranking} icon={Trophy} className={progress.length ? undefined : "mt-0 sm:mt-0"}>
            {ranked.slice(0, 10).map((s, i) => (
              <Link transitionTypes={FORWARD} key={s.id} href={`/${lang}/s/${s.slug}`} className="group flex shrink-0 snap-start items-end" aria-label={`${i + 1}. ${name(lang, s)}`}>
                <span aria-hidden className="rank-num -mr-4 block text-[88px] leading-[0.74] sm:-mr-5 sm:text-[120px]">
                  {i + 1}
                </span>
                <Poster
                  title={s.title}
                  hue={s.posterHue}
                  seed={s.slug}
                  image={s.cover}
                  caption={lang === "en" ? s.titleEn : null}
                  size="sm"
                  className="w-[112px] transition group-hover:brightness-110 sm:w-[140px]"
                />
              </Link>
            ))}
          </Rail>
        )}

        {newest.length > 0 && (
          <Rail title={t.home.newest} icon={Sparkles}>
            {newest.map((s) => (
              <SeriesCard key={s.id} s={s} lang={lang} badge={isNew(s) ? <Chip tone="watch">{t.home.newBadge}</Chip> : null} />
            ))}
          </Rail>
        )}

        {funding.length > 0 && (
          <Rail title={t.home.funding} icon={HandHeart} href={`/${lang}/fund`} more={t.home.seeAll}>
            {funding.map((s) => (
              <FundCard key={s.id} s={s} lang={lang} now={now} />
            ))}
          </Rail>
        )}

        <GenreRail title={t.home.romance} icon={Heart} items={inGenres(ROMANCE)} lang={lang} />
        <GenreRail title={t.home.thrill} icon={Search} items={inGenres(THRILL)} lang={lang} />
        <GenreRail
          title={t.home.heart}
          icon={Flame}
          items={newest.filter((s) => !ROMANCE.includes(s.genre) && !THRILL.includes(s.genre))}
          lang={lang}
        />

        <FundBand lang={lang} />

        {production.length > 0 && (
          <Rail title={t.home.production} icon={Clapperboard}>
            {production.map((s) => (
              <SeriesCard key={s.id} s={s} lang={lang} badge={<Chip icon={Clapperboard}>{t.fund.production}</Chip>} />
            ))}
          </Rail>
        )}
      </div>
    </>
  );
}

/** The top-ranked series, full width, as in streaming apps. */
function Billboard({ s, lang, top }: { s: CatalogItem; lang: Lang; top: boolean }) {
  const t = getDict(lang);
  return (
    <section className="relative isolate h-[min(80svh,760px)] min-h-[520px] overflow-hidden">
      <Art hue={s.posterHue} seed={s.slug} dot={8} tone className="absolute inset-0">
        {s.cover && (
          <Image src={s.cover} alt="" fill priority sizes="100vw" className="object-cover object-[50%_30%] opacity-80 sm:object-[70%_30%]" />
        )}
      </Art>
      {/* Fade to the page at the bottom and behind the text on the left. */}
      <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
      <div className="absolute inset-0 hidden bg-gradient-to-r from-night/85 via-night/30 to-transparent sm:block" />

      <h1
        className="tate absolute right-[5%] top-20 font-brand text-[min(calc(62svh/var(--n)),16vw)] leading-[1.02] text-paper [text-shadow:0_4px_24px_rgb(12_13_31/0.6)] sm:right-[10%] sm:top-28 sm:text-[min(calc(60svh/var(--n)),9vw)]"
        style={{ "--n": Math.max(s.title.length, 4) } as CSSProperties}
      >
        {s.title}
      </h1>

      <Container className="absolute inset-x-0 bottom-16 sm:bottom-28">
        {/* On phones the text keeps clear of the vertical title on the right. */}
        <div className="max-w-[76%] sm:max-w-md">
          {/* Only when it is really #1: the billboard can show a lower-ranked series that has a still. */}
          {top && (
            <Chip icon={Trophy} tone="watch" className="mb-3">
              {t.home.top1}
            </Chip>
          )}
          {lang === "en" && s.titleEn && <p className="mb-3 font-display text-2xl sm:text-3xl">{s.titleEn}</p>}
          <p className="line-clamp-3 text-[15px] leading-relaxed text-paper/90 sm:text-base">
            {lang === "en" && s.loglineEn ? s.loglineEn : s.logline}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip>{t.genre(s.genre)}</Chip>
            <Chip>{t.series.episodes(s.episodeCount)}</Chip>
            <Chip>{t.home.freeEps(s.freeEpisodes)}</Chip>
          </div>
          <div className="mt-5 flex gap-3">
            <Button asChild variant="default" size="xl">
              <Link transitionTypes={FORWARD} href={`/${lang}/s/${s.slug}/1`}>
                <Play className="fill-current" aria-hidden />
                {t.home.play}
              </Link>
            </Button>
            {/* Icon only on phones: the row must stay clear of the vertical title. */}
            <Button asChild variant="glass" size="xl" className="max-sm:w-12 max-sm:px-0">
              <Link transitionTypes={FORWARD} href={`/${lang}/s/${s.slug}`} aria-label={t.home.details}>
                <Info aria-hidden />
                <span className="max-sm:hidden">{t.home.details}</span>
              </Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}

function SeriesCard({ s, lang, badge }: { s: CatalogItem; lang: Lang; badge?: ReactNode }) {
  const t = getDict(lang);
  return (
    <Link transitionTypes={FORWARD} href={`/${lang}/s/${s.slug}`} className="group w-[132px] shrink-0 snap-start sm:w-[168px]">
      <Poster title={s.title} hue={s.posterHue} seed={s.slug} image={s.cover} className="transition group-hover:brightness-110">
        {/* Bottom left: the vertical title owns the top right. */}
        {badge && <span className="absolute bottom-2 left-2">{badge}</span>}
      </Poster>
      <p className="mt-2 truncate text-sm font-medium">{name(lang, s)}</p>
      <p className="truncate text-xs text-mute">
        <span className="mr-2">{t.genre(s.genre)}</span>
        <span>{t.series.episodes(s.episodeCount)}</span>
      </p>
    </Link>
  );
}

function GenreRail({ title, icon, items, lang }: { title: string; icon: LucideIcon; items: CatalogItem[]; lang: Lang }) {
  if (items.length < 3) return null;
  return (
    <Rail title={title} icon={icon}>
      {items.map((s) => (
        <SeriesCard key={s.id} s={s} lang={lang} />
      ))}
    </Rail>
  );
}

/** One quiet invitation to the funding side of the product. */
function FundBand({ lang }: { lang: Lang }) {
  const t = getDict(lang);
  return (
    <Container className="mt-12 sm:mt-16">
      <div className="relative isolate overflow-hidden rounded-2xl border border-fund/25 bg-gradient-to-br from-fund/15 via-surface to-surface px-6 py-8 sm:px-10 sm:py-10">
        <Tone className="-z-10" style={{ "--ht-dot": "9px", "--ht-angle": "30deg", "--ht-opacity": "0.1" } as CSSProperties} />
        <HandHeart className="size-8 text-fund" aria-hidden />
        <h2 className="mt-3 max-w-xl text-balance font-display text-2xl leading-snug sm:text-3xl">{t.home.fundTitle}</h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-mute">{t.home.fundBody}</p>
        <Button asChild variant="fund" size="xl" className="mt-5">
          <Link href={`/${lang}/fund`}>{t.home.fundMore}</Link>
        </Button>
      </div>
    </Container>
  );
}

function HomeSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-[min(80svh,760px)] min-h-[520px] animate-pulse bg-surface" />
      <Container className="mt-8 flex gap-3 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="aspect-[3/4] w-[132px] shrink-0 animate-pulse rounded-[var(--radius-card)] bg-surface sm:w-[168px]" />
        ))}
      </Container>
    </div>
  );
}
