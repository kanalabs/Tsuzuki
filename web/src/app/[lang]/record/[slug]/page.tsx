import { lang as rootLang } from "next/root-params";
import {
  ChevronLeft,
  CircleCheck,
  Clock,
  ExternalLink,
  FilePen,
  Flag,
  HandHeart,
  Link2,
  type LucideIcon,
  Receipt,
  ScrollText,
  Undo2,
  Unplug,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BACK, Container, Empty, Reveal, Section, Shell, Skeleton, SplitBar } from "@/components/brand";
import { explorerUrl, ledgerAddress, readSeriesTotals, type LedgerRecord } from "@/lib/chain";
import { yen } from "@/lib/format";
import { getDict, type Lang } from "@/lib/i18n";
import { getSeries, revenueRecord } from "@/lib/queries";
import { split } from "@/lib/split";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[lang]/record/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(lang).record.title };
}

export default async function RecordPage(props: Props) {
  return (
    <Shell lang={(await rootLang()) as Lang}>
      <Reveal
        fallback={
          <Container className="max-w-4xl space-y-4 pt-8" aria-hidden>
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </Container>
        }
      >
        <Record {...props} />
      </Reveal>
    </Shell>
  );
}

const ICON: Record<LedgerRecord["type"], LucideIcon> = {
  registerSeries: FilePen,
  funded: HandHeart,
  milestone: Flag,
  payment: Wallet,
  reversal: Undo2,
};

async function Record({ params }: Props) {
  await connection();
  const { lang: l, slug } = await params;
  const lang = l as Lang;
  const t = getDict(lang);
  const s = await getSeries(slug);
  if (!s) notFound();
  const [{ paid, records, counts }, onchain] = await Promise.all([revenueRecord(s.id), readSeriesTotals(s.id, s.splits.length)]);
  const gross = paid.reduce((a, p) => a + p.yen, 0);
  const parts = split(gross, s.splits).map((p) => p.yen);
  const address = ledgerAddress();
  const addressUrl = address && explorerUrl("address", address);

  const match = !!address && onchain?.grossYen === gross;
  const [StatusIcon, status, statusColor] = !address
    ? [Unplug, t.record.onchainOff, "text-mute"]
    : match
      ? [CircleCheck, t.record.onchainMatch, "text-ok"]
      : [Clock, t.record.onchainMismatch, "text-watch"];

  return (
    <Container className="max-w-4xl pt-6 sm:pt-8">
      <Link transitionTypes={BACK} href={`/${lang}/s/${slug}`} className="inline-flex items-center gap-1 rounded-md text-sm text-mute hover:text-paper">
        <ChevronLeft className="size-4" aria-hidden />
        {lang === "en" && s.titleEn ? s.titleEn : s.title}
      </Link>
      <h1 className="mt-3 font-display text-2xl sm:text-3xl">{t.record.title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mute">{t.record.body}</p>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="col-span-3 rounded-2xl border border-line/70 bg-surface p-5">
          <p className="text-sm text-mute">{t.record.gross}</p>
          <p className="mt-1 font-display text-4xl tabular-nums sm:text-5xl">{yen(gross)}</p>
          <p className={cn("mt-2 flex items-center gap-1.5 text-sm", statusColor)}>
            <StatusIcon className="size-4 shrink-0" aria-hidden />
            {status}
          </p>
          <div className="mt-6">
            <SplitBar splits={s.splits} lang={lang} amounts={parts} />
          </div>
        </div>
        <Stat icon={ScrollText} label={t.record.events} value={counts.all} />
        <Stat icon={CircleCheck} label={t.record.recorded} value={counts.done} className="text-ok" />
        <Stat icon={Clock} label={t.record.pending} value={counts.all - counts.done} />
      </div>

      {address && (
        <p className="mt-3 flex min-w-0 items-start gap-2 rounded-xl border border-line/70 px-4 py-3 text-xs text-mute">
          <Link2 className="mt-px size-4 shrink-0" aria-hidden />
          <span className="shrink-0">{t.record.contract}</span>
          {addressUrl ? (
            <a href={addressUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-start gap-1 break-all rounded font-mono text-paper hover:text-watch">
              {address}
              <ExternalLink className="mt-px size-3.5 shrink-0" aria-hidden />
            </a>
          ) : (
            <span className="min-w-0 break-all font-mono text-paper">{address}</span>
          )}
        </p>
      )}

      <Section
        title={t.record.events}
        icon={Receipt}
        action={counts.all > records.length ? <span className="text-xs text-mute">{t.record.latest(records.length)}</span> : null}
      >
        {records.length === 0 ? (
          <Empty icon={ScrollText} title={t.me.none} />
        ) : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line/70 bg-surface text-sm">
            {records.map((r) => {
              const url = r.txHash && explorerUrl("tx", r.txHash);
              const Icon = ICON[r.payload.type] ?? ScrollText;
              const [label, ...details] = describe(r.payload, lang);
              return (
                <li key={r.id} className="flex items-center gap-3 p-3 sm:p-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-mute">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap gap-x-3 gap-y-0.5">
                      <span className="font-medium">{label}</span>
                      {details.map((d) => (
                        <span key={d} className="tabular-nums">
                          {d}
                        </span>
                      ))}
                    </span>
                    <span className="mt-0.5 block text-xs text-mute">
                      {r.createdAt.toLocaleString(lang === "ja" ? "ja-JP" : "en-GB", { timeZone: "Asia/Tokyo", dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs">
                    {r.status === "done" ? (
                      url ? (
                        <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2.5 py-1 font-medium text-ok hover:bg-ok/25">
                          <CircleCheck className="size-3.5" aria-hidden />
                          {t.record.recorded}
                          <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2.5 py-1 font-medium text-ok">
                          <CircleCheck className="size-3.5" aria-hidden />
                          {t.record.recorded}
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-paper/10 px-2.5 py-1 font-medium text-mute">
                        <Clock className="size-3.5" aria-hidden />
                        {t.record.pending}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </Container>
  );
}

function Stat({ icon: Icon, label, value, className }: { icon: LucideIcon; label: string; value: number; className?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line/70 bg-surface p-3 sm:p-5">
      <Icon className={cn("size-5 text-mute", className)} aria-hidden />
      <p className="mt-2 truncate text-xs text-mute sm:mt-3 sm:text-sm">{label}</p>
      <p className="mt-0.5 font-display text-xl tabular-nums sm:mt-1 sm:text-2xl">{value.toLocaleString()}</p>
    </div>
  );
}

/** The record as a label and its facts, shown as separate spans. */
function describe(r: LedgerRecord, lang: Lang): string[] {
  const t = getDict(lang);
  switch (r.type) {
    case "payment":
      return [r.kind === "pass" ? t.me.kind.pass : t.record.unlock, yen(r.amountYen)];
    case "funded":
      return [t.record.type.funded, yen(r.raisedYen), `${t.funding.backers} ${r.backers.toLocaleString()}`];
    case "milestone":
      return [t.record.type.milestone, t.milestone[r.milestone]];
    default:
      return [t.record.type[r.type]];
  }
}
