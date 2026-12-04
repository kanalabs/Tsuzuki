"use client";

import { CreditCard, Loader2, LogIn, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { confirmPurchase, startPurchase } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { yen } from "@/lib/format";
import { getDict, type Lang } from "@/lib/i18n";
import { getStripe, StripeForm } from "./stripe-form";

type Checkout = { clientSecret: string; paymentIntentId: string; label: string; kind: "episode" | "pass" };

export type PayProps = {
  lang: Lang;
  slug: string;
  /** The locked episode the viewer is on. The series page passes the first paid episode. */
  ep: number;
  prices: { episode: number; pass: number };
  /** Paid episodes the viewer does not own yet. It gives the saving of 全話まとめ買い. */
  unownedPaid: number;
  loggedIn: boolean;
  savedCard: { brand: string; last4: string } | null;
  devPayments: boolean;
  publishableKey: string | null;
  /** Show only the all-episodes purchase (series page). */
  passOnly?: boolean;
  /** Where to come back to after login or 3-D Secure. */
  returnPath: string;
};

/**
 * Purchase buttons. The all-episodes purchase comes first: it is the better
 * deal for anyone who is past the free episodes, and it is one decision
 * instead of one per episode.
 */
export function PayPanel(p: PayProps) {
  const t = getDict(p.lang);
  const router = useRouter();
  const [pending, start] = useTransition();
  // The purchase that is in progress, so only its button shows the spinner.
  const [busy, setBusy] = useState<"episode" | "pass" | null>(null);
  const [error, setError] = useState(false);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const saving = p.unownedPaid * p.prices.episode - p.prices.pass;
  const passLabel = t.player.unlockPass(yen(p.prices.pass));
  const oneLabel = t.player.unlockOne(yen(p.prices.episode));

  if (!p.loggedIn) {
    return (
      <div>
        {/* The price comes before the login, so nobody logs in only to find out the cost. */}
        {!p.passOnly && (
          <p className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-paper/80">
            <span>{t.series.perEpPrice(yen(p.prices.episode))}</span>
            <span>{t.series.passPrice(yen(p.prices.pass))}</span>
          </p>
        )}
        <Button asChild size="xl" className="w-full">
          <Link href={`/${p.lang}/login?next=${encodeURIComponent(p.returnPath)}`}>
            <LogIn aria-hidden />
            {p.passOnly ? t.player.loginToBuy : t.player.loginToWatch}
          </Link>
        </Button>
        <p className="mt-3 text-center text-xs text-paper/60">{t.player.noGas}</p>
      </div>
    );
  }

  const done = (kind: "episode" | "pass") =>
    void toast.success(kind === "pass" ? t.player.boughtPass(yen(p.prices.pass)) : t.player.boughtOne(p.ep, yen(p.prices.episode)));

  // It throws when the server does not accept the payment, so StripeForm shows the error in the form.
  const finish = async (paymentIntentId: string, kind: "episode" | "pass") => {
    const r = await confirmPurchase(paymentIntentId);
    if (!r.ok) throw new Error("confirm failed");
    setCheckout(null);
    done(kind);
  };

  const buy = (kind: "episode" | "pass", label: string) =>
    start(async () => {
      setBusy(kind);
      setError(false);
      const r = await startPurchase({ slug: p.slug, kind, ep: p.ep, useSavedCard: !!p.savedCard, returnPath: p.returnPath });
      if (!r.ok) {
        if (r.error === "login") router.push(`/${p.lang}/login?next=${encodeURIComponent(p.returnPath)}`);
        else if (r.error === "owned") router.refresh();
        else setError(true);
        return;
      }
      if (r.status === "paid") {
        done(kind);
        return;
      } // The action refreshed the page, so the video appears in place.
      if (r.status === "needs_action") {
        // A saved card that needs 3-D Secure.
        const stripe = await getStripe(p.publishableKey!);
        const res = await stripe?.handleNextAction({ clientSecret: r.clientSecret });
        if (res?.error) setError(true);
        else await finish(r.paymentIntentId, kind).catch(() => setError(true));
        return;
      }
      setCheckout({ clientSecret: r.clientSecret, paymentIntentId: r.paymentIntentId, label, kind });
    });

  if (checkout && p.publishableKey) {
    return (
      <div className="max-h-[70dvh] overflow-y-auto rounded-xl bg-surface p-4">
        <StripeForm
          lang={p.lang}
          publishableKey={p.publishableKey}
          clientSecret={checkout.clientSecret}
          mode="payment"
          submitLabel={checkout.label}
          onConfirmed={() => finish(checkout.paymentIntentId, checkout.kind)}
          onCancel={() => setCheckout(null)}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        {!p.passOnly && saving > 0 && (
          <span className="absolute -top-2.5 right-4 z-10 inline-flex items-center gap-1 rounded-full bg-fund px-2 py-0.5 text-[11px] font-bold text-fund-ink">
            <Sparkles className="size-3" aria-hidden />
            {t.player.recommended}
          </span>
        )}
        <Button size="xl" className="w-full" disabled={pending} onClick={() => buy("pass", passLabel)}>
          {pending && busy === "pass" ? <Loader2 className="animate-spin" aria-hidden /> : <Play className="fill-current" aria-hidden />}
          {pending && busy === "pass" ? t.player.paying : passLabel}
        </Button>
      </div>
      {saving > 0 && <p className="mt-2 text-center text-xs font-medium text-watch">{t.series.saving(yen(saving))}</p>}

      {!p.passOnly && (
        <>
          <div className="my-3 flex items-center gap-3 text-xs text-paper/50">
            <span className="h-px flex-1 bg-paper/15" />
            {t.player.or}
            <span className="h-px flex-1 bg-paper/15" />
          </div>
          <Button variant="glass" size="xl" className="w-full" disabled={pending} onClick={() => buy("episode", oneLabel)}>
            {pending && busy === "episode" && <Loader2 className="animate-spin" aria-hidden />}
            {pending && busy === "episode" ? t.player.paying : oneLabel}
          </Button>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-danger">
          {t.player.payFailed}
        </p>
      )}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-paper/60">
        {p.savedCard && !p.devPayments && <CreditCard className="size-3.5" aria-hidden />}
        {p.devPayments
          ? t.player.devPay
          : p.savedCard
            ? t.player.payWith(`${p.savedCard.brand.toUpperCase()} •••• ${p.savedCard.last4}`)
            : t.player.noGas}
      </p>
    </div>
  );
}
