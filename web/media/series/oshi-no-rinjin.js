/*
 * 推しの隣人 (The Idol Next Door). Original story; all characters and the group
 * "NOVA LINE" are fictional.
 * The arc: Hinata moves in next door to Ren, the idol she supports. They keep
 * it secret, the press comes close, and the wall between them gets thinner.
 */
const L = { x: 0.27, look: 1, y: -60, s: 1.05 }, R = { x: 0.72, look: -1, y: -60, s: 1.05 };
const CLOSE = { x: 0.5, s: 1.45, y: 80 };
const WALL = [{ id: "hinata", x: 0.2, look: 1, s: 0.85, y: -40 }, { id: "ren", x: 0.8, look: -1, s: 0.85, y: -40 }];

defineSeries({
  slug: "oshi-no-rinjin",
  title: "推しの隣人",
  hue: 330,
  music: { chords: [[46, 62, 65, 69, 74], [48, 64, 67, 69, 72], [45, 60, 64, 67, 72], [50, 60, 65, 69, 76]], bar: 4, cutoff: 1300, keys: 4 },
  cast: {
    hinata: { hair: "pony", acc: ["scrunchie"], accent: "#ffc53d" },
    ren: { hair: "swept", acc: ["jacket"], accent: "hsl(330,85%,70%)" },
    renM: { hair: "swept", hat: "cap", acc: ["mask", "jacket"], accent: "hsl(330,85%,70%)" },
    kuroda: { hair: "short", acc: ["glasses", "tie"], accent: "hsl(220,60%,55%)" },
    reporter: { hat: "fedora", acc: ["coat"], accent: "hsl(330,20%,40%)" },
  },
  episodes: [
    {
      title: "壁の向こうの声",
      next: "第2話「秘密協定」",
      hook: [{ set: "wall", cast: WALL, lines: [{ kin: "壁一枚、/向こうに推し。", y: 0.2, d: 2.0 }] }],
      shots: [
        { set: "room", cam: "left", cast: [{ id: "hinata", x: 0.35, look: 1, y: -60, s: 1.1 }], lines: [
          { narr: "春野ひなた、25歳。/今日から一人暮らし。" },
          { label: "春野ひなた", sub: "会社員・アイドルオタク", who: "hinata" },
          { who: "hinata", say: "推しの/ポスター、/よし！", eyes: "smile", side: "R" },
        ] },
        { set: "room", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [
          { sfx: "♪♪", x: 0.8, y: 0.4, size: 100, color: "#ff7a93" },
          { who: "hinata", say: "NOVA LINEの新曲、/最高……！", blush: true, eyes: "closed" },
        ] },
        { set: "wall", cam: "in", cast: [{ id: "hinata", x: 0.2, look: 1, s: 0.85, y: -40 }, { id: "renM", x: 0.8, look: -1, s: 0.85, y: -40, eyes: "none" }], lines: [
          { sfx: "ドン！", snd: "knock", x: 0.5, y: 0.3, size: 120 },
          { who: "hinata", say: "ひっ！？", eyes: "wide", mark: "!" },
        ] },
        { set: "hall", cam: "right", cast: [{ id: "hinata", ...L }, { id: "renM", ...R }], lines: [
          { sfx: "ピンポーン", snd: "door", x: 0.5, y: 0.17, size: 80, rot: -4 },
          { who: "renM", say: "隣の者です。/壁、薄いんで。" },
          { who: "hinata", say: "す、/すみません！", sweat: true },
        ] },
        { set: "hall", cam: "push", cast: [{ id: "renM", ...CLOSE }], lines: [{ who: "renM", say: "その曲、/音量を/下げてもらえます？" }] },
        { set: "hall", cam: "in", cut: "hard", cast: [{ id: "ren", ...CLOSE }], lines: [
          { sfx: "スッ", x: 0.78, y: 0.5, size: 90 },
          { who: "ren", say: "……本人/なんで。", eyes: "narrow", snd: "sting" },
        ] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "hinata", x: 0.5, s: 1.45, y: 160, eyes: "wide", blush: true }], lines: [{ big: "推しが、/隣に！？" }] },
      ],
    },
    {
      title: "秘密協定",
      next: "第3話「壁越しのレッスン」",
      hook: [{ set: "paper", speed: true, cast: [{ id: "ren", x: 0.5, s: 1.4, y: 150, eyes: "narrow" }], lines: [{ big: "このことは、/秘密で。", d: 2.0 }] }],
      shots: [
        { set: "hall", cam: "left", cast: [{ id: "hinata", ...L }, { id: "ren", ...R }], lines: [
          { narr: "翌朝。" },
          { label: "天城レン", sub: "NOVA LINE", who: "ren" },
          { who: "ren", say: "ここに/住んでること、/内緒にしてほしい。" },
        ] },
        { set: "hall", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [
          { who: "hinata", say: "推しの生活を/守るのは、/ファンの務め！", eyes: "glare", mark: "!" },
        ] },
        { set: "wall", cam: "in", cast: WALL, lines: [
          { narr: "秘密協定・その1/廊下では、他人のふり。" },
          { narr: "その2/壁ごしに、話さない。" },
          { narr: "その3/お互い、深入りしない。" },
        ] },
        { set: "room", cam: "in", cast: [{ id: "hinata", ...CLOSE }], lines: [{ who: "hinata", think: "推しと/秘密協定……/夢かな。", blush: true, eyes: "closed" }] },
        { set: "wall", cam: "right", cast: WALL, lines: [
          { narr: "その夜。/壁の向こうから――" },
          { who: "ren", say: "♪ 君の夜を/照らしたい", eyes: "closed" },
        ] },
        { set: "room", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [{ who: "hinata", think: "この歌、/聴いたこと/ない……", eyes: "wide" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "hinata", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "まさか、/未発表の新曲！？" }] },
      ],
    },
    {
      title: "壁越しのレッスン",
      next: "第4話「隣の部屋の嘘」",
      hook: [{ set: "wall", cast: WALL, lines: [{ sfx: "コン", snd: "knock", x: 0.5, y: 0.3, size: 120, d: 0.5 }, { kin: "ノック1回は、/「いいね」。", y: 0.6, d: 1.6 }], thumb: 2.5 }],
      shots: [
        { set: "wall", cam: "left", cast: WALL, lines: [
          { narr: "協定その2は、3日で破られた。" },
          { who: "ren", say: "新曲、/どうだった？" },
          { who: "hinata", say: "壁ごしは/禁止です！", sweat: true },
        ] },
        { set: "wall", cam: "right", cast: WALL, lines: [
          { who: "ren", say: "じゃあ/ノックで。", eyes: "smile" },
          { who: "ren", say: "1回はいい、/2回はダメ。" },
        ] },
        { t: "page", koma: [
          { set: "room", fy: 0.75, cast: [{ id: "hinata", x: 0.5, s: 1.25 }], lines: [{ sfx: "コンコン", snd: "knock", x: 0.3, y: 0.3, size: 80 }, { who: "hinata", think: "サビが/少し速い。" }] },
          { set: "wall", fy: 0.7, zoom: 1.4, fx: 0.9, cast: [{ id: "ren", x: 0.8, look: -1, s: 0.85, y: -40 }], lines: [{ who: "ren", say: "厳しいな。", eyes: "smile", at: [0.3, 0.12] }] },
        ] },
        { set: "room", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [{ who: "hinata", think: "推しが、/私の感想で/歌い直してる……", blush: true }] },
        { set: "hall", cam: "left", cast: [{ id: "hinata", ...L }, { id: "reporter", ...R, eyes: "none" }], lines: [
          { narr: "翌朝。" },
          { who: "reporter", say: "週刊誌の/者ですが。" },
        ] },
        { set: "hall", cam: "push", cast: [{ id: "reporter", ...CLOSE, eyes: "glare" }], lines: [{ who: "reporter", say: "隣の部屋、/どなたが/住んでます？", snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "hinata", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "バレた……！？" }] },
      ],
    },
    {
      title: "隣の部屋の嘘",
      next: "第5話「推しじゃなくて」",
      hook: [{ set: "hall", cast: [{ id: "hinata", ...CLOSE, eyes: "glare" }], lines: [{ kin: "推しを守るための、/嘘。", y: 0.2, d: 2.0 }] }],
      shots: [
        { set: "hall", cam: "left", cast: [{ id: "hinata", ...L }, { id: "reporter", ...R, eyes: "none" }], lines: [
          { who: "hinata", say: "と、隣は……", sweat: true },
          { who: "hinata", say: "私の兄です！", eyes: "glare" },
          { who: "reporter", say: "お兄さん？", mark: "?" },
        ] },
        { set: "hall", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [{ who: "hinata", say: "会社員の兄。/すごく/地味な兄です。", sweat: true }] },
        { set: "hall", cam: "right", cast: [{ id: "reporter", ...R, eyes: "none" }], lines: [{ who: "reporter", say: "……そうですか。/また来ます。" }] },
        { set: "room", cam: "left", cast: [{ id: "hinata", ...L }, { id: "ren", ...R }], lines: [
          { narr: "その夜。" },
          { who: "ren", say: "地味な兄、/ありがとう。", eyes: "smile" },
          { who: "hinata", say: "聞いてたん/ですか！？", blush: true, mark: "!" },
        ] },
        { set: "room", cam: "in", cast: [{ id: "ren", ...CLOSE }], lines: [{ who: "ren", say: "君が隣で、/よかった。", eyes: "smile" }] },
        { set: "room", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [
          { sfx: "ドキン", snd: "heart", x: 0.78, y: 0.5, size: 96, color: "#ff7a93" },
          { who: "hinata", think: "近い……/推しが、/近い……！", blush: true, mark: "heart" },
        ] },
        { set: "hall", cam: "in", cast: [{ id: "kuroda", ...R, enter: "r" }], lines: [
          { sfx: "ガチャ", x: 0.3, y: 0.3, size: 100 },
          { label: "黒田", sub: "レンのマネージャー", who: "kuroda" },
          { who: "kuroda", say: "レン。" },
        ] },
        { set: "hall", cam: "push", cast: [{ id: "kuroda", ...CLOSE }], lines: [{ who: "kuroda", say: "その子、/誰だ？", glint: true, snd: "sting" }, { sfx: "キラッ", x: 0.8, y: 0.5, size: 84, color: "#ffc53d" }] },
      ],
    },
    {
      title: "推しじゃなくて",
      next: "第6話「新しい協定」",
      hook: [{ set: "wall", cast: WALL, lines: [{ sfx: "コン、コン、コン", snd: "knock", x: 0.5, y: 0.3, size: 90, d: 0.5 }, { kin: "決めていない、/3回目の合図。", y: 0.6, d: 1.6 }], thumb: 2.5 }],
      shots: [
        { set: "room", cam: "left", cast: [{ id: "hinata", ...L }, { id: "kuroda", ...R }], lines: [
          { who: "kuroda", say: "週刊誌が/嗅ぎ回っている。" },
          { who: "kuroda", say: "君がいると、/レンが危ない。", glint: true },
        ] },
        { set: "room", cam: "push", cast: [{ id: "hinata", ...CLOSE }], lines: [
          { who: "hinata", say: "……わかり/ました。", eyes: "sad" },
          { who: "hinata", say: "私が/引っ越します。", eyes: "closed" },
        ] },
        { set: "room", cam: "in", d: { boxes: true }, cast: [{ id: "hinata", x: 0.6, look: -1, y: -60, s: 1.05 }], lines: [
          { narr: "一週間後。" },
          { who: "hinata", think: "推しの生活を/守る。/それがファン。", eyes: "closed" },
        ] },
        { set: "wall", cam: "right", cast: WALL, lines: [
          { sfx: "コン、コン、コン", snd: "knock", x: 0.5, y: 0.25, size: 90 },
          { who: "hinata", think: "3回……？/そんな合図、/ない。", eyes: "wide" },
        ] },
        { set: "hall", cam: "left", cast: [{ id: "hinata", ...L }, { id: "ren", ...R }], lines: [
          { sfx: "ピンポーン", snd: "door", x: 0.5, y: 0.17, size: 80, rot: -4 },
          { who: "ren", say: "行かないで/ほしい。" },
        ] },
        { set: "hall", cam: "push", cast: [{ id: "ren", ...CLOSE }], lines: [
          { who: "ren", say: "推しと/してじゃ/なくて――" },
          { who: "ren", say: "隣の部屋の、/俺として。", blush: true },
        ] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "hinata", x: 0.5, s: 1.45, y: 160, eyes: "wide", blush: true }], lines: [{ big: "それって……！？" }] },
      ],
    },
  ],
});
