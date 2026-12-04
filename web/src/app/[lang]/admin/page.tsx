import { asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { adminCloseCampaign, adminDrainOutbox, adminNextMilestone, adminRetryOutbox, adminSetEpisodeVideo } from "@/app/actions";
import { Chip, Container, Reveal, Section, Shell, Skeleton } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { chainEnabled } from "@/lib/chain";
import { db } from "@/lib/db";
import { series } from "@/lib/db/schema";
import { PRODUCTION_MILESTONES } from "@/lib/funding";
import { yen } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { outboxStats } from "@/lib/outbox";
import { fundingTotals } from "@/lib/queries";
import { getUser, isAdmin } from "@/lib/session";

// Internal operations page. English only.
export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const lang = (await params).lang as Lang;
  return (
    <Shell lang={lang}>
      <Reveal fallback={<Skeleton className="mt-8 h-96" />}>
        <Admin />
      </Reveal>
    </Shell>
  );
}

const field =
  "h-9 rounded-lg border border-input bg-abyss/60 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

async function Admin() {
  await connection();
  if (!isAdmin(await getUser())) notFound();
  const rows = await db.query.series.findMany({ orderBy: asc(series.createdAt) });
  const [totals, stats] = await Promise.all([fundingTotals(rows.map((r) => r.id)), outboxStats()]);
  const done = await db.query.milestones.findMany();

  return (
    <Container className="pt-8">
      <h1 className="font-display text-2xl">Admin</h1>

      <Section title="Series">
        <div className="overflow-x-auto rounded-2xl border border-line/70 bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-raised/50 text-xs text-mute">
              <tr>
                <th className="px-4 py-3 font-medium">Series</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Raised</th>
                <th className="px-4 py-3 text-right font-medium">Target</th>
                <th className="px-4 py-3 font-medium">Deadline (JST)</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const raised = totals.get(s.id)?.raisedYen ?? 0;
                const next = PRODUCTION_MILESTONES.find((m) => !done.some((d) => d.seriesId === s.id && d.milestone === m));
                return (
                  <tr key={s.id} className="border-t border-line/60">
                    <td className="px-4 py-3 font-bold">{s.title}</td>
                    <td className="px-4 py-3">
                      <Chip tone={s.status === "funding" ? "fund" : s.status === "streaming" ? "ok" : "default"}>{s.status}</Chip>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{yen(raised)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-mute">{yen(s.targetYen)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-mute">{s.deadline.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}</td>
                    <td className="px-4 py-3">
                      {s.status === "funding" && (
                        <form action={adminCloseCampaign.bind(null, s.id)}>
                          <Button size="sm" variant="destructive">Close campaign now</Button>
                        </form>
                      )}
                      {s.status === "production" && next && (
                        <form action={adminNextMilestone.bind(null, s.id)}>
                          <Button size="sm" variant="secondary">Record: {next.replaceAll("_", " ")}</Button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Onchain outbox">
        <dl className="grid grid-cols-3 gap-3 sm:max-w-md">
          {(
            [
              ["Pending", stats.pending, "text-watch"],
              ["Done", stats.done, "text-ok"],
              ["Failed", stats.failed, "text-danger"],
            ] as const
          ).map(([k, v, c]) => (
            <div key={k} className="rounded-xl border border-line/70 bg-surface p-3">
              <dt className="text-xs text-mute">{k}</dt>
              <dd className={`mt-1 font-display text-xl tabular-nums ${v ? c : ""}`}>{v ?? 0}</dd>
            </div>
          ))}
        </dl>
        {!chainEnabled() && <p className="mt-3 text-sm text-mute">Chain not configured: records wait in the outbox.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <form action={async () => { "use server"; await adminDrainOutbox(); }}>
            <Button variant="secondary">Send pending records now</Button>
          </form>
          {!!stats.failed && (
            // A failed record stops the later records of its series. Fix the cause (RPC, recorder key) first.
            <form action={async () => { "use server"; await adminRetryOutbox(); }}>
              <Button variant="outline">Retry {stats.failed} failed records</Button>
            </form>
          )}
        </div>
      </Section>

      <Section title="Episode video">
        <form action={adminSetEpisodeVideo} className="flex flex-wrap items-center gap-2 text-sm">
          <select name="seriesId" aria-label="Series" className={field}>
            {rows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <input name="number" type="number" min={1} placeholder="Episode" aria-label="Episode" required className={`${field} w-24`} />
          <input name="source" placeholder="Mux playback ID (signed) or https URL" aria-label="Video source" required className={`${field} min-w-0 flex-1 basis-72`} />
          <Button size="lg">Save</Button>
        </form>
      </Section>
    </Container>
  );
}
