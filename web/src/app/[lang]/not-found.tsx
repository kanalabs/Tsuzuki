import { House, SearchX } from "lucide-react";
import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { getDict } from "@/lib/i18n";

export default async function NotFound() {
  const lang = (await rootLang()) === "en" ? "en" : "ja";
  const s = getDict(lang).notFound;
  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <p
          aria-hidden
          className="font-display text-[7.5rem] leading-none text-night"
          style={{ WebkitTextStroke: "2px var(--color-mute)", paintOrder: "stroke fill" }}
        >
          404
        </p>
        <h1 className="mt-6 flex items-center justify-center gap-2 font-display text-2xl">
          <SearchX aria-hidden className="size-6 shrink-0 text-watch" strokeWidth={2.5} />
          {s.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mute">{s.body}</p>
        <Link
          href={`/${lang}`}
          className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-watch px-6 py-3.5 text-[15px] font-bold text-watch-ink transition active:scale-[0.98]"
        >
          <House aria-hidden className="size-4" strokeWidth={2.5} />
          {s.home}
        </Link>
      </div>
    </main>
  );
}
