"use client";

import { ChevronRight, KeyRound, Languages, LogOut, type LucideIcon, Scale, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getDict, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const row = "flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium transition-colors hover:bg-raised/50 focus-visible:-outline-offset-2";

function Row({ icon: Icon, children, danger }: { icon: LucideIcon; children: ReactNode; danger?: boolean }) {
  return (
    <>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-raised", danger ? "text-danger" : "text-mute")}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className={cn("flex-1", danger && "text-danger")}>{children}</span>
      {!danger && <ChevronRight className="size-4 text-mute" aria-hidden />}
    </>
  );
}

/** Settings list on the my page: passkey, language, legal, admin, logout. */
export function AccountActions({ lang, admin }: { lang: Lang; admin: boolean }) {
  const t = getDict(lang);
  const router = useRouter();

  return (
    <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line/70 bg-surface">
      <li>
        <button
          className={row}
          onClick={async () => {
            const r = await authClient.passkey.addPasskey();
            if (r?.error) toast.error(t.common.error);
            else toast.success(t.me.passkeyAdded);
          }}
        >
          <Row icon={KeyRound}>{t.me.addPasskey}</Row>
        </button>
      </li>
      <li>
        <Link href={`/${lang === "ja" ? "en" : "ja"}/me`} className={row}>
          <Row icon={Languages}>{t.me.language}</Row>
        </Link>
      </li>
      <li>
        <Link href={`/${lang}/legal`} className={row}>
          <Row icon={Scale}>{t.legal.link}</Row>
        </Link>
      </li>
      {admin && (
        <li>
          <Link href={`/${lang}/admin`} className={row}>
            <Row icon={Wrench}>{t.me.admin}</Row>
          </Link>
        </li>
      )}
      <li>
        <button
          className={row}
          onClick={async () => {
            await authClient.signOut();
            router.replace(`/${lang}`);
            router.refresh();
          }}
        >
          <Row icon={LogOut} danger>
            {t.me.logout}
          </Row>
        </button>
      </li>
    </ul>
  );
}
