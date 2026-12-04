"use client";

import { FlaskConical, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { getDict, type Lang } from "@/lib/i18n";
import { isSafePath } from "@/lib/safe-path";
import { Button } from "@/components/ui/button";

const LineMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5">
    <path
      fill="currentColor"
      d="M12 3C6.48 3 2 6.58 2 11c0 3.95 3.55 7.26 8.35 7.89.33.07.77.22.88.5.1.25.07.65.03.9l-.14.85c-.04.25-.2.98.86.53 1.06-.45 5.72-3.37 7.8-5.77C21.21 14.3 22 12.74 22 11c0-4.42-4.48-8-10-8z"
    />
  </svg>
);

const AppleMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5">
    <path
      fill="currentColor"
      d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
    />
  </svg>
);

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" aria-hidden className="size-5">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

const PROVIDERS: Record<"line" | "apple" | "google", { label: string; mark: ReactNode; className: string }> = {
  line: { label: "LINE", mark: <LineMark />, className: "bg-[#06c755] text-white hover:bg-[#05b34c]" },
  apple: { label: "Apple", mark: <AppleMark />, className: "border-paper/20 bg-black text-white hover:bg-black/80" },
  google: { label: "Google", mark: <GoogleMark />, className: "bg-white text-[#1f1f1f] hover:bg-white/90" },
};

const input =
  "h-11 w-full rounded-lg border border-input bg-abyss/60 px-3 text-sm text-paper outline-none transition placeholder:text-mute focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function LoginPanel({
  lang,
  next,
  providers,
  devLogin,
}: {
  lang: Lang;
  next: string;
  providers: (keyof typeof PROVIDERS)[];
  devLogin: boolean;
}) {
  const t = getDict(lang);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  // Only a same-site path. The login page checks it too; this keeps the component safe on its own.
  const to = isSafePath(next) ? next : `/${lang}`;

  const done = () => {
    router.replace(to);
    router.refresh();
  };

  const run = async (fn: () => Promise<{ error: unknown } | undefined | void>, redirects = false) => {
    setBusy(true);
    setError(false);
    // A network error throws. Without the catch, the buttons stay disabled.
    const r = await fn().catch((error: unknown) => ({ error }));
    if (r && r.error) {
      setError(true);
      setBusy(false);
    } else if (!redirects) done();
  };

  return (
    <div className="mt-7">
      <div className="space-y-3">
        {providers.map((p) => (
          <Button
            key={p}
            variant="secondary"
            size="xl"
            disabled={busy}
            onClick={() => run(() => authClient.signIn.social({ provider: p, callbackURL: to }), true)}
            className={`w-full ${PROVIDERS[p].className}`}
          >
            {PROVIDERS[p].mark}
            {t.login.with(PROVIDERS[p].label)}
          </Button>
        ))}
        <Button variant="outline" size="xl" disabled={busy} onClick={() => run(() => authClient.signIn.passkey())} className="w-full">
          <KeyRound aria-hidden />
          {t.login.passkey}
        </Button>
      </div>

      {providers.length === 0 && !devLogin && <p className="mt-4 text-sm text-danger">{t.login.noProviders}</p>}

      {devLogin && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-mute">
            <span className="h-px flex-1 bg-line" />
            <span>{t.player.or}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <form
            className="space-y-3 rounded-xl border border-dashed border-watch/40 bg-watch/5 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const email = String(f.get("email"));
              const password = String(f.get("password"));
              void run(async () => {
                const r = await authClient.signIn.email({ email, password });
                if (!r.error) return r;
                // First time: create the account.
                return authClient.signUp.email({ email, password, name: email.split("@")[0] });
              });
            }}
          >
            <p className="flex items-center gap-2 text-sm font-bold text-watch">
              <FlaskConical className="size-4" aria-hidden />
              {t.login.devTitle}
            </p>
            <label className="block space-y-1.5">
              <span className="text-xs text-mute">{t.login.email}</span>
              <input name="email" type="email" required autoComplete="email" defaultValue="dev@tsuzuki.test" className={input} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-mute">{t.login.password}</span>
              <input name="password" type="password" required minLength={8} autoComplete="current-password" className={input} />
            </label>
            <Button size="xl" disabled={busy} className="w-full">
              {t.login.submit}
            </Button>
          </form>
        </>
      )}

      {error && (
        <p role="alert" className="mt-4 text-center text-sm text-danger">
          {t.login.error}
        </p>
      )}
      <p className="mt-6 text-center text-xs leading-relaxed text-mute">
        <Link href={`/${lang}/legal`} className="underline underline-offset-2 hover:text-paper">
          {t.login.terms}
        </Link>
      </p>
    </div>
  );
}
