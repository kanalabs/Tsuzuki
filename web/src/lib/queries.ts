import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import { episodes, milestones, outbox, pledges, purchases, series, tiers, votes, watchProgress } from "./db/schema";

export type SeriesRow = typeof series.$inferSelect;

/** Pledges that count toward the total: saved (active) before the deadline, charged after it. */
// A failed charge does not count: the public total is money we collected or will collect.
const COUNTED = ["active", "charged"] as const;

export async function fundingTotals(seriesIds: string[]) {
  if (seriesIds.length === 0) return new Map<string, { raisedYen: number; backers: number }>();
  const rows = await db
    .select({
      seriesId: pledges.seriesId,
      raisedYen: sql<number>`coalesce(sum(${pledges.amountYen}), 0)::int`,
      backers: sql<number>`count(*)::int`,
    })
    .from(pledges)
    .where(and(inArray(pledges.seriesId, seriesIds), inArray(pledges.status, [...COUNTED])))
    .groupBy(pledges.seriesId);
  return new Map(rows.map((r) => [r.seriesId, { raisedYen: r.raisedYen, backers: r.backers }]));
}

export async function listSeries() {
  const rows = await db
    .select({
      s: series,
      // Paid purchases in the last 30 days: the ranking metric.
      // The outer column is written out in full: drizzle renders ${series.id} as a bare "id" here,
      // which the subquery would read as its own id.
      sales: sql<number>`(select count(*)::int from ${purchases} p where p.series_id = "series"."id"
        and p.status = 'paid' and p.paid_at > now() - interval '30 days')`,
      // Still of the first episode. Posters use it when the series has real footage.
      cover: sql<string | null>`(select e.thumbnail_url from ${episodes} e where e.series_id = "series"."id" order by e.number limit 1)`,
    })
    .from(series)
    .where(sql`${series.status} <> 'draft'`)
    .orderBy(asc(series.deadline));
  const totals = await fundingTotals(rows.map((r) => r.s.id));
  return rows.map(({ s, sales, cover }) => ({ ...s, sales, cover, ...(totals.get(s.id) ?? { raisedYen: 0, backers: 0 }) }));
}
export type CatalogItem = Awaited<ReturnType<typeof listSeries>>[number];

export async function getSeries(slug: string) {
  const s = await db.query.series.findFirst({ where: eq(series.slug, slug) });
  if (!s || s.status === "draft") return null;
  const [tierRows, epRows, msRows, totals] = await Promise.all([
    db.select().from(tiers).where(eq(tiers.seriesId, s.id)).orderBy(asc(tiers.sort)),
    db
      .select({ number: episodes.number, title: episodes.title, titleEn: episodes.titleEn, durationSec: episodes.durationSec, thumbnailUrl: episodes.thumbnailUrl })
      .from(episodes)
      .where(eq(episodes.seriesId, s.id))
      .orderBy(asc(episodes.number)),
    db.select().from(milestones).where(eq(milestones.seriesId, s.id)),
    fundingTotals([s.id]),
  ]);
  return {
    ...s,
    ...(totals.get(s.id) ?? { raisedYen: 0, backers: 0 }),
    tiers: tierRows,
    episodes: epRows,
    milestones: msRows,
  };
}
export type SeriesDetail = NonNullable<Awaited<ReturnType<typeof getSeries>>>;

/** Everything a user can watch or do in one series. */
export async function access(userId: string | null, s: { id: string }) {
  if (!userId) return { pass: false, episodes: new Set<number>(), pledge: null, backer: false, vote: null };
  const [paid, pledgeRows, voteRow] = await Promise.all([
    db
      .select({ kind: purchases.kind, ep: purchases.episodeNumber })
      .from(purchases)
      .where(and(eq(purchases.userId, userId), eq(purchases.seriesId, s.id), eq(purchases.status, "paid"))),
    db
      .select({ p: pledges, tier: tiers })
      .from(pledges)
      .innerJoin(tiers, eq(tiers.id, pledges.tierId))
      .where(and(eq(pledges.userId, userId), eq(pledges.seriesId, s.id))),
    db.select({ option: votes.option }).from(votes).where(and(eq(votes.userId, userId), eq(votes.seriesId, s.id))),
  ]);
  const pledge = pledgeRows[0] ?? null;
  const backer = pledge?.p.status === "charged";
  return {
    pass: paid.some((p) => p.kind === "pass") || (backer && pledge.tier.includesPass),
    episodes: new Set(paid.filter((p) => p.kind === "episode").map((p) => p.ep!)),
    pledge: pledge && { ...pledge.p, tierName: pledge.tier.name, tierNameEn: pledge.tier.nameEn },
    backer,
    vote: voteRow[0]?.option ?? null,
  };
}
export type Access = Awaited<ReturnType<typeof access>>;

export const canWatch = (s: { freeEpisodes: number }, a: Access, ep: number) =>
  ep <= s.freeEpisodes || a.pass || a.episodes.has(ep);

/** Paid episodes the viewer does not own yet. The saving of 全話まとめ買い is measured against these only. */
export const unownedPaid = (s: { freeEpisodes: number; episodeCount: number }, a: Access) =>
  a.pass ? 0 : s.episodeCount - s.freeEpisodes - [...a.episodes].filter((n) => n > s.freeEpisodes).length;

export async function pollTally(seriesId: string, optionCount: number) {
  const rows = await db
    .select({ option: votes.option, n: sql<number>`count(*)::int` })
    .from(votes)
    .where(eq(votes.seriesId, seriesId))
    .groupBy(votes.option);
  const tally = Array<number>(optionCount).fill(0);
  for (const r of rows) tally[r.option] = r.n;
  return tally;
}

export async function continueWatching(userId: string) {
  return db
    .select({
      slug: series.slug,
      title: series.title,
      titleEn: series.titleEn,
      posterHue: series.posterHue,
      cover: sql<string | null>`(select e.thumbnail_url from ${episodes} e where e.series_id = "series"."id" order by e.number limit 1)`,
      ep: watchProgress.episodeNumber,
      episodeCount: series.episodeCount,
    })
    .from(watchProgress)
    .innerJoin(series, eq(series.id, watchProgress.seriesId))
    .where(eq(watchProgress.userId, userId))
    .orderBy(desc(watchProgress.updatedAt))
    .limit(6);
}

/** Rows in the record list. The counts above it cover all records. */
export const RECORD_LIST = 20;

/** The public revenue record of one series. It holds no personal data. */
export async function revenueRecord(seriesId: string) {
  const [paid, records, byStatus] = await Promise.all([
    db
      .select({
        kind: purchases.kind,
        n: sql<number>`count(*)::int`,
        yen: sql<number>`coalesce(sum(${purchases.amountYen}), 0)::int`,
      })
      .from(purchases)
      .where(and(eq(purchases.seriesId, seriesId), eq(purchases.status, "paid")))
      .groupBy(purchases.kind),
    db
      .select({
        id: outbox.id,
        payload: outbox.payload,
        status: outbox.status,
        txHash: outbox.txHash,
        createdAt: outbox.createdAt,
      })
      .from(outbox)
      .where(eq(outbox.seriesId, seriesId))
      .orderBy(desc(outbox.id))
      .limit(RECORD_LIST),
    db
      .select({ status: outbox.status, n: sql<number>`count(*)::int` })
      .from(outbox)
      .where(eq(outbox.seriesId, seriesId))
      .groupBy(outbox.status),
  ]).then(([paid, records, byStatus]) => [paid, records, byStatus] as const);
  const count = (st: string) => byStatus.find((r) => r.status === st)?.n ?? 0;
  return { paid, records, counts: { all: byStatus.reduce((a, r) => a + r.n, 0), done: count("done") } };
}
