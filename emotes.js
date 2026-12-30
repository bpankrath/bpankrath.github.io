// EMOTES + EmoteWheel. Needs toon.js (TOON), skin.js (solidify) and sound.js (SOUND), all optional at load time.
// EMOTES.pose(rig, id, t, dt): t = seconds since this emote began. Call right after rig.reset(), before rig.tick().
//   Blends in over .15 s and (through rig.tick) back out again. Hides weapons and hand props while it runs; the next rig.reset() brings them back,
//   so nothing has to be cleaned up. EMOTES.clear(rig) does the same at once (podium, character swap).
// EMOTES.start(id, near): sound, near 0..1. Same id again = only a volume change. EMOTES.stop() fades out in .08 s.
// Weapons are found by size (children of the chest or a hand); obj.userData.weapon = true marks one explicitly.
(function(){
'use strict';
const T = window.TOON, S = Math.sin, C = Math.cos, PI = Math.PI, A = Math.abs, min = Math.min, max = Math.max;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const LIST = [
  { n: 'Prost', icon: '🍺', loop: true, len: 4 },
  { n: 'Schuhplattler', icon: '👞', loop: true, len: 3.44 },
  { n: 'Auslachen', icon: '🤣', loop: true, len: 2.4 },
  { n: 'Heulsuse', icon: '😭', loop: true, len: 2.4 },
  { n: 'Liegestütze', icon: '💪', loop: true, len: 4 },
  { n: 'Verbeugung', icon: '🎩', loop: false, len: 2.6 },
  { n: 'La Ola', icon: '🙌', loop: true, len: 1.6 },
  { n: 'Salto', icon: '🤸', loop: false, len: 2 },
  { n: 'Bierkasten', icon: '😎', loop: true, len: 4.8 },
  { n: 'Disco', icon: '🕺', loop: true, len: 4 },
  { n: 'Besen-Rock', icon: '🎸', loop: true, len: 3.2 },
  { n: 'Rudern', icon: '🚣', loop: true, len: 1.6 }
].map((e, id) => Object.assign({ id }, e));

// ---------- posing kit: every hand and foot is aimed at a point (two-bone IK), so short, fat and lanky mice all land it ----------
const DOWN = V(0, -1, 0), _a = V(), _b = V(), _c = V(), _d = V(), _n = V(), _p = V(), _e = V(), _f = V(), _q = Q(), _q2 = Q(), _m = new THREE.Matrix4(), _eu = new THREE.Euler();
// point in obj space -> body space, and back
function out(K, obj, v){ while (obj !== K.r.body) { obj.updateMatrix(); v.applyMatrix4(obj.matrix); obj = obj.parent; } return v; }
function into(K, obj, v){ if (obj === K.r.body) return v; into(K, obj.parent, v); obj.updateMatrix(); return v.applyMatrix4(_m.copy(obj.matrix).invert()); }
function ground(K, v){ const r = K.r; r.root.updateMatrix(); r.body.updateMatrix(); return v.applyMatrix4(_m.copy(r.root.matrix).invert()).applyMatrix4(_m.copy(r.body.matrix).invert()); }
function turn(K, obj, q){ _q2.identity(); for (let o = obj.parent; o !== K.r.body; o = o.parent) _q2.premultiply(o.quaternion); obj.quaternion.copy(_q2.invert().multiply(q)); }
function limb(j1, j2, la, lb, tg, px, py, pz, stretch){
  _d.copy(tg).sub(j1.position); let d = _d.length(), k = 1; const mx = (la + lb) * .995, mn = A(la - lb) + .02;
  if (d > mx) { k = min(stretch, d / mx); _d.multiplyScalar(mx / d); d = mx; } if (d < mn) { _d.multiplyScalar(mn / (d || 1)); d = mn; }
  j1.scale.setScalar(k); _n.copy(_d).multiplyScalar(1 / d); const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(max(0, la * la - x * x));
  _p.set(px, py, pz); _p.addScaledVector(_n, -_p.dot(_n)); if (_p.lengthSq() < 1e-6) _p.set(1, 0, 0); _p.normalize();
  _e.copy(_n).multiplyScalar(x).addScaledVector(_p, h); _f.copy(_e).normalize(); j1.quaternion.setFromUnitVectors(DOWN, _f);
  _f.copy(_d).sub(_e).normalize().applyQuaternion(_q.copy(j1.quaternion).invert()); j2.quaternion.setFromUnitVectors(DOWN, _f); return k;
}
const arm = (K, s) => s > 0 ? K.r.armL : K.r.armR, leg = (K, s) => s > 0 ? K.r.legL : K.r.legR;
// s = 1 left, -1 right; x counts outwards. hand: target in chest space, handB: in body space. pole = where the elbow points (outwards, up, forward)
function hand(K, s, x, y, z, pole){ return handV(K, s, _a.set(s * x, y, z), pole); }
function handB(K, s, v, pole){ return handV(K, s, into(K, K.r.chest, v), pole); }
function handV(K, s, v, pole){ const h = K.hp[s > 0 ? 0 : 1], q = h.p, st = 11 * K.dt, d = _n.copy(v).sub(q).length(); if (K.age > 0 && d > st && st) q.addScaledVector(_n, st / d); else q.copy(v); v = q;   // hands travel at most 11 units/s, so a change of gesture is a quick move and not a jump
  const a = arm(K, s), w = pole || [1, -.5, -.6], p = h.w; for (let i = 0; i < 3; i++) p[i] += (w[i] - p[i]) * (K.age > 0 ? min(1, K.dt * 22) : 1); const k = limb(a.sh, a.el, K.la, K.lb, v, s * p[0], p[1], p[2], 1.4); a.hand.quaternion.identity(); a.hand.scale.setScalar(1 / k); }
function grip(K, s, x, y, z){ turn(K, arm(K, s).hand, _q.setFromEuler(_eu.set(x, y || 0, z || 0, 'YXZ'))); }
// ankle target in body space (floor = .02), pitch + = toes down
function foot(K, s, x, y, z, pitch, yaw, kx, kz){ return footV(K, s, _a.set(s * x, y, z), pitch, yaw, kx, kz); }
function footV(K, s, v, pitch, yaw, kx, kz){ const l = leg(K, s); limb(l.hip, l.knee, K.lt, K.ls, into(K, K.r.hips, v), s * (kx === undefined ? .25 : kx), .1, kz === undefined ? 1 : kz, 1.12); turn(K, l.foot, _q.setFromEuler(_eu.set(pitch || 0, s * (yaw === undefined ? .2 : yaw), 0, 'YXZ'))); }
const stand = (K, w, z) => { foot(K, 1, w, .02, z || 0); foot(K, -1, w, .02, z || 0); };
const onHip = (K, s) => handB(K, s, _a.set(s * (K.side(.12) + .05), K.r.hips.position.y + .1, .06), [1, .1, -.7]);
const face = (K, m, o, br, li, lid) => { const r = K.r; r.mouth(m, o); r.brows(br || 0, li || 0); lid = lid || 0;
  if (lid > .7) { r.lids(0); for (const e of [r.eyeL, r.eyeR]) { const w = K.hr * .3; e.g.scale.set(1, .16, 1); e.pupil.position.set(0, 0, 0); e.pupil.scale.set(w, w * 1.4, w * .72); if (e.pupil.children[0]) e.pupil.children[0].visible = false; } } else r.lids(lid < .28 ? 0 : lid);   // squeezed shut = one ink line
  if (m === 'open' || m === 'o') { if (K.grin === undefined) K.grin = r.head.children.find(g => g.isGroup && g !== r.mouthG && g.children[0] && g.children[0].geometry && g.children[0].geometry.type === 'TorusGeometry' && !g.children[0].material.isMeshToonMaterial) || null; if (K.grin && K.grin.visible) { K.grin.visible = false; K.hid.push(K.grin); } } };

function measure(r){
  const F = new Float32Array(14), X = new Float32Array(14), v = V(), skip = new Set([r.neck, r.armL.sh, r.armR.sh, r.legL.hip, r.legR.hip]), ch = r.chest;
  ch.children.forEach(c => { if (isGear(r, c)) skip.add(c); });
  (function walk(o){ if (skip.has(o) || r.tail[0] && o === r.tail[0].parent) return; if (o.isMesh && !o.userData.isOutline && o.visible) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i); for (let q = o; q !== r.hips; q = q.parent) { if (!i) q.updateMatrix(); v.applyMatrix4(q.matrix); } const b = Math.round(v.y * 10) + 3; if (b < 0 || b > 13) continue; if (A(v.x) < .2 && v.z > F[b]) F[b] = v.z; if (A(v.z) < .16 && A(v.x) > X[b]) X[b] = A(v.x); } } o.children.forEach(walk); })(r.hips);
  const at = B => y => { const i = clamp(Math.round(y * 10) + 3, 0, 13); return max(B[i], (B[max(0, i - 1)] + B[min(13, i + 1)]) / 2); };
  return { front: at(F), side: at(X) };
}
function isGear(r, c){
  if (c.userData.weapon) return true; if (c === r.neck || c === r.armL.sh || c === r.armR.sh || !c.isGroup) return false; if (c.userData.gear !== undefined) return c.userData.gear;
  let g = false; const v = V(), par = c.parent; c.traverse(o => { if (g || !o.isMesh || o.userData.isOutline) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count && !g; i += 3) { v.fromBufferAttribute(p, i); for (let q = o; q && q !== par; q = q.parent) { if (!i) q.updateMatrix(); v.applyMatrix4(q.matrix); } if (v.z > .75 || A(v.x) > .55) g = true; } });
  return c.userData.gear = g;
}
const kits = new WeakMap(), SN = ['root', 'hips', 'spine', 'chest', 'neck', 'head'];
function kit(r){
  let K = kits.get(r); if (K) return K; const o = r.opts;
  K = { r, L: r.hips.position.y, hr: o.headR || .4, la: -r.armL.el.position.y, lb: -r.armL.hand.position.y + .05, lt: -r.legL.knee.position.y, ls: -r.legL.foot.position.y, sc: r.body.scale.x, w: r.legL.hip.position.x, hp: [0, 1].map(() => ({ p: V(), w: [1, 0, 0] })), dt: 0, props: {}, hid: [], on: false, age: 0, id: -1, back: 0 };
  Object.assign(K, measure(r)); K.sx = r.armL.sh.position.x; K.sh = r.spine.position.y + r.chest.position.y;   // shoulder height above the hips
  K.reach = K.la + K.lb; K.fat = max(K.front(.1), K.front(.2), K.front(.3), .2);
  K.j = SN.map(n => r[n]); for (const a of [r.armL, r.armR]) K.j.push(a.sh, a.el, a.hand); for (const l of [r.legL, r.legR]) K.j.push(l.hip, l.knee, l.foot);
  K.q0 = K.j.map(Q); K.p0 = [V(), V()]; K.q1 = K.j.map(Q);
  const reset = r.reset, tick = r.tick;
  // keep the last shown pose as the start of a blend, then put everything an emote changed back
  r.reset = function(){ K.was = K.on; K.j.forEach((j, i) => K.q0[i].copy(j.quaternion)); K.p0[0].copy(r.root.position); K.p0[1].copy(r.hips.position); tidy(K); reset(); };
  r.tick = function(t, seed){ if (K.was && !K.on) { K.back = .14; K.t0 = t; K.was = false; K.j.forEach((j, i) => K.q1[i].copy(K.q0[i])); K.p1 = K.p0.map(v => v.clone()); } if (K.on) K.back = 0; if (K.back) { const k = (t - K.t0) / K.back; if (k >= 1 || k < 0) K.back = 0; else blend(K, K.q1, K.p1, k * k * (3 - 2 * k)); } tick(t, seed); };
  for (const j of K.j) K.q0[K.j.indexOf(j)].copy(j.quaternion); K.p0[0].copy(r.root.position); K.p0[1].copy(r.hips.position);
  kits.set(r, K); return K;
}
function blend(K, q, p, k){ K.j.forEach((j, i) => { _q.copy(q[i]).slerp(j.quaternion, k); j.quaternion.copy(_q); }); const r = K.r; r.root.position.lerpVectors(p[0], r.root.position, k); r.hips.position.lerpVectors(p[1], r.hips.position, k); }
function tidy(K){ K.on = false; for (const n in K.props) K.props[n].visible = false; for (const o of K.hid) o.visible = true; K.hid.length = 0; const r = K.r; for (const e of [r.eyeL, r.eyeR]) { e.pupil.scale.set(K.hr * .12, K.hr * .17, K.hr * .07); e.pupil.position.z = K.hr * .12; if (e.pupil.children[0]) e.pupil.children[0].visible = true; } for (const a of [r.armL, r.armR]) { a.sh.scale.setScalar(1); a.hand.scale.setScalar(1); } r.legL.hip.scale.setScalar(1); r.legR.hip.scale.setScalar(1); }

// ---------- props: geometry built once for everybody, two draw calls each ----------
const built = {};
const BUILD = {
  mug(g){ const gl = T.mat(0xffc21f), w = T.mat(0xffffff), d = T.mat(0xd98a10); T.mesh(new THREE.CylinderGeometry(.115, .125, .26, 14), gl, g, [0, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; T.mesh(new THREE.BoxGeometry(.02, .18, .02), d, g, [S(a) * .118, -.01, C(a) * .118], null, [0, a, 0]).userData.noOutline = true; } for (const [x, y, z, r] of [[0, .14, 0, .115], [.07, .16, .05, .06], [-.06, .17, .04, .065], [0, .17, -.07, .06], [-.09, .1, .09, .035]]) T.ball(w, g, [x, y, z], [r, r * .62, r]); T.mesh(new THREE.TorusGeometry(.085, .024, 7, 14, PI), gl, g, [-.115, 0, 0], null, [0, 0, PI / 2]); },
  bottle(g){ const b = T.mat(0x7a4214), l = T.mat(0xfff3d6), k = T.mat(0xffd21f); T.mesh(new THREE.CylinderGeometry(.06, .06, .2, 12), b, g, [0, 0, 0]); T.mesh(new THREE.CylinderGeometry(.026, .06, .08, 12), b, g, [0, .14, 0]); T.mesh(new THREE.CylinderGeometry(.026, .026, .1, 10), b, g, [0, .22, 0]); T.mesh(new THREE.CylinderGeometry(.064, .064, .09, 12), l, g, [0, -.01, 0]).userData.noOutline = true; T.mesh(new THREE.CylinderGeometry(.034, .034, .025, 10), k, g, [0, .27, 0]); },
  crate(g){ const y = T.mat(0xffd21f), d = T.mat(0xd99a10), k = T.mat(0x2a2030), b = T.mat(0x7a4214), c = T.mat(0xe8e8f0); T.box(.72, .3, .5, y, g, [0, .15, 0], null, .03); T.box(.76, .06, .54, y, g, [0, .3, 0], null, .025); for (const z of [-.252, .252]) { T.box(.3, .08, .02, k, g, [0, .2, z], null, .008); T.box(.6, .05, .02, d, g, [0, .07, z], null, .008); } for (const x of [-.362, .362]) T.box(.02, .08, .2, k, g, [x, .2, 0], null, .008); for (const x of [-.27, .27]) for (const z of [-.17, .17]) { T.mesh(new THREE.CylinderGeometry(.028, .04, .1, 9), b, g, [x, .36, z]); T.mesh(new THREE.CylinderGeometry(.035, .035, .025, 9), c, g, [x, .415, z]); } },
  broom(g){ const w = T.mat(0xc98a4a), r = T.mat(0xe23b3b), y = T.mat(0xffd45a), d = T.mat(0xd9a02a); T.mesh(new THREE.CylinderGeometry(.022, .022, 1.05, 8), w, g, [0, .38, 0]); T.box(.3, .1, .1, r, g, [0, -.16, 0], null, .03); T.mesh(new THREE.CylinderGeometry(.15, .21, .24, 12), y, g, [0, -.32, 0], [1, 1, .42]); for (const x of [-.09, 0, .09]) T.box(.012, .2, .012, d, g, [x, -.33, .078], [.05, 0, x * .5], .004).userData.noOutline = true; }
};
function model(n){ if (!built[n]) { const g = new THREE.Group(); BUILD[n](g); built[n] = window.solidify ? window.solidify(g) : T.outline(g); } return built[n].clone(); }
function prop(K, name, parent, make){ let p = K.props[name]; if (!p) { p = K.props[name] = new THREE.Group(); p.userData.emote = true; p.add(make ? make() : model(name)); parent.add(p); } p.visible = true; return p; }
let tearG, tearM, haT; const _i = new THREE.Matrix4(), _s = V(), _q0 = Q();
function tears(K){
  const p = prop(K, 'tears', K.r.body, () => { tearG = tearG || new THREE.SphereGeometry(1, 8, 6); tearM = tearM || new THREE.MeshBasicMaterial({ color: 0x52c4ff }); const m = new THREE.InstancedMesh(tearG, tearM, 34); m.frustumCulled = false; return m; }).children[0], e = K.eye = K.eye || [V(), V()];
  for (let s = 0; s < 2; s++) out(K, K.r.head, e[s].set((s ? -1 : 1) * K.hr * .55, K.hr * .16, K.hr * .92));
  for (let i = 0; i < 34; i++) { const s = i % 2 ? -1 : 1, u = (K.t * 1.45 + i / 34 + (i % 3) * .07) % 1, o = e[i % 2], w = .55 + (i % 3) * .13, x = u * .85, y = o.y + 1.5 * x - 3.6 * x * x, r = y < .02 ? 0 : .058 * (1 - u * .4); _i.compose(_b.set(o.x + s * w * x, y, o.z + (.3 + (i % 4) * .1) * x), _q0, _s.set(r, r * 1.35, r)); p.setMatrixAt(i, _i); }
  p.instanceMatrix.needsUpdate = true;
}
function has(K, s, fs){ // "HA!" flying off
  const g = prop(K, 'ha', K.r.body, () => { haT = haT || T.tex(128, 96, c => { c.font = '64px Bangers,"Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#1a1420'; c.strokeText('HA!', 64, 50); c.fillStyle = '#ffe21f'; c.fillText('HA!', 64, 50); }); const q = new THREE.Group(); for (let i = 0; i < 4; i++) T.sprite(haT, .5, .38, q); return q; }).children[0];
  out(K, K.r.head, _b.set(0, 0, 0)); g.children.forEach((h, i) => { const u = (K.t * fs + [0, .25, .5, .75][i]) % 1, d = i % 2 ? -1 : 1, z = .14 + .24 * min(1, u * 5); h.position.set(_b.x + d * (K.hr + .28 + u * .3), _b.y + u * .8, _b.z + .2); h.scale.set(z * 1.3, z, 1); h.material.opacity = u > .75 ? (1 - u) * 4 : 1; h.material.rotation = -d * .25; });
}
// mug or bottle in a fist: prop upright when pitch = 0, tilt towards the face with a negative pitch
const FIST = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0));
function hold(K, s, p, dx, dy, dz, pitch, yaw, roll){ const h = arm(K, s).hand; turn(K, h, _q.setFromEuler(_eu.set(pitch, yaw || 0, roll || 0, 'YXZ')).multiply(FIST)); p.quaternion.copy(FIST).invert(); p.position.set(dx, dy, dz).applyQuaternion(p.quaternion); p.position.y -= .04; }

// ---------- the twelve ----------
const POSE = [
  // 0 Prost: up with the mug, drink it dry, "aaah"
  function(K, t){ const r = K.r, u = t % 4, up = ss(0, .22, u) * (1 - ss(1.2, 1.5, u)), dr = ss(1.25, 1.6, u) * (1 - ss(2.95, 3.2, u)), ah = ss(3.05, 3.25, u) * (1 - ss(3.75, 4, u)), g = dr * S(u * 15), sw = S(u * PI * 2 / .667);
    r.hips.position.y = K.L - .035 - .02 * A(sw) * (1 - dr); r.hips.position.x = .03 * sw * (1 - dr); r.hips.position.z = .05 * dr; r.spine.rotation.set(-.24 * dr - .1 * up + .14 * ah, .12 * up, .05 * sw * (1 - dr)); r.head.rotation.set(-.42 * dr - .12 * up + .03 * g, -.16 * up, .08 * sw * (1 - dr)); stand(K, K.w + .1);
    // mug: shoulder height -> high -> mouth (follows the head)
    const m = _b.set(-.21, -K.hr * .5 - .13, K.hr * 1.17 + .13); into(K, r.chest, out(K, r.head, m));
    const lo = [K.sx + .2, .02, K.front(.3) + .16], hi = [K.hr * .95 + .2, .48 + .05 * sw, .3]; let x = mix(lo[0], hi[0], up), y = mix(lo[1], hi[1], up), z = mix(lo[2], hi[2], up); x = mix(x, -m.x, dr); y = mix(y, m.y, dr); z = mix(z, m.z, dr);
    hand(K, -1, x, y, z, [1, -.8, -.2]); hold(K, -1, prop(K, 'mug', r.armR.hand), .2, .02, 0, (-.3 - .75 * ss(1.6, 2.9, u)) * dr, 0, .12 * sw * up);
    if (ah > .02) { handB(K, 1, _a.set(.1 + .05 * S(u * 22), r.hips.position.y + .26, K.front(.26) + .07), [1, -.3, .2]); grip(K, 1, 0, 0, -1.2); } else if (dr > .3) onHip(K, 1); else { hand(K, 1, K.hr * .95 + .16, .22 + .1 * A(sw), .22, [1, -.8, 0]); grip(K, 1, PI, 0, .2); }
    face(K, dr > .5 ? 'o' : ah > .3 ? 'open' : 'open', ah > .3 ? .9 : .6 + .3 * A(sw), ah > .3 ? .3 : .1, .05, dr > .4 || ah > .3 ? .9 : 0); },
  // 1 Schuhplattler: a slap on every beat, a jump at the end
  function(K, t){ const r = K.r, B = .43, b = t / B, i = Math.round(b), d = b - i, e = Math.pow(max(0, C(PI * d)), .8), n = ((i % 8) + 8) % 8, hop = 1 - e, wide = max(K.w, K.fat * .5);
    const s = [-1, 1, -1, 1, -1, 1, 1, 1][n];                      // the leg that goes up
    r.root.position.y = n === 7 ? .3 * e : .05 * e; r.hips.position.y = K.L - .05 - .03 * hop; r.hips.position.x = -s * .05 * e * (n < 6 ? 1 : 0); r.head.rotation.z = s * .12 * e; face(K, 'open', n > 5 ? 1 : .35 + .3 * e, .12, .04 + .04 * e);
    if (n < 2) { r.spine.rotation.set(.3 * e, 0, -s * .1 * e); foot(K, -s, K.w + .03, .02, 0); foot(K, s, wide + .06, .02 + .24 * e, .05 + .2 * e, .3 * e); out(K, leg(K, s).knee, _b.set(0, .02, 0)); _b.x += s * .03; _b.y += .1; _b.z += .06; slap(K, s, e, _b); }
    else if (n < 4) { r.spine.rotation.set(.3 * e, s * .3 * e, -s * .12 * e); foot(K, -s, K.w + .03, .02, 0); foot(K, s, wide * .9, .02 + .3 * e, .05 + .26 * e, -.5 * e, -.6, 1.2); out(K, leg(K, s).foot, _b.set(0, 0, .08)); _b.x -= s * .1; _b.y += .07; slap(K, -s, e, _b); }
    else if (n < 6) { r.spine.rotation.set(.12 * e, -s * .35 * e, s * .22 * e); foot(K, -s, K.w + .03, .02, 0); foot(K, s, wide + .02 + .17 * e, .02 + .26 * e, -.24 * e, .8 * e, .5, .8, .8); out(K, leg(K, s).foot, _b.set(0, 0, 0)); _b.x += s * .1; _b.y += .07; slap(K, s, e, _b); }
    else if (n === 6) { stand(K, K.w + .1); const z = max(.3, K.front(.4) + .1); for (const q of [1, -1]) { hand(K, q, mix(K.sx + .28, .07, e), -.02, z, [1, -.3, -.2]); grip(K, q, -1.2, q * -.2, q * .5); } }
    else { for (const q of [1, -1]) { foot(K, q, wide + .14 * e, .02, -.08 * e, .5 * e, .5, 1.2); hand(K, q, K.hr + .2, .38 * e + .1, .05, [1, .1, -.3]); grip(K, q, PI, 0, q * .3); } } },
  // 2 Auslachen: points at you, holds the belly, doubles over
  function(K, t){ const r = K.r, u = t % 2.4, dn = ss(1.25, 1.5, u) * (1 - ss(2.1, 2.4, u)), l = S(t * PI * 10), a = A(S(t * PI * 5));
    r.hips.position.y = K.L - .05 - .04 * dn - .015 * a; r.hips.position.z = -.12 * dn; r.root.position.y = .02 * a; r.spine.rotation.set(mix(-.16, .5, dn) + .05 * l, .1 * (1 - dn), .05 * S(t * 5)); r.head.rotation.set(mix(-.24, .05, dn) + .07 * l, 0, .13 * S(t * PI * 2 / 1.2)); foot(K, 1, K.w + .1, .02, .04); foot(K, -1, K.w + .1, .02, -.05);
    const y = r.hips.position.y + .22; into(K, r.chest, out(K, r.hips, _b.set(.05, .24, K.front(.24) + .07))); hand(K, 1, _b.x + .03 * l * .4, _b.y, _b.z, [1, -.2, .1]); grip(K, 1, 0, 0, -1.3);
    if (dn > .5) { out(K, r.legR.knee, _b.set(-.02, .02, .02)); _b.y += .12 + .1 * max(0, S(t * PI * 5)); _b.z += .06; handB(K, -1, _b, [1, .2, -.4]); grip(K, -1, -.6); }
    else { hand(K, -1, K.sx - .02, .06 + .02 * l, K.sx * .1 + K.reach * 1.12, [1, -.6, 0]); grip(K, -1, -PI / 2); const h = prop(K, 'finger', r.armR.hand, () => { const g = new THREE.Group(); T.capsule(.03, .1, r.mats.glove, g, [0, -.2, .01]); return T.outline(g); }); h.position.set(0, 0, 0); }
    face(K, 'open', .45 + .55 * a, .35, .06, .92); has(K, 1, .9); },
  // 3 Heulsuse: fists in the eyes, fountains, stamping
  function(K, t){ const r = K.r, st = S(t * PI * 2 / .6), a = max(0, st), b = max(0, -st), w = t % 2.4, wail = ss(.1, .4, w) * (1 - ss(1.6, 2, w)), j = S(t * 34) * .012;
    r.hips.position.y = K.L - .03; r.hips.position.x = -.035 * st; r.spine.rotation.set(-.1 * wail + .1, 0, .06 * st); r.head.rotation.set(-.2 * wail + .06, .08 * S(t * 7), .1 * st); r.root.position.x = j * wail; foot(K, 1, K.w + .05, .02 + .15 * a, .04 + .08 * a); foot(K, -1, K.w + .05, .02 + .15 * b, .04 + .08 * b);
    for (const s of [1, -1]) { const q = t * 13 + (s > 0 ? 0 : 1); into(K, r.chest, out(K, r.head, _b.set(s * K.hr * .47 + .022 * C(q), K.hr * .1 + .022 * S(q), K.hr * 1.02 + .05))); hand(K, s, s * _b.x, _b.y, _b.z, [1, -.35, .1]); grip(K, s, PI, 0, s * -.5); }
    face(K, 'open', .35 + .65 * wail, .75, .05, .55); r.earL.rotation.z = -.9; r.earR.rotation.z = .9; tears(K); },
  // 4 Liegestütze: three clean ones, the fourth with a clap
  function(K, t){ const r = K.r, u = t % 4, n = Math.floor(u), p = u - n, c = n === 3, dn = c ? 1 - ss(.32, .5, p) + ss(.8, 1, p) * .55 : .5 + .5 * C(p * PI * 2), hop = c ? max(0, S(clamp((p - .46) / .36, 0, 1) * PI)) : 0;
    const bz = max(K.front(.1), K.front(.2), K.front(.3)), lo = bz + .04, hi = max(lo + .13, min(K.reach * .98, lo + .24)), h = mix(hi, lo, clamp(dn, 0, 1)) + hop * .2, th = PI / 2 - .1 - (.12 * (1 - dn)), len = K.L + K.sh * .5;
    r.root.rotation.x = th; r.root.position.set(0, (h - len * C(th)) * K.sc, -len * S(th) * K.sc * .95); r.hips.position.y = K.L; r.neck.rotation.x = -.75; r.head.rotation.x = -.35 + .1 * dn; r.head.rotation.z = .05 * S(t * 40) * (1 - dn);
    for (const s of [1, -1]) { const cx = c ? ss(.42, .56, p) * (1 - ss(.68, .8, p)) : 0, gx = max(K.side(K.sh - .1), K.sx) + .1; out(K, r.chest, _c.set(0, 0, 0)); _c.applyMatrix4(r.body.matrix).applyMatrix4((r.root.updateMatrix(), r.root.matrix));
      _b.set(s * mix(gx, .06, cx) * K.sc, mix(.09 * K.sc, max(.12, h - bz - .14) * K.sc, cx), _c.z + .02); handB(K, s, ground(K, _b), [1, .1, -.5]); arm(K, s).hand.rotation.set(0, 0, 0);
      _b.set(s * (K.w + .03) * K.sc, .12 * K.sc, _c.z - (K.sh + (K.lt + K.ls) * .97) * K.sc); footV(K, s, ground(K, _b), .25, 0, .1, .4); }
    face(K, dn < .5 || hop ? 'open' : 'flat', .3 + hop * .7, -.4, 0, dn > .7 ? .75 : 0); },
  // 5 Verbeugung: big sweep, one leg back, deep bow
  function(K, t){ const r = K.r, a = ss(.1, .7, t), b = ss(.55, .95, t) * (1 - ss(1.75, 2.2, t)), fl = S(clamp(t / .75, 0, 1) * PI), end = ss(2, 2.35, t);
    r.hips.position.y = K.L - .03 - .07 * b; r.hips.position.z = -.1 * b; r.spine.rotation.set(.85 * b - .12 * fl, .1 * a * (1 - end), 0); r.neck.rotation.x = .2 * b; r.head.rotation.set(-.1 * fl - .1 * end, 0, .08 * end); foot(K, 1, K.w + .02, .02, .1 * a * (1 - end)); foot(K, -1, K.w + .04 + .05 * a * (1 - end), .02 + .03 * a * (1 - end), -.16 * a * (1 - end), .35 * a * (1 - end), .7 * a);
    const x0 = K.sx + .08, bz = max(K.front(.35), K.front(.25)) + .08; // right hand: out and up, then to the tummy; left hand: thrown out behind
    const out1 = ss(0, .3, t), inn = ss(.42, .75, t); hand(K, -1, mix(mix(x0, K.hr + .28, out1), -.02, inn * (1 - end)) + .1 * end, mix(mix(-.3, .32, out1), -.16, inn * (1 - end)), mix(mix(.1, .22, out1), bz, inn * (1 - end)), [1, -.4, -.1]); if (inn > .4 && end < .5) grip(K, -1, 0, 0, 1.3); else grip(K, -1, PI, 0, -.5);
    hand(K, 1, mix(x0, K.sx + .33, a), mix(-.4, mix(.18, .3, end), a), mix(.05, -.2 + .4 * end, a), [1, .2, -.5]); grip(K, 1, PI * .6 * a, 0, .7 * a);
    face(K, end > .3 ? 'open' : 'smile', .8, .1, .05 * end, b > .6 ? .9 : 0); },
  // 6 La Ola: low rumble, then everybody up
  function(K, t){ const r = K.r, u = t % 1.6, lo = ss(0, .3, u) * (1 - ss(.66, .84, u)), up = ss(.68, .86, u) * (1 - ss(1.3, 1.6, u)), j = max(0, S(clamp((u - .72) / .5, 0, 1) * PI)), sh = S(u * 46) * lo;
    r.root.position.y = .42 * j * K.sc; r.hips.position.y = K.L - .04 - min(.16, K.L * .32) * lo; r.hips.position.z = -.08 * lo; r.spine.rotation.set(.5 * lo - .18 * up, 0, .03 * sh); r.head.rotation.set(-.4 * lo - .25 * up, 0, 0);
    for (const s of [1, -1]) { foot(K, s, K.w + .1, .02, -.03 * j, .6 * j, .3); const f = K.front(.2) + .1; hand(K, s, mix(mix(K.sx + .12, .3, lo), K.hr + .16, up), mix(mix(-.35, -.42 + .05 * S(u * 46 + s), lo), K.reach * .86, up), mix(mix(.1, f, lo), .05, up), up > .3 ? [1, -.2, .1] : [1, .1, -.5]); if (up > .3) grip(K, s, PI, 0, s * .25 + .3 * S(u * 30) * up); else grip(K, s, -.9 * lo); }
    face(K, up > .3 ? 'open' : 'o', 1, up > .3 ? .15 : -.1, .08 * up); r.eyeScale(1 + .15 * up); },
  // 7 Salto: backflip with a landing
  function(K, t){ const r = K.r, cr = ss(0, .26, t) * (1 - ss(.32, .42, t)), f = clamp((t - .36) / .72, 0, 1), air = f > 0 && f < 1, tk = ss(.08, .28, f) * (1 - ss(.72, .95, f)), la = ss(1.06, 1.12, t) * (1 - ss(1.2, 1.42, t)), ta = ss(1.24, 1.42, t), th = -PI * 2 * mix(f, ss(0, 1, f), .6), cy = (K.L + K.sh * .45) * K.sc;
    r.root.rotation.x = air ? th : 0; const y = air ? 4 * f * (1 - f) * 1.15 : 0; r.root.position.set(0, y + (air ? cy - cy * C(th) : 0), air ? -cy * S(th) : 0);
    r.hips.position.y = K.L - .03 - min(.17, K.L * .34) * max(cr, la); r.hips.position.z = -.08 * max(cr, la); r.spine.rotation.x = .5 * max(cr, la) + .35 * tk - .12 * ta; r.head.rotation.x = -.3 * cr + .15 * tk - .15 * ta;
    for (const s of [1, -1]) { if (air) foot(K, s, mix(K.w + .03, max(K.w, K.fat * .45), tk), r.hips.position.y - .04 - mix((K.lt + K.ls) * .97, .16, tk), mix(0, K.fat * .4 + .12, tk), .5, .1, .4); else foot(K, s, K.w + .06 + .05 * ta, .02, 0);
      const z = K.front(.1) + .1; if (tk > .05) hand(K, s, mix(K.hr + .15, max(.2, K.fat * .5 + .04), tk), mix(.3, -.36, tk), mix(.1, z, tk), [1, 0, -.3]); else if (cr > .01) hand(K, s, K.sx + .16, -.36, -.22 * cr, [1, .3, -.6]); else { hand(K, s, mix(K.sx + .26, K.hr + .22, ta), mix(.02, .34, ta) + (air ? .3 : 0), .08, [1, -.2, -.2]); grip(K, s, PI, 0, s * .4); } }
    face(K, ta > .2 ? 'open' : 'o', 1, ta > .2 ? .15 : -.3, .05, tk > .5 ? .8 : 0); if (ta) r.root.position.y = .02 * A(S(t * 14)); },
  // 8 Bierkasten: sits on the crate, swings the legs, has a sip
  function(K, t){ const r = K.r, u = t % 4.8, dr = ss(2.3, 2.65, u) * (1 - ss(3.7, 4, u)), b = S(t * PI * 2 / 1.2), top = .33, cr = prop(K, 'crate', r.body); cr.position.set(0, 0, -.08); cr.scale.set(max(1, K.side(0) / .33), 1, 1);
    r.hips.position.set(0, top + .15, -.05); r.spine.rotation.set(-.14 - .1 * dr, .06 * b * (1 - dr), .05 * b); r.head.rotation.set(-.3 * dr + .08 * A(b) * (1 - dr), .25 * S(t * PI * 2 / 4.8) * (1 - dr), .08 * b);
    for (const s of [1, -1]) { const l = K.lt + K.ls, z = min(.3 + l * .55, .72), q = s * S(t * PI * 2 / 2.4), dy = top + .11 - l * .8; if (dy > .06) foot(K, s, K.w + .06, dy, .16 + l * .45 + .1 * q, -.2 - .3 * q, .25, .15); else foot(K, s, K.w + .08, .02 + .03 * max(0, q), z, -.1 * max(0, q), .25, .3); }
    into(K, r.chest, out(K, r.head, _b.set(-.09, -K.hr * .5 - .24, K.hr * 1.17 + .12))); const rx = K.sx + .12, ry = -.2 + .03 * b, rz = K.front(.25) + .14;
    hand(K, -1, mix(rx, -_b.x, dr), mix(ry, _b.y, dr), mix(rz, _b.z, dr), [1, -.6, -.2]); hold(K, -1, prop(K, 'bottle', r.armR.hand), .05, .02, .02, -.75 * dr, .5 * dr, 0);
    into(K, r.chest, out(K, r.hips, _b.set(K.side(0) + .09, -.02, -.16))); hand(K, 1, _b.x, _b.y, _b.z, [1, .1, -.8]);
    face(K, dr > .6 ? 'o' : u > 4 && u < 4.6 ? 'open' : 'smirk', .7, -.05, .03, dr > .5 ? .9 : .42); },
  // 9 Disco: point up, point down, roll the arms
  function(K, t){ const r = K.r, u = t % 4, b = t * PI * 2, h = A(S(b)), s2 = S(b / 2), roll = u >= 2 ? 1 : 0, sd = u < 1 ? 1 : -1, z = max(K.front(.35), K.front(.45), .22) + .13;
    r.root.position.y = .035 * h; r.hips.position.y = K.L - .05 - .03 * (1 - h);
    if (!roll) { const w = u % 1, up = ss(0, .14, w % .5) , hi = w < .5, k = (hi ? up : 1 - up) * 2 - 1; r.hips.position.x = sd * .08 * k; r.hips.rotation.y = -sd * .22 * k; r.spine.rotation.set(0, 0, -sd * .14 * k); r.head.rotation.set(-.05 - .15 * k, sd * .33 * k, 0); foot(K, sd, K.w + .16, .02, .04, hi ? 0 : .5); foot(K, -sd, K.w + .1, .02, 0, hi ? .5 : 0);
      if (hi) { hand(K, sd, mix(.2, K.hr + .3, up), mix(-.1, .5, up), .12, [1, -.2, 0]); grip(K, sd, PI, 0, sd * .5); } else { hand(K, sd, mix(K.sx + .2, .02, up), mix(.2, -.26, up), z, [1, .4, 0]); grip(K, sd, -.5, 0, -sd * .8); } onHip(K, -sd); point(K, sd); }
    else { r.hips.position.x = .07 * s2; r.hips.rotation.y = .25 * s2; r.spine.rotation.set(.1, -.25 * s2, -.08 * s2); r.head.rotation.set(0, .3 * s2, .12 * s2); foot(K, 1, K.w + .1, .02, 0, .5 * max(0, -s2)); foot(K, -1, K.w + .1, .02, 0, .5 * max(0, s2)); const q = t * PI * 4; for (const s of [1, -1]) { hand(K, s, .1, -.1 + .12 * S(q + (s > 0 ? 0 : PI)), z + .1 + .1 * C(q + (s > 0 ? 0 : PI)), [1, -.1, .1]); grip(K, s, 0, 0, -s * PI / 2); } }
    face(K, u % 2 < 1.5 ? 'open' : 'smile', .5 + .3 * h, -.12, .05, roll ? .3 : 0); },
  // 10 Besen-Rock: broom as guitar, headbanging, one high kick
  function(K, t){ const r = K.r, u = t % 3.2, kick = ss(2.42, 2.6, u) * (1 - ss(2.95, 3.15, u)), hb = Math.pow(.5 + .5 * C(t * PI * 2 / .4), 1.4) * (1 - kick), z = max(K.front(.15), K.front(.25), K.front(.35)) + .1;
    r.hips.position.y = K.L - .06 - .03 * hb; r.hips.position.z = -.03; r.spine.rotation.set(.16 * hb - .22 * kick, 0, .1); r.neck.rotation.x = .3 * hb - .1; r.head.rotation.set(.3 * hb - .25 * kick, 0, .12 * S(t * PI * 2 / .8)); r.root.position.y = .1 * kick;
    foot(K, 1, K.w + .15, .02, .06, 0, .5, .8); foot(K, -1, K.w + .15, .02 + .3 * kick, .02 + (K.lt + K.ls) * .8 * kick, -.9 * kick, .3, .4);
    const p = prop(K, 'broom', r.spine); p.position.set(-.1, K.sh * .36, z + .02); p.rotation.set(0, -.12, -1.12 + .06 * S(t * PI * 2 / .8)); p.updateMatrix();
    const f = .52 + .14 * [0, .5, 1, .3][Math.floor(t / .4) % 4]; r.spine.updateMatrix(); _b.set(0, f, .03).applyMatrix4(p.matrix); into(K, r.chest, out(K, r.spine, _b)); hand(K, 1, _b.x, _b.y - .02, _b.z, [1, -.9, -.1]); grip(K, 1, -1.2, 0, -.6);
    const st = S(t * PI * 2 / .2) * (1 - kick) + kick * -1.6; _b.set(-.02 + .09 * st, -.02, .1).applyMatrix4(p.matrix); into(K, r.chest, out(K, r.spine, _b)); if (kick > .3) hand(K, -1, K.hr + .22, .34, .1, [1, -.2, 0]); else hand(K, -1, -_b.x, _b.y + .09 * st, _b.z + .02, [1, .1, -.2]); grip(K, -1, kick > .3 ? PI : -.4, 0, kick > .3 ? -.3 : .8);
    face(K, kick > .2 || hb < .4 ? 'open' : 'flat', .5 + .5 * kick, -.4, 0, hb > .5 ? .8 : .1); r.look(0, .1); },
  // 11 Rudern: sit down on the ground and pull
  function(K, t){ const r = K.r, u = (t % 1.6) / 1.6, pull = u < .4 ? ss(0, .4, u) : 1 - ss(.45, 1, u), l = K.lt + K.ls, z = max(K.front(.3), K.front(.4)) + .06;
    r.hips.position.set(0, .16, -.16 + .1 * (1 - pull)); const tl = .22 * S(t * PI * 2 / 1.6); r.spine.rotation.set(mix(.42, -.42, pull), 0, .03 * S(t * 8)); r.head.rotation.set(mix(-.3, .12, pull), 0, .06 * S(t * PI * 2 / 1.6));
    for (const s of [1, -1]) { foot(K, s, max(K.w + .08, K.fat * .55), .08, r.hips.position.z + mix(min(.55, l * .8), min(l * .97, 1), pull) , -.75, .35, .5, .2);
      hand(K, s, mix(.13, .2, pull), mix(-.05, -.15, pull) + s * mix(.13, .2, pull) * S(tl), mix(z + K.reach * .62, z + .03, pull), [1, -.15 + pull * .3, -.4 * pull]); grip(K, s, -PI / 2 + .2, 0, 0); }
    const o = prop(K, 'oar', r.chest, () => { const g = new THREE.Group(), w = T.mat(0xd99a55), b = T.mat(0xe23b3b); T.mesh(new THREE.CylinderGeometry(.024, .024, 1.7, 8), w, g, [0, 0, 0], null, [0, 0, PI / 2]); for (const s of [1, -1]) T.box(.34, .2, .035, b, g, [s * .95, 0, 0], null, .016); return window.solidify ? solidify(g) : T.outline(g); }); o.position.set(0, mix(-.05, -.15, pull), mix(z + K.reach * .62, z + .03, pull) + .05); o.rotation.set(0, 0, tl);
    face(K, pull > .5 ? 'open' : 'smile', .9, pull > .5 ? -.2 : .1, .03, pull > .7 ? .7 : 0); }
];
function slap(K, s, e, tg){ into(K, K.r.chest, _c.copy(tg)); hand(K, s, mix(K.sx + .25, s * _c.x, e), mix(.12, _c.y, e), mix(.2, _c.z, e), [1, .1, -.6]); hand(K, -s, K.sx + .3, .1 + .08 * e, .06, [1, -.2, -.4]); grip(K, -s, PI * .7, 0, -s * .6); }
function point(K, s){ const h = prop(K, s > 0 ? 'fL' : 'fR', arm(K, s).hand, () => { const g = new THREE.Group(); T.capsule(.03, .1, K.r.mats.glove, g, [0, -.19, .01]); return T.outline(g); }); return h; }

function pose(r, id, t, dt){
  const K = kit(r); id = clamp(id | 0, 0, 11); t = max(0, +t || 0); const e = LIST[id]; if (!e.loop) t = min(t, e.len);
  if (!K.was || K.id !== id) { K.age = 0; K.q1.forEach((q, i) => q.copy(K.q0[i])); K.p1 = K.p0.map(v => v.clone()); } K.id = id; K.on = true; K.dt = min(.1, max(0, dt || 0)); K.age += K.dt; K.t = t;
  for (const p of [r.chest, r.armL.hand, r.armR.hand]) for (const c of p.children) if (c.visible && !c.userData.emote && c.isGroup && (p === r.chest ? isGear(r, c) : true)) { c.visible = false; K.hid.push(c); }
  POSE[id](K, t); if (K.age < .15) { const k = K.age / .15; blend(K, K.q1, K.p1, k * k * (3 - 2 * k)); }
}

// ---------- sound: little step loops on the shared audio context ----------
let cur = null; const N = m => 440 * Math.pow(2, (m - 69) / 12); let nbuf = null;
function synth(c, dest){
  const env = (v, t, d, a) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (a || .006)); g.gain.exponentialRampToValueAtTime(.0006, t + d); g.connect(dest); return g; };
  return {
    o(f, t, d, v, type, f2, a, vib){ const o = c.createOscillator(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); if (vib) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = 7; g.gain.value = vib; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d); } o.connect(env(v, t, d, a)); o.start(t); o.stop(t + d + .02); },
    n(t, d, v, f, f2, q, a){ if (!nbuf || nbuf.sampleRate !== c.sampleRate) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = nbuf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = nbuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q || .8; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b); b.connect(env(v, t, d, a)); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
  };
}
const kickD = (y, t, v) => y.o(150, t, .16, v || .8, 'sine', 45), clap = (y, t, v) => { y.n(t, .09, v || .7, 1700, 1200, .7); y.n(t + .012, .07, (v || .7) * .7, 2300, 0, .7); }, hat = (y, t) => y.n(t, .04, .22, 8000, 0, .7);
const oom = (y, t, m) => y.o(N(m), t, .22, .55, 'triangle'), pah = (y, t, c) => c.forEach(m => y.o(N(m), t, .13, .09, 'sawtooth'));
// [step length, steps per loop (0 = once), notes(step, time, synth), steps if once]
const SCORE = [
  [1 / 3, 12, (i, t, y) => { const b = i % 3; if (i < 4 || i > 9) { if (!b) oom(y, t, i % 6 ? 36 : 41); else pah(y, t, [57, 60, 65]); } if (i === 0) y.o(N(65), t, .3, .16, 'square'); if (i === 1) y.o(N(69), t, .25, .16, 'square'); if (i === 2) y.o(N(72), t, .5, .18, 'square'); if (i >= 5 && i < 9) y.o(170 + i * 12, t, .13, .5, 'sine', 330 + i * 20); if (i === 9) y.n(t + .1, .55, .35, 1500, 600, 1.6, .06); }],
  [.215, 16, (i, t, y) => { const b = i >> 1, ch = b < 4 ? [57, 60, 65] : b < 6 ? [58, 60, 64] : [57, 60, 65]; if (i % 2 === 0) { oom(y, t, [41, 36, 41, 36, 36, 43, 41, 36][b]); if (b < 7) y.n(t, .05, .75, 2200, 900, .9); if (b === 7) y.o(700, t, .3, .16, 'triangle', 1500); } else pah(y, t, ch); y.o(N([77, 76, 77, 81, 77, 72, 69, 72, 76, 74, 76, 79, 77, 81, 84, 84][i]), t, .16, .08, 'square'); }],
  [.2, 12, (i, t, y) => { if (i % 6 === 5) return; const f = (i < 6 ? 560 : 640) - (i % 6) * 38; y.o(f, t, .13, .22, 'sawtooth', f * .72, .012); y.n(t, .07, .22, 1500, 900, 1.5); }],
  [.3, 8, (i, t, y) => { if (i === 0) { y.o(430, t, .75, .2, 'sawtooth', 620, .1, 22); y.o(860, t, .75, .07, 'triangle', 1240, .1, 40); } if (i === 3) y.o(620, t, 1, .2, 'sawtooth', 300, .05, 26); if (i > 5) y.n(t, .14, .3, 700, 1900, 2.4, .05); if (i % 2 === 1) y.o(90, t, .1, .5, 'sine', 50); }],
  [.5, 8, (i, t, y) => { if (i < 6) { if (i % 2) y.n(t, .22, .3, 900, 2200, 1.6, .04); else y.n(t + .02, .3, .22, 1500, 500, 1.6, .08); if (i % 2) y.o(N([60, 62, 64][i >> 1]), t + .3, .09, .2, 'square'); } else if (i === 7) { clap(y, t + .14, .9); y.o(N(72), t + .14, .25, .2, 'square'); y.o(90, t + .36, .12, .7, 'sine', 45); } }],
  [.1, 0, (i, t, y) => { if (i === 0) y.n(t, .45, .3, 500, 1800, 1.2, .15); const m = { 7: [55, 60, 64], 9: [55, 60, 64], 11: [60, 64, 67, 72] }[i]; if (m) m.forEach(q => y.o(N(q), t, i > 10 ? .7 : .12, .12, 'sawtooth')); if (i > 12 && i < 24) clap(y, t + Math.random() * .05, .28); }, 24],
  [.2, 8, (i, t, y) => { if (i === 0) { y.n(t, .8, .4, 350, 1100, 1.2, .5); y.o(150, t, .75, .22, 'sawtooth', 330, .3); } if (i < 4) { kickD(y, t, .5); kickD(y, t + .1, .35); } if (i === 4) { y.n(t - .04, .6, .7, 1300, 900, .8, .03); [57, 61, 64].forEach(m => y.o(N(m + 12), t, .45, .12, 'sawtooth')); } }],
  [.1, 0, (i, t, y) => { if (i === 0) y.o(220, t, .22, .2, 'triangle', 130); if (i === 4) { y.n(t, .6, .6, 500, 2600, 1.4, .15); y.o(260, t, .6, .14, 'triangle', 900); } if (i === 11) { y.o(120, t, .2, 1, 'sine', 40); y.n(t, .12, .5, 400, 200, .7); } if (i === 13) [72, 76, 79, 84].forEach((m, k) => y.o(N(m), t + k * .06, .4, .15, 'square')); }, 15],
  [.3, 16, (i, t, y) => { if (i % 4 === 0) oom(y, t, [36, 41, 43, 36][i >> 2]); if (i % 4 === 2) pah(y, t, [[60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 67]][i >> 2]); if (i % 2) hat(y, t); const m = [76, 0, 79, 76, 77, 0, 74, 0, 0, 0, 0, 0, 72, 74, 76, 0][i]; if (m) y.o(N(m), t, .3, .14, 'sine', 0, .03, 5); if (i === 0) y.n(t, .03, .3, 3000); if (i > 8 && i < 12) y.o(180, t, .12, .45, 'sine', 340); if (i === 13) y.n(t, .4, .22, 1500, 700, 1.6, .06); }],
  [.125, 32, (i, t, y) => { if (i % 4 === 0) kickD(y, t); if (i % 4 === 2) hat(y, t); if (i % 8 === 4) clap(y, t, .5); const r = [45, 45, 41, 43][i >> 3]; y.o(N(r - 12 + (i % 2) * 12), t, .1, .22, 'sawtooth'); if ([0, 3, 6].includes(i % 8)) [0, 7, i >> 3 === 0 || i >> 3 === 1 ? 3 : 4].forEach(k => y.o(N(r + 24 + k), t, .12, .06, 'square')); }],
  [.2, 16, (i, t, y) => { if (i % 4 === 0) kickD(y, t); if (i % 4 === 2) y.n(t, .13, .5, 1800, 900, .6); hat(y, t); const r = [40, 40, 43, 40, 45, 45, 43, 45, 40, 40, 43, 40, 47, 0, 0, 0][i]; if (r) for (const k of [0, 7, 12]) y.o(N(r + 12 + k), t, i === 12 ? .75 : .17, .13, 'sawtooth'); }],
  [.2, 8, (i, t, y) => { if (i % 4 === 0) { y.o(110, t, .2, .9, 'sine', 60); y.n(t, .06, .25, 500); } if (i === 1) { y.n(t, .55, .35, 500, 1500, 1.2, .2); } if (i === 2) [50, 57, 62].forEach(m => y.o(N(m), t, .3, .13, 'sawtooth')); if (i === 4 || i === 6) y.n(t, .05, .6, 1600, 0, .7); }]
];
function stop(){ const q = cur; cur = null; if (!q) return; clearInterval(q.iv); try { const t = q.c.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .025); setTimeout(() => { try { q.g.disconnect(); } catch (e) {} }, 200); } catch (e) {} }
function start(id, near){
  try {
    near = near === undefined ? 1 : clamp(+near || 0, 0, 1); if (!SCORE[id]) return false; const c = window.SOUND && SOUND.context && SOUND.context(), vol = [.45, .42, .95, .5, 1.1, .7, .45, .45, .42, .4, .4, .38][id] * near * near; if (!c || c.state !== 'running') { stop(); return false; }
    if (cur && cur.id === id && cur.c === c && SCORE[id][1]) { cur.g.gain.setTargetAtTime(vol, c.currentTime, .05); return true; }
    stop(); if (near < .03) return false; const g = c.createGain(); g.gain.value = vol; g.connect(SOUND.masterNode() || c.destination); const y = synth(c, g), [st, n, f, once] = SCORE[id], q = cur = { id, c, g, i: 0, t: c.currentTime + .03 };
    const run = () => { try { if (q.t < c.currentTime - .5) { const k = Math.ceil((c.currentTime - q.t) / st); q.i += k; q.t += k * st; } while (q.t < c.currentTime + .28) { if (!n && q.i > once) { clearInterval(q.iv); setTimeout(() => { if (cur === q) stop(); }, 1200); return; } f(n ? q.i % n : q.i, q.t, y); q.i++; q.t += st; } } catch (e) { clearInterval(q.iv); } };
    q.iv = setInterval(run, 90); run(); return true;
  } catch (e) { return false; }
}
window.EMOTES = { list: LIST, pose, start, stop, clear(r){ const K = kits.get(r); if (K) { tidy(K); K.was = false; K.back = 0; } } };

// ---------- wheel ----------
const CSS = `.ew{position:absolute;inset:0;z-index:4;pointer-events:none;display:none}.ew.on{display:block}
.ew-out{position:absolute;right:0;top:0;bottom:0;left:38%;pointer-events:auto;touch-action:none}
.ew-box{position:absolute;right:calc(var(--r,0px) + 10px);bottom:calc(var(--b,0px) + 10px);width:min(58cqw,440px);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:8px;background:#1a1236e6;border:4px solid #1a1420;border-radius:20px;pointer-events:auto;transform-origin:88% 60%;animation:ew .14s cubic-bezier(.2,1.5,.5,1)}
.ew-box button{height:64px;min-width:48px;border:4px solid #1a1420;border-radius:14px;background:#fff;color:#1a1420;font:400 min(15px,2.05cqw)/1 Bangers,"Arial Black",Impact,sans-serif;letter-spacing:.01em;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;touch-action:manipulation;white-space:nowrap;overflow:hidden;pointer-events:auto}
.ew-box button i{font:26px/1 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;letter-spacing:0;font-style:normal}
.ew-box button:active,.ew-box button.hit{background:#ffe21f;transform:translateY(2px)}.ew-box button:focus-visible{outline:4px solid #ffe21f}
@keyframes ew{from{transform:scale(.6);opacity:0}}`;
let W = null, wOn = false;
window.EmoteWheel = {
  mount(par, onPick){
    if (W) W.remove(); if (!document.getElementById('ew-css')) { const s = document.createElement('style'); s.id = 'ew-css'; s.textContent = CSS; document.head.append(s); }
    W = document.createElement('div'); W.className = 'ew'; const o = document.createElement('div'), b = document.createElement('div'); o.className = 'ew-out'; b.className = 'ew-box'; b.setAttribute('role', 'menu'); b.setAttribute('aria-label', 'Emotes');
    for (const e of LIST) { const k = document.createElement('button'), i = document.createElement('i'), n = document.createElement('span'); k.type = 'button'; k.setAttribute('role', 'menuitem'); i.textContent = e.icon; i.setAttribute('aria-hidden', 'true'); n.textContent = e.n; k.append(i, n); k.addEventListener('click', v => { v.stopPropagation(); if (!wOn) return; this.close(); try { onPick && onPick(e.id); } catch (x) { console.error(x); } }); b.append(k); }
    for (const ev of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(ev, v => v.stopPropagation(), { passive: true });
    // the tap that opened the wheel must not close it again
    o.addEventListener('pointerdown', v => { v.stopPropagation(); if (performance.now() - this.at > 120) this.close(); }); W.append(o, b); par.append(W); wOn = false;
  },
  open(){ if (!W) return; this.at = performance.now(); wOn = true; W.classList.add('on'); }, close(){ wOn = false; if (W) W.classList.remove('on'); }, isOpen: () => wOn, at: 0
};
})();
