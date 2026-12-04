import { lang as rootLang } from "next/root-params";
import { ChevronLeft, Lock } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { PledgeFlow } from "@/components/pledge-flow";
import { BACK, Container, Empty, Poster, Reveal, Shell, Skeleton } from "@/components/brand";
import { yen } from "@/lib/format";
import { formatDate, getDict, type Lang } from "@/lib/i18n";
import { devPayments, savedCard, stripe, syncSetupIntent } from "@/lib/payments";
import { access, getSeries } from "@/lib/queries";
import { requireUser } from "@/lib/session";

type Props = PageProps<"/[lang]/s/[slug]/back">;

export default async function BackPage(props: Props) {
  return (
    <Shell lang={(await rootLang()) as Lang}>
      <Reveal
        fallback={
          <Container className="max-w-5xl pt-6" aria-hidden>
            <Skeleton className="h-96 rounded-2xl" />
          </Container>
        }
      >
        <Back {...props} />
      </Reveal>
    </Shell>
  );
}

async function Back({ params, searchParams }: Props) {
  await connection();
  const { lang: l, slug } = await params;
  const lang = l as Lang;
  const t = getDict(lang);
  const sp = await searchParams;
  const user = await requireUser(lang, `/${lang}/s/${slug}/back${typeof sp.tier === "string" ? `?tier=${sp.tier}` : ""}`);
  const s = await getSeries(slug);
  if (!s) notFound();

  // Return from a card check that left the page. Stripe confirms the result, not the URL.
  if (typeof sp.setup_intent === "string" && stripe) {
    await syncSetupIntent(sp.setup_intent).catch(() => null);
    redirect(`/${lang}/s/${slug}/back`);
  }

  const [a, card] = await Promise.all([access(user.id, s), savedCard(user.id)]);
  const pledge = a.pledge && a.pledge.status !== "released" ? a.pledge : null;
  const title = lang === "en" && s.titleEn ? s.titleEn : s.title;

  return (
    <Container className="max-w-5xl pt-5 sm:pt-8">
      <Link transitionTypes={BACK} href={`/${lang}/s/${slug}`} className="inline-flex items-center gap-1 rounded-md text-sm text-mute hover:text-paper">
        <ChevronLeft className="size-4" aria-hidden />
        {t.common.back}
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-10">
        <aside className="flex items-center gap-4 lg:block">
          <Poster title={s.title} hue={s.posterHue} seed={slug} image={s.episodes[0]?.thumbnailUrl} size="md" className="w-20 shrink-0 lg:w-full" />
          <div className="min-w-0 lg:mt-4">
            <p className="text-sm font-medium text-fund">{t.back.title}</p>
            <p className="mt-1 font-display text-xl leading-snug lg:text-2xl">{title}</p>
          </div>
        </aside>

        <div className="min-w-0">
          {s.status !== "funding" && !pledge ? (
            <Empty icon={Lock} title={t.back.closed} />
          ) : (
            <PledgeFlow
              lang={lang}
              slug={slug}
              tiers={s.tiers.map((x) => ({
                id: x.id,
                name: lang === "en" && x.nameEn ? x.nameEn : x.name,
                amountYen: x.amountYen,
                perks: lang === "en" && x.perksEn ? x.perksEn : x.perks,
              }))}
              initialTier={typeof sp.tier === "string" ? sp.tier : null}
              pledge={pledge && { tierName: lang === "en" && pledge.tierNameEn ? pledge.tierNameEn : pledge.tierName, amountYen: pledge.amountYen, status: pledge.status }}
              open={s.status === "funding"}
              note={t.funding.allOrNothing(yen(s.targetYen), formatDate(s.deadline, lang))}
              savedCard={card && { brand: card.brand, last4: card.last4 }}
              devPayments={devPayments()}
              publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? null}
            />
          )}
        </div>
      </div>
    </Container>
  );
}
