"use server";

import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { refresh } from "next/cache";
import Stripe from "stripe";
import { z } from "zod";
import { db } from "@/lib/db";
import { episodes, pledges, purchases, series, tiers, votes, watchProgress } from "@/lib/db/schema";
import { advanceMilestone, settleDueCampaigns } from "@/lib/funding";
import { drainOutbox, retryFailed } from "@/lib/outbox";
import { devPayments, ensureCustomer, markPurchasePaid, savedCard, stripe, syncPaymentIntent, syncSetupIntent } from "@/lib/payments";
import { access, unownedPaid } from "@/lib/queries";
import { getUser, isAdmin } from "@/lib/session";

type Fail = { ok: false; error: "login" | "invalid" | "owned" | "closed" | "payment" };
const fail = (error: Fail["error"]): Fail => ({ ok: false, error });

async function seriesBySlug(slug: string) {
  return db.query.series.findFirst({ where: eq(series.slug, slug) });
}

// The configured site URL, not the Host header: a client controls the Host header.
const returnUrl = (path: string) => `${process.env.BETTER_AUTH_URL ?? "http://localhost:3000"}${path}`;

// ---------- episode purchases and 全話まとめ買い (kind "pass") ----------

const purchaseInput = z.object({
  slug: z.string().min(1),
  kind: z.enum(["episode", "pass"]),
  ep: z.number().int().positive(),
  useSavedCard: z.boolean(),
  returnPath: z.string().startsWith("/"),
});

export type PurchaseResult =
  | Fail
  | { ok: true; status: "paid" }
  | { ok: true; status: "needs_payment" | "needs_action"; clientSecret: string; paymentIntentId: string };

export async function startPurchase(input: z.infer<typeof purchaseInput>): Promise<PurchaseResult> {
  const parsed = purchaseInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  const { slug, kind, ep, useSavedCard, returnPath } = parsed.data;
  const u = await getUser();
  if (!u) return fail("login");
  const s = await seriesBySlug(slug);
  if (!s || s.status !== "streaming" || ep > s.episodeCount) return fail("invalid");

  const a = await access(u.id, s);
  if (a.pass || (kind === "episode" && (ep <= s.freeEpisodes || a.episodes.has(ep)))) return fail("owned");
  // An all-episodes purchase that gives no new episode.
  if (kind === "pass" && unownedPaid(s, a) === 0) return fail("owned");
  const amount = kind === "pass" ? s.passPriceYen : s.episodePriceYen;
  const base = { userId: u.id, seriesId: s.id, kind, episodeNumber: kind === "episode" ? ep : null, amountYen: amount };

  if (devPayments()) {
    const providerRef = `dev_${crypto.randomUUID()}`;
    await db.insert(purchases).values({ ...base, providerRef });
    await markPurchasePaid(providerRef);
    refresh();
    return { ok: true, status: "paid" };
  }

  const customer = await ensureCustomer(u);
  const card = useSavedCard ? await savedCard(u.id) : null;
  let pi = await stripe!.paymentIntents.create({
    amount,
    currency: "jpy",
    customer,
    setup_future_usage: "off_session",
    metadata: { userId: u.id, seriesId: s.id, kind, ep: String(ep) },
    automatic_payment_methods: { enabled: true },
    ...(card && { payment_method: card.id }),
  });
  // Insert the purchase before any charge, so each paid intent has its purchase row.
  await db.insert(purchases).values({ ...base, providerRef: pi.id });
  if (card) {
    try {
      pi = await stripe!.paymentIntents.confirm(pi.id, { return_url: returnUrl(returnPath) });
    } catch (err) {
      // The saved card was declined or expired. The intent stays open (requires_payment_method),
      // so the card form below confirms it with another card.
      if (!(err instanceof Stripe.errors.StripeCardError)) throw err;
    }
  }

  if (pi.status === "succeeded") {
    await markPurchasePaid(pi.id);
    refresh();
    return { ok: true, status: "paid" };
  }
  return {
    ok: true,
    status: pi.status === "requires_action" ? "needs_action" : "needs_payment",
    clientSecret: pi.client_secret!,
    paymentIntentId: pi.id,
  };
}

/** The client calls this after Stripe.js confirms. The server checks the status with Stripe. */
export async function confirmPurchase(paymentIntentId: string) {
  const u = await getUser();
  if (!u || !stripe) return fail("invalid");
  const [p] = await db.select().from(purchases).where(and(eq(purchases.providerRef, paymentIntentId), eq(purchases.userId, u.id)));
  if (!p) return fail("invalid");
  const status = await syncPaymentIntent(paymentIntentId);
  refresh();
  return status === "succeeded" ? ({ ok: true } as const) : fail("payment");
}

// ---------- pledges ----------

const pledgeInput = z.object({ slug: z.string().min(1), tierId: z.string().min(1), useSavedCard: z.boolean() });

export type PledgeResult = Fail | { ok: true; status: "active" } | { ok: true; status: "needs_card"; clientSecret: string };

export async function startPledge(input: z.infer<typeof pledgeInput>): Promise<PledgeResult> {
  const parsed = pledgeInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  const u = await getUser();
  if (!u) return fail("login");
  const s = await seriesBySlug(parsed.data.slug);
  if (!s || s.status !== "funding" || s.deadline <= new Date()) return fail("closed");
  const [tier] = await db.select().from(tiers).where(and(eq(tiers.id, parsed.data.tierId), eq(tiers.seriesId, s.id)));
  if (!tier) return fail("invalid");

  const [existing] = await db.select().from(pledges).where(and(eq(pledges.seriesId, s.id), eq(pledges.userId, u.id)));
  if (existing && (existing.status === "active" || existing.status === "charged")) return fail("owned");

  const values = { seriesId: s.id, userId: u.id, tierId: tier.id, amountYen: tier.amountYen };
  /** Returns false when the campaign closed meanwhile. */
  const upsert = (v: Partial<typeof pledges.$inferInsert>) =>
    db.transaction(async (tx) => {
      // FOR SHARE, as in cancelPledge: wait for a settle run, then write only while the campaign is open.
      const [open] = await tx
        .select({ id: series.id })
        .from(series)
        .where(and(eq(series.id, s.id), eq(series.status, "funding"), gt(series.deadline, new Date())))
        .for("share");
      if (!open) return false;
      await tx
        .insert(pledges)
        .values({ ...values, ...v })
        .onConflictDoUpdate({
          target: [pledges.seriesId, pledges.userId],
          set: { ...values, setupIntentId: null, paymentMethodId: null, ...v },
          // Never overwrite a pledge that became active or charged meanwhile (another tab, or the settle job).
          setWhere: inArray(pledges.status, ["pending", "released"]),
        });
      return true;
    });

  if (devPayments()) {
    if (!(await upsert({ status: "active", paymentMethodId: "dev" }))) return fail("closed");
    refresh();
    return { ok: true, status: "active" };
  }

  const customer = await ensureCustomer(u);
  const card = parsed.data.useSavedCard ? await savedCard(u.id) : null;
  if (card) {
    if (!(await upsert({ status: "active", paymentMethodId: card.id }))) return fail("closed");
    refresh();
    return { ok: true, status: "active" };
  }
  const si = await stripe!.setupIntents.create({
    customer,
    usage: "off_session",
    automatic_payment_methods: { enabled: true },
    metadata: { userId: u.id, seriesId: s.id, tierId: tier.id },
  });
  if (!(await upsert({ status: "pending", setupIntentId: si.id }))) return fail("closed");
  return { ok: true, status: "needs_card", clientSecret: si.client_secret! };
}

export async function confirmPledge(setupIntentId: string) {
  const u = await getUser();
  if (!u || !stripe) return fail("invalid");
  const si = await stripe.setupIntents.retrieve(setupIntentId);
  if (si.metadata?.userId !== u.id) return fail("invalid");
  const status = await syncSetupIntent(setupIntentId);
  refresh();
  if (status === "closed") return fail("closed");
  return status === "succeeded" ? ({ ok: true } as const) : fail("payment");
}

/** A backer can cancel before the deadline. We have not charged anything yet. */
export async function cancelPledge(slug: string) {
  const u = await getUser();
  if (!u) return fail("login");
  const s = await seriesBySlug(slug);
  if (!s) return fail("closed");
  const open = await db.transaction(async (tx) => {
    // FOR SHARE waits for a settle run that holds the row, so a cancel never changes the totals it counts.
    const [row] = await tx
      .select({ id: series.id })
      .from(series)
      .where(and(eq(series.id, s.id), eq(series.status, "funding"), gt(series.deadline, new Date())))
      .for("share");
    if (!row) return false;
    await tx
      .update(pledges)
      .set({ status: "released" })
      .where(and(eq(pledges.seriesId, s.id), eq(pledges.userId, u.id), inArray(pledges.status, ["pending", "active"])));
    return true;
  });
  refresh();
  return open ? ({ ok: true } as const) : fail("closed");
}

// ---------- backer vote and watch progress ----------

export async function castVote(slug: string, option: number) {
  const u = await getUser();
  if (!u) return fail("login");
  const s = await seriesBySlug(slug);
  if (!s?.poll || !Number.isInteger(option) || option < 0 || option >= s.poll.options.length) return fail("invalid");
  if (!(await access(u.id, s)).backer) return fail("invalid");
  await db.insert(votes).values({ seriesId: s.id, userId: u.id, option }).onConflictDoNothing();
  refresh();
  return { ok: true } as const;
}

export async function saveProgress(slug: string, ep: number) {
  const u = await getUser();
  if (!u || !Number.isInteger(ep) || ep < 1) return;
  const s = await seriesBySlug(slug);
  if (!s || ep > s.episodeCount) return;
  await db
    .insert(watchProgress)
    .values({ userId: u.id, seriesId: s.id, episodeNumber: ep })
    .onConflictDoUpdate({
      target: [watchProgress.userId, watchProgress.seriesId],
      set: { episodeNumber: ep, updatedAt: new Date() },
      // Keep the furthest episode, so a rewatch of episode 1 does not lose the place.
      setWhere: lt(watchProgress.episodeNumber, ep),
    });
}

// ---------- admin ----------

async function requireAdmin() {
  if (!isAdmin(await getUser())) throw new Error("Forbidden");
}

export async function adminCloseCampaign(seriesId: string) {
  await requireAdmin();
  await db.update(series).set({ deadline: new Date() }).where(and(eq(series.id, seriesId), eq(series.status, "funding")));
  await settleDueCampaigns();
  refresh();
}

export async function adminNextMilestone(seriesId: string) {
  await requireAdmin();
  await advanceMilestone(seriesId);
  refresh();
}

export async function adminDrainOutbox() {
  await requireAdmin();
  const r = await drainOutbox();
  refresh();
  return r;
}

export async function adminRetryOutbox() {
  await requireAdmin();
  const n = await retryFailed();
  refresh();
  return n;
}

const videoInput = z.object({
  seriesId: z.string().min(1),
  number: z.coerce.number().int().positive(),
  source: z.string().trim().min(1),
});

/** Set the video of one episode: a Mux playback ID, or an https URL (development and free episodes only). */
export async function adminSetEpisodeVideo(form: FormData) {
  await requireAdmin();
  const { seriesId, number, source } = videoInput.parse(Object.fromEntries(form));
  const isUrl = /^https?:\/\//.test(source) || source.startsWith("/");
  if (isUrl && process.env.NODE_ENV === "production") {
    // A paid episode needs a signed Mux playback ID: anyone can share a plain URL.
    const s = await db.query.series.findFirst({ where: eq(series.id, seriesId), columns: { freeEpisodes: true } });
    if (!s || number > s.freeEpisodes) throw new Error("A paid episode needs a Mux playback ID in production");
  }
  await db
    .update(episodes)
    .set(isUrl ? { videoUrl: source, muxPlaybackId: null } : { muxPlaybackId: source, videoUrl: null })
    .where(and(eq(episodes.seriesId, seriesId), eq(episodes.number, number)));
  refresh();
}
