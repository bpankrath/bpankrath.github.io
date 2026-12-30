// BigMap: full-screen map overlay. draw(o) may be called often: the map, place names, title and legend are cached on an offscreen canvas.
// o = { img, play:[x0,z0,x1,z1], me:{x,z,yaw}, dots:[{x,z,c,n}], rings:[{x,z,r,c,fill}], flags:[{x,z,c}], places:[{n,x,z}] }
// rings.fill: true = light fill in the ring colour, a colour string = that fill, 'out' = everything OUTSIDE the circle is tinted (battle royale zone).
// Optional o.note: short text under the title (e.g. 'Zone schrumpft in 0:20'). Heights and widths come from the layout box, so a CSS-rotated parent is fine.
(function(){
'use strict';
const INK = '#1a1420', Y = '#ffe21f', PI = Math.PI, F = px => px + 'px Bangers,"Arial Black",Impact,sans-serif';
let box = null, cv = null, c = null, on = false, last = null, bg = null, key = '', V = null, side = new Map(), at = 0, imgId = 0; const ids = new WeakMap();
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
function text(g, s, x, y, px, col, al, w){ g.font = F(px); g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = w || Math.max(3, px * .26); g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function arrow(g, x, y, a, k){ g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.beginPath(); g.moveTo(0, -13); g.lineTo(9.5, 10); g.lineTo(0, 5.5); g.lineTo(-9.5, 10); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = Y; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
function flag(g, x, y, col, k){ g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; const p = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -21); }, f = () => { g.beginPath(); g.moveTo(0, -21); g.quadraticCurveTo(5, -25, 9, -21); g.quadraticCurveTo(13, -18, 17, -21); g.lineTo(17, -10); g.quadraticCurveTo(13, -7, 9, -10); g.quadraticCurveTo(5, -13, 0, -10); g.closePath(); }; g.strokeStyle = INK; g.lineWidth = 7; p(); g.stroke(); g.lineWidth = 5; f(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2.6; p(); g.stroke(); g.fillStyle = col; f(); g.fill(); g.restore(); }
function dot(g, x, y, col, r){ g.beginPath(); g.arc(x, y, r + 2.4, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); }

function layout(o, W, H, D){
  const P = o.play || [-150, -150, 150, 150], pw = P[2] - P[0], ph = P[3] - P[1], col = clamp(W * .2, 118, 190), cs = getComputedStyle(box), pad = n => parseFloat(cs.getPropertyValue(n)) || 0, pl = pad('padding-left'), pr = pad('padding-right');
  // play fills the height; if it is very wide it may use everything right of the legend
  const x0 = pl + col, room = W - x0 - pr - 6, s = Math.min((H - 8) / ph, room / pw), free = W - pl - pr, w = pw * s; let cx = pl + free / 2; cx = Math.max(cx, x0 + w / 2 + 4); cx = Math.min(cx, W - pr - w / 2 - 4);
  V = { W, H, s, ox: cx - (P[0] + P[2]) / 2 * s, oy: H / 2 - (P[1] + P[3]) / 2 * s, P, col, pl, x0, pr, lab: [] };
  bg = bg || document.createElement('canvas'); bg.width = Math.round(W * D); bg.height = Math.round(H * D); const g = bg.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'high';
  g.fillStyle = '#1a1236'; g.fillRect(0, 0, W, H); const X = x => V.ox + x * s, Z = z => V.oy + z * s;
  // the map runs on past the play area as far as the picture goes, dimmed
  const mx0 = Math.max(x0, X(-150)), mx1 = Math.min(W, X(150)); V.clip = [mx0, Math.max(0, Z(-150)), mx1, Math.min(H, Z(150))];
  g.save(); g.beginPath(); g.rect(V.clip[0], V.clip[1], V.clip[2] - V.clip[0], V.clip[3] - V.clip[1]); g.clip(); if (o.img) g.drawImage(o.img, X(-150), Z(-150), 300 * s, 300 * s); else { g.fillStyle = '#86ad55'; g.fillRect(0, 0, W, H); }
  g.fillStyle = '#1a1236a6'; g.beginPath(); g.rect(0, 0, W, H); g.rect(X(P[0]), Z(P[1]), w, ph * s); g.fill('evenodd'); g.restore();
  // place names: try spots around the point, keep the first that hits nothing
  const px = clamp(H * .042, 14, 24), used = []; for (const f of o.flags || []) { const x = X(f.x), y = Z(f.z); used.push([x - 5, y - 27, x + 21, y + 3]); } const nf = used.length, PL = (o.places || []).filter(p => p.x > P[0] && p.x < P[2] && p.z > P[1] && p.z < P[3]); for (const p of PL) used.push([X(p.x) - 4, Z(p.z) - 4, X(p.x) + 4, Z(p.z) + 4]);
  PL.forEach((p, i) => { g.font = F(px); const x = X(p.x), y = Z(p.z), tw = g.measureText(p.n).width / 2 + 5, th = px * .62, B = V.clip; let best = null, bs = 1e9;
    for (const d of [1, 1.9, 2.8, 3.8]) for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [.8, -1], [-.8, -1], [.8, 1], [-.8, 1]]) { const cx = clamp(x + dx * (dy ? tw * .9 : tw + 7) , B[0] + tw + 3, B[2] - tw - 3), cy = clamp(y + dy * (th + 6) * d, B[1] + th + 5, B[3] - th - 5), b = [cx - tw, cy - th, cx + tw, cy + th]; let q = d; used.forEach((u, k) => { if (k !== i + nf && hit(b, u)) q += 100; }); if (hit(b, used[i + nf])) q += 5; if (q < bs) { bs = q; best = [cx, cy, b]; } }
    used.push(best[2]); V.lab.push({ b: best[2], n: p.n, x, y, cx: best[0], cy: best[1], px, far: Math.abs(best[1] - y) > th + 14 }); });
  // compass
  const kx = V.clip[2] - 24, ky = V.clip[1] + 30; g.beginPath(); g.moveTo(kx, ky - 18); g.lineTo(kx + 8, ky + 2); g.lineTo(kx - 8, ky + 2); g.closePath(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ff5a4d'; g.fill(); text(g, 'N', kx, ky + 11, 17, '#fff');
  // title and legend
  const lx = pl + 14, big = Math.min(44, (col - 22) / 4.1); g.save(); g.translate(lx, 14 + big * .62); g.rotate(-.05); text(g, 'Vallendar', 0, 0, big, Y, 'left'); g.restore(); V.note = 14 + big * 1.45;
  text(g, 'Tippen zum Schließen', lx, H - 18, Math.min(14, col / 9.5), '#ffffffd0', 'left', 3);
}
function legend(o){
  const g = c, x = V.pl + 26, L = [[(y) => arrow(g, x, y, .5, .72), 'Du']]; const names = []; let gegner = false, dunk = null;
  for (const d of o.dots || []) { if (!d.n) { dunk = dunk || d.c; continue; } gegner = true; if (!names.some(q => q.c === d.c)) names.push(d); }
  if (gegner) L.push([y => { dot(g, x - 5, y - 1, names[0].c, 5); if (names[1]) dot(g, x + 5, y + 1, names[1].c, 5); }, 'Mäuse']); if (dunk) L.push([y => dot(g, x, y, dunk, 3.6), 'Käse']);
  if (o.flags && o.flags.length) L.push([y => flag(g, x - 6, y + 10, o.flags[0].c, .85), 'Flagge']); if (o.rings && o.rings.length) L.push([y => { g.beginPath(); g.arc(x, y, 8, 0, 7); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = o.rings[0].c || '#fff'; g.stroke(); }, 'Zone']);
  const h = Math.min(30, (V.H - V.note - 70) / L.length), y0 = V.note + (o.note ? 40 : 18) + h / 2; L.forEach(([f, n], i) => { const y = y0 + i * h; f(y); text(g, n, x + 19, y + 1, 18, '#fff', 'left', 4); });
  // who is where: list on the free side of the map
  const rx = V.clip[2] + 24, rw = V.W - V.pr - rx, P = (o.dots || []).filter(d => d.n).slice(0, 12); if (rw > 105 && P.length) { const rh = Math.min(28, (V.H - 40) / P.length); P.forEach((d, i) => { const y = 26 + i * rh; dot(g, rx + 4, y, d.c || '#ff4a3d', 5.2); text(g, d.n, rx + 18, y + 1, 17, '#fff', 'left', 4); }); }
  if (o.note) text(g, o.note, V.pl + 14, V.note + 14, Math.min(17, V.col / 8.5), '#ff9ecb', 'left', 4);
}
function render(){
  const o = last; if (!on || !o || !box) return; const W = box.clientWidth, H = box.clientHeight, D = Math.min(3, Math.max(1, window.devicePixelRatio || 1)); if (!W || !H) return;
  if (o.img && !ids.has(o.img)) ids.set(o.img, ++imgId); const k = [W, H, D, o.img ? ids.get(o.img) : 0, o.img && (o.img.naturalWidth || o.img.width), o.play, (o.places || []).map(p => p.n + p.x + p.z), (o.flags || []).length, document.fonts && document.fonts.check('20px Bangers')].join();
  if (k !== key) { key = k; side.clear(); cv.width = Math.round(W * D); cv.height = Math.round(H * D); layout(o, W, H, D); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(D, 0, 0, D, 0, 0); const s = V.s, X = x => V.ox + x * s, Z = z => V.oy + z * s, B = V.clip;
  c.save(); c.beginPath(); c.rect(B[0], B[1], B[2] - B[0], B[3] - B[1]); c.clip();
  for (const r of o.rings || []) { const x = X(r.x), y = Z(r.z), R = Math.max(0, r.r * s), q = r.c || '#fff'; if (r.fill) { c.beginPath(); if (r.fill === 'out') c.rect(B[0], B[1], B[2] - B[0], B[3] - B[1]); c.moveTo(x + R, y); c.arc(x, y, R, 0, PI * 2); c.save(); c.globalAlpha = typeof r.fill === 'string' && r.fill !== 'out' ? 1 : r.fill === 'out' ? .34 : .2; c.fillStyle = typeof r.fill === 'string' && r.fill !== 'out' ? r.fill : q; c.fill('evenodd'); c.restore(); } c.beginPath(); c.arc(x, y, R, 0, PI * 2); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = q; c.stroke(); }
  c.restore(); const in_ = (x, y) => [clamp(x, B[0] + 9, B[2] - 9), clamp(y, B[1] + 9, B[3] - 9)];
  const m = o.me, mp = m && in_(X(m.x), Z(m.z)); if (m) { const a = PI - m.yaw; c.save(); c.translate(mp[0], mp[1]); c.rotate(a); const g = c.createRadialGradient(0, 0, 6, 0, 0, 62); g.addColorStop(0, '#ffe21fb0'); g.addColorStop(1, '#ffe21f00'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 62, -PI / 2 - .5, -PI / 2 + .5); c.closePath(); c.fill(); c.restore(); }
  const used = V.lab.map(l => l.b), W2 = (V.P[2] - V.P[0]) * s, H2 = (V.P[3] - V.P[1]) * s; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(X(V.P[0]), Z(V.P[1]), W2, H2); c.strokeStyle = Y; c.lineWidth = 3; c.strokeRect(X(V.P[0]), Z(V.P[1]), W2, H2);
  (o.dots || []).forEach(d => { if (!d.n) { const p = in_(X(d.x), Z(d.z)); dot(c, p[0], p[1], d.c || Y, 3.2); } });
  for (const l of V.lab) { dot(c, l.x, l.y, '#fff', 2.6); if (l.far) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.cx, l.cy); c.stroke(); } c.globalAlpha = mp && hit(l.b, [mp[0] - 9, mp[1] - 9, mp[0] + 9, mp[1] + 9]) ? .6 : 1; text(c, l.n, l.cx, l.cy, l.px, '#fff'); c.globalAlpha = 1; } if (mp) used.push([mp[0] - 12, mp[1] - 12, mp[0] + 12, mp[1] + 12]); const D2 = (o.dots || []).map(d => { const p = in_(X(d.x), Z(d.z)); if (d.n) used.push([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6]); return p; });
  for (const f of o.flags || []) { const p = in_(X(f.x), Z(f.z)); flag(c, p[0], p[1], f.c, 1.05); used.push([p[0] - 5, p[1] - 27, p[0] + 21, p[1] + 3]); }
  (o.dots || []).forEach((d, i) => { if (d.n) dot(c, D2[i][0], D2[i][1], d.c || '#ff4a3d', 5.2); });
  // names next to the dots: keep last time's side while it is free, leave the name out when there is no room
  const px = clamp(V.H * .034, 12, 18); (o.dots || []).forEach((d, i) => { if (!d.n) return; c.font = F(px); const [x, y] = D2[i], w = c.measureText(d.n).width + 6, h = px * .55, O = [[9, -h, 'left'], [-9 - w, -h, 'right'], [-w / 2, -h * 2 - 7, 'center'], [-w / 2, 8, 'center']], f = side.get(d.n) || 0; for (let k = 0; k < 4; k++) { const j = (f + k) % 4, q = O[j], b = [x + q[0], y + q[1], x + q[0] + w, y + q[1] + 2 * h]; if (b[0] < B[0] || b[2] > B[2] || b[1] < B[1] || b[3] > B[3] || used.some(u => hit(u, b))) continue; used.push(b); side.set(d.n, j); text(c, d.n, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2 + 1, px, '#fff', 'center', 3.6); break; } });
  if (m) arrow(c, mp[0], mp[1], PI - m.yaw, 1.05); legend(o);
}
window.BigMap = {
  mount(par, onClose){
    if (box) box.remove(); box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0;z-index:6;display:none;pointer-events:auto;touch-action:none;background:#1a1236;padding:0 var(--r,0px) 0 var(--l,0px)'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Karte von Vallendar');
    cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; c = cv.getContext('2d'); box.append(cv); par.append(box); key = ''; on = false;
    for (const e of ['pointerdown', 'pointermove', 'touchstart', 'mousedown']) box.addEventListener(e, v => v.stopPropagation(), { passive: true });
    // close on click, so the same tap cannot reach a button underneath; the tap that opened the map is ignored
    box.addEventListener('click', v => { v.stopPropagation(); if (on && performance.now() - at > 250) { this.close(); if (onClose) onClose(); } });
  },
  open(){ if (!box || on) return; on = true; at = performance.now(); box.style.display = 'block'; if (last) render(); },
  close(){ on = false; if (box) box.style.display = 'none'; },
  isOpen: () => on,
  draw(o){ last = o; if (on) render(); }
};
})();
