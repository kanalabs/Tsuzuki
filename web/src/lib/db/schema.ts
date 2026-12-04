import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export type Split = { role: "producer" | "writer" | "cast" | "platform"; bps: number };

/**
 * Series lifecycle:
 * draft → funding → (failed | production) → streaming.
 * The settle job moves funding to failed or production at the deadline.
 */
export const seriesStatus = pgEnum("series_status", ["draft", "funding", "failed", "production", "streaming"]);

export const series = pgTable("series", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  titleEn: text("title_en"),
  logline: text("logline").notNull(),
  loglineEn: text("logline_en"),
  genre: text("genre").notNull(),
  producer: text("producer").notNull(),
  producerEn: text("producer_en"),
  cast: text("cast").notNull(),
  castEn: text("cast_en"),
  /** Hue of the generated poster. A real poster image replaces it later. */
  posterHue: smallint("poster_hue").notNull().default(350),
  status: seriesStatus("status").notNull().default("draft"),
  targetYen: integer("target_yen").notNull(),
  deadline: timestamp("deadline", { withTimezone: true }).notNull(),
  episodeCount: smallint("episode_count").notNull(),
  freeEpisodes: smallint("free_episodes").notNull().default(2),
  episodePriceYen: integer("episode_price_yen").notNull().default(97),
  passPriceYen: integer("pass_price_yen").notNull(),
  splits: jsonb("splits").$type<Split[]>().notNull(),
  /** Backer plot vote. Null when the series has no open vote. */
  poll: jsonb("poll").$type<{ question: string; options: string[]; questionEn?: string; optionsEn?: string[] } | null>(),
  createdAt: createdAt(),
});

export const tiers = pgTable("tiers", {
  id: id(),
  seriesId: text("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameEn: text("name_en"),
  amountYen: integer("amount_yen").notNull(),
  includesPass: boolean("includes_pass").notNull().default(false),
  perks: text("perks").notNull(),
  perksEn: text("perks_en"),
  sort: smallint("sort").notNull().default(0),
});

export const episodes = pgTable(
  "episodes",
  {
    id: id(),
    seriesId: text("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    number: smallint("number").notNull(),
    title: text("title").notNull(),
    titleEn: text("title_en"),
    durationSec: smallint("duration_sec").notNull().default(150),
    /** Mux playback ID with a signed playback policy. Use this in production. */
    muxPlaybackId: text("mux_playback_id"),
    /** Plain video URL. Development and public trailers only: anyone with the URL can watch. */
    videoUrl: text("video_url"),
    /** Still image for episode lists. Public, also for locked episodes. */
    thumbnailUrl: text("thumbnail_url"),
  },
  (t) => [uniqueIndex("episodes_series_number").on(t.seriesId, t.number)],
);

export const milestone = pgEnum("milestone", ["funded", "filming_started", "filming_finished", "episodes_released"]);

export const milestones = pgTable(
  "milestones",
  {
    seriesId: text("series_id").notNull().references(() => series.id, { onDelete: "cascade" }),
    milestone: milestone("milestone").notNull(),
    at: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.seriesId, t.milestone] })],
);

/**
 * A pledge saves a payment method. We charge it only if the campaign reaches
 * its target. Card holds expire after 7 days, so we do not use holds.
 */
export const pledgeStatus = pgEnum("pledge_status", ["pending", "active", "charged", "charge_failed", "released"]);

export const pledges = pgTable(
  "pledges",
  {
    id: id(),
    seriesId: text("series_id").notNull().references(() => series.id),
    userId: text("user_id").notNull().references(() => user.id),
    tierId: text("tier_id").notNull().references(() => tiers.id),
    amountYen: integer("amount_yen").notNull(),
    status: pledgeStatus("status").notNull().default("pending"),
    setupIntentId: text("setup_intent_id").unique(),
    paymentMethodId: text("payment_method_id"),
    paymentIntentId: text("payment_intent_id").unique(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("pledges_series_user").on(t.seriesId, t.userId), index("pledges_status").on(t.seriesId, t.status)],
);

export const purchaseKind = pgEnum("purchase_kind", ["episode", "pass"]);
export const purchaseStatus = pgEnum("purchase_status", ["pending", "paid", "failed", "refunded"]);

/** Episode unlocks and season passes. A paid purchase is an entitlement. */
export const purchases = pgTable(
  "purchases",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => user.id),
    seriesId: text("series_id").notNull().references(() => series.id),
    kind: purchaseKind("kind").notNull(),
    episodeNumber: smallint("episode_number"),
    amountYen: integer("amount_yen").notNull(),
    status: purchaseStatus("status").notNull().default("pending"),
    /** Stripe PaymentIntent ID, or "dev_<uuid>" in development. */
    providerRef: text("provider_ref").notNull().unique(),
    createdAt: createdAt(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("purchases_user_series").on(t.userId, t.seriesId)],
);

export const votes = pgTable(
  "votes",
  {
    seriesId: text("series_id").notNull().references(() => series.id),
    userId: text("user_id").notNull().references(() => user.id),
    option: smallint("option").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.seriesId, t.userId] })],
);

export const watchProgress = pgTable(
  "watch_progress",
  {
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    seriesId: text("series_id").notNull().references(() => series.id),
    episodeNumber: smallint("episode_number").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.seriesId] })],
);

/**
 * Onchain writes go through this outbox. We write the row in the same
 * transaction as the business change, and a job sends it to the chain later.
 * `dedupeKey` makes each record go onchain once.
 */
export const outboxStatus = pgEnum("outbox_status", ["pending", "done", "failed"]);

export const outbox = pgTable(
  "outbox",
  {
    id: serial("id").primaryKey(),
    seriesId: text("series_id").notNull(),
    dedupeKey: text("dedupe_key").notNull().unique(),
    payload: jsonb("payload").$type<import("../chain").LedgerRecord>().notNull(),
    status: outboxStatus("status").notNull().default("pending"),
    attempts: smallint("attempts").notNull().default(0),
    lastError: text("last_error"),
    txHash: text("tx_hash"),
    createdAt: createdAt(),
    doneAt: timestamp("done_at", { withTimezone: true }),
  },
  (t) => [index("outbox_pending").on(t.status, t.id)],
);
