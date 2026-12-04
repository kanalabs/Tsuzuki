"use client";

// This page replaces the root layout ([lang]/layout.tsx) when that layout fails.
// It must render its own <html> and <body>, and it must load the styles itself.
import { RotateCcw } from "lucide-react";
import { useParams } from "next/navigation";
import "./globals.css";

const t = {
  ja: {
    title: "続きを表示できません",
    body: "サービスで問題が起きています。もう一度お試しください。直らないときは、少し待ってから開き直してください。",
    retry: "もう一度読み込む",
  },
  en: {
    title: "Tsuzuki cannot load",
    body: "The service has a problem. Try again. If it still fails, wait a moment and open the page again.",
    retry: "Try again",
  },
};

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const lang = useParams<{ lang?: string }>()?.lang === "en" ? "en" : "ja";
  const s = t[lang];
  return (
    <html lang={lang}>
      <body className="min-h-dvh">
        <title>{s.title}</title>
        <main className="grid min-h-dvh place-items-center px-6 py-16 text-center">
          <div className="w-full max-w-sm">
            <p aria-hidden className="font-brand text-6xl text-watch">
              続き
            </p>
            <h1 className="mt-6 text-2xl font-bold">{s.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-mute">{s.body}</p>
            <button
              type="button"
              onClick={() => retry()}
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-watch px-6 py-3.5 text-[15px] font-bold text-watch-ink"
            >
              <RotateCcw aria-hidden className="size-4" strokeWidth={2.5} />
              {s.retry}
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
