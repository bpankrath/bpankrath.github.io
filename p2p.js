// P2P: online play for the version on its own website, no login.
// All phones of a lobby hold one WebSocket to a public relay (itty.ws, normal web port 443) that passes every message on to the others.
// So it works between any networks: mobile data, hotel or office Wi-Fi. The phones never connect to each other directly.
// P2P.open(code, create) -> { peers(), presence(patch), close(), empty, stats() }, the same shape as claude.ai's room.
//  - The channel is made from the lobby code. Nobody has to be there first: if the creator is away in WhatsApp, the lobby is simply empty until they return.
//  - After a screen lock, a change of network or silence the phone opens a new line and keeps its id.
// window.P2P_CONFIG = { url: 'wss://...' } picks another relay. Errors: 'busy' code in use, 'net' no connection.
window.P2P = (() => {
'use strict';
const BASE = (window.P2P_CONFIG || {}).url || 'wss://itty.ws/c/', FORGET = 8000, quiet = f => { try { f(); } catch (e) {} };
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };

async function open(code, create){
  const my = 'vr-' + rnd(10), url = BASE + 'vallendar-royale-3-' + String(code).toLowerCase(), M = new Map();
  let ws = null, mine = {}, dead = false, timer = 0, heard = 0, tries = 0, wait = 0, hiddenAt = 0, lock = null, total = 0, lines = 0, rx = 0, tx = 0;
  function read(s){
    if (typeof s !== 'string' || s.length > 60000) return; let d; try { d = JSON.parse(s); } catch (e) { return; } if (!d || typeof d !== 'object') return; heard = Date.now();
    if (d.type === 'join' || d.type === 'leave') { total = +d.total || total; return; }
    const m = d.message && typeof d.message === 'object' ? d.message : d; if (typeof m.i !== 'string' || m.i.length > 20 || m.i === my) return; rx++;
    if (m.bye) { M.delete(m.i); return; } if (!m.p || typeof m.p !== 'object' || Array.isArray(m.p) || (M.size > 15 && !M.has(m.i))) return;
    const o = M.get(m.i); if (o && m.p.t < o.p.t && Date.now() - o.at < 3000) return; M.set(m.i, { p: m.p, at: Date.now() });
  }
  // a new line; resolves once the relay has let us in
  function line(){
    return new Promise((ok, no) => {
      let w, done = false; const old = ws, end = e => { if (done) return; done = true; clearTimeout(t); if (e) { quiet(() => w.close()); no(e); } else ok(); }, t = setTimeout(() => end(new Error('net')), 9000);
      try { w = new WebSocket(url); } catch (e) { end(e); return; }
      w.onmessage = e => { if (dead) return; read(e.data); if (!done && ws !== w) enter(); }; w.onopen = () => setTimeout(() => { if (!done) enter(); }, 700);
      const enter = () => { if (dead) { end(new Error('net')); return; } ws = w; lines++; heard = Date.now(); if (old && old !== w) { old.onclose = old.onmessage = null; quiet(() => old.close()); } if (mine.g) send({ i: my, p: mine }); end(); };
      w.onerror = () => end(new Error('net')); w.onclose = () => { end(new Error('net')); if (ws === w) { ws = null; wait = 0; } };
    });
  }
  let making = false; async function again(){ if (making || dead) return; making = true; try { await line(); tries = 0; } catch (e) { tries++; wait = Date.now() + Math.min(4000, 400 * 2 ** tries); } finally { making = false; } }
  const send = o => { if (ws && ws.readyState === 1 && ws.bufferedAmount < 30000) { quiet(() => ws.send(JSON.stringify(o))); tx++; } };
  function tick(){
    if (dead) return; const now = Date.now(); M.forEach((o, id) => { if (now - o.at > FORGET) M.delete(id); }); if (document.hidden) return;
    if ((!ws || ws.readyState > 1) && now >= wait) again(); else if (ws && total > 1 && now - heard > 5000) { heard = now; again(); } // others are there but nothing arrives: the line is dead
  }
  async function wakeLock(){ try { if (!dead && !document.hidden && navigator.wakeLock && (!lock || lock.released)) { lock = await navigator.wakeLock.request('screen'); if (dead) lock.release(); } } catch (e) {} }
  const onVis = () => { if (document.hidden) { hiddenAt = Date.now(); return; } const g = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0; M.forEach(o => { o.at = Date.now(); }); if (g > 2500 || !ws || ws.readyState !== 1) { wait = 0; again(); } wakeLock(); }, bye = () => send({ i: my, bye: 1 }), onNet = () => { wait = 0; again(); };
  try { await line(); } catch (e) { await new Promise(r => setTimeout(r, 600)); try { await line(); } catch (x) { throw new Error('net'); } }
  if (create && total > 1) { dead = true; quiet(() => ws.close()); throw new Error('busy'); }
  timer = setInterval(tick, 1000); document.addEventListener('visibilitychange', onVis); addEventListener('pagehide', bye); addEventListener('online', onNet); wakeLock();
  if (!create && total > 1) { const t0 = Date.now(); while (!M.size && Date.now() - t0 < 1500) await new Promise(r => setTimeout(r, 50)); }
  return {
    empty: !create && !M.size,
    peers: () => [{ peer: my, sameTab: true, kind: 'viewer', presence: mine }, ...[...M].map(([id, o]) => ({ peer: id, sameTab: false, kind: 'viewer', presence: o.p }))],
    async presence(x){ const n = Object.assign({}, mine, x); for (const k in n) if (n[k] === null) delete n[k]; mine = n; send({ i: my, p: mine }); },
    close(){ if (dead) return; bye(); dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVis); removeEventListener('pagehide', bye); removeEventListener('online', onNet); if (lock) quiet(() => lock.release().catch(() => {})); setTimeout(() => quiet(() => ws && ws.close()), 150); },
    stats: () => ({ my, total, lines, rx, tx, up: !!ws && ws.readyState === 1, others: [...M.keys()] })
  };
}
return { open };
})();
