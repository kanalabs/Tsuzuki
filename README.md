# Tsuzuki 続き

Fans fund short vertical dramas before production. Viewers watch them one
episode at a time and pay in yen, with no wallet and no gas. Each payment and
its split to the makers goes onchain (Soneium), so anyone can check the
revenue of a series. See [pitch.md](pitch.md) for the product and the plan.

<p align="center"><img src="docs/media/episodes.gif" width="260" alt="Cold opens and title cards from three series"><br><sub>Three series. Each episode starts with a cold open and a title card.</sub></p>

This repository is the phase 1 MVP: Japan only, reward crowdfunding only, no
revenue share to fans, and no token.

## What is in it

| Path | What |
|---|---|
| `web/` | The product: a Next.js 16 app (mobile first), Postgres, Better Auth, Stripe |
| `contracts/` | `TsuzukiLedger`: the public record of splits, milestones and payments (Foundry) |
| `compose.yaml` | Local Postgres |

## The product

- **Browse** (`/ja`): a billboard of the #1 series, then rows: continue
  watching, ranking, new, crowdfunding, and genre rows.
- **Watch** (`/ja/s/<slug>/<ep>`): a full-screen vertical feed. Swipe to the next
  episode. Episodes 1–2 are free and need no login. A locked episode shows the
  paywall in the feed: 「全話まとめ買い」 (all paid episodes, about 25% less)
  first, or one episode. After the first payment, the next purchase takes one
  tap with the saved card.
- **Crowdfunding** (`/ja/fund`, `/ja/s/<slug>/back`): all-or-nothing. A pledge saves a
  card. At the deadline, we charge every pledge if the total reaches the
  target, and nobody if it does not. A backer can cancel before the deadline.
- **Backer perks**: a backer badge (My page), all episodes free on the higher tiers,
  and a plot vote.
- **Public revenue record** (`/ja/record/<slug>`): the totals by role, each
  record with its transaction, and a check against the totals onchain.
- **Admin** (`/ja/admin`, emails in `ADMIN_EMAILS`): close a campaign, record
  production milestones, send onchain records, set episode videos.
- Japanese first, English at `/en/...`.

## Run it locally

You need Node 24, pnpm, Docker, and Foundry. ffmpeg is optional (it makes
placeholder videos).

```sh
git submodule update --init          # forge-std
docker compose up -d                 # Postgres on port 5433
cd web
pnpm install
cp .env.example .env.local           # then set BETTER_AUTH_SECRET (openssl rand -hex 32)
pnpm media:dev                       # placeholder episode videos
pnpm media:episodes                  # optional: render the 16 story episodes (about 20 min)
pnpm db:reset                        # migrate and add the fictional series
pnpm dev                             # http://localhost:3000
```

Log in with the development login (`dev@tsuzuki.test` is an admin by default).
Without Stripe keys, development builds approve payments at once.

Optional, for the onchain record:

```sh
pnpm chain:dev                       # anvil on port 8547 + deploy; writes .env.local
pnpm jobs                            # settles campaigns and sends records every 10 s
```

Restart `pnpm dev` after `chain:dev` so that it reads the new `.env.local`.

## Checks

```sh
cd web && pnpm typecheck && pnpm lint && pnpm test
cd web && pnpm db:reset && pnpm e2e  # Playwright with the system Chrome; needs a fresh seed
cd contracts && forge test
```

## Production setup

1. Postgres: set `DATABASE_URL`, then run `pnpm db:migrate`.
2. Login: LINE, Apple and Google keys. A provider shows only when its keys are set.
3. Stripe (JPY): `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and a
   webhook to `/api/stripe/webhook` for `payment_intent.succeeded`,
   `payment_intent.canceled`, `payment_intent.payment_failed`,
   `setup_intent.succeeded`, `charge.refunded` and `charge.dispute.closed`.
   Production refuses payments without Stripe keys. Payments without Stripe
   keys work only in development against a local database.
4. Video: upload episodes to Mux with a **signed** playback policy, then set the
   playback ID in `/admin`. In production, paid episodes accept only a Mux
   playback ID. Set `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_PRIVATE_KEY`.
5. Chain: deploy `TsuzukiLedger` to Minato (chain 1946) with
   `forge script script/Deploy.s.sol --rpc-url minato --broadcast`. Use a
   multisig as `OWNER` and a hot key as `RECORDER`. An owner change has two
   steps: `transferOwnership`, then `acceptOwnership` from the new owner. Then set the `CHAIN_*`,
   `LEDGER_ADDRESS` and `RECORDER_PRIVATE_KEY` variables. Keep the recorder
   funded with a little ETH for gas.
6. Cron: `vercel.json` calls `/api/cron/settle` every 10 minutes and
   `/api/cron/outbox` every minute, with `CRON_SECRET`. A cron that runs more
   than once a day needs a paid Vercel plan. On another host, call the two
   paths the same way.
7. Legal: fill in `web/src/app/[lang]/legal/page.tsx` with counsel (特定商取引法).
