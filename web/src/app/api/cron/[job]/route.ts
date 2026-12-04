import { settleDueCampaigns } from "@/lib/funding";
import { drainOutbox } from "@/lib/outbox";

const JOBS = { settle: () => settleDueCampaigns(), outbox: () => drainOutbox() };

/** Scheduled jobs. Vercel Cron (see vercel.json) or `pnpm jobs` call them. */
export async function GET(req: Request, ctx: RouteContext<"/api/cron/[job]">) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}` || !process.env.CRON_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { job } = await ctx.params;
  if (!Object.hasOwn(JOBS, job)) return new Response("Unknown job", { status: 404 });
  return Response.json(await JOBS[job as keyof typeof JOBS]());
}
