import { connection } from "next/server";
import { LoginPanel } from "@/components/login-panel";
import { Art, Reveal, Shell, Skeleton } from "@/components/brand";
import { devLoginEnabled, enabledSocialProviders } from "@/lib/auth";
import { getDict, type Lang } from "@/lib/i18n";
import { isSafePath } from "@/lib/safe-path";

type Props = PageProps<"/[lang]/login">;

export default async function LoginPage(props: Props) {
  const { lang } = await props.params;
  const t = getDict(lang);
  return (
    <Shell lang={lang as Lang}>
      <div className="relative isolate grid min-h-[calc(100svh-4rem)] place-items-center px-4 py-10 sm:py-16">
        <Art hue={262} seed="tsuzuki-login" dot={10} tone className="absolute inset-0 -z-10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-night/40 via-night/70 to-night" />
        <div className="w-full max-w-sm rounded-2xl border border-line/70 bg-night/85 p-6 shadow-2xl shadow-abyss/60 backdrop-blur-md sm:p-8">
          <p className="font-brand text-5xl leading-none text-watch" aria-hidden>
            続き
          </p>
          <h1 className="mt-5 font-display text-2xl">{t.login.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-mute">{t.login.body}</p>
          <Reveal fallback={<Skeleton className="mt-8 h-48 rounded-2xl" />}>
            <Panel {...props} />
          </Reveal>
        </div>
      </div>
    </Shell>
  );
}

async function Panel({ params, searchParams }: Props) {
  await connection();
  const { lang } = await params;
  const { next } = await searchParams;
  // Only same-site paths, so the login page cannot send a user to another site.
  const safeNext = isSafePath(next) ? next : `/${lang}`;
  return <LoginPanel lang={lang as Lang} next={safeNext} providers={enabledSocialProviders} devLogin={devLoginEnabled} />;
}
