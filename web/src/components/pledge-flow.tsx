"use client";

import { Check, CreditCard, HandHeart, Heart, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cancelPledge, confirmPledge, startPledge } from "@/app/actions";
import { yen } from "@/lib/format";
import { getDict, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { StripeForm } from "./stripe-form";
import { Button } from "@/components/ui/button";

type Tier = { id: string; name: string; amountYen: number; perks: string };
type PledgeStatus = "pending" | "active" | "charged" | "charge_failed" | "released";

export function PledgeFlow(p: {
  lang: Lang;
  slug: string;
  tiers: Tier[];
  initialTier: string | null;
  pledge: { tierName: string; amountYen: number; status: PledgeStatus } | null;
  open: boolean;
  note: string;
  savedCard: { brand: string; last4: string } | null;
  devPayments: boolean;
  publishableKey: string | null;
}) {
  const t = getDict(p.lang);
  const [tierId, setTierId] = useState(p.tiers.find((x) => x.id === p.initialTier)?.id ?? p.tiers[1]?.id ?? p.tiers[0]?.id);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const tier = p.tiers.find((x) => x.id === tierId)!;

  if (p.pledge && p.pledge.status !== "pending") {
    return (
      <div className="space-y-4">
        {p.pledge.status === "active" && (
          <div className="rounded-2xl border border-fund/30 bg-fund/10 p-6 text-center">
            <Heart className="mx-auto size-8 fill-fund text-fund" aria-hidden />
            <p className="mt-3 font-display text-xl">{t.back.thanks}</p>
            <p className="mt-2 text-sm leading-relaxed text-mute">{t.back.thanksBody}</p>
          </div>
        )}
        <div className="rounded-2xl border border-line/70 bg-surface p-5">
          <p className="text-sm text-mute">{t.back.yourPledge}</p>
          <p className="mt-1 flex items-baseline justify-between gap-3 text-lg font-bold">
            <span>{p.pledge.tierName}</span>
            <span className="tabular-nums">{yen(p.pledge.amountYen)}</span>
          </p>
          <p className={cn("mt-1 text-sm", p.pledge.status === "charge_failed" ? "text-danger" : p.pledge.status === "charged" ? "text-ok" : "text-fund")}>
            {t.back.status[p.pledge.status]}
          </p>
        </div>
        {p.pledge.status === "active" && p.open && (
          <Button variant="ghost" disabled={pending} onClick={() =>
              start(async () => {
                const r = await cancelPledge(p.slug);
                // The deadline passed while the page was open: the server refreshed the page to the closed state.
                if (!r.ok) toast.error(t.back.closed);
                else toast.success(t.back.cancelled);
              })
            } className="w-full text-mute">
            {pending ? t.player.paying : t.back.cancelPledge}
          </Button>
        )}
      </div>
    );
  }

  const submit = () =>
    start(async () => {
      setError(false);
      const r = await startPledge({ slug: p.slug, tierId, useSavedCard: !!p.savedCard });
      if (!r.ok) return setError(true);
      if (r.status === "needs_card") setClientSecret(r.clientSecret);
    });

  return (
    <div>
      <fieldset disabled={!!clientSecret} className="disabled:opacity-60">
        <legend className="mb-3 font-display text-lg">{t.back.choose}</legend>
        <div className="grid gap-3">
          {p.tiers.map((x) => {
            const on = x.id === tierId;
            return (
              <label
                key={x.id}
                className={cn(
                  "relative flex cursor-pointer gap-4 rounded-2xl border p-4 transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-watch sm:p-5",
                  on ? "border-fund bg-fund/10" : "border-line/70 bg-surface hover:border-fund/50",
                )}
              >
                <input type="radio" name="tier" value={x.id} checked={on} onChange={() => setTierId(x.id)} className="sr-only" />
                <span
                  aria-hidden
                  className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2", on ? "border-fund bg-fund text-fund-ink" : "border-line")}
                >
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-bold">{x.name}</span>
                    <span className={cn("shrink-0 font-display text-lg tabular-nums", on && "text-fund")}>{yen(x.amountYen)}</span>
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-mute">{x.perks}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className="my-5 flex gap-3 rounded-xl bg-raised/60 p-4 text-sm leading-relaxed text-paper/90">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
        <span>{p.note}</span>
      </p>

      {clientSecret && p.publishableKey ? (
        <StripeForm
          lang={p.lang}
          publishableKey={p.publishableKey}
          clientSecret={clientSecret}
          mode="setup"
          submitLabel={t.back.pay(yen(tier.amountYen))}
          onConfirmed={async () => {
            const r = await confirmPledge(clientSecret.split("_secret_")[0]);
            if (!r.ok) setError(true);
          }}
          onCancel={() => setClientSecret(null)}
        />
      ) : (
        <Button variant="fund" size="xl" disabled={pending || !p.open} onClick={submit} className="w-full">
          <HandHeart aria-hidden />
          {pending ? t.player.paying : t.back.pay(yen(tier.amountYen))}
        </Button>
      )}
      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-danger">
          {t.common.error}
        </p>
      )}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-mute">
        {p.savedCard && !p.devPayments && <CreditCard className="size-3.5" aria-hidden />}
        {p.devPayments ? t.player.devPay : p.savedCard ? `${p.savedCard.brand.toUpperCase()} •••• ${p.savedCard.last4}` : t.player.noGas}
      </p>
    </div>
  );
}
