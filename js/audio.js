// おと：ぜんぶ Web Audio で つくる
let ac, master, music, sfx, rev, roll = null, nb, started = false; const MG = 1.35;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export function init() {
  if (ac) { ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch (e) { return; }
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = .75; master.connect(comp); music = ac.createGain(); music.gain.value = MG; music.connect(master); sfx = ac.createGain(); sfx.gain.value = .9; sfx.connect(master);
  const L = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
  const cv = ac.createConvolver(); cv.buffer = ir; rev = ac.createGain(); rev.gain.value = .3; rev.connect(cv); cv.connect(master);
  nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  // ころがる音：ひくい ゴロゴロ と 雪の シャリシャリ
  const bb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); { const d = bb.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .985 + (Math.random() * 2 - 1) * .13; d[i] = v; } }
  const mk = (buf, type, f, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfx); s.start(); return { fl, g }; };
  roll = { low: mk(bb, 'lowpass', 300, .8), hi: mk(nb, 'bandpass', 2600, .7), wind: mk(nb, 'bandpass', 500, .5) };
  for (const n of VOICES) fetch(`voice/${n}.mp3?v=20261224a`).then(r => r.arrayBuffer()).then(b => new Promise((ok, ng) => ac.decodeAudioData(b, ok, ng))).then(a => vbuf[n] = a).catch(() => { });
  document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : ac.resume(); });
}
const now = () => ac.currentTime;
// こえ：chibi-tts で作っておいた mp3（tools/voice.mjs）
const VOICES = ['omycar', 'mycar', 'konaide', 'abunai'], vbuf = {}; let vsrc = null, vEnd = 0;
export function hush() { try { vsrc?.stop(); } catch (e) { } vEnd = 0; }
function env(g, t, a, p, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, t, d, v, type = 'sine', o = {}) { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt || d)); env(g, t, o.a || .003, v, d); let n = s; if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; s.connect(l); n = l; } if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.6; lg.gain.value = f * o.vib; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + d + .1); } if (o.det) s.detune.value = o.det; n.connect(g); g.connect(o.bus || sfx); if (o.rev) { const r = ac.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(rev); } s.start(t); s.stop(t + (o.a || 0) + d + .05); }
function noise(t, d, v, type, f, q = 1, o = {}) { const s = ac.createBufferSource(); s.buffer = nb; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + d); fl.Q.value = q; const g = ac.createGain(); env(g, t, o.a || .002, v, d); s.connect(fl); fl.connect(g); g.connect(o.bus || sfx); if (o.rev) { const r = ac.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(rev); } s.start(t, Math.random() * 1.2); s.stop(t + d + .1); }
// ===== こうかおん =====
const PENTA = [0, 2, 4, 7, 9]; let lastEat = 0, bigT = 0;
export const S = {
  voice(n, rate = 1) { if (!ac || !vbuf[n] || now() < vEnd) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = vbuf[n]; s.playbackRate.value = rate; g.gain.value = 1.25; s.connect(g); g.connect(master); s.start(); vsrc = s; vEnd = now() + vbuf[n].duration / rate + .3; duck(.5, .8); },
  chain(c) { if (!ac) return; const t = now(), m = 79 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(c - 3, 9)]; tone(mtof(m), t + .03, .28, .15, 'sine', { rev: .5 }); tone(mtof(m + 12), t + .06, .2, .06, 'sine', { rev: .5 }); },
  row() { if (!ac) return; const t = now(); [72, 76, 79, 84, 88].forEach((m, i) => { tone(mtof(m), t + i * .07, .35, .14, 'square', { lp: 3200, rev: .4 }); tone(mtof(m + 12), t + i * .07, .2, .06, 'sine', { rev: .6 }); }); noise(t + .3, .5, .1, 'highpass', 5000, .7, { rev: .5 }); },
  eat(combo, q, kind, rel) {
    if (!ac) return; const t = now(); if (t - lastEat < .032) return; lastEat = t;
    const i = Math.min(combo - 1, 24), oct = q < .6 ? 72 : q < 3 ? 65 : 60, f = mtof(oct + 12 * Math.floor(i / 5) * (i < 15 ? 1 : 1) - (i >= 15 ? 12 : 0) + PENTA[i % 5]);
    tone(f, t, .16, .15, 'triangle', { rev: .25 }); tone(f * 2.01, t, .07, .06); tone(f * .5, t, .06, .10, 'sine', { to: f * .8 });
    noise(t, .05 + Math.min(.12, q * .03), .13, 'bandpass', q < .6 ? 3400 : q < 4 ? 1900 : 1000, .9);
    if (q > 3.9 && t - bigT > .07) { bigT = t; tone(95, t, .4, .5, 'sine', { to: 34 }); noise(t, .5, .32, 'lowpass', 900, .6, { to: 160, rev: .3 }); for (let k = 0; k < 3; k++) noise(t + .03 + Math.random() * .22, .05, .13, 'bandpass', 700 + Math.random() * 1800, 5); }
    const v = Math.min(.12, .05 + rel * .06);
    if (kind === 'metal') { tone(620 + Math.random() * 200, t, .22, v * .6, 'square', { lp: 2400 }); tone(1470, t, .16, v * .5); }
    else if (kind === 'stone') noise(t, .09, v * 1.8, 'lowpass', 700, 2); else if (kind === 'wood') { tone(260 + Math.random() * 80, t, .07, v * 1.6, 'triangle'); noise(t, .04, v, 'bandpass', 900, 3); }
    else if (kind === 'horn') { const h = 330 + Math.random() * 60; tone(h, t + .02, .2, v * .7, 'square', { lp: 1600 }); tone(h * 1.26, t + .02, .2, v * .7, 'square', { lp: 1600 }); }
    else if (kind === 'bell') { tone(2100, t, .3, v * .7); tone(2100, t + .1, .3, v * .7); } else if (kind === 'squeak') tone(900, t, .13, v, 'triangle', { to: 1500 });
    else if (kind === 'cat') { tone(720, t, .34, v, 'sawtooth', { to: 480, lp: 1900 }); } else if (kind === 'dog') S.bark(); else if (kind === 'snow') noise(t, .16, v * 1.6, 'lowpass', 1500, .5);
  },
  bark() { if (!ac) return; const t = now(); for (const k of [0, .17]) { tone(520, t + k, .1, .16, 'sawtooth', { to: 240, lp: 1500 }); noise(t + k, .05, .06, 'bandpass', 1200, 1); } },
  crack(k) { if (!ac) return; const t = now(); noise(t, .09, .8, 'highpass', 1500, .7); noise(t, .35, .55, 'lowpass', 2600, .7, { to: 260, rev: .3 }); tone(210, t, .25, .5, 'triangle', { to: 52 }); for (let i = 0; i < 6; i++) noise(t + .04 + Math.random() * .25, .035, .28, 'bandpass', 1500 + Math.random() * 3000, 6); tone(392, t + .06, .18, .1, 'triangle', { to: 262 }); duck(.35, .5); },
  bump() { if (!ac) return; const t = now(); tone(150, t, .12, .3, 'sine', { to: 70 }); noise(t, .06, .14, 'lowpass', 800, 1); },
  chunk() { if (!ac) return; const t = now(); tone(880, t, .08, .09, 'triangle', { to: 1320 }); noise(t, .05, .12, 'bandpass', 2600, 1); },
  hop() { if (!ac) return; const t = now(); tone(260, t, .16, .16, 'triangle', { to: 560 }); noise(t, .08, .1, 'highpass', 2200, 1); },
  land(f) { if (!ac) return; const t = now(); tone(120, t, .16 + f * .1, .22 + f * .25, 'sine', { to: 45 }); noise(t, .2, .2 + f * .15, 'lowpass', 1500, .6, { to: 300 }); },
  tier(n) { if (!ac) return; const t = now(), b = 60 + (n % 3) * 2; [0, 4, 7, 12, 16].forEach((k, i) => { tone(mtof(b + 12 + k), t + i * .055, .5, .13, 'triangle', { rev: .5 }); tone(mtof(b + 24 + k), t + i * .055, .3, .05, 'sine', { rev: .5 }); }); noise(t, .6, .16, 'bandpass', 400, .8, { to: 5000, a: .3, rev: .4 }); tone(70, t, .5, .35, 'sine', { to: 38 }); },
  ready() { if (!ac) return; const t = now(); [79, 83, 86, 91].forEach((m, i) => tone(mtof(m), t + i * .07, .5, .1, 'sine', { rev: .7 })); },
  turbo() { if (!ac) return; const t = now(); noise(t, .8, .45, 'bandpass', 300, .8, { to: 4200, a: .08, rev: .4 }); tone(110, t, .7, .35, 'sawtooth', { to: 440, lp: 1800 }); [72, 76, 79, 84].forEach((m, i) => tone(mtof(m), t + .08 + i * .05, .4, .12, 'square', { lp: 3000, rev: .4 })); },
  act() { if (!ac) return; const t = now(); [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach((c, i) => c.forEach(m => tone(mtof(m), t + i * .13, i === 3 ? 1.1 : .16, .08, 'sawtooth', { lp: 2200, rev: .5 }))); noise(t + .39, 1.2, .16, 'highpass', 5000, .7, { rev: .4 }); },
  rumble() { if (!ac) return; const t = now(); noise(t, 4.4, .8, 'lowpass', 90, .7, { to: 420, a: 3.2, rev: .3 }); tone(38, t, 4, .4, 'sine', { a: 2.5, to: 62 }); },
  thud() { if (!ac) return; const t = now(); tone(110, t, .7, .9, 'sine', { to: 28 }); noise(t, .8, .7, 'lowpass', 1300, .6, { to: 120, rev: .6 }); },
  pop(i) { if (!ac) return; const t = now(); tone(mtof(72 + i * 4), t, .18, .2, 'triangle', { to: mtof(79 + i * 4), rev: .4 }); noise(t, .04, .15, 'highpass', 2000, 1); },
  firework() { if (!ac) return; const t = now(); noise(t, .9, .22, 'lowpass', 900, .6, { to: 100, rev: .8 }); tone(80, t, .3, .2, 'sine', { to: 40 }); for (let i = 0; i < 9; i++) noise(t + .15 + Math.random() * .5, .03, .05, 'highpass', 4500, 1); },
  meow(sad) { if (!ac) return; const t = now(), o = { to: sad ? 430 : 560, lp: 2400, a: .05, vib: .02 }; tone(sad ? 700 : 880, t, .42, .2, 'sawtooth', o); tone(sad ? 1400 : 1750, t, .3, .05, 'sine', { to: 900, a: .05 }); },
  hiss() { if (!ac) return; noise(now(), .4, .22, 'highpass', 3800, .8, { a: .04 }); },
  yip() { if (!ac) return; const t = now(); [0, .16, .34].forEach((k, i) => tone(1050 - i * 90, t + k, .13, .17, 'sawtooth', { to: 560, lp: 2600 })); },
  horn() { if (!ac) return; const t = now(); for (const [k, d] of [[0, .13], [.2, .4]]) { tone(415, t + k, d, .14, 'square', { lp: 1900, a: .01 }); tone(523, t + k, d, .14, 'square', { lp: 1900, a: .01 }); } },
  caw() { if (!ac) return; const t = now(); for (const k of [0, .26]) { tone(690, t + k, .2, .2, 'sawtooth', { to: 470, lp: 2200, a: .02 }); noise(t + k, .18, .12, 'bandpass', 1500, 2, { a: .02 }); } },
  peck() { if (!ac) return; const t = now(); tone(1500, t, .06, .3, 'triangle', { to: 420 }); noise(t, .05, .3, 'highpass', 2500, 1); },
  crunch(big) { if (!ac) return; const t = now(); noise(t, .1 + big * .18, .22 + big * .2, 'lowpass', 1800 - big * 900, .8, { to: 220 }); for (let i = 0; i < 3 + big * 5; i++) noise(t + Math.random() * (.07 + big * .2), .025, .2, 'bandpass', 900 + Math.random() * 2600, 4); },
  count() { if (!ac) return; tone(mtof(84), now(), .1, .14, 'square', { lp: 2600 }); }, click() { if (!ac) return; tone(660, now(), .09, .16, 'triangle', { to: 990 }); },
  star(i) { if (!ac) return; const t = now(); [0, 4, 7, 12].forEach((k, j) => tone(mtof(76 + i * 3 + k), t + j * .045, .5, .12, 'triangle', { rev: .6 })); },
};
function duck(v, d) { if (!ac) return; const t = now(); music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(MG * v, t); music.gain.linearRampToValueAtTime(MG, t + d); }
export function setRoll(R, sp, ground, phase, road) { // R:半径 sp:0..1.5
  if (!roll) return; const t = now(), k = ground ? Math.min(1.4, sp) : 0, lump = .72 + .28 * Math.sin(phase), T = (p, v) => p.setTargetAtTime(v, t, .05), big = Math.min(1, Math.log2(R / .12) / 7);
  T(roll.low.g.gain, k * lump * (.07 + big * .15)); T(roll.low.fl.frequency, (520 - big * 380) * (.7 + k * .5)); T(roll.hi.g.gain, k * lump * (.032 - big * .010) * (road ? .5 : 1)); T(roll.hi.fl.frequency, 3400 - big * 2300); T(roll.wind.g.gain, Math.max(0, sp - .75) * .1 * big); T(roll.wind.fl.frequency, 400 + sp * 400);
}
// ===== おんがく =====
const K = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, nt = s => { const m = /^([A-G])(#?)(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + K[m[1]] + (m[2] ? 1 : 0) : 0; };
const mel = s => s.trim().split(/\s*\|\s*/).map(b => b.trim().split(/\s+/));
const A1 = mel('E5 D5 E5 G5 - E5 C5 . | D5 C5 D5 G5 - D5 B4 . | C5 B4 C5 E5 - C5 A4 . | B4 - G4 A4 B4 - . . | A4 B4 C5 F5 - E5 D5 C5 | G5 - E5 - C5 - . . | D5 E5 F5 A5 - G5 F5 E5 | D5 - G5 - - - . .');
const B1 = mel('A5 - G5 F5 A5 - . . | B5 - A5 G5 B5 - . . | G5 B5 - G5 E5 - G5 - | C6 - B5 A5 E5 - . . | F5 G5 A5 F5 D5 - F5 - | G5 A5 B5 G5 D5 - G5 - | C6 - G5 E5 C6 - G5 E5 | C5 - - - . . . .');
const C1 = mel('E5 - - C5 D5 - E5 - | F5 - - E5 C5 - A4 - | G5 - - E5 G5 - C6 - | B5 - A5 - G5 - D5 - | E5 - - C5 D5 - E5 - | A5 - - G5 F5 - C5 - | F5 - G5 - A5 - F5 - | E5 - G#5 - B5 - - -');
const ch = s => s.split(' ').map(x => { const m = /^([A-G])(m?)(?:\/([A-G]))?$/.exec(x), r = K[m[1]]; return { r, b: m[3] ? K[m[3]] : r, n: [r, r + (m[2] ? 3 : 4), r + 7] }; });
const CA = ch('C G/B Am Em F C/E Dm G'), CB = ch('F G Em Am Dm G C C'), CC = ch('Am F C G Am F Dm E');
const SONG = { title: [[A1, CA], [B1, CB]], 0: [[A1, CA], [B1, CB]], 1: [[A1, CA], [B1, CB], [A1, CA], [C1, CC]], 2: [[C1, CC]], 3: [[A1, CA], [B1, CB]], 4: [[B1, CB], [A1, CA]] };
const TEMPO = { title: 104, 0: 116, 1: 128, 2: 134, 3: 156, 4: 92 }, KEY = { title: 0, 0: 0, 1: 2, 2: 2, 3: 4, 4: 0 };
let sec = 'title', want = null, step = 0, nextT = 0, tur = false;
export function song(s) { want = s; } export function setTurbo(v) { tur = v; }
const box = (m, t, v) => { const f = mtof(m), o = { bus: music, rev: .5 }; tone(f, t, .7, v, 'sine', o); tone(f * 3, t, .22, v * .28, 'sine', { bus: music }); tone(f * 6.1, t, .06, v * .14, 'sine', { bus: music }); };
const mar = (m, t, v) => { tone(mtof(m), t, .22, v, 'sine', { bus: music, rev: .15 }); tone(mtof(m) * 4, t, .05, v * .35, 'sine', { bus: music }); };
const lead = (m, t, d, v) => { tone(mtof(m), t, d, v, 'triangle', { bus: music, a: .02, vib: .006, rev: .35 }); tone(mtof(m), t, d, v * .35, 'square', { bus: music, a: .02, lp: 1700 }); };
const horn = (m, t, d, v) => { for (const e of [-7, 7]) tone(mtof(m), t, d, v, 'sawtooth', { bus: music, a: .035, lp: 1500, det: e, rev: .4 }); };
const bass = (m, t, d, v) => { tone(mtof(m), t, d, v, 'triangle', { bus: music }); tone(mtof(m), t, d * .7, v * .7, 'sine', { bus: music }); };
const kick = (t, v) => tone(130, t, .17, v, 'sine', { to: 42, bus: music, tt: .09 }), sn = (t, v) => { noise(t, .12, v, 'highpass', 1700, .6, { bus: music, rev: .15 }); tone(190, t, .07, v * .5, 'triangle', { bus: music }); }, hat = (t, v, d = .035) => noise(t, d, v, 'highpass', 8000, .8, { bus: music }), bell = (t, v) => { noise(t, .07, v, 'bandpass', 7200, 6, { bus: music }); noise(t + .045, .09, v * .7, 'bandpass', 9200, 6, { bus: music }); };
export function tick() {
  if (!ac || ac.state !== 'running') return; const t0 = now(); if (nextT < t0 - .3) nextT = t0 + .06;
  while (nextT < t0 + .16) {
    if (want !== null && step % 4 === 0) { sec = want; want = null; step = 0; }
    const S0 = SONG[sec], bar = Math.floor(step / 8), pi = Math.floor(bar / 8) % S0.length, [M, C0] = S0[pi], bi = bar % 8, s = step % 8, bpm = TEMPO[sec] * (tur ? 1.08 : 1), e = 30 / bpm, k = KEY[sec], c = C0[bi], t = nextT + (s % 2 ? e * .16 : 0), tk = M[bi][s];
    let dur = e; if (tk !== '-' && tk !== '.') { let j = s + 1; while (j < 8 && M[bi][j] === '-') { dur += e; j++; } }
    const m = tk !== '-' && tk !== '.' ? nt(tk) + k : 0, root = 36 + c.b + k, n = c.n.map(x => 60 + x + k - (x > 9 ? 12 : 0));
    if (sec === 'title' || sec === 0) { if (m) box(m + 12, t, .16); if (s % 4 === 0) bass(root + 12, t, .3, .16); if (s % 2 === 1) for (const x of n) mar(x, t, .035); bell(t, s % 2 ? .018 : .034); if (sec === 0 && s % 4 === 2) hat(t, .05); }
    else if (sec === 1) { if (m) { lead(m, t, dur * .9, .085); box(m + 12, t, .05); } bass(root + (s % 4 === 2 ? 7 : 0) + (root < 40 ? 12 : 0), t, .2, s % 2 ? 0.0001 : .22); if (s % 2) for (const x of n) mar(x + 12, t, .045); if (s % 4 === 0) kick(t, .34); if (s % 4 === 2) sn(t, .10); hat(t, s % 2 ? .035 : .055); bell(t, .02); }
    else if (sec === 2) { if (m) { horn(m - 12, t, dur * .95, .05); box(m, t, .05); } if (s === 0) for (const x of n) { tone(mtof(x), t, e * 8, .028, 'sawtooth', { bus: music, a: .3, lp: 1100, rev: .5 }); } bass(root, t, .16, .2); if (s === 0 || s === 3 || s === 6) kick(t, .38); if (s === 4) sn(t, .14); if (bi === 7 && s > 3) tone(140 - s * 9, t, .25, .3, 'sine', { bus: music, to: 60, rev: .3 }); hat(t, .035); mar(n[s % 3] + 12, t, .04); }
    else if (sec === 3) { if (m) { horn(m, t, dur * .9, .05); lead(m + 12, t, dur * .85, .05); box(m + 12, t, .05); } bass(root + (s % 2 ? 12 : 0), t, .14, .24); if (s % 2 === 0) kick(t, .4); if (s % 4 === 2) sn(t, .2); hat(t, s % 2 ? .08 : .04, s % 2 ? .09 : .03); if (s === 0 || s === 3) for (const x of n) horn(x, t, .13, .028); if (s === 0 && bi % 4 === 0) noise(t, 1.4, .12, 'highpass', 4500, .6, { bus: music, rev: .3 }); mar(n[(s * 2) % 3] + 24, t, .03); }
    else { if (m) box(m, t, .16); if (s % 4 === 0) { bass(root + 12, t, .8, .13); } mar(n[s % 3] + (s > 3 ? 12 : 0), t, .05); bell(t, s % 2 ? .012 : .024); if (s === 0) for (const x of n) tone(mtof(x), t, e * 8, .016, 'sawtooth', { bus: music, a: .4, lp: 900, rev: .6 }); }
    if (tur) mar(n[step % 3] + 24 + (step % 2) * 12, t, .06);
    nextT += e; step++;
  }
}
export function quiet(v) { if (ac) { master.gain.setTargetAtTime(v ? .3 : .75, now(), .1); } }
export const state = () => ac ? ac.state : 'none';
