import { Users } from "lucide-react";
import Link from "next/link";
import { daysLeft, percent } from "@/lib/format";
import { getDict, type Lang } from "@/lib/i18n";
import type { CatalogItem } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { FORWARD, Meter, Poster } from "./brand";

/** A campaign: poster, logline, and how close it is to its target. */
export function FundCard({ s, lang, now, className }: { s: CatalogItem; lang: Lang; now: number; className?: string }) {
  const t = getDict(lang);
  const p = percent(s.raisedYen, s.targetYen);
  return (
    <Link transitionTypes={FORWARD}
      href={`/${lang}/s/${s.slug}`}
      className={cn("group flex w-[300px] shrink-0 snap-start gap-3 rounded-xl border border-line/70 bg-surface p-3 transition-colors hover:border-fund/50 sm:w-[360px]", className)}
    >
      <Poster title={s.title} hue={s.posterHue} seed={s.slug} size="sm" className="w-[84px] shrink-0 sm:w-[96px]" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate font-bold">{lang === "en" && s.titleEn ? s.titleEn : s.title}</p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-mute">{lang === "en" && s.loglineEn ? s.loglineEn : s.logline}</p>
        <div className="mt-auto pt-2">
          <div className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className={p >= 100 ? "font-bold text-ok" : "font-bold text-fund"}>{t.fund.funded(p)}</span>
            <span className="text-mute">{t.fund.daysLeft(daysLeft(s.deadline, new Date(now)))}</span>
          </div>
          <Meter value={s.raisedYen} max={s.targetYen} tone={p >= 100 ? "ok" : "fund"} />
          <p className="mt-1.5 flex items-center gap-1 text-xs text-mute">
            <Users className="size-3.5" aria-hidden />
            {t.fund.backers(s.backers)}
          </p>
        </div>
      </div>
    </Link>
  );
}

