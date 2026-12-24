// ゲームの なかみ（うごき・のみこむ・われる）。えがく部分とは べつなので node でも ためせる
import { CFG, TYPES, V } from './cfg.js?v=20261224a';
import { H, buildItems, GARDEN, PEAK, TOWN, TRACKZ, PITCH, isRoad, rng } from './world.js?v=20261224a';
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const CELL = [1.2, 12];

export function createSim(seed = 7, rseed = 1) {
  const rnd = rng(rseed);
  const S = {
    esc: [], crowT: CFG.crow.first, crow: null, scanT: 0,
    t: 0, act: 0, actT: 0, mode: 'play', R: CFG.startR, best: CFG.startR, camR: CFG.startR, x: 0, y: CFG.startR, z: 11.4, vx: 0, vy: 0, vz: 0, yaw: 0, ground: true,
    gauge: 0, turbo: 0, combo: 0, comboT: 0, maxCombo: 0, safe: 0, cracks: 0, eaten: 0, bdAll: 0, bdHit: 0, left: CFG.final.time, stop: 0, gx: 0, gz: 0, hintR: 0,
  };
  const items = buildItems(seed), movers = [], chunks = [], ev = [], hash = [new Map(), new Map()], trail = new Set();
  const lev = q => q < .75 ? 0 : 1, kk = (i, j) => i * 8192 + j;
  const cellOf = o => kk(Math.floor(o.x / CELL[o.lv]), Math.floor(o.z / CELL[o.lv]));
  function link(o) { o.lv = lev(o.q); o.ck = cellOf(o); const m = hash[o.lv]; let L = m.get(o.ck); if (!L) m.set(o.ck, L = []); L.push(o); }
  function unlink(o) { if (o.lv === undefined) return; const L = hash[o.lv].get(o.ck); if (L) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } }
  function mk(type, x, z, m) { const o = { id: items.length, type, x, z, y: H(x, z), ry: 0, s: 1, q: TYPES[type].q, on: true, a: 0, mv: m }; items.push(o); movers.push(o); return o; }
  // うごくもの
  mk('cat', 3, 2, { k: 'cat', w: 0 }); mk('cat', -6, 12, { k: 'cat', w: 0 }); mk('cat', 9, 11, { k: 'cat', w: 0 });
  mk('dog', -8.6, -3.6, { k: 'dog', w: 2 }); mk('dog', 7, -1.5, { k: 'dog', w: 3 });
  for (const [k, x, z] of [['cat', 22, 30], ['dog', -26, 21], ['cat', 30, -20], ['dog', 70, 25], ['cat', -68, -22], ['dog', 18, -68], ['cat', -30, 70], ['dog', 45, 70]]) mk(k, x, z, { k, w: 0, home: [x, z] });
  const crow = mk('crow', 0, -999, { k: 'crow' }); crow.on = false;
  for (let i = 0; i < 34; i++) {
    const ax = i % 2, n = ax ? -4 + (i * 5 % 8) : -4 + (i * 3 % 8), line = n * PITCH + 24, dir = i % 4 < 2 ? 1 : -1, truck = i % 6 === 5;
    const o = mk(truck ? 'truck' : 'car', 0, 0, { k: 'car', ax, line: line + dir * (ax ? 1.8 : -1.8), dir, sp: 5 + (i % 3), u: (i * 53 % 336) - 168 });
  }
  for (let i = 0; i < 5; i++) mk('train', -900, TRACKZ, { k: 'train', i });
  for (let i = 0; i < 9; i++) { const o = mk('boulder', 0, -999, { k: 'boulder', vx: 0, vz: 0, life: 0 }); o.on = false; }
  for (const o of items) { if (o !== crow) link(o); if (TYPES[o.type].bd && inTown(o)) { o.bd = 1; S.bdAll++; } }
  function inTown(o) { return o.z > TOWN.z0 - 2 && o.z < TOWN.z1 + 2 && Math.abs(o.x) < 173; }
  const emit = (k, d) => ev.push({ k, ...d });
  const inp = { x: 0, y: 0, tap: false };

  function near(o, x, z) { // もの の いちばん近い点までの よこの きょり
    const T = TYPES[o.type], dx = x - o.x, dz = z - o.z;
    if (T.b) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), lx = dx * c - dz * s, lz = dx * s + dz * c, bx = T.b[0] * o.s, bz = T.b[1] * o.s, px = cl(lx, -bx, bx), pz = cl(lz, -bz, bz);
      let ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez);
      if (d < 1e-5) { const ax = bx - Math.abs(lx), az = bz - Math.abs(lz); if (ax < az) { ex = Math.sign(lx) || 1; ez = 0; d = -ax; } else { ex = 0; ez = Math.sign(lz) || 1; d = -az; } return { d, nx: ex * c + ez * s, nz: -ex * s + ez * c }; }
      return { d, nx: (ex * c + ez * s) / d, nz: (-ex * s + ez * c) / d };
    }
    const d = Math.hypot(dx, dz) || 1e-5; return { d: d - T.c * o.s, nx: dx / d, nz: dz / d };
  }
  function grow(q, bonus = 1) {
    const A = CFG.assist, a = Math.min(S.act, 3), as = 1 + cl((S.actT - A.after[a]) / A.over, 0, A.max);
    const cap = Math.pow(cl((CFG.capMax[a] - S.R) / (CFG.capMax[a] - CFG.cap[a]), 0, 1), 1.6);
    S.R = Math.cbrt(S.R ** 3 + CFG.gain[a] * Math.min(q, S.R * 1.3) ** 3 * bonus * as * cap);
  }
  function eat(o) {
    o.on = false; unlink(o); S.eaten++; S.combo++; S.comboT = CFG.combo.time; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (o.bd) S.bdHit++;
    const rel = cl(o.q / S.R, .15, 1.2);
    if (S.turbo <= 0 && S.gauge < 1) { S.gauge += CFG.combo.gauge * (.55 + rel * .6) * (1 + Math.min(S.combo, 25) * .035) * (S.act === 3 ? .8 : 1); if (S.gauge >= 1) { S.gauge = 1; emit('ready'); } }
    emit('eat', { o, combo: S.combo, rel });
    const w = o.row; if (w && w.n >= 4) { w.c = S.t - w.t < CFG.row.wait ? w.c + 1 : 1; w.t = S.t; if (w.c === w.n) { grow(o.q, w.n * CFG.row.grow); if (S.turbo <= 0 && S.gauge < 1) { S.gauge = Math.min(1, S.gauge + CFG.row.gauge); if (S.gauge >= 1) emit('ready'); } emit('row', { o, n: w.n }); } else if (w.c >= 3) emit('chain', { o, c: w.c, n: w.n }); }
    if (o.type === 'cat' || o.type === 'dog' || o.type === 'crow') S.esc.push({ o, t: 1.7 });
    grow(o.q, S.act === 3 ? .75 : 1);
    if (rel > .8 && S.act < 3 && o.q > .5) S.stop = Math.max(S.stop, .035);
  }
  function crack(o, nx, nz, sp) {
    const over = cl(o.q / S.R - 1, 0, 1), loss = CFG.crack.min + (CFG.crack.max - CFG.crack.min) * over, r0 = S.R;
    const flo = S.act === 3 ? 5.7 : CFG.startR * .85; S.R = Math.max(Math.min(r0, flo), r0 * (1 - loss));
    const vol = (r0 ** 3 - S.R ** 3) * CFG.crack.back, n = 7;
    for (let i = 0; i < n; i++) { const a = Math.atan2(nx, nz) + (rnd() - .5) * 2.4, u = V(r0) * (.35 + rnd() * .5); chunks.push({ x: S.x + nx * r0 * .3, y: S.y, z: S.z + nz * r0 * .3, vx: Math.sin(a) * u, vz: Math.cos(a) * u, vy: Math.sqrt(grav(r0) * r0) * (1 + rnd()), r: r0 * (.13 + rnd() * .1), vol: vol / n, age: 0 }); }
    S.cracks++; S.combo = 0; S.gauge = S.gauge >= 1 ? 1 : S.gauge * (1 - CFG.combo.crackLoss); S.safe = CFG.crack.safe; S.stop = .07;
    emit('crack', { o, loss, nx, nz });
  }
  const grav = R => 27 * Math.sqrt(R);

  function step(dt) {
    dt = Math.min(dt, 1 / 30);
    if (S.stop > 0) { S.stop -= dt; return; }
    S.t += dt;
    if (S.mode === 'peak') { peak(dt); moveThings(dt); return; }
    if (S.mode === 'end') { S.endT += dt; const k = Math.exp(-(S.endT < 1.5 ? .7 : 2) * dt); S.vx *= k; S.vz *= k; S.x += S.vx * dt; S.z += S.vz * dt; vertical(dt); return; }
    S.actT += dt; S.safe -= dt; if (S.turbo > 0) { S.turbo -= dt; if (S.turbo <= 0) { S.gauge = 0; emit('turboEnd'); } else S.gauge = S.turbo / CFG.turbo.time; }
    if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
    // --- そうさ ---
    let mag = Math.hypot(inp.x, inp.y), ix = inp.x, iy = inp.y; if (mag > 1) { ix /= mag; iy /= mag; mag = 1; } if (mag < .08) mag = 0;
    // カメラの むきは 固定（yaw: 0=北, なだれだけ π=南）。指の むき＝すすむ むき
    const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), wx = -sy * iy + cy * ix, wz = -cy * iy - sy * ix;
    const e = Math.max(.6, S.R * .4); S.gx = (H(S.x + e, S.z) - H(S.x - e, S.z)) / (2 * e); S.gz = (H(S.x, S.z + e) - H(S.x, S.z - e)) / (2 * e);
    const sp0 = Math.hypot(S.vx, S.vz), vb = V(S.R) * (S.turbo > 0 ? CFG.turbo.speed : 1) * (S.act === 3 ? CFG.final.speed : S.act === 2 ? CFG.mountSpeed : 1);
    let tx = 0, tz = 0;
    if (mag) { const dx = wx / mag, dz = wz / mag, up = dx * S.gx + dz * S.gz, f = up > 0 ? cl(1 - up * .34, .6, 1) : Math.min(CFG.downhill, 1 - up * 2); tx = dx * mag * vb * f; tz = dz * mag * vb * f; }
    const down = S.vx * S.gx + S.vz * S.gz < 0, gp = mag ? (down ? .5 : .2) : .9; tx -= S.gx * vb * gp; tz -= S.gz * vb * gp;
    const a = 1 - Math.exp(-(mag ? CFG.speed.accel : CFG.speed.brake) * (S.ground ? 1 : .35) * dt); S.vx += (tx - S.vx) * a; S.vz += (tz - S.vz) * a;
    // まわりの はし
    const ox = Math.abs(S.x) - 222; if (ox > 0) S.vx -= Math.sign(S.x) * ox * 3 * dt * 3; if (S.z > 212) S.vz -= (S.z - 212) * 9 * dt; if (S.z < PEAK.z - 24) S.vz += 60 * dt;
    if (inp.tap) { inp.tap = false; if (S.gauge >= 1 && S.turbo <= 0) { S.turbo = CFG.turbo.time; emit('turbo'); } else if (S.ground) { S.vy = Math.sqrt(2 * grav(S.R) * S.R * CFG.hop); S.ground = false; emit('hop'); } }
    S.x += S.vx * dt; S.z += S.vz * dt; vertical(dt);
    // --- あたらしい雪で すこしずつ 大きく ---
    if (S.ground && S.act < 3 && !isRoad(S.x, S.z)) { const g = Math.max(.25, S.camR * 1.4), k = Math.round(Math.log(S.camR) * 5) + ':' + Math.floor(S.x / g) + ':' + Math.floor(S.z / g); if (!trail.has(k)) { trail.add(k); if (S.R < CFG.cap[S.act]) S.R *= 1 + CFG.snowGain * 3; } }
    // --- ぶつかる・のみこむ ---
    const reach = S.R * (S.turbo > 0 ? CFG.turbo.reach : S.act === 3 ? CFG.final.reach : CFG.reach), can = S.R * (S.turbo > 0 ? CFG.turbo.eat : 1);
    for (let l = 0; l < 2; l++) {
      if (l === 0 && S.R > 7.5) continue;
      const cs = CELL[l], pad = Math.max(reach, S.R) + (l ? 9 : .8), i0 = Math.floor((S.x - pad) / cs), i1 = Math.floor((S.x + pad) / cs), j0 = Math.floor((S.z - pad) / cs), j1 = Math.floor((S.z + pad) / cs);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const L = hash[l].get(kk(i, j)); if (!L) continue;
        for (let n = L.length - 1; n >= 0; n--) {
          const o = L[n]; if (!o || !o.on) continue; const T = TYPES[o.type]; if (o.q < S.R * .1) continue;
          if (S.y - S.R * .92 > o.y + T.h * o.s) continue;
          const c = near(o, S.x, S.z); if (c.d > (o.q <= can ? reach : S.R)) continue;
          if (o.q <= (o.bd && S.act < 3 ? Math.min(can, S.R) : can)) { eat(o); continue; } // たてものは なだれの ごちそう
          // ひくいもの には まるみの分 ちかづける
          const hh = o.y + T.h * o.s - (S.y - S.R), rr = hh < S.R ? Math.sqrt(Math.max(.05, hh * (2 * S.R - hh))) : S.R; if (c.d > rr) continue;
          const vn = S.vx * c.nx + S.vz * c.nz, mvn = o.mv && o.mv.vx !== undefined ? o.mv.vx * c.nx + o.mv.vz * c.nz : 0, rel = mvn - vn;
          S.x += c.nx * (rr - c.d); S.z += c.nz * (rr - c.d);
          if (rel > V(S.R) * CFG.crack.speed && S.safe <= 0) {
            if (S.turbo > 0) { S.vx += c.nx * rel * 1.5; S.vz += c.nz * rel * 1.5; emit('bump', { o, f: 1 }); }
            else { crack(o, c.nx, c.nz, rel); const b = V(S.R) * .75; S.vx = S.vx * .25 + c.nx * b; S.vz = S.vz * .25 + c.nz * b; if (S.ground) { S.vy = Math.sqrt(grav(S.R) * S.R * .9); S.ground = false; } if (o.mv) o.mv.w = 3; }
          } else if (rel > 0) { S.vx += c.nx * rel * 1.1; S.vz += c.nz * rel * 1.1; if (rel > V(S.R) * .25) emit('bump', { o, f: .4 }); }
        }
      }
    }
    moveThings(dt); escapes(dt); crows(dt); scare(dt);
    // かけら
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]; c.age += dt; c.vy -= grav(S.R) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const g = H(c.x, c.z) + c.r * .7; if (c.y < g) { c.y = g; c.vy = Math.abs(c.vy) > 1.5 * Math.sqrt(S.R) ? -c.vy * .35 : 0; c.vx *= .9; c.vz *= .9; }
      if (c.age > .45 && Math.hypot(c.x - S.x, c.z - S.z) < S.R * 1.25 + c.r) { S.R = Math.cbrt(S.R ** 3 + c.vol); chunks.splice(i, 1); emit('chunk'); } else if (c.age > 6) chunks.splice(i, 1);
    }
    // だんかい
    S.best = Math.max(S.best, S.R);
    if (S.R > S.camR * CFG.tier) { S.camR = S.R; emit('tier', { R: S.R }); }
    // エリア
    if (S.act === 0 && (S.x < GARDEN.x0 - .4 || S.x > GARDEN.x1 + .4 || S.z > GARDEN.z1 + .4 || S.z < GARDEN.z0 - 9)) go(1);
    if (S.act < 2 && S.z < TRACKZ - 14 && S.best >= CFG.mountainR) go(2);
    if (S.act === 1 && S.best >= CFG.mountainR && !S.told) { S.told = 1; emit('toMount'); }
    if (S.act === 2 && S.R > 5 && S.z > TRACKZ + 22) { S.gauge = 1; go(3); emit('ready'); } // やまから もどってきたら そのまま なだれ
    if (S.act === 2 && S.best >= CFG.mountainR && Math.hypot(S.x - PEAK.x, S.z - PEAK.z) < PEAK.flat - 2) { S.mode = 'peak'; S.peakT = 0; S.r0 = S.R; S.r1 = Math.max(CFG.peakR, S.R) * CFG.peakGrow; S.x0 = S.x; S.z0 = S.z; chunks.length = 0; emit('peak'); }
    if (S.act === 3) { S.left -= dt; if (S.left <= 0 || S.bdHit >= S.bdAll) { S.left = Math.max(0, S.left); S.mode = 'end'; S.endT = 0; S.pct = Math.round(S.bdHit / S.bdAll * 100); S.stars = CFG.stars.filter(v => S.pct >= v).length; S.turbo = 0; emit('end'); } }
  }
  function go(a) { S.act = a; S.actT = 0; emit('act', { a }); }
  function vertical(dt) {
    const g = H(S.x, S.z) + S.R, G = grav(S.R);
    S.vy -= G * dt; S.y += S.vy * dt;
    const sl = S.vx * S.gx + S.vz * S.gz;
    if (S.y <= g || (S.ground && S.y - g < S.R * .12)) { if (!S.ground && S.vy < -Math.sqrt(G * S.R) * .8) emit('land', { f: cl(-S.vy / Math.sqrt(2 * G * S.R * 2), 0, 1.5) }); S.y = g; S.vy = Math.min(sl, V(S.R)); S.ground = true; } else S.ground = false;
  }
  function peak(dt) { // ちょうじょう：ふりかえって まちを 見せてから なだれへ
    S.peakT += dt; const u = cl(S.peakT / 1.6, 0, 1), k = u * u * (3 - 2 * u);
    S.x = S.x0 + (PEAK.x - S.x0) * k; S.z = S.z0 + (PEAK.z + 12 - S.z0) * k; S.R = S.r0 + (S.r1 - S.r0) * cl((S.peakT - .8) / 2.4, 0, 1); S.vx = S.vz = S.vy = 0; S.y = H(S.x, S.z) + S.R;
    if (S.R > S.camR * CFG.tier) { S.camR = S.R; }
    if (S.peakT > 1.9 && S.yaw !== Math.PI) { S.yaw = Math.PI; emit('turn'); }
    if (S.peakT > 4.3) { S.mode = 'play'; S.camR = S.R; S.yaw = Math.PI; S.vz = V(S.R) * .8; S.gauge = 1; go(3); emit('ready'); }
  }
  function escapes(dt) { // まきこまれた どうぶつは すぐ にげだす
    for (let i = S.esc.length - 1; i >= 0; i--) {
      const e = S.esc[i]; if ((e.t -= dt) > 0) continue; S.esc.splice(i, 1);
      const o = e.o, a = S.yaw + (rnd() < .5 ? 1 : -1) * (1.6 + rnd() * .4), dx = -Math.sin(a), dz = -Math.cos(a);
      o.on = true; o.s = cl(S.R * .5 / TYPES[o.type].h, 1, 3); o.x = S.x + dx * S.R * .7; o.z = S.z + dz * S.R * .7; o.y = S.y + S.R * .75; o.mv.g = 10 + S.R * 6; o.mv.vy = Math.sqrt(2 * o.mv.g * (S.R * .9 + .6)); // 玉の 上のほうから とびだす o.ry = Math.atan2(dx, dz);
      o.mv.flee = 3.2; o.mv.vx = dx * (V(S.R) * 1.15 + 1.5); o.mv.vz = dz * (V(S.R) * 1.15 + 1.5); o.mv.sp = 3; emit('escape', { o });
    }
  }
  function crows(dt) { // おじゃまカラス：ねらう（かげ）→ きゅうこうか → つつく or まきこまれる
    const C = CFG.crow, c = S.crow;
    if (!c) {
      if (S.act > 2 || S.R < .22 || (S.crowT -= dt) > 0 || crow.on || S.esc.some(e => e.o === crow)) return;
      S.crowT = C.every; const side = rnd() < .5 ? -1 : 1; S.crow = { t: 0, x: S.x, z: S.z, sx: side * 9, dive: false };
      crow.on = true; crow.mv.flee = 0; crow.s = cl(S.R * .9, 1, 3.5); emit('caw', { o: crow }); return;
    }
    c.t += dt; const R = S.R, warn = 1.5, div = .55, hi = R * 3 + 2.2;
    if (!c.dive) { // すすむ先を ねらう（さいごは うごかない）
      if (c.t < warn - .35) { c.x = S.x + S.vx * .75; c.z = S.z + S.vz * .75; }
      crow.x = c.x + c.sx * R * .5 * (1 - c.t / warn) + Math.sin(c.t * 4) * R; crow.z = c.z + Math.cos(c.t * 4) * R - R * 2; crow.y = H(c.x, c.z) + hi; crow.ry = Math.atan2(c.x - crow.x, c.z - crow.z);
      if (c.t >= warn) { c.dive = true; c.t = 0; c.fx = crow.x; c.fy = crow.y; c.fz = crow.z; emit('caw', { o: crow }); }
      return;
    }
    const u = Math.min(1, c.t / div), ty = H(c.x, c.z) + Math.min(R * 1.4, hi); crow.x = c.fx + (c.x - c.fx) * u; crow.z = c.fz + (c.z - c.fz) * u; crow.y = c.fy + (ty - c.fy) * u * u; crow.ry = Math.atan2(c.x - c.fx, c.z - c.fz);
    if (u < 1) return;
    S.crow = null; const dx = S.x - c.x, dz = S.z - c.z, d = Math.hypot(dx, dz);
    if (d < R * 1.1 + .25 && S.y - R < H(S.x, S.z) + R * .8) {
      if (R >= C.eatR || S.turbo > 0) { crow.y = H(c.x, c.z); crow.q = Math.min(TYPES.crow.q, R * .9); eat(crow); return; }
      if (S.safe <= 0) { const nx = d > 1e-3 ? dx / d : 0, nz = d > 1e-3 ? dz / d : 1; crack({ q: R }, nx, nz, 0); emit('peck'); }
    } else emit('miss');
    crow.mv.flee = 2; crow.mv.vx = (rnd() - .5) * 6; crow.mv.vz = -6 - R; crow.mv.sp = 3;
  }
  function scare(dt) { // ちかづくと クルマが あわてる
    if ((S.scanT -= dt) > 0 || S.act > 2) return; S.scanT = .25;
    for (const o of items) if (o.on && !o.scd && (o.type === 'car' || o.type === 'truck' || o.type === 'bus') && S.R > o.q * .75 && Math.hypot(o.x - S.x, o.z - S.z) < 3 + S.R * 3.5) { o.scd = 1; emit('scare', { o }); break; }
  }
  let trainU = -400, bT = 0;
  function moveThings(dt) {
    const cy = Math.cos;
    for (const o of movers) {
      const m = o.mv;
      if (m.flee > 0) { if (!o.on) continue; m.flee -= dt; o.x += m.vx * dt; o.z += m.vz * dt; if (m.k === 'crow') o.y += (2 + o.s) * dt; else { m.vy -= m.g * dt; o.y += m.vy * dt; const h = H(o.x, o.z); if (o.y <= h) { o.y = h; m.vy = 0; } } if (m.flee <= 0) o.on = false; continue; }
      if (m.k === 'crow') continue;
      if (m.k === 'boulder') {
        if (!o.on) continue; const e = 2, gx = (H(o.x + e, o.z) - H(o.x - e, o.z)) / 4, gz = (H(o.x, o.z + e) - H(o.x, o.z - e)) / 4;
        m.vx += (-gx * 34 - m.vx * .9) * dt; m.vz += (-gz * 34 - m.vz * .9) * dt; m.vz = Math.max(m.vz, 7); o.x += m.vx * dt; o.z += m.vz * dt; o.y = H(o.x, o.z); o.roll = (o.roll || 0) + Math.hypot(m.vx, m.vz) / 2.1 * dt; o.ry = Math.atan2(m.vx, m.vz);
        if (o.z > TRACKZ - 6 || S.act !== 2) { o.on = false; unlink(o); }
        else relink(o); continue;
      }
      if (!o.on) continue;
      if (m.k === 'car') {
        const scare = S.R > o.q && Math.hypot(o.x - S.x, o.z - S.z) < 14 + S.R * 3; m.u += m.dir * m.sp * (scare ? 1.6 : 1) * dt; const lo = m.ax ? -172 : TOWN.z0 - 4, hi = m.ax ? 172 : TOWN.z1 + 4; if (m.u > hi) m.u = lo; if (m.u < lo) m.u = hi;
        if (m.ax) { o.x = m.u; o.z = m.line; o.ry = m.dir > 0 ? Math.PI / 2 : -Math.PI / 2; m.vx = m.dir * m.sp; m.vz = 0; } else { o.z = m.u; o.x = m.line; o.ry = m.dir > 0 ? 0 : Math.PI; m.vz = m.dir * m.sp; m.vx = 0; } o.y = H(o.x, o.z);
        relink(o);
      } else if (m.k === 'train') {
        if (m.i === 0) { trainU += 13 * dt; if (trainU > 380) trainU = -420; } o.x = trainU - m.i * 13.4; o.z = TRACKZ; o.y = H(o.x, o.z); o.ry = Math.PI / 2; m.vx = 13; m.vz = 0; o.hide = Math.abs(o.x) > 235; relink(o);
      } else if (S.act === 0 || S.R < 5) { // ねこ・いぬ
        m.w -= dt; const dx = S.x - o.x, dz = S.z - o.z, d = Math.hypot(dx, dz), big = S.R >= o.q; let sp = 0, ang = o.ry;
        const near2 = big && d < 3 + S.R * 2.5; if (near2 && !m.scd) { m.scd = 1; emit('scare', { o }); } else if (d > 8 + S.R * 3) m.scd = 0;
        if (near2) { sp = m.k === 'cat' ? 2.3 : 2.6; ang = Math.atan2(-dx, -dz); if (m.k === 'cat') ang += Math.sin(S.t * 2 + o.id) * .7; }
        else if (m.k === 'dog' && !big && S.R > .16 && d < 4.2 && m.w <= 0) { sp = 1.75; ang = Math.atan2(dx, dz); if (!m.bark) { m.bark = 1; emit('bark', { o }); } }
        else { m.bark = 0; if (m.w <= 0) { m.w = 1.5 + rnd() * 3; m.go = rnd() < .55; m.dir = rnd() * 6.28; } if (m.go) { sp = .55; ang = m.dir; } }
        let da = ang - o.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); o.ry += da * Math.min(1, dt * 7);
        const nx = o.x + Math.sin(o.ry) * sp * dt, nz = o.z + cy(o.ry) * sp * dt; const bx0 = m.home ? m.home[0] - 7 : GARDEN.x0 + .6, bx1 = m.home ? m.home[0] + 7 : GARDEN.x1 - .6, bz0 = m.home ? m.home[1] - 7 : GARDEN.z0 + 1, bz1 = m.home ? m.home[1] + 7 : GARDEN.z1 - .6;
        if (nx > bx0 && nx < bx1) o.x = nx; else m.dir = -m.dir; if (nz > bz0 && nz < bz1) o.z = nz; else m.dir = Math.PI - (m.dir || 0);
        m.sp = sp; m.vx = Math.sin(o.ry) * sp; m.vz = cy(o.ry) * sp; relink(o);
      }
    }
    if (S.act === 2 && S.mode === 'play' && S.actT > 2) { bT -= dt; if (bT <= 0) { bT = 1.5; const o = movers.find(o => o.mv.k === 'boulder' && !o.on); const z = S.z - 95; if (o && z > PEAK.z + 20) { o.x = S.x * .8 + S.vx * 1.4 + (rnd() - .5) * 26; o.z = z; o.s = .8 + rnd() * .35; o.q = TYPES.boulder.q * o.s; o.on = true; o.mv.vx = 0; o.mv.vz = 10; o.roll = 0; link(o); emit('boulder'); } } }
  }
  moveThings(0);
  function relink(o) { const k = cellOf(o); if (k !== o.ck) { unlink(o); link(o); } }
  // テスト・やじるし用：これから むかう場所
  function goal() { if (S.act === 1 && S.best >= CFG.mountainR || S.act === 2) { const z = S.act === 2 ? Math.max(PEAK.z, S.z - 45) : TRACKZ - 20; return { x: S.act === 2 ? (z < -410 ? 0 : Math.sin((z + 190) * .022) * 26) : 0, z }; }
    if (S.act === 3 && S.left < CFG.final.time - 8) { let b = null, bd = 1e9; for (const o of items) if (o.on && o.bd) { const d = Math.hypot(o.x - S.x, o.z - S.z); if (d < bd) { bd = d; b = o; } } if (b && bd > S.R * 5) return { x: b.x, z: b.z }; } // ちかくに ないときだけ のこりの たてものを おしえる
    return null; }
  return { S, items, movers, chunks, ev, inp, step, near, goal, grav };
}
