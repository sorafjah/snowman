import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';
import { CFG, TYPES, V, VERSION } from './cfg.js?v=20261224a';
import { H, PEAK, isRoad } from './world.js?v=20261224a';
import { createSim } from './sim.js?v=20261224a';
import { buildGeo, TINTS, B } from './models.js?v=20261224a';
import { U, itemMat, ballMat, makeGround, makeSky, applyPal } from './shade.js?v=20261224a';
import * as AU from './audio.js?v=20261224a';
const $ = s => document.querySelector(s), cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = v => { v = cl(v, 0, 1); return v * v * (3 - 2 * v); };
const Q = new URLSearchParams(location.search).get('q');
const cv = $('#c'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: Q !== 'lo', powerPreference: 'high-performance' });
let dpr = Math.min(window.devicePixelRatio || 1, Q === 'lo' ? 1 : 2);
ren.shadowMap.enabled = Q !== 'lo'; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ffffff', 60, 900);
const cam = new THREE.PerspectiveCamera(58, 1, .02, 1600);
const sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#ccd', 1.4); scene.add(sun, sun.target, hemi);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
const L = { sun, hemi }; scene.add(makeSky(), makeGround());

// ===== もの =====
const M = {}, LOD = { k: 1 }, tc = new THREE.Color(), names = Object.keys(TYPES), STK = 34;
const m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), YY = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3();
const ballG = new THREE.Group(); scene.add(ballG);
let sim, S, items;
function newSim(rs) { sim = createSim(7, rs); S = sim.S; items = sim.items; }
newSim(1);
const cnt = {}; for (const o of items) cnt[o.type] = (cnt[o.type] || 0) + 1;
for (const n of names) {
  const T = TYPES[n], g = buildGeo(n), cap = (cnt[n] || 0) + 1, mk = (c, st) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); const t = new THREE.InstancedBufferAttribute(new Float32Array(c * 3).fill(1), 3); h.setAttribute('aTint', t); const me = new THREE.InstancedMesh(h, itemMat(T, st), c); me.count = 0; me.frustumCulled = false; me.castShadow = me.receiveShadow = true; me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return me; };
  M[n] = { T, n, w: mk(cap, false), s: mk(STK, true), un: false, size: Math.max(T.h, T.c * 2), list: [], sl: new Array(STK).fill(null), si: 0 };
  { const w = M[n].w; let k = 0; w.onBeforeShadow = () => { k = w.count; w.count = w.userData.sc; }; w.onAfterShadow = () => { w.count = k; }; }
  scene.add(M[n].w); ballG.add(M[n].s);
}
const tintOf = o => { const p = /house|home|shop|flats|station/.test(o.type) ? TINTS.house : TINTS.car; return tc.set(p[(o.id * 7 + 3) % p.length]); };
function setMat(o) { if (o.type === 'crow') { q1.setFromAxisAngle(YY, o.ry); v1.set(o.x, o.y, o.z); v2.set(o.s * (.62 + .38 * Math.abs(Math.sin(S.t * 17))), o.s, o.s); m4.compose(v1, q1, v2); (o.m || (o.m = new Float32Array(16))).set(m4.elements); return; } q1.setFromAxisAngle(YY, o.ry); if (o.roll) { q1.multiply(q2.setFromAxisAngle(ax.set(1, 0, 0), o.roll)); v1.set(0, -2.1 * o.s, 0).applyQuaternion(q1); v1.add(v2.set(o.x, o.y + 2.1 * o.s, o.z)); } else v1.set(o.x, o.y, o.z); if (o.mv && o.mv.sp && (o.mv.k === 'cat' || o.mv.k === 'dog')) v1.y += Math.abs(Math.sin(S.t * 13 + o.id)) * (o.mv.flee > 0 ? .18 * o.s : .05) * Math.min(1, o.mv.sp); v2.setScalar(o.s); m4.compose(v1, q1, v2); (o.m || (o.m = new Float32Array(16))).set(m4.elements); }
const isM = o => !!o.mv;
M.crow.w.castShadow = M.crow.s.castShadow = false; // 影は 下の shade だけ
function prepItems() { for (const n of names) { M[n].list.length = 0; M[n].un = false; M[n].w.material.userData.u.uUn.value = -99; M[n].w.count = 0; } for (const o of items) { o.slot = -1; setMat(o); tintOf(o); o.cr = tc.r; o.cg = tc.g; o.cb = tc.b; M[o.type].list.push(o); } }
const fwd = new THREE.Vector3();
function refresh() { // みえる ものだけ えがく
  cam.getWorldDirection(fwd); const cx = cam.position.x, cz = cam.position.z, R = S.R, back = -R * 9;
  for (const n of names) {
    const t = M[n], w = t.w; let c = 0; w.userData.sc = 0;
    if (t.T.q * 1.12 > R * .07) { const A = w.instanceMatrix.array, K = w.geometry.attributes.aTint.array, lim = t.size / (R < .7 ? .013 : .0095) / LOD.k; const sr = G.cr * 24 + t.size; let far = 0; for (let ps = 0; ps < 2; ps++) for (const o of t.list) { if ((!o.on && !(o.sq > 0)) || o.hide) { o.slot = -1; continue; } const nearS = Math.abs(o.x - S.x) < sr && Math.abs(o.z - S.z) < sr; if (nearS !== (ps === 0)) continue; const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d > lim * o.s || (dx * fwd.x + dz * fwd.z < back - t.size && d > R * 12)) { o.slot = -1; continue; } A.set(o.m, c * 16); K[c * 3] = o.cr; K[c * 3 + 1] = o.cg; K[c * 3 + 2] = o.cb; o.slot = c++; if (!ps) w.userData.sc = c; } }
    else for (const o of t.list) o.slot = -1;
    w.count = c; w.visible = c > 0; if (c) { w.instanceMatrix.clearUpdateRanges(); w.instanceMatrix.addUpdateRange(0, c * 16); w.instanceMatrix.needsUpdate = true; w.geometry.attributes.aTint.needsUpdate = true; }
  }
}
// ===== 雪玉 =====
const ballGeo = (() => { const g = new THREE.SphereGeometry(1, 56, 40), P = g.attributes.position; for (let i = 0; i < P.count; i++) { v1.fromBufferAttribute(P, i); const k = 1 + .022 * Math.sin(v1.x * 5 + 1) * Math.cos(v1.y * 4.3) + .02 * Math.sin(v1.z * 6 + v1.x * 3) + .01 * Math.sin(v1.y * 11 + v1.z * 7); P.setXYZ(i, v1.x * k, v1.y * k, v1.z * k); } g.computeVertexNormals(); return g; })();
const bMat = ballMat(), ball = new THREE.Mesh(ballGeo, bMat); ball.castShadow = ball.receiveShadow = true; ballG.add(ball);
const bq = new THREE.Quaternion(); let stuck = [];
function attach(o, wait) { // ふみつぶした あと、玉の下がわに はりついて いっしょに まわる
  const t = M[o.type], i = t.si = (t.si + 1) % STK; if (t.sl[i]) t.sl[i].dead = true;
  const e = { t, i, o, q: o.q, s: o.s, hh: t.T.h * o.s * .5, dir: new THREE.Vector3(), lq: new THREE.Quaternion(), age: -wait, ani: isAni(o.type), ry: o.ry, placed: false, dead: false, R: 0, ds: isAni(o.type) ? 1.18 : .80 + (o.id % 7) * .03 };
  o.se = e; t.sl[i] = e; t.s.geometry.attributes.aTint.array.set([o.cr, o.cg, o.cb], i * 3); t.s.geometry.attributes.aTint.needsUpdate = true; t.s.count = Math.max(t.s.count, i + 1); m4.makeScale(0, 0, 0).toArray(t.s.instanceMatrix.array, i * 16); t.s.instanceMatrix.needsUpdate = true; stuck.push(e); if (stuck.length > 300) stuck.shift().dead = true;
}
function place(e) { // その時の 下がわ（すすむ むきの すこし まえ）
  const o = e.o, v = Math.hypot(S.vx, S.vz) + .001, dx = o.x - S.x, dz = o.z - S.z, d = Math.hypot(dx, dz) + .001;
  v3.set(S.vx / v * .45 + dx / d * .35 + rn(.35), -.75, S.vz / v * .45 + dz / d * .35 + rn(.35)).normalize();
  const inv = q2.copy(bq).invert(); e.dir.copy(v3).applyQuaternion(inv); v3.negate(); q1.setFromUnitVectors(YY, v3.negate()); q1.multiply(new THREE.Quaternion().setFromAxisAngle(YY, o.ry)); e.lq.copy(inv).multiply(q1); e.placed = true;
}
function updStuck(dt) {
  let ch = false; const R = S.R; G.shrink = S.mode === 'end' && S.endT < 4.2;
  for (const e of stuck) {
    e.age += dt; if (e.age < 0 && !e.dead) continue; if (!e.placed) place(e);
    if (e.ani && !e.dead) { v3.set(Math.sin(S.yaw) * .45 + .12 * Math.sin(S.t * 9), .9, Math.cos(S.yaw) * .45).normalize(); const inv = q2.copy(bq).invert(); e.dir.copy(v3).applyQuaternion(inv); q1.setFromUnitVectors(YY, v3).multiply(new THREE.Quaternion().setFromAxisAngle(YY, S.yaw + .25 * Math.sin(S.t * 14))); e.lq.copy(inv).multiply(q1); }
    else if (!e.dead && e.age > .3 && Math.abs(e.R / R - 1) < .004 && !G.shrink) continue;
    const f = sm(e.age / .2), k = (e.dead ? 0 : cl((e.q / R - .09) / .09, 0, 1)) * (1 + (Math.min(1, R * (S.mode === 'end' ? .15 + .27 * cl((4 - S.endT) / 2.5, 0, 1) : S.act === 3 ? .42 : .72) / (e.t.size * e.s * .5)) - 1) * f); e.R = R; if (k <= 0) e.dead = true;
    const d = R * e.ds * (S.mode === 'end' ? 1.06 : 1), s = e.s * k * (1 - .2 * f); v1.copy(e.dir).multiplyScalar(d); v2.set(0, -e.hh * s / e.s, 0).applyQuaternion(e.lq); v1.add(v2); m4.compose(v1, e.lq, v2.setScalar(Math.max(1e-6, s))); if (e.t.sl[e.i] === e || !e.dead) { m4.toArray(e.t.s.instanceMatrix.array, e.i * 16); e.t.s.instanceMatrix.needsUpdate = true; } if (e.dead) { ch = true; if (e.t.sl[e.i] === e) e.t.sl[e.i] = null; }
  }
  if (ch) stuck = stuck.filter(e => !e.dead);
}
let squash = [];
function updSquash(dt) { // ぺしゃんこ
  for (let i = squash.length - 1; i >= 0; i--) {
    const o = squash[i]; o.sq -= dt; const w = M[o.type].w, k = cl(1 - o.sq / o.sqT, 0, 1), done = o.sq <= 0 || o.on;
    if (o.slot >= 0) { if (done) m4.makeScale(0, 0, 0); else { q1.setFromAxisAngle(YY, o.ry); m4.compose(v1.set(o.x, o.y, o.z), q1, v2.set(o.s * (1 + .5 * k), o.s * (1 - .86 * k), o.s * (1 + .5 * k))); } m4.toArray(w.instanceMatrix.array, o.slot * 16); w.instanceMatrix.needsUpdate = true; }
    if (done) { o.sq = 0; squash.splice(i, 1); }
  }
}
// ===== ふきだし と こえ =====
const bubs = [...Array(4)].map(() => { const e = document.createElement('div'); e.className = 'bub'; document.body.appendChild(e); return { e, t: 0, o: null }; }); let bi = 0;
function say(o, text) { const b = bubs[bi = (bi + 1) % bubs.length]; b.o = o; b.t = 1.8; for (const x of bubs) if (x !== b && x.o === o) x.t = 0; b.e.textContent = text; b.e.classList.remove('pop'); void b.e.offsetWidth; b.e.classList.add('pop'); }
function updBubs(dt) {
  for (const b of bubs) {
    if (b.t <= 0) { b.e.style.display = 'none'; continue; } b.t -= dt;
    const o = b.o, me = o === 'ball', h = me ? S.R * 2.3 : TYPES[o.type].h * o.s + S.R * .15; v1.set(me ? S.x : o.x, (me ? S.y : o.y) + h, me ? S.z : o.z).project(cam);
    b.e.style.display = v1.z > 1 || b.t <= 0 ? 'none' : 'block'; b.e.style.left = cl((v1.x + 1) / 2 * W, 70, W - 70) + 'px'; b.e.style.top = cl((1 - v1.y) / 2 * HH, 120, HH - 60) + 'px';
  }
}
const isAni = t => t === 'cat' || t === 'dog' || t === 'crow', isCar = t => t === 'car' || t === 'truck' || t === 'bus' || t === 'scooter';
const pick = a => a[Math.random() * a.length | 0];
function react(e) { // どうぶつ・クルマの 反応
  const o = e.o; if (e.k === 'eat') for (const x of bubs) if (x.o === o) x.t = 0;
  if (e.k === 'scare') { if (o.type === 'cat') { AU.S.hiss(); say(o, 'フシャー！'); } else if (o.type === 'dog') { AU.S.bark(); say(o, 'ワンワン！'); } else { AU.S.horn(); say(o, 'プップー！'); if (Math.random() < .6) AU.S.voice(pick(['konaide', 'abunai'])); } }
  else if (e.k === 'eat') { if (o.type === 'cat') { AU.S.meow(); say('ball', 'ニャー！？'); } else if (o.type === 'dog') { AU.S.yip(); say('ball', 'キャン！'); } else if (o.type === 'crow') { AU.S.caw(); say('ball', 'カァ！？'); } else if (isCar(o.type)) { AU.S.horn(); const v = pick(['omycar', 'omycar', 'mycar']); say('ball', v === 'mycar' ? 'わたしの くるまー！' : 'オーマイカー！'); AU.S.voice(v, pick([.95, 1, 1.08])); } }
  else if (e.k === 'escape') { if (o.type === 'cat') { AU.S.meow(true); say(o, 'ニャ〜ン！'); } else if (o.type === 'dog') { AU.S.yip(); say(o, 'キャイ〜ン！'); } else { AU.S.caw(); say(o, 'カァ〜！'); } }
}
// ===== つぶ =====
const PN = 1500, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 4), ps = new Float32Array(PN), pd = Array.from({ length: PN }, () => ({ l: 0, m: 1, vx: 0, vy: 0, vz: 0, s: 1, g: 0, dr: 1, a: 1, gr: 0 })); let pi = 0;
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('col', new THREE.BufferAttribute(pc, 4)); pg.setAttribute('sz', new THREE.BufferAttribute(ps, 1));
const uPx = { value: 500 };
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uPx }, vertexShader: 'attribute vec4 col; attribute float sz; varying vec4 vC; uniform float uPx; void main(){ vC=col; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=sz<=0.?0.:clamp(sz*uPx/-p.z,1.,220.); if(sz<=0.) gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,d); bool ad=vC.a>1.; float k=ad?vC.a-1.:vC.a; gl_FragColor=vec4(vC.rgb*a*k,ad?0.:a*k); }' })); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
function puff(x, y, z, vx, vy, vz, s, l, r, g, b, a, o = {}) { const i = pi = (pi + 1) % PN, d = pd[i]; pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.l = d.m = l; d.g = o.g ?? 0; d.dr = o.dr ?? 1.5; d.a = a; d.gr = o.gr ?? 1; d.add = o.add ? 1 : 0; pc[i * 4] = r; pc[i * 4 + 1] = g; pc[i * 4 + 2] = b; }
function updPuff(dt) { for (let i = 0; i < PN; i++) { const d = pd[i]; if (d.l <= 0) { ps[i] = 0; continue; } d.l -= dt; const k = Math.exp(-d.dr * dt); d.vx *= k; d.vz *= k; d.vy = d.vy * k - d.g * dt; pp[i * 3] += d.vx * dt; pp[i * 3 + 1] += d.vy * dt; pp[i * 3 + 2] += d.vz * dt; const f = Math.max(0, d.l / d.m); ps[i] = d.s * (1 + (1 - f) * d.gr); pc[i * 4 + 3] = d.a * Math.min(1, f * 2) + d.add; } pg.attributes.position.needsUpdate = pg.attributes.col.needsUpdate = pg.attributes.sz.needsUpdate = true; }
const rn = (a = 1) => (Math.random() - .5) * 2 * a, wc = () => { const n = U.uNight.value; return [1 - .35 * n, 1 - .28 * n, 1 - .1 * n]; };
function burst(x, y, z, n, sz, sp, l, c, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(), k = Math.sqrt(1 - u * u) * sp * (.4 + Math.random() * .8); puff(x + rn(sz), y + rn(sz * .5), z + rn(sz), Math.cos(a) * k, u * sp * .9, Math.sin(a) * k, sz * (.6 + Math.random()), l * (.6 + Math.random() * .7), c[0], c[1], c[2], .85, o); } }
// ふる雪
const SN = 420, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3).map(() => Math.random()), 3)); const uSc = { value: 3 }, uSp = { value: 1 };
const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSc, uPx, uT: U.uT, uCamP: U.uCamP, uNight: U.uNight }, vertexShader: 'uniform float uSc,uPx,uT; uniform vec3 uCamP; varying float a; void main(){ vec3 s=position; vec3 w=vec3(sin(uT*.7+s.y*20.)*.03+uT*.03,-uT*(.10+.08*s.x),cos(uT*.6+s.x*20.)*.03); vec3 p=fract(s+w-uCamP/uSc)-.5; vec4 v=viewMatrix*vec4(uCamP+p*uSc,1.); gl_Position=projectionMatrix*v; float d=length(p)*2.; a=smoothstep(1.,.6,d)*smoothstep(.10,.25,d); gl_PointSize=clamp(uSc*.0045*(.6+s.z)*uPx/-v.z,1.,14.); }', fragmentShader: 'varying float a; uniform float uNight; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.),smoothstep(1.,.3,d)*a*.85); }' })); snow.frustumCulled = false; snow.renderOrder = 6; scene.add(snow);
// かけら
const CN = 70, chM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#f4f9ff', emissive: '#28384c' }), CN); chM.castShadow = true; chM.frustumCulled = false; chM.count = 0; scene.add(chM);
const deb = []; // おうちを のみこんだときの はへん（みた目だけ）
const dbM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 90); dbM.frustumCulled = false; dbM.count = 0; dbM.setColorAt(0, tc.set('#fff')); scene.add(dbM);
// 通ったあと
const uTr = { value: 1 }, TN = 300, tp = new Float32Array(TN * 6), ta = new Float32Array(TN * 2), tg = new THREE.BufferGeometry(); { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); } tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('al', new THREE.BufferAttribute(ta, 1));
const trailM = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uNight: U.uNight, uK: uTr }, vertexShader: 'attribute float al; varying float a; varying float s; void main(){ a=al; s=float(gl_VertexID%2); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; varying float s; uniform float uNight,uK; void main(){ float e=abs(s-.5)*2.; float k=smoothstep(1.,.72,e); vec3 c=mix(vec3(.60,.72,.90),vec3(.36,.41,.68),uNight); gl_FragColor=vec4(c,uK*a*k*(.38+.3*smoothstep(.55,.8,e))); }' })); trailM.frustumCulled = false; scene.add(trailM);
const tr = []; let tx = 0, tz = 0;
function updTrail() {
  const d = Math.hypot(S.x - tx, S.z - tz); if (d > S.R * .3) { const nx = (S.z - tz) / d, nz = -(S.x - tx) / d, w = S.R * .62; tx = S.x; tz = S.z; const g = S.ground && !isRoad(S.x, S.z) ? 1 : 0, y0 = S.R * .03; tr.push([S.x + nx * w, H(S.x + nx * w, S.z + nz * w) + y0, S.z + nz * w, S.x - nx * w, H(S.x - nx * w, S.z - nz * w) + y0, S.z - nz * w, g]); if (tr.length > TN) tr.shift(); }
  const n = tr.length; for (let i = 0; i < n; i++) { const t = tr[i]; for (let k = 0; k < 6; k++) tp[i * 6 + k] = t[k]; ta[i * 2] = ta[i * 2 + 1] = t[6] * Math.min(1, i / 60); } tg.setDrawRange(0, Math.max(0, (n - 1) * 6)); tg.attributes.position.needsUpdate = tg.attributes.al.needsUpdate = true;
}
// わっか・やじるし・ほし
const ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); scene.add(ring); let ringT = 9, ringC = 1;
const arrow = (() => { const s = new THREE.Shape(); s.moveTo(0, .7); s.lineTo(.62, -.12); s.lineTo(.24, -.12); s.lineTo(.24, -.7); s.lineTo(-.24, -.7); s.lineTo(-.24, -.12); s.lineTo(-.62, -.12); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .05, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); const a = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#ff9b2f', emissive: '#c85a00' })); a.visible = false; scene.add(a); return a; })();
const star = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3 }); g.translate(0, 0, -.15); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#ffd23a', emissive: '#b87400' })); scene.add(m); return m; })();
const crowShape = () => { const s = new THREE.Shape(); [[0, -1.25], [.16, -.95], [.28, -.6], [.3, -.3], [.8, -.55], [1.75, -.3], [1.35, -.1], [1.6, .12], [1.1, .15], [1.25, .4], [.28, .35], [.2, .7], [.45, 1.25], [0, 1.08]].flatMap((p, i, a) => [p]).concat([[-.45, 1.25], [-.2, .7], [-.28, .35], [-1.25, .4], [-1.1, .15], [-1.6, .12], [-1.35, -.1], [-1.75, -.3], [-.8, -.55], [-.3, -.3], [-.28, -.6], [-.16, -.95]]).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return new THREE.ShapeGeometry(s); };
const shade = new THREE.Mesh(crowShape().rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1c2440', transparent: true, opacity: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); shade.visible = false; scene.add(shade);
// ゆきだるまの かざり（半径1の玉が からだ）
const sm3 = (() => {
  const G = new THREE.Group(), mt = new THREE.MeshLambertMaterial({ vertexColors: true }), mk = f => { const b = new B(); f(b); const m = new THREE.Mesh(b.geo(), mt); m.castShadow = true; return m; }; const head = new THREE.Group(), hb = new THREE.Mesh(ballGeo, bMat); hb.scale.setScalar(.68); hb.castShadow = true; head.add(hb);
  const face = mk(b => { b.sph(.075, '#1f2027', -.21, .14, .62); b.sph(.075, '#1f2027', .21, .14, .62); b.sph(.022, '#ffffff', -.19, .17, .69, { lo: 1 }); b.sph(.022, '#ffffff', .23, .17, .69, { lo: 1 }); b.cone(.095, .5, '#ff8a1c', 0, 0, .86, { rx: 1.57, n: 12 }); for (let i = 0; i < 6; i++) { const a = -.9 + i * .36; b.sph(.036, '#1f2027', Math.sin(a) * .28, -.08 - Math.cos(a) * .19, .63 - Math.abs(a) * .03, { lo: 1 }); } b.sph(.09, '#ffb3b8', -.4, -.06, .52, { sz: .4, ry: -.6 }); b.sph(.09, '#ffb3b8', .4, -.06, .52, { sz: .4, ry: .6 }); });
  const hat = mk(b => { b.cyl(.44, .33, .62, '#e0353f', 0, .3, 0, { n: 24 }); b.tor(.45, .045, '#ffffff', 0, 0, 0, { rx: 1.57, n: 28, m: 8 }); b.tor(.46, .03, '#c9d0d8', 0, .02, 0, { a: 3.14, ry: 0, rx: 2.6 }); b.cyl(.33, .33, .03, '#b92832', 0, .61, 0, { n: 24 }); }); hat.position.set(.06, .6, 0); hat.rotation.z = -.16;
  head.add(face, hat); const body = mk(b => { b.tor(.52, .135, '#ffcf3f', 0, .9, 0, { rx: 1.57, n: 28, m: 8 }); b.box(.24, .62, .11, '#ffcf3f', .3, .60, .74, { rx: -.42, rz: .12 }); b.box(.24, .07, .12, '#ff8a3c', .335, .38, .86, { rx: -.42, rz: .12 }); for (const y of [.28, -.06]) b.sph(.075, '#3f7de0', 0, y, Math.sqrt(1 - y * y) + .03); });
  const arms = mk(b => { for (const s of [-1, 1]) { b.cyl(.06, .04, 1.15, '#6b4526', s * 1.35, .62, .1, { rz: -s * .95, n: 8 }); b.cyl(.035, .02, .36, '#6b4526', s * 1.72, 1.02, .1, { rz: -s * .1, n: 6 }); b.cyl(.035, .02, .32, '#6b4526', s * 1.86, .85, .1, { rz: -s * 1.5, n: 6 }); } });
  G.add(head, body, arms); G.visible = false; scene.add(G); return { G, head, face, hat, body, arms };
})();
// ===== がめん =====
let W = 1, HH = 1;
function resize() { W = window.innerWidth; HH = window.innerHeight; ren.setPixelRatio(dpr); ren.setSize(W, HH, false); cam.aspect = W / HH; cam.updateProjectionMatrix(); document.body.classList.toggle('rot', W > HH && HH < 500 && matchMedia('(pointer:coarse)').matches); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
// ===== そうさ =====
const inp = { id: null, x0: 0, y0: 0, x: 0, y: 0, t: 0, mv: 0 }, keys = {}; let bot = null;
const stk = $('#stk'), knob = $('#knob'), RAD = 54;
cv.addEventListener('pointerdown', e => { AU.init(); if (inp.id !== null) return; inp.id = e.pointerId; inp.x0 = e.clientX; inp.y0 = e.clientY; inp.x = inp.y = 0; inp.t = e.timeStamp; inp.mv = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) { } });
cv.addEventListener('pointermove', e => { if (e.pointerId !== inp.id) return; let dx = e.clientX - inp.x0, dy = e.clientY - inp.y0; const d = Math.hypot(dx, dy); inp.mv = Math.max(inp.mv, d); if (d > RAD) { inp.x0 += dx * (1 - RAD / d); inp.y0 += dy * (1 - RAD / d); dx *= RAD / d; dy *= RAD / d; } inp.x = dx / RAD; inp.y = -dy / RAD; });
const up = e => { if (e.pointerId !== inp.id) return; if (e.timeStamp - inp.t < 240 && inp.mv < 13 && G.on) sim.inp.tap = true; inp.id = null; inp.x = inp.y = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { if (e.pointerId === inp.id) { inp.id = null; inp.x = inp.y = 0; } });
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = 1; if (e.code === 'Space' && G.on) { sim.inp.tap = true; e.preventDefault(); } }); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); let lt = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lt < 300 && !e.target.closest('button')) e.preventDefault(); lt = n; }, { passive: false }); document.addEventListener('contextmenu', e => e.preventDefault());
// ===== ながれ =====
const G = { on: false, started: false, pal: .15, shake: 0, cr: S.R, cx: 0, cy: 0, cz: 0, cyaw: 0, look: new THREE.Vector3(), slope: 0, fov: 0, frame: 0, ph: 0, turboSeen: 0, endS: 0, rec: 0, manual: false, lastSec: 99, fw: 0, tut: 0, eyaw: null };
function start() { AU.init(); AU.S.click(); $('#help').classList.remove('show'); G.on = true; if (!G.started) { G.started = true; AU.song(0); label('にわ'); $('#hud').classList.add('show'); setTimeout(() => $('#drag').classList.toggle('show', G.on && !G.tut), 900); } AU.quiet(false); }
$('#go').onclick = start; $('#q').onclick = () => { if (S.mode === 'end') return; AU.init(); AU.S.click(); G.on = false; AU.quiet(true); AU.hush(); for (const b of bubs) b.t = 0; $('#help').classList.add('show', 'mid'); $('#go').textContent = G.started ? 'つづける' : 'はじめる'; };
$('#again').onclick = () => { AU.S.click(); reset(); G.on = true; G.started = true; AU.song(0); label('にわ'); $('#hud').classList.add('show'); };
function reset() { newSim(1 + Math.random() * 1e6 | 0); prepItems(); for (const n of names) { M[n].sl.fill(null); M[n].s.count = 0; } stuck = []; squash = []; for (const b of bubs) b.t = 0; tr.length = 0; deb.length = 0; sm3.G.visible = false; bq.identity(); G.cr = S.R; G.pal = .15; G.endS = 0; G.look.set(S.x, S.y, S.z); G.cyaw = 0; G.slope = 0; G.fw = 0; G.eyaw = null; G.lastSec = 99; $('#res').classList.remove('show'); $('#fin').classList.remove('show'); $('#hud').classList.remove('end'); star.visible = true; snapCam = true; refresh(); }
let lbT = 0; function label(t, s = '') { const e = $('#lab'); e.innerHTML = `<b>${t}</b>${s ? `<i>${s}</i>` : ''}`; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }
const fmt = R => { const d = R * 2; return d < 1 ? [Math.round(d * 100), 'cm'] : [d.toFixed(1), 'm']; };
const KANA = { berry: 'いちご', acorn: 'どんぐり', candy: 'あめ', leaf: 'はっぱ', mikan: 'みかん', duck: 'あひる', pinecone: 'まつぼっくり', cone: 'コーン', box: 'はこ', trash: 'ごみばこ', bush: 'しげみ', tire: 'タイヤ', bike: 'じてんしゃ', car: 'くるま', stall: 'やたい', tree: 'き' };
function pop(html, big) { const e = $('#chain'); e.innerHTML = html; e.className = ''; void e.offsetWidth; e.className = big ? 'show all' : 'show'; }
function events() {
  for (const e of sim.ev) {
    const c = wc();
    react(e);
    if (e.k === 'eat') { const o = e.o, T = TYPES[o.type], hv = o.q > S.R * .45 ? 1 : 0; o.sqT = o.sq = hv ? .3 : .16; squash.push(o); attach(o, o.sqT * .8); if (hv || isAni(o.type)) { AU.S.crunch(hv); } burst(o.x, o.y + .02, o.z, hv ? 7 : 2, Math.min(o.q, S.R) * (hv ? .5 : .35), V(S.R) * .35, .45, c, { g: 0, dr: 3 }); AU.S.eat(e.combo, o.q, T.t, e.rel);
      const big = o.q > S.R * .55; if (big) { burst(o.x, o.y + T.h * .3, o.z, T.bd ? 9 : 5, o.q * .42, V(S.R) * .45, .7, c, { g: 0, dr: 2 }); G.shake = Math.max(G.shake, T.bd ? .09 : .045); }
      if (T.bd) for (let i = 0; i < 4 && deb.length < 90; i++) deb.push({ p: new THREE.Vector3(o.x + rn(3), o.y + 3 + Math.random() * 4, o.z + rn(3)), v: new THREE.Vector3(rn(16) + S.vx * .8, 12 + Math.random() * 20, rn(16) + S.vz * .8), r: Math.random() * 6, w: rn(9), s: .5 + Math.random() * .9, l: 1.6, c: i % 2 ? [o.cr, o.cg, o.cb] : [.72, .28, .22] });
      pulse = 1; if (T.bd && S.act === 3) { $('#pct').classList.remove('hit'); void $('#pct').offsetWidth; $('#pct').classList.add('hit'); } }
    else if (e.k === 'crack') { AU.S.crack(); G.shake = .3; bMat.userData.u.uFlash.value = .5; burst(S.x + e.nx * -S.R * .8, S.y, S.z + e.nz * -S.R * .8, 22, S.R * .3, V(S.R) * .8, .6, c, { g: 6 * S.R, dr: 1.6 }); if (navigator.vibrate) try { navigator.vibrate(40); } catch (_) { } $('#size').classList.remove('ouch'); void $('#size').offsetWidth; $('#size').classList.add('ouch'); }
    else if (e.k === 'escape') { const se = e.o.se; if (se) se.dead = true; e.o.sq = 0; refresh(); burst(e.o.x, e.o.y, e.o.z, 14, S.R * .2, V(S.R) * .5 + 1, .5, c, { g: 4 * S.R, dr: 2 }); AU.S.hop(); } else if (e.k === 'chain') { pop(`${KANA[e.o.type] || ''} ${e.c}こ！`); AU.S.chain(e.c); } else if (e.k === 'row') { pop(`${KANA[e.o.type] || ''} ぜんぶ！<i>ボーナス</i>`, true); AU.S.row(); pulse = 1; G.shake = Math.max(G.shake, .03); burst(S.x, S.y + S.R * .5, S.z, 26, S.R * .16, V(S.R) * .7 + 1, .8, [1, .85, .35], { add: 1, g: 3 * S.R, dr: 1.5 }); } else if (e.k === 'caw') { AU.S.caw(); say(e.o, 'カァー！'); } else if (e.k === 'peck') { AU.S.peck(); say('ball', 'つつかれた！'); } else if (e.k === 'miss') { } else if (e.k === 'bump') { AU.S.bump(); G.shake = Math.max(G.shake, .08 * e.f); } else if (e.k === 'chunk') { AU.S.chunk(); pulse = 1; } else if (e.k === 'hop') AU.S.hop();
    else if (e.k === 'land') { AU.S.land(e.f); G.shake = Math.max(G.shake, .1 * e.f); burst(S.x, S.y - S.R * .8, S.z, 14, S.R * .3, V(S.R) * .5, .6, c); } else if (e.k === 'bark') AU.S.bark();
    else if (e.k === 'tier') { AU.S.tier(Math.round(Math.log(S.R / .12) / Math.log(1.5))); ringT = 0; ringC = 0; bMat.userData.u.uFlash.value = .22; $('#size').classList.remove('up'); void $('#size').offsetWidth; $('#size').classList.add('up'); }
    else if (e.k === 'ready') { AU.S.ready(); if (G.turboSeen < 2) $('#tap').classList.add('show'); } else if (e.k === 'turbo') { G.turboSeen++; AU.S.turbo(); AU.setTurbo(true); ringT = 0; ringC = 1; $('#tap').classList.remove('show'); G.shake = .12; } else if (e.k === 'turboEnd') AU.setTurbo(false);
    else if (e.k === 'act') { if (e.a === 1) { label('まち'); AU.S.act(); AU.song(1); } if (e.a === 2) { label('やま', 'てっぺんの ★ へ'); AU.S.act(); AU.song(2); } if (e.a === 3) { label('まちを まるごと', 'まきこめ！'); AU.S.act(); AU.song(3); $('#fin').classList.add('show'); star.visible = false; } }
    else if (e.k === 'toMount') { label('やまへ！'); AU.S.ready(); } else if (e.k === 'turn') { snapCam = true; G.cyaw = S.yaw; refresh(); } else if (e.k === 'peak') { AU.S.rumble(); AU.S.star(2); star.visible = false; for (let i = 0; i < 40; i++) puff(star.position.x + rn(7), star.position.y + rn(7), star.position.z + rn(2), rn(26), rn(26) + 8, rn(26), 1.6, 1.3, 1, .8, .25, 1, { add: 1, g: 14, gr: -.6 }); $('#tap').classList.remove('show'); } else if (e.k === 'end') { AU.setTurbo(false); AU.song(4); $('#hud').classList.add('end'); $('#tap').classList.remove('show'); }
  }
  sim.ev.length = 0;
}
let pulse = 0, snapCam = true, dispR = S.R;
function endSeq(dt) { // ゆっくり とまる → あたまを ころがして のせる → かおを つける → ぼうし
  const t = S.endT, R = S.R, g = sm3, x = S.x, z = S.z, y = S.y; if (G.eyaw === null) { G.eyaw = G.cyaw; label('そこまで！'); }
  const at = (n, tt, fn) => { if (G.endS === n && t > tt) { G.endS++; fn(); } };
  at(0, 2.2, () => { label('ゆきだるまに', 'なあれ！'); AU.S.ready(); g.G.visible = true; g.G.rotation.y = G.eyaw; g.G.scale.setScalar(R); g.head.visible = g.body.visible = g.arms.visible = g.face.visible = g.hat.visible = false; });
  if (!g.G.visible) return; g.G.position.set(x, y, z);
  if (t > 2.3 && t < 4.3 && Math.random() < .8) { const a = Math.random() * 6.28; puff(x + Math.cos(a) * R * 1.3, y + rn(R), z + Math.sin(a) * R * 1.3, -Math.sin(a) * R, R * .7, Math.cos(a) * R, R * .3, .9, 1, 1, 1, .7, { gr: .8, dr: 1 }); }
  // あたま：よこから ころがりながら 大きくなって、ぴょんと のる
  const top = 1.46, roll = sm((t - 3.4) / 2.4), jump = cl((t - 6.0) / .9, 0, 1);
  if (t > 3.4) { g.head.visible = true; const sx = 3.4 - 2.0 * roll, hr = .25 + .75 * roll; g.head.position.set(sx * (1 - jump), jump <= 0 ? -1 + .68 * hr + .08 : (-.36) * (1 - jump) + top * jump + Math.sin(jump * 3.14) * 1.5, 0); g.head.scale.setScalar(hr); g.head.rotation.z = jump <= 0 ? (1 - roll) * 14 : 0; if (jump <= 0 && roll < 1 && Math.random() < .5) puff(x + Math.cos(G.eyaw) * sx * R, y - R * .9, z - Math.sin(G.eyaw) * sx * R, 0, R * .5, 0, R * .25, .6, 1, 1, 1, .7); }
  if (t > 6.9) { const u = t - 6.9; g.head.position.set(0, top - Math.exp(-u * 6) * .18 * Math.cos(u * 18), 0); }
  at(1, 3.4, () => AU.S.hop()); at(2, 6.0, () => AU.S.hop());
  at(3, 6.9, () => { AU.S.thud(); G.shake = .3; burst(x, y + R * .9, z, 30, R * .2, R * 1.8, 1, wc(), { dr: 1.4 }); ringT = 0; ringC = 0; });
  at(4, 7.7, () => { g.face.visible = true; AU.S.pop(0); }); at(5, 8.5, () => { g.body.visible = true; AU.S.pop(1); }); at(6, 9.3, () => { g.arms.visible = true; AU.S.pop(2); }); at(7, 10.1, () => { g.hat.visible = true; });
  if (g.hat.visible) g.hat.position.y = .6 + Math.pow(1 - cl((t - 10.1) / 1.2, 0, 1), 2) * 3;
  at(8, 11.3, () => { AU.S.pop(3); G.fw = .1; label('かんせい！'); }); at(9, 13.0, showRes);
  for (const [m, tt] of [[g.face, 7.7], [g.body, 8.5], [g.arms, 9.3]]) if (m.visible) { const u = cl((t - tt) / .4, 0, 1); m.scale.setScalar(1 + Math.sin(u * 3.14) * .18); }
  if (G.fw) { G.fw -= dt; if (G.fw <= 0) { G.fw = .5 + Math.random() * .5; const a = G.cyaw + Math.PI + rn(.9), d = R * (5 + Math.random() * 5), fx = x + Math.sin(a) * d, fz = z + Math.cos(a) * d, fy = y + R * (4.5 + Math.random() * 3.6), cs = [[1, .75, .3], [1, .4, .5], [.4, .85, 1], [.6, 1, .5], [.85, .6, 1]][Math.random() * 5 | 0]; AU.S.firework(); for (let i = 0; i < 70; i++) { const u = Math.random() * 2 - 1, p = Math.random() * 6.28, k = Math.sqrt(1 - u * u), sp = R * (2.2 + Math.random() * .3); puff(fx, fy, fz, Math.cos(p) * k * sp, u * sp, Math.sin(p) * k * sp, R * .16, 1.5 + Math.random() * .5, cs[0], cs[1], cs[2], 1, { add: 1, g: R * .5, dr: 1.4, gr: -.6 }); } } }
}
function showRes() {
  $('#lab').classList.remove('show');
  const p = S.pct, f = fmt(S.R), t = p >= 100 ? 'まちを まるごと まきこんだ！' : p >= CFG.stars[2] ? 'でんせつの ゆきだるま！' : p >= CFG.stars[1] ? 'すっごく おおきい！' : p >= CFG.stars[0] ? 'りっぱな ゆきだるま！' : 'ゆきだるま できた！';
  $('#rt').textContent = t; const h = S.R * 4.4; $('#rs').innerHTML = `${h.toFixed(0)}<small>m の ゆきだるま</small>`; $('#rp').innerHTML = `まち <b>${p}</b>%`; const nw = h > G.rec; $('#rb').textContent = G.rec ? (nw ? 'じこベスト こうしん！' : `ベスト ${G.rec.toFixed(0)}m`) : ''; G.rec = Math.max(G.rec, h);
  const st = $('#st'); st.innerHTML = '★★★'.split('').map((c, i) => `<span class="${i < S.stars ? 'y' : ''}" style="animation-delay:${.35 + i * .32}s">★</span>`).join(''); for (let i = 0; i < S.stars; i++) setTimeout(() => AU.S.star(i), 380 + i * 320); $('#res').classList.add('show');
}
function camera(dt) { // 向きも かたむきも 変えない。大きくなる分だけ ゆっくり ひく
  const R = S.R, por = cam.aspect < .85, end = S.mode === 'end' && S.endT > .5, C = CFG.cam;
  G.cr += (R - G.cr) * (snapCam ? 1 : 1 - Math.exp(-C.zoom * dt)); const cr = G.cr;
  G.cyaw = S.yaw; G.fov = por ? 58 : 48; cam.fov = G.fov;
  const fx = -Math.sin(G.cyaw), fz = -Math.cos(G.cyaw), k = end ? sm((S.endT - 1) / 5) : 0;
  const D = cr * (por ? C.distTall : C.dist) * (1 + k * .1), pit = C.pitch - k * .5, ly = cr * (.6 + k * (por ? .9 : .7)), ahead = cr * 1.4 * (1 - k);
  const gy = H(S.x, S.z) + R; G.cy += (gy - G.cy) * (snapCam ? 1 : 1 - Math.exp(-4 * dt)); // ジャンプでは ゆれない
  G.cx = S.x; G.cz = S.z;
  v1.set(G.cx - fx * D * Math.cos(pit), G.cy + D * Math.sin(pit), G.cz - fz * D * Math.cos(pit)); const gh = H(v1.x, v1.z) + cr * 1.6; if (v1.y < gh) v1.y = gh;
  G.shake *= Math.exp(-9 * dt); const sh = G.shake * cr * .25; cam.position.set(v1.x + rn(sh), v1.y + rn(sh), v1.z);
  v2.set(G.cx + fx * ahead, G.cy + ly, G.cz + fz * ahead); if (!G.started) v2.y -= cr * (por ? 1.9 : 1.2); cam.lookAt(v2); snapCam = false;
  cam.near = Math.max(.015, cr * .35); cam.far = 1500 + cr * 20; cam.updateProjectionMatrix(); uPx.value = HH * dpr / (2 * Math.tan(cam.fov * Math.PI / 360));
}
function frame(dt, draw = true) {
  G.frame++; U.uT.value += dt; const run = G.on || S.mode === 'end';
  if (!bot) { let x = inp.x, y = inp.y; const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0); if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l * .8; y = ky / l; } sim.inp.x = x; sim.inp.y = y; }
  const px = S.x, pz = S.z, py = S.y;
  if (run) {
    const n = Math.max(1, Math.ceil(dt * 40)); for (let i = 0; i < n; i++) { if (bot) bot(dt / n); sim.step(dt / n); }
    const dx = S.x - px, dz = S.z - pz, d = Math.hypot(dx, dz); if (d > 1e-6 && S.mode !== 'peak' || d > 1e-3) { ax.set(dz / d, 0, -dx / d); bq.premultiply(q1.setFromAxisAngle(ax, d / S.R)); bq.normalize(); G.ph += d / S.R; }
    if (!G.tut && G.started && Math.hypot(S.x, S.z - 11.4) > .5) { G.tut = 1; $('#drag').classList.remove('show'); }
  }
  ballG.position.set(S.x, S.y, S.z); ballG.quaternion.copy(bq); pulse *= Math.exp(-9 * dt); ball.scale.setScalar(S.R * (1 + pulse * .035));
  U.uR.value = S.R; U.uEat.value = S.turbo > 0 ? CFG.turbo.eat : 1; U.uBall.value.set(S.x, S.y, S.z);
  for (const n of names) { const t = M[n]; if (!t.un && S.R * U.uEat.value >= t.T.q) { t.un = true; t.w.material.userData.u.uUn.value = U.uT.value; } }
  events(); updStuck(dt); camera(dt); updSquash(dt); updBubs(dt); U.uCR.value = G.cr; U.uCamP.value.copy(cam.position);
  const gold = S.mode === 'play' ? (S.turbo > 0 ? 1 : S.gauge >= 1 ? .55 + .25 * Math.sin(U.uT.value * 6) : 0) : 0, bu = bMat.userData.u; bu.uGold.value += (gold - bu.uGold.value) * .2; bu.uFlash.value *= Math.exp(-9 * dt);
  // うごくもの
  for (const o of sim.movers) if (o.on) { setMat(o); if (o.slot >= 0) { const w = M[o.type].w; w.instanceMatrix.array.set(o.m, o.slot * 16); w.instanceMatrix.needsUpdate = true; } }
  if (G.frame % 7 === 1) refresh();
  // 時間の いろ
  const a = S.act, tp0 = S.mode === 'end' ? 4 : a === 0 ? .15 + sm(S.actT / 45) * .5 : a === 1 ? .8 + sm(S.actT / 55) * .7 : a === 2 ? 1.6 + sm(S.actT / 26) * .7 + (S.mode === 'peak' ? .35 : 0) : 2.75 + .6 * (1 - S.left / CFG.final.time); G.pal += (tp0 - G.pal) * (1 - Math.exp(-(S.mode === 'end' ? 1.1 : .7) * dt)); applyPal(G.pal, L, scene); if (S.mode === 'end') { const a2 = (G.eyaw ?? G.cyaw) + Math.PI - .75, k = sm((S.endT - 1) / 3), d = U.uSun.value; d.lerp(v1.set(-Math.sin(a2) * .75, .6, -Math.cos(a2) * .75), k).normalize(); sun.intensity += 1.8 * k; hemi.intensity += .35 * k; sun.color.lerp(tc.set('#fff0dc'), k * .7); }
  scene.fog.near = 40 + G.cr * 26; scene.fog.far = 950 + G.cr * 40;
  if (G.frame % 1 === 0) { const e = G.cr * (S.mode === 'end' ? 12 : 15), sd = U.uSun.value; v1.set(S.x - Math.sin(G.cyaw) * e * .45, S.y, S.z - Math.cos(G.cyaw) * e * .45); const st = e * 2 / 1536; v1.x = Math.round(v1.x / st) * st; v1.z = Math.round(v1.z / st) * st; sun.target.position.copy(v1); sun.position.copy(v1).addScaledVector(v2.copy(sd).normalize(), e * 3); sun.target.updateMatrixWorld(); const c = sun.shadow.camera; if (Math.abs(c.right - e) > e * .001) { c.left = c.bottom = -e; c.right = c.top = e; c.near = e * .5; c.far = e * 6; c.updateProjectionMatrix(); sun.shadow.normalBias = e * .0022; } }
  // ゆきけむり
  const v = Math.hypot(S.vx, S.vz), rel = v / V(S.R), c = wc(), onR = isRoad(S.x, S.z);
  if (run && S.ground && rel > .3 && S.mode === 'play') {
    const f3 = S.act === 3, n = f3 ? 3 : S.turbo > 0 ? 2 : Math.random() < rel * .8 ? 1 : 0, bx = -S.vx / (v + .001), bz = -S.vz / (v + .001);
    for (let i = 0; i < n; i++) { const sd = Math.random() < .5 ? -1 : 1, w = (f3 ? sd * (.85 + Math.random() * .8) : rn(.7)) * S.R, out = f3 ? sd * v * (.10 + Math.random() * .16) : rn(v * .12); // なだれは 左右に まきあがる（玉を かくさない）
      puff(S.x + bx * S.R * .3 + bz * w, S.y - S.R * .8, S.z + bz * S.R * .3 - bx * w, S.vx * .3 + bz * out, v * (.08 + Math.random() * (f3 ? .22 : .16)), S.vz * .3 - bx * out, S.R * (f3 ? .42 : .3) * (onR && !f3 ? .6 : 1) * (.6 + Math.random()), .5 + Math.random() * .45, c[0], c[1], c[2], f3 ? .5 : .45, { gr: 1.5, dr: 1.4 }); }
  }
  if (gold > .1 && Math.random() < (S.turbo > 0 ? .9 : .4)) { const q = Math.random() * 6.28; puff(S.x + Math.cos(q) * S.R * 1.1, S.y + rn(S.R * .8), S.z + Math.sin(q) * S.R * 1.1, S.vx * .5, S.R * 2, S.vz * .5, S.R * .13, .6, 1, .75, .25, 1, { add: 1, gr: -.5 }); }
  updPuff(dt); updTrail(); uTr.value = S.mode === 'end' ? Math.max(0, 1 - S.endT) : S.act === 3 ? .6 : 1; uSc.value = G.cr * 17;
  // かけら・はへん
  let n = 0; for (const h of sim.chunks) { if (n >= CN) break; const k = h.age > 4.8 ? Math.max(.01, (6 - h.age) / 1.2) : 1; q1.setFromAxisAngle(ax.set(.6, .7, .2).normalize(), h.age * 5); m4.compose(v1.set(h.x, h.y, h.z), q1, v2.setScalar(h.r * k * (1 + .12 * Math.sin(U.uT.value * 9 + n)))); chM.setMatrixAt(n++, m4); } chM.count = n; chM.instanceMatrix.needsUpdate = true;
  n = 0; for (let i = deb.length - 1; i >= 0; i--) { const d = deb[i]; d.l -= dt; if (d.l <= 0) { deb.splice(i, 1); continue; } d.v.y -= 34 * dt; d.p.addScaledVector(d.v, dt); d.r += d.w * dt; m4.compose(d.p, q1.setFromAxisAngle(ax.set(.5, .6, .62), d.r), v2.set(d.s * 1.4, d.s * .3, d.s).multiplyScalar(Math.min(1, d.l * 2))); dbM.setMatrixAt(n, m4); dbM.setColorAt(n++, tc.setRGB(...d.c)); } dbM.count = n; if (n) { dbM.instanceMatrix.needsUpdate = true; dbM.instanceColor.needsUpdate = true; }
  ringT += dt; if (ringT < .7) { const u = ringT / .7; ring.visible = true; ring.position.set(S.x, S.y - S.R * .8, S.z); ring.scale.setScalar(S.R * (1.2 + (1 - (1 - u) ** 3) * 8)); ring.material.opacity = (1 - u) * .8; ring.material.color.set(ringC ? '#ffc43a' : '#ffffff'); } else ring.visible = false;
  const g = S.mode === 'play' && G.on ? sim.goal() : null; arrow.visible = !!g; if (g) { const an = Math.atan2(g.x - S.x, g.z - S.z), r = S.R * (2.1 + .18 * Math.sin(U.uT.value * 6)), x = S.x + Math.sin(an) * r, z = S.z + Math.cos(an) * r; arrow.position.set(x, H(x, z) + S.R * .28, z); arrow.scale.setScalar(S.R * .8); arrow.rotation.set(0, an + Math.PI, 0, 'YXZ'); const s2 = (H(x + Math.sin(an) * 2, z + Math.cos(an) * 2) - H(x, z)) / 2; arrow.rotation.x = Math.atan(s2); }
  { const c = S.crow; shade.visible = !!c; if (c) { shade.position.set(c.x, H(c.x, c.z) + S.R * .06 + .01, c.z); const k = (S.R * .62 + .22) * (c.dive ? .8 : 1), cr = sim.movers.find(o => o.type === 'crow'); shade.rotation.y = cr.ry; shade.scale.set(k * (.7 + .3 * Math.abs(Math.sin(S.t * 17))), 1, k); } }
  star.position.set(PEAK.x, PEAK.h + 15 + Math.sin(U.uT.value * 2), PEAK.z); star.rotation.y = U.uT.value * 1.3; star.scale.setScalar(8);
  if (S.mode === 'end') endSeq(dt);
  $('#wipe').style.opacity = S.mode === 'peak' ? Math.max(0, 1 - Math.abs(S.peakT - 1.9) / .45).toFixed(2) : 0;
  // もじ
  dispR += (S.R - dispR) * .25; if (G.frame % 3 === 0) { const f = fmt(dispR), k = f.join(''); if (k !== G.txt) { G.txt = k; $('#size').innerHTML = `${f[0]}<small>${f[1]}</small>`; } $('#gz').style.transform = `scaleX(${cl(S.gauge, 0, 1).toFixed(3)})`; $('#gauge').classList.toggle('full', S.gauge >= 1 || S.turbo > 0);
    if (S.act === 3) { const p = Math.round(S.bdHit / S.bdAll * 100); if (p !== G.p) { G.p = p; $('#pct b').textContent = p; } $('#tbar i').style.transform = `scaleX(${(S.left / CFG.final.time).toFixed(3)})`; const s = Math.ceil(S.left); if (S.mode === 'play' && s <= 5 && s !== G.lastSec && s > 0) { G.lastSec = s; AU.S.count(); const e = $('#cd'); e.textContent = s; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); } } }
  const show = inp.id !== null && G.on && S.mode === 'play'; stk.style.opacity = show ? 1 : 0; if (show) { stk.style.transform = `translate(${inp.x0}px,${inp.y0}px)`; knob.style.transform = `translate(${inp.x * RAD}px,${-inp.y * RAD}px)`; }
  AU.setRoll(S.R, run && S.mode !== 'peak' ? rel : 0, S.ground, G.ph * 2, onR); AU.tick(); if (draw) ren.render(scene, cam);
}
// おもい端末では じどうで かるくする
let last = 0, acc = 0, nf = 0, lowN = 0;
function loop(t) { requestAnimationFrame(loop); if (G.manual) return; const raw = (t - last) / 1000; last = t; if (raw <= 0 || raw > 1) return; if (!document.body.classList.contains('rot')) frame(Math.min(raw, 1 / 15)); acc += raw; if (++nf >= 70) { const m = acc / nf; acc = nf = 0; if (m > .023 && lowN < 6 && t > 4000) { lowN++; LOD.k *= 1.18; if (lowN === 3 && ren.shadowMap.enabled) sun.shadow.mapSize.set(768, 768), sun.shadow.map && (sun.shadow.map.dispose(), sun.shadow.map = null); else if (lowN === 6) { sun.castShadow = false; } else { dpr = Math.max(.8, dpr * .82); resize(); } } } }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (Q !== 'lo') location.search = '?q=lo'; });
prepItems(); resize(); $('#ver').textContent = 'v' + VERSION; G.look.set(S.x, S.y, S.z); AU.song('title'); frame(1 / 60); ren.compile(scene, cam); document.body.classList.add('ready'); requestAnimationFrame(loop);
// ===== テスト用 =====（movers は mv.u などの内部データで うごく。x,z を直接かえても もどる）
window.__game = { get state() { return S; }, get items() { return items; }, get sim() { return sim; }, cam, G, ren, get frames() { return G.frame; }, api: {
  start, reset, frame, manual(v) { G.manual = v; }, setBot(b) { bot = b; }, input(x, y) { bot = () => { sim.inp.x = x; sim.inp.y = y; }; }, tap() { sim.inp.tap = true; }, state: () => ({ ...S }),
  tick(n = 1, dt = 1 / 60, draw = false) { for (let i = 0; i < n; i++) frame(dt, draw && i === n - 1); }, draw() { ren.render(scene, cam); }, info: () => ({ ...ren.info.render }), setR(r) { S.R = S.camR = r; }, warp(x, z, a) { S.x = x; S.z = z; S.y = H(x, z) + S.R; if (a !== undefined) S.act = a; snapCam = true; }, end(p = 80) { S.left = 0; S.act = 3; }, snap() { snapCam = true; }, audio: () => AU.state() } };
