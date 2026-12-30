// VALLENDAR ROYALE: cartoon shooter with four modes. Rules, controls, bots and live multiplayer. What differs per mode is in modes.js.
// Multiplayer (presence format v: 4): every phone simulates its own player and publishes it as room presence, tagged with the game code g.
//  - The shooter decides hits and publishes them in a short list h: [seq, shooter, victim, damage, weapon]; the victim's phone applies them.
//  - Each victim keeps its own tally k {killer: count} (and ku: how many of those were ultis). A player's K.O.s are the sum over all tallies,
//    so every phone shows the same score. The killer's phone sees its count go up and moves on in the Gun Game (lv).
//  - Tallies of people who left are kept per person in ghosts; every phone that has some publishes them as o, so people who join or come back see the same score.
//  - w: [round start r, bots, version v of the lobby setting, mode, round end e, winner]. The earliest running round with the same code wins.
//    Bots and mode are the lobby setting, the highest v counts; a running round keeps its mode. e and winner are only ever set by the host.
//  - Lobby: everyone with the same code waits in it; whoever has been there longest may start. A running round pulls newcomers straight in.
//  - Transport: room (claude.ai, personally invited people) or P2P (own website, through a relay, see p2p.js). Both offer peers() and presence().
//  - Host: the phone with the lowest peer id runs the bots (b), teams and flags (f) and calls the end of a round; if it leaves, the next one
//    carries on from its copy. Phones that came in late or were asleep mark themselves with q: 1 and only become host if nobody else can.
//  - Whatever comes from another phone is untrusted: every number is clamped, every list cut.
{
'use strict';
const T = TOON, $ = id => document.getElementById(id), PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const PODIUM = 14, SPEED = 8.4, MAXB = 9, VER = 4, ABC = 'ABCDEFGHJKLMNPRSTUVWXYZ', A0 = -.75;
const CH = [
  { s: 'babys', n: 'Baby S', c: '#ff5a14', a: 'Gift-Karotten', d: 'Wirft 7 Karotten wie Pfeile, Treffer vergiften', q: ['Das ist nicht MECE!', 'Nächste Folie!'] },
  { s: 'sm', n: 'SM', c: '#8f5fd6', a: 'Langer Griff', d: 'Zieht einen Gegner ran und verpasst ihm eine', q: ['Ich gunne mir', 'Ganz glatt'] },
  { s: 'globulus', n: 'Globulus', c: '#1fd0e8', a: 'Techno', d: 'Alle in der Nähe müssen tanzen und verlieren Leben', q: ['Noch ein Set!', 'Bassss!'] },
  { s: 'mausblair', n: 'Mausblair', c: '#e1306c', a: 'MIQOS-Wolke', d: 'Stinkbombe: macht allen anderen darin langsam Schaden', q: ['Nur noch ein Reel', 'Bin gleich da'] },
  { s: 'hofmaus', n: 'Hofmaus', c: '#f5b921', a: 'Bouncer', d: 'Bounct dreimal, jede Landung macht Flächenschaden', q: ['NÖ!', 'Nur der Reiter bringt dich weiter'] },
  { s: 'benjio', n: 'Benjio', c: '#ff3d9a', a: 'Hackangriff', d: 'Hackt alle in der Nähe: ihr Bildschirm verpixelt', q: ['Du bist der Schönste!', 'Auf der ganzen Welt'] },
  { s: 'maustheo', n: 'Maus Theo', c: '#5fa8f0', a: 'Handtuch-Flug', d: 'Fliegt über die Dächer und schlägt ein', q: ['Aufguss!', 'Tür zu, es zieht'] },
  { s: 'las', n: 'LAS', c: '#ff2a48', a: 'Bananen-Granaten', d: 'Wirft 3 Bananen richtig weit, jede macht Flächenschaden', q: ['Mia san mia!', 'Uh uh ah ah!'] },
  { s: 'sadrick', n: 'Sad Rick', c: '#86d6ff', a: 'Tränensee', d: 'Wer drinsteht, geht unter', q: ['Heul doch', 'Keiner mag mich'] },
  { s: 'paularendt', n: 'Paul Arendt', c: '#ff9900', a: 'Paketregen', d: 'Pakete krachen dort runter, wo du hinzielst', q: ['Paket ist da!', 'Welche Elf Bar?'] }
];
let muted = false;
const snd = (k, ...a) => { try { if (!muted && SOUND[k]) SOUND[k](...a); } catch (e) {} };
// short synth sounds for the blaster
function blip(f0, f1, d, v, type, noise){ if (muted) return; try { const c = SOUND.context(); if (!c || c.state !== 'running') return; const t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(SOUND.masterNode() || c.destination); const o = c.createOscillator(); o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(g); o.start(t); o.stop(t + d); if (noise) { const b = c.createBuffer(1, 1600, 16000), x = b.getChannelData(0); for (let i = 0; i < 1600; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / 1600); const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); } } catch (e) {} }
const pew = near => blip(720, 170, .11, .16 * near, 'square', true), tick = () => blip(1500, 1900, .05, .14, 'triangle'), boom = near => blip(190, 38, .5, .5 * near, 'sawtooth', true);

// ---------- renderer ----------
const cv = $('scene'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(dpr); R.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .12, 620);
scene.background = T.tex(16, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a86d4'); g.addColorStop(.6, '#9fd0ee'); g.addColorStop(1, '#f3ecd6'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
scene.fog = new THREE.Fog(0xc9e0ea, 90, 330); T.lights(scene);
// The game is always landscape. Held upright, the whole page is drawn turned by 90 degrees, so it works with rotation lock on.
let VW = 800, VH = 400, rot = false, viewCos = .5; // viewCos: cosine of the angle from the middle of the picture to its corner, plus some room
function size(){ const d = document.documentElement, w = d.clientWidth, h = d.clientHeight; rot = h > w; VW = rot ? h : w; VH = rot ? w : h; const a = $('app'); a.classList.toggle('rot', rot); a.style.width = VW + 'px'; a.style.height = VH + 'px'; a.style.transform = rot ? `translateX(${w}px) rotate(90deg)` : ''; R.setSize(VW, VH, false); cam.aspect = VW / VH; cam.fov = 54; cam.updateProjectionMatrix(); viewCos = Math.cos(Math.atan(Math.tan(.4712) * hyp(1, cam.aspect)) + .16); }
const at = e => rot ? [e.clientY, VH - e.clientX] : [e.clientX, e.clientY];
addEventListener('resize', size); size();

let town, mini, M = null, state = 'load', me = null, myC = 0, room = null, online = false, myPeer = 'me', code = '', botSet = 4, modeSet = 0, skew = 0;
const ents = new Map(), zones = [], fx = [], ghosts = {}, W = { r: 0, bots: 0, v: 0, m: 0, e: 0, win: '' }, now = () => Date.now() + skew;
let clock = 0, camYaw = 0, camPitch = 0, shake = 0, overShown = 0, aim = null, aimT = 0, firing = false, touch = matchMedia('(pointer:coarse)').matches;
const joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 }, keys = {};
function cheeseWedge(){
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.62, -.3); s.lineTo(.62, -.3); s.lineTo(.62, .1); s.lineTo(-.62, .42); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: .62, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); e.translate(0, 0, -.31); T.mesh(e, T.mat(0xffc928), g);
  for (const [x, y, z, r] of [[-.3, .02, .36, .13], [.15, -.12, .36, .1], [.42, -.02, .35, .06], [-.05, .14, .35, .06], [-.2, -.02, -.36, .12], [.3, -.1, -.36, .1], [-.3, .33, .05, .1], [.2, .2, -.1, .11]]) { const b = T.ball(T.mat(0xe08d10), g, [x, y, z], [r, r, r * .45]); b.userData.noOutline = true; if (y > .19) { b.rotation.x = PI / 2; b.rotation.y = -.25; } }
  return solidify(g);
}

const wedge = cheeseWedge();
const blobGeo = new THREE.CircleGeometry(.55, 20), blobMat = new THREE.MeshBasicMaterial({ color: 0x1a1236, transparent: true, opacity: .38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const ringMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 });

// ---------- entities ----------
function setGun(e, w){ if (e.gun) e.gun.parent.remove(e.gun); e.gunW = w; e.gun = M.gun(w).clone(); e.gun.userData.weapon = true; e.gun.scale.setScalar(1.18); e.gun.position.x = w === 1 ? 0 : -.09; e.m.rig.chest.add(e.gun); }
function newEnt(id, ci, local){
  const e = { id, ci, local, bot: id[0] === 'b' && id[1] === '~', x: 0, z: 0, ry: 0, pitch: 0, y: 0, spd: 0, vx: 0, vz: 0, hp: 100, dead: 0, deaths: 0, k: {}, pk: [], pts: 0, shots: 0, ammo: 26, rel: 0, cdF: 0, ult: 0, bn: 0, wp: 0, lv: 0, arm: 0, fall: 0, ku: {}, em: 0, emT: 0, tmS: 2, hurtT: -9, dash: 0, cdD: 0, shield: 0, boost: 0, dance: 0, slow: 0, leap: 0, jv: 0, emote: 0, ram: 0, buf: [], a: [0, 0, 0, 0, 0, 0, ''], eq: 0, ph: Math.random() * 6, kx: 0, kz: 0, dx: 0, dz: 1, think: 0, flow: null, flags: 0, kick: 0 };
  e.m = makeChar(CH[ci].s, true); setGun(e, 0); e.g = new THREE.Group(); e.g.add(e.m.group); scene.add(e.g);
  e.sh = new THREE.Mesh(blobGeo, blobMat); e.sh.rotation.x = -PI / 2; e.g.add(e.sh);
  if (id !== myPeer) { nameTag(e, '#fff'); const bar = (c, w, h, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, fog: false })); s.center.set(0, .5); s.scale.set(w, h, 1); s.renderOrder = z; return s; }; e.b0 = bar(0x1a1420, 1.26, .2, 21); e.b1 = bar(0xff4a3d, 1.18, .12, 22); e.bars = new THREE.Group(); e.bars.add(e.b0, e.b1); e.bars.position.y = 2.38; e.g.add(e.bars); }
  const bub = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe21f, transparent: true, opacity: .26, depthWrite: false })); bub.position.y = .95; bub.visible = false; e.g.add(bub); e.bub = bub;
  e.born = clock; ents.set(id, e); return e;
}
function nameTag(e, c){ if (e.tag) { e.g.remove(e.tag); e.tag.material.map.dispose(); e.tag.material.dispose(); } const t = e.tag = textSprite(CH[e.ci].n, .5, { color: c }); t.position.y = 2.75; e.g.add(t); }
// team colours: name, health bar and a ring on the ground
const teamGeo = new THREE.RingGeometry(.62, .86, 28);
function paint(e){ const t = M.team(e); if (t === e.tmS) return; e.tmS = t; const q = M.TEAM[t]; if (e.tag) { nameTag(e, q ? q.c : '#fff'); e.b1.material.color.set(q ? q.h : 0xff4a3d); } if (!e.ring) { e.ring = new THREE.Mesh(teamGeo, ringMat(0xffffff)); e.ring.rotation.x = -PI / 2; e.g.add(e.ring); } e.ring.visible = !!q; if (q) e.ring.material.color.set(q.h); }
function dropEnt(id){ const e = ents.get(id); if (!e) return; if (Object.keys(e.k).length) { const q = ghosts[id] = ghosts[id] || {}; for (const k in e.k) q[k] = (q[k] || 0) + e.k[k]; } scene.remove(e.g); e.g.traverse(o => { if (o.isSkinnedMesh) { o.geometry.dispose(); o.skeleton.dispose(); } if (o.isSprite) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); ents.delete(id); }
const place = (e, p) => { e.x = p[0]; e.z = p[1]; e.y = 0; e.kx = e.kz = 0; e.buf.length = 0; };
function say(e, txt){ if (e.say) { e.g.remove(e.say); e.say.material.map.dispose(); } const mine = e === me; e.say = T.sprite(T.bubbleTex(txt, { size: 70 }), mine ? 1.5 : 2.4, mine ? .75 : 1.2, e.g, mine ? [0, 2.5, 0] : [.6, 3.7, 0]); e.say.material.fog = false; e.say.renderOrder = 30; e.sayT = clock + 1.9; }
const kos = e => { let n = 0; for (const i in ghosts) n += ghosts[i][e.id] || 0; ents.forEach(v => { n += v.k[e.id] || 0; }); return n; }, score = e => kos(e) * 100 + e.pts * 10;
const rank = () => [...ents.values()].map(e => [e, score(e)]).sort((a, b) => b[1] - a[1] || (a[0].id < b[0].id ? -1 : 1));
function spawnAt(e){ const q = M.spawn(e); if (q) return q; let best = null, bd = -1; for (let k = 0; k < 14; k++) { const p = town.spot(Math.floor(clock * 10 + e.ci * 77 + k * 131 + Date.now() % 9973), k); let d = 1e9; ents.forEach(o => { if (o !== e && !dead(o)) d = Math.min(d, hyp(o.x - p[0], o.z - p[1])); }); if (d > bd) { bd = d; best = p; } } return best; }
const dead = e => e.local ? e.dead > 0 : !!(e.flags & 1), safe = e => e.local ? e.shield > 0 || e.fall > 0 : !!(e.flags & 132), falling = e => e.local ? e.fall > 0 : !!(e.flags & 128), gy = e => town.height(e.x, e.z) + e.y;
function revive(e){ if (e === me) spec = null; paint(e); place(e, spawnAt(e)); Object.assign(e, { hp: 100, dead: 0, ammo: M.WP[e.wp % 10].mag, rel: 0, shield: 2, dance: 0, slow: 0, leap: 0, jv: 0, boost: 0, bn: 0, up: false, emote: 0, fall: 0, flow: null, fk: '', poi: 0, poiV: 0, hack: 0 }); if (M.is('br')) { e.fall = 1; e.y = 44 + e.ci % 4 * 3; e.shield = 0; } if (e === me) { const c = M.face(e); camYaw = me.ry = Math.atan2(c[0] - me.x, c[1] - me.z); camPitch = -.05; $('ko').classList.remove('on'); } }

// ---------- little effects ----------
const starTex = T.tex(64, 64, c => { c.translate(32, 32); c.fillStyle = '#ffe21f'; c.strokeStyle = '#1a1420'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = i * PI / 5; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); c.fill(); c.stroke(); });
const boomTex = T.tex(256, 256, c => { c.translate(128, 128); for (const [r, f] of [[122, '#ff7a1a'], [84, '#ffe21f'], [42, '#fff']]) { c.fillStyle = f; c.strokeStyle = '#1a1420'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i < 24; i++) { const q = i % 2 ? r * .62 : r, a = i * PI / 12; c.lineTo(Math.sin(a) * q, Math.cos(a) * q); } c.closePath(); c.fill(); if (r > 100) c.stroke(); } });
function puff(x, y, z, o){ o = o || {}; const s = T.sprite(o.tex || T.puffTex(), 1, 1, scene, [x, y, z]); if (o.color) s.material.color.set(o.color); fx.push({ o: s, t: 0, life: o.life || .6, v: o.v || [0, 1, 0], s0: o.s0 || .4, s1: o.s1 || 1.2, g: o.g || 0, spin: o.spin || 0 }); }
function burst(x, z, n, o){ const y = town.height(x, z) + .8; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), v = 3 + Math.random() * 4; puff(x, y, z, Object.assign({ v: [Math.cos(a) * v, 3 + Math.random() * 4, Math.sin(a) * v], g: 12, life: .8, s0: .5, s1: .35, spin: 6 }, o)); } }
function wave(x, z, r, color){ const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), ringMat(color)); m.material.side = THREE.DoubleSide; m.rotation.x = -PI / 2; m.position.set(x, town.height(x, z) + .35, z); scene.add(m); fx.push({ o: m, t: 0, life: .55, ring: r }); }
function stepFx(dt){ for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = f.t / f.life; if (k >= 1) { scene.remove(f.o); f.o.material.dispose(); if (f.ring) f.o.geometry.dispose(); fx.splice(i, 1); continue; } if (f.ring) { f.o.scale.setScalar(.5 + f.ring * (1 - (1 - k) * (1 - k))); f.o.material.opacity = 1 - k; } else { f.v[1] -= f.g * dt; f.o.position.x += f.v[0] * dt; f.o.position.y += f.v[1] * dt; f.o.position.z += f.v[2] * dt; const s = f.s0 + (f.s1 - f.s0) * k; f.o.scale.set(s, s, 1); f.o.material.opacity = 1 - k * k; f.o.material.rotation += f.spin * dt; } } }


const balls = [], ballGeo = new THREE.SphereGeometry(.13, 8, 6), ballMats = {}, ballMat = c => ballMats[c] = ballMats[c] || new THREE.MeshBasicMaterial({ color: c }), ballInk = new THREE.MeshBasicMaterial({ color: 0x1a1420, side: THREE.BackSide });
for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(ballGeo, ballMat(0xffd02a)), k = new THREE.Mesh(ballGeo, ballInk); k.scale.setScalar(1.35); m.add(k); m.visible = false; scene.add(m); balls.push({ m, on: false }); }
function muzzle(e){ const s = Math.sin(e.ry), c = Math.cos(e.ry); return [e.x + s * .85 - c * -.1, gy(e) + 1.02, e.z + c * .85 + s * -.1]; }
function tracer(e, to, hit, side){ const w = M.WP[e.wp % 10], b = balls.find(q => !q.on); e.kick = 1; if (!b) { if (w.splash) splash(e, to, e.wp); return; } const a = muzzle(e); if (side) { a[0] -= Math.cos(e.ry) * side; a[2] += Math.sin(e.ry) * side; } const d = hyp(to[0] - a[0], to[1] - a[1], to[2] - a[2]) || .1; Object.assign(b, { on: true, a, to, t: 0, T: Math.min(d / w.v, 3), hit, e, w: e.wp, arc: w.spray ? .5 : 0 }); b.m.material = ballMat(w.b[0]); b.m.visible = true; b.m.position.set(...a); b.m.lookAt(...to); b.m.scale.set(w.b[1], w.b[1], w.b[2]); }
function stepBalls(dt){ for (const b of balls) if (b.on) { b.t += dt; const k = Math.min(1, b.t / b.T), w = M.WP[b.w % 10], p = b.m.position; p.set(b.a[0] + (b.to[0] - b.a[0]) * k, b.a[1] + (b.to[1] - b.a[1]) * k + Math.sin(k * PI) * b.arc, b.a[2] + (b.to[2] - b.a[2]) * k); if (w.splash && Math.random() < dt * 40) puff(p.x, p.y, p.z, { s0: .35, s1: .9, life: .45, v: [0, .6, 0], color: 0xffe0b0 }); if (k >= 1) { b.on = false; b.m.visible = false; if (w.splash) splash(b.e, b.to, b.w); else if (b.to[3]) puff(b.to[0], b.to[1], b.to[2], { color: b.hit ? 0xff8a3c : w.b[0], s0: .2, s1: w.spray ? 1 : .7, life: .25, v: [0, .5, 0] }); } } }
// a rocket lands: everybody sees it, only the shooter's phone deals the damage (also to the shooter, that is your own fault)
function splash(e, p, wp){
  const w = M.WP[wp % 10], q = w.splash; puff(p[0], p[1] + .3, p[2], { tex: boomTex, s0: 1, s1: q * 1.1, life: .35, v: [0, 0, 0] }); wave(p[0], p[2], q, 0xff7a1a); burst(p[0], p[2], 5); if (me) boom(clamp(1 - hyp(p[0] - me.x, p[2] - me.z) / 50, 0, .7));
  if (!e.local || ents.get(e.id) !== e || !live()) return; ents.forEach(v => { if (dead(v) || (v !== e && !M.foe(e, v))) return; const d = hyp(v.x - p[0], gy(v) + .9 - p[1], v.z - p[2]); if (v === e) { if (d < q * .75) hurt(e, e.id, 45 * (1 - .5 * d / q), 0, 0, wp % 10); } else if (d < q) hit(e, v, w.dmg * M.RAR[Math.floor(wp / 10)].k * (1 - .6 * d / q) * (e.bot ? .5 : 1), wp % 10); });
}

// ---------- traffic: position depends only on the time of day, so it is the same on every phone ----------
const cars = []; let train = null;
function pathOf(a){ const p = []; let L = 0; for (let i = 0; i < a.length; i += 2) { if (i) L += hyp(a[i] - a[i - 2], a[i + 1] - a[i - 1]); p.push([a[i], a[i + 1], L]); } return { p, L }; }
function along(P, s){ s = clamp(s, 0, P.L - .01); let i = 1; while (P.p[i][2] < s) i++; const a = P.p[i - 1], b = P.p[i], k = (s - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
function wagon(head){ const g = new THREE.Group(), r = T.mat(0xe0262f), w = T.mat(0xf6f4f0), k = T.mat(0x2a2632), gl = T.mat(0x6fc3ee); T.box(2.3, 1.1, 7, r, g, [0, 1.05, 0], null, .15); T.box(2.3, 1.1, 7, w, g, [0, 2.1, 0], null, .22); for (const x of [-1.17, 1.17]) for (let z = -2.6; z <= 2.7; z += 1.3) T.box(.05, .7, .95, gl, g, [x, 2.15, z], null, .02); T.box(1.9, .5, 6.4, k, g, [0, .35, 0], null, .05); if (head) { T.box(1.7, .8, .1, gl, g, [0, 2.15, 3.5], null, .03); for (const x of [-.8, .8]) T.ball(T.mat(0xfff6b8), g, [x, 1, 3.5], [.2, .2, .1]); } return solidify(g); }

function buildTraffic(M){
  const cols = [0xc9ccd4, 0x2f5f9e, 0x3b3f4a, 0xffffff, 0xb23a3a, 0x7f8a94]; M.cars.slice(0, 7).forEach((a, i) => { const P = pathOf(a); for (const dir of [1, -1]) { const g = carModel(cols[(i * 2 + (dir > 0)) % 6], (i + dir) % 3 === 0); scene.add(g); cars.push({ g, P, dir, v: 7 + (i % 3) * 1.5, off: i * 23 + (dir > 0 ? 0 : 40), x: 0, z: 0 }); } });
  train = { P: pathOf(M.rail[0]), w: [0, 1, 2, 3].map(i => { const g = wagon(i === 0); scene.add(g); return g; }) };
}
function stepTraffic(){
  const t = now() / 1000;
  cars.forEach(c => { const s = (t * c.v + c.off) % c.P.L, q = along(c.P, c.dir > 0 ? s : c.P.L - s), a = q[2] + (c.dir > 0 ? 0 : PI); c.x = q[0] - Math.cos(a) * .85; c.z = q[1] + Math.sin(a) * .85; c.a = a; const k = clamp(Math.min(s, c.P.L - s) / 4, .01, 1); c.k = k; c.g.scale.setScalar(k); const h = town.height(c.x, c.z), f = town.height(c.x + Math.sin(a), c.z + Math.cos(a)); c.g.position.set(c.x, h + .06, c.z); c.g.rotation.set(-Math.atan2(f - h, 1), a, 0, 'YXZ'); });
  const s0 = (t % 26) * 36 - 20; train.w.forEach((g, i) => { const s = s0 - i * 7.5; g.visible = s > 0 && s < train.P.L; if (!g.visible) return; const q = along(train.P, s); g.position.set(q[0], town.height(q[0], q[1]) + .1, q[1]); g.rotation.y = q[2]; });
}

// ---------- round ----------
const lenOf = m => (M.LIST[m] || M.LIST[0]).len, endOf = (r, m, e) => Math.min(r + lenOf(m) * 1000, e || Infinity), active = (r, m, e) => r > 0 && now() < endOf(r, m === undefined ? W.m : m, m === undefined ? W.e : e) + PODIUM * 1000 && r < now() + 8000, timeLeft = () => (endOf(W.r, W.m, W.e) - now()) / 1000, live = () => state === 'play' && timeLeft() > 0, since = () => (now() - W.r) / 1000;
function startRound(r){
  W.r = r; W.e = 0; W.win = ''; overShown = 0; for (const k in ghosts) delete ghosts[k]; zones.splice(0).forEach(z => scene.remove(z.o)); clearLobs(); taken.clear(); M.reset(); $('hud').dataset.m = M.mode().id;
  ents.forEach(e => { e.k = {}; e.ku = {}; e.pts = e.lv = e.arm = e.wp = 0; if (e.local) { e.pk = []; e.deaths = 0; e.ult = 0; revive(e); } });
  if (state === 'podium') endPodium(); if (state === 'play') { snd('airhorn'); big(M.mode().go, 1700); if (M.is('ctf') && M.team(me) < 2) toast('Du bist Team ' + M.TEAM[M.team(me)].n); if (M.is('br')) toast('Ab nach unten, such dir Waffen!'); }
}
const endRound = win => { if (!W.e && live()) { W.e = now() + 300; W.win = String(win); } }, packW = r => [r, W.bots, W.v, W.m, r ? W.e : 0, r ? W.win : ''];
function merge(w){
  if (!Array.isArray(w)) return; const r = +w[0], b = num(w[1], 0, MAXB) | 0, v = num(w[2], 0, 1e6), m = num(w[3], 0, M.LIST.length - 1) | 0, e = num(w[4], 0, 1e15), run = !!me && active(W.r);
  if (v > W.v || (v === W.v && (b > W.bots || (b === W.bots && m > W.m && !run)))) { W.v = v; W.bots = b; if (!run) W.m = m; botUi(); }
  if (Number.isFinite(r) && r !== W.r && active(r, m, e) && r > doneR && !(active(W.r) && W.r <= r)) { W.m = m; if (me) startRound(r); else W.r = r; W.e = e; W.win = String(w[5] || '').slice(0, 60); botUi(); }
}
// w: weapon index, undefined = ulti, -1 = surroundings
function hurt(v, by, d, dx, dz, w, why){
  if (!v || !v.local || v.dead > 0 || v.shield > 0 || v.fall > 0 || v.leap > 0 || timeLeft() <= 0 || !(d > 0)) return; const o = ents.get(by); if (o && o !== v && !M.foe(o, v)) return; stopEmote(v); if (v.arm > 0 && why !== 'zone') { const a = Math.min(v.arm, d); v.arm -= a; d -= a; } v.hp -= d; v.hurtT = clock; if (dx) { v.kx += dx; v.kz += dz; }
  if (v === me) { shake = Math.max(shake, .12 + d * .006); const q = $('hurt'); q.style.opacity = clamp(.35 + d / 90, 0, 1); clearTimeout(hurt.t); hurt.t = setTimeout(() => q.style.opacity = 0, 130); blip(240, 120, .09, .22, 'sawtooth'); }
  if (v.hp > 0) return; const br = M.is('br'), n = br ? M.alive().length : 0; v.hp = 0; v.dead = br ? 1e9 : M.is('ctf') ? 10 : 3.2; v.deaths++; v.boost = v.dance = v.arm = 0; if (br) v.lv = clamp(Math.round(since() * 10), 2, 9999); const c = by && by !== v.id && by.length < 60 ? by : ''; if (c) { v.k[c] = (v.k[c] || 0) + 1; if (w === undefined) v.ku[c] = (v.ku[c] || 0) + 1; }
  if (M.is('gun') && v.lv > 0 && (w === M.MELEE || !c)) M.level(v, -1); poof(v); M.fallen(v, v.x, v.z); feed(c, v); if (c) reward(c, w !== undefined);
  if (v === me) { firing = false; closeAll(); koAt = clock; $('koBy').textContent = why === 'zone' ? 'Die Zone hat dich erwischt' : o && c ? CH[o.ci].n + ' hat dich erwischt' : 'Selber schuld'; $('koC').textContent = br ? 'Platz ' + n + ' von ' + M.parts().length : ''; $('ko').classList.add('on'); snd('trapSnap'); if (br) spec = o && c ? o.id : ''; }
}
// somebody who runs on this phone got a K.O.
function reward(by, weapon){ const e = ents.get(by); if (!e || !e.local || !M.is('gun') || timeLeft() <= 0) return; if (weapon) M.level(e, 1); else if (e === me) toast('Ulti-K.O. zählt nicht für die Stufen'); }
function poof(v){ const y = gy(v) + 1; puff(v.x, y + .3, v.z, { tex: boomTex, s0: 1, s1: 3.6, life: .4, v: [0, 0, 0] }); burst(v.x, v.z, 9, { tex: starTex }); for (let i = 0; i < 6; i++) puff(v.x + Math.random() - .5, y + Math.random() - .5, v.z + Math.random() - .5, { s0: .8, s1: 1.8, life: .7 }); if (me) boom(clamp(1.1 - hyp(v.x - me.x, v.z - me.z) / 45, .05, .8)); }
function feed(by, v){ const e = ents.get(by), d = document.createElement('div'), s = (n, c) => { const q = document.createElement('b'); q.textContent = n; q.style.color = c; return q; }; if (e) d.append(s(CH[e.ci].n, CH[e.ci].c), ' ⟶ '); d.append(s(CH[v.ci].n, CH[v.ci].c)); if (!e) d.append(' K.O.'); if (e === me || v === me) d.className = 'mine'; $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 5000); if (me && by === me.id && v !== me) { if (!M.is('gun')) big(M.is('br') ? 'K.O.!' : 'K.O.!  +100', 900); me.ult = Math.min(1, me.ult + (M.is('br') ? .1 : .2)); snd('ding'); } }

// ---------- shooting ----------
const outHits = []; let hitSeq = 1; const seenHit = new Map();
function hit(e, v, d, w){ if (!M.foe(e, v)) return; d = Math.round(d); if (d < 1) return; if (e.local && !safe(v)) e.ult = Math.min(1, e.ult + d / (M.is('br') ? 600 : 260)); if (v.local) hurt(v, e.id, d, 0, 0, w); else { outHits.push([hitSeq++, e.id, v.id, d, w]); if (outHits.length > 14) outHits.shift(); } if (e === me) { const h = $('cross'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); tick(); } }
const sees = (e, v) => { const a = [e.x, gy(e) + 1.25, e.z], b = [v.x, gy(v) + 1, v.z], d = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return town.ray(...a, (b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d, d) >= d - .5; };
const fwd = new THREE.Vector3();
function findAim(){ aim = null; const w = M.WP[me.wp % 10]; let best = 1; if (me.dead <= 0) ents.forEach(v => { if (v === me || dead(v) || falling(v) || !M.foe(me, v) || hyp(v.x - me.x, v.z - me.z) > w.range) return; const dx = v.x - cam.position.x, dy = gy(v) + .95 - cam.position.y, dz = v.z - cam.position.z, d = hyp(dx, dy, dz); if (d < 1.2) return; const c = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / d, a = Math.acos(clamp(c, -1, 1)), lim = Math.atan(.75 / d) + (touch ? .055 : .012) * w.as, q = a / lim; if (q < best && sees(me, v)) { best = q; aim = v; } }); $('cross').classList.toggle('on', !!aim); }
const noise = (e, k) => { const q = M.WP[e.wp % 10].s; blip(q[0], q[1], q[2], q[3] * k, q[4], !!q[5]); };
function shootMe(){
  stopEmote(me); if (me.dead > 0 || me.fall > 0 || me.rel > 0 || me.cdF > 0 || me.dance > 0 || me.leap > 0 || emK > .12) return; const w = M.WP[me.wp % 10], pw = M.RAR[Math.floor(me.wp / 10)].k, id = me.wp % 10; me.cdF = w.rate; me.shots++; if (w.mag && --me.ammo <= 0) me.rel = w.rel; me.shield = 0; findAim(); let to; const side = id === 1 ? (me.shots % 2 ? .5 : -.1) : 0;
  if (w.melee || w.spray) { // everybody in a short cone in front
    const sp = w.melee ? 1.05 : .34; ents.forEach(v => { if (dead(v) || !M.foe(me, v)) return; const dx = v.x - me.x, dz = v.z - me.z, d = hyp(dx, dz); if (d < w.range && Math.abs(gy(v) - gy(me)) < 3 && Math.abs(wrap(Math.atan2(dx, dz) - me.ry)) < sp + .5 / (d + .3) && sees(me, v)) hit(me, v, w.dmg * pw, id); });
    if (w.melee) { me.kick = 1.6; slash(me); } else { const a = me.ry + (Math.random() - .5) * w.spread, m = [me.x, gy(me) + 1.05, me.z], dx = Math.sin(a), dz = Math.cos(a), dy = clamp(fwd.y, -.4, .5), d = town.ray(...m, dx, dy, dz, w.range); tracer(me, [m[0] + dx * d, m[1] + dy * d, m[2] + dz * d, 1]); } }
  else if (aim) { const v = aim, d = hyp(v.x - me.x, v.z - me.z), p = clamp(.75 / (d * w.spread), 0, 1); let n = 0; for (let i = 0; i < w.pel; i++) { const ok = Math.random() < p; if (ok) n++; if (i < 5) { const q = ok ? .3 : .3 + d * w.spread; to = [v.x + (Math.random() - .5) * q, gy(v) + .7 + Math.random() * .6 + (ok ? 0 : (Math.random() - .5) * q), v.z + (Math.random() - .5) * q, 1]; tracer(me, to, ok, side); } } if (n && !w.splash) hit(me, v, w.dmg * n * pw * (d > w.far ? .64 : 1), id); }
  else for (let i = 0; i < Math.min(5, w.pel); i++) { const sp = w.spread * (w.pel > 1 ? 1.6 : 1), x = fwd.x + (Math.random() - .5) * sp, y = fwd.y + (Math.random() - .5) * sp, z = fwd.z + (Math.random() - .5) * sp, o = cam.position, s0 = camD + .6, L = w.range + 5, p = [o.x + x * s0, o.y + y * s0, o.z + z * s0], d = town.ray(...p, x, y, z, L); const q = [p[0] + x * d, p[1] + y * d, p[2] + z * d], m = [me.x, gy(me) + 1.05, me.z], l = hyp(q[0] - m[0], q[1] - m[1], q[2] - m[2]) || 1, k = town.ray(...m, (q[0] - m[0]) / l, (q[1] - m[1]) / l, (q[2] - m[2]) / l, l); to = k < l - .3 ? [m[0] + (q[0] - m[0]) * k / l, m[1] + (q[1] - m[1]) * k / l, m[2] + (q[2] - m[2]) * k / l, 1] : [...q, d < L ? 1 : 0]; tracer(me, to, false, side); }
  noise(me, 1);
}
function slash(e){ const s = Math.sin(e.ry), c = Math.cos(e.ry); for (let i = -2; i < 3; i++) { const a = i * .35; puff(e.x + Math.sin(e.ry + a) * 1.6, gy(e) + 1.1 + i * .12, e.z + Math.cos(e.ry + a) * 1.6, { s0: .45, s1: .15, life: .22, v: [s, 0, c], color: 0xf4f8ff }); } }
function ghostShot(e){ const w = M.WP[e.wp % 10]; if (me) noise(e, clamp(.75 - hyp(e.x - me.x, e.z - me.z) / (e.wp % 10 === 6 ? 90 : 45), 0, .6)); if (w.melee) { e.kick = 1.6; slash(e); return; } for (let i = 0; i < Math.min(4, w.pel); i++) { const sp = w.pel > 1 || w.spray ? w.spread : 0, cp = Math.cos(e.pitch), a = e.ry + (Math.random() - .5) * sp, dx = Math.sin(a) * cp, dy = Math.sin(e.pitch) + (Math.random() - .5) * sp, dz = Math.cos(a) * cp, m = [e.x, gy(e) + 1.05, e.z], L = Math.min(w.range, w.splash ? 70 : 45), d = town.ray(...m, dx, dy, dz, L); tracer(e, [m[0] + dx * d, m[1] + dy * d, m[2] + dz * d, d < L ? 1 : 0]); } }

// ---------- ultis ----------
function cast(e){
  if (e.ult < 1 || e.dead > 0 || e.fall > 0 || e.leap > 0 || !live()) return; stopEmote(e); e.ult = 0; const s = CH[e.ci].s; let x = e.x, z = e.z, tg = '';
  if (s === 'maustheo') { e.leap = 1.3; if (e === me) { e.dx = Math.sin(camYaw); e.dz = Math.cos(camYaw); } } else if (s === 'hofmaus') { e.leap = .8; e.bn = 3; if (e === me && hyp(joy.x, joy.y) < .2) { e.dx = Math.sin(camYaw); e.dz = Math.cos(camYaw); } }
  else if (s === 'paularendt' || s === 'las' || s === 'babys') { const far = s === 'las' ? 52 : s === 'babys' ? 38 : 26; if (e === me) { findAim(); const o = cam.position, d = town.ray(o.x + fwd.x * camD, o.y + fwd.y * camD, o.z + fwd.z * camD, fwd.x, fwd.y, fwd.z, far) + camD - .5; x = o.x + fwd.x * d; z = o.z + fwd.z * d; if (aim && s !== 'paularendt') { x = aim.x; z = aim.z; } e.kick = 1.6; } else { const v = ents.get(e.tg); if (v) { x = v.x; z = v.z; } } }
  else if (s === 'sm') { let b = 1e9; ents.forEach(v => { if (!M.foe(e, v) || dead(v) || safe(v)) return; const d = hyp(v.x - e.x, v.z - e.z), f = Math.abs(wrap(Math.atan2(v.x - e.x, v.z - e.z) - e.ry)); if (d < 26 && d + f * 14 < b && sees(e, v)) { b = d + f * 14; tg = v.id; } }); if (!tg) { e.ult = .7; if (e === me) toast('Keiner in Reichweite'); return; } }
  act(e, x, z, 0, tg);
}
function act(e, x, z, kind, tg){ e.a = [e.a[0] + 1, e.ci, +x.toFixed(1), +z.toFixed(1), +e.ry.toFixed(2), kind, tg || '']; ability(e, e.a); }
function zone(kind, x, z, r, life, own, dps){
  const o = new THREE.Group(); o.position.set(x, town.height(x, z), z); const parts = [];
  if (kind === 'cloud') for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt(i / 13) * r * .85; const s = T.sprite(T.puffTex(), 3.6, 3.6, o, [Math.cos(a) * q, 1 + (i % 3) * .55, Math.sin(a) * q]); s.material.color.set(i % 2 ? 0xe9b6ff : 0xc9f59a); s.material.opacity = me && own === me.id ? .22 : .68; }
  else { for (const [k, c] of kind === 'rain' ? [[1, 0x1a1420], [.95, 0xff9900]] : [[1.05, 0x1a1420], [1, 0x4fb8f5], [.6, 0xa9e2ff]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * k, 32), new THREE.MeshBasicMaterial({ color: c, transparent: kind === 'rain', opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); m.rotation.x = -PI / 2; m.position.y = .25; m.renderOrder = 3; o.add(m); } if (kind === 'rain') for (let i = 0; i < 12; i++) { const p = parcel.clone(), a = i * 2.4, q = Math.sqrt(i / 12) * r * .9; p.position.set(Math.cos(a) * q, 14 + i * 2.4, Math.sin(a) * q); p.rotation.set(i, i * 2, 0); o.add(p); parts.push(p); } }
  scene.add(o); zones.push({ kind, x, z, r, end: clock + life, o, own, dps, parts });
}
const parcel = (() => { const g = new THREE.Group(); T.box(1.05, .8, .85, T.mat(0xc08a4e), g, null, null, .04); T.box(.16, .82, .87, T.mat(0x3a3f4a), g, null, null, .02).userData.noOutline = true; return solidify(g); })();
function ability(e, a){
  const s = CH[e.ci].s, x = num(a[2], -150, 150), z = num(a[3], -150, 150), near = me ? clamp(1.2 - hyp(me.x - x, me.z - z) / 45, 0, 1) : 0, H = town.height(x, z), slam = a[5] === 1, bounce = a[5] === 2;
  if (bounce) say(e, 'NÖ!'); else if (!slam) say(e, s === 'benjio' ? 'Du bist gehackt!' : CH[e.ci].a + (CH[e.ci].a.endsWith('!') ? '' : '!'));
  const hitR = (r, d, f) => ents.forEach(v => { if (!v.local || !M.foe(e, v) || v.fall > 0 || Math.abs(gy(v) - H) > 7) return; const dx = v.x - x, dz = v.z - z, q = hyp(dx, dz) || 1; if (q < r) { if (f && !(v.shield > 0)) f(v, dx / q, dz / q, q); hurt(v, e.id, d); } });
  if (slam) { wave(x, z, 8, 0x5fa8f0); wave(x, z, 5, 0xffffff); puff(x, H + 1, z, { tex: boomTex, s0: 2, s1: 8, life: .45, v: [0, 0, 0] }); hitR(7.5, 95, (v, dx, dz) => { v.kx = dx * 14; v.kz = dz * 14; }); boom(near); }
  else if (bounce) { wave(x, z, 7.5, 0xf5b921); wave(x, z, 4.5, 0xffffff); puff(x, H + .8, z, { tex: boomTex, s0: 1.5, s1: 6, life: .35, v: [0, 0, 0] }); burst(x, z, 7); hitR(7, 48, (v, dx, dz) => { v.kx = dx * 13; v.kz = dz * 13; }); boom(near); if (e === me) shake = .35; }
  else if (s === 'babys') { carrots(e, x, z); near > .2 && snd('whoosh'); }
  else if (s === 'las') { bananas(e, x, z); snd('whoosh'); }
  else if (s === 'globulus') { wave(x, z, 11, 0xff2bd6); wave(x, z, 8, 0x1fe5ff); hitR(11, 45, v => { v.dance = 2.6; }); near > .2 && snd('techno', 140, 2.6); }
  else if (s === 'mausblair') { zone('cloud', x, z, 7.5, 10, e.id, 12); near > .2 && snd('whoosh'); }
  else if (s === 'sadrick') { zone('tears', x, z, 7, 8, e.id, 22); near > .2 && snd('sniff'); }
  else if (s === 'paularendt') { zone('rain', x, z, 6, 3, e.id, 55); near > .2 && snd('whoosh'); }
  else if (s === 'benjio') {
    wave(x, z, HACKR, 0x39ff6a); wave(x, z, HACKR * .6, 0x0a2b14); near > .2 && snd('recordScratch'); if (me && near > .2) for (let i = 0; i < 6; i++) setTimeout(() => blip(300 + (i * 397) % 1300, 180 + (i * 211) % 900, .07, .1 * near, 'square'), i * 70);
    ents.forEach(v => { if (!M.foe(e, v) || dead(v) || safe(v) || hyp(v.x - x, v.z - z) > HACKR || Math.abs(gy(v) - H) > 9) return; for (let i = 0; i < 5; i++) puff(v.x + Math.random() - .5, gy(v) + 1 + Math.random(), v.z + Math.random() - .5, { tex: bitTex, s0: .5, s1: .7, life: 1.2, v: [0, 1.3, 0] }); if (v.local) { v.hack = HACKT; hurt(v, e.id, 20); if (v === me && v.dead <= 0) { hackSeed = Math.random() * 1e4 | 0; toast('Benjio hat dich gehackt!'); } } });
  }
  else if (s === 'sm') { const v = ents.get(String(a[6])); if (v && M.foe(e, v)) { wave(v.x, v.z, 3, 0x8f5fd6); for (let i = 1; i < 9; i++) puff(x + (v.x - x) * i / 9, H + 1.2, z + (v.z - z) * i / 9, { color: 0xb98cff, s0: .5, s1: .9, life: .5 }); if (v.local && !(v.shield > 0)) { const dx = x - v.x, dz = z - v.z, d = hyp(dx, dz) || 1; v.kx = dx / d * Math.min(80, d * 4.2); v.kz = dz / d * Math.min(80, d * 4.2); v.dance = .5; hurt(v, e.id, 75); } } near > .2 && snd('whoosh'); }
  else { burst(x, z, 7); near > .2 && snd('whoosh'); }
}

// ---------- thrown things: carrots fly straight like darts, bananas in a high arc. Every phone works out the hits on its own figures. ----------
const HACKR = 17, HACKT = 4.2, POISON = [5, 8], lobs = []; let hackSeed = 0;
const bitTex = T.tex(64, 64, c => { c.fillStyle = '#39ff6a'; for (const [x, y] of [[8, 8], [24, 8], [40, 24], [8, 40], [24, 24], [40, 48], [48, 8]]) c.fillRect(x, y, 13, 13); });
const carrotM = (() => { const g = new THREE.Group(), o = T.mat(0xff7a1a), l = T.mat(0x4fae3a); T.mesh(new THREE.ConeGeometry(.2, 1, 10), o, g, [0, 0, .1], null, [PI / 2, 0, 0]); for (const a of [-.5, 0, .5]) T.mesh(new THREE.ConeGeometry(.07, .5, 6), l, g, [Math.sin(a) * .16, .02, -.58], null, [-PI / 2, 0, a]); return solidify(g); })();
const bananaM = (() => { const g = new THREE.Group(), y = T.mat(0xffdd2e), k = T.mat(0x5a3a1c), n = 7; for (let i = 0; i < n; i++) { const a = -1.05 + i * .35, w = .2 - Math.abs(i - 3) * .028; T.ball(y, g, [Math.sin(a) * .75, .75 - Math.cos(a) * .75, 0], [.2, w, w], [0, 0, a]); } for (const a of [-1.3, 1.3]) T.ball(k, g, [Math.sin(a) * .75, .75 - Math.cos(a) * .75, 0], [.09, .08, .08]); return solidify(g); })();
function carrots(e, x, z){
  const p = muzzle(e), dx = x - p[0], dz = z - p[2], d = hyp(dx, dz) || 1, a0 = Math.atan2(dx, dz), up = clamp((town.height(x, z) + 1 - p[1]) / Math.max(d, 4), -.6, .8), n = new Map();
  for (let i = 0; i < 7; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .05, l = hyp(1, up), v = [Math.sin(a) / l, up / l, Math.cos(a) / l], o = carrotM.clone(); o.scale.setScalar(1.6); o.visible = false; scene.add(o); lobs.push({ k: 'c', e, own: e.id, o, p, v, L: town.ray(p[0], p[1], p[2], v[0], v[1], v[2], 44), s: 0, t: -i * .07, n }); }
}
function bananas(e, x, z){
  const p = muzzle(e), dx = x - p[0], dz = z - p[2], d = hyp(dx, dz) || 1, B = town.play;
  for (let i = 0; i < 3; i++) { const q = [0, 3.6, -3.6][i], X = clamp(x + dz / d * q + dx / d * (i ? 1.4 : 0), B[0], B[2]), Z = clamp(z - dx / d * q + dz / d * (i ? 1.4 : 0), B[1], B[3]), o = bananaM.clone(); o.visible = false; scene.add(o); lobs.push({ k: 'b', e, own: e.id, o, p, to: [X, town.height(X, Z) + .3, Z], T: .55 + d / 42, h: 3 + d * .17, t: -i * .16 }); }
}
function stepLobs(dt){
  for (let i = lobs.length - 1; i >= 0; i--) {
    const q = lobs[i]; q.t += dt; if (q.t < 0) continue; const o = q.o; o.visible = true; let end = false, own = ents.get(q.own) || q.e;
    if (q.k === 'b') {
      const k = Math.min(1, q.t / q.T); o.position.set(q.p[0] + (q.to[0] - q.p[0]) * k, q.p[1] + (q.to[1] - q.p[1]) * k + 4 * q.h * k * (1 - k), q.p[2] + (q.to[2] - q.p[2]) * k); o.rotation.set(q.t * 9, q.t * 5, q.t * 7);
      if (k >= 1) { end = true; const [x, y, z] = q.to; wave(x, z, 6, 0xffdd2e); puff(x, y + .8, z, { tex: boomTex, s0: 1.4, s1: 5.5, life: .38, v: [0, 0, 0] }); burst(x, z, 5, { color: 0xffe21f }); if (me) boom(clamp(1.1 - hyp(me.x - x, me.z - z) / 50, .04, .8)); ents.forEach(v => { if (!v.local || !M.foe(own, v) || v.fall > 0 || Math.abs(gy(v) - y) > 5) return; const dx = v.x - x, dz = v.z - z, d = hyp(dx, dz) || 1; if (d < 5.5) hurt(v, q.own, Math.round(72 - d * 7), dx / d * 11, dz / d * 11); }); }
    } else {
      for (let m = 0; m < 3 && !end; m++) {
        q.s += 38 * dt / 3; const x = q.p[0] + q.v[0] * q.s, y = q.p[1] + q.v[1] * q.s, z = q.p[2] + q.v[2] * q.s; o.position.set(x, y, z);
        for (const v of ents.values()) { if (v === own || !M.foe(own, v) || dead(v) || falling(v) || hyp(v.x - x, v.z - z) > .8 || Math.abs(gy(v) + .95 - y) > 1.25) continue; end = true; puff(x, y, z, { color: 0x8be04a, s0: .4, s1: 1.4, life: .45 }); const c = (q.n.get(v.id) || 0) + 1; q.n.set(v.id, c); if (c <= 3) { v.poiV = clock + POISON[0]; if (v.local && !safe(v)) { const fresh = !(v.poi > 0); v.poi = POISON[0]; v.poiBy = q.own; hurt(v, q.own, 18); if (v === me && fresh && v.dead <= 0) toast('Vergiftet!'); } } break; }
        if (!end && q.s >= q.L) { end = true; if (q.L < 43) puff(x, y, z, { color: 0xff9a3c, s0: .2, s1: .8, life: .3 }); }
      }
      o.lookAt(o.position.x + q.v[0], o.position.y + q.v[1], o.position.z + q.v[2]); o.rotateZ(q.t * 14);
    }
    if (end) { scene.remove(o); lobs.splice(i, 1); }
  }
  ents.forEach(v => { if (v.poiV > clock && !dead(v) && Math.random() < dt * 7) puff(v.x + Math.random() - .5, gy(v) + .6 + Math.random() * 1.2, v.z + Math.random() - .5, { color: 0x8be04a, s0: .15, s1: .55, life: .7, v: [0, 1, 0] }); });
}
const clearLobs = () => lobs.splice(0).forEach(q => scene.remove(q.o));
// hacked: blocks of pixels over a part of the screen, the middle stays mostly free
const hk = $('hack').getContext('2d'); let hackT = 0, hackOn = false;
function drawHack(){
  const h = me && me.dead <= 0 && state === 'play' ? me.hack || 0 : 0; if (h <= 0) { if (hackOn) { hackOn = false; $('hack').style.display = 'none'; } return; }
  if (!hackOn) { hackOn = true; $('hack').style.display = 'block'; hackT = 0; } $('hack').style.opacity = Math.min(1, h / 1.1); if (clock < hackT) return; hackT = clock + .22; const W0 = 64, H0 = 30, step = Math.floor(clock / .22); let r = hackSeed; const R = () => (r = (r * 9301 + 49297) % 233280) / 233280, C = ['#0c3b1c', '#14692f', '#23b04c', '#39ff6a', '#0a1f12', '#0a1f12'];
  hk.clearRect(0, 0, W0, H0);
  for (let b = 0; b < 9; b++) { const cx = R() * W0, cy = R() * H0, s = 3 + R() * 5; if (Math.abs(cx - 32) < 9 && Math.abs(cy - 15) < 6) continue; for (let y = -s; y <= s; y++) for (let x = -s * 1.5; x <= s * 1.5; x++) { const X = Math.round(cx + x), Y = Math.round(cy + y), n = Math.sin(X * 12.9 + Y * 78.2 + b) * 43758.5, f = n - Math.floor(n); if (hyp(x / 1.5, y) > s * (.55 + f * .5) || (Math.abs(X - 32) < 6 && Math.abs(Y - 15) < 4)) continue; hk.fillStyle = C[(f * 97 + ((X * 7 + Y * 3 + step) % 11 === 0 ? 1 : 0) | 0) % 6]; hk.fillRect(X, Y, 1, 1); } }
}

// ---------- cheese pickups: which one is where follows from the round time ----------
const picks = [], taken = new Set();
function slotOf(i){ return Math.floor(((now() - W.r) / 1000 + i * 3) / 22); }
function stepPicks(dt){ for (let i = 0; i < 8; i++) { let p = picks[i]; if (!p) { p = picks[i] = { o: wedge.clone(), key: -1 }; scene.add(p.o); } const sl = slotOf(i), key = i * 1000 + sl; if (p.key !== key || p.r !== W.r) { p.key = key; p.r = W.r; const q = town.spot(Math.floor(W.r / 1000) % 9973 + sl * 17, i); p.x = q[0]; p.z = q[1]; p.y = town.height(p.x, p.z); } p.o.visible = state === 'play' && !M.is('br') && !taken.has(key); p.o.position.set(p.x, p.y + .8 + Math.sin(clock * 3 + i) * .14, p.z); p.o.rotation.y += dt * 2; } }

// ---------- simulation of everything that runs on this phone ----------
const pvec = { x: 0, z: 0 }, JUMPV = 7.6, JUMPG = 19; // jump: speed upwards and gravity, about 1.5 m high and .8 s long
function sim(e, mx, mz, dt){
  if (e.hack > 0) e.hack = Math.max(0, e.hack - dt);
  for (const k of ['dash', 'cdD', 'shield', 'boost', 'dance', 'slow', 'emote', 'ram', 'cdF']) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.dead > 0) { e.dead -= dt; e.spd = 0; if (e.dead <= 0) { e.dead = 0; if (timeLeft() > 0) revive(e); else e.dead = .1; } return; }
  if (e.fall > 0) { // parachute: steer freely over the roofs, land on the next free spot
    const m = Math.max(1, hyp(mx, mz)), B = town.play; e.vx = mx / m * 11; e.vz = mz / m * 11; e.x = clamp(e.x + e.vx * dt, B[0] + 3, B[2] - 3); e.z = clamp(e.z + e.vz * dt, B[1] + 3, B[3] - 3); e.spd = 0; e.y -= dt * 9;
    if (e.y <= 0) { e.y = 0; e.fall = 0; e.shield = 1.2; if (!town.free(e.x, e.z)) { const p = town.nearest(e.x, e.z); e.x = p[0]; e.z = p[1]; } for (let i = 0; i < 6; i++) puff(e.x + Math.random() - .5, gy(e) + .3, e.z + Math.random() - .5, { v: [Math.random() * 4 - 2, 1, Math.random() * 4 - 2], s1: 1.4 }); if (e === me) snd('whoosh'); } return; }
  if (e.rel > 0) { e.rel -= dt; if (e.rel <= 0) { e.rel = 0; e.ammo = M.WP[e.wp % 10].mag; } }
  if (clock - e.hurtT > 5 && e.hp < 100) e.hp = Math.min(100, e.hp + dt * M.mode().regen); if (live()) e.ult = Math.min(1, e.ult + dt / M.mode().ult);
  if (e.dance > 0) mx = mz = 0; const m = hyp(mx, mz); if (e.emote > 0 && (m > .15 || e.dash > 0 || e.leap > 0 || e.dance > 0)) stopEmote(e); if (m > 1) { mx /= m; mz /= m; } if (m > .1 && e.leap <= 0) { e.dx = mx / hyp(mx, mz); e.dz = mz / hyp(mx, mz); }
  const v = (e.bot ? SPEED * .8 : SPEED) * (e.boost > 0 ? 1.7 : 1) * (e.slow > 0 ? .5 : 1) * (M.carries(e) ? .9 : 1); let vx = mx * v, vz = mz * v;
  if (e.dash > 0) { vx = e.dx * 21; vz = e.dz * 21; } const hop = e.bn > 0, lt = hop ? .8 : 1.3; if (e.leap > 0) { if (hop && m > .2) { e.dx += (mx / hyp(mx, mz) - e.dx) * Math.min(1, dt * 6); e.dz += (mz / hyp(mx, mz) - e.dz) * Math.min(1, dt * 6); } const q = hop ? 9.5 * (e.bot || m > .2 || e.bn === 3 ? 1 : .3) : 15; vx = e.dx * q; vz = e.dz * q; }
  vx += e.kx; vz += e.kz; const kd = Math.exp(-5 * dt); e.kx *= kd; e.kz *= kd; const px = e.x, pz = e.z, n = Math.ceil(hyp(vx, vz) * dt / .3) || 1, B = town.play; pvec.x = e.x; pvec.z = e.z;
  for (let i = 0; i < n; i++) { const ox = pvec.x, oz = pvec.z; pvec.x += vx * dt / n; pvec.z += vz * dt / n; if (e.leap > 0) { pvec.x = clamp(pvec.x, B[0] + 1, B[2] - 1); pvec.z = clamp(pvec.z, B[1] + 1, B[3] - 1); } else town.collide(pvec, .42, ox, oz); }
  e.x = pvec.x; e.z = pvec.z; e.vx = (e.x - px) / dt; e.vz = (e.z - pz) / dt; e.spd = hyp(e.vx, e.vz);
  if (e.leap > 0) { e.jv = 0; e.leap -= dt; e.y = Math.sin(clamp(e.leap / lt, 0, 1) * PI) * (hop ? 5.5 : 11) + .01; e.up = true; if (e.leap > 0) return; e.leap = 0; }
  if (e.jv || (e.y > 0 && !e.up)) { e.y += e.jv * dt; e.jv -= JUMPG * dt; if (e.y <= 0) { e.y = e.jv = 0; for (let i = 0; i < 3; i++) puff(e.x + Math.random() * .6 - .3, gy(e) + .15, e.z + Math.random() * .6 - .3, { s0: .25, s1: .7, life: .35, v: [Math.random() * 2 - 1, .6, Math.random() * 2 - 1], color: 0xfff2dc }); } }
  if (e.up) { e.up = false; e.y = 0; if (town.isWall(e.x, e.z)) { const p = town.nearest(e.x, e.z); e.x = p[0]; e.z = p[1]; } act(e, e.x, e.z, hop ? 2 : 1); if (hop && --e.bn > 0 && live()) e.leap = .8; }
  if (!live()) return;
  for (const c of cars) if (c.k > .9 && e.ram <= 0 && Math.abs(c.x - e.x) < 4 && Math.abs(c.z - e.z) < 4) { const dx = e.x - c.x, dz = e.z - c.z, s = Math.sin(c.a), q = Math.cos(c.a); if (Math.abs(dx * s + dz * q) < 1.75 && Math.abs(dx * q - dz * s) < 1.05) { e.ram = 1.5; hurt(e, '', 40, s * 16, q * 16, -1); if (e === me) toast('Überfahren!'); } }
  for (const z of zones) if (z.own !== e.id && !(ents.has(z.own) && !M.foe(ents.get(z.own), e)) && hyp(z.x - e.x, z.z - e.z) < z.r && (z.kind !== 'rain' || z.end - clock < 2.3)) { if (z.kind !== 'cloud') e.slow = .25; if (clock > (e.zt || 0)) { const g = z.kind === 'cloud' ? .5 : .25; e.zt = clock + g; hurt(e, z.own, z.dps * g); if (e.dead > 0) return; } }
  if (e.poi > 0) { e.poi -= dt; if (clock > (e.pzt || 0)) { e.pzt = clock + .5; hurt(e, e.poiBy, POISON[1] * .5); if (e.dead > 0) return; } }
  if (e.ram <= 0) ents.forEach(o => { if (M.foe(o, e) && CH[o.ci].s === 'las' && (o.local ? o.boost > 0 : o.flags & 64) && !dead(o) && hyp(o.x - e.x, o.z - e.z) < 1.7) { e.ram = 1.2; const dx = e.x - o.x, dz = e.z - o.z, d = hyp(dx, dz) || 1; hurt(e, o.id, 70, dx / d * 22, dz / d * 22); } });
  for (const p of picks) if (p.o.visible && hyp(p.x - e.x, p.z - e.z) < 1.4 && !taken.has(p.key)) { taken.add(p.key); e.pk.push(p.key); if (e.pk.length > 4) e.pk.shift(); e.pts++; e.hp = Math.min(100, e.hp + 40); e.ult = Math.min(1, e.ult + .25); if (e === me) { snd('ding'); toast('Käse! +10, Leben und Ulti'); } }
}

// ---------- bots ----------
function botShot(e, v, d){
  const w = M.WP[e.wp % 10], id = e.wp % 10; e.cdF = Math.max(.2, w.rate * 1.3); if (w.mag && (e.ammo -= Math.max(1, Math.round(e.cdF / w.rate))) <= 0) e.rel = w.rel + .5; e.shots++; e.shield = 0;
  const ok = Math.random() < clamp((w.splash ? .75 : .55) - d * (id === 6 ? .006 : .014), .1, .45) * (w.melee ? 2 : 1), dm = clamp(30 * e.cdF * w.bot[2] * M.RAR[Math.floor(e.wp / 10)].k, 3, 60); if (w.melee) { e.kick = 1.6; slash(e); if (ok) hit(e, v, dm, id); }
  else { const q = ok ? 0 : 3; for (let i = 0; i < Math.min(3, w.pel); i++) tracer(e, [v.x + (Math.random() - .5) * (q || i * .6), gy(v) + (w.splash ? .2 : ok ? 1 : .3 + Math.random() * 2), v.z + (Math.random() - .5) * (q || i * .6), 1], ok); if (ok && !w.splash) hit(e, v, dm, id); }
  if (me) noise(e, clamp(.65 - hyp(e.x - me.x, e.z - me.z) / 40, 0, .5)); if (Math.random() < .12) e.react = clock + .7;
}
// Where to go comes from M.goal (enemy, flag, zone, loot); a flow field leads there. One field is worked out per frame at most.
function stepBots(dt){
  let budget = 1;
  ents.forEach(e => {
    if (!e.local || e === me) return; if (e.dead > 0 || e.fall > 0 || !live()) { sim(e, 0, 0, dt); return; } let mx = 0, mz = 0; if (e.bn > 0) { const v = ents.get(e.tg); if (v) { const d = hyp(v.x - e.x, v.z - e.z) || 1; mx = (v.x - e.x) / d; mz = (v.z - e.z) / d; } sim(e, mx, mz, dt); return; }
    if (clock > (e.scan || 0)) { e.scan = clock + .35 + Math.random() * .2; let b = 1e9, tg = null; ents.forEach(v => { if (!M.foe(e, v) || dead(v) || falling(v)) return; let d = hyp(v.x - e.x, v.z - e.z); if (v.id === e.tg) d *= .8; if (M.carries(v)) d *= .5; if (d < b) { b = d; tg = v; } }); const was = e.los; e.tg = tg ? tg.id : ''; e.los = !!tg && hyp(tg.x - e.x, tg.z - e.z) < Math.max(30, M.WP[e.wp % 10].bot[1] + 4) && sees(e, tg); if (e.los && !was) e.react = clock + .45 + Math.random() * .4; }
    if (budget && clock > e.think) { const g = e.goal = M.goal(e, ents.get(e.tg)); e.think = clock + .5; if (g && (g.key ? g.key !== e.fk || !e.flow : !e.los && clock > (e.bfsT || 0))) { budget = 0; e.bfsT = clock + 1.1; e.fk = g.key || ''; e.flow = e.flow || new Uint16Array(town.cells); const p = town.nearest(g.x, g.z); town.bfs(p[0], p[1], e.flow); e.tx = p[0]; e.tz = p[1]; } }
    const v = ents.get(e.tg), fight = v && e.los && !dead(v), G = e.goal, w = M.WP[e.wp % 10];
    if (fight) {
      const dx = v.x - e.x, dz = v.z - e.z, d = hyp(dx, dz) || 1; e.ry += wrap(Math.atan2(dx, dz) - e.ry) * Math.min(1, dt * 9); e.pitch = Math.atan2(gy(v) - gy(e), d); if (clock > (e.st || 0)) { e.st = clock + .6 + Math.random() * .9; e.sd = Math.random() < .5 ? -1 : 1; } const k = d > w.bot[1] ? .7 : d < w.bot[0] ? -.7 : 0, f = w.melee ? 1.4 : 1, sd = w.melee ? .25 : .8; mx = dx / d * k * f - dz / d * e.sd * sd; mz = dz / d * k * f + dx / d * e.sd * sd;
      if (clock > e.react && !(e.hack > 0) && e.cdF <= 0 && e.rel <= 0 && e.dance <= 0 && e.leap <= 0 && d < w.range) botShot(e, v, d);
      if (e.ult >= 1 && d < ({ paularendt: 20, sm: 20, babys: 22, las: 34, benjio: 14 }[CH[e.ci].s] || 8) && Math.random() < dt * 1.5) { e.dx = dx / d; e.dz = dz / d; cast(e); }
    }
    if (e.flow && G && (!fight || G.first)) {
      const s = town.step(e.flow, e.x, e.z), left = hyp(e.tx - e.x, e.tz - e.z); mx = mz = 0;
      if (left < 2) { if (left > .5) { mx = (e.tx - e.x) / left; mz = (e.tz - e.z) / left; } } else if (s && s[2] !== 65535) { const q = hyp(s[0] - e.x, s[1] - e.z) || 1; mx = (s[0] - e.x) / q; mz = (s[1] - e.z) / q; } else { const p = town.nearest(e.x, e.z), q = hyp(p[0] - e.x, p[1] - e.z) || 1; mx = (p[0] - e.x) / q; mz = (p[1] - e.z) / q; }
      if (!fight) { if (mx || mz) e.ry += wrap(Math.atan2(mx, mz) - e.ry) * Math.min(1, dt * 8); e.pitch *= .9; }
    }
    sim(e, mx, mz, dt);
  });
}

// ---------- room ----------
function num(v, a, b){ v = +v; return Number.isFinite(v) ? clamp(v, a, b) : 0; }
const flagsOf = e => (e.dead > 0 ? 1 : 0) | (e.dash > 0 ? 2 : 0) | (e.shield > 0 ? 4 : 0) | (e.emote > 0 ? 8 : 0) | (e.leap > 0 ? 16 : 0) | (e.dance > 0 ? 32 : 0) | (e.boost > 0 ? 64 : 0) | (e.fall > 0 ? 128 : 0);
// [x, z, yaw, flags, health, height, last ulti, [emote counter, emote], shots, pitch, [[killer, count, by ulti]], points, last pickups, weapon + 10 * rarity, level or time of death, armour]
const pack = e => [+e.x.toFixed(2), +e.z.toFixed(2), +wrap(e.ry).toFixed(2), flagsOf(e), Math.ceil(e.hp), +e.y.toFixed(1), e.a, [e.eq, e.em], e.shots, +e.pitch.toFixed(2), Object.entries(e.k).map(q => e.ku[q[0]] ? [...q, e.ku[q[0]]] : q), e.pts, e.pk, e.wp, e.lv, Math.ceil(e.arm)];
function unpack(e, d){
  if (!Array.isArray(d)) return; const b = [clock, num(d[0], -150, 150), num(d[1], -150, 150), num(d[2], -7, 7), num(d[5], 0, 60)], l = e.buf[e.buf.length - 1], f = num(d[3], 0, 255) | 0;
  const wp = num(d[13], 0, 39) | 0, dying = f & 1 && !(e.flags & 1) && e.n; if (dying) M.fallen(e, b[1], b[2]); e.wp = wp % 10 < M.WP.length ? wp : 0; e.lv = num(d[14], 0, 9999) | 0; e.arm = num(d[15], 0, 100); if (dying) poof(e); e.flags = f; e.hp = num(d[4], 0, 100); e.pitch = num(d[9], -1.5, 1.5); e.pts = num(d[11], 0, 999); e.buf.push(b); if (e.buf.length > 6) e.buf.shift(); if (!l || hyp(l[1] - b[1], l[2] - b[2]) > 9) { e.x = b[1]; e.z = b[2]; e.ry = b[3]; e.buf = [b]; }
  if (Array.isArray(d[10])) { const k = {}, u = {}; d[10].slice(0, 14).forEach(q => { if (Array.isArray(q) && typeof q[0] === 'string') { const i = q[0].slice(0, 60); k[i] = num(q[1], 0, 999); u[i] = num(q[2], 0, 999); } });
    if (e.n) for (const i in k) { const n = k[i] - (e.k[i] || 0); if (n > 0) { feed(i, e); reward(i, n > u[i] - (e.ku[i] || 0)); } } e.k = k; e.ku = u; const G = ghosts[e.id]; if (!e.n && G && Object.keys(G).every(i => (k[i] || 0) >= G[i])) delete ghosts[e.id]; } // back again with the same tally
  if (Array.isArray(d[12])) d[12].slice(0, 4).forEach(q => taken.add(num(q, 0, 1e6)));
  const sh = num(d[8], 0, 1e7); if (e.n && !(f & 1)) for (let i = 0, c = Math.min(2, sh - e.shots); i < c; i++) ghostShot(e); e.shots = sh;
  if (Array.isArray(d[6])) { const q = num(d[6][0], 0, 1e6); if (e.seen === undefined) e.seen = q; if (q > e.seen) { e.seen = q; ability(e, d[6]); } }
  const E = Array.isArray(d[7]) ? d[7] : [], eq = num(E[0], 0, 1e6), em = num(E[1], 0, emotes().length - 1) | 0; if (eq !== e.eq || !e.n) { e.em = em; e.emT = clock; if (e.n) { say(e, CH[e.ci].q[eq % 2]); if (f & 8) emoteSound(e); } } e.eq = eq; e.n = 1;
}
function glide(e, dt){
  const t = clock - .12, B = e.buf; if (!B.length) return; let i = B.length - 1; while (i > 0 && B[i][0] > t) i--; const a = B[i], b = B[i + 1], px = e.x, pz = e.z; let q = a; if (b) { const k = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1); q = [0, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, b[3], a[4] + (b[4] - a[4]) * k]; }
  const s = 1 - Math.exp(-24 * dt); e.x += (q[1] - e.x) * s; e.z += (q[2] - e.z) * s; e.y += (q[4] - e.y) * s; e.ry += wrap(q[3] - e.ry) * Math.min(1, dt * 16); e.vx = e.vx * .8 + (e.x - px) / dt * .2; e.vz = e.vz * .8 + (e.z - pz) / dt * .2; e.spd = hyp(e.vx, e.vz);
}
let all = [], inCode = [], peersIn = [], host = true, sent = 0, tickN = 0; const seenAt = new Map();
function readRoom(){
  all = []; const now = performance.now();
  if (room) for (const p of room.peers()) { if (p.sameTab) { rename(p.peer); continue; } const d = p.presence; if (p.kind !== 'viewer' || !d || d.v !== VER || typeof d.g !== 'string') continue; const s = seenAt.get(p.peer), fresh = !s || s.t !== d.t; if (fresh) seenAt.set(p.peer, { t: d.t, at: now }); if (now - seenAt.get(p.peer).at > 6000) continue; all.push({ id: p.peer, c: num(d.c, 0, 9) | 0, g: d.g.slice(0, 6), d, jt: num(d.j, 0, 1e15), fresh }); }
  inCode = code ? all.filter(p => p.g === code) : []; peersIn = inCode.filter(p => Array.isArray(p.d.e));
}
function rename(id){ if (id === myPeer) return; const old = myPeer; myPeer = id; if (me) { if (spec === old) spec = id; ents.delete(old); me.id = id; ents.set(id, me); ents.forEach(e => { if (e.k[old]) { e.k[id] = (e.k[id] || 0) + e.k[old]; delete e.k[old]; } }); } }
let late = 0, hadPeers = 0; // late = 1: came in late, was asleep or lost everybody, see q in the header
const br12 = () => M.is('br') && since() > M.LATE;
function net(){
  readRoom(); for (const p of peersIn) if (p.fresh) merge(p.d.w); if (!active(W.r)) { toLobby(); return; }
  if (hadPeers && !peersIn.length) late = 1; hadPeers = peersIn.length; const ids = peersIn.map(p => p.id), fit = [...(late ? [] : [myPeer]), ...peersIn.filter(p => !p.d.q).map(p => p.id)].sort(), low = fit[0] || [myPeer, ...ids].sort()[0], hostP = peersIn.find(p => p.id === low); host = low === myPeer;
  if (hostP && hostP.fresh && Array.isArray(hostP.d.w) && +hostP.d.w[0] === W.r) { W.e = num(hostP.d.w[4], 0, 1e15); W.win = String(hostP.d.w[5] || '').slice(0, 60); M.readF(hostP.d.f); }
  ents.forEach((e, id) => { if (e !== me && !e.bot && !ids.includes(id)) { if (state === 'play') toast(CH[e.ci].n + ' ist raus'); dropEnt(id); } });
  for (const p of peersIn) { let e = ents.get(p.id); if (e && e.ci !== p.c && clock - e.born > 1.5) { dropEnt(p.id); e = null; } if (!e) { e = newEnt(p.id, p.c, false); if (state === 'play' && since() > 5) toast(CH[p.c].n + ' ist dabei!'); } if (p.fresh) { unpack(e, p.d.e); if (Array.isArray(p.d.o) && Array.isArray(p.d.w) && p.d.w[0] === W.r) for (const q of p.d.o.slice(0, 12)) if (Array.isArray(q) && typeof q[0] === 'string' && Array.isArray(q[1]) && !ghosts[q[0]] && (q[0] === myPeer ? me && q[1].some(x => Array.isArray(x) && num(x[1], 0, 999) > (me.k[x[0]] || 0)) : !ents.has(q[0]) && !ids.includes(q[0]))) ghosts[q[0].slice(0, 60)] = Object.fromEntries(q[1].slice(0, 14).filter(Array.isArray).map(x => [String(x[0]).slice(0, 60), num(x[1], 0, 999)])); if (Array.isArray(p.d.h)) { const L = p.d.h.slice(0, 16), top = Math.max(0, ...L.map(q => num(q && q[0], 0, 1e9))), old = seenHit.get(p.id); if (old !== undefined) for (const q of L) if (Array.isArray(q) && q[0] > old) hurt(ents.get(String(q[2])), String(q[1]).slice(0, 60), num(q[3], 0, 160), 0, 0, num(q[4], 0, M.WP.length - 1) | 0); seenHit.set(p.id, Math.max(top, old || 0)); } } }
  if (host) {
    const used = new Set([myC, ...inCode.map(p => p.c)]), want = Math.min(W.bots, 10 - used.size), have = [];
    ents.forEach(e => { if (e.bot) { if (used.has(e.ci) || (have.length >= want && !br12())) dropEnt(e.id); else { if (!e.local) takeOver(e); have.push(e.ci); } } });
    for (let k = 0; have.length < want && k < 10 && !br12(); k++) { const c = (Math.floor(W.r / 1000) + k * 3) % 10; if (used.has(c) || have.includes(c)) continue; have.push(c); revive(newEnt('b~' + c, c, true)); }
  } else if (hostP && hostP.fresh && Array.isArray(hostP.d.b)) {
    const ok = new Set(); for (const b of hostP.d.b.slice(0, MAXB)) { if (!Array.isArray(b)) continue; const c = num(b[0], 0, 9) | 0, id = 'b~' + c; ok.add(id); const e = ents.get(id) || newEnt(id, c, false); if (e.local) { e.flags = flagsOf(e); e.local = false; e.seen = undefined; e.n = 0; e.buf.length = 0; } unpack(e, b[1]); } ents.forEach((e, id) => { if (e.bot && !ok.has(id)) dropEnt(id); });
  }
  if (room && performance.now() - sent > 60) { sent = performance.now(); const bots = [], G = me ? Object.entries(ghosts).slice(-12).map(([i, k]) => [i, Object.entries(k)]) : []; if (host) ents.forEach(e => { if (e.bot) bots.push([e.ci, pack(e)]); }); room.presence({ v: VER, g: code, j: joinT, t: ++tickN, c: myC, e: pack(me), w: packW(W.r), h: outHits, b: host ? bots : null, f: host ? M.packF() : null, o: G.length ? G : null, q: late || null }).catch(() => {}); }
}
// the last host left: go on with its bots exactly where they were
function takeOver(e){ e.local = true; e.a[0] = Math.max(e.a[0], e.seen || 0); e.dead = e.flags & 1 ? (M.is('br') ? 1e9 : M.is('ctf') ? 5 : 1.5) : 0; e.fall = e.flags & 128 ? 1 : 0; e.leap = e.jv = 0; if (!e.fall && e.y > 0) { e.y = 0; const p = town.nearest(e.x, e.z); e.x = p[0]; e.z = p[1]; } e.ammo = M.WP[e.wp % 10].mag; e.flow = null; e.fk = ''; e.buf.length = 0; }

// ---------- emotes (moves and sounds come from emotes.js) ----------
let emK = 0, emSnd = null; const oldEmotes = T.EMOTES.map((n, id) => ({ id, n, loop: true, len: 4 })), emotes = () => window.EMOTES ? EMOTES.list : oldEmotes;
function emoteSound(e){ if (!window.EMOTES || muted) return; try { const n = me ? clamp(1 - hyp(e.x - me.x, e.z - me.z) / 30, 0, 1) : 0; if (n > .08 && !(emSnd === me && e !== me)) { EMOTES.start(e.em, n); emSnd = e; } } catch (x) {} }
const stopEmSound = () => { if (emSnd) { emSnd = null; try { EMOTES.stop(); } catch (e) {} } };
function stopEmote(e){ if (e.emote > 0) e.emote = 0; }
function playEmote(id){ if (!me || state !== 'play' || me.dead > 0 || me.fall > 0 || me.leap > 0) return; const q = emotes().find(x => x.id === id) || emotes()[0]; firing = false; me.em = q.id; me.emT = clock; me.emote = q.loop ? 600 : q.len || 3; me.eq++; say(me, CH[me.ci].q[me.eq % 2]); emoteSound(me); }
function stepEmote(dt){ if (emSnd && (ents.get(emSnd.id) !== emSnd || !(emSnd.local ? emSnd.emote > 0 : emSnd.flags & 8))) stopEmSound(); const on = me.emote > 0 && state === 'play'; emK += ((on ? 1 : 0) - emK) * (1 - Math.exp(-(on ? 4.5 : 16) * dt)); if (emK < .004) emK = 0; }
function emoteBtn(){ if (!me || state !== 'play' || me.dead > 0) return; if (me.emote > 0) { stopEmote(me); return; } if (window.EmoteWheel) { if (EmoteWheel.isOpen()) EmoteWheel.close(); else { firing = false; EmoteWheel.open(); try { document.exitPointerLock(); } catch (e) {} } } else playEmote(me.ci % 10); }

// ---------- big map ----------
const wheelOff = () => { try { if (window.EmoteWheel && EmoteWheel.isOpen()) EmoteWheel.close(); } catch (e) {} }, mapOn = () => !!window.BigMap && BigMap.isOpen(), closeAll = () => { wheelOff(); if (mapOn()) BigMap.close(); };
function mapToggle(){ if (!window.BigMap || !me || state !== 'play') return; if (mapOn()) { BigMap.close(); return; } firing = false; wheelOff(); BigMap.open(); drawBig(); try { document.exitPointerLock(); } catch (e) {} }
// who shows up on the maps: everybody, but in Battle Royale only people close by or shooting, so you can hide
function dots(){ const L = [], br = M.is('br'), out = me.dead > 0 && br; ents.forEach(e => { if (e.shots !== e.shotN) { if (e.shotN !== undefined) e.shotT = clock; e.shotN = e.shots; } if (e === eye || dead(e)) return; const t = M.team(e); if (!br || out || hyp(e.x - eye.x, e.z - eye.z) < 38 || clock - (e.shotT || -9) < 2.5) L.push({ x: e.x, z: e.z, c: t < 2 ? M.TEAM[t].c : '#ff4a3d', n: CH[e.ci].n }); }); return L; }
const goodies = () => M.is('br') ? M.loot.filter(l => !taken.has(l.key) && hyp(l.x - eye.x, l.z - eye.z) < 60).map(l => ({ x: l.x, z: l.z, c: '#' + M.lootCol(l).toString(16).padStart(6, '0') })) : picks.filter(p => p.o.visible).map(p => ({ x: p.x, z: p.z, c: '#ffd21f' }));
function drawBig(){ try { BigMap.draw({ img: mini, play: town.play, me: { x: eye.x, z: eye.z, yaw: camYaw }, dots: [...goodies(), ...dots()], rings: M.rings(), flags: M.flags(), places: town.places || [], note: M.line()[0] }); } catch (e) { console.error(e); BigMap.close(); } }

// ---------- animation ----------
function animate(e, dt){
  const f = e.local ? flagsOf(e) : e.flags, H = town.height(e.x, e.z); e.g.position.set(e.x, H + e.y, e.z); e.sh.position.y = .06 - e.y; e.m.group.rotation.y = e.ry; e.bub.visible = !!(f & 4) && !(f & 128); paint(e); if (e.gunW !== e.wp % 10) setGun(e, e.wp % 10); if (f & 128 && !e.chute) e.g.add(e.chute = M.chute()); if (e.chute) e.chute.visible = !!(f & 128);
  if (e.say && clock > e.sayT) { e.g.remove(e.say); e.say.material.map.dispose(); e.say = null; }
  const d = hyp(e.x - cam.position.x, e.z - cam.position.z); e.g.visible = !(f & 1); if (!e.g.visible) return;
  // the figures are the most expensive thing in the picture: leave out who is not in view, and the ink lines of whoever is far away
  if (e !== eye) { const dx = e.x - cam.position.x, dy = H + e.y + 1 - cam.position.y, dz = e.z - cam.position.z, q = hyp(dx, dy, dz); if (q > 170 || (q > 5 && (dx * fwd.x + dy * fwd.y + dz * fwd.z) / q < viewCos)) { e.g.visible = false; e.kick = 0; return; } } if (!e.inkM) e.inkM = e.m.group.children.filter(o => o.isSkinnedMesh && o.material.isShaderMaterial); for (const o of e.inkM) o.visible = d < 48; if (e.ring) e.ring.position.y = .09 - e.y; e.m.group.visible = e !== eye || camD > 1.5;
  if (e.bars) { e.bars.rotation.y = Math.atan2(cam.position.x - e.x, cam.position.z - e.z); const c = Math.cos(e.bars.rotation.y), s = Math.sin(e.bars.rotation.y); e.b0.position.set(-.63, 0, 0); e.b1.position.set(-.59, 0, .02); e.b1.scale.x = Math.max(.001, 1.18 * e.hp / 100); e.bars.visible = d < 60; }
  const r = e.m.rig, sn = Math.sin(e.ry), cs = Math.cos(e.ry), vf = e.vx * sn + e.vz * cs, vs = e.vx * cs - e.vz * sn, s = clamp(e.spd / SPEED, 0, 1.7), dir = vf < -1 ? -1 : 1; e.ph += dt * (4 + Math.min(e.spd, 15) * 1.25) * dir; e.kick = Math.max(0, e.kick - dt * 9); const p = Math.sin(e.ph), q = Math.cos(e.ph), A = Math.abs; r.reset(); e.m.group.scale.set(1, 1, 1); const em = f & 8 && !(f & 176) && s < .3, W1 = e.wp % 10; e.gun.visible = !em && !(f & 176);
  if (f & 128) { const k = Math.sin(clock * 3 + e.ci) * .15; r.arm('L', .3, 2.75, .2, .35); r.arm('R', .3, 2.75, .2, .35); r.leg('L', .25 + k, .1, .3); r.leg('R', .1 - k, .1, .4); r.spine.rotation.x = .1; r.mouth('open', .8); }
  else if (f & 16 && CH[e.ci].s === 'hofmaus') { const k = Math.min(1, e.y / 3); r.leg('L', 1.35, .25, .15); r.leg('R', 1.35, .25, .15); r.spine.rotation.x = .1; r.arm('L', .5, 1.1, 1.5, .7); r.arm('R', .5, 1.1, 1.5, .7); e.m.group.scale.set(1.18 - .18 * k, .78 + .3 * k, 1.18 - .18 * k); r.mouth('open', 1); }
  else if (f & 16) { r.spine.rotation.x = .9; r.arm('L', 1.6, -.4, .1); r.arm('R', 1.6, -.4, .1); r.leg('L', -.7, .15, .3); r.leg('R', -.7, .15, .3); r.mouth('open', 1); }
  else if (f & 32) T.emote(r, 'disco', clock); else if (em) { if (window.EMOTES) try { EMOTES.pose(r, e.em, clock - e.emT, dt); } catch (x) {} else T.emote(r, T.EMOTES[e.em % 10], clock); }
  else {
    if (s > .08) { const k = Math.min(1, s * 1.15), tw = clamp(Math.atan2(vs, A(vf) + .01) * dir, -.9, .9); r.leg('L', p * 1.05 * k, .05, Math.max(0, q) * 1.4 * k + .12); r.leg('R', -p * 1.05 * k, .05, Math.max(0, -q) * 1.4 * k + .12); r.hips.rotation.y = tw * .8; r.spine.rotation.y = -tw * .8; r.root.position.y = A(q) * .08 * k; if (s > .9 && Math.random() < dt * (f & 66 ? 26 : 5)) puff(e.x - sn * .4, H + .2, e.z - cs * .4, { s0: .25, s1: .7, life: .4, v: [0, .8, 0], color: 0xfff2dc }); }
    r.spine.rotation.x = -e.pitch * .75 + (f & 2 ? .35 : .06) - e.kick * .05; if (W1 === 7) { r.arm('R', .15, 1.7 - Math.min(1, e.kick) * 1.1, .5, -.1); r.arm('L', .35, .5 + p * .4 * Math.min(1, s), .7, .1); } else { r.arm('R', W1 === 1 ? .02 : .08, 1.42 + e.kick * .12, .22, W1 === 1 ? .05 : -.25); r.arm('L', .02, (W1 === 1 ? 1.42 : 1.35) + e.kick * .12, W1 === 1 ? .22 : .5, W1 === 1 ? .05 : .65); } e.gun.position.z = -Math.min(1, e.kick) * .07; e.gun.rotation.x = W1 === 7 ? Math.min(1.6, e.kick) * .55 : 0; r.head.rotation.x = -e.pitch * .2; r.brows(-.35, 0); r.mouth(e.kick > .1 ? 'open' : 'smirk', .7);
  }
  if (e.y > .12 && !(f & 144)) { const k = Math.min(1, e.y / .7); r.leg('L', .95 * k, .1, 1.25 * k); r.leg('R', .3 * k, .1, .95 * k); } // jump: legs tucked up
  r.tick(clock, e.ci);
}

// ---------- camera ----------
let camD = 5, eye = null, spec = null, koAt = 0; // eye = whoever the camera follows: you, or somebody you watch after your K.O. in Battle Royale
function findEye(){
  eye = me; if (spec === null || me.dead <= 0 || clock - koAt < 2.2 || state !== 'play') return; let e = ents.get(spec); if (e && e !== me && dead(e)) { e.goneT = e.goneT || clock; if (clock - e.goneT < 1.2) { eye = e; return; } } if (!e || e === me || dead(e)) { e = M.alive()[0]; spec = e ? e.id : ''; } if (e) { e.goneT = 0; eye = e; } $('ko').classList.remove('on');
}
function watch(d){ if (spec === null) return; const L = M.alive().filter(e => e !== me); if (!L.length) return; const i = L.findIndex(e => e.id === spec); spec = L[(i + d + L.length) % L.length].id; koAt = -9; }
function camera(dt){
  const yaw = camYaw + emK * (PI * .86 + Math.sin(clock * .5) * .25), pit = camPitch + (-.1 - camPitch) * emK, cp = Math.cos(pit), sy = Math.sin(yaw), cy = Math.cos(yaw), up = eye.y > 2 || eye.leap > 0; fwd.set(sy * cp, Math.sin(pit), cy * cp); const D = up ? 9 : 4.8 - emK * .3, side = 1.1 * (1 - emK), py = gy(eye) + 1.85 - emK * .5, px = eye.x, pz = eye.z;
  let ox = -cy * side - fwd.x * D, oy = -fwd.y * D + .25, oz = sy * side - fwd.z * D; const l = hyp(ox, oy, oz), h = up ? l : Math.max(.5, town.ray(px, py, pz, ox / l, oy / l, oz / l, l + .3) - .3); const B = town.play, lim = (p, o, a, b) => o > 1e-4 ? (b - .5 - p) / o : o < -1e-4 ? (a + .5 - p) / o : 9; const want = Math.max(.4, Math.min(l, h, l * lim(px, ox, B[0], B[2]), l * lim(pz, oz, B[1], B[3]))); camD += (want - camD) * (want < camD ? 1 : 1 - Math.exp(-7 * dt)); const k = camD / l; ox *= k; oy *= k; oz *= k;
  shake = Math.max(0, shake - dt * 1.8); const j = () => (Math.random() - .5) * shake * .35; cam.position.set(px + ox + j(), Math.max(py + oy, town.height(px + ox, pz + oz) + .3) + j(), pz + oz + j()); cam.lookAt(cam.position.x + fwd.x, cam.position.y + fwd.y, cam.position.z + fwd.z); HOLE.uP.value.set(px, py - .6, pz);
}

// ---------- HUD ----------
let toT = 0, biT = 0; function toast(t){ const e = $('toast'); e.textContent = t; e.className = 'ink show'; clearTimeout(toT); toT = setTimeout(() => e.className = 'ink', 1700); }
function big(t, ms){ const e = $('big'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'ink show'; clearTimeout(biT); biT = setTimeout(() => e.className = 'ink', ms); }
let hudT = 0, bigT = 0; const mc = $('map').getContext('2d'), set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
function hud(){
  const w = M.WP[me.wp % 10], ra = M.RAR[Math.floor(me.wp / 10)], br = M.is('br'); $('hpF').style.width = me.hp + '%'; $('hpF').style.background = me.hp > 55 ? '#5fd35a' : me.hp > 25 ? '#ffc21f' : '#ff4a3d'; set('hpN', String(Math.ceil(me.hp))); $('arF').style.width = me.arm + '%'; $('arB').hidden = !br; set('gunN', w.n); $('gunN').style.color = ra.c; set('ammo', me.rel > 0 ? 'Lädt nach …' : w.mag ? me.ammo + ' Schuss' : '');
  const u = $('bUlt'); u.style.setProperty('--k', 1 - me.ult); u.classList.toggle('rdy', me.ult >= 1); $('bDash').style.setProperty('--k', me.cdD / 2.2); { const w = M.WP[me.wp % 10], b = $('bRel'); b.style.setProperty('--k', me.rel > 0 ? me.rel / w.rel : 0); b.classList.toggle('low', me.rel <= 0 && w.mag > 0 && me.ammo <= w.mag * .3); b.style.visibility = w.mag ? '' : 'hidden'; } if (me.dead > 0 && !br) set('koC', 'Weiter in ' + Math.ceil(me.dead)); if (mapOn() && clock > bigT) { bigT = clock + .1; drawBig(); }
  if (clock < hudT) return; hudT = clock + .12; const t = Math.max(0, timeLeft()), s = Math.ceil(t); set('time', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); $('time').classList.toggle('hot', t < 30); const ln = M.line(); set('line', ln[0]); $('line').classList.toggle('warn', !!ln[1]);
  if (M.is('ctf')) { set('sR', String(M.F.s[0])); set('sB', String(M.F.s[1])); } $('hud').classList.toggle('spec', me.dead > 0 && br); $('spec').hidden = eye === me; if (eye !== me) set('spN', CH[eye.ci].n); const of = me.dead > 0 ? null : M.offer; $('swap').hidden = !of; if (of) { set('swap', 'Nehmen: ' + M.WP[of.w].n); $('swap').style.background = M.RAR[of.r].c; }
  if (br) set('board', kos(me) + ' K.O.'); else { const L = rank(), top = L.slice(0, 4); if (!top.some(q => q[0] === me)) top[3] = L.find(q => q[0] === me); $('board').replaceChildren(...top.filter(Boolean).map(([e, n]) => { const r = document.createElement('div'); if (e === me) r.className = 'me'; const a = document.createElement('b'), q = document.createElement('span'), p = document.createElement('i'), k = M.team(e); a.style.background = k < 2 ? M.TEAM[k].c : CH[e.ci].c; q.textContent = CH[e.ci].n; p.textContent = M.is('gun') ? Math.min(e.lv + 1, 8) + '/8' : n; r.append(a, q, p); return r; })); }
  const S = 96, Z = .5 * S / 38; mc.setTransform(2, 0, 0, 2, 0, 0); mc.clearRect(0, 0, S, S); mc.save(); mc.beginPath(); mc.arc(S / 2, S / 2, S / 2 - 2, 0, 7); mc.clip(); mc.fillStyle = '#86ad55'; mc.fillRect(0, 0, S, S); mc.translate(S / 2, S / 2); mc.rotate(camYaw + PI); mc.scale(Z, Z); mc.translate(-eye.x, -eye.z); mc.drawImage(mini, -150, -150, 300, 300);
  for (const r of M.rings()) { mc.beginPath(); mc.arc(r.x, r.z, Math.max(.1, r.r), 0, 7); mc.strokeStyle = r.c; mc.lineWidth = 1.8; mc.stroke(); }
  const rim = (x, z) => { let dx = x - eye.x, dz = z - eye.z; const q = hyp(dx, dz), m = 34; if (q > m) { dx *= m / q; dz *= m / q; } return [eye.x + dx, eye.z + dz]; }, ink = f => { mc.fillStyle = f; mc.fill(); mc.lineWidth = .9; mc.strokeStyle = '#1a1420'; mc.stroke(); }, dot = (x, z, r, f) => { const [X, Y] = rim(x, z); mc.beginPath(); mc.arc(X, Y, r, 0, 7); ink(f); };
  for (const p of goodies()) if (!br || hyp(p.x - eye.x, p.z - eye.z) < 34) dot(p.x, p.z, 1.7, p.c); dots().forEach(e => dot(e.x, e.z, 2.7, e.c));
  for (const f of M.flags()) { const [X, Y] = rim(f.x, f.z); mc.save(); mc.translate(X, Y); mc.rotate(-camYaw - PI); mc.beginPath(); mc.moveTo(-1.8, 4); mc.lineTo(-1.8, -5); mc.lineTo(5, -2.2); mc.lineTo(-1.8, .6); mc.closePath(); ink(f.c); mc.restore(); }
  if (br && me.dead <= 0) { const n = M.zone().n; if (M.outside(me, n)) { const a = Math.atan2(n.x - me.x, n.z - me.z); mc.save(); mc.translate(me.x + Math.sin(a) * 31, me.z + Math.cos(a) * 31); mc.rotate(-a); mc.beginPath(); mc.moveTo(0, 5); mc.lineTo(-3.4, -2); mc.lineTo(3.4, -2); mc.closePath(); ink('#fff'); mc.restore(); } } // this way to the next zone
  dot(eye.x, eye.z, 2.9, '#fff'); mc.restore();
  set('net', (code ? 'Code ' + code : 'Solo') + (peersIn.length ? ' · ' + (peersIn.length + 1) + ' Jungs' : '')); set('wait', ents.size < 2 ? 'Keiner mehr da. Im Menü kannst du Bots dazuholen' : '');
}
function botUi(){ for (const i of ['botN', 'botG', 'botS']) $(i).textContent = W.bots || 'Aus'; if (!M) return; const m = M.LIST[W.m]; $('mBtn').textContent = 'Modus: ' + m.n; $('lMode').textContent = m.k; $('pMode').textContent = m.n; document.querySelectorAll('#cards button').forEach((b, i) => { b.classList.toggle('on', i === W.m); b.setAttribute('aria-pressed', i === W.m); }); }

// ---------- menu and podium share one stage in front of the Marienburg ----------
const stage = { g: new THREE.Group(), list: [], x: 0, z: 0 }; scene.add(stage.g);
function wheel(h){ const g = new THREE.Group(); T.mesh(new THREE.CylinderGeometry(1.45, 1.5, h, 32), T.mat(0xffc928), g, [0, h / 2, 0]); T.mesh(new THREE.CylinderGeometry(1.54, 1.54, h * .3, 32), T.mat(0xf09a1a), g, [0, h * .16, 0]); for (let i = 0; i < 9; i++) { const a = i * .7; const b = T.ball(T.mat(0xe08d10), g, [Math.sin(a) * 1.44, h * (.5 + .22 * Math.sin(i * 3)), Math.cos(a) * 1.44], [.17, .17, .07], [0, a, 0]); b.userData.noOutline = true; } return solidify(g); }

function clearStage(){ stage.list.forEach(o => { stage.g.remove(o.g); o.g.traverse(m => { if (m.isSprite) m.material.dispose(); }); }); stage.list = []; }
function onStage(ci, x, h, st){ const g = new THREE.Group(), w = wheel(h), c = makeChar(CH[ci].s, false); T.outline(c.group); c.group.position.y = h; g.add(w, c.group); g.position.set(x, 0, 0); stage.g.add(g); stage.list.push({ g, c: c.ch, st, t: 0 }); }
function pick(c){ myC = (c + 10) % 10; clearStage(); onStage(myC, 0, .7, 'idle'); const k = CH[myC]; $('cName').textContent = k.n; $('cName').style.color = k.c; $('cAb').textContent = 'Ulti: ' + k.a; $('cDe').textContent = k.d; document.querySelectorAll('#chips button').forEach((b, i) => b.classList.toggle('on', i === myC)); try { localStorage.setItem('kj-c', myC); } catch (e) {} }
function endPodium(){ clearStage(); cam.clearViewOffset(); $('pod').classList.remove('on'); $('hud').classList.add('on'); state = 'play'; try { SOUND.stopAnnounce(); } catch (e) {} }
function podium(){
  state = 'podium'; overShown = 1; firing = false; panel(false); closeAll(); clearStage(); let L; const ctf = M.is('ctf'), br = M.is('br'), gun = M.is('gun'), t = !ctf || M.F.s[0] === M.F.s[1] ? 2 : M.F.s[0] > M.F.s[1] ? 0 : 1, val = e => (e.id === W.win ? 1e9 : 0) + (gun ? e.lv * 1e4 + score(e) : M.order(e));
  L = br || gun ? (br ? M.parts() : [...ents.values()]).sort((a, b) => val(b) - val(a) || (a.id < b.id ? -1 : 1)) : rank().map(q => q[0]).filter(e => t > 1 || M.team(e) === t); if (!L.length) L = [me]; L = L.slice(0, 3);
  const n1 = CH[L[0].ci].n, w = !ctf ? n1 : t > 1 ? 'Unentschieden!' : 'Team ' + M.TEAM[t].n + '!', call = !ctf ? n1 + ' gewinnt!' : t > 1 ? w : 'Team ' + M.TEAM[t].n + ' gewinnt!', ko = e => kos(e) + ' K.O.';
  $('pS').textContent = ctf ? 'Rot ' + M.F.s[0] + ' : ' + M.F.s[1] + ' Blau' : br ? 'Als Letzter übrig' : gun ? (L[0].lv >= 8 ? 'Alle 8 Waffen durch' : 'Am weitesten gekommen') : 'König von Vallendar';
  [[0, 1.5], [-3.1, .95], [3.1, .55]].forEach(([x, h], i) => { if (L[i]) onStage(L[i].ci, x, ctf ? .95 : h, i && !ctf ? 'celebrate' : 'selected'); });
  $('hud').classList.remove('on'); $('pod').classList.add('on'); $('ko').classList.remove('on'); $('pWin').textContent = w; $('pWin').style.color = t < 2 ? M.TEAM[t].c : '';
  $('pList').textContent = L.map((e, i) => (ctf ? '' : i + 1 + '. ') + CH[e.ci].n + '  ' + (gun ? 'Stufe ' + Math.min(e.lv + 1, 8) + '  (' + ko(e) + ')' : br ? ko(e) : score(e) + '  (' + ko(e) + ')')).join('\n'); snd('cheer'); snd('fireworks'); if (!muted) try { SOUND.announce(call, { repeat: 2 }); } catch (e) {}
}
function stepStage(dt){
  stage.list.forEach(o => { o.t += dt; o.c.update(clock, o.st === 'selected' && o.t > 4 ? 'celebrate' : o.st, dt); });
  const y = stage.g.position.y, w = VW < VH; let R0, H0, a, ly;
  if (state === 'podium') { R0 = w ? 13.5 : 9.5; H0 = 3.6; a = A0 + Math.sin(clock * .35) * .3; ly = 2.2; if (Math.random() < dt * 14) puff(stage.x + (Math.random() - .5) * 9, y + 6 + Math.random() * 2, stage.z + (Math.random() - .5) * 9, { tex: starTex, v: [0, -1, 0], g: 2, life: 1.8, s0: .5, s1: .4, spin: 4 }); }
  else { R0 = w ? 7.8 : 6.6; H0 = 2.4; a = A0 + Math.sin(clock * .22) * .22; ly = w ? .75 : 1.6; }
  stage.g.rotation.y = A0; cam.position.set(stage.x + Math.sin(a) * R0, y + H0, stage.z + Math.cos(a) * R0); cam.lookAt(stage.x, y + ly, stage.z); if (state === 'menu' && !w) cam.setViewOffset(VW, VH, VW * .2, 0, VW, VH); else cam.clearViewOffset(); HOLE.uP.value.set(stage.x, y + 1.5, stage.z);
}

// ---------- input ----------
const uiEl = $('touch'), sens = () => (aim ? .55 : 1) * .0056;
const turn = (dx, dy) => { camYaw -= dx * sens(); camPitch = clamp(camPitch - dy * sens() * .8, -.75, .8); };
uiEl.addEventListener('pointerdown', e => { if (state !== 'play') return; const [X, Y] = at(e); if (e.pointerType === 'mouse') { touch = false; if (document.pointerLockElement === uiEl) { firing = true; return; } try { const p = uiEl.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (x) {} look.id = e.pointerId; look.x = X; look.y = Y; return; } touch = true; if (X > VW * .46) { look.id = e.pointerId; look.x = X; look.y = Y; } else if (joy.id === null) { joy.id = e.pointerId; joy.ox = X; joy.oy = Y; joy.x = joy.y = 0; const s = $('stick'); s.style.cssText = `display:block;left:${X - 60}px;top:${Y - 60}px`; s.firstElementChild.style.transform = ''; } try { uiEl.setPointerCapture(e.pointerId); } catch (x) {} });
uiEl.addEventListener('pointermove', e => { const [X, Y] = at(e); if (e.pointerId === joy.id) { let dx = X - joy.ox, dy = Y - joy.oy; const d = hyp(dx, dy), m = 48; if (d > m) { joy.ox += dx * (1 - m / d) * .25; joy.oy += dy * (1 - m / d) * .25; dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = -dy / m; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; } else if (document.pointerLockElement === uiEl) turn(e.movementX * .6, e.movementY * .6); else if (e.pointerId === look.id) { turn(X - look.x, Y - look.y); look.x = X; look.y = Y; } });
const up = e => { if (e.pointerType === 'mouse') firing = false; if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('stick').style.display = 'none'; } if (e.pointerId === look.id) look.id = null; };
uiEl.addEventListener('pointerup', up); uiEl.addEventListener('pointercancel', up);
{ const b = $('bFire'); let id = null, x = 0, y = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'play') return; id = e.pointerId; [x, y] = at(e); firing = true; try { b.setPointerCapture(id); } catch (q) {} }); b.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [X, Y] = at(e); turn(X - x, Y - y); x = X; y = Y; }); const u = e => { if (e.pointerId === id) { id = null; firing = false; } }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); }
function dash(){ if (!me || state !== 'play' || me.cdD > 0 || me.dead > 0 || me.fall > 0 || me.dance > 0) return; stopEmote(me); if (hyp(joy.x, joy.y) < .1 && !keys.w && !keys.a && !keys.s && !keys.d) { me.dx = Math.sin(camYaw); me.dz = Math.cos(camYaw); } me.dash = .2; me.cdD = 2.2; snd('whoosh'); }
const press = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
function jump(){ if (!me || state !== 'play' || me.dead > 0 || me.fall > 0 || me.leap > 0 || me.dance > 0 || me.y > .02 || me.jv) return; stopEmote(me); me.jv = JUMPV; snd('whoosh'); }
function reload(){ if (!me || state !== 'play' || me.dead > 0) return; const w = M.WP[me.wp % 10]; if (!w.mag || me.rel > 0) return; if (me.ammo >= w.mag) { toast('Magazin ist voll'); return; } me.rel = w.rel; blip(320, 520, .08, .16, 'triangle', true); setTimeout(() => blip(520, 300, .07, .14, 'square', true), w.rel * 700); }
press('bRel', reload); press('bDash', dash); press('bJump', jump); press('bUlt', () => { if (me && state === 'play') { if (me.ult < 1) toast('Ulti lädt noch'); else cast(me); } }); press('bEm', emoteBtn); const swap = () => { const l = M && M.offer; if (l && me && me.dead <= 0 && !taken.has(l.key)) M.take(me, l); }; press('swap', swap); press('spP', () => watch(-1)); press('spX', () => watch(1)); press('map', mapToggle);
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (state === 'menu') { if (sheetFor) { if (e.key === 'Escape') { sheet(false); botUi(); } return; } if ($('pad').classList.contains('on')) { if (/^[a-z]$/i.test(e.key)) type(e.key.toUpperCase()); if (e.key === 'Backspace') type(''); if (e.key === 'Escape') pad(false); return; } if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); return; } keys[e.key.toLowerCase()] = 1; if (e.repeat) return; if (e.key === ' ') { e.preventDefault(); jump(); } if (e.key === 'Shift') dash(); if (e.key === 'e' && me) cast(me); if (e.key === 'q') emoteBtn(); if (e.key === 'm') mapToggle(); if (e.key === 'g') swap(); if (e.key === 'Escape') closeAll(); if (e.key === 'f') firing = true; if (e.key === 'r') reload(); });
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; if (e.key === 'f') firing = false; }); addEventListener('blur', () => { firing = false; for (const k in keys) delete keys[k]; });
for (const ev of ['gesturestart', 'touchmove', 'contextmenu', 'dblclick']) document.addEventListener(ev, e => { if (!e.target.closest('#chips,input')) e.preventDefault(); }, { passive: false });

// ---------- audio unlock, inside the tap ----------
let silent = null;
function unlock(){ try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} try { if (!silent) { const n = 8000, b = new ArrayBuffer(44 + n), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); new Uint8Array(b, 44).fill(128); silent = document.createElement('audio'); silent.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); silent.loop = true; silent.setAttribute('playsinline', ''); } const p = silent.play(); if (p) p.catch(() => {}); } catch (e) {} try { const p = SOUND.init(); if (p) p.catch(() => {}); const c = SOUND.context(); if (c && c.state !== 'running') c.resume().catch(() => {}); } catch (e) {} try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {} }

document.addEventListener('visibilitychange', () => { if (!document.hidden && me) { try { SOUND.context().resume(); } catch (e) {} } });

// ---------- flow: home -> lobby -> round -> podium -> lobby ----------
let alone0 = false, joinT = 0, doneR = 0, inLobby = false, solo = false, busy = false, netT0 = performance.now();
const msg = t => { $('msg').textContent = t || ''; }, web = window.P2P;
const takenBy = c => inCode.some(p => p.c === c);
function step(d){ let c = myC; for (let i = 0; i < 10; i++) { c = (c + d + 10) % 10; if (!takenBy(c)) break; } pick(c); lobbyUi(true); }
function show(v){ $('home').hidden = v !== 'home'; $('lob').hidden = v !== 'lob'; }
function openLobby(c, first){
  code = c; inLobby = true; solo = false; doneR = 0; joinT = Date.now(); W.r = 0; W.v = first ? 1 : 0; W.m = first ? modeSet : 0; W.bots = first ? botsFor(modeSet) : 0; W.e = 0; W.win = ''; msg(''); readRoom(); if (takenBy(myC)) step(1); show('lob'); $('lCode').textContent = c; $('pCode').textContent = c; botUi(); lobbySend(); lobbyUi(true); try { history.replaceState(null, '', '#' + c); } catch (e) {}
}
const newCode = () => { let c; do { c = Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); } while (all.some(p => p.g === c)); return c; };
async function create(){
  if (state !== 'menu' || inLobby || busy) return; unlock(); readRoom(); let c = newCode();
  if (web) { busy = true; msg('Lobby wird geöffnet …'); try { try { room = await web.open(c, true); } catch (e) { if (!e || e.message !== 'busy') throw e; c = newCode(); room = await web.open(c, true); } online = true; } catch (e) { msg('Keine Verbindung. Versuch es noch mal.'); return; } finally { busy = false; } }
  else if (!online) { msg(offText()); return; } openLobby(c, true);
}
async function join(c){
  if (state !== 'menu' || inLobby || busy) return; unlock(); c = String(c).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (c.length < 4) { msg('Der Code hat 4 Buchstaben.'); return; }
  if (web) { busy = true; msg('Verbinde mit ' + c + ' …'); try { room = await web.open(c, false); online = true; } catch (e) { msg('Keine Verbindung zum Internet. Versuch es noch mal.'); return; } finally { busy = false; } }
  else { if (!online) { msg(offText()); return; } readRoom(); if (!all.some(p => p.g === c)) { msg('Keine Lobby mit dem Code ' + c + '.'); return; } }
  pad(false); openLobby(c, false); if (web && room.empty) { alone0 = true; msg('In Lobby ' + c + ' ist gerade keiner. Bleib hier, bis die anderen da sind, oder prüf den Code.'); }
}
function offText(){ return performance.now() - netT0 < 15000 && !offline ? 'Verbinde noch … gleich noch mal tippen.' : 'Online geht hier nicht: Du bist über den öffentlichen Link da. Claude verbindet nur Leute, die persönlich eingeladen und eingeloggt sind.'; }
const leader = () => !inCode.some(p => p.jt < joinT || (p.jt === joinT && p.id < myPeer));
function lobbySend(){ if (room) room.presence({ v: VER, g: code, j: joinT, t: ++tickN, c: myC, e: null, w: packW(0), h: null, b: null, f: null, o: null, q: null }).catch(() => {}); }
function lobbyTick(){
  readRoom(); const clash = inCode.find(p => p.c === myC && (p.jt < joinT || (p.jt === joinT && p.id < myPeer))); if (clash) { step(1); msg(CH[clash.c].n + ' war schon weg, du bist jetzt ' + CH[myC].n + '.'); }
  for (const p of inCode) merge(p.d.w); lobbySend(); if (active(W.r) && W.r > doneR) { begin(W.r); return; } lobbyUi();
}
function lobbyUi(force){
  if (!inLobby) return; if (alone0 && inCode.length) { alone0 = false; msg(''); } const L = [{ c: myC, jt: joinT, me: 1 }, ...inCode].sort((a, b) => a.jt - b.jt), lead = leader(), total = L.length + Math.min(W.bots, 10 - L.length), nb = total - L.length, sig = JSON.stringify([L.map(p => p.c), lead, W.bots, W.m]); if (sig === lobbyUi.s && !force) return; lobbyUi.s = sig;
  $('who').classList.toggle('many', L.length > 4); $('who').replaceChildren(...L.map((p, i) => { const d = document.createElement('div'); d.style.setProperty('--c', CH[p.c].c); d.textContent = CH[p.c].n + (p.me ? ' (du)' : '') + (i ? '' : ' ★'); return d; }), ...(nb ? [0] : []).map(() => { const d = document.createElement('div'); d.className = 'bot'; d.textContent = nb === 1 ? '+ 1 Bot' : '+ ' + nb + ' Bots'; return d; })); $('mBtn').disabled = !lead; if (!lead && sheetFor) sheet(false); botUi();
  $('lN').textContent = L.length === 1 ? 'Noch keiner da. Schick den Jungs den Code' : L.length + ' Jungs in der Lobby'; const s = $('start'); s.disabled = !lead || total < 2; s.textContent = !lead ? 'Warten auf ' + CH[L[0].c].n : total < 2 ? 'Warten auf Mitspieler' : 'Starten';
}
function begin(r){
  alone0 = false; const e0 = W.r === r ? W.e : 0, w0 = W.win; sheet(false); inLobby = false; msg(''); clearStage(); cam.clearViewOffset(); $('menu').classList.remove('on'); $('hud').classList.add('on'); state = 'play'; $('ultN').textContent = CH[myC].a.replace('-', ' '); W.r = r; seenHit.clear(); outHits.length = 0; hadPeers = 0; late = since() > 4 ? 1 : 0; emK = 0; spec = null; me = eye = newEnt(myPeer, myC, true); startRound(r); W.e = e0; W.win = e0 ? w0 : ''; if (br12()) { Object.assign(me, { dead: 1e9, lv: 1, fall: 0, y: 0, hp: 0 }); spec = ''; koAt = -9; toast('Runde läuft schon, du schaust erst mal zu'); } botUi(); $('pCode').textContent = code || 'Solo'; $('pCap').textContent = code ? 'Code für die Jungs' : 'Allein gegen Bots'; readRoom(); net();
}
function wipe(){ panel(false); closeAll(); sheet(false); stopEmSound(); M.hide(); eye = spec = null; $('hud').classList.remove('spec'); ents.forEach((e, id) => dropEnt(id)); for (const k in ghosts) delete ghosts[k]; zones.splice(0).forEach(z => scene.remove(z.o)); clearLobs(); me = null; firing = false; joy.id = look.id = null; joy.x = joy.y = 0; $('stick').style.display = 'none'; try { document.exitPointerLock(); } catch (e) {} try { SOUND.stopAnnounce(); } catch (e) {} clearStage(); state = 'menu'; for (const i of ['hud', 'pod', 'ko']) $(i).classList.remove('on'); $('menu').classList.add('on'); }
function toLobby(){ doneR = W.r; W.r = W.e = 0; W.win = ''; if (solo) { wipe(); begin(now()); return; } wipe(); inLobby = true; pick(myC); show('lob'); lobbySend(); lobbyUi(true); }
function menu(){ wipe(); inLobby = solo = alone0 = false; code = ''; inCode = peersIn = []; W.r = W.e = 0; W.v = 1; W.m = modeSet; W.bots = botsFor(modeSet); if (room) { if (web) { room.close(); room = null; online = false; myPeer = 'me'; } else room.presence({ v: null, g: null, j: null, t: null, c: null, e: null, w: null, b: null, h: null, f: null, o: null, q: null }).catch(() => {}); } try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} show('home'); pick(myC); botUi(); menuInfo.s = ''; }
// mode sheet: solo players pick mode and bots right before they start, in the lobby the leader picks the mode for everybody
let sheetFor = '', brBots = 9; const botsFor = m => M && M.LIST[m].id === 'br' ? brBots : botSet;
function sheet(o){ sheetFor = o || ''; $('modes').classList.toggle('on', !!o); $('soloRow').hidden = o !== 'solo'; $('mX').textContent = o === 'solo' ? 'Zurück' : 'Schließen'; if (o === 'solo') { W.m = modeSet; W.bots = botsFor(modeSet) || 4; } if (o) botUi(); }
function setMode(m){ if (!M.LIST[m] || me || (inLobby && !leader())) return; W.m = modeSet = m; W.v++; W.bots = botsFor(m) || (inLobby ? 0 : 4); try { localStorage.setItem('kj-m', M.LIST[m].id); } catch (e) {} botUi(); if (inLobby) { sheet(false); lobbySend(); lobbyUi(true); } }
function alone(){ if (state !== 'menu' || inLobby || busy) return; unlock(); solo = true; code = ''; W.v = 1; W.m = modeSet; W.bots = botsFor(modeSet) || 4; begin(now()); }
function panel(o){ $('panel2').classList.toggle('on', o); if (o) { firing = false; try { document.exitPointerLock(); } catch (e) {} } }
let typed = ''; function type(k){ typed = k ? (typed + k).slice(0, 4) : typed.slice(0, -1); [...$('slots').children].forEach((s, i) => { s.textContent = typed[i] || ''; }); if (typed.length === 4 && k) join(typed); }
function pad(o){ $('pad').classList.toggle('on', o); if (o) { typed = ''; type(''); msg(''); } }
$('keys').append(...ABC.split('').map(k => { const b = document.createElement('button'); b.textContent = k; b.addEventListener('click', () => type(k)); return b; })); { const b = document.createElement('button'); b.textContent = '⌫'; b.setAttribute('aria-label', 'Löschen'); b.addEventListener('click', () => type('')); $('keys').append(b); }
$('new').addEventListener('click', create); $('joinB').addEventListener('click', () => pad(true)); $('padX').addEventListener('click', () => pad(false)); $('solo').addEventListener('click', () => { if (state === 'menu' && !inLobby && !busy) { unlock(); msg(''); sheet('solo'); } }); $('go').addEventListener('click', alone); $('mX').addEventListener('click', () => { sheet(false); botUi(); }); $('mBtn').addEventListener('click', () => { if (inLobby && leader()) sheet('lob'); }); $('sM').addEventListener('click', () => setG(-1)); $('sP').addEventListener('click', () => setG(1)); $('start').addEventListener('click', () => { if (inLobby && leader()) begin(now()); }); $('leave').addEventListener('click', menu);
$('prev').addEventListener('click', () => step(-1)); $('next').addEventListener('click', () => step(1)); $('quit').addEventListener('click', menu); $('opt').addEventListener('click', () => panel(true)); $('back').addEventListener('click', () => panel(false)); $('mute').addEventListener('click', () => { muted = !muted; $('mute').textContent = muted ? 'Ton an' : 'Ton aus'; try { muted ? SOUND.muteAll() : SOUND.unmuteAll(); } catch (e) {} if (muted) stopEmSound(); });
const setG = d => { W.bots = clamp(W.bots + d, sheetFor === 'solo' ? 1 : 0, MAXB); W.v++; if (M.is('br')) brBots = W.bots; else { botSet = W.bots; try { localStorage.setItem('kj-b', botSet); } catch (e) {} } botUi(); lobbyUi(true); };
$('bM').addEventListener('click', () => setG(-1)); $('bP').addEventListener('click', () => setG(1)); $('gM').addEventListener('click', () => setG(-1)); $('gP').addEventListener('click', () => setG(1));
$('chips').append(...CH.map((c, i) => { const b = document.createElement('button'); b.textContent = c.n; b.style.setProperty('--c', c.c); b.addEventListener('click', () => pick(i)); return b; }));
let offline = false, joined = false;
function menuInfo(){ readRoom(); const G = {}; if (!web) for (const p of all) if (p.g) (G[p.g] = G[p.g] || []).push(CH[p.c].n); const k = Object.keys(G).sort().slice(0, 2), st = web ? 'web' : online ? 'on' : offline || performance.now() - netT0 > 15000 ? 'off' : 'wait', sig = JSON.stringify(G) + st; if (sig === menuInfo.s) return; menuInfo.s = sig; $('open').replaceChildren(...(k.length ? k.map(c => { const b = document.createElement('button'); b.textContent = 'Lobby ' + c + ': ' + G[c].join(', '); b.addEventListener('click', () => join(c)); return b; }) : [document.createTextNode({ web: 'Online bereit', on: 'Online bereit', wait: 'Verbinde …', off: 'Kein Online über diesen Link, nur allein gegen Bots' }[st])])); }

let last = 0, slow = 0, fc = 0, menuT = 0;
function frame(ts){
  requestAnimationFrame(frame); const dt = clamp((ts - last) / 1000, .001, .05), raw = ts - last; last = ts; if (raw > 2500 && me) { late = 1; const t = performance.now(); seenAt.forEach(s => { s.at = t; }); } clock += dt; bakeSkin.frame++;
  fc++; if (fc > 90 && raw < 200) { slow = slow * .97 + raw * .03; if (slow > 27 && dpr > 1.05 && fc > 200) { dpr = Math.max(1, dpr - .35); R.setPixelRatio(dpr); size(); fc = 91; slow = 16; } }
  stepTraffic(); town.update(clock); for (const s of town.signs) s.visible = state === 'play' && s.position.distanceTo(cam.position) > 14;
  if (state === 'menu') { stepStage(dt); if (clock > menuT) { menuT = clock + (inLobby ? .3 : .5); inLobby ? lobbyTick() : menuInfo(); } for (const p of picks) p.o.visible = false; }
  else {
    net(); if (!me) return; findEye(); stepPicks(dt); let x = joy.x, y = joy.y; if (keys.w || keys.arrowup) y = 1; if (keys.s || keys.arrowdown) y = -1; if (keys.a || keys.arrowleft) x = -1; if (keys.d || keys.arrowright) x = 1; const s = Math.sin(camYaw), c = Math.cos(camYaw), go = live();
    // the camera only turns with the finger (or mouse), never by itself: no swinging along with the stick, no pull towards a target
    stepEmote(dt); if (state === 'play') { if (me.emote <= 0) { me.ry = camYaw; me.pitch = camPitch; } if (firing && go) shootMe(); }
    sim(me, go ? s * y - c * x : 0, go ? c * y + s * x : 0, dt); if (host) stepBots(dt); M.step(dt); if (timeLeft() <= -.6 && !overShown) podium(); if (state === 'podium' && timeLeft() > 1) { overShown = 0; endPodium(); }
    ents.forEach(e => { if (!e.local) glide(e, dt); }); findEye(); if (state === 'play') { camera(dt); if (clock > aimT) { aimT = clock + .08; findAim(); } } ents.forEach(e => animate(e, dt));
    for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; if (clock > z.end) { scene.remove(z.o); zones.splice(i, 1); } else if (z.kind === 'cloud') z.o.rotation.y += dt * .3; else for (const p of z.parts) if (p.visible) { p.position.y -= dt * 17; p.rotation.x += dt * 5; if (p.position.y < .4) { p.visible = false; puff(z.x + p.position.x, z.o.position.y + .6, z.z + p.position.z, { tex: boomTex, s0: .8, s1: 2.6, life: .3, v: [0, 0, 0] }); if (me) boom(clamp(.5 - hyp(z.x - me.x, z.z - me.z) / 60, 0, .4)); } } }
    if (state === 'podium') { stepStage(dt); $('pNext').textContent = (code ? 'Zurück in die Lobby in ' : 'Nächste Runde in ') + Math.max(0, Math.ceil(timeLeft() + PODIUM)); ents.forEach(e => { e.g.visible = false; }); } else hud();
  }
  stepFx(dt); stepBalls(dt); stepLobs(state === 'play' ? dt : 0); drawHack(); HOLE.uC.value.copy(cam.position); R.render(scene, cam);
}
const fail = e => { console.error(e); $('load').textContent = 'Hat nicht geladen. Bitte Seite neu laden.'; };
(async () => {
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; }), tex = i => { const t = new THREE.Texture(i); t.needsUpdate = true; return t; };
  const [map, gr, ar, mi] = await Promise.all([fetch('map.json').then(r => r.json()), img('ground.jpg'), img('arena.jpg'), img('mini.jpg'), document.fonts.load('40px Bangers').catch(() => {})]); mini = mi;
  town = buildTown(map, tex(gr), tex(ar)); town.play = town.play || map.play; scene.add(town.group); buildTraffic(map); [stage.x, stage.z] = STAGE; stage.g.position.set(stage.x, town.height(stage.x, stage.z) + .05, stage.z);
  M = MODES({ scene, ents, W, CH, wedge, now, toast, big, snd, num, gy, dead, live, hurt, taken, revive, end: endRound, lobby: () => inCode, get town(){ return town; }, get me(){ return me; }, get eye(){ return eye || me; }, get host(){ return host; }, get clock(){ return clock; }, get state(){ return state; } });
  $('cards').append(...M.LIST.map((m, i) => { const b = document.createElement('button'), n = document.createElement('b'), d = document.createElement('span'); n.textContent = m.n; d.textContent = m.d; b.append(n, d); b.addEventListener('click', () => setMode(i)); return b; }));
  try { if (window.EmoteWheel) EmoteWheel.mount($('app'), playEmote); if (window.BigMap) BigMap.mount($('app'), () => {}); } catch (e) { console.error(e); }
  try { const m = M.LIST.findIndex(q => q.id === localStorage.getItem('kj-m')); if (m > 0) modeSet = m; } catch (e) {}
  try { myC = clamp(parseInt(localStorage.getItem('kj-c')) || 0, 0, 9); const b = parseInt(localStorage.getItem('kj-b')); if (b >= 0) botSet = clamp(b, 0, MAXB); } catch (e) {}
  const h = location.hash.slice(1).toUpperCase(); menu(); $('load').classList.add('gone'); requestAnimationFrame(t => { last = t; frame(t); });
  netT0 = performance.now(); if (web) { if (/^[A-Z]{4}$/.test(h)) join(h); }
  else { try { room = window.claude ? await claude.use('room') : null; } catch (e) {} if (room) { const off = () => { online = false; offline = true; room = null; }; room.onConnection(c => { online = c; if (c && /^[A-Z]{4}$/.test(h) && !joined) { joined = true; setTimeout(() => { readRoom(); if (all.some(p => p.g === h)) join(h); }, 1500); } }, off); room.onPeers(() => {}, () => {}); } else offline = true; }
})().catch(fail);
window.__game = { lobs, net: () => room && room.stats ? room.stats() : null, ents, W, CH, zones, town: () => town, get me(){ return me; }, get state(){ return state; }, get host(){ return host; }, get code(){ return code; }, get aim(){ return aim; }, R, scene, cam, pick, create, join, alone, step, setLobby: setG, get inLobby(){ return inLobby; }, get camYaw(){ return camYaw; }, joy, cast, kos, score, place, hurt, setG, setMode, sheet, startRound, endRound, playEmote, merge, ghosts, taken, shoot: shootMe, emoteBtn, mapToggle, dots, goodies, unpack, pack, get M(){ return M; }, get eye(){ return eye; }, get late(){ return late; }, get left(){ return timeLeft(); }, skip(s){ skew += s * 1000; }, weapon(w, r){ me.wp = w + 10 * (r || 0); me.ammo = M.WP[w].mag; me.rel = 0; }, set yaw(v){ camYaw = v; }, set pitch(v){ camPitch = v; }, set fire(v){ firing = v; }, set touch(v){ touch = v; } };
}
