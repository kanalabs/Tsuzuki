/**
 * Run the scheduled jobs in a loop for local development (`pnpm jobs`).
 * In production, Vercel Cron calls /api/cron/settle and /api/cron/outbox.
 */
import { settleDueCampaigns } from "../src/lib/funding";
import { drainOutbox } from "../src/lib/outbox";

const once = process.argv.includes("--once");

async function tick() {
  const { settled, charges } = await settleDueCampaigns();
  if (settled.length || charges.length) console.log("settle", { settled, charges });
  const sent = await drainOutbox(100);
  if ("skipped" in sent) console.log("outbox skipped:", sent.skipped);
  else if (sent.sent || sent.failed) console.log("outbox", sent);
}

(async () => {
  do {
    try {
      await tick();
    } catch (err) {
      console.error(err);
    }
    if (!once) await new Promise((r) => setTimeout(r, 10_000));
  } while (!once);
  process.exit(0);
})();
