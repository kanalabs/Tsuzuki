# Tsuzuki (Product B): fan-funded micro-dramas on Soneium

- Working name: Tsuzuki (続き, "to be continued"). Trademark and domain not checked.
- Application category (form Q3): Live/Consumer. The site's Consumer/Social category lists "short-form video", "fan communities" and "UGC platforms". This category also keeps Product B away from Product A, which applies under IP/Media.
- Status: draft v3 for team review, 2026-11-19. Claims checked against sources. Items marked [CHECK] or [ASSUMPTION] are not verified.

## One-liner

Fans fund short vertical dramas (2–3 minute episodes, one season in 1–2 months) before production. Viewers pay per episode with no wallet and no gas, and each payment splits onchain to the people who made the series. Later, when a series proves demand, a licensed partner can offer fans a share of the next season's revenue.

## Why this format

- Episodes are 2–3 minutes long and vertical. A season runs for 1–2 months. The format suits phone viewing.
- Production is cheap and fast compared with TV. One industry blog puts a US vertical series at $100K–$300K and about one week of filming. Japanese costs: [CHECK with a production partner].
- Revenue starts when the episodes release, a few weeks after filming. [ASSUMPTION: confirm the timeline with a production partner.]
- Viewers already pay per episode. BUMP charges ¥97 per episode (tax included). It also uses ads, free episodes after a wait, and a subscription.

## Market (Japan and Korea)

Japan:
- emole raised ¥850M (Series A, April 2025) for its short-drama app BUMP. emole reports about 4 million downloads (July 2026, its own data). It also reports that BUMP was the top Japan-developed short-drama app by downloads in Japan from July 2025 to June 2026 (AppTweak data).
- Japanese users spent $13.22M on short-drama apps from August 2023 to June 2024 (Adjust and Sensor Tower). That is 5.13% of global revenue from 2.16% of downloads, so Japanese users pay more per download than average. The figure is small, and it is two years old.
- Nippon TV opened a vertical video division (Viral Pocket) in February 2026.
- Starto Entertainment started a vertical drama brand (エスドラ) in February 2026. It releases all episodes free on YouTube. Not every Japanese player uses pay-per-episode.

Korea:
- Chinese apps lead in-app revenue in 2026 (Sensor Tower, via DigitalToday): NetShort, DramaBox, DramaWave. The Korean app Vigloo (SpoonLabs) is fourth. Korea gives 40.5% of Vigloo's global in-app revenue.
- Korean short-drama in-app revenue grew about 28% from July to August 2026. We found no reliable total market size.
- The Korea Herald reports that short dramas are still a niche in Korea. Some experts expect 2026 to be the turning point.

Global:
- Media Partners Asia estimates ReelShort's market share at 29% and DramaBox's at 21% (outside China).

Sony:
- We found no Sony short-drama product or investment. This is a gap that Sony can fill, or a sign that Sony does not see the format as core. Ask this question early.

## Problem

- Producers: marketing costs more than production. One industry blog puts marketing at about 9 times the production cost. Media Partners Asia estimates that ReelShort spent 55% of its 2025 revenue on marketing. The apps own the audience. [ASSUMPTION: confirm the usual producer terms and revenue split in Japan.]
- Fans: they pay for each episode, but they cannot choose which series get made. Early fans get nothing when a series becomes a hit.
- Tokenized IP: a revenue-share product needs cash flows that investors can check. Today, short-drama revenue stays inside closed apps, and outside parties cannot easily verify it.

## Our insight

1. Backers are the first audience. A series that 2,000 fans fund starts with 2,000 viewers, and some of them promote it. Crowdfunding replaces part of the paid user acquisition. [ASSUMPTION: test in phase 1. Compare the cost to get one paying viewer for funded series and for other series.]
2. We record each episode payment onchain. The yen moves offchain through a payment provider, so an auditor must still match the record with the provider's statements. Revenue from YouTube, TikTok or other apps is not in the record. Even so, the record is more open than an app's private dashboard. A licensed partner can use it to offer a revenue share for the next season.

## How it works

1. A producer lists a series. The listing shows the story, a trailer or pilot episode, the budget, the funding target, the deadline, the cast, and the reward tiers.
2. Fans back the series. The app charges them only if the series reaches its target (all-or-nothing).
3. Backer rewards: a season pass, early episodes, a name in the credits, votes on plot choices, and a non-transferable backer badge.
4. The producer makes the series. Each milestone goes onchain: funded, filming started, filming finished, each episode released.
5. Release: the first episodes are free on TikTok, YouTube and Instagram as marketing. Viewers unlock the next episodes one at a time in our web player, or buy a season pass.
6. Each payment is recorded against a split contract for the producer, the writer, the cast and the platform. In phase 1, the payment provider pays out in yen according to the onchain split. Onchain payout in USDSC comes later, where counsel approves it.
7. Each series goes into Soneium's IP Registry and IP Graph with its rights holders and its revenue history.
8. Phase 2: when a series proves demand, fans can fund the next season for a share of its revenue. A licensed partner issues this product, for example as an IP Bond on the Soneium Portal. We supply the series, the revenue record and the fans. The partner handles the security. [CHECK: the Portal is curated and names no route for outside issuers. We have no contact with the Portal team or a licensed partner yet.]

User experience:
- Login with LINE, Google, Apple, or a passkey. No wallet setup.
- No gas fees (Startale account abstraction and paymaster).
- Payment in yen.

## Phase 1 scope (build only after Gate 3)

- Japan only. Japanese-language series.
- Two or three series with one production partner. Each series has [X] episodes of 2–3 minutes, released over 4–8 weeks.
- Reward crowdfunding only. No revenue share to fans.
- Yen checkout. Charge only on success.
- Web player with gasless per-episode unlocks and season passes.
- Onchain: cast and crew revenue splits, milestones, backer badges, votes, and IP Graph records.
- Apply for listings on Play Onchain and the Startale App. Sony and Startale decide the listings.

Not in phase 1: revenue share to fans, any tradable token, coins or points that work across series, Korea, our own app-store app, and our own production studio.

## Roadmap (slides only until funded)

- Revenue share: fans fund the next season of a proven series. A licensed partner issues the product, on the Soneium Portal if Soneium accepts it. In Japan, the partner must hold the correct Financial Instruments Business registration.
- Sony IP: short spin-offs or live-action shorts of Sony or partner IP. Sony Music artists supply theme songs and appear in series.
- Overseas viewers: subtitles, and USDSC payments where counsel approves them.
- Korea: series with a Korean production partner. A revenue share in Korea comes only after the token securities law is in force, and only through a licensed partner.
- Link with Product A: fans make licensed fan works (clips, art) of series characters through Product A.

## What Soneium gets (form Q18 and Q19)

- An IP pipeline: [X] new series per quarter in the IP Registry and IP Graph. Each series has an onchain revenue history.
- Possible assets for the Portal: a series with an onchain revenue record is a candidate for an IP Bond. The record helps with the main question about royalty tokens: can an investor check the cash flow? It does not answer it alone (see "Our insight").
- Repeat transactions: each episode unlock is one onchain transaction. [ASSUMPTION: the unlocks per viewer per week.]
- User inflow: each viewer and each backer gets a gasless Soneium account.

Our commitments:
- Launch natively on Soneium.
- Keep the deployment for 18 to 24 months.
- Use Startale account abstraction and paymaster.
- Publish monthly KPI reports.
- Give $SONEIUM holders a fee discount when the token launches.

## What Sony gets (form Q20)

- IP and content: a low-cost test of new stories. A hit can grow into a long series, a film, or an anime (Sony Pictures, Aniplex).
- Music: theme songs and soundtracks for Sony Music artists.
- User base: overseas viewers in phase 2.
- Distribution: Play Onchain, the Startale App, and the Soneium Portal.
- An entry into a format where Nippon TV and Starto Entertainment already make series. We found no Sony product in this format.

## Business model [NUMBERS TO SET]

- Fee on funds raised: [X]%.
- Platform share of episode revenue: [X]%. [ASSUMPTION: a lower share than the apps attracts producers. Confirm the apps' share first.]
- Phase 2: an origination fee from the licensed partner for each Portal product: [X].

Series break-even (fill in for each series with the production partner):

`paying viewers needed = (production cost + marketing cost − backer funds) ÷ net revenue per paying viewer`

## Token strategy (criterion: "a clear token economy strategy")

- Backer badge (non-transferable):
  - Access rights: early episodes, and priority on the next season.
  - Incentives: backer rank across series.
- Plot votes: governance for backers.
- Season pass: access to one series only. It is not a coin and it does not work across series.
- Revenue share: no platform token. In phase 2, each season can have its own IP Bond or IP Token, issued by a licensed partner on the Portal.
- $SONEIUM: fee discount for holders after the token launches.
- IEO: none.

## Legal design (Japan first; counsel must confirm)

- Phase 1 is rewards only. A revenue share to fans is a security in both markets:
  - Japan: a share of project profit is a collective investment scheme interest under the FIEA. An offer needs a Type II Financial Instruments Business registration. A tokenized interest is an electronically recorded transferable right (電子記録移転権利), which needs a Type I registration.
  - Korea: in 2022 the FSC ruled that Musicow's fractional music-royalty claims are investment contract securities. A fan revenue share in a drama follows the same pattern.
  - So we do not issue revenue shares. A licensed partner or the Soneium Portal issues them in phase 2.
- Episode unlocks and season passes: disclosures under the Act on Specified Commercial Transactions.
- No coins or points that work across series. Such coins are prepaid payment instruments under the Payment Services Act.
- Charge only on success. Publish a refund policy if production fails.
- Cast and crew splits are payment for work under contracts. Counsel must check the money flow (the platform collects from viewers and pays the makers) against the funds-transfer rules.
- Rights clearance: music, cast publicity rights (Korea added a publicity right to its Unfair Competition Prevention Act in 2022), and age ratings.
- No random rewards (no gacha).
- Minors: allow crypto features only for users who are 18 or older.

## Competition

- Short-drama apps: BUMP (Japan), Vigloo (Korea), ReelShort, DramaBox, NetShort, DramaWave. They own the audiences. We do not compete as an app in phase 1. We compete for producers with fan funding, a better split, and revenue that producers can check.
- Broadcaster divisions: Nippon TV's Viral Pocket and Starto's label. They are possible production partners.
- Reward crowdfunding: Makuake, CAMPFIRE, Wadiz. They fund projects but do not distribute series or settle revenue.
- Web3 short-drama platforms: Drama3 (launched September 2025) and MCSV (announced). A 2024 Chaincatcher analysis said that a significant part of the audience for Web3 short dramas is the crypto community. Our planned difference: mainstream Japanese viewers, yen payments, no wallet, and a licensed route for the revenue share.
- Be honest in the pitch: without a production partner that already has an audience, we pay the same user acquisition cost as every other app.

## Team

Strengths (all numbers are self-reported):
- Kana Paymaster on Aptos: gas sponsorship in production. [CHECK: use one checked number; the founder site and the Xyra site disagree.]
- ERC-4337 smart-wallet SDK.
- Payment and settlement engineering.
- No EVM L2 or Soneium deployment yet.

Gaps and the plan for each gap:
- No drama production experience. Plan: a letter of intent from one production partner for two or three series. [TEAM: confirm Madhu's role and network.]
- No licensed financial partner. Plan: a meeting with the Soneium Portal team or a Japanese licensed operator before Gate 2.
- No consumer content marketing. Plan: producers or creators who already have a social audience.
- No presence in Japan. Plan: a Japanese-speaking business lead or partner.

## KPIs (set the targets with Sony)

| KPI (higher is better) | Target |
|---|---|
| Series funded | [TBD] |
| Share of series that reach the funding target | [TBD] |
| Backers for each series | [TBD] |
| Paying viewers for each series | [TBD] |
| Revenue for each series | [TBD] |
| Share of viewers who watch the last episode | [TBD] |
| Share of backers who back a second series | [TBD] |

| KPI (lower is better) | Target |
|---|---|
| Cost to get one paying viewer, funded series compared with other series | [TBD] |
| Days from funding to first episode | [TBD] |

## Gates (spend only after each signal)

| Gate | Signal that we need in writing | What we release |
|---|---|---|
| 0 | None | Application, one-page site, clickable demo, and a trailer from a partner if possible. Cap this spend at [X]. |
| 1 | Selection, plus a letter of intent from one production partner for two or three series | Testnet prototype on Minato |
| 2 | Non-binding Sony term sheet (instrument, amount, tranche dates), plus a first meeting with the Portal team or a licensed partner | Legal entity, Japanese counsel, audit scope |
| 3 | Signed investment documents and the first tranche received | Phase 1 mainnet build and the first series |
| 4 | Second tranche after the agreed milestones | Revenue share through the Portal or a licensed partner, then Korea |

Stop rule: if no term sheet arrives by the end of March 2027, stop and keep the demo for other investors.

## Investment ask [AMOUNTS TO SET]

- Sony: convertible equity (J-KISS in a Japanese KK, or a SAFE), in two tranches tied to milestones. Sony money builds the platform. Backers and the production partner fund the content. [X]
- Soneium or Startale: a milestone grant for the audit, gas and marketing.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Most series do not earn back their cost | No revenue share in phase 1. In phase 2, offer a revenue share only for the next season of a series with a proven onchain revenue record. |
| High user acquisition cost | Backers as the first audience; free episodes on social media; producers with their own audience |
| An unlicensed revenue share is an illegal security offer | We never issue it. A licensed partner or the Portal issues it. |
| No production partner signs | Make the letter of intent part of Gate 1 |
| Sony sees short dramas as non-core | Ask early. Show the format as a low-cost IP test for Sony Pictures, Aniplex and Sony Music. |
| Poor or controversial content damages Sony's brand | Partner studios only in phase 1; a content policy; review before release |
| AI-generated content and rights | AI production is off by default. Use it only with consent from the rights holders and the cast. |
| Overlap with Product A | A different category; connect the two through an API |

## Application form answer guide

| Question | Answer |
|---|---|
| Q2 Project name | Tsuzuki |
| Q3 Category | Live/Consumer |
| Q4 Stage | Idea (MVP if the demo is live before you submit) |
| Q5 Website or demo | One-page site, clickable demo, and a partner trailer if possible |
| Q6 Users | 0-1,000 |
| Q7 Onchain status | Planning |
| Q8 Team | [TEAM TO CONFIRM]. Try to reach "Founder + Tech + Biz". |
| Q9 Entity | [TEAM TO CONFIRM] |
| Q10 HQ | Asia (excluding restricted countries), or Japan if you set up a Japanese KK |
| Q11 Funds raised | [TEAM TO CONFIRM] |
| Q12 Backers | [TEAM TO CONFIRM] |
| Q13 Runway | [TEAM TO CONFIRM] |
| Q14 Founder background | Startup |
| Q15 Compliance | No ties to antisocial forces |
| Q16 Token status | Not issued, planned (non-transferable backer badges; a licensed partner issues the revenue-share products, not us) |
| Q17 IEO plan | None |
| Q18 Launch plan on Soneium | Clear |
| Q19 Contribution to Soneium | User inflow; IP inflow |
| Q20 Synergy with Sony | IP/content; User base; Distribution |
| Q21 and Q22 Prior Sony contact | [TEAM: name any Sony or Soneium contact] |
| Free text | Use the one-liner, "Our insight" and "What Soneium gets". State that the team also applies with Product A. |

Do not put confidential information in the form. Sony's terms give no confidentiality for unsolicited ideas.

## Open items for the team

- Product name.
- Product lead. If possible, name a different lead from Product A.
- Madhu's role, and any production contacts in Japan or Korea.
- Production partner and the cost of one series in Japan.
- Episode price and season-pass price.
- The usual producer terms with Japanese short-drama apps.
- A licensed partner in Japan, or an introduction to the Soneium Portal team.
- Whether Sony has any short-drama plan.
- Japanese counsel.
- Entity: Japanese KK or Singapore.
- The investment amount and the cap on pre-signal spend.

## Sources

- [Sony incubation program page](https://onchain-entertainment.sony.com/en/incubation-program/)
- [Application question list (PDF)](https://onchain-entertainment.sony.com/assets/pdf/application_question_list.pdf)
- [Sony Play Onchain](https://onchain-entertainment.sony.com/en/play-onchain/)
- [The Bridge: emole raises ¥850M Series A for BUMP](https://thebridge.jp/en/2025/04/emole-operator-of-short-drama-app-bump-raises-850-million-yen-in-series-a-funding)
- [PR TIMES: BUMP download ranking and pricing](https://prtimes.jp/main/html/rd/p/000000172.000039336.html)
- [PPC Land: Japan mobile app market and short-drama spend](https://ppc.land/japan-mobile-app-market-shows-diversified-growth-with-finance-leading-surge/)
- [Cinema Today: Starto Entertainment vertical drama (エスドラ)](https://www.cinematoday.jp/news/N0153477)
- [Senal News: Nippon TV launches Viral Pocket](https://senalnews.com/en/content/nippon-tv-launches-viral-pocket-new-division-for-vertical-video)
- [Digital Today: Korean short-drama app revenue](https://www.digitaltoday.co.kr/en/view/117913/korea-short-form-drama-apps-post-record-high-august-in-app-purchase-revenue)
- [Korea Herald: Korean creators turn to short dramas](https://www.koreaherald.com/article/10875876)
- [Screen Daily: Media Partners Asia microdrama estimates](https://www.screendaily.com/news/microdrama-revenue-outside-china-to-hit-36bn-in-2026-says-report/5219165.article)
- [Filmustage: vertical drama costs](https://filmustage.com/blog/vertical-drama-explained-what-you-need-to-know-in-2026/)
- [KED Global: Musicow fractional copyrights are securities (2022)](https://amp.kedglobal.com/newsAmp/ked202204200021)
- [Cabinet Office consumer committee: fund-type crowdfunding under the FIEA](https://www.cao.go.jp/consumer/iinkai/2014/145/doc/145_140225_shiryou1-2.pdf)
- [iq.wiki: Drama3](https://iq.wiki/en/wiki/drama3)
- [Chaincatcher: Web3 short dramas](https://www.chaincatcher.com/en/article/2125349)
- [Chainwire: Soneium token and tokenized IP announcement, 2026-10-26](https://chainwire.org/2026/10/26/soneium-enters-a-new-era-of-onchain-entertainment-with-native-ecosystem-token-and-tokenized-ips-in-the-ai-era/)
- [Founder site (team numbers)](https://0xanto.xyz)
- [Soneium docs: account abstraction](https://docs.soneium.org/docs/builders/tools/account-abstraction)
