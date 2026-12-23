// ちょうせい値は ここに あつめる
export const VERSION = '2026-12-23d';
export const CFG = {
  startR: 0.12,
  speed: { k: 5.0, p: 0.7, accel: 3.4, brake: 2.6 },   // はやさ = k * R^p
  hop: 1.7,                 // ジャンプの高さ（雪玉の半径の何ばい）
  crack: { speed: 0.42, min: 0.07, max: 0.17, back: 0.55, safe: 1.1 }, // われる はやさ / ちぢむ割合 / かけらで もどる割合 / むてき秒
  gain: [0.092, 0.125, 0.15, 0.09],    // エリアごとの 大きくなりやすさ（にわ・まち・やま・なだれ）
  cap: [0.6, 2.9, 7.0, 90], capMax: [1.3, 4.6, 9.5, 99], // cap から 育ちにくくなり capMax で とまる（つぎの場所へ いきたくなる）
  snowGain: 0.0015,         // あたらしい雪の上を ころがったときの 成長
  assist: { after: [30, 42, 30, 99], over: 16, max: 4 }, // おそい人は だんだん 育ちやすくする
  combo: { time: 1.15, gauge: 0.018, crackLoss: 0.4 },
  turbo: { time: 5.0, speed: 1.25, eat: 1.5, reach: 1.15 },
  tier: 1.5,                // カメラが ひくタイミング（半径の比）
  mountainR: 2.5,           // この大きさで やまへの やじるし
  peakR: 6.4, peakGrow: 1.12,
  final: { time: 55, speed: 1.45, reach: 1.15 },
  reach: 0.93,              // ふむ はんい（半径の何ばいまで）。大きくすると 吸いよせに 見える
  downhill: 1.9,            // くだり坂の はやくなりかた
  row: { wait: 3, grow: 0.5, gauge: 0.3 }, // 列：wait秒いないに つぎを とる。ぜんぶ とると grow×こ数ぶん よけいに 大きくなる
  crow: { first: 24, every: 15, eatR: 0.75, loss: 0.09 }, // おじゃまカラス（eatR より大きいと まきこめる）
  mountSpeed: 1.3,
  cam: { pitch: 0.72, dist: 10.5, distTall: 11.5, zoom: 0.9 }, // 見おろす角度・きょり・大きくなったとき ひく はやさ
  stars: [30, 50, 65],      // まちの％で ほし
};
export const V = R => CFG.speed.k * Math.pow(R, CFG.speed.p);

// q=のみこむのに いる半径, c=まるい当たり / b=はこの当たり[よこ半分,おく半分], h=高さ
// a=エリア, sn=のっている雪の量, t=おとの しゅるい
const T = (q, c, h, o = {}) => ({ q, h, ...(Array.isArray(c) ? { b: c, c: Math.hypot(c[0], c[1]) } : { c }), sn: .6, ...o });
export const TYPES = {
  // --- にわ ---
  berry: T(.05, .045, .08, { sn: 0 }), acorn: T(.07, .055, .1, { sn: 0 }), leaf: T(.075, .09, .04, { sn: 0 }),
  candy: T(.085, .08, .08, { sn: 0 }), mikan: T(.10, .085, .15, { sn: 0 }), pinecone: T(.115, .08, .16, { sn: .3 }),
  pebble: T(.145, .11, .13, { sn: .35, t: 'stone' }), duck: T(.135, .11, .2, { sn: 0, t: 'squeak' }), glove: T(.15, .13, .1, { sn: 0 }),
  toycar: T(.175, .14, .15, { sn: 0, t: 'metal' }), boot: T(.2, .13, .3, { sn: 0 }), scoop: T(.215, .16, .4, { sn: 0, t: 'metal' }),
  ball: T(.23, .2, .4, { sn: 0, t: 'squeak' }), pot: T(.25, .18, .42, { sn: .3, t: 'stone' }), bucket: T(.27, .2, .4, { sn: 0, t: 'metal' }),
  can: T(.285, .2, .4, { sn: 0, t: 'metal' }), stone: T(.31, .27, .32, { sn: .7, t: 'stone' }), teddy: T(.32, .22, .5, { sn: 0, t: 'squeak' }),
  cat: T(.34, .2, .42, { sn: 0, t: 'cat' }), gnome: T(.36, .2, .7, { sn: 0 }), stool: T(.40, .26, .5, { t: 'wood' }), sled: T(.42, .36, .25, { sn: 0, t: 'wood' }),
  dog: T(.45, .3, .6, { sn: 0, t: 'dog' }), minisnow: T(.47, .32, .95, { sn: 0, t: 'snow' }), barrow: T(.5, .45, .6, { sn: .2, t: 'metal' }),
  fence: T(.5, [.5, .1], .9, { t: 'wood' }), lantern: T(.6, .34, 1.3, { t: 'stone' }), doghouse: T(.62, [.5, .55], 1.0, { t: 'wood' }),
  crow: T(.6, .22, .4, { sn: 0, t: 'crow' }),
  // --- まち ---
  bush: T(.62, .5, .85, { sn: .8 }), cone: T(.55, .28, .75, { sn: 0 }), box: T(.6, .42, .65, { sn: .3 }), trash: T(.64, .36, .95, { t: 'metal' }),
  bike: T(.7, .55, 1.05, { sn: 0, t: 'bell' }), tire: T(.72, .5, .7, { sn: .4 }), post: T(.82, .38, 1.4, { sn: .8, t: 'metal' }),
  sign: T(.88, .2, 2.3, { sn: 0, t: 'metal' }), scooter: T(.85, .6, 1.2, { sn: 0, t: 'horn' }), bench: T(.95, [.9, .35], .9, { t: 'wood' }),
  drum: T(1.0, .5, 1.3, { t: 'metal' }), snowman: T(1.05, .75, 2.1, { sn: 0, t: 'snow' }), vending: T(1.12, [.6, .45], 1.95, { t: 'metal' }),
  booth: T(1.3, .6, 2.4, { t: 'metal' }), lamp: T(1.4, .16, 4.2, { t: 'metal' }), car: T(1.55, [.95, 1.9], 1.5, { t: 'horn' }),
  stall: T(1.75, [1.4, .9], 2.5, { t: 'wood' }), slide: T(1.8, [.7, 1.8], 2.4, { t: 'metal' }), swing: T(1.85, [1.7, .7], 2.5, { t: 'metal' }),
  tree: T(1.95, .5, 4.8, { t: 'wood' }), truck: T(2.1, [1.1, 2.6], 2.7, { t: 'horn' }), pole: T(2.35, .2, 8, { t: 'wood' }),
  bus: T(2.75, [1.25, 4.4], 3, { t: 'horn' }), torii: T(3.0, [2.8, .4], 5, { t: 'wood' }),
  // --- やま ---
  deer: T(1.3, .7, 1.9, { sn: 0, t: 'squeak' }), log: T(1.5, [1.3, .7], 1.1, { t: 'wood' }), firS: T(1.6, .7, 3.4, { sn: .9, t: 'wood' }),
  firM: T(2.5, 1.0, 5.8, { sn: .9, t: 'wood' }), firL: T(3.6, 1.4, 9, { sn: .9, t: 'wood' }), rock: T(3.1, 2.2, 2.8, { t: 'stone' }),
  lift: T(3.4, .7, 11, { t: 'metal' }), cabin: T(4.1, [3, 2.6], 5, { bd: 1, t: 'wood' }), crag: T(5.6, 4.2, 6, { t: 'stone' }),
  boulder: T(4.3, 2.1, 4.2, { sn: .3, t: 'stone' }), train: T(4.5, [1.5, 6.4], 3.8, { sn: .5, t: 'horn' }),
  // --- たてもの（bd=まちの％に かぞえる） ---
  houseA: T(5.0, [4.2, 3.7], 6.6, { bd: 1, sn: 1 }), houseB: T(5.2, [4.3, 3.8], 7.4, { bd: 1, sn: 1 }), houseC: T(5.4, [4.4, 3.8], 6.2, { bd: 1, sn: 1 }),
  home: T(5.0, [5.6, 3.7], 7, { bd: 1, sn: 1 }), shop: T(5.6, [5, 4], 5.4, { bd: 1 }), conveni: T(5.9, [6.5, 4.6], 4.6, { bd: 1 }),
  shrine: T(6.6, [5.2, 4.6], 8, { bd: 1, sn: 1 }), tank: T(6.2, 3, 12, { bd: 1 }), station: T(7.4, [11, 5], 7.5, { bd: 1 }),
  flats: T(8.0, [8.5, 5], 14, { bd: 1 }), clock: T(8.6, 3.6, 21, { bd: 1 }), school: T(9.4, [15, 6], 12.5, { bd: 1 }),
  wheel: T(10.2, [10, 3], 23, { bd: 1 }), tower: T(11.6, [6, 6], 38, { bd: 1 }),
};
for (const k in TYPES) TYPES[k].n = k;
