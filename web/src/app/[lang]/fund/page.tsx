import { CircleSlash, Clapperboard, HandHeart, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { connection } from "next/server";
import { Chip, Container, Empty, FORWARD, Poster, Reveal, Section, Shell, Skeleton } from "@/components/brand";
import { FundCard } from "@/components/fund-card";
import { getDict, type Lang } from "@/lib/i18n";
import { listSeries } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/[lang]/fund">): Promise<Metadata> {
  return { title: getDict((await params).lang as Lang).fund.title };
}

export default async function FundPage() {
  const lang = (await rootLang()) as Lang;
  const t = getDict(lang);
  return (
    <Shell lang={lang}>
      <header className="relative isolate overflow-hidden border-b border-line/50">
        <div className="absolute inset-0 -z-20 bg-gradient-to-br from-fund/15 via-transparent to-transparent" />
        <Container className="py-10 sm:py-14">
          <HandHeart className="size-8 text-fund" aria-hidden />
          <h1 className="mt-3 font-display text-3xl sm:text-4xl">{t.fund.title}</h1>
          <p className="mt-3 flex max-w-2xl gap-2 text-sm leading-relaxed text-mute sm:text-base">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
            {t.fund.body}
          </p>
        </Container>
      </header>
      <Reveal fallback={<FundSkeleton />}>
        <Campaigns lang={lang} />
      </Reveal>
    </Shell>
  );
}

async function Campaigns({ lang }: { lang: Lang }) {
  await connection();
  const t = getDict(lang);
  const all = await listSeries();
  const now = new Date().getTime(); // Request time: this component renders once per request.
  const open = all.filter((s) => s.status === "funding").sort((a, b) => +a.deadline - +b.deadline);
  const production = all.filter((s) => s.status === "production");
  const failed = all.filter((s) => s.status === "failed");
  const name = (s: (typeof all)[number]) => (lang === "en" && s.titleEn ? s.titleEn : s.title);

  return (
    <Container>
      <Section title={t.fund.open} icon={HandHeart}>
        {open.length === 0 ? (
          <Empty icon={HandHeart} title={t.fund.none} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {open.map((s) => (
              <FundCard key={s.id} s={s} lang={lang} now={now} className="w-auto sm:w-auto" />
            ))}
          </div>
        )}
      </Section>

      {production.length > 0 && (
        <Section title={t.fund.production} icon={Clapperboard} className="mt-14">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
            {production.map((s) => (
              <Link transitionTypes={FORWARD} key={s.id} href={`/${lang}/s/${s.slug}`} className="group">
                <Poster title={s.title} hue={s.posterHue} seed={s.slug} size="sm" className="transition group-hover:brightness-110" />
                <p className="mt-2 truncate text-sm font-medium">{name(s)}</p>
                <Chip icon={Clapperboard} className="mt-1">
                  {t.fund.production}
                </Chip>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {failed.length > 0 && (
        <Section title={t.fund.closed} icon={CircleSlash} className="mt-14">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
            {failed.map((s) => (
              <Link transitionTypes={FORWARD} key={s.id} href={`/${lang}/s/${s.slug}`}>
                <Poster title={s.title} hue={s.posterHue} seed={s.slug} size="sm" className="opacity-50 grayscale" />
                <p className="mt-2 truncate text-sm text-mute">{name(s)}</p>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </Container>
  );
}

function FundSkeleton() {
  return (
    <Container className="mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-36 bg-surface" />
      ))}
    </Container>
  );
}
