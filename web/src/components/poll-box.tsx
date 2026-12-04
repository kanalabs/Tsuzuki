"use client";

import { Check, CircleCheck } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { castVote } from "@/app/actions";
import { percent } from "@/lib/format";
import { getDict, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function PollBox(props: { lang: Lang; slug: string; question: string; options: string[]; tally: number[]; mine: number | null }) {
  const t = getDict(props.lang);
  const [pending, start] = useTransition();
  const [mine, setMine] = useOptimistic(props.mine);
  const tally = props.tally.map((n, i) => n + (mine === i && props.mine !== i ? 1 : 0));
  const total = tally.reduce((a, b) => a + b, 0);
  const top = Math.max(...tally);

  return (
    <div>
      <p className="mb-4 font-medium leading-relaxed">{props.question}</p>
      <ul className="space-y-2.5">
        {props.options.map((o, i) => {
          const p = percent(tally[i], total);
          return (
            <li key={o}>
              {mine === null ? (
                <button
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      setMine(i);
                      // On failure the optimistic vote reverts when the transition ends, so say why.
                      const r = await castVote(props.slug, i).catch(() => null);
                      if (!r?.ok) toast.error(t.common.error);
                    })
                  }
                  className="w-full rounded-xl border border-line/70 bg-surface px-4 py-3.5 text-left text-sm font-medium transition-colors hover:border-fund/60 hover:bg-fund/5"
                >
                  {o}
                </button>
              ) : (
                <div className={cn("relative overflow-hidden rounded-xl border px-4 py-3.5 text-sm", mine === i ? "border-fund/60" : "border-line/70")}>
                  <div
                    aria-hidden
                    className={cn("absolute inset-y-0 left-0 transition-[width] duration-500", tally[i] === top ? "bg-fund/30" : "bg-paper/8")}
                    style={{ width: `${p}%` }}
                  />
                  <div className="relative flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 font-medium">
                      {o}
                      {mine === i && <Check className="size-4 shrink-0 text-fund" aria-label={t.series.pollThanks} />}
                    </span>
                    <span className={cn("shrink-0 font-bold tabular-nums", tally[i] === top ? "text-fund" : "text-mute")}>{p}%</span>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {mine !== null && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-mute">
          <CircleCheck className="size-3.5 text-ok" aria-hidden />
          {t.series.pollThanks}
        </p>
      )}
    </div>
  );
}
