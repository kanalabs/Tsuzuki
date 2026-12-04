import { desc, eq, sql } from "drizzle-orm";
import { HandHeart, Receipt, Settings, Ticket, Tv } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { AccountActions } from "@/components/account-actions";
import { Chip, Container, Empty, Poster, Reveal, Section, Shell, Skeleton } from "@/components/brand";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { pledges, purchases, series, tiers } from "@/lib/db/schema";
import { yen } from "@/lib/format";
import { formatDate, getDict, type Lang } from "@/lib/i18n";
import { isAdmin, requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function MePage({ params }: PageProps<"/[lang]/me">) {
  const lang = (await params).lang as Lang;
  return (
    <Shell lang={lang}>
      <Reveal fallback={<MeSkeleton />}>
        <Me lang={lang} />
      </Reveal>
    </Shell>
  );
}

type PledgeStatus = "pending" | "active" | "charged" | "charge_failed" | "released";

/** Pink while the pledge is open, green when it is charged, red when the charge failed. */
const STATUS_TONE: Record<PledgeStatus, { tone?: "fund" | "ok"; className?: string }> = {
  pending: {},
  active: { tone: "fund" },
  charged: { tone: "ok" },
  charge_failed: { className: "bg-danger/15 text-danger" },
  released: { className: "text-mute" },
};

const list = "divide-y divide-line/70 overflow-hidden rounded-2xl border border-line/70 bg-surface";

async function Me({ lang }: { lang: Lang }) {
  await connection();
  const t = getDict(lang);
  const user = await requireUser(lang, `/${lang}/me`);

  const [myPledges, myPurchases] = await Promise.all([
    db
      .select({
        slug: series.slug,
        title: series.title,
        titleEn: series.titleEn,
        seriesStatus: series.status,
        hue: series.posterHue,
        tier: tiers.name,
        tierEn: tiers.nameEn,
        amountYen: pledges.amountYen,
        status: pledges.status,
        // Backer number: the order of this pledge among the charged pledges of the series.
        backerNo: sql<number | null>`case when ${pledges.status} = 'charged' then (
          select count(*)::int from ${pledges} p2
          where p2.series_id = ${pledges.seriesId} and p2.status = 'charged' and p2.created_at <= ${pledges.createdAt}
        ) end`,
      })
      .from(pledges)
      .innerJoin(series, eq(series.id, pledges.seriesId))
      .innerJoin(tiers, eq(tiers.id, pledges.tierId))
      .where(eq(pledges.userId, user.id))
      .orderBy(desc(pledges.createdAt)),
    db
      .select({ title: series.title, titleEn: series.titleEn, kind: purchases.kind, ep: purchases.episodeNumber, amountYen: purchases.amountYen, paidAt: purchases.paidAt, status: purchases.status })
      .from(purchases)
      .innerJoin(series, eq(series.id, purchases.seriesId))
      .where(eq(purchases.userId, user.id))
      .orderBy(desc(purchases.createdAt))
      .limit(50),
  ]);
  const badges = myPledges.filter((p) => p.backerNo);
  const paid = myPurchases.filter((p) => p.status === "paid" || p.status === "refunded");
  const display = user.name || user.email.split("@")[0];

  return (
    <Container className="max-w-3xl pt-8">
      <header className="flex items-center gap-4 rounded-2xl border border-line/70 bg-gradient-to-br from-watch/10 via-surface to-surface p-5 sm:p-6">
        <Avatar className="size-16 after:border-watch/40 sm:size-20">
          <AvatarFallback className="bg-watch font-display text-2xl text-watch-ink sm:text-3xl">{display.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl sm:text-2xl">{display}</h1>
          <p className="mt-1 truncate text-sm text-mute">{user.email}</p>
          {badges.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-2">
              <Chip icon={Ticket} tone="fund">
                {t.me.badges} {badges.length}
              </Chip>
            </p>
          )}
        </div>
      </header>

      <Section title={t.me.badges} icon={Ticket}>
        {badges.length === 0 ? (
          <Empty icon={Ticket} title={t.me.none}>
            <p className="max-w-xs text-sm text-mute">{t.me.badgesHint}</p>
            <Button asChild variant="fund" size="lg" className="mt-1 rounded-full px-4">
              <Link href={`/${lang}/fund`}>{t.home.fundMore}</Link>
            </Button>
          </Empty>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {badges.map((b) => (
              <li key={b.slug}>
                <Link
                  href={`/${lang}/s/${b.slug}`}
                  className="group relative flex overflow-hidden rounded-xl bg-gradient-to-br from-fund to-[#ff5c7c] text-fund-ink transition hover:brightness-105"
                >
                  <Poster title={b.title} hue={b.hue} seed={b.slug} size="sm" className="w-20 shrink-0 rounded-none" />
                  {/* Perforation: two punched notches and a dashed tear line. */}
                  <span aria-hidden className="absolute -top-2 left-[74px] size-4 rounded-full bg-night" />
                  <span aria-hidden className="absolute -bottom-2 left-[74px] size-4 rounded-full bg-night" />
                  <div className="flex min-w-0 flex-1 flex-col justify-center border-l-2 border-dashed border-fund-ink/25 py-3 pl-4 pr-3">
                    <span className="text-xs font-bold opacity-75">{t.me.badges}</span>
                    <span className="mt-0.5 font-display text-xl leading-tight">{t.me.badge(b.backerNo!)}</span>
                    <span className="mt-1 truncate text-sm font-medium">{(lang === "en" && b.titleEn ? b.titleEn : b.title)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t.me.pledges} icon={HandHeart}>
        {myPledges.length === 0 ? (
          <Empty icon={HandHeart} title={t.me.none}>
            <Button asChild variant="fund" size="lg" className="mt-1 rounded-full px-4">
              <Link href={`/${lang}/fund`}>{t.home.fundMore}</Link>
            </Button>
          </Empty>
        ) : (
          <ul className={list}>
            {myPledges.map((p) => (
              <li key={p.slug}>
                <Link href={`/${lang}/s/${p.slug}/back`} className="flex items-center gap-3 p-3 transition-colors hover:bg-raised/50 focus-visible:-outline-offset-2 sm:p-4">
                  <Poster title={p.title} hue={p.hue} seed={p.slug} size="sm" className="w-11 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{(lang === "en" && p.titleEn ? p.titleEn : p.title)}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mute">
                      <span>{lang === "en" && p.tierEn ? p.tierEn : p.tier}</span>
                      <Chip tone={STATUS_TONE[p.status].tone} className={cn("py-0.5", STATUS_TONE[p.status].className)}>
                        {p.status === "released" && p.seriesStatus !== "failed" ? t.back.status.cancelled : t.back.status[p.status]}
                      </Chip>
                    </span>
                    {p.status === "charge_failed" && <span className="mt-1 block text-xs leading-relaxed text-mute">{t.back.chargeFailed}</span>}
                  </span>
                  <span className="shrink-0 font-bold tabular-nums">{yen(p.amountYen)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t.me.purchases} icon={Receipt}>
        {paid.length === 0 ? (
          <Empty icon={Tv} title={t.me.none}>
            <p className="max-w-xs text-sm text-mute">{t.me.purchasesHint}</p>
            <Button asChild size="lg" className="mt-1 rounded-full px-4">
              <Link href={`/${lang}`}>{t.me.browse}</Link>
            </Button>
          </Empty>
        ) : (
          <ul className={list}>
            {paid.map((p, i) => (
              <li key={i} className="flex items-center gap-3 p-3 text-sm sm:p-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{(lang === "en" && p.titleEn ? p.titleEn : p.title)}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mute">
                    <span className={p.kind === "pass" ? "font-medium text-watch" : undefined}>{p.kind === "pass" ? t.me.kind.pass : t.me.kind.episode(p.ep!)}</span>
                    {p.paidAt && <span>{formatDate(p.paidAt, lang)}</span>}
                    {p.status === "refunded" && <Chip className="py-0.5">{t.record.type.reversal}</Chip>}
                  </span>
                </span>
                <span className={cn("shrink-0 font-bold tabular-nums", p.status === "refunded" && "text-mute line-through")}>{yen(p.amountYen)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t.me.settings} icon={Settings}>
        <AccountActions lang={lang} admin={isAdmin(user)} />
      </Section>
    </Container>
  );
}

function MeSkeleton() {
  return (
    <Container className="max-w-3xl space-y-6 pt-8" aria-hidden>
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </Container>
  );
}
