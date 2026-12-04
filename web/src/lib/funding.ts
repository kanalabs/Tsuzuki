import "server-only";
import { and, eq, gt, inArray, lte, sql } from "drizzle-orm";
import { db } from "./db";
import { episodes, milestones, pledges, series, user } from "./db/schema";
import { enqueue } from "./outbox";
import { devPayments, markPledgeCharged, markPledgeFailed, stripe } from "./payments";

export const PRODUCTION_MILESTONES = ["filming_started", "filming_finished", "episodes_released"] as const;

/** Queue the series registration onchain. Call it when a series opens for funding. */
export async function registerOnchain(s: { id: string; splits: (typeof series.$inferSelect)["splits"] }) {
  await enqueue(db, `register:${s.id}`, { type: "registerSeries", seriesId: s.id, splits: s.splits });
}

/**
 * Close each campaign whose deadline has passed. All-or-nothing: if the saved
 * pledges reach the target, charge them all; if not, charge nobody.
 *
 * Pledge states: pending (card check not done) → active (card saved) →
 * charged | charge_failed. Cancel or a failed campaign: → released.
 * After the deadline no pledge can change, except by this function and the
 * Stripe webhook.
 */
export async function settleDueCampaigns(now = new Date()) {
  const due = await db
    .select({ id: series.id })
    .from(series)
    .where(and(eq(series.status, "funding"), lte(series.deadline, now)));
  const results: { slug: string; funded: boolean }[] = [];

  for (const { id } of due) {
    const r = await db.transaction(async (tx) => {
      // The row lock serializes parallel runs; the second one sees the new status and stops.
      const [s] = await tx
        .select()
        .from(series)
        .where(and(eq(series.id, id), eq(series.status, "funding"), lte(series.deadline, now)))
        .for("update");
      if (!s) return null;
      // Read the totals under the lock, so they are the totals we act on.
      const [{ raisedYen, backers }] = await tx
        .select({ raisedYen: sql<number>`coalesce(sum(${pledges.amountYen}), 0)::int`, backers: sql<number>`count(*)::int` })
        .from(pledges)
        .where(and(eq(pledges.seriesId, id), eq(pledges.status, "active")));
      const funded = raisedYen >= s.targetYen;
      await tx.update(series).set({ status: funded ? "production" : "failed" }).where(eq(series.id, id));
      // A card check that did not finish before the deadline does not count, in both outcomes.
      await tx
        .update(pledges)
        .set({ status: "released" })
        .where(and(eq(pledges.seriesId, id), inArray(pledges.status, funded ? ["pending"] : ["active", "pending"])));
      if (funded) {
        await tx.insert(milestones).values({ seriesId: id, milestone: "funded" }).onConflictDoNothing();
        await enqueue(tx, `register:${id}`, { type: "registerSeries", seriesId: id, splits: s.splits });
        // ponytail: the onchain record has the total before the charges, so a failed charge is not reflected onchain.
        // Upgrade path: record the charged total after chargePledges (a second outbox event, or a ledger update call).
        await enqueue(tx, `funded:${id}`, { type: "funded", seriesId: id, raisedYen, backers });
      }
      return { slug: s.slug, funded };
    });
    if (r) results.push(r);
  }

  // Charge here, not in the transaction: Stripe calls are slow. This also
  // finishes a charge run that a timeout or a deploy stopped halfway.
  const toCharge = await db
    .selectDistinct({ id: pledges.seriesId })
    .from(pledges)
    .innerJoin(series, eq(series.id, pledges.seriesId))
    .innerJoin(milestones, and(eq(milestones.seriesId, pledges.seriesId), eq(milestones.milestone, "funded")))
    // ponytail: Stripe keeps an idempotency key for 24 h. After that a retry could charge twice, so stop retrying
    // at 20 h and leave the rest to an admin. Search Stripe by metadata.pledgeId first if longer retries are needed.
    .where(and(eq(pledges.status, "active"), inArray(series.status, ["production", "streaming"]), gt(milestones.at, new Date(now.getTime() - 20 * 3_600_000))));
  const charges = [];
  for (const { id } of toCharge) charges.push({ seriesId: id, ...(await chargePledges(id)) });
  return { settled: results, charges };
}

/**
 * Charge each saved pledge of a funded series. Safe to run in parallel and
 * again: the Stripe idempotency key stops a second charge of the same pledge,
 * and each status change checks the status it comes from.
 */
export async function chargePledges(seriesId: string) {
  const rows = await db
    .select({ p: pledges, customer: user.stripeCustomerId })
    .from(pledges)
    .innerJoin(user, eq(user.id, pledges.userId))
    .where(and(eq(pledges.seriesId, seriesId), eq(pledges.status, "active")));
  let charged = 0;
  let failed = 0;
  const dev = devPayments();
  for (const { p, customer } of rows) {
    try {
      let paymentIntentId = `dev_${p.id}`;
      if (!dev) {
        const pi = await stripe!.paymentIntents.create(
          {
            amount: p.amountYen,
            currency: "jpy",
            customer: customer!,
            payment_method: p.paymentMethodId!,
            off_session: true,
            confirm: true,
            metadata: { pledgeId: p.id, seriesId },
          },
          { idempotencyKey: `pledge-${p.id}` },
        );
        // "processing" (some bank methods): the webhook marks it charged when it succeeds.
        if (pi.status === "processing") continue;
        if (pi.status !== "succeeded") throw new Error(`PaymentIntent ${pi.id} is ${pi.status}`);
        paymentIntentId = pi.id;
      }
      await markPledgeCharged(p.id, paymentIntentId);
      charged++;
    } catch (err) {
      // Another run is charging this pledge right now: let it finish.
      if ((err as { code?: string }).code === "idempotency_key_in_use") continue;
      // ponytail: a failed charge only changes the status, and it does not count in the totals.
      // Add a "fix your card" email and an on-session retry when real campaigns run.
      console.error(`pledge ${p.id}: charge failed`, err);
      await markPledgeFailed(p.id);
      failed++;
    }
  }
  return { charged, failed };
}

/** Record the next production milestone. The last one opens the series for viewing. */
export async function advanceMilestone(seriesId: string) {
  return db.transaction(async (tx) => {
    const [s] = await tx.select().from(series).where(eq(series.id, seriesId)).for("update");
    if (s?.status !== "production") throw new Error("Only a series in production has milestones to record");
    const done = new Set((await tx.select().from(milestones).where(eq(milestones.seriesId, seriesId))).map((m) => m.milestone));
    const next = PRODUCTION_MILESTONES.find((m) => !done.has(m));
    if (!next) throw new Error("All milestones are recorded");
    if (next === "episodes_released") {
      // Viewers pay for episodes as soon as the series streams, so each one must have a video.
      const ready = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(episodes)
        .where(and(eq(episodes.seriesId, seriesId), sql`(${episodes.muxPlaybackId} is not null or ${episodes.videoUrl} is not null)`));
      if (ready[0].n < s.episodeCount) throw new Error(`Only ${ready[0].n} of ${s.episodeCount} episodes have a video`);
    }
    await tx.insert(milestones).values({ seriesId, milestone: next });
    await enqueue(tx, `milestone:${seriesId}:${next}`, { type: "milestone", seriesId, milestone: next });
    if (next === "episodes_released") await tx.update(series).set({ status: "streaming" }).where(eq(series.id, seriesId));
    return next;
  });
}
