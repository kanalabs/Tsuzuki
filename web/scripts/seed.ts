/**
 * Development data. Fictional series, studios and cast.
 *   pnpm db:seed           add the data to an empty database
 *   pnpm db:reset          drop everything, migrate, then seed
 * Refuses to run against a database that is not on localhost.
 *
 * Episodes come from public/media/manifest.json (`pnpm media:episodes`) when a
 * series has rendered episodes, else from the placeholder clips (`pnpm media:dev`).
 */
import { existsSync, readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, pg } from "../src/lib/db";
import { episodes, milestones, pledges, purchases, series, tiers, user, type Split } from "../src/lib/db/schema";
import { registerOnchain } from "../src/lib/funding";
import { enqueue } from "../src/lib/outbox";

const DAY = 86_400_000;
const now = Date.now();
const FREE = 2;
const PRICE = 97;

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("seed runs only against a localhost database");
}

const SPLITS: Split[] = [
  { role: "producer", bps: 5000 },
  { role: "writer", bps: 1500 },
  { role: "cast", bps: 2500 },
  { role: "platform", bps: 1000 },
];

const TIERS = [
  {
    name: "サポーター", nameEn: "Supporter", amountYen: 1000, includesPass: false, sort: 0,
    perks: "応援者バッジ、エンドロールへのお名前掲載、応援者投票への参加",
    perksEn: "A backer badge, your name in the end credits, and a vote on the story",
  },
  {
    name: "ファン", nameEn: "Fan", amountYen: 3000, includesPass: true, sort: 1,
    perks: "サポーターの特典に加えて、配信後に全話を追加料金なしで視聴",
    perksEn: "Everything in Supporter, plus every episode at no extra cost after release",
  },
  {
    name: "パトロン", nameEn: "Patron", amountYen: 10000, includesPass: true, sort: 2,
    perks: "ファンの特典に加えて、サイン入りスチール写真、キャストとのオンライン交流会への参加",
    perksEn: "Everything in Fan, plus a signed still and an online meet-up with the cast",
  },
];

type Manifest = Record<string, { episodes: { number: number; title: string; durationSec: number }[] }>;
const MANIFEST: Manifest = existsSync("public/media/manifest.json")
  ? JSON.parse(readFileSync("public/media/manifest.json", "utf8"))
  : {};

type Status = "funding" | "production" | "streaming";
type Ms = "funded" | "filming_started" | "filming_finished" | "episodes_released";
type SeedSeries = {
  slug: string;
  title: string;
  titleEn: string;
  logline: string;
  loglineEn: string;
  genre: string;
  producer: string;
  producerEn: string;
  cast: string;
  /** Romanized names in Western order, separated by ", ". */
  castEn: string;
  hue: number;
  status: Status;
  target: number;
  /** Deadline in days from now. Negative = in the past. */
  deadlineDays: number;
  backers: number;
  /** Paid purchases to make (streaming only). Drives the ranking. */
  sales?: number;
  /** Days ago the series opened. Drives "new". */
  ageDays: number;
  poll?: { question: string; options: string[]; questionEn: string; optionsEn: string[] };
  /** One title per episode. The episode count is its length. Rendered media titles win. */
  episodeTitles: string[];
  /** Same length and order as episodeTitles. */
  episodeTitlesEn: string[];
};

/** English titles of the rendered episodes (media/series/*.js), keyed by the Japanese title. */
// ponytail: a map here, not in the manifest. Move it into media/series when render.ts writes titleEn.
const RENDERED_EN: Record<string, string> = {
  "0時の客": "The Midnight Customer", "減っていく数字": "The Countdown", "鮭おにぎりの記憶": "The Salmon Rice Ball",
  "来なかった夜": "The Night She Didn't Come", "ゼロの約束": "A Promise at Zero",
  "壁の向こうの声": "A Voice Through the Wall", "秘密協定": "The Secret Pact", "壁越しのレッスン": "Lessons Through the Wall",
  "隣の部屋の嘘": "The Lie Next Door", "推しじゃなくて": "More Than My Idol",
  "ブレンドの謎": "The House Blend Mystery", "置き忘れた傘": "The Forgotten Umbrella", "二杯目の砂糖": "Sugar in the Second Cup",
  "閉店後の客": "After Hours", "古いレシート": "An Old Receipt", "窓際の常連": "The Regular by the Window",
};

const RELEASED: Ms[] = ["funded", "filming_started", "filming_finished", "episodes_released"];

const SERIES: SeedSeries[] = [
  // ---------- streaming: romance (ラブストーリー, ラブコメ, 青春) ----------
  {
    slug: "shinya-konbini", title: "深夜0時のコンビニ", titleEn: "The Midnight Konbini", genre: "ラブストーリー", hue: 265,
    logline: "深夜バイトの大学生と、毎晩0時ちょうどに同じおにぎりを買いに来る客。彼女がレシートに残す数字の意味とは。",
    loglineEn: "Every night at midnight, the same woman buys the same rice ball. The student on the register starts to decode the numbers she leaves on her receipts.",
    producer: "夜行社", cast: "高橋湊、中村ひより", status: "streaming", target: 1_800_000, deadlineDays: -50,
    producerEn: "Yakosha", castEn: "Minato Takahashi, Hiyori Nakamura",
    backers: 520, sales: 610, ageDays: 12,
    episodeTitles: ["0時の鮭おにぎり", "レシートの数字", "来なかった夜", "数字の答え", "午前0時の告白"],
    episodeTitlesEn: ["The Midnight Rice Ball", "Numbers on a Receipt", "The Night She Didn't Come", "What the Numbers Mean", "A Midnight Confession"],
  },
  {
    slug: "oshi-no-rinjin", title: "推しの隣人", titleEn: "The Idol Next Door", genre: "ラブコメ", hue: 330,
    logline: "引っ越し先の隣人は、推しているアイドル本人だった。壁一枚をはさんだ、秘密の関係が始まる。",
    loglineEn: "Her new next-door neighbor is the idol she adores. A secret romance begins, one thin wall apart.",
    producer: "スタジオひかり", cast: "山口まどか、木村蒼", status: "streaming", target: 2_000_000, deadlineDays: -45,
    producerEn: "Studio Hikari", castEn: "Madoka Yamaguchi, Sou Kimura",
    backers: 700, sales: 740, ageDays: 6,
    episodeTitles: ["壁の向こうの歌声", "ゴミ出しの朝", "ふたりの約束", "週刊誌の影", "壁一枚の距離"],
    episodeTitlesEn: ["A Voice Through the Wall", "Trash Day", "Our Promise", "The Tabloids Close In", "One Wall Apart"],
  },
  {
    slug: "keiyaku-kekkon", title: "契約結婚は三ヶ月", titleEn: "Married for Three Months", genre: "ラブストーリー", hue: 340,
    logline: "祖母を安心させるための、三ヶ月だけの結婚。ルールは三つ。ひとつめは、本気にならないこと。",
    loglineEn: "A three-month marriage, just to put Grandma's mind at ease. Rule number one: don't fall in love.",
    producer: "雲ピクチャーズ", cast: "藤井沙耶、長谷川陸", status: "streaming", target: 3_000_000, deadlineDays: -120,
    producerEn: "Kumo Pictures", castEn: "Saya Fujii, Riku Hasegawa",
    backers: 910, sales: 480, ageDays: 70,
    episodeTitles: ["三つのルール", "祖母への挨拶", "ひとつ屋根の下", "偽物の指輪", "ルール違反", "元恋人の来訪", "祖母の入院", "本当のことを", "契約満了の日", "四つめのルール"],
    episodeTitlesEn: ["Three Rules", "Meeting Grandma", "Under One Roof", "The Fake Ring", "Breaking the Rules", "The Ex Drops By", "Grandma in the Hospital", "The Truth", "The Day the Contract Ends", "Rule Number Four"],
  },
  {
    slug: "hanabi-no-natsu", title: "花火の夏、もう一度", titleEn: "One More Summer of Fireworks", genre: "青春", hue: 215,
    logline: "十年前の夏祭りの夜に戻れたら。高校の同級生たちが、言えなかった一言をもう一度探しに行く。",
    loglineEn: "What if they could go back to that festival night ten years ago? Old classmates go looking for the words they never said.",
    producer: "雲ピクチャーズ", cast: "上田海斗、小松さくら", status: "streaming", target: 2_000_000, deadlineDays: -30,
    producerEn: "Kumo Pictures", castEn: "Kaito Ueda, Sakura Komatsu",
    backers: 560, sales: 330, ageDays: 3,
    episodeTitles: ["十年ぶりの招待状", "夏祭りの夜へ", "言えなかった一言", "あの日の浴衣", "変えられること", "最後の花火", "戻らない夏", "もう一度、夏"],
    episodeTitlesEn: ["An Invitation, Ten Years Later", "Back to Festival Night", "The Words I Never Said", "That Summer's Yukata", "What We Can Change", "The Last Firework", "The Summer That Won't Return", "Summer, Once More"],
  },
  {
    slug: "ame-no-hi-dake", title: "雨の日にだけ、きみに会う", titleEn: "Only When It Rains", genre: "ラブストーリー", hue: 190,
    logline: "雨の日にだけ駅前の古書店に現れる彼。晴れた日には、店の誰も彼のことを覚えていない。",
    loglineEn: "He only shows up at the station bookshop when it rains. On sunny days, nobody there remembers him.",
    producer: "スタジオ灯", cast: "椎名透、早川ことね", status: "streaming", target: 2_000_000, deadlineDays: -48,
    producerEn: "Studio Akari", castEn: "Toru Shiina, Kotone Hayakawa",
    backers: 590, sales: 340, ageDays: 18,
    episodeTitles: ["雨宿りの古書店", "晴れの日の不在", "梅雨入り", "濡れたしおり", "彼のいない店", "傘を貸す理由", "梅雨明け前", "雨上がりの約束"],
    episodeTitlesEn: ["Shelter in the Bookshop", "Gone on Sunny Days", "Rainy Season Begins", "The Wet Bookmark", "The Shop Without Him", "Why I Lend Umbrellas", "Before the Rains End", "A Promise After the Rain"],
  },
  {
    slug: "shanai-renai", title: "社内恋愛禁止令", titleEn: "No Office Romance", genre: "ラブコメ", hue: 300,
    logline: "社内恋愛を禁じた人事部の鬼課長が、新入社員に恋をした。その規則を作ったのは、彼女自身だ。",
    loglineEn: "The HR chief who banned office romance falls for the new hire. She wrote the rule herself.",
    producer: "マルイチ映像", cast: "三宅玲子、瀬川颯", status: "streaming", target: 2_600_000, deadlineDays: -74,
    producerEn: "Maruichi Films", castEn: "Reiko Miyake, Hayate Segawa",
    backers: 780, sales: 690, ageDays: 44,
    episodeTitles: ["禁止令、発令", "新人研修", "鬼課長の弱点", "残業の二人", "社内報の噂", "匿名の通報", "社員旅行", "規則第七条", "懲戒会議", "禁止令、撤回"],
    episodeTitlesEn: ["The Ban Begins", "New Hire Training", "The Boss's Weak Spot", "Working Late Together", "Office Gossip", "An Anonymous Tip", "The Company Trip", "Rule Seven", "The Disciplinary Hearing", "The Ban Is Lifted"],
  },
  {
    slug: "hososhitsu", title: "放送室のラブレター", titleEn: "Lunchtime Love Letters", genre: "青春", hue: 50,
    logline: "昼の校内放送に毎日届く、差出人のない恋の相談。放送部の二人は、書いた人を探し始める。",
    loglineEn: "Every day, an unsigned love letter reaches the school's lunchtime radio show. Two club members set out to find who writes them.",
    producer: "小春座", cast: "立花ゆう、小野寺陽", status: "streaming", target: 1_500_000, deadlineDays: -40,
    producerEn: "Koharuza", castEn: "Yu Tachibana, Akira Onodera",
    backers: 430, sales: 120, ageDays: 11,
    episodeTitles: ["差出人不明", "最初の一通", "筆跡を追え", "三年二組の噂", "嘘の手紙", "放送事故", "書いたのは誰", "最後の放送"],
    episodeTitlesEn: ["No Sender", "The First Letter", "Follow the Handwriting", "Rumors in Class 3-2", "The Fake Letter", "On-Air Mishap", "Who Wrote It?", "The Final Broadcast"],
  },
  {
    slug: "motokare-speech", title: "元カレの結婚式で、友人代表", titleEn: "A Toast to My Ex", genre: "ラブコメ", hue: 140,
    logline: "頼まれたのは、元カレの結婚式の友人代表スピーチ。断れない理由と、言えない本音がある。",
    loglineEn: "She's been asked to give the toast at her ex's wedding. She can't say no, and she can't say what she really thinks.",
    producer: "青葉フィルム", cast: "浅野みなみ、藤崎遼", status: "streaming", target: 1_600_000, deadlineDays: -105,
    producerEn: "Aoba Film", castEn: "Minami Asano, Ryo Fujisaki",
    backers: 470, sales: 400, ageDays: 76,
    episodeTitles: ["まさかの依頼", "原稿、一行目", "新婦との対面", "前夜の電話", "披露宴、開宴", "本当のスピーチ"],
    episodeTitlesEn: ["An Unlikely Request", "The First Line", "Meeting the Bride", "The Night-Before Call", "The Reception Begins", "The Real Speech"],
  },
  {
    slug: "rikon-todoke", title: "離婚届は金曜日に", titleEn: "Divorce on Friday", genre: "ラブストーリー", hue: 350,
    logline: "離婚届を出すのは金曜日。最後の一週間、夫婦は出会った頃の場所を一日ずつ訪ねる。",
    loglineEn: "They'll file for divorce on Friday. Until then, the couple spends each day at a place where their story began.",
    producer: "北窓プロダクション", cast: "片桐修、水野千尋", status: "streaming", target: 2_200_000, deadlineDays: -32,
    producerEn: "Kitamado Productions", castEn: "Osamu Katagiri, Chihiro Mizuno",
    backers: 640, sales: 160, ageDays: 1,
    episodeTitles: ["日曜日、決めた日", "月曜日の喫茶店", "火曜日の映画館", "水曜日の海", "木曜日の旧居", "金曜日の朝", "役所の窓口", "それからの二人"],
    episodeTitlesEn: ["Sunday: The Decision", "Monday: The Café", "Tuesday: The Movies", "Wednesday: The Sea", "Thursday: Our First Home", "Friday Morning", "At City Hall", "After"],
  },

  // ---------- streaming: thrill (ミステリー, サスペンス, クライム, ホラー) ----------
  {
    slug: "kissaten-tantei", title: "喫茶店探偵", titleEn: "The Café Detective", genre: "ミステリー", hue: 24,
    logline: "引退した刑事が営む小さな喫茶店。客はひとつずつ小さな謎を持ってくる。そして、大きな謎がひとつ。",
    loglineEn: "A retired detective runs a tiny café. Every customer brings him a small mystery. One brings a big one.",
    producer: "スタジオひかり", cast: "小田健二、佐藤芽衣", status: "streaming", target: 2_200_000, deadlineDays: -75,
    producerEn: "Studio Hikari", castEn: "Kenji Oda, Mei Sato",
    backers: 640, sales: 520, ageDays: 40,
    episodeTitles: ["ブレンドと失くし物", "砂糖を入れない客", "閉店後のノック", "古い事件簿", "最後の一杯", "真相はカップの底に"],
    episodeTitlesEn: ["House Blend and a Lost Thing", "No Sugar", "A Knock After Closing", "The Old Case File", "The Last Cup", "The Truth at the Bottom of the Cup"],
  },
  {
    slug: "fukushu-no-hisho", title: "復讐の秘書", titleEn: "The Secretary's Revenge", genre: "サスペンス", hue: 0,
    logline: "父の会社を奪った社長の秘書になった。完璧な笑顔の裏で、計画は一日ずつ進んでいく。",
    loglineEn: "She became the personal secretary of the man who stole her father's company. Behind her perfect smile, the plan moves forward day by day.",
    producer: "夜行社", cast: "石原玲奈、坂口誠", status: "streaming", target: 3_000_000, deadlineDays: -95,
    producerEn: "Yakosha", castEn: "Rena Ishihara, Makoto Sakaguchi",
    backers: 820, sales: 430, ageDays: 55,
    episodeTitles: ["採用面接", "完璧な笑顔", "社長室の金庫", "二重帳簿", "味方か敵か", "父の手紙", "株主総会前夜", "仮面が落ちる", "最後の一手", "秘書の辞表"],
    episodeTitlesEn: ["The Interview", "The Perfect Smile", "The Safe in the CEO's Office", "Two Sets of Books", "Friend or Foe", "Father's Letter", "The Night Before the Shareholders", "The Mask Slips", "The Final Move", "Her Resignation"],
  },
  {
    slug: "room-203", title: "怪談アパート203号室", titleEn: "Room 203", genre: "ホラー", hue: 160,
    logline: "家賃一万円の部屋。前の住人が残したのは、毎晩3時に鳴るインターホンの記録だけ。",
    loglineEn: "A room for 10,000 yen a month. The last tenant left only a log of an intercom that buzzes at 3 a.m.",
    producer: "マルイチ映像", cast: "森本健太、斉藤ゆかり", status: "streaming", target: 1_200_000, deadlineDays: -80,
    producerEn: "Maruichi Films", castEn: "Kenta Morimoto, Yukari Saito",
    backers: 380, sales: 280, ageDays: 48,
    episodeTitles: ["家賃一万円", "午前3時のチャイム", "前の住人", "記録の続き", "隣は空き部屋", "モニターの顔", "203号室の過去", "最後の記録"],
    episodeTitlesEn: ["10,000 Yen a Month", "The 3 a.m. Buzzer", "The Last Tenant", "The Log Continues", "The Empty Room Next Door", "The Face on the Monitor", "Room 203's Past", "The Final Entry"],
  },
  {
    slug: "dorobo-kyodai", title: "泥棒兄弟", titleEn: "The Thief Brothers", genre: "クライム", hue: 100,
    logline: "盗むのは悪人の金だけ。そう決めた兄弟に、最後の依頼が届く。依頼人は、警察だった。",
    loglineEn: "Two brothers who only rob bad people. Then they get one last job, and the client is the police.",
    producer: "夜行社", cast: "原田翔、原田蓮", status: "streaming", target: 2_500_000, deadlineDays: -90,
    producerEn: "Yakosha", castEn: "Sho Harada, Ren Harada",
    backers: 690, sales: 260, ageDays: 52,
    episodeTitles: ["悪人専門の泥棒", "兄弟の掟", "警察からの依頼", "標的は代議士", "下見の三日間", "弟がついた嘘", "金庫破りの夜", "仕組まれた罠", "兄の決断", "最後の盗み"],
    episodeTitlesEn: ["We Only Rob Crooks", "The Brothers' Code", "A Job from the Police", "Target: A Politician", "Three Days of Casing", "Little Brother's Lie", "The Safecracking Night", "A Setup", "Big Brother's Choice", "The Last Job"],
  },
  {
    slug: "wasuremono", title: "忘れ物係の推理", titleEn: "Lost and Found", genre: "ミステリー", hue: 180,
    logline: "駅の忘れ物センターに、持ち主の来ない落とし物が集まる。係員はその中に、事件の気配を見つける。",
    loglineEn: "Unclaimed things pile up at a station's lost-and-found. One clerk can read the crimes hidden inside them.",
    producer: "スタジオ灯", cast: "今村慎吾、白井ほのか", status: "streaming", target: 1_700_000, deadlineDays: -56,
    producerEn: "Studio Akari", castEn: "Shingo Imamura, Honoka Shirai",
    backers: 500, sales: 310, ageDays: 26,
    episodeTitles: ["片方だけの手袋", "取りに来ない男", "鍵つきの日記", "三番線の傘", "保管期限", "持ち主の名前", "忘れられた理由", "落とし物の帰り道"],
    episodeTitlesEn: ["One Glove", "The Man Who Never Came Back", "The Locked Diary", "The Umbrella on Platform 3", "Holding Period", "The Owner's Name", "Why It Was Left Behind", "The Way Home"],
  },
  {
    slug: "kaseifu-no-aikagi", title: "家政婦の合鍵", titleEn: "The Extra Key", genre: "サスペンス", hue: 280,
    logline: "資産家の屋敷に住み込む家政婦。彼女の鍵束には、一本だけ多い鍵がある。",
    loglineEn: "A live-in housekeeper at a wealthy family's mansion. Her key ring holds one key too many.",
    producer: "北窓プロダクション", cast: "槙野澄子、柏木亮", status: "streaming", target: 2_800_000, deadlineDays: -64,
    producerEn: "Kitamado Productions", castEn: "Sumiko Makino, Ryo Kashiwagi",
    backers: 800, sales: 450, ageDays: 34,
    episodeTitles: ["住み込み初日", "鍵束の秘密", "開かずの書斎", "奥様の頼み", "消えた宝石", "家族会議", "前任者の行方", "書斎の扉", "合鍵の持ち主", "屋敷を出る朝"],
    episodeTitlesEn: ["First Day on the Job", "The Key Ring's Secret", "The Locked Study", "A Favor for the Lady of the House", "The Missing Jewels", "Family Meeting", "Where the Last Housekeeper Went", "The Study Door", "Whose Key Is It?", "The Morning She Leaves"],
  },
  {
    slug: "sagishi-no-musume", title: "詐欺師の娘", titleEn: "The Con Man's Daughter", genre: "クライム", hue: 320,
    logline: "父は名の知れた結婚詐欺師。刑事になった娘の最初の事件に、父の手口が残っていた。",
    loglineEn: "Her father was a famous con man. Her first case as a detective has his fingerprints all over it.",
    producer: "雲ピクチャーズ", cast: "堀内真央、堀内宗一郎", status: "streaming", target: 2_700_000, deadlineDays: -88,
    producerEn: "Kumo Pictures", castEn: "Mao Horiuchi, Soichiro Horiuchi",
    backers: 760, sales: 560, ageDays: 58,
    episodeTitles: ["新米刑事", "見覚えのある手口", "面会室の父", "被害者は五人", "偽名のリスト", "父の教え", "おとり捜査", "親子の取引", "父の裏切り", "手錠の重さ"],
    episodeTitlesEn: ["Rookie Detective", "A Familiar Con", "Father Behind the Glass", "Five Victims", "The List of Aliases", "What Father Taught Me", "Undercover", "A Family Deal", "Father's Betrayal", "The Weight of the Cuffs"],
  },
  {
    slug: "nikai-no-heya", title: "祖母の家の二階", titleEn: "Don't Go Upstairs", genre: "ホラー", hue: 100,
    logline: "祖母の家では、二階に上がってはいけない。夏休み、三人の孫はその理由を知ることになる。",
    loglineEn: "At Grandma's house, nobody goes upstairs. This summer, three grandchildren find out why.",
    producer: "マルイチ映像", cast: "千葉るい、村上冬馬", status: "streaming", target: 1_300_000, deadlineDays: -112,
    producerEn: "Maruichi Films", castEn: "Rui Chiba, Toma Murakami",
    backers: 400, sales: 240, ageDays: 82,
    episodeTitles: ["夏休みの約束", "天井の足音", "閉じたふすま", "祖母の昔話", "階段を上る", "いなかった四人目"],
    episodeTitlesEn: ["A Summer Promise", "Footsteps Overhead", "The Closed Door", "Grandma's Old Story", "Up the Stairs", "The Fourth Child"],
  },
  {
    slug: "mokugekisha", title: "目撃者は嘘をつかない", titleEn: "The Witness", genre: "サスペンス", hue: 260,
    logline: "事故を見た大学生の証言は、防犯カメラの映像と一つずつ食い違っていく。嘘をついているのは誰か。",
    loglineEn: "A student saw the crash, but every detail she remembers clashes with the security footage. Someone is lying.",
    producer: "夜行社", cast: "篠原ゆめ、久保田剛", status: "streaming", target: 1_900_000, deadlineDays: -38,
    producerEn: "Yakosha", castEn: "Yume Shinohara, Tsuyoshi Kubota",
    backers: 540, sales: 140, ageDays: 8,
    episodeTitles: ["交差点の事故", "最初の証言", "映像との違い", "消された三秒", "もう一人の目撃者", "刑事の疑い", "記憶の空白", "本当の映像"],
    episodeTitlesEn: ["Crash at the Crossing", "The First Statement", "It Doesn't Match", "Three Missing Seconds", "Another Witness", "The Detective's Doubts", "A Gap in Memory", "The Real Footage"],
  },

  // ---------- streaming: heart (コメディ, ファンタジー, ヒューマンドラマ, SF) ----------
  {
    slug: "tensei-shacho", title: "転生したら社長だった", titleEn: "I Woke Up as the CEO", genre: "コメディ", hue: 45,
    logline: "定時で帰りたいだけの新入社員が、目覚めると社長の体に。会議は今日、午前九時から。",
    loglineEn: "A new hire who just wants to leave on time wakes up in the CEO's body. The board meeting starts at nine.",
    producer: "マルイチ映像", cast: "岡田翼、林ゆい", status: "streaming", target: 1_500_000, deadlineDays: -60,
    producerEn: "Maruichi Films", castEn: "Tsubasa Okada, Yui Hayashi",
    backers: 450, sales: 360, ageDays: 30,
    episodeTitles: ["目覚めたら社長", "午前九時の会議", "定時退社宣言", "社長の秘密", "株価が動いた", "本物の社長", "元に戻る方法", "新しい働き方"],
    episodeTitlesEn: ["Waking Up as the Boss", "The 9 a.m. Meeting", "Clocking Out on Time", "The CEO's Secret", "The Stock Moves", "The Real CEO", "How to Switch Back", "A New Way to Work"],
  },
  {
    slug: "yoru-no-toshokan", title: "夜の図書館", titleEn: "The Night Library", genre: "ファンタジー", hue: 200,
    logline: "閉館後の図書館では、本の登場人物がひとりだけ外に出られる。司書の仕事は、朝までに連れ戻すこと。",
    loglineEn: "After closing, one character may step out of their book. The librarian has to get them back by morning.",
    producer: "スタジオ灯", cast: "清水朔、遠藤はる", status: "streaming", target: 2_200_000, deadlineDays: -40,
    producerEn: "Studio Akari", castEn: "Saku Shimizu, Haru Endo",
    backers: 600, sales: 300, ageDays: 9,
    episodeTitles: ["閉館のベル", "抜け出した騎士", "探偵は棚の外", "返却期限は朝", "白紙のページ", "司書の正体", "物語の終わり方", "開館の時間"],
    episodeTitlesEn: ["The Closing Bell", "The Runaway Knight", "A Detective Off the Shelf", "Due Back by Morning", "The Blank Page", "Who the Librarian Really Is", "How Stories End", "Opening Time"],
  },
  {
    slug: "yatai-ramen", title: "屋台ラーメン最後の夜", titleEn: "Last Night at the Ramen Stall", genre: "ヒューマンドラマ", hue: 12,
    logline: "五十年続いた屋台が、今夜で終わる。最後の客たちが持ってきたのは、それぞれの忘れられない一杯の話。",
    loglineEn: "After fifty years, a ramen stall closes tonight. Its last customers each bring the story of a bowl they never forgot.",
    producer: "スタジオ灯", cast: "大野誠一、三浦あかね", status: "streaming", target: 1_600_000, deadlineDays: -100,
    producerEn: "Studio Akari", castEn: "Seiichi Ono, Akane Miura",
    backers: 510, sales: 220, ageDays: 62,
    episodeTitles: ["最後ののれん", "初任給の一杯", "別れ話と替え玉", "先代の味", "閉店の湯気", "また、どこかで"],
    episodeTitlesEn: ["The Last Night Open", "A Bowl on First Payday", "A Breakup and a Refill", "The Founder's Recipe", "Steam at Closing Time", "Until We Meet Again"],
  },
  {
    slug: "banjo-no-shojo", title: "盤上の少女", titleEn: "The Girl at the Board", genre: "ヒューマンドラマ", hue: 90,
    logline: "将棋会館の掃除係の少女は、夜ごと一局だけ、誰もいない盤に向かう。その棋譜を見た名人が言った。「この子は誰だ」",
    loglineEn: "Every night, the girl who cleans the shogi hall plays one game alone. A master sees the record and asks: who is she?",
    producer: "スタジオひかり", cast: "加藤りん、石井大輔", status: "streaming", target: 1_800_000, deadlineDays: -35,
    producerEn: "Studio Hikari", castEn: "Rin Kato, Daisuke Ishii",
    backers: 480, sales: 190, ageDays: 15,
    episodeTitles: ["掃除係の少女", "誰もいない盤", "名人の目", "初めての対局", "負けた夜", "研修会の扉", "師匠と弟子", "盤上の答え"],
    episodeTitlesEn: ["The Girl Who Cleans", "An Empty Board", "The Master's Eye", "Her First Match", "The Night She Lost", "The Academy Door", "Master and Student", "The Answer on the Board"],
  },
  {
    slug: "chonaikaicho", title: "町内会長は十歳", titleEn: "Neighborhood Chief, Age 10", genre: "コメディ", hue: 130,
    logline: "誰もやりたがらない町内会長に、小学四年生が手を挙げた。最初の議題は、公園のボール遊び禁止。",
    loglineEn: "Nobody wanted to run the neighborhood association, so a fourth-grader volunteered. First on the agenda: the park's ban on ball games.",
    producer: "小春座", cast: "宮下こはる、須藤勝", status: "streaming", target: 1_200_000, deadlineDays: -52,
    producerEn: "Koharuza", castEn: "Koharu Miyashita, Masaru Sudo",
    backers: 360, sales: 150, ageDays: 22,
    episodeTitles: ["立候補します", "初めての総会", "回覧板作戦", "ボール遊び論争", "夏祭り実行委員", "会長の任期"],
    episodeTitlesEn: ["I'll Run!", "The First Meeting", "Operation Newsletter", "The Ball Game Debate", "Festival Committee", "End of Term"],
  },
  {
    slug: "shashinkan", title: "最後の一枚、撮ります", titleEn: "Last Portraits", genre: "ヒューマンドラマ", hue: 310,
    logline: "遺影を撮る小さな写真館。訪れる人はみな、自分のいちばん良い顔を探しに来る。",
    loglineEn: "A small studio that takes portraits for funerals. Everyone who comes in is looking for their best face.",
    producer: "青葉フィルム", cast: "鶴田実、野口すず", status: "streaming", target: 1_400_000, deadlineDays: -118,
    producerEn: "Aoba Film", castEn: "Minoru Tsuruta, Suzu Noguchi",
    backers: 420, sales: 270, ageDays: 88,
    episodeTitles: ["最初の客", "笑わない元教師", "夫婦で一枚", "若すぎる依頼人", "店主の一枚", "現像の朝"],
    episodeTitlesEn: ["The First Customer", "The Teacher Who Won't Smile", "A Portrait for Two", "Too Young for This", "The Owner's Portrait", "Developing Day"],
  },
  {
    slug: "kioku-rental", title: "記憶レンタル店", titleEn: "Memory Rentals", genre: "SF", hue: 170,
    logline: "他人の思い出を一晩だけ借りられる店。常連の老人が借りるのは、いつも同じ一日だ。",
    loglineEn: "A shop that rents out other people's memories, one night at a time. An old regular always rents the same day.",
    producer: "北窓プロダクション", cast: "古川藤吉、安藤美咲", status: "streaming", target: 2_300_000, deadlineDays: -96,
    producerEn: "Kitamado Productions", castEn: "Tokichi Furukawa, Misaki Ando",
    backers: 650, sales: 380, ageDays: 66,
    episodeTitles: ["一晩だけの記憶", "常連の老人", "同じ一日", "持ち主を探して", "返却されない記憶", "記憶屋の過去", "記憶の書き換え", "あの日の続き"],
    episodeTitlesEn: ["A Memory for One Night", "The Old Regular", "The Same Day", "Finding the Owner", "The Memory Never Returned", "The Shopkeeper's Past", "Rewriting Memory", "The Rest of That Day"],
  },
  {
    slug: "kamisama-hikkoshi", title: "神様の引っ越し屋", titleEn: "Movers for the Gods", genre: "ファンタジー", hue: 30,
    logline: "取り壊される神社の神様を、新しい住まいへ運ぶ引っ越し屋。今日の依頼人は、気難しい狐の神様。",
    loglineEn: "A moving company that carries gods from doomed shrines to new homes. Today's client is a very fussy fox.",
    producer: "スタジオひかり", cast: "杉本大地、葛西ミオ", status: "streaming", target: 2_000_000, deadlineDays: -35,
    producerEn: "Studio Hikari", castEn: "Daichi Sugimoto, Mio Kasai",
    backers: 580, sales: 230, ageDays: 5,
    episodeTitles: ["見積もりは神前で", "気難しい狐", "荷物は千年分", "新居が気に入らない", "雷様の大移動", "引っ越し屋の秘密", "最後の神社", "おかえりなさい"],
    episodeTitlesEn: ["A Quote Before the Gods", "The Fussy Fox", "A Thousand Years of Stuff", "Not Happy with the New Place", "Moving the Thunder God", "The Movers' Secret", "The Last Shrine", "Welcome Home"],
  },

  // ---------- funding ----------
  {
    slug: "shuden-no-atode", title: "終電のあとで", titleEn: "After the Last Train", genre: "ラブストーリー", hue: 345,
    logline: "下北沢で終電を逃した見知らぬ二人。始発までの数時間で、互いが何者なのかを決めなければならない。",
    loglineEn: "Two strangers miss the last train in Shimokitazawa. By the first train, they have to decide what they are to each other.",
    producer: "スタジオひかり", cast: "森田葵、武田蓮", status: "funding", target: 3_000_000, deadlineDays: 9,
    producerEn: "Studio Hikari", castEn: "Aoi Morita, Ren Takeda",
    backers: 820, ageDays: 21,
    poll: { question: "最終話：夜明けに二人が向かう先は？", options: ["始発の電車", "江ノ島の海", "一緒に、家へ"],
      questionEn: "Finale: Where do they go at dawn?", optionsEn: ["The first train", "The sea at Enoshima", "Home, together"] },
    episodeTitles: ["終電、行っちゃった", "名前は聞かない", "深夜の踏切", "閉店間際の古着屋", "ラーメンと嘘", "午前二時の公園", "彼の本当の仕事", "彼女の帰れない理由", "タクシーは呼ばない", "屋上の自販機", "三時の電話", "知らない人の家族", "決めなかったこと", "雨が降り出す", "午前四時の告白", "空が白む", "始発のアナウンス", "改札の前で", "夜明けの行き先", "その後の二人"],
    episodeTitlesEn: ["Missed the Last Train", "No Names", "The Midnight Crossing", "The Thrift Shop at Closing", "Ramen and Lies", "The Park at 2 a.m.", "What He Really Does", "Why She Can't Go Home", "No Taxi", "The Rooftop Vending Machine", "The 3 a.m. Call", "A Stranger's Family", "What We Didn't Decide", "The Rain Starts", "A 4 a.m. Confession", "First Light", "The First Train Is Announced", "At the Ticket Gate", "Where Dawn Takes Us", "After That Night"],
  },
  {
    slug: "uchu-yubinkyoku", title: "宇宙郵便局", titleEn: "The Moon Post Office", genre: "SF", hue: 235,
    logline: "月面にある最後の郵便局。宛先のない手紙が、今日も一通だけ届く。",
    loglineEn: "The last post office on the Moon. Every day, one letter arrives with no address.",
    producer: "スタジオ灯", cast: "吉田光、新田ゆず", status: "funding", target: 4_000_000, deadlineDays: 16,
    producerEn: "Studio Akari", castEn: "Hikaru Yoshida, Yuzu Nitta",
    backers: 640, ageDays: 14,
    poll: { question: "最後の手紙の差出人は？", options: ["地球に残った母", "四十年前の局員", "まだ生まれていない誰か"],
      questionEn: "Who sent the last letter?", optionsEn: ["A mother left behind on Earth", "A clerk from forty years ago", "Someone not yet born"] },
    episodeTitles: ["月面の郵便局", "宛先のない手紙", "最後の局員", "地球からの小包", "月面の住人", "差出人を探して", "砂嵐の配達", "四十年前の消印", "管制塔の老人", "届かなかった返事", "閉局の通知", "地球行きの便", "最後の手紙", "差出人の正体", "宛先、地球", "配達完了"],
    episodeTitlesEn: ["The Post Office on the Moon", "A Letter with No Address", "The Last Postal Clerk", "A Parcel from Earth", "Moon Dwellers", "Finding the Sender", "Delivery in a Dust Storm", "A Forty-Year-Old Postmark", "The Old Man in the Tower", "The Reply That Never Came", "Closing Notice", "The Flight to Earth", "The Last Letter", "Who Sent It", "Addressed to Earth", "Delivered"],
  },
  {
    slug: "yuigon-joko", title: "遺言条項", titleEn: "The Inheritance Clause", genre: "サスペンス", hue: 205,
    logline: "祖父が五人の孫に遺した一軒の家。条件はひとつ、三十日間そこで一緒に暮らすこと。",
    loglineEn: "Grandpa leaves one house to his five grandchildren, on one condition: they live in it together for 30 days.",
    producer: "雲ピクチャーズ", cast: "金子結衣、新井翔", status: "funding", target: 4_500_000, deadlineDays: 21,
    producerEn: "Kumo Pictures", castEn: "Yui Kaneko, Sho Arai",
    backers: 290, ageDays: 9,
    episodeTitles: ["遺言の朗読", "五人の孫", "三十日の同居", "開かない部屋", "一人目の脱落", "祖父の日記", "家に隠された金", "二人目の脱落", "弁護士の嘘", "孫たちの秘密", "停電の夜", "遺言の第二条項", "裏切り者", "最後の三日", "三十日目", "本当の遺産"],
    episodeTitlesEn: ["Reading the Will", "Five Grandchildren", "Thirty Days Together", "The Locked Room", "The First to Leave", "Grandpa's Diary", "Money Hidden in the House", "The Second to Leave", "The Lawyer's Lie", "The Grandchildren's Secrets", "The Blackout", "The Second Clause", "The Traitor", "The Last Three Days", "Day Thirty", "The Real Inheritance"],
  },
  {
    slug: "oshi-wa-ai", title: "わたしの推しはAIでした", titleEn: "My Idol Was an AI", genre: "ラブコメ", hue: 300,
    logline: "三年間応援してきたアイドルは、AIだった。開発者に会いに行ったら、もっと大きな秘密があった。",
    loglineEn: "The idol she has followed for three years turns out to be an AI. She tracks down its creator, and finds an even bigger secret.",
    producer: "マルイチ映像", cast: "西村ここな、今井悠", status: "funding", target: 2_500_000, deadlineDays: 28,
    producerEn: "Maruichi Films", castEn: "Kokona Nishimura, Yu Imai",
    backers: 80, ageDays: 2,
    episodeTitles: ["推しが引退？", "運営の正体", "AIでした", "開発者に会う", "推しのコード", "画面越しの会話", "推し活の意味", "ファンの反乱", "開発者の秘密", "推しの声の主", "引退ライブ前夜", "最後のライブ", "推しの言葉", "画面の外で"],
    episodeTitlesEn: ["My Idol Is Retiring?", "Who Runs the Show", "She Was an AI", "Meeting the Creator", "My Idol's Code", "Talking Through the Screen", "What Fandom Means", "The Fans Revolt", "The Creator's Secret", "The Voice Behind Her", "The Night Before the Farewell Show", "The Final Show", "Her Words", "Beyond the Screen"],
  },
  {
    slug: "jiko-bukken", title: "事故物件、内見します", titleEn: "Haunted Listings", genre: "ホラー", hue: 150,
    logline: "事故物件だけを扱う不動産屋。今日の内見客は、その部屋で亡くなったはずの人だった。",
    loglineEn: "A realtor who only sells haunted homes. Today's viewer is the woman who died in the apartment.",
    producer: "夜行社", cast: "戸田隼人、北条ゆかり", status: "funding", target: 2_000_000, deadlineDays: 3,
    producerEn: "Yakosha", castEn: "Hayato Toda, Yukari Hojo",
    backers: 590, ageDays: 33,
    episodeTitles: ["本日の物件", "告知事項あり", "内見の客", "亡くなったはずの人", "前の住人の日記", "鳴らない電話", "二度目の内見", "大家の沈黙", "部屋の記憶", "契約書のサイン", "最後の内見", "空室あり"],
    episodeTitlesEn: ["Today's Listing", "Disclosure Required", "The Viewer", "The Woman Who Died", "The Last Tenant's Diary", "The Phone That Never Rings", "A Second Viewing", "The Landlord's Silence", "What the Room Remembers", "Signing the Lease", "The Final Viewing", "Vacancy"],
  },
  {
    slug: "sento-wo-tsugu", title: "銭湯、継ぎます", titleEn: "The Bathhouse Heir", genre: "ヒューマンドラマ", hue: 185,
    logline: "銀行を辞めて、つぶれかけの銭湯を継いだ。常連は三人、借金は三千万円。",
    loglineEn: "She quit her bank job to take over a failing public bath. It has three regulars and thirty million yen of debt.",
    producer: "青葉フィルム", cast: "島田航、真壁ちえ", status: "funding", target: 3_000_000, deadlineDays: 34,
    producerEn: "Aoba Film", castEn: "Wataru Shimada, Chie Makabe",
    backers: 360, ageDays: 6,
    episodeTitles: ["銀行を辞めた日", "常連は三人", "借金三千万", "まきを割る朝", "ボイラー故障", "番台の景色", "壁画を描き直す", "若い客が来た", "商店街の会議", "閉店の危機", "朝風呂の日", "のれんを上げる"],
    episodeTitlesEn: ["The Day I Quit the Bank", "Three Regulars", "Thirty Million in Debt", "Chopping Wood at Dawn", "The Boiler Breaks", "The View from the Front Desk", "Repainting the Mural", "Young Customers", "The Shopping Street Meeting", "About to Close", "Morning Bath Day", "Open for Business"],
  },
  {
    slug: "dance-bu", title: "廃部まで、あと30日", titleEn: "30 Days to Save the Dance Club", genre: "青春", hue: 55,
    logline: "部員三人のダンス部。夏の大会で入賞できなければ、廃部になる。",
    loglineEn: "The dance club has three members. If they don't place at the summer contest, the club is gone.",
    producer: "小春座", cast: "早瀬りこ、成田かのん", status: "funding", target: 2_500_000, deadlineDays: 40,
    producerEn: "Koharuza", castEn: "Riko Hayase, Kanon Narita",
    backers: 520, ageDays: 4,
    poll: { question: "最終話：五人が踊る曲は？", options: ["アップテンポな新曲", "先輩たちの思い出の曲", "五人で作ったオリジナル曲"],
      questionEn: "Finale: Which song do the five dance to?", optionsEn: ["A new up-tempo track", "The seniors' favorite song", "An original song the five wrote"] },
    episodeTitles: ["廃部通告", "部員募集", "四人目は転校生", "体育館の取り合い", "振り付けが決まらない", "初めての合宿", "最初のけんか", "顧問の過去", "五人目の部員", "予選前夜", "県大会予選", "届かない拍手", "最後の練習", "本番、三分間"],
    episodeTitlesEn: ["Shutdown Notice", "Now Recruiting", "Member Four Is the New Girl", "Fighting for the Gym", "The Routine Won't Come Together", "Our First Training Camp", "Our First Fight", "The Coach's Past", "Member Five", "The Night Before Qualifiers", "Prefectural Qualifiers", "Applause That Never Comes", "The Last Practice", "Three Minutes on Stage"],
  },

  // ---------- in production ----------
  {
    slug: "okujo-no-yakusoku", title: "屋上の約束", titleEn: "The Rooftop Promise", genre: "青春", hue: 260,
    logline: "廃校が決まった高校の屋上で、十年前に交わした約束。同窓会の夜、五人はもう一度そこに集まる。",
    loglineEn: "Ten years ago, five friends made a promise on their school's rooftop. Now the school is closing, and they meet there one last time.",
    producer: "雲ピクチャーズ", cast: "石井陽菜、松本大和", status: "production", target: 2_000_000, deadlineDays: -20,
    producerEn: "Kumo Pictures", castEn: "Hina Ishii, Yamato Matsumoto",
    backers: 610, ageDays: 50,
    episodeTitles: ["廃校の知らせ", "同窓会の案内", "五人のその後", "来ない一人", "屋上の鍵", "十年前の夏", "約束の中身", "先生の手紙", "タイムカプセル", "言えなかったこと", "最後の授業", "校舎とのお別れ", "屋上の扉", "約束の続き"],
    episodeTitlesEn: ["The School Is Closing", "The Reunion Invite", "Where the Five Are Now", "The One Who Didn't Come", "The Rooftop Key", "That Summer Ten Years Ago", "What We Promised", "A Letter from Our Teacher", "The Time Capsule", "What We Never Said", "The Last Class", "Goodbye to the School", "The Rooftop Door", "Keeping the Promise"],
  },
  {
    slug: "toki-no-bento", title: "時をかける弁当屋", titleEn: "The Time-Traveling Bento Shop", genre: "ファンタジー", hue: 60,
    logline: "その弁当を食べると、一日だけ過去に戻れる。店主は言う。「変えていいのは、ひとつだけですよ」",
    loglineEn: "Eat the bento, and you go back one day. The owner has one rule: you may change only one thing.",
    producer: "スタジオ灯", cast: "小林正樹、宮崎ひなた", status: "production", target: 2_200_000, deadlineDays: -10,
    producerEn: "Studio Akari", castEn: "Masaki Kobayashi, Hinata Miyazaki",
    backers: 690, ageDays: 35,
    episodeTitles: ["日替わり弁当", "一日前の朝", "変えていいのはひとつ", "失敗した昨日", "常連の刑事", "店主のルール", "二度目のやり直し", "変えてはいけない日", "店主の過去", "最後の一食", "弁当屋の閉店", "今日の献立"],
    episodeTitlesEn: ["Today's Special", "Yesterday Morning", "Change Just One Thing", "The Yesterday I Ruined", "The Regular Detective", "The Owner's Rule", "A Second Do-Over", "The Day You Can't Change", "The Owner's Past", "The Last Meal", "The Bento Shop Closes", "Today's Menu"],
  },
  {
    slug: "getsuyo-goto", title: "月曜日の強盗団", titleEn: "The Monday Robbers", genre: "クライム", hue: 15,
    logline: "毎週月曜日、同じ銀行に強盗が入る。盗られるのは、いつもきっかり一万円。",
    loglineEn: "Every Monday, the same bank gets robbed. Each time, the thieves take exactly 10,000 yen.",
    producer: "北窓プロダクション", cast: "黒川錠、桜井トモ", status: "production", target: 2_600_000, deadlineDays: -15,
    producerEn: "Kitamado Productions", castEn: "Jo Kurokawa, Tomo Sakurai",
    backers: 730, ageDays: 28,
    episodeTitles: ["一万円の強盗", "二度目の月曜日", "支店長の沈黙", "担当は窓際刑事", "防犯カメラの死角", "犯人は四人", "一万円の行方", "帳簿の穴", "支店の秘密", "行内の内通者", "強盗団の素顔", "火曜日の取引", "最後の月曜日", "刑事の選択", "金庫の中身", "一万円の理由"],
    episodeTitlesEn: ["The 10,000-Yen Robbery", "Another Monday", "The Manager Says Nothing", "A Has-Been Detective Takes the Case", "The Camera's Blind Spot", "Four Robbers", "Where the Money Goes", "A Hole in the Books", "The Branch's Secret", "The Inside Man", "The Robbers Unmasked", "Tuesday's Deal", "The Last Monday", "The Detective's Choice", "What's in the Vault", "Why 10,000 Yen"],
  },
];

/** The all-episodes price: 25% under buying each paid episode, rounded down to ¥10. */
const passPrice = (episodeCount: number) => Math.floor(((episodeCount - FREE) * PRICE * 0.75) / 10) * 10;

async function reset() {
  await db.execute(sql`drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;`);
  await migrate(db, { migrationsFolder: "drizzle" });
}

async function seed() {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(series);
  if (n > 0) {
    console.log("Database already has series. Use `pnpm db:reset` to start again.");
    return;
  }

  // Fictional backers and viewers.
  const people = Array.from({ length: 1200 }, (_, i) => ({
    id: `seed-${i}`,
    name: `seed${i}`,
    email: `seed${i}@seed.tsuzuki.test`,
    emailVerified: true,
    createdAt: new Date(now - 120 * DAY),
    updatedAt: new Date(now - 120 * DAY),
  }));
  await db.insert(user).values(people);

  for (const [si, s] of SERIES.entries()) {
    const rendered = MANIFEST[s.slug]?.episodes;
    const episodeCount = rendered?.length ?? s.episodeTitles.length;
    const deadline = new Date(now + s.deadlineDays * DAY);
    const [row] = await db
      .insert(series)
      .values({
        slug: s.slug,
        title: s.title,
        titleEn: s.titleEn,
        logline: s.logline,
        loglineEn: s.loglineEn,
        genre: s.genre,
        producer: `${s.producer}（架空）`,
        producerEn: `${s.producerEn} (fictional)`,
        cast: `${s.cast}（架空）`,
        castEn: `${s.castEn} (fictional)`,
        posterHue: s.hue,
        status: s.status,
        targetYen: s.target,
        deadline,
        episodeCount,
        freeEpisodes: FREE,
        episodePriceYen: PRICE,
        passPriceYen: passPrice(episodeCount),
        splits: SPLITS,
        poll: s.poll ?? null,
        createdAt: new Date(now - s.ageDays * DAY),
      })
      .returning();
    const tierRows = await db.insert(tiers).values(TIERS.map((t) => ({ ...t, seriesId: row.id }))).returning();

    await db.insert(episodes).values(
      Array.from({ length: episodeCount }, (_, i) => {
        const r = rendered?.[i];
        return {
          seriesId: row.id,
          number: i + 1,
          title: r?.title ?? s.episodeTitles[i],
          titleEn: r ? (RENDERED_EN[r.title] ?? null) : s.episodeTitlesEn[i],
          durationSec: r ? Math.round(r.durationSec) : 120 + ((i * 17) % 60),
          videoUrl: r ? `/media/${s.slug}/ep-${i + 1}.mp4` : `/dev-media/clip-${(i + si) % 6}.mp4`,
          thumbnailUrl: r ? `/media/${s.slug}/ep-${i + 1}.jpg` : null,
        };
      }),
    );

    // Pledges. The tier mix gives about ¥3,800 per backer.
    const charged = s.status !== "funding";
    await db.insert(pledges).values(
      Array.from({ length: s.backers }, (_, i) => {
        const tier = tierRows[i % 10 < 3 ? 0 : i % 10 < 8 ? 1 : 2];
        return {
          seriesId: row.id,
          // 7 and the people count are coprime, so each backer of a series is a different person.
          userId: people[(i * 7 + si * 101) % people.length].id,
          tierId: tier.id,
          amountYen: tier.amountYen,
          status: charged ? ("charged" as const) : ("active" as const),
          paymentMethodId: "dev",
          paymentIntentId: charged ? `dev_seed_${row.id}_${i}` : null,
          createdAt: new Date(deadline.getTime() - (30 - (i % 30)) * DAY),
        };
      }),
    );

    await registerOnchain(row);
    const done: Ms[] = s.status === "streaming" ? RELEASED : s.status === "production" ? ["funded", "filming_started"] : [];
    for (const [mi, m] of done.entries()) {
      await db.insert(milestones).values({ seriesId: row.id, milestone: m, at: new Date(deadline.getTime() + mi * 12 * DAY) });
      if (m === "funded") {
        const [{ raised, count }] = await db
          .select({ raised: sql<number>`sum(amount_yen)::int`, count: sql<number>`count(*)::int` })
          .from(pledges)
          .where(sql`series_id = ${row.id}`);
        await enqueue(db, `funded:${row.id}`, { type: "funded", seriesId: row.id, raisedYen: raised, backers: count });
      } else {
        await enqueue(db, `milestone:${row.id}:${m}`, { type: "milestone", seriesId: row.id, milestone: m });
      }
    }

    // Episode sales, so the ranking and the revenue record have history.
    // ponytail: a third of the listed sales, so the local chain drains in minutes. The ranking order stays the same.
    const sales = Math.round((s.sales ?? 0) / 3);
    if (sales) {
      const rows = Array.from({ length: sales }, (_, i) => {
        const pass = i % 7 === 0;
        // Sales start when the series opened, not before.
        const at = new Date(now - (i % Math.min(28, Math.max(1, s.ageDays))) * DAY - (i % 24) * 3_600_000);
        return {
          userId: people[(i * 13 + si * 37) % people.length].id,
          seriesId: row.id,
          kind: pass ? ("pass" as const) : ("episode" as const),
          episodeNumber: pass ? null : FREE + 1 + (i % (episodeCount - FREE)),
          amountYen: pass ? row.passPriceYen : PRICE,
          status: "paid" as const,
          providerRef: `dev_seed_sale_${s.slug}_${i}`,
          paidAt: at,
          createdAt: at,
        };
      });
      const inserted = await db.insert(purchases).values(rows).returning();
      for (const p of inserted) {
        await enqueue(db, `payment:${p.id}`, { type: "payment", seriesId: row.id, purchaseId: p.id, kind: p.kind, amountYen: p.amountYen });
      }
    }
    console.log(`seeded ${s.title} (${s.status}, ${episodeCount} episodes${rendered ? ", rendered" : ""})`);
  }
}

(async () => {
  if (process.argv.includes("--reset")) await reset();
  await seed();
  await pg.end();
})();
