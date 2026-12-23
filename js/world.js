// せかいの かたちと ものの ならべかた（えがく部分とは べつ。node だけでも うごく）
import { TYPES } from './cfg.js?v=20261223d';
export const PITCH = 48, BLK = 20, BX = [-3, 3], BZ = [-3, 3];
export const TOWN = { x0: -168, x1: 168, z0: -168, z1: 168 };
export const PEAK = { x: 0, z: -452, h: 138, flat: 26, base: 262 };
export const GARDEN = { x0: -13, x1: 13, z0: -8, z1: 16 };
export const TRACKZ = -176;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

function rawH(x, z) {
  const d = Math.hypot(x - PEAK.x, z - PEAK.z);
  const t = cl(1 - (d - PEAK.flat) / (PEAK.base - PEAK.flat), 0, 1);
  let h = PEAK.h * (.55 * t + .45 * t * t * (3 - 2 * t));
  const m = ss(.02, .15, t) * ss(1, .88, t);
  h += m * (Math.sin(x * .061 + 1) * Math.cos(z * .052) * 2.6 + Math.sin(x * .13 + z * .09) * .9);
  // ジャンプ台のような こぶ
  h += m * 4.2 * Math.exp(-((d - 150) ** 2) / 130) + m * 3 * Math.exp(-((d - 85) ** 2) / 90);
  // まわりは おわんのように あがっていく（そとに でない）
  const e = Math.max(0, Math.abs(x) - 190), f = Math.max(0, z - 188);
  const g = Math.hypot(e, f), hill = ss(0, 125, g); h += (hill * (30 + 12 * Math.sin(x * .021 + z * .013) + 7 * Math.sin(z * .031 - x * .01)) + g * .06) * (1 - .8 * ss(-170, -290, z));
  return Math.min(h, 170);
}
export const GRID = { x0: -372, z0: -648, c: 6, nx: 125, nz: 164 };
const { x0, z0, c, nx, nz } = GRID;
export const HG = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) HG[j * nx + i] = rawH(x0 + i * c, z0 + j * c);
export function H(x, z) { // じめんの メッシュと おなじ三角形で もとめる
  const fx = cl((x - x0) / c, 0, nx - 1.001), fz = cl((z - z0) / c, 0, nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i;
  const a = HG[k], b = HG[k + 1], d = HG[k + nx], e = HG[k + nx + 1];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
export function isRoad(x, z) {
  if (x < TOWN.x0 - 4 || x > TOWN.x1 + 4 || z < TOWN.z0 - 4 || z > TOWN.z1 + 4) return false;
  const a = Math.abs(((x + 24) % PITCH + PITCH) % PITCH), b = Math.abs(((z + 24) % PITCH + PITCH) % PITCH);
  return a < 3.6 || a > PITCH - 3.6 || b < 3.6 || b > PITCH - 3.6;
}

export function buildItems(seed = 7) {
  const R = rng(seed), items = [], hash = new Map(), CS = 6;
  const pick = a => a[R() * a.length | 0], rr = (a, b) => a + (b - a) * R();
  const key = (i, j) => i * 4096 + j;
  function free(x, z, r) {
    const n = Math.ceil((r + 9) / CS), ci = Math.floor(x / CS), cj = Math.floor(z / CS);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const L = hash.get(key(i, j)); if (L) for (const o of L) {
      const T = TYPES[o.type];
      if (T.b) { const cs = Math.cos(o.ry), sn = Math.sin(o.ry), dx = x - o.x, dz = z - o.z, lx = Math.abs(dx * cs - dz * sn) - T.b[0] * o.s, lz = Math.abs(dx * sn + dz * cs) - T.b[1] * o.s; if (Math.max(lx, lz) < r && Math.hypot(Math.max(0, lx), Math.max(0, lz)) < r) return false; }
      else if (Math.hypot(o.x - x, o.z - z) < T.c * o.s + r) return false;
    } }
    return true;
  }
  function put(type, x, z, ry = R() * 6.283, s = rr(.9, 1.12), gap = .04, force = false) {
    const T = TYPES[type];
    if (!force && !free(x, z, (T.b ? Math.min(T.c, (T.b[0] + T.b[1]) * .6) : T.c) * s + gap)) return null;
    const o = { id: items.length, type, x, z, y: H(x, z), ry, s, q: T.q * s, on: true, a: 0 };
    items.push(o); const k = key(Math.floor(x / CS), Math.floor(z / CS)); (hash.get(k) || hash.set(k, []).get(k)).push(o); return o;
  }

  const inRow = (row, o) => { if (o) { o.row = row; row.n++; } }; // ならんだ 列（ぜんぶ つづけて とると ボーナス）

  // ===== にわ =====
  put('home', 0, -13.2, 0, 1, 0, true);
  for (let x = -13; x < 13; x++) { put('fence', x + .5, 16, 0, 1, 0, true); if (Math.abs(x + .5) > 5.8) put('fence', x + .5, -8, 0, 1, 0, true); }
  for (let z = -8; z < 16; z++) { put('fence', -13, z + .5, Math.PI / 2, 1, 0, true); put('fence', 13, z + .5, Math.PI / 2, 1, 0, true); }
  put('doghouse', -10.5, -5.6, .5, 1); put('lantern', 8.6, -4.4, 0, 1); put('lantern', -6.4, 7.6, 0, 1); put('barrow', 10.6, 2.2, 1.9, 1); put('sled', 5.2, -5.2, .5, 1); put('sled', -11.2, 12.8, 1.2, 1);
  put('minisnow', -3.4, -4.4, 0, 1); put('minisnow', 10.6, 13.2, 2.6, 1); put('minisnow', -11, 3.6, 1, 1);
  put('bush', -8.6, -6.4); put('bush', 11.4, -6.4); put('gnome', 3.2, -6.6, 0, 1); put('gnome', -9.4, 9.6, 1, 1); put('gnome', 8.2, 8.2, 3, 1); put('gnome', 1.8, 14.6, 3.1, 1);
  const inG = (m = .7) => [rr(GARDEN.x0 + m, GARDEN.x1 - m), rr(GARDEN.z0 + m, GARDEN.z1 - m)];
  const safe = (x, z, r) => Math.hypot(x, z - 11.4) > r;
  // さいしょの みち（まっすぐ まえに ならぶ）
  { const row = { n: 0, c: 0, t: -9 }; for (let i = 0; i < 7; i++) inRow(row, put('berry', Math.sin(i * .5) * .35, 10.5 - i * .42, 0, 1, 0)); }
  for (const [x, z] of [[-.75, 8.9], [.95, 7.9], [-.35, 6.4]]) put('pebble', x, z, R() * 6, 1, 0);
  // つぶの れつ：なぞって ころがると きもちいい
  const arcs = (type, n, len, step, wig) => { for (let k = 0; k < n; k++) { let [x, z] = inG(1.4), a = R() * 6.28, w = rr(-wig, wig); const row = { n: 0, c: 0, t: -9 }; for (let i = 0; i < len; i++) { if (x > GARDEN.x0 + .5 && x < GARDEN.x1 - .5 && z > GARDEN.z0 + .6 && z < GARDEN.z1 - .5 && safe(x, z, .45)) inRow(row, put(type, x, z, R() * 6.28, rr(.9, 1.12), .03)); x += Math.cos(a) * step; z += Math.sin(a) * step; a += w; } } };
  arcs('berry', 13, 8, .34, .22); arcs('acorn', 13, 7, .4, .22); arcs('candy', 8, 7, .45, .25); arcs('leaf', 6, 5, .45, .3); arcs('mikan', 10, 6, .5, .25);
  arcs('duck', 5, 5, .55, .3); arcs('pinecone', 6, 4, .55, .4);
  const scat = (type, n, r0 = 1) => { for (let i = 0, t = 0; i < n && t < n * 12; t++) { const [x, z] = inG(); if (safe(x, z, r0) && put(type, x, z, undefined, undefined, .12)) i++; } };
  scat('pebble', 46, .9); scat('stone', 17, 2.4); scat('glove', 12, 2); scat('toycar', 13, 2); scat('boot', 11, 2); scat('scoop', 9, 2); scat('ball', 11, 2.2); scat('pot', 13, 2.4); scat('bucket', 9, 3); scat('can', 8, 3); scat('teddy', 7, 3); scat('stool', 7, 3);

  // ===== まち =====
  const HS = ['houseA', 'houseB', 'houseC'];
  const run = (type, x, z, dx, dz, n, step) => { const row = { n: 0, c: 0, t: -9 }; for (let i = 0; i < n; i++) inRow(row, put(type, x + dx * i * step, z + dz * i * step, Math.atan2(dx, dz) + rr(-.2, .2), rr(.92, 1.1), .08)); };
  const special = { '-1,-1': 'school', '1,-1': 'park', '-2,0': 'shrine', '0,-3': 'station', '2,-2': 'wheel', '-1,-2': 'shops', '0,-2': 'center', '1,-2': 'shops', '1,0': 'shops', '-2,-3': 'flats', '2,1': 'flats', '-3,-1': 'park', '3,0': 'shops', '-1,2': 'shops', '3,-3': 'flats', '-2,2': 'flats', '1,3': 'park', '2,3': 'flats', '0,2': 'shops', '-3,3': 'shrine', '3,2': 'school' };
  for (let bi = BX[0]; bi <= BX[1]; bi++) for (let bj = BZ[0]; bj <= BZ[1]; bj++) {
    const cx = bi * PITCH, cz = bj * PITCH, kind = special[bi + ',' + bj] || 'home';
    if (bi === 0 && bj === 0) { // うちの ブロックの のこり
      for (const [x, z] of [[-16.5, -15], [16.5, -15], [16.6, 4], [-16.6, 6]]) put('tree', x, z); run('trash', -16.4, 18.4, 1, 0, 4, 1.2); run('box', 4, 18.6, 1, 0, 5, 1.3); run('cone', -4, 18.8, 1, 0, 5, 1);
      put('vending', 17, 12, -Math.PI / 2, 1); put('bike', -17, -4); put('bike', -17, -2.4); put('post', 15.8, 18, 0, 1); put('snowman', -17, 13, 1, 1);
      run('bush', -17.4, -10, 0, 1, 3, 1.5); run('tire', 17, -8, 0, 1, 4, 1.3); continue;
    }
    if (kind === 'home') {
      for (let a = -1; a <= 1; a++) for (const b of [-1, 1]) {
        const x = cx + a * 13.2, z = cz + b * 9.4;
        if (R() < .84) put(pick(HS), x, z, b > 0 ? 0 : Math.PI, 1, 0);
        else if (R() < .5) { put('car', x - 2.4, z, b > 0 ? 0 : Math.PI, 1); put('car', x + 1.2, z, b > 0 ? 0 : Math.PI, 1); run('tire', x + 4, z - 2, 0, 1, 4, 1.3); }
        else { put('snowman', x, z, b > 0 ? 0 : Math.PI, 1.1); put('tree', x - 3.6, z - 2); put('bench', x + 3, z, Math.PI / 2, 1); run('bush', x - 3, z + 3, 1, 0, 5, 1.4); }
      }
      if (R() < .5) put('tank', cx, cz, 0, 1, 0);
    } else if (kind === 'shops') {
      put('conveni', cx - 11, cz + 11, 0, 1); put('shop', cx + 4.5, cz + 11.6, 0, 1); put('shop', cx + 15 - .4, cz + 2, Math.PI / 2, 1); put('shop', cx - 13, cz - 11.5, Math.PI, 1); put('shop', cx - 1, cz - 11.5, Math.PI, 1); put('flats', cx + 10.8, cz - 12, Math.PI, .92, 0);
      run('stall', cx - 8, cz, 1, 0, 1, 1); put('stall', cx + 1, cz, 0, 1);
    } else if (kind === 'center') {
      put('tower', cx, cz, 0, 1); put('clock', cx + 14, cz + 14, 0, 1); for (const [a, b] of [[-14, 14], [-14, -14], [14, -14]]) put('shop', cx + a, cz + b, b > 0 ? 0 : Math.PI, 1);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; put('tree', cx + Math.cos(a) * 10.5, cz + Math.sin(a) * 10.5); }
    } else if (kind === 'school') {
      put('school', cx, cz - 12, 0, 1); for (let i = 0; i < 5; i++) put('snowman', cx - 12 + i * 6, cz + 6 + (i % 2) * 5, 0, rr(.9, 1.2)); put('slide', cx + 15, cz + 3, 0, 1); put('swing', cx - 15, cz + 3, Math.PI / 2, 1); run('tire', cx - 8, cz + 1, 1, 0, 10, 1.7); run('tree', cx - 16, cz + 17.4, 1, 0, 6, 6.4); run('cone', cx - 6, cz + 14, 1, 0, 9, 1.3);
    } else if (kind === 'park') {
      put('slide', cx - 9, cz + 4, 1, 1); put('slide', cx + 9, cz - 6, -.6, 1); put('swing', cx + 5, cz + 11, 0, 1); put('swing', cx - 6, cz - 12, 0, 1);
      for (let i = 0; i < 18; i++) put('tree', cx + rr(-18, 18), cz + rr(-18, 18), undefined, undefined, 1.6); for (let i = 0; i < 6; i++) put('snowman', cx + rr(-15, 15), cz + rr(-15, 15), undefined, rr(.8, 1.3), .6); for (let i = 0; i < 7; i++) put('bench', cx + rr(-16, 16), cz + rr(-16, 16), undefined, 1, .5); run('stall', cx - 10, cz + 17, 1, 0, 4, 5);
    } else if (kind === 'shrine') {
      put('shrine', cx, cz - 9, 0, 1); for (let i = 0; i < 4; i++) put('torii', cx, cz + 17 - i * 4.6, 0, 1 - i * .04, 0); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) put('lantern', cx + s * 4.4, cz + 17 - i * 2.6, 0, 1.2); for (let i = 0; i < 6; i++) put('tree', cx + s * rr(9, 17), cz + rr(-18, 18), undefined, undefined, 1); }
    } else if (kind === 'station') {
      put('station', cx, cz - 13, 0, 1); put('clock', cx, cz + 3, 0, .72); for (const a of [-1, 1]) { put('bus', cx + a * 12, cz + 4, 0, 1); put('bus', cx + a * 16.4, cz + 4, 0, 1); put('shop', cx + a * 13, cz + 14, 0, .94, 0); run('bike', cx + a * 7 - 2, cz - 5.6, 1, 0, 5, 1.1); }
    } else if (kind === 'wheel') {
      put('wheel', cx, cz - 4, 0, 1); for (let i = 0; i < 6; i++) put('stall', cx - 15 + i * 6, cz + 13, 0, 1); for (let i = 0; i < 8; i++) put('tree', cx + rr(-18, 18), cz + (R() < .5 ? -17 : 8), undefined, undefined, .8); put('swing', cx - 14, cz + 5, .4, 1); put('slide', cx + 15, cz + 4, 0, 1);
    } else { for (const b of [-1, 1]) for (const a of [-1, 1]) put('flats', cx + a * 10, cz + b * 12, b > 0 ? 0 : Math.PI, 1, 0); run('car', cx - 14, cz, 1, 0, 8, 3.6); }
    // ほどうの もの
    const small = ['cone', 'box', 'trash', 'bush', 'tire', 'bike', 'cone', 'box', 'trash'], mid = ['post', 'sign', 'scooter', 'bench', 'drum', 'vending', 'snowman', 'booth'];
    for (let s = 0; s < 4; s++) {
      const hx = s < 2 ? 1 : 0, sg = s % 2 ? 1 : -1, P = (u, v) => hx ? [cx + u, cz + sg * v] : [cx + sg * v, cz + u];
      for (let k = 0; k < 3; k++) { const [x, z] = P(rr(-18, 10), rr(16.5, 19)); run(pick(small), x, z, hx, 1 - hx, 3 + (R() * 4 | 0), 1.35); }
      for (let k = 0; k < 5; k++) { const [x, z] = P(rr(-18, 18), rr(15.8, 18.6)); put(pick(mid), x, z, hx ? (sg > 0 ? 0 : Math.PI) : sg * Math.PI / 2, rr(.95, 1.1), .3); }
      for (const u of [-17, 0, 17]) { const [x, z] = P(u, 20); put(u ? 'pole' : 'lamp', x, z, hx ? 0 : Math.PI / 2, 1, 0); }
      if (R() < .75) { const [x, z] = P(rr(-13, 13), 21.8); put(R() < .28 ? 'truck' : 'car', x, z, hx ? Math.PI / 2 : 0, 1, .3); }
    }
  }
  // まちの まわりの 木
  for (let i = 0; i < 230; i++) { const s = R(); const x = s < .4 ? rr(-262, -180) : s < .8 ? rr(180, 262) : rr(-180, 180), z = s < .8 ? rr(-165, 220) : rr(182, 236); put(R() < .5 ? 'firM' : R() < .5 ? 'firL' : 'firS', x, z, undefined, undefined, 1.5); }

  // ===== やま =====（まんなかは ゲレンデ）
  const slopeX = z => Math.sin((z + 190) * .022) * 26;
  for (let i = 0; i < 520; i++) {
    const z = rr(-440, -190), w = 24, x = slopeX(z) + (R() < .5 ? -1 : 1) * (w + Math.pow(R(), 1.5) * 95), d = Math.hypot(x, z - PEAK.z); if (d < 34) continue;
    const up = (-190 - z) / 250, r = R(); put(r < .42 - up * .3 ? 'firS' : r < .8 - up * .22 ? 'firM' : 'firL', x, z, undefined, undefined, 1.1);
  }
  for (let i = 0; i < 420; i++) { const a = R() * 6.283, r0 = rr(50, 250), x = Math.sin(a) * r0, z = PEAK.z + Math.cos(a) * r0; if (z > -192 || Math.abs(x - slopeX(z)) < 30) continue; const up = 1 - r0 / 250, r = R(); put(r < .4 - up * .3 ? 'firS' : r < .8 - up * .2 ? 'firM' : r < .93 ? 'firL' : 'log', x, z, undefined, undefined, 1.4); }
  for (let i = 0; i < 26; i++) { const z = rr(-405, -205), x = slopeX(z) + rr(-24, 24); put(R() < .72 ? 'rock' : 'crag', x, z, undefined, rr(.85, 1.1), 7); }
  for (let i = 0; i < 9; i++) { const z = -200 - i * 22; put('lift', slopeX(z) + 27, z, 0, 1, 0, true); }
  // ゲレンデの ごほうびの れつ
  for (let i = 0; i < 13; i++) { let z = -198 - i * 16.5, x = slopeX(z) + rr(-18, 18); const ty = pick(i < 5 ? ['firS', 'log', 'deer'] : ['firM', 'firS', 'firM', 'log']); for (let k = 0; k < 4; k++) put(ty, x + Math.sin(k * .8) * 3, z - k * 5.2, undefined, undefined, 1.2); }
  for (const [x, z] of [[-34, -250], [40, -290], [-48, -330], [36, -350], [-44, -390], [52, -225]]) put('cabin', x, z, 0, 1, .5);
  return items;
}
