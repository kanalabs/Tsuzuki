import { Container, Shell } from "@/components/brand";
import type { Lang } from "@/lib/i18n";

// ponytail: placeholder values. Counsel must fill these in before launch (see pitch.md, "Legal design").
const ROWS: [string, string][] = [
  ["販売事業者", "[未定：法人名]"],
  ["運営責任者", "[未定]"],
  ["所在地", "[未定]（請求があれば遅滞なく開示します）"],
  ["連絡先", "[未定：メールアドレス]"],
  ["販売価格", "各作品のページと、お支払いの前に表示します（税込）。1話ごとの価格と全話まとめ買いの価格は、作品ごとに異なります"],
  ["支払方法", "クレジットカード、Apple Pay、Google Pay"],
  ["支払時期", "エピソード購入：購入時。応援：募集締切日に目標金額に達した場合のみ"],
  ["提供時期", "決済完了後すぐに視聴できます"],
  ["返品・キャンセル", "デジタルコンテンツの性質上、購入後の返金はできません。応援は締切前ならいつでも取り消せます。目標に届かなかった場合は請求しません"],
  ["制作が完了しない場合", "[未定：返金ポリシー。弁護士確認後に記載]"],
];

export default async function LegalPage({ params }: PageProps<"/[lang]/legal">) {
  const lang = (await params).lang as Lang;
  return (
    <Shell lang={lang}>
      <Container className="max-w-3xl pt-8">
        <h1 className="font-display text-2xl leading-snug sm:text-3xl">特定商取引法に基づく表記</h1>
        {lang === "en" && (
          <p className="mt-3 text-sm leading-relaxed text-mute">
            Japanese law (the Act on Specified Commercial Transactions) requires this disclosure. It is shown in Japanese only.
          </p>
        )}
        <dl className="mt-6 divide-y divide-line/70 overflow-hidden rounded-2xl border border-line/70 bg-surface text-sm">
          {ROWS.map(([k, v]) => (
            <div key={k} className="grid gap-1 px-4 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6 sm:px-6">
              <dt className="font-medium text-mute">{k}</dt>
              <dd className="leading-relaxed">{v}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Shell>
  );
}
