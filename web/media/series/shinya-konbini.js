/*
 * 深夜0時のコンビニ (The Midnight Konbini). Original story; all characters are fictional.
 * The arc: each night at 0:00 a customer buys one salmon onigiri and leaves a
 * number on the receipt. The numbers count down to a promise from seven years ago.
 */
const L = { x: 0.27, look: 1, y: -60, s: 1.05 }, R = { x: 0.72, look: -1, y: -60, s: 1.05 };
const CLOSE = { x: 0.5, s: 1.45, y: 80 };

defineSeries({
  slug: "shinya-konbini",
  title: "深夜0時のコンビニ",
  titleLines: ["深夜0時の", "コンビニ"],
  hue: 265,
  music: { chords: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 64], [38, 57, 60, 64, 65], [36, 55, 59, 62, 64]], bar: 5, cutoff: 800, keys: 3, texture: "hum" },
  cast: {
    minato: { hair: "messy", acc: ["uniform"], accent: "hsl(265,70%,62%)" },
    yui: { hair: "long", acc: ["scarf"], accent: "hsl(350,80%,70%)" },
    tencho: { hair: "thin", acc: ["glasses", "uniform"], accent: "hsl(265,70%,62%)" },
  },
  episodes: [
    {
      title: "0時の客",
      next: "第2話「減っていく数字」",
      hook: [{ set: "clock", d: { time: "0:00" }, lines: [{ sfx: "ピッ", snd: "beep", x: 0.5, y: 0.28, size: 110, d: 0.4 }, { kin: "毎晩、/0時ちょうどに。", y: 0.68, d: 1.6 }] }],
      shots: [
        { set: "konbini", cam: "left", cast: [{ id: "minato", ...R }], lines: [
          { narr: "深夜のコンビニ「ムーンマート」。" },
          { label: "湊", sub: "大学生・深夜バイト", who: "minato" },
          { who: "minato", think: "夜勤3か月目。/客は、ほぼ/来ない。", eyes: "narrow" },
        ] },
        { set: "konbini-door", d: { time: "23:59" }, cam: "in", lines: [{ narr: "……ただ一人を除いて。" }] },
        { set: "konbini-door", d: { time: "0:00", figure: true }, cam: "push", cut: "hard", lines: [{ sfx: "ピンポーン", snd: "door", x: 0.5, y: 0.5, size: 96, rot: -4, d: 1.8 }] },
        { set: "konbini", cam: "right", cast: [{ id: "yui", ...L }, { id: "minato", ...R }], lines: [
          { label: "0時の客", sub: "名前は知らない", who: "yui" },
          { who: "yui", say: "これ、/ください。" },
          { who: "minato", say: "あ、/はい。", eyes: "wide" },
        ] },
        { set: "onigiri", cam: "in", lines: [{ narr: "いつも同じ、鮭おにぎり。/130円。", snd: "beep" }] },
        { set: "konbini", cam: "left", cast: [{ id: "yui", ...L }, { id: "minato", ...R }], lines: [
          { who: "minato", say: "レシートは……" },
          { who: "yui", say: "ください。", eyes: "closed" },
          { sfx: "カリカリ", x: 0.3, y: 0.52, size: 80, rot: 6 },
        ] },
        { t: "page", koma: [
          { set: "konbini-door", d: { time: "0:02" }, fy: 0.5, cam: "in", lines: [{ narr: "数字をひとつ書いて、/置いていく。" }] },
          { set: "receipt", d: { mark: "7" }, fy: 0.62, cam: "in", lines: [{ who: "minato", say: "7……？", at: [0.78, 0.3] }] },
        ] },
        { set: "receipt", d: { mark: "6", rot: -4 }, cam: "push", lines: [{ narr: "次の夜は、6。", snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "minato", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "数字が、/減ってる……？" }] },
      ],
    },
    {
      title: "減っていく数字",
      next: "第3話「鮭おにぎりの記憶」",
      hook: [{ set: "receipt", d: { mark: "5" }, lines: [{ kin: "残り、5。", y: 0.47, ink: true, size: 64, d: 2.0 }] }],
      shots: [
        { set: "konbini", cam: "left", cast: [{ id: "tencho", ...L }, { id: "minato", ...R }], lines: [
          { label: "店長", sub: "ムーンマート店長", who: "tencho" },
          { who: "tencho", say: "0時の子？/1年前から/来てるよ。", eyes: "smile" },
          { who: "minato", say: "1年も！？", eyes: "wide", mark: "!" },
        ] },
        { set: "konbini", cam: "in", cast: [{ id: "tencho", x: 0.5, s: 1.4, y: 60 }], lines: [
          { who: "tencho", say: "でも数字を/書き始めたのは、/湊くんが来てから。", glint: true },
        ] },
        { set: "konbini", cam: "push", cast: [{ id: "minato", ...CLOSE }], lines: [{ who: "minato", think: "俺が/来てから……？", mark: "?" }] },
        { set: "konbini-door", d: { time: "0:00", figure: true }, cam: "in", lines: [{ sfx: "ピンポーン", snd: "door", x: 0.5, y: 0.5, size: 96, rot: -4, d: 1.4 }] },
        { set: "konbini", cam: "right", cast: [{ id: "yui", ...L }, { id: "minato", ...R }], lines: [
          { who: "minato", say: "その数字って、/何ですか？" },
          { who: "yui", say: "……ないしょ。", eyes: "smile" },
        ] },
        { t: "page", koma: [
          { set: "receipt", d: { mark: "5" }, fy: 0.6, lines: [{ narr: "5。" }] },
          { set: "receipt", d: { mark: "4", rot: -5 }, fy: 0.6, lines: [{ narr: "4。", at: [40, 700] }] },
        ] },
        { set: "note", d: { text: "4/まだ、/思い出さない？" }, cam: "in", lines: [{ narr: "レシートの裏に。", at: [40, 150], snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "minato", x: 0.5, s: 1.45, y: 160, eyes: "wide" }], lines: [{ big: "思い出す……？/俺が？" }] },
      ],
    },
    {
      title: "鮭おにぎりの記憶",
      next: "第4話「来なかった夜」",
      hook: [{ set: "rooftop", mood: "memory", cast: [{ id: "yui", x: 0.5, s: 0.9, y: -40, eyes: "smile" }], lines: [{ kin: "7年前の、/夏。", ink: true, y: 0.22, d: 2.0 }] }],
      shots: [
        { set: "konbini", cam: "in", cast: [{ id: "minato", ...CLOSE }], lines: [
          { narr: "数字は、3。" },
          { who: "minato", think: "鮭おにぎり、/0時……/どこかで。", eyes: "narrow" },
        ] },
        { set: "rooftop", mood: "memory", cam: "left", cast: [{ id: "yui", x: 0.28, look: 1, s: 0.9, y: -40 }, { id: "minato", x: 0.72, look: -1, s: 0.9, y: -40 }], lines: [
          { narr: "7年前。/入院していた病院の屋上。", paper: true },
          { who: "yui", say: "はんぶん、/あげる。", eyes: "smile" },
        ] },
        { set: "onigiri", mood: "memory", cam: "in", lines: [{ who: "yui", off: "L", side: "L", say: "鮭が/いちばん/おいしいの。", at: [0.3, 0.28] }] },
        { set: "rooftop", mood: "memory", cam: "right", cast: [{ id: "yui", x: 0.28, look: 1, s: 0.9, y: -40 }, { id: "minato", x: 0.72, look: -1, s: 0.9, y: -40 }], lines: [
          { who: "minato", say: "元気に/なったら、/また会える？" },
          { who: "yui", say: "じゃあ、/約束ね。", eyes: "smile" },
        ] },
        { set: "konbini", cam: "push", cast: [{ id: "minato", ...CLOSE }], lines: [{ who: "minato", say: "あの子が……/彼女？", eyes: "wide", mark: "!", snd: "sting" }] },
        { set: "konbini", cam: "left", cast: [{ id: "yui", ...L }, { id: "minato", ...R }], lines: [
          { who: "minato", say: "あの！/君は――" },
          { who: "yui", say: "続きは、/明日。", eyes: "closed" },
        ] },
        { set: "note", d: { text: "1/明日の0時、/約束の場所で。" }, cam: "push", lines: [{ narr: "3、2……そして、1。", at: [40, 150] }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "minato", x: 0.5, s: 1.45, y: 160, eyes: "wide", sweat: true }], lines: [{ big: "約束の、/場所……？" }] },
      ],
    },
    {
      title: "来なかった夜",
      next: "第5話「ゼロの約束」",
      hook: [{ set: "clock", d: { time: "0:00" }, lines: [{ kin: "その夜、/彼女は来なかった。", y: 0.2, d: 2.0 }] }],
      shots: [
        { set: "konbini-door", d: { time: "0:00" }, cam: "in", lines: [{ narr: "0時。" }, { wait: 0.8 }] },
        { set: "konbini-door", d: { time: "0:15" }, cam: "in", cut: "hard", lines: [{ narr: "0時15分。" }] },
        { set: "konbini", cam: "push", cast: [{ id: "minato", ...CLOSE }], lines: [{ who: "minato", think: "来ない……/なんで？", eyes: "sad", sweat: true }] },
        { set: "note", d: { text: "1/明日の0時、/約束の場所で。" }, cam: "in", lines: [{ who: "minato", off: "R", think: "約束の/場所……", at: [0.72, 0.17] }] },
        { t: "page", koma: [
          { set: "rooftop", mood: "memory", fy: 0.5, cast: [{ id: "yui", x: 0.5, s: 0.9, y: -40, eyes: "smile" }], lines: [{ who: "yui", say: "あの歩道橋、/星がきれい/なんだって。" }] },
          { set: "konbini", fy: 0.75, cast: [{ id: "minato", x: 0.5, s: 1.25 }], lines: [{ who: "minato", shout: "歩道橋だ！", eyes: "wide" }] },
        ] },
        { set: "konbini", cam: "right", cast: [{ id: "tencho", ...L }, { id: "minato", ...R }], lines: [
          { who: "minato", say: "店長、/すみません！" },
          { who: "tencho", say: "行って/おいで。", eyes: "smile" },
        ] },
        { set: "bridge", cam: "left", cast: [{ id: "minato", x: 0.5, s: 1.1, y: -40, enter: "r" }], lines: [
          { narr: "0時30分。/病院前の歩道橋。" },
          { who: "minato", say: "はぁ、はぁ……/いない……", sweat: true, eyes: "sad" },
        ] },
        { set: "receipt", d: { mark: "0", memo: "うしろ。", memoY: 330 }, cam: "push", lines: [{ narr: "手すりに、レシート。", snd: "sting" }] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "minato", x: 0.5, s: 1.45, y: 160, eyes: "wide" }], lines: [{ big: "うしろ……？" }] },
      ],
    },
    {
      title: "ゼロの約束",
      next: "第6話「ふたりの夜勤」",
      hook: [{ set: "bridge", cast: [{ id: "yui", x: 0.5, s: 1.3, y: 40, eyes: "smile" }], lines: [{ who: "yui", say: "遅いよ。", d: 2.0 }] }],
      shots: [
        { set: "bridge", cam: "left", cast: [{ id: "minato", ...L }, { id: "yui", ...R }], lines: [
          { who: "yui", say: "遅いよ、/湊くん。", eyes: "smile" },
          { who: "minato", say: "君は……！", eyes: "wide", mark: "!" },
        ] },
        { set: "bridge", cam: "in", cast: [{ id: "yui", ...CLOSE }], lines: [
          { who: "yui", say: "結衣。/7年前、/屋上で会った。", eyes: "smile" },
          { label: "結衣", sub: "0時の客", who: "yui" },
        ] },
        { set: "bridge", cam: "push", cast: [{ id: "minato", ...CLOSE }], lines: [{ who: "minato", say: "ごめん。/ずっと/忘れてた。", eyes: "sad" }] },
        { set: "bridge", cam: "right", cast: [{ id: "minato", ...L }, { id: "yui", ...R }], lines: [
          { who: "yui", say: "知ってた。/だから、/数えてたの。" },
          { who: "minato", say: "何を？" },
        ] },
        { set: "bridge", cam: "in", cast: [{ id: "yui", ...CLOSE }], lines: [{ who: "yui", say: "思い出して/くれるまでの/日にち。", blush: true }] },
        { set: "onigiri", cam: "in", lines: [{ who: "yui", off: "R", side: "R", say: "はい、/はんぶん。", at: [0.72, 0.25] }] },
        { set: "bridge", cam: "push", cast: [{ id: "yui", ...CLOSE }], lines: [
          { who: "yui", say: "明日から、/私もあの店で/働くの。", eyes: "smile" },
          { who: "yui", say: "よろしくね、/先輩。", mark: "heart", blush: true },
        ] },
        { set: "paper", speed: true, cut: "flash", cast: [{ id: "minato", x: 0.5, s: 1.45, y: 160, eyes: "wide", blush: true }], lines: [{ big: "せ、先輩！？" }] },
      ],
    },
  ],
});
