// P2P: online play for the version on its own website. Phones connect directly to each other (WebRTC through PeerJS), no login.
// P2P.open(code, create) -> { peers(), presence(patch), close(), stats() }, the same shape as claude.ai's room.
//  - Everyone is connected with everyone. Once a second each phone tells the others whom it knows and whom it hears, so gaps close by themselves.
//  - If two phones cannot reach each other directly, a third one that hears both passes their messages on.
//  - Doors: up to three phones also answer under a public name made from the code; that is where newcomers ask who is there.
//    If a door phone vanishes, the next one takes the free name.
//  - After a screen lock or a trip to WhatsApp the phone keeps its id, dials everybody again and knocks at the doors.
//  - An invite link (#CODE) whose lobby is asleep opens the lobby itself; the sleeping phone finds it when it wakes up.
// window.P2P_CONFIG: PeerJS options (host, port, path, config.iceServers ...). Errors: 'none' no such lobby, 'busy' code in use, 'net' no connection.
window.P2P = (() => {
'use strict';
const PRE = 'vallendar-royale-', DOORS = 3, SILENT = 7000, FORGET = 30000, BIG = 15000, FULL = 24000;
const LINK = location.hash.slice(1).toLowerCase(); // read now, the game clears the address when it shows the menu
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };
const sleep = ms => new Promise(r => setTimeout(r, ms)), quiet = f => { try { f(); } catch (e) {} };

// a Peer that is open, or an error with .type
function newPeer(id, token){
  return new Promise((ok, no) => {
    let p; try { p = new Peer(id, Object.assign({ debug: 0 }, window.P2P_CONFIG || {}, { token })); } catch (e) { no(e); return; }
    let done = false; const bad = e => { if (done) return; done = true; clearTimeout(t); quiet(() => p.destroy()); no(e); }, t = setTimeout(() => bad(new Error('net')), 12000);
    p.on('open', () => { if (done) return; done = true; clearTimeout(t); ok(p); }); p.on('error', bad); p.on('disconnected', () => bad(new Error('net')));
  });
}

async function open(code, create){
  code = String(code).toLowerCase();
  const my = 'vr-' + code + '-' + rnd(8), token = rnd(12), doorName = k => PRE + code + (k ? '-' + k : ''), mineId = id => typeof id === 'string' && id.length < 40 && id !== my && id.startsWith('vr-' + code + '-');
  const M = new Map(), gone = new Map(), knocks = new Map(), slotWait = [0, 0, 0], linked = LINK === code;
  let main = null, mine = {}, door = null, slot = -1, claiming = false, dead = false, timer = 0, last = Date.now(), hiddenAt = 0, retryAt = 0, tries = 0, openT = 0, knockAt = 0, lonely = 0, making = false, lock = null, chunk = 0;

  // ---------- members and their connections ----------
  const member = id => { let m = M.get(id); if (!m) { m = { id, conns: new Set(), heard: 0, alive: Date.now(), born: Date.now(), pres: null, has: null, door: -1, dialAt: 0, parts: new Map() }; M.set(id, m); } return m; };
  const best = m => { let b = null; m.conns.forEach(c => { if (c.open && (!b || c.heard > b.heard)) b = c; }); return b; };
  const shut = (m, c) => { m.conns.delete(c); quiet(() => c.close()); };
  const drop = m => { [...m.conns].forEach(c => shut(m, c)); M.delete(m.id); };
  const linkedUp = () => [...M.values()].filter(m => best(m));
  function raw(m, s, skip){
    const c = best(m); if (!c) return; const d = c.dataChannel; if (skip && d && d.bufferedAmount > FULL) return;
    try { if (s.length < BIG) c.send(s); else { const id = ++chunk, n = Math.ceil(s.length / BIG); for (let i = 0; i < n; i++) c.send(JSON.stringify({ c: [id, i, n, s.slice(i * BIG, (i + 1) * BIG)] })); } } catch (e) {}
  }
  const meta = () => JSON.stringify({ m: { ids: [...M.values()].filter(m => Date.now() - m.heard < 5000 && best(m)).map(m => m.id), door: slot } });
  function take(m, p){ if (!p || typeof p !== 'object' || Array.isArray(p)) return; m.alive = m.fresh = Date.now(); if (!m.pres || !(p.t < m.pres.t)) m.pres = p; }
  function relay(m, p){
    let s = ''; M.forEach(o => { if (o === m || !o.has || o.has.has(m.id) || !best(o)) return; for (const q of M.values()) if (q.id < my && q !== m && q !== o && q.has && q.has.has(m.id) && q.has.has(o.id) && best(q)) return; raw(o, s = s || JSON.stringify({ f: m.id, p }), true); });
  }
  function read(m, c, s){
    if (typeof s !== 'string' || s.length > 70000) return; let d; try { d = JSON.parse(s); } catch (e) { return; } if (!d || typeof d !== 'object') return;
    c.heard = m.heard = m.alive = Date.now();
    if (Array.isArray(d.c)) { const [id, i, n, x] = d.c; if (!(n > 1 && n < 20 && i >= 0 && i < n) || typeof x !== 'string') return; let q = m.parts.get(id); if (!q) { q = { n: 0, a: [] }; m.parts.set(id, q); if (m.parts.size > 4) m.parts.delete(m.parts.keys().next().value); } if (q.a[i] === undefined) { q.a[i] = x; q.n++; } if (q.n === n) { m.parts.delete(id); let t; try { t = JSON.parse(q.a.join('')); } catch (e) { return; } if (t && t.f) relayed(t); else if (t && t.p) { take(m, t.p); relay(m, t.p); } } return; }
    if (d.m && typeof d.m === 'object') {
      if (d.m.bye) { gone.set(m.id, Date.now()); drop(m); return; }
      m.door = Number.isInteger(d.m.door) ? d.m.door : -1; const ids = Array.isArray(d.m.ids) ? d.m.ids.filter(mineId).slice(0, 16) : []; m.has = new Set(ids); ids.forEach(meet); return;
    }
    if (d.f) relayed(d); else if (d.p) { take(m, d.p); relay(m, d.p); }
  }
  function relayed(d){ if (mineId(d.f) && !gone.has(d.f)) take(member(d.f), d.p); }
  function meet(id){ if (!mineId(id) || gone.has(id) || (M.size > 15 && !M.has(id))) return null; const m = member(id); m.alive = Date.now(); return m; }
  function wire(c){
    if (dead || !mineId(c.peer)) { quiet(() => c.close()); return; }
    gone.delete(c.peer); const m = member(c.peer); m.alive = Date.now(); m.conns.add(c); c.heard = 0;
    const t = setTimeout(() => { if (!c.open) shut(m, c); }, 12000), off = () => { clearTimeout(t); shut(m, c); };
    const up = () => { clearTimeout(t); if (dead) { quiet(() => c.close()); return; } c.heard = m.heard = m.alive = c.born = Date.now(); quiet(() => c.send(meta())); if (Object.keys(mine).length) quiet(() => c.send(JSON.stringify({ p: mine }))); };
    c.on('data', s => read(m, c, s)); c.on('close', off); c.on('error', off); if (c.open) up(); else c.on('open', up);
  }
  function dial(m){ if (!main || !main.open) return; m.dialAt = Date.now(); let c; try { c = main.connect(m.id, { reliable: false, serialization: 'raw' }); } catch (e) {} if (c) wire(c); }

  // ---------- signalling ----------
  function setMain(p){
    main = p; tries = 0; p.on('connection', wire); p.on('open', () => { tries = 0; });
    p.on('error', e => { if (e && e.type === 'peer-unavailable') { const id = String(e.message).split(' ').pop(), k = knocks.get(id), m = M.get(id); if (k) k('none'); if (m) m.conns.forEach(c => { if (!c.open) shut(m, c); }); } });
  }
  async function keepMain(now){
    if (making) return;
    if (!main || main.destroyed) { if (now < retryAt) return; making = true; try { const p = await newPeer(my, token); if (dead) p.destroy(); else setMain(p); } catch (e) { tries++; } finally { making = false; retryAt = Date.now() + Math.min(8000, 1000 * 2 ** tries); } return; }
    if (main.open) { openT = 0; return; }
    if (main.disconnected) { if (now >= retryAt) { tries++; retryAt = now + Math.min(8000, 1000 * 2 ** tries); openT = now; quiet(() => main.reconnect()); } }
    else if (openT && now - openT > 10000) quiet(() => main.disconnect());
  }
  // ask at a door who is there: 'ok' | 'none' | 'time'
  function knock(k){
    const id = doorName(k); if (knocks.has(id) || !main || !main.open) return Promise.resolve('time');
    return new Promise(ok => {
      let c; const end = r => { if (!knocks.has(id)) return; knocks.delete(id); clearTimeout(t); ok(r); setTimeout(() => quiet(() => c.close()), 50); }, t = setTimeout(() => end('time'), 9000); knocks.set(id, end);
      try { c = main.connect(id, { reliable: true, serialization: 'raw' }); } catch (e) { c = null; } if (!c) { end('time'); return; }
      c.on('data', s => { let d; try { d = JSON.parse(s); } catch (e) {} const ids = d && Array.isArray(d.ids) ? d.ids.filter(mineId).slice(0, 16) : []; ids.forEach(i => { gone.delete(i); const m = meet(i); if (m && !m.conns.size) dial(m); }); end(ids.length ? 'ok' : 'none'); });
      c.on('error', () => end('time')); c.on('close', () => end('time'));
    });
  }
  async function claim(k){
    if (claiming || door) return 'time'; claiming = true;
    try {
      const p = await newPeer(doorName(k), token); if (dead) { p.destroy(); return 'time'; } door = p; slot = k;
      const lost = () => { if (door === p) { door = null; slot = -1; } quiet(() => p.destroy()); }; p.on('disconnected', lost); p.on('close', lost); p.on('error', () => {});
      p.on('connection', c => { c.on('open', () => { const now = Date.now(); quiet(() => c.send(JSON.stringify({ ids: [my, ...[...M.values()].filter(m => now - m.alive < 6000).map(m => m.id)] }))); setTimeout(() => quiet(() => c.close()), 4000); }); c.on('error', () => {}); setTimeout(() => { if (!c.open) quiet(() => c.close()); }, 12000); });
      M.forEach(m => raw(m, meta())); return 'ok';
    } catch (e) { slotWait[k] = Date.now() + 8000; return e && e.type === 'unavailable-id' ? 'busy' : 'net'; } finally { claiming = false; }
  }

  // ---------- once a second ----------
  function wake(gap){
    const now = Date.now(); M.forEach(m => { m.alive = now; m.heard = Math.min(m.heard, now - SILENT + 2500); m.dialAt = 0; }); knockAt = 0; retryAt = 0; tries = 0; lonely = 0;
    if (gap > 6000) { if (door) { const d = door; door = null; slot = -1; quiet(() => d.destroy()); } if (main && !main.destroyed && !main.disconnected) quiet(() => main.disconnect()); } // the line to the server may be dead without having said so
    wakeLock();
  }
  function tick(){
    if (dead) return; const now = Date.now(), gap = now - last; last = now; if (gap > 4000) wake(gap); keepMain(now);
    gone.forEach((t, id) => { if (now - t > 20000) gone.delete(id); });
    const s = meta();
    M.forEach(m => {
      let c = best(m); if (c && now - m.heard > SILENT) { [...m.conns].forEach(x => shut(m, x)); c = null; }
      if (c) { m.conns.forEach(x => { if (x !== c && x.open && my < m.id && now - x.born > 3000 && now - c.born > 3000) shut(m, x); }); raw(m, s); return; }
      if (now - m.alive > FORGET) { drop(m); return; }
      if (![...m.conns].some(x => !x.open) && now - m.dialAt > 5000 && (my < m.id || now - m.born > 3000)) dial(m);
    });
    if (document.hidden || !main || !main.open) return;
    // doors
    if (!door && !claiming) { const held = new Set(), rest = [my]; M.forEach(m => { if (m.door >= 0) held.add(m.door); else if (best(m)) rest.push(m.id); }); const free = [...Array(DOORS).keys()].filter(k => !held.has(k) && now > slotWait[k]), k = free[rest.sort().indexOf(my)]; if (k !== undefined) claim(k).then(r => { if (r === 'busy' && !dead) knock(k); }); }
    // nobody there: maybe the others are behind another door
    if (linkedUp().length) lonely = 0; else if (now > knockAt) { lonely++; knockAt = now + (lonely < 10 ? 5000 : 15000); const p = main; Promise.all([...Array(DOORS).keys()].filter(k => k !== slot).map(k => knock(k))).then(r => { if (!dead && r.every(x => x === 'time') && p === main && main.open && !linkedUp().length) quiet(() => main.disconnect()); }); } // not even a no: the line to the server is dead
  }
  async function wakeLock(){ try { if (!dead && !document.hidden && navigator.wakeLock && (!lock || lock.released)) { lock = await navigator.wakeLock.request('screen'); if (dead) lock.release(); } } catch (e) {} }
  const onVis = () => { if (document.hidden) { hiddenAt = Date.now(); return; } const g = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0; last = Date.now(); if (g > 3000) wake(g); else wakeLock(); tick(); }, bye = () => M.forEach(m => raw(m, '{"m":{"bye":1}}')), onNet = () => { wake(20000); tick(); };
  function close(){
    if (dead) return; bye(); dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVis); removeEventListener('pagehide', bye); removeEventListener('online', onNet); if (lock) quiet(() => lock.release().catch(() => {}));
    setTimeout(() => { if (door) quiet(() => door.destroy()); if (main) quiet(() => main.destroy()); M.clear(); }, 200);
  }

  // ---------- start ----------
  try {
    if (typeof Peer === 'undefined') throw new Error('net');
    try { setMain(await newPeer(my, token)); } catch (e) { await sleep(800); try { setMain(await newPeer(my, token)); } catch (x) { throw new Error('net'); } }
    if (create) { let r = await claim(0); if (r === 'net') { await sleep(800); r = await claim(0); } if (r !== 'ok') throw new Error(r === 'busy' ? 'busy' : 'net'); }
    else {
      // A free name means nobody is behind that door. Finding out this way takes a moment; an unanswered knock takes the server 5 seconds.
      const taken = await Promise.all([...Array(DOORS).keys()].map(async k => { for (let n = 0; n < 2; n++) try { (await newPeer(doorName(k), rnd(12))).destroy(); return false; } catch (e) { if (e && e.type === 'unavailable-id') return true; await sleep(500); } return null; }));
      const there = taken.map((x, k) => x ? k : -1).filter(k => k >= 0); let r = there.length ? 'time' : taken.includes(null) ? 'time' : 'none';
      if (there.length) r = await new Promise(ok => { let n = 0; there.forEach(k => knock(k).then(q => { if (q === 'ok') ok('ok'); else if (++n === there.length) ok('time'); })); if (linked) setTimeout(() => ok('time'), 5000); });
      if (r === 'ok') {
        const t0 = Date.now(), up = () => linkedUp().length || [...M.values()].some(m => m.pres); while (!up() && Date.now() - t0 < 13000) await sleep(80); if (!up()) throw new Error('net');
        const t1 = Date.now(); while (Date.now() - t1 < 1500 && [...M.values()].some(m => !m.pres)) await sleep(60); // so that a taken character is known right away
      } else if (!linked) throw new Error(r === 'none' ? 'none' : 'net');
    }
  } catch (e) { close(); throw e; }
  last = Date.now(); timer = setInterval(tick, 1000); document.addEventListener('visibilitychange', onVis); addEventListener('pagehide', bye); addEventListener('online', onNet); wakeLock(); tick();
  return {
    peers: () => { const now = Date.now(), r = [{ peer: my, sameTab: true, isMe: true, kind: 'viewer', presence: mine }]; M.forEach(m => { if (m.pres && now - m.fresh < 8000) r.push({ peer: m.id, sameTab: false, isMe: false, kind: 'viewer', presence: m.pres }); }); return r; },
    async presence(x){ const n = Object.assign({}, mine, x); for (const k in n) if (n[k] === null) delete n[k]; mine = n; if (dead) return; const s = JSON.stringify({ p: n }); M.forEach(m => raw(m, s, true)); },
    close, stats: () => ({ id: my, slot, signal: !!(main && main.open), members: [...M.values()].map(m => ({ id: m.id, direct: !!best(m), door: m.door, conns: m.conns.size, relayed: !best(m) && Date.now() - (m.fresh || 0) < 3000 })) })
  };
}
return { open };
})();
