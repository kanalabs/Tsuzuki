"use client";

import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
// "pure" does not add the Stripe script on import; it loads only when a checkout opens.
import { loadStripe } from "@stripe/stripe-js/pure";
import type { Stripe } from "@stripe/stripe-js";
import { useState } from "react";
import { getDict, type Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

let stripePromise: Promise<Stripe | null> | null = null;
export const getStripe = (key: string) => (stripePromise ??= loadStripe(key));

/**
 * Card, Apple Pay and Google Pay entry for a PaymentIntent ("payment") or a
 * SetupIntent ("setup"). It calls `onConfirmed` after Stripe accepts the
 * details. The server then checks the result with Stripe.
 */
export function StripeForm(props: {
  lang: Lang;
  publishableKey: string;
  clientSecret: string;
  mode: "payment" | "setup";
  submitLabel: string;
  onConfirmed: () => Promise<void> | void;
  onCancel: () => void;
}) {
  return (
    <Elements
      stripe={getStripe(props.publishableKey)}
      options={{
        clientSecret: props.clientSecret,
        locale: props.lang,
        // Stripe cannot read CSS variables. These hex values copy the tokens in globals.css.
        // Pink for a pledge card check ("setup"), yellow for an episode payment.
        appearance: {
          theme: "night",
          variables: {
            colorPrimary: props.mode === "setup" ? "#ff7a93" : "#ffc53d",
            colorBackground: "#1e2146",
            colorText: "#f4efe6",
            colorTextSecondary: "#a4a7d0",
            colorDanger: "#ff6b6b",
            borderRadius: "10px",
          },
        },
      }}
    >
      <Inner {...props} />
    </Elements>
  );
}

function Inner({ lang, mode, submitLabel, onConfirmed, onCancel }: Parameters<typeof StripeForm>[0]) {
  const t = getDict(lang);
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);
    // return_url is only for payment methods that must leave the page (for example 3-D Secure in some banks).
    const confirmParams = { return_url: window.location.href };
    const { error } =
      mode === "payment"
        ? await stripe.confirmPayment({ elements, confirmParams, redirect: "if_required" })
        : await stripe.confirmSetup({ elements, confirmParams, redirect: "if_required" });
    if (error) {
      setError(error.message ?? t.player.payFailed);
      setBusy(false);
      return;
    }
    try {
      await onConfirmed();
    } catch {
      setError(t.player.payFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <PaymentElement options={{ layout: "tabs", wallets: { applePay: "auto", googlePay: "auto" } }} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button variant={mode === "setup" ? "fund" : "default"} size="xl" disabled={!stripe || busy} className="w-full">
        {busy ? t.player.paying : submitLabel}
      </Button>
      <Button type="button" variant="ghost" onClick={onCancel} className="w-full text-mute">
        {t.player.cancel}
      </Button>
    </form>
  );
}
