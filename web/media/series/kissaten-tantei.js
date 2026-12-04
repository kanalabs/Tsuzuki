/*
 * 喫茶店探偵 (Kissaten Detective). Original story; all characters are fictional.
 * The arc: ten years ago, the detective Oda lost his partner Miura on one night
 * at this cafe. Each episode solves one small mystery and moves the large one.
 */
const ODA = { x: 0.73, look: -1, y: -60, s: 1.05 }, MEI = { x: 0.27, look: 1, y: -60, s: 1.05 };
const two = (a, b, extra = {}) => [{ id: a, ...MEI, ...extra[a] }, { id: b, ...ODA, ...extra[b] }];

defineSeries({
  slug: "kissaten-tantei",
  title: "喫茶店探偵",
  hue: 24,
  music: { chords: [[50, 62, 65, 69, 72], [43, 59, 64, 65, 69], [48, 59, 62, 64, 67], [45, 60, 64, 67, 71]], bar: 6, cutoff: 950, keys: 2, texture: "rain" },
  cast: {
    oda: { hair: "short", acc: ["glasses", "apron", "grey"], accent: "hsl(24,70%,42%)" },
    mei: { hair: "bob", acc: ["scarf"], accent: "hsl(350,75%,68%)" },
    miura: { hat: "fedora", acc: ["coat"], accent: "hsl(24,40%,35%)" },
    hood: { hair: "long", hat: "hood", acc: [] },
    haruka: { hair: "long", acc: ["scarf"], accent: "hsl(200,60%,60%)" },
  },
  episodes: [
    {
      title: "ブレンドの謎",
      next: "第2話「置き忘れた傘」",
      hook: [{ set: "note", d: { text: "小田刑事へ/十年前の約束を/覚えていますか" }, lines: [{ sfx: "ドクン", snd: "heart", x: 0.72, y: 0.17, size: 96, color: "#ff7a93", d: 2.0 }] }],
      shots: [
        { set: "cafe", cam: "left", cast: two("mei", "oda"), lines: [
          { narr: "喫茶「灯」。/元刑事のマスターの店。", snd: "cafebell" },
          { label: "小田健二", sub: "マスター・元刑事", who: "oda" },
          { label: "佐藤芽衣", sub: "常連・会社員", who: "mei" },
          { who: "mei", say: "マスター、/聞いて！", mark: "!" },
          { who: "oda", say: "また謎かい？", eyes: "smile" },
        ] },
        { t: "page", koma: [
          { set: "cafe", d: { cup: false }, cam: "in", fy: 0.75, cast: [{ id: "miura", x: 0.4, s: 1.1, look: -1, eyes: "none" }], lines: [{ narr: "窓際の席の男。/毎日、午後3時に来る。" }] },
          { set: "cup", fy: 0.5, cam: "in", lines: [{ who: "mei", say: "ブレンドを頼むのに、/一口も/飲まないの。", at: [0.5, 0.42] }] },
        ] },
        { set: "cafe", cam: "push", cast: [{ id: "oda", x: 0.5, s: 1.5, y: 90 }], lines: [
          { who: "oda", say: "……なるほど。", glint: true, snd: "sting" },
          { sfx: "キラッ", x: 0.8, y: 0.5, size: 84, color: "#ffc53d" },
          { who: "oda", say: "カップの/取っ手を/見てごらん。", glint: false },
        ] },
        { set: "cup", cam: "in", lines: [{ narr: "取っ手はいつも、/向かいの空いた席へ。" }] },
        { set: "cafe", cam: "right", cast: two("mei", "oda"), lines: [
          { who: "mei", say: "自分の分じゃ/ない……？", eyes: "wide", mark: "?" },
          { who: "oda", say: "あれは/人を待つ者の/頼み方だ。" },
        ] },
        { set: "cafe", d: { cup: false }, cam: "in", cast: [{ id: "mei", x: 0.4, s: 1.3, y: 40, look: 1 }], lines: [
          { narr: "男は今日も、/飲まずに店を出た。" },
          { who: "mei", say: "カップの下に/何か……", eyes: "wide", side: "R" },
        ] },
        { set: "note", cam: "in", d: { text: "小田刑事へ/十年前の約束を/覚えていますか" }, lines: [{ wait: 2.8, snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "この字……/まさか。" }] },
      ],
    },
    {
      title: "置き忘れた傘",
      next: "第3話「二杯目の砂糖」",
      hook: [{ set: "umbrella", lines: [{ big: "失くした傘が、/帰ってきた。", d: 2.0 }] }],
      shots: [
        { set: "cafe", cam: "left", cast: two("mei", "oda"), lines: [
          { narr: "雨の午後。/カウンターに、忘れ物がひとつ。", snd: "cafebell" },
          { who: "mei", say: "窓際の人の/忘れ物かな？" },
          { who: "oda", say: "いや。/あの人は/傘を持っていなかった。" },
        ] },
        { set: "umbrella", cam: "in", lines: [{ who: "mei", off: "L", side: "L", say: "名札がある。/K.O.……？", h: true, at: [0.42, 0.2] }] },
        { set: "cafe", cam: "push", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 80 }], lines: [
          { who: "oda", say: "小田健二。/……俺の/イニシャルだ。", eyes: "wide", snd: "sting" },
        ] },
        { set: "cafe", cam: "right", cast: two("mei", "oda"), lines: [
          { who: "mei", say: "マスターの/傘！？", eyes: "wide", mark: "!" },
          { who: "oda", say: "十年前に/失くしたものだ。", eyes: "narrow" },
          { who: "mei", say: "置いた人、/濡れてなかった/よね。" },
        ] },
        { set: "cafe", cam: "in", cast: [{ id: "oda", x: 0.5, s: 1.4, y: 60 }], lines: [
          { who: "oda", say: "雨の前に来て、/最初から/置いていったんだ。", glint: true },
          { sfx: "キラッ", x: 0.8, y: 0.5, size: 84, color: "#ffc53d" },
        ] },
        { t: "page", koma: [
          { set: "umbrella", zoom: 1.3, fy: 0.35, cam: "in", lines: [{ sfx: "バサッ", x: 0.7, y: 0.22, size: 100 }, { narr: "傘を開くと――", at: [40, 150] }] },
          { set: "photo", fy: 0.45, cam: "in", lines: [{ who: "mei", say: "写真……？", side: "R", at: [0.75, 0.3] }] },
        ] },
        { set: "photo", cam: "push", d: { caption: "2016.11.03" }, lines: [{ narr: "十年前の「灯」。/窓際の席に、赤い丸。", snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "あの夜の/席だ……！" }] },
      ],
    },
    {
      title: "二杯目の砂糖",
      next: "第4話「閉店後の客」",
      hook: [{ set: "paper", speed: true, cast: [{ id: "hood", x: 0.5, s: 1.4, y: 150, eyes: "glare" }], lines: [{ big: "砂糖は、/二杯目に。", d: 2.0 }] }],
      shots: [
        { set: "cafe", cam: "left", cast: [{ id: "hood", ...MEI, eyes: "none" }, { id: "oda", ...ODA }], lines: [
          { narr: "見慣れない客が来た。", snd: "cafebell" },
          { who: "hood", say: "ブレンドを。/砂糖は/二杯目に。" },
          { who: "oda", say: "……！", eyes: "wide", mark: "!" },
        ] },
        { set: "street", mood: "memory", cam: "in", cast: [{ id: "oda", x: 0.3, look: 1, y: -40 }, { id: "miura", x: 0.72, look: -1, y: -40 }], lines: [
          { narr: "十年前。" },
          { label: "三浦", sub: "小田の相棒", who: "miura" },
          { who: "miura", say: "砂糖は二杯目に。/それが/俺たちの合図だ。" },
          { who: "miura", say: "意味は――/「見張られている」。" },
        ] },
        { set: "cafe", cam: "push", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 80 }], lines: [
          { who: "oda", say: "相棒との合図を/なぜ君が？", eyes: "narrow" },
        ] },
        { t: "page", koma: [
          { set: "cafe", cam: "in", fy: 0.75, cast: [{ id: "hood", x: 0.5, s: 1.25, eyes: "none" }], lines: [{ who: "hood", say: "外を/見て。" }] },
          { set: "street", cam: "in", fy: 0.85, cast: [{ id: "miura", x: 0.3, s: 0.5, y: -190, eyes: "none" }], lines: [{ narr: "バス停に、/あの窓際の男。", at: [40, 720] }] },
        ] },
        { set: "cafe", cam: "right", cast: [{ id: "oda", ...ODA, look: 1 }], lines: [
          { sfx: "カラン", snd: "cafebell", x: 0.25, y: 0.3, size: 100 },
          { who: "oda", say: "……いない。/二人とも。", eyes: "wide", sweat: true },
        ] },
        { set: "cup", cam: "in", d: { note: "父を探しています" }, lines: [{ wait: 2.6, snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 160, eyes: "wide" }], lines: [{ big: "三浦の……/娘か？" }] },
      ],
    },
    {
      title: "閉店後の客",
      next: "第5話「古いレシート」",
      hook: [{ set: "cafe-night", lines: [{ sfx: "コン、コン", snd: "knock", x: 0.5, y: 0.3, size: 120, rot: -6 }, { kin: "閉店後、/午後10時。", y: 0.55, d: 1.6 }] }],
      shots: [
        { set: "cafe-night", cam: "left", cast: two("mei", "oda"), lines: [
          { narr: "閉店後の「灯」。" },
          { who: "mei", say: "昨日の人、/誰だったの？" },
          { who: "oda", say: "昔の相棒の、/娘かもしれない。", eyes: "narrow" },
        ] },
        { set: "cafe-night", cam: "push", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 80 }], lines: [
          { who: "oda", say: "三浦は十年前、/突然消えた。" },
          { who: "oda", say: "俺の、/目の前で。", eyes: "sad" },
        ] },
        { set: "cafe-night", cam: "right", cast: two("mei", "oda"), lines: [
          { sfx: "コン、コン", snd: "knock", x: 0.5, y: 0.25, size: 110 },
          { who: "mei", say: "こんな/時間に？", eyes: "wide", mark: "!" },
        ] },
        { set: "street", cam: "in", cast: [{ id: "hood", x: 0.5, s: 0.95, y: 0, eyes: "none" }], lines: [{ narr: "ドアの向こうに、/あの女性。", snd: "cafebell" }] },
        { set: "cafe-night", cam: "left", cast: [{ id: "haruka", ...MEI }, { id: "oda", ...ODA }], lines: [
          { who: "haruka", say: "三浦遥です。" },
          { label: "三浦遥", sub: "三浦の娘", who: "haruka" },
          { who: "haruka", say: "十年前、父は/この店から/消えました。" },
          { who: "oda", say: "……知っている。", eyes: "closed" },
        ] },
        { set: "cafe-night", cam: "push", cast: [{ id: "haruka", x: 0.5, s: 1.45, y: 80 }], lines: [
          { who: "haruka", say: "最後に父と/会ったのは、/あなたですね。", eyes: "narrow" },
        ] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "haruka", x: 0.5, s: 1.45, y: 160, eyes: "glare" }], lines: [{ big: "父を消したのは、/あなた？" }] },
      ],
    },
    {
      title: "古いレシート",
      next: "第6話「窓際の常連」",
      hook: [{ set: "receipt", d: { shop: "喫茶 灯", date: "2016.11.03　22:47", items: [["ブレンド", "¥450"], ["ブレンド", "¥450"]], total: "¥900", memo: "22:47", memoY: 130 }, lines: [{ sfx: "閉店後……？", x: 0.5, y: 0.76, size: 84, rot: -6, d: 2.0 }] }],
      shots: [
        { set: "cafe-night", cam: "left", cast: [{ id: "haruka", ...MEI }, { id: "oda", ...ODA }], lines: [
          { who: "haruka", say: "父の手帳に/挟まって/いました。" },
          { who: "oda", say: "うちの/レシートだ。", eyes: "narrow" },
        ] },
        { set: "receipt", cam: "in", d: { shop: "喫茶 灯", date: "2016.11.03　22:47", items: [["ブレンド", "¥450"], ["ブレンド", "¥450"]], total: "¥900" }, lines: [{ narr: "2016年11月3日、22時47分。/ブレンド、二杯。" }] },
        { set: "cafe-night", cam: "right", cast: [{ id: "mei", ...MEI }, { id: "oda", ...ODA }], lines: [
          { who: "mei", say: "灯の閉店は/21時。", eyes: "wide" },
          { who: "mei", say: "閉店後に/誰かが/いたってこと？", mark: "?" },
        ] },
        { set: "cafe-night", cam: "push", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 80 }], lines: [
          { who: "oda", say: "……いたのは、/俺だ。", eyes: "closed", snd: "sting" },
        ] },
        { t: "page", koma: [
          { set: "cafe-night", fy: 0.75, cast: [{ id: "haruka", x: 0.5, s: 1.25, eyes: "glare" }], lines: [{ who: "haruka", shout: "やっぱり！" }] },
          { set: "cafe-night", fy: 0.75, cast: [{ id: "oda", x: 0.5, s: 1.25, eyes: "narrow" }], lines: [{ who: "oda", say: "だが――" }] },
        ] },
        { set: "cafe-night", cam: "in", cast: [{ id: "oda", x: 0.5, s: 1.5, y: 90 }], lines: [
          { who: "oda", say: "二杯目を/頼んだのは、/俺じゃない。", glint: true },
          { sfx: "キラッ", x: 0.8, y: 0.5, size: 84, color: "#ffc53d" },
        ] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "haruka", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "もう一人、/いた……？" }] },
      ],
    },
    {
      title: "窓際の常連",
      next: "第7話「消えたカップ」",
      hook: [{ set: "cafe", d: { cup: false }, cast: [{ id: "miura", x: 0.5, s: 1.35, y: 40, eyes: "none" }], lines: [{ kin: "窓際の男が、/帰ってきた。", y: 0.2, d: 2.0 }] }],
      shots: [
        { set: "cafe", cam: "left", cast: two("mei", "oda"), lines: [
          { narr: "午後3時。", snd: "cafebell" },
          { who: "mei", say: "マスター、/あの人……！", eyes: "wide", mark: "!" },
        ] },
        { set: "cafe", cam: "right", d: { cup: false }, cast: [{ id: "miura", ...MEI, eyes: "none" }, { id: "oda", ...ODA }], lines: [
          { who: "miura", say: "ブレンドを/ふたつ。" },
          { who: "oda", say: "……砂糖は？", eyes: "narrow" },
          { who: "miura", say: "二杯目に。" },
        ] },
        { set: "cup", cam: "in", lines: [{ narr: "男は初めて、/カップを手に取った。" }] },
        { set: "cafe", cam: "push", d: { cup: false }, cast: [{ id: "miura", x: 0.5, s: 1.45, y: 80, eyes: "none" }], lines: [
          { who: "miura", say: "やっと/飲めるよ。", eyes: "smile" },
          { who: "miura", say: "十年ぶりだな、/小田。" },
        ] },
        { set: "cafe", cam: "in", cast: [{ id: "oda", x: 0.5, s: 1.45, y: 80, eyes: "wide", sweat: true }], lines: [
          { who: "oda", say: "……三浦。", snd: "sting" },
          { who: "oda", say: "生きて/いたのか。" },
        ] },
        { set: "cafe", cam: "left", d: { cup: false }, cast: [{ id: "haruka", ...MEI, enter: "l" }, { id: "miura", ...ODA, eyes: "none" }], lines: [
          { sfx: "カラン", snd: "cafebell", x: 0.2, y: 0.3, size: 100 },
          { who: "haruka", say: "……お父さん？", eyes: "wide" },
        ] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "miura", x: 0.5, s: 1.45, y: 160, eyes: "wide" }], lines: [{ big: "十年前の夜が、/動き出す。" }] },
      ],
    },
  ],
});
