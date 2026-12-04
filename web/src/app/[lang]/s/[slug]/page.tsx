import { and, eq } from "drizzle-orm";
import {
  CalendarClock,
  Check,
  Clapperboard,
  Clock,
  Film,
  Flag,
  HandHeart,
  Landmark,
  Lock,
  Play,
  ShieldCheck,
  Ticket,
  Users,
  Vote,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { lang as rootLang } from "next/root-params";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Art, Chip, Container, FORWARD, Meter, Milestones, Poster, Reveal, Section, Shell, Skeleton, SplitBar } from "@/components/brand";
import { PayPanel } from "@/components/pay-panel";
import { PollBox } from "@/components/poll-box";
import { ShareButton } from "@/components/share-button";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { watchProgress } from "@/lib/db/schema";
import { daysLeft, percent, yen } from "@/lib/format";
import { formatDate, getDict, type Lang } from "@/lib/i18n";
import { devPayments, savedCard, stripe, syncPaymentIntent } from "@/lib/payments";
import { type Access, access, canWatch, getSeries, pollTally, type SeriesDetail, unownedPaid } from "@/lib/queries";
import { getUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/s/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const s = await getSeries(slug);
  if (!s) return {};
  const title = lang === "en" && s.titleEn ? s.titleEn : s.title;
  const description = lang === "en" && s.loglineEn ? s.loglineEn : s.logline;
  return { title, description, openGraph: { title, description, type: "video.tv_show" } };
}

export default async function SeriesPage({ params, searchParams }: PageProps<"/[lang]/s/[slug]">) {
  return (
    <Shell lang={(await rootLang()) as Lang} overlay>
      <Reveal fallback={<SeriesSkeleton />}>
        <SeriesView params={params} searchParams={searchParams} />
      </Reveal>
    </Shell>
  );
}

const duration = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

async function SeriesView({ params, searchParams }: Pick<PageProps<"/[lang]/s/[slug]">, "params" | "searchParams">) {
  await connection();
  const { lang: l, slug } = await params;
  // Return from a payment method that redirects (3-D Secure) after 全話まとめ買い on this page.
  const { payment_intent } = await searchParams;
  if (typeof payment_intent === "string") {
    if (stripe) await syncPaymentIntent(payment_intent).catch(() => null);
    redirect(`/${l}/s/${slug}`);
  }
  const lang = l as Lang;
  const t = getDict(lang);
  const [s, user] = await Promise.all([getSeries(slug), getUser()]);
  if (!s) notFound();
  const [a, progress, card] = await Promise.all([
    access(user?.id ?? null, s),
    user
      ? db
          .select({ ep: watchProgress.episodeNumber })
          .from(watchProgress)
          .where(and(eq(watchProgress.userId, user.id), eq(watchProgress.seriesId, s.id)))
          .then((r) => r[0]?.ep ?? null)
      : null,
    user ? savedCard(user.id) : null,
  ]);
  const title = lang === "en" && s.titleEn ? s.titleEn : s.title;
  const logline = lang === "en" && s.loglineEn ? s.loglineEn : s.logline;
  const cover = s.episodes[0]?.thumbnailUrl ?? null;
  const pledged = !!a.pledge && a.pledge.status !== "released";
  const toBuy = unownedPaid(s, a);
  const fullPrice = toBuy * s.episodePriceYen;
  const avgSec = s.episodes.reduce((n, e) => n + e.durationSec, 0) / Math.max(1, s.episodes.length);

  return (
    <article>
      {/* Hero: key art behind, poster and title in front. */}
      <section className="relative isolate">
        <Art hue={s.posterHue} seed={s.slug} dot={8} tone className="absolute inset-x-0 top-0 -z-10 h-[420px] sm:h-[520px]">
          {cover && <Image src={cover} alt="" fill priority sizes="100vw" className="scale-110 object-cover opacity-60 blur-md" />}
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/60 to-night/10" />
        </Art>

        <Container className="grid grid-cols-[112px_1fr] items-end gap-x-5 gap-y-5 pt-24 sm:grid-cols-[240px_1fr] sm:gap-x-10 sm:pt-32">
          <Poster
            title={s.title}
            hue={s.posterHue}
            seed={s.slug}
            image={cover}
            size="lg"
            className="shadow-2xl shadow-abyss/60 sm:row-span-2 sm:self-start"
          />
          <div className="min-w-0 pb-1">
            <div className="flex flex-wrap gap-2">
              <Chip>{t.genre(s.genre)}</Chip>
              {s.status === "funding" && (
                <Chip icon={HandHeart} tone="fund">
                  {t.fund.open}
                </Chip>
              )}
              {s.status === "production" && <Chip icon={Clapperboard}>{t.fund.production}</Chip>}
            </div>
            <h1 className="mt-3 font-display text-[28px] leading-tight sm:text-5xl">{title}</h1>
            {lang === "ja" && s.titleEn && <p className="mt-1 text-sm text-mute">{s.titleEn}</p>}
          </div>

          <div className="col-span-2 sm:col-span-1 sm:col-start-2">
            <p className="max-w-2xl text-[15px] leading-relaxed text-paper/90">{logline}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Chip icon={Film}>{t.series.episodes(s.episodeCount)}</Chip>
              {s.episodes.length > 0 && <Chip icon={Clock}>{t.series.perEp(Math.max(1, Math.round(avgSec / 60)))}</Chip>}
              {s.status === "streaming" && <Chip>{t.home.freeEps(s.freeEpisodes)}</Chip>}
            </div>
            <div className="mt-6 flex gap-3">
              {s.status === "streaming" && (
                <Button asChild size="xl" className="flex-1 sm:flex-none">
                  <Link transitionTypes={FORWARD} href={`/${lang}/s/${s.slug}/${progress ?? 1}`}>
                    <Play className="fill-current" aria-hidden />
                    {progress ? t.series.resume(progress) : t.series.watchFirst}
                  </Link>
                </Button>
              )}
              {s.status === "funding" && (
                // The funding panel below has the same button on large screens.
                <Button asChild variant={pledged ? "glass" : "fund"} size="xl" className="flex-1 sm:flex-none lg:hidden">
                  <Link transitionTypes={FORWARD} href={`/${lang}/s/${s.slug}/back`}>
                    {pledged ? <Check aria-hidden /> : <HandHeart aria-hidden />}
                    {pledged ? t.series.backed : t.series.back}
                  </Link>
                </Button>
              )}
              <ShareButton title={title} label={t.series.share} copied={t.series.copied} error={t.common.error} />
            </div>
          </div>
        </Container>
      </section>

      <Container className="mt-12">
        {s.status === "streaming" && (
          <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
            <EpisodeList s={s} a={a} lang={lang} progress={progress} />
            <aside className="lg:sticky lg:top-24 lg:self-start">
              {a.pass ? (
                <div className="flex items-center gap-3 rounded-xl border border-ok/40 bg-ok/10 p-4 text-sm font-medium">
                  <Check className="size-5 text-ok" aria-hidden />
                  {t.series.havePass}
                </div>
              ) : (
                <div className="rounded-xl border border-watch/30 bg-surface p-5">
                  <p className="flex items-center gap-2 font-bold">
                    <Ticket className="size-5 text-watch" aria-hidden />
                    {t.series.passTitle}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-mute">{t.series.passBody(s.episodeCount - s.freeEpisodes)}</p>
                  <p className="mt-4 flex items-baseline gap-3">
                    <span className="font-display text-3xl">{yen(s.passPriceYen)}</span>
                    {/* Compare only with the episodes this viewer still has to buy. */}
                    {fullPrice > s.passPriceYen && <s className="text-sm text-mute">{yen(fullPrice)}</s>}
                  </p>
                  <div className="mt-4">
                    <PayPanel
                      lang={lang}
                      slug={s.slug}
                      ep={s.freeEpisodes + 1}
                      prices={{ episode: s.episodePriceYen, pass: s.passPriceYen }}
                      unownedPaid={toBuy}
                      loggedIn={!!user}
                      savedCard={card && { brand: card.brand, last4: card.last4 }}
                      devPayments={devPayments()}
                      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? null}
                      returnPath={`/${lang}/s/${s.slug}`}
                      passOnly
                    />
                  </div>
                  <p className="mt-4 border-t border-line/60 pt-3 text-xs text-mute">{t.series.perEpPrice(yen(s.episodePriceYen))}</p>
                </div>
              )}
            </aside>
          </div>
        )}

        {s.status === "funding" && <FundingBlock s={s} lang={lang} pledged={pledged} />}

        {s.status === "production" && (
          <Notice icon={Clapperboard} className="border-ok/40 bg-ok/10">
            {t.series.inProduction(yen(s.raisedYen), s.backers)}
          </Notice>
        )}
        {s.status === "failed" && <Notice icon={Flag}>{t.series.failed}</Notice>}

        {s.poll && a.backer && (
          <Section title={t.series.poll} icon={Vote} className="mt-14">
            <PollBox
              lang={lang}
              slug={s.slug}
              question={(lang === "en" && s.poll.questionEn) || s.poll.question}
              options={(lang === "en" && s.poll.optionsEn) || s.poll.options}
              tally={await pollTally(s.id, s.poll.options.length)}
              mine={a.vote}
            />
          </Section>
        )}

        <Section title={t.series.about} className="mt-14">
          <dl className="grid max-w-2xl grid-cols-[5rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-mute">{t.series.producer}</dt>
            <dd>{(lang === "en" && s.producerEn) || s.producer}</dd>
            <dt className="text-mute">{t.series.cast}</dt>
            <dd>{(lang === "en" && s.castEn) || s.cast}</dd>
          </dl>
        </Section>

        <Section
          title={t.series.split}
          icon={Landmark}
          className="mt-14"
          action={
            <Link href={`/${lang}/record/${s.slug}`} className="text-sm text-watch underline-offset-4 hover:underline">
              {t.series.record}
            </Link>
          }
        >
          <p className="mb-4 max-w-2xl text-sm leading-relaxed text-mute">{t.series.splitBody}</p>
          <SplitBar splits={s.splits} lang={lang} />
        </Section>

        <Section title={t.series.milestones} icon={Clapperboard} className="mt-14">
          <Milestones done={s.milestones} lang={lang} />
        </Section>
      </Container>
    </article>
  );
}

function EpisodeList({ s, a, lang, progress }: { s: SeriesDetail; a: Access; lang: Lang; progress: number | null }) {
  const t = getDict(lang);
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
        {t.series.episodesHeading}
        <span className="text-sm font-normal text-mute">{t.series.episodes(s.episodeCount)}</span>
      </h2>
      <ol className="divide-y divide-line/50">
        {s.episodes.map((e) => {
          const open = canWatch(s, a, e.number);
          const free = e.number <= s.freeEpisodes;
          const current = progress === e.number;
          return (
            <li key={e.number}>
              <Link transitionTypes={FORWARD}
                href={`/${lang}/s/${s.slug}/${e.number}`}
                className="group -mx-2 flex items-center gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-surface"
              >
                <span className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-md sm:w-16">
                  {e.thumbnailUrl ? (
                    <Image src={e.thumbnailUrl} alt="" fill sizes="64px" className={cn("object-cover", !open && "brightness-50")} />
                  ) : (
                    <Art hue={s.posterHue} seed={`${s.slug}-${e.number}`} dot={3} className={cn("absolute inset-0", !open && "brightness-50")} />
                  )}
                  <span className="absolute inset-0 grid place-items-center">
                    {open ? (
                      <Play className="size-5 fill-paper text-paper opacity-0 drop-shadow transition-opacity group-hover:opacity-100" aria-hidden />
                    ) : (
                      <Lock className="size-4 text-paper/90" aria-hidden />
                    )}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("flex items-center gap-2 text-xs font-bold", current ? "text-watch" : "text-mute")}>
                    {t.player.episode(e.number)}
                    {/* The episode the viewer stopped at. There is no per-episode time, so no progress bar. */}
                    {current && (
                      <Chip tone="watch" className="px-2 py-0.5 text-[11px]">
                        {t.series.resumeShort}
                      </Chip>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate font-medium">{(lang === "en" && e.titleEn) || e.title}</span>
                  <span className="mt-1 block text-xs text-mute">{duration(e.durationSec)}</span>
                </span>
                {free ? (
                  <Chip tone="ok">{t.series.free}</Chip>
                ) : open ? null : (
                  <span className="flex items-center gap-1 text-sm text-mute">
                    <Lock className="size-3.5" aria-hidden />
                    <span className="sr-only">{t.player.lockedShort}</span>
                    {yen(s.episodePriceYen)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function FundingBlock({ s, lang, pledged }: { s: SeriesDetail; lang: Lang; pledged: boolean }) {
  const t = getDict(lang);
  const p = percent(s.raisedYen, s.targetYen);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <section className="lg:order-2 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-fund/30 bg-surface p-5">
          <p className="text-sm text-mute">{t.funding.raised}</p>
          <p className="mt-1 font-display text-4xl">{yen(s.raisedYen)}</p>
          <p className="mt-1 text-sm text-mute">{t.funding.of(yen(s.targetYen))}</p>
          <Meter value={s.raisedYen} max={s.targetYen} tone={p >= 100 ? "ok" : "fund"} className="mt-4 h-2" />
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Stat icon={HandHeart} label={t.fund.reached} value={`${p}%`} className={p >= 100 ? "text-ok" : "text-fund"} />
            <Stat icon={Users} label={t.funding.backers} value={s.backers.toLocaleString()} />
            <Stat icon={CalendarClock} label={t.funding.daysLeft} value={t.funding.days(daysLeft(s.deadline, new Date()))} />
          </dl>
          <Button asChild variant={pledged ? "outline" : "fund"} size="xl" className="mt-5 hidden w-full lg:flex">
            <Link transitionTypes={FORWARD} href={`/${lang}/s/${s.slug}/back`}>
              {pledged ? <Check aria-hidden /> : <HandHeart aria-hidden />}
              {pledged ? t.series.backed : t.series.back}
            </Link>
          </Button>
          <p className="mt-4 flex gap-2 text-xs leading-relaxed text-mute">
            <ShieldCheck className="size-4 shrink-0 text-ok" aria-hidden />
            {t.funding.allOrNothing(yen(s.targetYen), formatDate(s.deadline, lang))}
          </p>
        </div>
      </section>

      <section className="lg:order-1">
        <h2 className="mb-4 text-lg font-bold">{t.series.tiers}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {s.tiers.map((tier) => (
            <li key={tier.id}>
              <Link transitionTypes={FORWARD}
                href={`/${lang}/s/${s.slug}/back?tier=${tier.id}`}
                className="flex h-full flex-col rounded-xl border border-line/70 bg-surface p-4 transition-colors hover:border-fund/60"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-bold">{lang === "en" && tier.nameEn ? tier.nameEn : tier.name}</span>
                  <span className="font-display text-xl">{yen(tier.amountYen)}</span>
                </span>
                <span className="mt-2 text-sm leading-relaxed text-mute">{lang === "en" && tier.perksEn ? tier.perksEn : tier.perks}</span>
                {tier.includesPass && (
                  <span className="mt-3">
                    <Chip icon={Ticket} tone="watch">
                      {t.series.tierPass}
                    </Chip>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value, className }: { icon: typeof Users; label: string; value: string; className?: string }) {
  return (
    <div className="flex flex-col-reverse rounded-lg bg-paper/5 px-2 py-3">
      <dt className="mt-0.5 text-[11px] text-mute">{label}</dt>
      <dd className={cn("flex items-center justify-center gap-1 text-lg font-bold", className)}>
        <Icon className="size-4" aria-hidden />
        {value}
      </dd>
    </div>
  );
}

function Notice({ icon: Icon, className, children }: { icon: typeof Users; className?: string; children: ReactNode }) {
  return (
    <p className={cn("flex items-start gap-3 rounded-xl border border-line p-4 text-sm leading-relaxed", className)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

/** Same shape as the page, so nothing jumps when the data arrives. */
function SeriesSkeleton() {
  return (
    <Container className="min-h-dvh pt-24 sm:pt-32" aria-hidden>
      <div className="grid grid-cols-[112px_1fr] items-end gap-5 sm:grid-cols-[240px_1fr] sm:gap-10">
        <Skeleton className="aspect-[3/4] bg-surface" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-20 bg-surface" />
          <Skeleton className="h-10 w-3/4 bg-surface" />
        </div>
      </div>
      <Skeleton className="mt-6 h-12 w-full max-w-xs rounded-full bg-surface" />
      <div className="mt-12 space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="aspect-[9/16] w-14 bg-surface" />
            <Skeleton className="h-5 w-48 bg-surface" />
          </div>
        ))}
      </div>
    </Container>
  );
}
