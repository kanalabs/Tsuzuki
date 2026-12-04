"use client";

import { HandHeart, House, User, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dict, Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Labels = Dict["nav"];

function items(lang: Lang, t: Labels): { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean }[] {
  return [
    { href: `/${lang}`, label: t.home, icon: House, match: (p) => p === `/${lang}` },
    { href: `/${lang}/fund`, label: t.fund, icon: HandHeart, match: (p) => p.startsWith(`/${lang}/fund`) || (p.startsWith(`/${lang}/s/`) && p.endsWith("/back")) },
    { href: `/${lang}/me`, label: t.me, icon: User, match: (p) => p.startsWith(`/${lang}/me`) },
  ];
}

/** The same page in the other language: swap the /ja or /en prefix. */
export const LangLink = ({ lang }: { lang: Lang }) => <LangLinkView lang={lang} path={usePathname()} />;

export function LangLinkView({ lang, path = "" }: { lang: Lang; path?: string }) {
  const other = lang === "ja" ? "en" : "ja";
  const rest = path.startsWith(`/${lang}/`) ? path.slice(lang.length + 1) : "";
  return (
    <Link href={`/${other}${rest}`} hrefLang={other} className="hover:text-paper">
      {lang === "ja" ? "English" : "日本語"}
    </Link>
  );
}

type NavProps = { lang: Lang; labels: Labels };

/** Top navigation on larger screens. */
export const NavLinks = (p: NavProps) => <NavLinksView {...p} path={usePathname()} />;
/** Bottom tab bar on phones. */
export const TabBar = (p: NavProps) => <TabBarView {...p} path={usePathname()} />;

/** Without the active state: the Suspense fallback while the URL is not known yet. */
export function NavLinksView({ lang, labels, path = "" }: NavProps & { path?: string }) {
  return (
    <nav className="ml-auto hidden items-center gap-1 sm:flex">
      {items(lang, labels).map(({ href, label, icon: Icon, match }) => (
        <Link
          key={href}
          href={href}
          aria-current={match(path) ? "page" : undefined}
          className={cn(
            "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
            match(path) ? "bg-paper/10 text-paper" : "text-mute hover:text-paper",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function TabBarView({ lang, labels, path = "" }: NavProps & { path?: string }) {
  return (
    <nav style={{ viewTransitionName: "tab-bar" }} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line/60 bg-abyss/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
      {items(lang, labels).map(({ href, label, icon: Icon, match }) => (
        <Link
          key={href}
          href={href}
          aria-current={match(path) ? "page" : undefined}
          className={cn("flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium", match(path) ? "text-watch" : "text-mute")}
        >
          <Icon className="size-[22px]" aria-hidden strokeWidth={match(path) ? 2.4 : 1.8} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
