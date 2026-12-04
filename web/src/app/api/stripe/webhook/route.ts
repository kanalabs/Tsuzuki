import { markPledgeFailed, markRefunded, stripe, syncPaymentIntent, syncSetupIntent } from "@/lib/payments";

/**
 * Stripe webhook. It is the backup path: the client also confirms each payment,
 * so a slow webhook does not keep a viewer waiting. Both paths are idempotent.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Stripe is not configured", { status: 501 });

  let event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "payment_intent.succeeded":
    case "payment_intent.canceled":
      // Purchases and pledge charges (metadata.pledgeId) both.
      await syncPaymentIntent(event.data.object.id);
      break;
    case "payment_intent.payment_failed": {
      // A pledge charge that failed after "processing". A declined purchase stays open, so the viewer can try again.
      const pledgeId = event.data.object.metadata.pledgeId;
      if (pledgeId) await markPledgeFailed(pledgeId);
      break;
    }
    case "setup_intent.succeeded":
      await syncSetupIntent(event.data.object.id);
      break;
    case "charge.refunded": {
      // ponytail: a partial refund keeps the purchase. A refunded pledge charge keeps its pledge (refunds are manual).
      const c = event.data.object;
      if (c.amount_refunded === c.amount && typeof c.payment_intent === "string") await markRefunded(c.payment_intent);
      break;
    }
    case "charge.dispute.closed": {
      // Only a lost dispute takes the money back. Access stays during the dispute.
      const d = event.data.object;
      if (d.status === "lost" && typeof d.payment_intent === "string") await markRefunded(d.payment_intent);
      break;
    }
  }
  return new Response(null, { status: 204 });
}
