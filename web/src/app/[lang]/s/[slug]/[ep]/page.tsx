import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageTransition } from "@/components/brand";
import { Loader2 } from "lucide-react";
import { EpisodeFeed } from "@/components/episode-feed";
import { db } from "@/lib/db";
import { episodes } from "@/lib/db/schema";
import { getDict, type Lang } from "@/lib/i18n";
import { devPayments, savedCard, stripe, syncPaymentIntent } from "@/lib/payments";
import { access, canWatch, getSeries, unownedPaid } from "@/lib/queries";
import { getUser } from "@/lib/session";
import { playbackUrl } from "@/lib/video";

type Props = PageProps<"/[lang]/s/[slug]/[ep]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug, ep } = await params;
  const s = await getSeries(slug);
  if (!s) return {};
  return { title: `${lang === "en" && s.titleEn ? s.titleEn : s.title} ${getDict(lang).player.episode(Number(ep))}` };
}

export default function PlayerPage(props: Props) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div className="grid h-dvh place-items-center bg-abyss" role="status">
            <Loader2 className="size-8 animate-spin text-mute" aria-hidden />
          </div>
        }
      >
        <Player {...props} />
      </Suspense>
    </PageTransition>
  );
}

async function Player({ params, searchParams }: Props) {
  await connection();
  const { lang, slug, ep: epParam } = await params;
  const start = Number(epParam);
  const s = await getSeries(slug);
  if (!s || !Number.isInteger(start) || start < 1 || start > s.episodeCount) notFound();
  if (s.status !== "streaming") redirect(`/${lang}/s/${slug}`);

  // Return from a payment method that redirects (for example 3-D Secure). Stripe confirms the result, not the URL.
  const { payment_intent } = await searchParams;
  if (typeof payment_intent === "string" && stripe) {
    // A bad value in the URL must not break the page. The webhook is the backup for a real one.
    await syncPaymentIntent(payment_intent).catch(() => null);
    redirect(`/${lang}/s/${slug}/${start}`);
  }

  const user = await getUser();
  const [a, card, rows] = await Promise.all([
    access(user?.id ?? null, s),
    user ? savedCard(user.id) : null,
    db.select().from(episodes).where(eq(episodes.seriesId, s.id)).orderBy(asc(episodes.number)),
  ]);

  return (
    <EpisodeFeed
      lang={lang as Lang}
      slug={s.slug}
      title={lang === "en" && s.titleEn ? s.titleEn : s.title}
      posterTitle={s.title}
      hue={s.posterHue}
      startEp={start}
      // The video URL goes to the browser only when the viewer may watch the episode.
      episodes={rows.map((e) => ({
        number: e.number,
        title: (lang === "en" && e.titleEn) || e.title,
        src: canWatch(s, a, e.number) ? playbackUrl(e) : null,
        thumbnail: e.thumbnailUrl,
      }))}
      prices={{ episode: s.episodePriceYen, pass: s.passPriceYen }}
      unownedPaid={unownedPaid(s, a)}
      loggedIn={!!user}
      savedCard={card && { brand: card.brand, last4: card.last4 }}
      devPayments={devPayments()}
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? null}
    />
  );
}
