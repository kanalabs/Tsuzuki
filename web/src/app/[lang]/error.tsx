"use client";

import { House, RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getDict } from "@/lib/i18n";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const lang = useParams<{ lang?: string }>().lang === "en" ? "en" : "ja";
  const s = getDict(lang).error;
  // The digest links this page to the server log. It does not show private details.
  const digest = error instanceof Object && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-surface ring-1 ring-line">
          <TriangleAlert aria-hidden className="size-8 text-fund" strokeWidth={2.25} />
        </span>
        <h1 className="mt-6 font-display text-2xl">{s.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-mute">{s.body}</p>
        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-watch px-6 py-3.5 text-[15px] font-bold text-watch-ink transition active:scale-[0.98]"
          >
            <RotateCcw aria-hidden className="size-4" strokeWidth={2.5} />
            {s.retry}
          </button>
          <Link
            href={`/${lang}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line px-6 py-3.5 text-[15px] font-semibold transition hover:border-mute"
          >
            <House aria-hidden className="size-4" strokeWidth={2.5} />
            {s.home}
          </Link>
        </div>
        {digest && (
          <p className="mt-6 text-xs text-mute">
            {s.id}: <code className="select-all">{digest}</code>
          </p>
        )}
      </div>
    </main>
  );
}
