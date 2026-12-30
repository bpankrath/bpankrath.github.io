// VALLENDAR ROYALE, modes: weapon table and gun models, Gun Game ladder, Capture the Flag, Battle Royale.
// game.js runs the round, the network and the controls and asks this module what is different in each mode.
// Who decides what:
//  - Weapon level (gun), death time (br) and armour belong to the phone that runs the player, like position and health.
//  - Teams, flags and team score belong to the host phone (see game.js). It publishes them as f; everybody else copies them,
//    so the next host carries on from the same state.
//  - The Battle Royale zone, drop points and loot follow from the round start time alone, so nobody has to send them.
(function(){
'use strict';
const PI = Math.PI, hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const LIST = [
  { id: 'ffa', n: 'Jeder gegen jeden', d: 'Jeder ballert auf jeden, die meisten Punkte gewinnen', k: 'Jeder ballert auf jeden', len: 240, ult: 55, regen: 14, go: 'Jeder gegen jeden!' },
  { id: 'gun', n: 'Gun Game', d: 'Jeder K.O. bringt die nächste Waffe, wer alle 8 schafft, gewinnt', k: 'Jeder K.O. bringt die nächste Waffe', len: 240, ult: 55, regen: 14, go: 'Gun Game!' },
  { id: 'ctf', n: 'Capture the Flag', d: 'Rot gegen Blau: klaut die Käseflagge, 3 Flaggen gewinnen', k: 'Rot gegen Blau um die Käseflagge', len: 240, ult: 55, regen: 14, go: 'Holt die Flagge!' },
  { id: 'br', n: 'Battle Royale', d: 'Ein Leben, die Zone wird kleiner, der Letzte gewinnt', k: 'Ein Leben, der Letzte gewinnt', len: 180, ult: 130, regen: 0, go: 'Battle Royale!' }
];
// dmg per pellet · rate/rel in seconds · mag 0 = endless · range in metres · spread in rad · v = speed of the projectile
// far: from this distance on only 64 % damage · as: aim assist (1 = normal) · bot: [closest, farthest] distance bots like, strength
// b: [colour, thickness, length] of the projectile · s: sound [from Hz, to Hz, seconds, volume, wave, noise]
const WP = [
  { n: 'Käse-Blaster', dmg: 11, rate: .14, mag: 26, range: 50, spread: .012, pel: 1, splash: 0, rel: 1.3, v: 62, far: 30, as: 1, bot: [6, 14, 1], b: [0xffd02a, 1, 2.6], s: [720, 170, .11, .16, 'square', 1] },
  { n: 'Doppel-Pistole', dmg: 15, rate: .19, mag: 24, range: 42, spread: .016, pel: 1, splash: 0, rel: 1.4, v: 70, far: 24, as: 1, bot: [5, 12, 1], b: [0xff9a3c, .8, 2.2], s: [980, 320, .08, .15, 'square', 1] },
  { n: 'Emmentaler-MG', dmg: 8, rate: .07, mag: 60, range: 46, spread: .04, pel: 1, splash: 0, rel: 2.3, v: 74, far: 28, as: 1, bot: [6, 16, 1], b: [0xfff08a, .65, 3], s: [430, 150, .06, .13, 'sawtooth', 1] },
  { n: 'Schrotkäse', dmg: 11, rate: .75, mag: 6, range: 20, spread: .085, pel: 9, splash: 0, rel: 1.8, v: 58, far: 14, as: 1.2, bot: [3, 8, 1.4], b: [0xffb52a, .9, 1.3], s: [260, 50, .28, .34, 'sawtooth', 1] },
  { n: 'Fondue-Werfer', dmg: 8, rate: .09, mag: 65, range: 10, spread: .3, pel: 1, splash: 0, rel: 1.7, v: 19, far: 99, as: 2, spray: 1, bot: [2, 6, 1.3], b: [0xff8a1f, 1.9, 1.2], s: [170, 90, .1, .1, 'triangle', 1] },
  { n: 'Raclette-Rakete', dmg: 88, rate: 1.05, mag: 3, range: 70, spread: .006, pel: 1, splash: 4.6, rel: 2.1, v: 30, far: 99, as: 1, bot: [9, 20, 1.2], b: [0xff5a1f, 2.6, 1.7], s: [300, 70, .4, .3, 'sawtooth', 1] },
  { n: 'Sniper-Gouda', dmg: 80, rate: 1.15, mag: 4, range: 110, spread: .001, pel: 1, splash: 0, rel: 2.2, v: 230, far: 999, as: .5, bot: [16, 34, 1.3], b: [0xffffff, .8, 26], s: [1500, 60, .42, .32, 'sawtooth', 1] },
  { n: 'Käsemesser', dmg: 100, rate: .55, mag: 0, range: 2.9, spread: 1, pel: 1, splash: 0, rel: 0, v: 60, far: 99, as: 3, melee: 1, bot: [0, 1.6, 2.6], b: [0xffffff, .5, 1], s: [900, 2600, .13, .12, 'triangle', 0] }
];
const LADDER = [0, 1, 2, 3, 4, 5, 6, 7], MELEE = 7;
const RAR = [{ n: '', c: '#e8e4ee', h: 0xcfd3dc, k: 1 }, { n: 'Selten', c: '#7cc4ff', h: 0x3f9dff, k: 1.15 }, { n: 'Episch', c: '#d59bff', h: 0xb04dff, k: 1.3 }, { n: 'Legendär', c: '#ffd23c', h: 0xffb400, k: 1.5 }];
const TEAM = [{ n: 'Rot', c: '#ff5648', h: 0xff3b30, d: 'roten' }, { n: 'Blau', c: '#5aa8ff', h: 0x2f86ff, d: 'blauen' }];
const CAPS = 3, BACK = 20, LATE = 12;
// Capture the Flag, own points (1 = 10 on the scoreboard): per second carrying the flag, for bringing it home
const HOLD = .5, CAPP = 10;
// Battle Royale zone: [starts moving, stands still again, radius then, damage per second while outside]
const ZONE = [[24, 50, 92, 3], [66, 86, 48, 5], [100, 118, 23, 8], [130, 144, 9, 13], [152, 168, 0, 20]];
const rng = s => { s = s >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

window.MODES = function(G){
  const T = TOON, { scene, ents, W, CH } = G, mode = () => LIST[W.m] || LIST[0], is = id => mode().id === id;
  const seed = () => Math.floor(W.r / 1000) % 9973, el = () => (G.now() - W.r) / 1000;

  // ---------- gun models, all built in the space of the chest, muzzle towards +z ----------
  const guns = [];
  function gun(w){
    if (guns[w]) return guns[w]; const R = new THREE.Group(), k = T.mat(0x33303f), y = T.mat(0xffc928), o = T.mat(0xf0801a), st = T.mat(0xb9c0cc), wd = T.mat(0x8c5b30), cy = (a, b, h, m, p, pos, rot) => T.mesh(new THREE.CylinderGeometry(a, b, h, 14), m, p, pos, null, rot || [PI / 2, 0, 0]), holes = (g, L) => L.forEach(([x, u, z, r]) => { T.ball(o, g, [x, u, z], [.012, r, r]).userData.noOutline = true; });
    const at = (x, s) => { const g = T.group(R, [x, .02, .42]); g.scale.setScalar(s); return g; };
    if (w === 0) { const g = at(-.2, 1.35), b = T.mat(0x3f8fe0); T.box(.15, .2, .46, y, g, [0, 0, 0], null, .05); cy(.065, .075, .34, k, g, [0, .03, .36]); T.mesh(new THREE.TorusGeometry(.085, .03, 6, 14), o, g, [0, .03, .53]); T.box(.07, .2, .1, k, g, [0, -.16, -.1], [.3, 0, 0], .02); T.box(.11, .17, .14, b, g, [0, .17, -.06], null, .04); holes(g, [[.077, .03, .06, .035], [.077, -.04, -.1, .028], [-.077, .02, .1, .03]]); }
    else if (w === 1) for (const x of [-.3, .3]) { const g = at(x, 1.3), r = T.mat(0xff5fae); T.box(.12, .13, .38, r, g, [0, .05, .06], null, .04); cy(.045, .045, .16, k, g, [0, .06, .32]); T.box(.09, .2, .11, y, g, [0, -.1, -.06], [.25, 0, 0], .03); }
    else if (w === 2) { const g = at(-.2, 1.35), gr = T.mat(0x4f9d57); T.box(.17, .19, .4, gr, g, [0, 0, -.05], null, .04); for (let i = 0; i < 5; i++) cy(.028, .028, .55, st, g, [Math.sin(i * 1.257) * .062, .03 + Math.cos(i * 1.257) * .062, .4]); cy(.1, .1, .05, k, g, [0, .03, .6]); cy(.17, .17, .13, y, g, [.02, -.2, .04], [0, 0, PI / 2]); holes(g, [[.09, -.2, .1, .035], [.09, -.27, 0, .03], [.09, -.13, -.02, .025]]); T.box(.07, .16, .09, k, g, [0, -.13, -.2], [.3, 0, 0], .02); }
    else if (w === 3) { const g = at(-.2, 1.4); for (const x of [-.055, .055]) cy(.055, .055, .6, st, g, [x, .05, .28]); T.box(.2, .12, .24, wd, g, [0, -.03, .2], null, .04); T.box(.13, .2, .34, wd, g, [0, -.05, -.2], [.25, 0, 0], .05); T.mesh(new THREE.TorusGeometry(.115, .03, 6, 16), y, g, [0, .05, .56], [1.15, .75, 1]); }
    else if (w === 4) { const g = at(-.2, 1.35), r = T.mat(0xd8352f); cy(.2, .15, .24, r, g, [0, .08, -.06], [0, 0, 0]); cy(.185, .185, .05, y, g, [0, .2, -.06], [0, 0, 0]); T.ball(y, g, [.07, .22, 0], [.06, .05, .06]); cy(.05, .06, .4, k, g, [0, .02, .28]); cy(.12, .05, .12, o, g, [0, .02, .5]); T.box(.07, .18, .09, k, g, [0, -.13, -.06], [.3, 0, 0], .02); }
    else if (w === 5) { const g = at(-.24, 1.45), br = T.mat(0x6d4a8f); cy(.12, .12, .8, br, g, [0, .1, .06]); cy(.17, .12, .12, k, g, [0, .1, .5]); cy(.12, .16, .12, k, g, [0, .1, -.38]); T.mesh(new THREE.ConeGeometry(.11, .22, 14), y, g, [0, .1, .62], null, [PI / 2, 0, 0]); T.box(.07, .2, .1, k, g, [0, -.1, 0], [.3, 0, 0], .02); T.box(.05, .1, .12, o, g, [0, .27, .05], null, .02); }
    else if (w === 6) { const g = at(-.2, 1.3); T.box(.11, .14, .5, wd, g, [0, -.02, -.12], null, .04); cy(.034, .042, .95, k, g, [0, .04, .55]); cy(.06, .06, .09, o, g, [0, .04, 1.02]); cy(.055, .055, .3, k, g, [0, .17, 0]); cy(.07, .055, .06, T.mat(0x6fd3ff), g, [0, .17, .17]); cy(.14, .14, .08, y, g, [.09, -.02, .1], [0, 0, PI / 2]); cy(.145, .145, .03, T.mat(0xd8352f), g, [.09, -.02, .1], [0, 0, PI / 2]); T.box(.07, .17, .09, k, g, [0, -.16, -.16], [.3, 0, 0], .02); }
    else { const g = at(-.24, 1.5); g.rotation.x = -.5; cy(.045, .04, .26, wd, g, [0, 0, 0]); T.box(.16, .05, .05, y, g, [0, 0, .14], null, .02); T.box(.025, .15, .62, T.mat(0xe4e9f2), g, [0, .03, .46], null, .012); T.box(.1, .11, .13, y, g, [0, .03, .66], [.2, 0, .3], .03); }
    return guns[w] = solidify(R);
  }

  // ---------- teams and flags ----------
  const F = { t: Array(10).fill(2), s: [0, 0], f: [0, 1].map(() => ({ s: 0, x: 0, z: 0, c: 0, t: 0 })) };
  const team = e => is('ctf') && e ? F.t[e.ci] : 2, foe = (a, b) => a !== b && !(is('ctf') && a && b && team(a) < 2 && team(a) === team(b));
  let bases = null, flagO = null, ringO = null; const byC = c => { for (const e of ents.values()) if (e.ci === c) return e; return null; };
  function base(k){ if (!bases) bases = G.town.bases || [G.town.nearest(-26, -8), G.town.nearest(18, 44)]; return bases[k]; }
  function around(x, z, a, b){ const r = Math.random() * 6.283, d = a + Math.random() * (b - a); return G.town.nearest(x + Math.cos(r) * d, z + Math.sin(r) * d); }
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true); beamGeo.translate(0, .5, 0); { const p = beamGeo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const v = p.getY(i) > .5 ? 0 : 1; c.push(v, v, v); } beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const beamMat = c => new THREE.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  function flagModel(k){ const g = new THREE.Group(), c = T.mat(TEAM[k].h), y = T.mat(0xffc928), w = T.mat(0x8c5b30); T.mesh(new THREE.CylinderGeometry(.055, .055, 2.5, 8), w, g, [0, 1.25, 0]); T.ball(y, g, [0, 2.55, 0], [.13, .13, .13]);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.35, .42); s.lineTo(0, .95); s.closePath(); const mk = (m, z, d) => { const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }); return T.mesh(e, m, g, [.04, 1.45, z]); }; mk(c, -.05, .1); for (const [x, u, r] of [[.3, .45, .15], [.68, .42, .1], [.28, .72, .07], [.3, .2, .07]]) for (const q of [-.085, .085]) T.ball(y, g, [.04 + x, 1.45 + u, q], [r, r, .02]).userData.noOutline = true; return solidify(g); }
  function buildFlags(){
    flagO = [0, 1].map(k => { const g = new THREE.Group(), m = flagModel(k), b = new THREE.Mesh(beamGeo, beamMat(TEAM[k].h)); b.scale.set(.55, 26, .55); b.renderOrder = 6; g.add(m, b); g.userData = { m, b }; scene.add(g); return g; });
    ringO = [0, 1].map(k => { const [x, z] = base(k), g = new THREE.Group(); for (const [a, b, c, o] of [[2.7, 3.1, 0x1a1420, .9], [2.35, 2.98, TEAM[k].h, .95], [0, 2.35, TEAM[k].h, .28]]) { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - b })); m.rotation.x = -PI / 2; g.add(m); } g.position.set(x, G.town.height(x, z) + .12, z); scene.add(g); return g; });
  }
  const mine = () => G.me ? team(G.me) : 2, nm = e => e ? CH[e.ci].n : 'Einer';
  function flagEvent(kind, k, e){
    const own = mine() === k;
    if (kind === 'take') { if (e === G.me) G.big('Du hast die Flagge!', 1300); else G.toast(own ? nm(e) + ' klaut eure Flagge!' : nm(e) + ' hat die ' + (k ? 'blaue' : 'rote') + ' Flagge!'); G.snd(own ? 'recordScratch' : 'ding'); }
    else if (kind === 'drop') G.toast('Die ' + (k ? 'blaue' : 'rote') + ' Flagge liegt am Boden'); else if (kind === 'back') { G.toast('Die ' + (k ? 'blaue' : 'rote') + ' Flagge ist wieder daheim'); if (own) G.snd('ding'); }
    else { if (e && e.local) { e.pts += CAPP; if (e === G.me) G.toast('Flagge erobert! +' + CAPP * 10); } G.big('Punkt für ' + TEAM[1 - k].n + '!', 1600); G.snd(own ? 'trapSnap' : 'cheer'); }
  }
  function teams(){
    // everybody works this out alike from the lobby list at the start; after that the host's version counts
    const P = [], see = new Set(), add = (ci, id, bot) => { if (!see.has(ci)) { see.add(ci); P.push({ ci, id, bot }); } }; ents.forEach(e => { if (!e.bot) add(e.ci, e.id, 0); }); G.lobby().forEach(p => add(p.c, p.id, 0)); ents.forEach(e => { if (e.bot) add(e.ci, e.id, 1); }); P.sort((a, b) => a.bot - b.bot || (a.id < b.id ? -1 : 1));
    for (let c = 0; c < 10; c++) if (!see.has(c)) F.t[c] = 2; const n = [0, 0]; P.forEach(p => { if (F.t[p.ci] < 2) n[F.t[p.ci]]++; });
    P.forEach((p, i) => { if (F.t[p.ci] < 2) return; const k = n[0] === n[1] ? (seed() + i) % 2 : n[0] < n[1] ? 0 : 1; F.t[p.ci] = k; n[k]++; });
    if (Math.abs(n[0] - n[1]) > 1) { const k = n[0] > n[1] ? 0 : 1, b = P.find(p => p.bot && F.t[p.ci] === k && !F.f.some(f => f.s === 1 && f.c === p.ci)); if (b) F.t[b.ci] = 1 - k; }
  }
  function flagsHost(dt){
    for (const k of [0, 1]) { const f = F.f[k], B = base(k);
      if (f.s === 1) { const e = byC(f.c), H = base(1 - k); if (!e || G.dead(e) || team(e) !== 1 - k) { const p = G.town.nearest(f.x, f.z); Object.assign(f, { s: 2, x: p[0], z: p[1], t: BACK }); flagEvent('drop', k); } else { f.x = e.x; f.z = e.z; if (e.y < 2 && hyp(e.x - H[0], e.z - H[1]) < 3.1) { f.s = 0; F.s[1 - k]++; flagEvent('cap', k, e); if (F.s[1 - k] >= CAPS) G.end(1 - k); } } }
      else { if (f.s === 2 && (f.t -= dt) <= 0) { f.s = 0; flagEvent('back', k); } const x = f.s ? f.x : B[0], z = f.s ? f.z : B[1]; for (const e of ents.values()) { if (G.dead(e) || e.y > 2 || hyp(e.x - x, e.z - z) > 1.9) continue; const t = team(e); if (t === 1 - k) { Object.assign(f, { s: 1, c: e.ci, x: e.x, z: e.z }); flagEvent('take', k, e); break; } if (t === k && f.s === 2) { f.s = 0; flagEvent('back', k); break; } } } }
  }
  function readF(d){
    if (!Array.isArray(d) || !is('ctf')) return; const n = G.num, t = String(d[0]); for (let c = 0; c < 10; c++) { const k = t.charCodeAt(c) - 48; F.t[c] = k === 0 || k === 1 ? k : 2; }
    const old = F.f.map(f => ({ s: f.s, c: f.c })), os = F.s.slice(); F.s = [n(d[1], 0, 9) | 0, n(d[2], 0, 9) | 0];
    for (const k of [0, 1]) { const o = 3 + k * 5, f = F.f[k]; f.s = n(d[o], 0, 2) | 0; f.x = n(d[o + 1], -150, 150); f.z = n(d[o + 2], -150, 150); f.c = n(d[o + 3], 0, 9) | 0; f.t = n(d[o + 4], 0, BACK); if (!fresh) { if (F.s[1 - k] > os[1 - k]) flagEvent('cap', k, byC(old[k].c)); else if (f.s !== old[k].s) flagEvent(['back', 'take', 'drop'][f.s], k, byC(f.c)); } } fresh = false;
  }
  // the phone that runs the carrier counts the seconds, like all its other points
  function hold(dt){ ents.forEach(e => { if (!e.local) return; if (!carries(e) || G.dead(e)) { e.hold = 0; return; } const o = Math.floor(e.hold || 0); e.hold = (e.hold || 0) + dt; e.pts += (Math.floor(e.hold) - o) * HOLD; }); }
  let fresh = true; const packF = () => is('ctf') ? [F.t.join(''), ...F.s, ...F.f.flatMap(f => [f.s, +f.x.toFixed(1), +f.z.toFixed(1), f.c, Math.ceil(f.t)])] : null;
  const carries = e => is('ctf') && F.f.some(f => f.s === 1 && f.c === e.ci);
  const flagAt = k => { const f = F.f[k], e = f.s === 1 ? byC(f.c) : null, B = base(k); return e ? [e.x, e.z] : f.s ? [f.x, f.z] : [B[0], B[1]]; };
  function drawFlags(){
    const on = is('ctf') && G.state === 'play'; if (on && !flagO) buildFlags(); if (!flagO) return; [...flagO, ...ringO].forEach(o => o.visible = on); if (!on) return;
    for (const k of [0, 1]) { const o = flagO[k], f = F.f[k], e = f.s === 1 ? byC(f.c) : null, [x, z] = flagAt(k), m = o.userData.m, b = o.userData.b, me = e && e === G.eye; if (e) { o.position.set(e.x - Math.sin(e.ry) * .42, G.gy(e) + .55, e.z - Math.cos(e.ry) * .42); m.rotation.set(-.25, e.ry + PI * .55, 0, 'YXZ'); m.scale.setScalar(.8); } else { o.position.set(x, G.town.height(x, z), z); m.rotation.set(f.s === 2 ? .35 : 0, G.clock * .8, 0); m.scale.setScalar(1.15); } b.scale.x = b.scale.z = me ? .001 : e ? .4 : .75; b.material.opacity = .42 + .14 * Math.sin(G.clock * 4); }
  }

  // ---------- Battle Royale: zone ----------
  let plan = null;
  function circles(){ if (plan && plan.r === W.r) return plan.c; const R = rng(seed() * 7 + 3), end = G.town.spot(seed(), 77), P = G.town.play, c = [{ x: (P[0] + P[2]) / 2, z: (P[1] + P[3]) / 2, r: hyp(P[2] - P[0], P[3] - P[1]) / 2 + 4 }]; ZONE.forEach(q => { const a = R() * 6.283, d = q[2] * .25; c.push({ x: end[0] + Math.cos(a) * d, z: end[1] + Math.sin(a) * d, r: q[2] }); }); plan = { r: W.r, c }; return c; }
  // current circle, next circle, seconds until something changes, whether it is moving, damage outside
  function zone(t){ if (t === undefined) t = el(); const c = circles(); for (let i = 0; i < ZONE.length; i++) { const [a, b, , d] = ZONE[i], p = c[i], q = c[i + 1]; if (t < a) return { x: p.x, z: p.z, r: p.r, n: q, i, left: a - t, move: false, dps: i ? ZONE[i - 1][3] : 1 }; if (t < b) { const k = (t - a) / (b - a); return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, r: p.r + (q.r - p.r) * k, n: q, i, left: b - t, move: true, dps: d }; } } const q = c[c.length - 1]; return { x: q.x, z: q.z, r: 0, n: q, i: 9, left: 0, move: false, dps: 25 }; }
  let wall = null;
  function drawWall(){
    const on = is('br') && G.state === 'play'; if (!wall && on) { const g = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true); g.translate(0, .5, 0); wall = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, r: { value: 100 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float t,r; void main(){ float u=v.x*floor(r*1.6+8.); float s=.5+.5*sin((u+v.y*9.-t*1.5)*3.14159); float l=pow(1.-v.y,2.2); vec3 c=mix(vec3(.35,.06,.95),vec3(1.,.15,.75),s*.6); gl_FragColor=vec4(c+l*.25,l*(.42+.2*s)+smoothstep(.03,.0,v.y)*.5); }' })); wall.frustumCulled = false; wall.renderOrder = 7; scene.add(wall); }
    if (!wall) return; const z = on ? zone() : null; wall.visible = on && z.r > .3; if (wall.visible) { const e = G.eye || G.me; wall.position.set(z.x, (e ? G.town.height(e.x, e.z) : 14) - 14, z.z); wall.scale.set(z.r, 64, z.r); wall.material.uniforms.t.value = G.clock; wall.material.uniforms.r.value = z.r; }
  }
  const outside = (e, z) => hyp(e.x - z.x, e.z - z.z) > z.r;

  // ---------- Battle Royale: drop points and loot ----------
  const chuteGeo = new THREE.SphereGeometry(1.7, 16, 6, 0, 6.2832, 0, 1.25); let chuteT = null;
  function chute(){ if (!chuteT) { const g = new THREE.Group(), y = T.mat(0xffc928), o = T.mat(0xff7a1a), k = T.mat(0x33303f); T.mesh(chuteGeo, y, g, [0, 1.6, 0], [1, .8, 1]); for (let i = 0; i < 5; i++) T.ball(o, g, [Math.sin(i * 1.257) * 1.05, 2.55, Math.cos(i * 1.257) * 1.05], [.26, .12, .26]).userData.noOutline = true; for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const m = T.mesh(new THREE.CylinderGeometry(.015, .015, 2.2, 4), k, g, [x * .62, .95, z * .62], null, [-z * .42, 0, x * .42]); m.userData.noOutline = true; } chuteT = solidify(g); chuteT.children[0].material = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: T.mat(0xffffff).gradientMap }); chuteT.position.y = 1.5; } return chuteT.clone(); }
  function drop(ci){ const P = G.town.play, L = []; for (let i = 0; i < 10; i++) { let b = null, bd = -1; for (let k = 0; k < 12; k++) { const p = G.town.spot(seed(), 300 + i * 12 + k, P), d = Math.min(1e9, ...L.map(q => hyp(q[0] - p[0], q[1] - p[1]))); if (d > bd) { bd = d; b = p; } if (!i) break; } L.push(b); } return L[(ci + seed()) % 10]; }
  let loot = [], lootR = 0, beams = null, offer = null; const N = 56, m4 = new THREE.Matrix4(), col = new THREE.Color();
  function buildLoot(){
    loot.forEach(l => l.o && scene.remove(l.o)); loot = []; lootR = W.r; offer = null; if (!is('br')) return; const R = rng(seed() * 13 + 5), P = G.town.play;
    for (let i = 0; i < N; i++) { const p = G.town.spot(seed(), 500 + i, i % 5 < 2 ? undefined : P), a = R(), b = R(), r = b < .46 ? 0 : b < .76 ? 1 : b < .93 ? 2 : 3; let kind = a < .56 ? 'w' : a < .8 ? 'k' : 's', w = 1 + Math.floor(R() * 6); if (kind === 'w' && r && R() < .12) w = 0; loot.push({ key: i + 1, kind, w, r: kind === 'w' ? r : 0, x: p[0], z: p[1] }); }
  }
  function fallen(e, x, z){ if (!is('br') || (!(e.wp % 10) && e.wp < 10) || e.wp % 10 === MELEE || loot.some(l => l.key === 900 + e.ci)) return; const p = G.town.nearest(x, z); loot.push({ key: 900 + e.ci, kind: 'w', w: e.wp % 10, r: Math.floor(e.wp / 10), x: p[0], z: p[1] }); }
  const lootCol = l => l.kind === 'w' ? RAR[l.r].h : l.kind === 'k' ? 0xffd21f : 0x35e0d0;
  const wants = (e, l) => l.kind === 'k' ? e.hp < 100 : l.kind === 's' ? e.arm < 100 : l.r > Math.floor(e.wp / 10) || (e.wp === 0 && l.w > 0);
  function take(e, l){
    G.taken.add(l.key); e.pk.push(l.key); if (e.pk.length > 4) e.pk.shift(); if (l.kind === 'k') e.hp = Math.min(100, e.hp + 50); else if (l.kind === 's') e.arm = Math.min(100, e.arm + 50); else { e.wp = l.w + l.r * 10; e.ammo = WP[l.w].mag; e.rel = 0; }
    if (e === G.me) { G.snd('ding'); G.toast(l.kind === 'k' ? 'Käse! +50 Leben' : l.kind === 's' ? 'Schildkäse! +50 Schild' : WP[l.w].n + (l.r ? ' (' + RAR[l.r].n + ')' : '') + '!'); offer = null; }
  }
  const shieldO = () => { const g = new THREE.Group(), b = T.mat(0x2fcfc4), y = T.mat(0xffe27a); T.mesh(new THREE.CylinderGeometry(.5, .5, .24, 20), b, g, [0, 0, 0], null, [PI / 2, 0, 0]); T.mesh(new THREE.CylinderGeometry(.34, .34, .28, 20), y, g, [0, 0, 0], null, [PI / 2, 0, 0]); T.box(.12, .4, .32, b, g, [0, 0, 0], null, .03); T.box(.4, .12, .32, b, g, [0, 0, 0], null, .03); return solidify(g); }; let shieldT = null;
  function stepLoot(dt){
    const on = is('br') && G.state === 'play'; if (on && lootR !== W.r) buildLoot(); if (!on) { loot.forEach(l => { if (l.o) l.o.visible = false; }); if (beams) beams.visible = false; return; }
    if (!beams) { beams = new THREE.InstancedMesh(beamGeo, beamMat(0xffffff), N + 10); beams.material.opacity = .34; beams.frustumCulled = false; beams.renderOrder = 6; scene.add(beams); } beams.visible = true; const E = G.eye; let n = 0; offer = null;
    for (const l of loot) { const free = !G.taken.has(l.key), d = hyp(l.x - E.x, l.z - E.z), v = free && d < 46; if (free && d < 110 && n < N + 10) { if (l.y === undefined) l.y = G.town.height(l.x, l.z); m4.makeScale(d < 3 ? .05 : .26, l.kind === 'w' ? 5 + l.r * 4 : 3.2, d < 3 ? .05 : .26); m4.setPosition(l.x, l.y, l.z); beams.setMatrixAt(n, m4); beams.setColorAt(n++, col.setHex(lootCol(l))); }
      if (v && !l.o) { l.o = (l.kind === 'w' ? (q => { const g = new THREE.Group(); q.position.set(.25, 0, -.5); g.add(q); g.scale.setScalar(1.25); return g; })(gun(l.w).clone()) : l.kind === 'k' ? G.wedge.clone() : (shieldT = shieldT || shieldO()).clone()); scene.add(l.o); } if (l.o) { l.o.visible = v; if (v) { l.o.position.set(l.x, l.y + .85 + Math.sin(G.clock * 3 + l.key) * .12, l.z); l.o.rotation.y += dt * 1.6; } } }
    beams.count = n; beams.instanceMatrix.needsUpdate = true; if (beams.instanceColor) beams.instanceColor.needsUpdate = true;
    if (G.live()) ents.forEach(e => { if (!e.local || G.dead(e) || e.y > 1.5) return; for (const l of loot) if (Math.abs(l.x - e.x) < 1.7 && Math.abs(l.z - e.z) < 1.7 && !G.taken.has(l.key)) { if (wants(e, l)) take(e, l); else if (e === G.me && l.kind === 'w' && l.w + l.r * 10 !== e.wp) offer = l; } });
  }
  const parts = () => [...ents.values()].filter(e => e.lv !== 1), alive = () => parts().filter(e => !G.dead(e));
  let most = 0, lone = 0, gasT = 0;
  function stepBR(dt){
    if (!G.live()) return; const t = el(), z = zone(t); gasT += dt; if (gasT > .5) { gasT = 0; ents.forEach(e => { if (e.local && !G.dead(e) && !(e.fall > 0) && outside(e, z)) G.hurt(e, '', z.dps * .5, 0, 0, -1, 'zone'); }); }
    most = Math.max(most, parts().length); if (!G.host || t < LATE + 3 || most < 2) return; const A = alive(); if (A.length < 2) { const L = parts().sort((a, b) => order(b) - order(a)); G.end((A[0] || L[0] || { id: '' }).id); return; }
    if (A.some(e => !e.bot)) lone = 0; else if ((lone += dt) > 12) G.end(A.sort((a, b) => b.hp + b.arm - a.hp - a.arm)[0].id);
  }
  const order = e => G.dead(e) ? e.lv : 1e6 + e.hp + e.arm;

  // ---------- Gun Game ----------
  function level(e, d){ const o = e.lv; e.lv = clamp(e.lv + d, 0, LADDER.length); if (e.lv === o) return; e.wp = LADDER[Math.min(e.lv, LADDER.length - 1)]; e.ammo = WP[e.wp].mag; e.rel = 0; if (e === G.me && e.lv < LADDER.length) { G.big((d > 0 ? 'Stufe ' : 'Zurück auf ') + (e.lv + 1) + ': ' + WP[e.wp].n, 1300); } }
  function gunHost(){ for (const e of ents.values()) if (e.lv >= LADDER.length) { G.end(e.id); return; } }

  // ---------- where bots want to go: { x, z, key: same target as long as the key stays, first: walk on even with an enemy in sight, tg } ----------
  function goal(e, tg){
    if (is('ctf')) { const k = team(e); if (k > 1) return null; const own = F.f[k], en = F.f[1 - k], B = base(k), O = base(1 - k), mates = [...ents.values()].filter(o => o.bot && team(o) === k).map(o => o.ci).sort(), role = mates.length > 1 && mates.indexOf(e.ci) % 3 === 0;
      if (carries(e)) return { x: B[0], z: B[1], key: 'b' + k, first: true }; if (own.s === 2) return { x: own.x, z: own.z, key: 'd' + own.x.toFixed(0) + own.z.toFixed(0), first: hyp(own.x - e.x, own.z - e.z) < 14 };
      if (own.s === 1 && (role || en.s === 1)) { const c = byC(own.c); if (c) return { x: c.x, z: c.z }; }
      if (role) { const q = Math.floor(G.clock / 7 + e.ci), a = q * 2.4; return { x: B[0] + Math.cos(a) * 7, z: B[1] + Math.sin(a) * 7, key: 'g' + q }; }
      if (en.s === 1) { const c = byC(en.c); if (c) return { x: c.x, z: c.z }; } if (en.s === 2) return { x: en.x, z: en.z, key: 'e' + en.x.toFixed(0) + en.z.toFixed(0), first: hyp(en.x - e.x, en.z - e.z) < 14 };
      return { x: O[0], z: O[1], key: 'b' + (1 - k), first: hyp(O[0] - e.x, O[1] - e.z) < 12 }; }
    if (is('br')) { const z = zone(), n = z.n, out = outside(e, z), d = hyp(e.x - n.x, e.z - n.z), hide = () => { const a = e.ci * 1.7 + z.i, r = n.r * .5; return { x: n.x + Math.cos(a) * r, z: n.z + Math.sin(a) * r, key: 'z' + z.i, first: out || d > n.r }; };
      if (out || (d > n.r * .85 && (z.move || z.left < 9 + d / 12))) return hide(); let b = null, bd = 38; for (const l of loot) if (!G.taken.has(l.key) && wants(e, l) && hyp(l.x - z.x, l.z - z.z) < z.r) { const q = hyp(l.x - e.x, l.z - e.z); if (q < bd) { bd = q; b = l; } } if (b && !(tg && e.los && bd > 8)) return { x: b.x, z: b.z, key: 'l' + b.key, first: bd < 8 };
      if (tg && hyp(tg.x - e.x, tg.z - e.z) < 70) return { x: tg.x, z: tg.z }; return hide(); }
    return tg ? { x: tg.x, z: tg.z } : null;
  }

  // ---------- frame, start of a round, texts ----------
  function reset(){ F.t.fill(2); F.s = [0, 0]; F.f.forEach(f => { f.s = 0; f.t = 0; }); fresh = true; ents.forEach(e => { e.hold = 0; }); most = lone = gasT = 0; offer = null; if (is('ctf')) teams(); }
  let was = '';
  function step(dt){
    if (is('ctf') && G.state === 'play') { if (G.host) teams(); if (G.host && G.live()) flagsHost(dt); else F.f.forEach(f => { if (f.s === 2) f.t = Math.max(0, f.t - dt); }); if (G.live()) hold(dt); const now = F.t.join(''); if (now !== was) { was = now; ents.forEach(e => { if (e.local && e.tmS !== team(e) && team(e) < 2 && !G.dead(e)) G.revive(e); }); } }
    if (is('br')) stepBR(dt); if (is('gun') && G.host && G.live()) gunHost(); drawFlags(); drawWall(); stepLoot(dt);
  }
  const hide = () => { if (flagO) [...flagO, ...ringO].forEach(o => o.visible = false); if (wall) wall.visible = false; if (beams) beams.visible = false; loot.forEach(l => { if (l.o) scene.remove(l.o); }); loot = []; lootR = 0; };
  function spawn(e){ if (is('br')) return drop(e.ci); if (is('ctf') && team(e) < 2) { const B = base(team(e)); return around(B[0], B[1], 4, 10); } return null; }
  function face(e){ if (is('ctf') && team(e) < 2) return base(1 - team(e)); if (is('br')) { const c = circles()[1]; return [c.x, c.z]; } return [-15, 0]; }
  // small line under the clock: [text, warning]
  function line(){
    const me = G.me; if (is('gun')) return ['Stufe ' + Math.min(me.lv + 1, LADDER.length) + '/' + LADDER.length, 0];
    if (is('ctf')) { const t = mine(); if (t > 1) return ['', 0]; if (carries(me)) return ['Bring die Flagge heim! +' + Math.floor(me.hold || 0) * HOLD * 10, 1]; const o = F.f[t], e = F.f[1 - t]; return [o.s === 1 ? 'Eure Flagge ist weg!' : o.s === 2 ? 'Eure Flagge liegt am Boden (' + Math.ceil(o.t) + ')' : e.s === 1 ? 'Ihr habt die Flagge!' : 'Du bist Team ' + TEAM[t].n, o.s === 1]; }
    if (is('br')) { const z = zone(), n = alive().length, out = !G.dead(me) && !(me.fall > 0) && outside(me, z); return [out ? 'Raus hier, ab in die Zone!' : 'Noch ' + n + ' übrig · ' + (z.r <= 0 ? 'Zone ist zu' : z.move ? 'Zone schrumpft' : 'Zone in ' + Math.ceil(z.left) + ' s'), out]; }
    return ['', 0];
  }
  function rings(){ if (!is('br')) return []; const z = zone(), L = [{ x: z.x, z: z.z, r: z.r, c: '#d13bff', fill: 'out' }]; if (z.n.r > 0 && z.i < 9) L.push({ x: z.n.x, z: z.n.z, r: z.n.r, c: '#ffffff' }); return L; }
  const flags = () => is('ctf') ? [0, 1].map(k => { const p = flagAt(k); return { x: p[0], z: p[1], c: TEAM[k].c }; }) : [];
  return { LIST, WP, RAR, TEAM, LADDER, MELEE, LATE, F, mode, is, gun, team, foe, base, packF, readF, carries, flagAt, zone, circles, outside, drop, chute, fallen, take, wants, parts, alive, order, level, goal, reset, step, hide, spawn, face, line, rings, flags, get loot(){ return loot; }, get offer(){ return offer; }, lootCol };
};
})();
