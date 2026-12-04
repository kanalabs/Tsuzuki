import "server-only";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import Stripe from "stripe";
import { db } from "./db";
import { pledges, purchases, series, user } from "./db/schema";
import { enqueue } from "./outbox";

export const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

/**
 * Local development without Stripe keys: not production, and a localhost
 * database (the same check as scripts/seed.ts). A script runs with NODE_ENV
 * unset, so NODE_ENV alone does not prove that the database is local.
 */
export const localDev =
  !stripe && process.env.NODE_ENV !== "production" && /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "");

/**
 * Without Stripe keys, local development approves each payment at once, so the
 * full product works locally. A deploy or a script against a real database never does this.
 */
export function devPayments(): boolean {
  if (stripe) return false;
  if (!localDev) throw new Error("STRIPE_SECRET_KEY is required in production and for a database that is not on localhost");
  return true;
}

export async function ensureCustomer(u: { id: string; email: string; name: string }): Promise<string> {
  const [row] = await db.select({ c: user.stripeCustomerId }).from(user).where(eq(user.id, u.id));
  if (row?.c) return row.c;
  const customer = await stripe!.customers.create(
    { email: u.email, name: u.name, metadata: { userId: u.id } },
    { idempotencyKey: `customer-${u.id}` },
  );
  await db.update(user).set({ stripeCustomerId: customer.id }).where(eq(user.id, u.id));
  return customer.id;
}

export type SavedCard = { id: string; brand: string; last4: string };

/** The card that the user used last. It lets a viewer unlock the next episode with one tap. */
export async function savedCard(userId: string): Promise<SavedCard | null> {
  if (!stripe) return null;
  const [row] = await db.select({ c: user.stripeCustomerId }).from(user).where(eq(user.id, userId));
  if (!row?.c) return null;
  const customer = await stripe.customers.retrieve(row.c, { expand: ["invoice_settings.default_payment_method"] });
  if (customer.deleted) return null;
  const pm = customer.invoice_settings.default_payment_method;
  if (!pm || typeof pm === "string" || !pm.card) return null;
  return { id: pm.id, brand: pm.card.brand, last4: pm.card.last4 };
}

async function rememberCard(customer: string | Stripe.Customer | Stripe.DeletedCustomer | null, pm: unknown) {
  if (typeof customer !== "string" || typeof pm !== "string") return;
  await stripe!.customers.update(customer, { invoice_settings: { default_payment_method: pm } });
}

/**
 * Mark a purchase paid and queue its onchain record. Safe to call more than
 * once (the webhook and the client confirmation can both call it).
 *
 * Purchase states: pending → paid → refunded, or pending → failed (canceled).
 * If the viewer already owns what this purchase gives (two tabs, or an episode
 * checkout finished after the all-episodes purchase), we refund it at once.
 */
export async function markPurchasePaid(providerRef: string) {
  const duplicate = await db.transaction(async (tx) => {
    const [p] = await tx
      .update(purchases)
      .set({ status: "paid", paidAt: new Date() })
      .where(and(eq(purchases.providerRef, providerRef), eq(purchases.status, "pending")))
      .returning();
    if (!p) {
      // Already paid or refunded. A duplicate is set refunded before the refund call, so
      // that call can have failed: return it, and the call below tries again (same idempotency key).
      const [dup] = await tx
        .select()
        .from(purchases)
        .where(and(eq(purchases.providerRef, providerRef), eq(purchases.status, "refunded")));
      return dup ?? null;
    }
    // Serialize purchases of one viewer in one series, so two can not both see "not owned yet".
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${p.userId + p.seriesId}))`);
    const [owned] = await tx
      .select({ id: purchases.id })
      .from(purchases)
      .where(
        and(
          eq(purchases.userId, p.userId),
          eq(purchases.seriesId, p.seriesId),
          eq(purchases.status, "paid"),
          sql`${purchases.id} <> ${p.id}`,
          p.kind === "pass" ? eq(purchases.kind, "pass") : or(eq(purchases.kind, "pass"), eq(purchases.episodeNumber, p.episodeNumber!)),
        ),
      )
      .limit(1);
    if (owned) {
      await tx.update(purchases).set({ status: "refunded" }).where(eq(purchases.id, p.id));
      return p;
    }
    await enqueue(tx, `payment:${p.id}`, {
      type: "payment",
      seriesId: p.seriesId,
      purchaseId: p.id,
      kind: p.kind,
      amountYen: p.amountYen,
    });
    return null;
  });
  // Refund outside the transaction. The idempotency key makes a second call safe.
  if (duplicate && stripe && !providerRef.startsWith("dev_")) {
    await stripe.refunds.create({ payment_intent: providerRef }, { idempotencyKey: `dup-${duplicate.id}` });
  }
}

/** Check a PaymentIntent with Stripe. Never trust the client's word that it succeeded. */
export async function syncPaymentIntent(id: string) {
  const pi = await stripe!.paymentIntents.retrieve(id, { expand: ["latest_charge"] });
  const charge = typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  if (pi.metadata.pledgeId) {
    // A pledge charge, not a purchase.
    if (pi.status === "succeeded") await markPledgeCharged(pi.metadata.pledgeId, pi.id);
  } else if (pi.status === "succeeded" && !charge?.refunded) {
    await markPurchasePaid(pi.id);
    await rememberCard(pi.customer, pi.payment_method);
  } else if (pi.status === "canceled" || charge?.refunded) {
    // A declined card leaves the intent in requires_payment_method, and the viewer can try again.
    await db.update(purchases).set({ status: "failed" }).where(and(eq(purchases.providerRef, id), eq(purchases.status, "pending")));
  }
  return pi.status;
}

/** The pledge is paid. Also used when a charge that looked failed or slow succeeds later. */
/** The charge of a pledge failed. Only an active pledge changes: a charged one stays charged. */
export async function markPledgeFailed(pledgeId: string) {
  await db.update(pledges).set({ status: "charge_failed" }).where(and(eq(pledges.id, pledgeId), eq(pledges.status, "active")));
}

export async function markPledgeCharged(pledgeId: string, paymentIntentId: string) {
  await db
    .update(pledges)
    .set({ status: "charged", paymentIntentId })
    .where(and(eq(pledges.id, pledgeId), inArray(pledges.status, ["active", "charge_failed"])));
}

/**
 * A saved card turns a pending pledge active, only while its campaign is open.
 * We find the pledge by series and user, not by SetupIntent: a second tab can
 * have started a newer card check for the same pledge.
 */
export async function syncSetupIntent(id: string) {
  const si = await stripe!.setupIntents.retrieve(id);
  const { seriesId, userId } = si.metadata ?? {};
  if (si.status !== "succeeded" || typeof si.payment_method !== "string" || !seriesId || !userId) return si.status;
  const paymentMethodId = si.payment_method;
  await db.transaction(async (tx) => {
    // FOR SHARE: wait for a settle run on this series, then count the pledge only while the campaign is open.
    const [open] = await tx
      .select({ id: series.id })
      .from(series)
      .where(and(eq(series.id, seriesId), eq(series.status, "funding"), sql`${series.deadline} > now()`))
      .for("share");
    if (!open) return;
    await tx
      .update(pledges)
      .set({ status: "active", paymentMethodId, setupIntentId: id })
      .where(and(eq(pledges.seriesId, seriesId), eq(pledges.userId, userId), eq(pledges.status, "pending")));
  });
  await rememberCard(si.customer, si.payment_method);
  const [p] = await db
    .select({ status: pledges.status })
    .from(pledges)
    .where(and(eq(pledges.seriesId, seriesId), eq(pledges.userId, userId)));
  // The card is saved, but the campaign closed before the check finished: the pledge does not count.
  return p?.status === "active" || p?.status === "charged" ? si.status : ("closed" as const);
}

export async function markRefunded(paymentIntentId: string) {
  await db.transaction(async (tx) => {
    const [p] = await tx
      .update(purchases)
      .set({ status: "refunded" })
      .where(and(eq(purchases.providerRef, paymentIntentId), eq(purchases.status, "paid")))
      .returning();
    if (p) await enqueue(tx, `reversal:${p.id}`, { type: "reversal", seriesId: p.seriesId, purchaseId: p.id });
  });
}
