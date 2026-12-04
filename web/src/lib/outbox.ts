import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { chainEnabled, isAlreadyRecorded, sendRecord, type LedgerRecord } from "./chain";
import { db, pg, type Tx } from "./db";
import { outbox } from "./db/schema";

// About 2 hours of retries at one drain a minute, so an RPC outage does not fail records.
const MAX_ATTEMPTS = 120;
/** Records per series in one drain, so one busy or stuck series cannot fill the batch. */
const PER_SERIES = 5;
const LOCK_ID = 7_401_001; // pg advisory lock: only one drain runs at a time.

/** Add a record in the caller's transaction. The same dedupeKey goes onchain once. */
export async function enqueue(tx: Tx | typeof db, dedupeKey: string, record: LedgerRecord) {
  await tx.insert(outbox).values({ seriesId: record.seriesId, dedupeKey, payload: record }).onConflictDoNothing();
}

/**
 * Send pending records in ID order. If a record of a series fails, the later
 * records of that series wait, because the contract needs them in order.
 */
// ponytail: one transaction per record, one at a time: about 30 records a minute on Soneium (2 s blocks).
// Add a batch function to the contract (many payments in one transaction) when the volume needs it.
export async function drainOutbox(limit = 25) {
  if (!chainEnabled()) return { skipped: "chain not configured" as const };
  const conn = await pg.reserve();
  try {
    // If this worker dies, Postgres must notice soon and free the lock. The default keepalive is about 2 hours.
    await conn`set tcp_keepalives_idle = 30`;
    await conn`set tcp_keepalives_interval = 10`;
    await conn`set tcp_keepalives_count = 3`;
    const [{ locked }] = await conn`select pg_try_advisory_lock(${LOCK_ID}) as locked`;
    if (!locked) return { skipped: "another drain is running" as const };
    try {
      // A series with a failed record waits for an admin: its later records need that one first.
      const ranked = db
        .select({ id: outbox.id, n: sql<number>`row_number() over (partition by ${outbox.seriesId} order by ${outbox.id})`.as("n") })
        .from(outbox)
        .where(
          and(
            eq(outbox.status, "pending"),
            sql`not exists (select 1 from ${outbox} f where f.series_id = ${outbox.seriesId} and f.status = 'failed')`,
          ),
        )
        .as("ranked");
      const rows = await db
        .select({ o: outbox })
        .from(outbox)
        .innerJoin(ranked, eq(ranked.id, outbox.id))
        .where(sql`${ranked.n} <= ${PER_SERIES}`)
        .orderBy(asc(outbox.id))
        .limit(limit)
        .then((r) => r.map((x) => x.o));
      const blocked = new Set<string>();
      let sent = 0;
      let failed = 0;
      for (const row of rows) {
        if (blocked.has(row.seriesId)) continue;
        try {
          const txHash = await sendRecord(row.payload);
          await db.update(outbox).set({ status: "done", txHash, doneAt: new Date() }).where(eq(outbox.id, row.id));
          sent++;
        } catch (err) {
          if (isAlreadyRecorded(err)) {
            await db.update(outbox).set({ status: "done", doneAt: new Date() }).where(eq(outbox.id, row.id));
            continue;
          }
          blocked.add(row.seriesId);
          failed++;
          const attempts = row.attempts + 1;
          await db
            .update(outbox)
            .set({
              attempts,
              lastError: String(err instanceof Error ? err.message : err).slice(0, 2000),
              status: attempts >= MAX_ATTEMPTS ? "failed" : "pending",
            })
            .where(and(eq(outbox.id, row.id), eq(outbox.status, "pending")));
        }
      }
      return { sent, failed };
    } finally {
      await conn`select pg_advisory_unlock(${LOCK_ID})`;
    }
  } finally {
    conn.release();
  }
}

/** Admin: send failed records again, after the cause is fixed. */
export async function retryFailed() {
  const rows = await db.update(outbox).set({ status: "pending", attempts: 0 }).where(eq(outbox.status, "failed")).returning({ id: outbox.id });
  return rows.length;
}

export async function outboxStats() {
  const rows = await db
    .select({ status: outbox.status, n: sql<number>`count(*)::int` })
    .from(outbox)
    .groupBy(outbox.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<"pending" | "done" | "failed", number>>;
}
