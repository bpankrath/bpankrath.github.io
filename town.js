// TOWN: builds the 3D town of Vallendar from map.json (OpenStreetMap footprints, real terrain).
// window.buildTown(map, groundTexture) -> { group, height(x,z), collide(p,r), free(x,z), water(x,z), flow(x,z), ... }
(function(){
'use strict';
const T = TOON, FL = 2;
window.HOLE = { uP: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() } };
// Cuts a dithered window into anything between camera and player.
const HOLE_FN = '#ifndef HT\n#define HT 0.95\n#endif\nuniform vec3 uP; uniform vec3 uC; varying vec3 vWP;\nvoid hole(){ vec3 d=uP-uC; float t=dot(vWP-uC,d)/dot(d,d); if(t>0.0&&t<HT){ float r=length(vWP-uC-d*t); float k=smoothstep(.35,.8,r); vec2 q=mod(floor(gl_FragCoord.xy),4.0); float m=mod(q.x*2.0+q.y*7.0+mod(q.x,2.0)*3.0,16.0)/16.0; if(k<m+0.03) discard; } }\n';
function holed(m, tree){
  if (!tree) return m;               // the camera itself stays out of houses
  m.customProgramCacheKey = () => 'holed' + !!tree; m.onBeforeCompile = s => {
    s.uniforms.uP = HOLE.uP; s.uniforms.uC = HOLE.uC;
    s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;');
    s.fragmentShader = HOLE_FN + s.fragmentShader.replace('void main() {', tree ? 'void main() {\nhole(); { vec2 q=mod(floor(gl_FragCoord.xy),4.0); if(length(vWP-uC)<4.2+mod(q.x*2.0+q.y*7.0,16.0)*.12) discard; }' : 'void main() {\nhole();');
  };
  return m;
}
const INKC = '#2a1c2b';
function win(c, x, y, w, h, shut){
  if (shut) { c.fillStyle = shut; c.strokeStyle = INKC; c.lineWidth = 5; for (const s of [x - w * .42, x + w]) { c.fillRect(s, y, w * .42, h); c.strokeRect(s, y, w * .42, h); c.beginPath(); for (let i = 1; i < 5; i++) { c.moveTo(s + 4, y + h * i / 5); c.lineTo(s + w * .42 - 4, y + h * i / 5); } c.lineWidth = 2; c.stroke(); c.lineWidth = 5; } }
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#bfeaff'); g.addColorStop(.5, '#5fb4e6'); g.addColorStop(1, '#3f86c4');
  c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x + w * .15, y + h); c.lineTo(x + w * .5, y); c.lineTo(x + w * .72, y); c.lineTo(x + w * .37, y + h); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(x, y, w, h); c.lineWidth = 6; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .4); c.lineTo(x + w, y + h * .4); c.stroke();
  c.strokeStyle = INKC; c.lineWidth = 4; c.strokeRect(x - 6, y - 6, w + 12, h + 12);
  c.fillStyle = '#fff'; c.fillRect(x - 12, y + h + 6, w + 24, 12); c.strokeRect(x - 12, y + h + 6, w + 24, 12);
}
function flowers(c, x, y, w){ c.fillStyle = '#7a4a2c'; c.fillRect(x, y, w, 14); c.strokeStyle = INKC; c.lineWidth = 3; c.strokeRect(x, y, w, 14); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#ff4d6d' : '#4faa3c'; c.beginPath(); c.arc(x + 6 + i * (w - 12) / 8, y - 3 - (i % 3) * 3, 8, 0, 7); c.fill(); } }
function door(c, x, y, w, h, col){ c.fillStyle = col; c.strokeStyle = INKC; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 20); c.quadraticCurveTo(x + w / 2, y - 18, x + w, y + 20); c.lineTo(x + w, y + h); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 3; c.strokeRect(x + 12, y + 32, w - 24, h * .3); c.strokeRect(x + 12, y + 44 + h * .3, w - 24, h * .36); c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(x + w - 13, y + h * .55, 6, 0, 7); c.fill(); }
// one texture = 2 bays wide; top half: upper floor, bottom half: ground floor
const KINDS = 10;
function facades(){ const t = T.tex(512, 512 * KINDS, c => { for (let k = 0; k < KINDS; k++) { c.save(); c.beginPath(); c.rect(0, k * 512, 512, 512); c.clip(); c.translate(0, k * 512); facade(c, k); c.restore(); } }); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t; }
function facade(c, kind){
  {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(90,60,70,.07)'; for (let i = 0; i < 90; i++) c.fillRect(Math.random() * 512, Math.random() * 512, 24 + Math.random() * 40, 5);
    if (kind === 1) {                                   // Fachwerk
      c.strokeStyle = '#5a3426'; c.lineWidth = 20; c.beginPath();
      for (const x of [0, 256, 512]) { c.moveTo(x, 0); c.lineTo(x, 256); } c.moveTo(0, 10); c.lineTo(512, 10); c.moveTo(0, 246); c.lineTo(512, 246);
      c.moveTo(10, 246); c.lineTo(60, 10); c.moveTo(246, 246); c.lineTo(196, 10); c.moveTo(266, 10); c.lineTo(316, 246); c.moveTo(502, 10); c.lineTo(452, 246); c.moveTo(0, 190); c.lineTo(512, 190); c.stroke();
      win(c, 92, 50, 72, 112); win(c, 348, 50, 72, 112); flowers(c, 80, 176, 96); flowers(c, 336, 176, 96);
      c.fillStyle = '#cdbfae'; c.fillRect(0, 256, 512, 256); c.strokeStyle = 'rgba(60,40,50,.35)'; c.lineWidth = 3;
      for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) c.strokeRect(x * 64 - (y % 2) * 32, 256 + y * 43, 64, 43);
      door(c, 82, 318, 92, 194, '#7b2f2a'); win(c, 344, 340, 84, 92, '#2f6b52');
    } else if (kind === 3) {                            // brick church (St. Marzellinus und Petrus)
      c.fillStyle = '#9a7358'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 32; y++) for (let x = -1; x < 16; x++) { c.fillStyle = ['#8f6a50', '#a57c5f', '#96705a', '#86624a'][(x * 7 + y * 5 + 40) % 4]; c.fillRect(x * 34 + (y % 2) * 17 + 1, y * 16 + 1, 32, 14); }
      for (const y0 of [0, 256]) for (const x of [128, 384]) { c.fillStyle = '#6f4f3d'; c.strokeStyle = INKC; c.lineWidth = 5; const A = (w, t) => { c.beginPath(); c.moveTo(x - w, y0 + 256); c.lineTo(x - w, y0 + t); if (y0) { c.lineTo(x + w, y0 + t); } else c.arc(x, y0 + t, w, Math.PI, 0); c.lineTo(x + w, y0 + 256); c.closePath(); c.fill(); c.stroke(); }; A(60, y0 ? 0 : 90); c.fillStyle = '#3c4a63'; A(38, y0 ? 0 : 92); c.strokeStyle = '#d8cdb8'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y0 + (y0 ? 0 : 60)); c.lineTo(x, y0 + 256); for (let k = 0; k < 4; k++) { c.moveTo(x - 36, y0 + 100 + k * 44); c.lineTo(x + 36, y0 + 100 + k * 44); } c.stroke(); }
    } else if (kind === 4) {                            // Marienburg: white plaster, ochre sandstone frames
      for (const y0 of [0, 256]) { c.fillStyle = '#e2b765'; c.fillRect(0, y0, 512, 16); c.fillStyle = '#c99a4c'; c.fillRect(0, y0 + 16, 512, 5); for (const x of [92, 348]) { c.fillStyle = '#e6bd6c'; c.strokeStyle = INKC; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 20, y0 + 220); c.lineTo(x - 20, y0 + 60); c.quadraticCurveTo(x + 36, y0 + 26, x + 92, y0 + 60); c.lineTo(x + 92, y0 + 220); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#56718f'; c.beginPath(); c.moveTo(x, y0 + 204); c.lineTo(x, y0 + 72); c.quadraticCurveTo(x + 36, y0 + 52, x + 72, y0 + 72); c.lineTo(x + 72, y0 + 204); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); for (const q of [24, 48]) { c.moveTo(x + q, y0 + 62); c.lineTo(x + q, y0 + 202); } for (let k = 0; k < 4; k++) { c.moveTo(x + 2, y0 + 84 + k * 30); c.lineTo(x + 70, y0 + 84 + k * 30); } c.stroke(); c.fillStyle = '#d9a951'; c.strokeStyle = INKC; c.lineWidth = 3; c.fillRect(x - 28, y0 + 216, 128, 14); c.strokeRect(x - 28, y0 + 216, 128, 14); } } c.fillStyle = '#d8b06a'; c.fillRect(0, 478, 512, 34);
    } else if (kind === 7) {                            // building C: plain white plaster
      c.fillStyle = 'rgba(70,60,70,.16)'; c.fillRect(0, 0, 512, 8); c.fillStyle = '#8c8a90'; c.fillRect(0, 486, 512, 26); win(c, 356, 70, 60, 96); win(c, 356, 336, 60, 96);
    } else if (kind === 8) {                            // row on the square: arcades below, ochre window frames above
      c.fillStyle = 'rgba(70,60,70,.12)'; c.fillRect(0, 0, 512, 8);
      for (const [x, w, y, h] of [[96, 76, 70, 104], [330, 116, 56, 170]]) { c.fillStyle = '#e6bd6c'; c.strokeStyle = INKC; c.lineWidth = 5; c.fillRect(x - 18, y - 18, w + 36, h + 36); c.strokeRect(x - 18, y - 18, w + 36, h + 36); c.fillStyle = '#7fb3d0'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x + 8, y + h); c.lineTo(x + w * .5, y); c.lineTo(x + w * .75, y); c.lineTo(x + w * .4, y + h); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(x, y, w, h); c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); c.strokeStyle = INKC; c.lineWidth = 3; c.strokeRect(x - 5, y - 5, w + 10, h + 10); }
      for (const [x, w] of [[26, 204], [290, 190]]) { const A = o => { c.beginPath(); c.moveTo(x + o, 512); c.lineTo(x + o, 330 + o * .4); c.lineTo(x + 34 + o * .6, 296 + o); c.lineTo(x + w - 34 - o * .6, 296 + o); c.lineTo(x + w - o, 330 + o * .4); c.lineTo(x + w - o, 512); c.closePath(); }; A(0); c.fillStyle = '#b9b2b0'; c.fill(); c.strokeStyle = INKC; c.lineWidth = 6; c.stroke(); A(18); c.fillStyle = '#4d5a68'; c.fill(); c.fillStyle = '#7fa8b6'; c.fillRect(x + 34, 346, w * .4, 140); c.fillRect(x + 44 + w * .4, 346, w * .34, 140); c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(x + 34, 346, w * .4, 140); c.strokeRect(x + 44 + w * .4, 346, w * .34, 140); c.beginPath(); c.moveTo(x + 34 + w * .2, 346); c.lineTo(x + 34 + w * .2, 486); c.stroke(); } c.fillStyle = '#6a625f'; c.fillRect(0, 488, 26, 24); c.fillRect(230, 488, 60, 24); c.fillRect(480, 488, 32, 24);
    } else if (kind === 9) {                            // building B: plain white, arched ochre window frames
      for (const y0 of [0, 256]) for (const x of [96, 352]) { const A = o => { c.beginPath(); c.moveTo(x + o, y0 + 206 - o * .8); c.lineTo(x + o, y0 + 72); c.quadraticCurveTo(x + 32, y0 + 44 + o * .9, x + 64 - o, y0 + 72); c.lineTo(x + 64 - o, y0 + 206 - o * .8); c.closePath(); }; A(-15); c.fillStyle = '#e6bd6c'; c.fill(); c.strokeStyle = INKC; c.lineWidth = 4; c.stroke(); A(0); c.fillStyle = '#fff'; c.fill(); A(7); c.fillStyle = '#56718f'; c.fill(); c.fillStyle = '#fff'; c.fillRect(x + 29, y0 + 60, 6, 140); c.fillRect(x + 6, y0 + 104, 52, 6); } c.fillStyle = '#77747a'; c.fillRect(0, 490, 512, 22);
    } else if (kind === 5) {                            // supermarket
      c.fillStyle = '#e9e7e3'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#cc1230'; c.fillRect(0, 150, 512, 106); c.fillStyle = '#8f0c22'; c.fillRect(0, 248, 512, 8); c.fillStyle = '#fff'; c.font = '900 84px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.fillText('REWE', 256, 232);
      c.fillStyle = 'rgba(60,50,60,.14)'; for (let x = 0; x < 512; x += 64) c.fillRect(x, 0, 4, 150); const gl = c.createLinearGradient(0, 256, 512, 512); gl.addColorStop(0, '#bfe6f5'); gl.addColorStop(1, '#4f8fb5'); c.fillStyle = gl; c.fillRect(0, 268, 512, 214); c.strokeStyle = '#3b3f4a'; c.lineWidth = 10; for (let x = 0; x <= 512; x += 128) { c.beginPath(); c.moveTo(x, 262); c.lineTo(x, 486); c.stroke(); } c.strokeRect(-10, 264, 532, 222); for (const [x, q] of [[20, '#ffd21f'], [148, '#fff'], [276, '#ff8a3c'], [404, '#8fd06a']]) { c.fillStyle = q; c.fillRect(x, 330, 74, 96); c.fillStyle = '#cc1230'; c.font = '900 40px sans-serif'; c.textAlign = 'left'; c.fillText(['-20%', '0,99', 'NEU', 'BIO'][(x / 128) | 0], x + 2, 392, 70); } c.fillStyle = '#55555f'; c.fillRect(0, 484, 512, 28);
    } else if (kind === 6) {                            // plain plaster house, no shutters
      for (const [x, y0] of [[92, 0], [348, 0], [348, 256]]) { c.fillStyle = '#d9d2c6'; c.fillRect(x - 14, y0 + 44, 104, 152); win(c, x, y0 + 58, 76, 122); } c.fillStyle = 'rgba(70,60,70,.2)'; c.fillRect(0, 470, 512, 42); door(c, 84, 312, 94, 200, '#5a4636');
    } else if (kind === 2) {                            // modern
      c.fillStyle = 'rgba(60,50,80,.13)'; c.fillRect(0, 0, 512, 12); c.fillRect(0, 256, 512, 12);
      win(c, 36, 60, 184, 120); win(c, 292, 60, 184, 120); win(c, 30, 318, 196, 150); win(c, 286, 318, 196, 150);
    } else {
      const sh = '#5f7f73'; win(c, 92, 56, 72, 122, sh); win(c, 348, 56, 72, 122, sh); flowers(c, 338, 186, 92);
      c.fillStyle = 'rgba(70,50,60,.16)'; c.fillRect(0, 250, 512, 9); door(c, 80, 312, 94, 200, '#3b5d8f'); win(c, 344, 324, 80, 104, sh);
    }
  }
}
function roofTex(){
  const t = T.tex(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.lineWidth = 5; for (let y = 0; y < 5; y++) for (let x = -1; x < 5; x++) { const X = x * 64 + (y % 2) * 32, Y = y * 64 - 32; c.fillStyle = ['#fff', '#ece6ea', '#ddd5dc'][(x * 3 + y * 5 + 9) % 3]; c.strokeStyle = 'rgba(42,28,43,.55)'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 40); c.quadraticCurveTo(X + 32, Y + 78, X + 64, Y + 40); c.lineTo(X + 64, Y); c.fill(); c.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const WALLS = [0xffffff, 0xfaf6ec, 0xf4efe4, 0xffffff, 0xf3e6c4, 0xe9e7e4, 0xfbf3df, 0xf0dcb4, 0xffffff, 0xe6ddd0, 0xf6ead2, 0xf2efe9];
const ROOFS = [0x474c5a, 0x3f4350, 0x525765, 0x4a4f5d, 0x5a4a44, 0x474c5a, 0x565b69, 0x3f4350, 0x7a4a3a, 0x4d525f, 0x444956, 0x525765];
class Buf {
  constructor(){ this.p = []; this.n = []; this.u = []; this.c = []; this.k = -1; }
  tri(a, b, c, ua, ub, uc, col){
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.p.push(...a, ...b, ...c); for (const q of [ua, ub, uc]) this.u.push(q[0], this.k < 0 ? q[1] : (KINDS - 1 - this.k + Math.min(.997, Math.max(.003, q[1]))) / KINDS); for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); }
  }
  quad(a, b, c, d, u0, v0, u1, v1, col){ this.tri(a, b, c, [u0, v0], [u1, v0], [u1, v1], col); this.tri(a, c, d, [u0, v0], [u1, v1], [u0, v1], col); }
  geo(){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
window.textSprite = function(text, h, o){
  o = o || {}; const f = '400 100px Bangers, "Arial Black", Impact, sans-serif', m = document.createElement('canvas').getContext('2d'); m.font = f; const w = Math.ceil(m.measureText(text).width) + 50;
  const tx = T.tex(w, 140, c => { c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (o.bg) { c.fillStyle = o.bg; c.strokeStyle = '#1a1420'; c.lineWidth = 8; c.beginPath(); c.roundRect(6, 6, w - 12, 128, 26); c.fill(); c.stroke(); } c.lineWidth = o.bg ? 0.01 : 20; c.strokeStyle = '#1a1420'; c.strokeText(text, w / 2, 76); c.fillStyle = o.color || '#fff'; c.fillText(text, w / 2, 76); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: !o.top, fog: false })); s.scale.set(h * w / 140, h, 1); s.renderOrder = 20; return s;
};
const CORE = [-68, -62, 38, 60], PLAY = [-138, -138, 138, 138];
// fine ink strokes on the ground close to the camera: red channel grass tufts, green channel stone grain
let grain; function detailed(m){
  if (!grain) { grain = T.tex(512, 512, c => { c.fillStyle = 'rgb(128,128,128)'; c.fillRect(0, 0, 512, 512); c.globalCompositeOperation = 'lighter'; const R = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })(), wrap = f => { for (const x of [-512, 0, 512]) for (const y of [-512, 0, 512]) { c.save(); c.translate(x, y); f(); c.restore(); } };
    for (let i = 0; i < 90; i++) { const x = R() * 512, y = R() * 512, up = R() < .5; c.globalCompositeOperation = up ? 'lighter' : 'multiply'; c.strokeStyle = up ? 'rgb(34,0,0)' : 'rgb(165,255,255)'; c.lineWidth = 4; wrap(() => { c.beginPath(); for (const d of [-9, 0, 9]) { c.moveTo(x + d * .5, y); c.quadraticCurveTo(x + d * .6, y - 9, x + d * 1.3, y - 17); } c.stroke(); }); }
    for (let i = 0; i < 130; i++) { const x = R() * 512, y = R() * 512, w = 5 + R() * 16, up = R() < .5; c.globalCompositeOperation = up ? 'lighter' : 'multiply'; c.fillStyle = up ? 'rgb(0,16,0)' : 'rgb(255,205,255)'; wrap(() => { c.beginPath(); c.ellipse(x, y, w, 3 + w * .25, R() * 0, 0, 7); c.fill(); }); } }); grain.colorSpace = THREE.NoColorSpace; grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.anisotropy = 4; }
  m.onBeforeCompile = s => { s.uniforms.gr = { value: grain }; s.vertexShader = 'varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xz;'); s.fragmentShader = 'uniform sampler2D gr; varying vec2 vG;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 d=texture2D(gr,vG/5.).rg; float k=smoothstep(.02,.12,diffuseColor.g-diffuseColor.r); diffuseColor.rgb*=mix(d.g,d.r,k)*2.; }'); }; return m;
}
window.buildTown = function(M, ground, arenaTx){
  M.play = PLAY.slice(); BURGPLATZ.prep(M);
  const G = new THREE.Group(), N = M.N, H = M.H, st = 2 * H / (N - 1), g = M.g;
  function base(x, z){
    const u = Math.min(Math.max((x + H) / st, 0), N - 1.001), v = Math.min(Math.max((z + H) / st, 0), N - 1.001), i = u | 0, j = v | 0, f = u - i, k = v - j, a = j * N + i;
    return f + k <= 1 ? g[a] + (g[a + 1] - g[a]) * f + (g[a + N] - g[a]) * k : g[a + N + 1] + (g[a + N] - g[a + N + 1]) * (1 - f) + (g[a + 1] - g[a + N + 1]) * (1 - k);
  }
  const height = BURGPLATZ.ground(base), low = BURGPLATZ.sink(g, N, H);
  // ---- terrain
  { const p = [], u = [], ix = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { p.push(-H + i * st, low[j * N + i], -H + j * st); u.push(i / (N - 1), 1 - j / (N - 1)); if (i < N - 1 && j < N - 1) { const a = j * N + i; ix.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); ge.setIndex(ix); ge.computeVertexNormals();
    const inA = (i, j) => i >= 25 && i < 69 && j >= 28 && j < 72, A = [], B = []; for (let j = 0, q = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++, q += 6) (inA(i, j) ? A : B).push(...ix.slice(q, q + 6));
    const norm = ge.attributes.normal; for (const [list, tx, x0, z0, sz] of [[B, ground, -H, -H, 2 * H], [A, arenaTx, -75, -66, 132]]) { const q = new THREE.BufferGeometry(), uv = []; for (let k = 0; k < p.length; k += 3) uv.push((p[k] - x0) / sz, 1 - (p[k + 2] - z0) / sz); q.setAttribute('position', ge.attributes.position); q.setAttribute('normal', norm); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(list); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; G.add(new THREE.Mesh(q, detailed(new THREE.MeshLambertMaterial({ map: tx })))); } }
  // outer hills
  { const p = [], c = [], a = new THREE.Color(0x7fb950), b = new THREE.Color(0x5b9a63); for (let i = 0; i < 72; i++) for (const [r0, r1, h0, h1, q] of [[196, 330, -3, 1, a], [330, 520, 1, 0, b]]) { const A = i / 72 * 6.2832, B = (i + 1) / 72 * 6.2832, hh = x => r0 < 300 ? 16 + 9 * Math.sin(x * 5) + 6 * Math.sin(x * 11 + 1) : 44 + 16 * Math.sin(x * 4 + 2) + 8 * Math.sin(x * 9); const P = (x, r, y) => [Math.cos(x) * r, y, Math.sin(x) * r]; const q0 = P(A, r0, -3), q1 = P(B, r0, -3), t0 = P(A, r1, hh(A)), t1 = P(B, r1, hh(B)); p.push(...q0, ...t0, ...q1, ...q1, ...t0, ...t1); for (let k = 0; k < 6; k++) { const d = q.clone().multiplyScalar(k === 0 || k === 2 || k === 3 ? .92 : 1.08); c.push(d.r, d.g, d.b); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.add(new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    const pl = new THREE.Mesh(new THREE.CircleGeometry(340, 48), new THREE.MeshLambertMaterial({ color: 0x86b956 })); pl.rotation.x = -Math.PI / 2; pl.position.y = -2.4; G.add(pl); }
  // Rhine
  const wm = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, vertexShader: 'varying vec2 p; void main(){ p=(modelMatrix*vec4(position,1.0)).xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float t; varying vec2 p; float w(vec2 q){ return sin(q.x*.9+t*1.3+sin(q.y*.7+t))*sin(q.y*1.1-t*.9+sin(q.x*.6)); } void main(){ vec2 r=mat2(.64,-.77,.77,.64)*p; float a=w(r*vec2(.45,1.5)+vec2(t*1.2,0.)); float b=w(r*vec2(.9,2.6)+vec2(t*1.8,4.)); vec3 c=mix(vec3(.11,.52,.80),vec3(.22,.68,.90),smoothstep(-.4,.5,a)); c=mix(c,vec3(.93,.99,1.),step(.80,b*.6+a*.5)); gl_FragColor=vec4(pow(c,vec3(1.6)),.95); #include <colorspace_fragment>\n}'.replace(' #include', '\n#include') });
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), wm); s.rotation.x = -Math.PI / 2; s.position.y = -.35; s.position.set(-150, -.35, 200); s.renderOrder = 1; G.add(s); }
  // ---- buildings in chunks
  const ftx = facades(), wallM = holed(new THREE.MeshLambertMaterial({ map: ftx, emissiveMap: ftx, emissive: 0x3a3a40, vertexColors: true })), roofM = holed(new THREE.MeshLambertMaterial({ map: roofTex(), vertexColors: true, side: THREE.DoubleSide }));
  const inkM = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uP: HOLE.uP, uC: HOLE.uC }, vertexShader: 'varying vec3 vWP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWP=w.xyz; float d=length(w.xyz-cameraPosition); w.xyz+=normal*clamp(d*.0032,.02,.13); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: '#define HT 1.25\n' + HOLE_FN + 'void main(){ gl_FragColor=vec4(.028,.016,.032,1.); }' });
  const chunks = {}, segs = {}, C = 4, key = (a, b) => a * 1000 + b;
  function addSeg(ax, az, bx, bz){ const s = [ax, az, bx, bz]; for (let i = Math.floor((Math.min(ax, bx) - 1) / C); i <= Math.floor((Math.max(ax, bx) + 1) / C); i++) for (let j = Math.floor((Math.min(az, bz) - 1) / C); j <= Math.floor((Math.max(az, bz) + 1) / C); j++) (segs[key(i, j)] = segs[key(i, j)] || []).push(s); }
  const homes = {}, addHome = b => { const xs = b.p.filter((_, i) => i % 2 === 0), zs = b.p.filter((_, i) => i % 2); for (let i = Math.floor(Math.min(...xs) / C); i <= Math.floor(Math.max(...xs) / C); i++) for (let j = Math.floor(Math.min(...zs) / C); j <= Math.floor(Math.max(...zs) / C); j++) (homes[key(i, j)] = homes[key(i, j)] || []).push(b); }; M.b.forEach(b => { b.h = b.t + b.f * FL + (b.r ? 1 : .2); addHome(b); });
  function inside(x, z){ return roofAt(x, z) > -90; }
  const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const river = (x, z) => height(x, z) < .9 && M.river.some(p => inPoly(p, x, z)), blocked = (x, z) => inside(x, z) || river(x, z);
  M.river.forEach(p => { for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]), n = Math.ceil(L / 8) || 1; for (let k = 0; k < n; k++) addSeg(p[i] + (p[j] - p[i]) * k / n, p[i + 1] + (p[j + 1] - p[i + 1]) * k / n, p[i] + (p[j] - p[i]) * (k + 1) / n, p[i + 1] + (p[j + 1] - p[i + 1]) * (k + 1) / n); } });
  function roofAt(x, z){ const L = homes[key(Math.floor(x / C), Math.floor(z / C))]; let best = -99; if (L) for (const b of L) { const p = b.p; let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c && b.h > best) best = b.h; } return best; }
  // distance along a ray until it meets a house, cover or the ground
  function ray(x, y, z, dx, dy, dz, max){ let hit = false, t = 0; const S = .35; for (t = 0; t < max; t += S) { const X = x + dx * t, Y = y + dy * t, Z = z + dz * t; if (Y < height(X, Z) || Y < roofAt(X, Z)) { hit = true; break; } } if (!hit) return max; let a = Math.max(0, t - S), b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, X = x + dx * m, Y = y + dy * m, Z = z + dz * m; if (Y < height(X, Z) || Y < roofAt(X, Z)) b = m; else a = m; } return a; }
  M.b.forEach((b, bi) => {
    const n = b.p.length / 2, P = []; for (let i = 0; i < n; i++) P.push([b.p[2 * i], b.p[2 * i + 1]]);
    let cx = 0, cz = 0, ar = 0; P.forEach((q, i) => { const r = P[(i + 1) % n]; cx += q[0] / n; cz += q[1] / n; ar += q[0] * r[1] - r[0] * q[1]; });
    if (ar < 0) P.reverse();                                    // consistent winding: outward normals
    if (ar < 0 && b.r === 1) P.push(P.shift());
    if (b.r === 1 && Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) < Math.hypot(P[1][0] - P[2][0], P[1][1] - P[2][1])) P.push(P.shift());
    const ck = key(Math.floor((cx + 150) / 75), Math.floor((cz + 150) / 75)); const ch = chunks[ck] = chunks[ck] || { w: new Buf(), r: new Buf(), o: { p: [], n: [] } };
    const W = ch.w, spec = b.k > 2 && b.k !== 6, col = new THREE.Color(spec ? 0xffffff : WALLS[b.c]), rc = new THREE.Color(spec ? 0x474c5a : ROOFS[(b.c * 5 + bi) % 12]), top = b.t + b.f * FL, solid = [], S = (a, c, d) => solid.push(a, c, d), stone = new THREE.Color(0xb3a596);
    W.k = b.k;
    for (let i = 0; i < n; i++) {
      const a = P[(i + 1) % n], c = P[i], len = Math.hypot(a[0] - c[0], a[1] - c[1]), bays = Math.max(1, Math.round(len / (b.k === 5 ? 3 : b.k === 3 ? 2.6 : 2.1))), u0 = ((bi + i) % 2) * .5, u1 = u0 + bays * .5;
      addSeg(a[0], a[1], c[0], c[1]);
      const q = (x, y) => [x[0], y, x[1]];
      W.quad(q(a, b.y), q(c, b.y), q(c, b.t), q(a, b.t), .01, .985, .02, .99, stone);
      for (let f = 0; f < b.f; f++) W.quad(q(a, b.t + f * FL), q(c, b.t + f * FL), q(c, b.t + (f + 1) * FL), q(a, b.t + (f + 1) * FL), u0, f ? .502 : 0, u1, f ? 1 : .498, col);
      S(q(a, b.y), q(c, b.y), q(c, top)); S(q(a, b.y), q(c, top), q(a, top));
    }
    const R = ch.r, s = .55, dn = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]);
    if (b.r === 1) {
      const m1 = [(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2], m2 = [(P[3][0] + P[0][0]) / 2, (P[3][1] + P[0][1]) / 2], wd = dn(P[1], P[2]), rh = Math.min(b.k === 3 ? 4.2 : 4, wd * .56), L = dn(m1, m2) || 1, ex = [(m1[0] - m2[0]) / L * .22, (m1[1] - m2[1]) / L * .22], sx = [(P[2][0] - P[1][0]) / wd * .22, (P[2][1] - P[1][1]) / wd * .22], y = top - rh / wd * .44 + .02, ry = top + rh;
      const A = [P[0][0] - ex[0] - sx[0], y, P[0][1] - ex[1] - sx[1]], B = [P[1][0] + ex[0] - sx[0], y, P[1][1] + ex[1] - sx[1]], D = [P[2][0] + ex[0] + sx[0], y, P[2][1] + ex[1] + sx[1]], E = [P[3][0] - ex[0] + sx[0], y, P[3][1] - ex[1] + sx[1]], r1 = [m1[0] + ex[0], ry, m1[1] + ex[1]], r2 = [m2[0] - ex[0], ry, m2[1] - ex[1]], sl = Math.hypot(wd / 2, rh);
      R.quad(B, A, r2, r1, 0, 0, L * s, sl * s, rc); R.quad(E, D, r1, r2, 0, 0, L * s, sl * s, rc);
      W.tri([P[2][0], top, P[2][1]], [P[1][0], top, P[1][1]], [m1[0], ry, m1[1]], [.01, .985], [.02, .985], [.02, .99], col); W.tri([P[0][0], top, P[0][1]], [P[3][0], top, P[3][1]], [m2[0], ry, m2[1]], [.01, .985], [.02, .985], [.02, .99], col);
      S(B, A, r2); S(B, r2, r1); S(E, D, r1); S(E, r1, r2); S(D, B, r1); S(A, E, r2);
      if (b.f > 1 && L > 3 && bi % 3 && b.k < 7) { const k = .28 + (bi % 5) * .1, x = m2[0] + (m1[0] - m2[0]) * k + (P[1][0] - P[2][0]) * .12, z = m2[1] + (m1[1] - m2[1]) * k + (P[1][1] - P[2][1]) * .12, w = .24, h0 = ry - rh * .5, h1 = ry + .55, br = new THREE.Color(0xb0573f), v = [[x - w, z - w], [x - w, z + w], [x + w, z + w], [x + w, z - w]]; for (let i = 0; i < 4; i++) { const a = v[i], c = v[(i + 1) % 4]; R.quad([a[0], h0, a[1]], [c[0], h0, c[1]], [c[0], h1, c[1]], [a[0], h1, a[1]], 0, 0, .3, .6, br); S([a[0], h0, a[1]], [c[0], h0, c[1]], [c[0], h1, c[1]]); S([a[0], h0, a[1]], [c[0], h1, c[1]], [a[0], h1, a[1]]); } R.quad([v[0][0], h1, v[0][1]], [v[1][0], h1, v[1][1]], [v[2][0], h1, v[2][1]], [v[3][0], h1, v[3][1]], 0, 0, .1, .1, new THREE.Color(0x4a3038)); }
    } else if (b.r === 3) {                             // mansard roof with dormers
      const c4 = P.map(q => [q[0], q[1]]), ux = [(P[1][0] - P[0][0]), (P[1][1] - P[0][1])], L = Math.hypot(...ux), u = [ux[0] / L, ux[1] / L], vv = [P[2][0] - P[1][0], P[2][1] - P[1][1]], wd = Math.hypot(...vv), v = [vv[0] / wd, vv[1] / wd];
      const at = (a, d, y) => [P[0][0] + u[0] * a + v[0] * d, y, P[0][1] + u[1] * a + v[1] * d], ring = (o, y) => [at(-o, -o, y), at(L + o, -o, y), at(L + o, wd + o, y), at(-o, wd + o, y)], A = ring(.3, top - .05), B = ring(-.75, top + 2.1), r1 = at(L - wd * .5, wd / 2, top + 3.5), r2 = at(wd * .5, wd / 2, top + 3.5);
      const Q = (a, b2, c2, d2, l, h) => { R.quad(a, b2, c2, d2, 0, 0, l * s, h * s, rc); S(a, b2, c2); S(a, c2, d2); };
      for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; Q(A[k], A[i], B[i], B[k], i % 2 ? wd : L, 2.3); }
      Q(B[1], B[0], r2, r1, L, 2.5); Q(B[3], B[2], r1, r2, L, 2.5); for (const [a, b2, c2] of [[B[2], B[1], r1], [B[0], B[3], r2]]) { R.tri(a, b2, c2, [0, 0], [wd * s, 0], [wd * s / 2, 1.3], rc); S(a, b2, c2); }
      const och = new THREE.Color(0xe2b765), wht = new THREE.Color(0xffffff);
      for (let n2 = 1, m = Math.round(L / 3.1); n2 < m; n2++) for (const sd of [0, 1]) { const a = L * n2 / m, d0 = sd ? wd + .12 : -.12, d1 = sd ? wd - 1.1 : 1.1, y0 = top + .35, y1 = top + 1.75, w = .5, f = [at(a - w, d0, y0), at(a + w, d0, y0), at(a + w, d0, y1), at(a - w, d0, y1)], g2 = [at(a - w, d1, y0), at(a + w, d1, y0), at(a + w, d1, y1), at(a - w, d1, y1)], pk = at(a, d0, y1 + .45), pk2 = at(a, d1, y1 + .45); if (sd) { f.reverse(); g2.reverse(); }
        const o4 = sd ? [3, 2, 1, 0] : [0, 1, 2, 3], F = o4.map(i => f[i]), H2 = o4.map(i => g2[i]); const lo = sd ? [F[1], F[0], F[3], F[2]] : [F[1], F[0], F[3], F[2]]; W.quad(...(sd ? [F[0], F[1], F[2], F[3]] : lo), .14, .56, .38, .92, wht); R.quad(F[0], H2[0], H2[3], F[3], 0, 0, .3, .4, rc); R.quad(H2[1], F[1], F[2], H2[2], 0, 0, .3, .4, rc); R.quad(F[3], pk, pk2, H2[3], 0, 0, .4, .4, rc); R.quad(pk, F[2], H2[2], pk2, 0, 0, .4, .4, rc); W.tri(F[3], F[2], pk, [.01, .985], [.02, .985], [.02, .99], och); W.tri(F[2], F[3], pk, [.01, .985], [.02, .985], [.02, .99], och); }
    } else if (b.r === 2) {
      const rh = Math.min(3, Math.sqrt(Math.abs(ar) / 2) * .42), ap = [cx, top + rh, cz];
      for (let i = 0; i < n; i++) { const a = P[(i + 1) % n], c = P[i], o = q => { const l = dn(q, [cx, cz]) || 1; return [q[0] + (q[0] - cx) / l * .25, top - .1, q[1] + (q[1] - cz) / l * .25]; }, A = o(a), B = o(c), L = dn(a, c), sl = Math.hypot(rh, Math.sqrt(Math.abs(ar)) / 2); R.tri(A, B, ap, [0, 0], [L * s, 0], [L * s / 2, sl * s], rc); S(A, B, ap); }
    } else {
      const e = .28, sh = P.map(q => new THREE.Vector2(q[0], q[1])), tr = THREE.ShapeUtils.triangulateShape(sh, []), fc = new THREE.Color(0xa7a3ad);
      tr.forEach(t => { const v = t.map(i => [P[i][0], top, P[i][1]]); R.tri(v[2], v[1], v[0], [0, 0], [.01, 0], [0, .01], fc); const w = t.map(i => [P[i][0], top + e, P[i][1]]); S(w[2], w[1], w[0]); });
      for (let i = 0; i < n; i++) { const a = P[(i + 1) % n], c = P[i]; W.quad([a[0], top, a[1]], [c[0], top, c[1]], [c[0], top + e, c[1]], [a[0], top + e, a[1]], .01, .985, .02, .99, new THREE.Color(0xf4ece0)); W.quad([c[0], top, c[1]], [a[0], top, a[1]], [a[0], top + e, a[1]], [c[0], top + e, c[1]], .01, .985, .02, .99, new THREE.Color(0xcfc4c0)); S([a[0], top, a[1]], [c[0], top, c[1]], [c[0], top + e, c[1]]); S([a[0], top, a[1]], [c[0], top + e, c[1]], [a[0], top + e, a[1]]); }
    }
    // ink hull: averaged normals so corners stay closed
    const acc = {}, kk = v => v.map(q => q.toFixed(2)).join();
    for (let i = 0; i < solid.length; i += 3) { const [a, c, d] = [solid[i], solid[i + 1], solid[i + 2]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; [a, c, d].forEach(q => { const w = acc[kk(q)] = acc[kk(q)] || [0, 0, 0]; for (let j = 0; j < 3; j++) w[j] += m[j] / l; }); }
    solid.forEach(q => { const w = acc[kk(q)], l = Math.hypot(...w) || 1; ch.o.p.push(...q); ch.o.n.push(w[0] / l, w[1] / l, w[2] / l); });
  });
  Object.values(chunks).forEach(ch => { if (ch.w.p.length) G.add(new THREE.Mesh(ch.w.geo(), wallM)); if (ch.r.p.length) G.add(new THREE.Mesh(ch.r.geo(), roofM)); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(ch.o.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(ch.o.n, 3)); G.add(new THREE.Mesh(o, inkM)); });
  // ---- landmarks
  const signs = [], P2 = (b, i) => [b.p[2 * i], b.p[2 * i + 1]], BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function sign(txt, x, y, z, h, col, bg){ const s = textSprite(txt, h, { color: col, bg }); s.position.set(x, y, z); G.add(s); signs.push(s); }
  M.marks.forEach(([k, x, z, i]) => {
    const b = M.b[i], top = b.t + b.f * FL;
    if (k === 'REWE') sign('REWE', x, top + 2.4, z, 2.6, '#fff', '#cc1230');
    if (k === 'WHU') sign('In Praxi', x, top + 4.4, z, 1.7, '#fff', '#0a4a96');
    if (k === 'STADTHALLE') sign('Stadthalle', x, top + 3, z, 2, '#1a1420', '#ffd21f');
    if (k === 'KIRCHE') {           // old west tower: ochre plaster, tall slate spire
      const p0 = P2(b, 0), p1 = P2(b, 1), p3 = P2(b, 3), left = p0[0] < p1[0], e = left ? [p0, p3] : [p1, P2(b, 2)], cx = (e[0][0] + e[1][0]) / 2 - 2.4, cz = (e[0][1] + e[1][1]) / 2, t = new THREE.Group(), m = T.mat(0xe3b85f), st2 = T.mat(0x9a7358), sl = T.mat(0x3f4350), dk = T.flat(0x2c2a3d); t.position.set(cx, b.y, cz); t.rotation.y = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      T.mesh(BX(5.4, 9, 5.4), st2, t, [0, 4.5, 0]); T.mesh(BX(5.2, 12, 5.2), m, t, [0, 15, 0]); for (const y of [9, 15, 20.8]) T.mesh(BX(5.7, .4, 5.7), T.mat(0xc99a4c), t, [0, y, 0]);
      const sp = T.mesh(new THREE.ConeGeometry(3.7, 17, 8), sl, t, [0, 29.4, 0]); sp.rotation.y = Math.PI / 8; T.mesh(BX(.18, 2.4, .18), T.mat(0xffd21f), t, [0, 38.8, 0]); T.mesh(BX(1.2, .18, .18), T.mat(0xffd21f), t, [0, 39.1, 0]);
      for (let a = 0; a < 4; a++) { const q = T.group(t, [0, 0, 0], [0, a * Math.PI / 2, 0]); T.mesh(new THREE.ConeGeometry(1.5, 3.4, 4), m, q, [0, 22.4, 2], null, [0, Math.PI / 4, 0]); for (const o of [-1.1, 1.1]) for (const y of [11.8, 18]) { T.mesh(BX(.9, 2.4, .1), dk, q, [o, y, 2.62]).userData.noOutline = true; } const cl = T.mesh(new THREE.CircleGeometry(.95, 20), T.flat(0xffffff), q, [0, 14.3 - 0, 2.7]); T.mesh(BX(.12, .75, .05), T.flat(0x1a1420), cl, [0, .3, .03]).userData.noOutline = true; T.mesh(BX(.5, .12, .05), T.flat(0x1a1420), cl, [.2, 0, .03]).userData.noOutline = true; }
      T.outline(t); G.add(solidify(t)); G.children[G.children.length - 1].position.copy(t.position); G.children[G.children.length - 1].rotation.copy(t.rotation);
    }
    if (k === 'MARIENBURG') {        // portal on the park side: red sandstone, blue arched gate, balcony, round pediment
      const c = [[0, 1], [2, 3]].map(([a, e]) => [P2(b, a), P2(b, e)]).sort((q, r) => (q[0][0] + q[1][0]) - (r[0][0] + r[1][0]))[0], mx = (c[0][0] + c[1][0]) / 2, mz = (c[0][1] + c[1][1]) / 2, a = Math.atan2(mx - x, mz - z), g2 = new THREE.Group(), och = T.mat(0xe2b765), red = T.mat(0xb98474), gate = T.mat(0x3f5f74), w = T.mat(0xffffff), dk = T.flat(0x3c4f66);
      T.mesh(BX(4.6, 2.35, .5), red, g2, [0, b.t - b.y + 1.1, .1]); T.mesh(BX(2.1, 1.5, .3), gate, g2, [0, b.t - b.y + .75, .3]); T.mesh(new THREE.CylinderGeometry(1.05, 1.05, .3, 24, 1, false, -Math.PI / 2, Math.PI), gate, g2, [0, b.t - b.y + 1.5, .3], null, [Math.PI / 2, 0, 0]).rotation.set(-Math.PI / 2, 0, 0); T.mesh(BX(.08, 2.1, .05), T.flat(0x22333f), g2, [0, b.t - b.y + 1.1, .47]);
      const h = b.t - b.y + 2.4; T.mesh(BX(5, .22, 1.3), och, g2, [0, h, .5]); for (let i = -6; i <= 6; i++) T.mesh(BX(.1, .5, .1), T.mat(0x2a2632), g2, [i * .38, h + .35, 1.05]); T.mesh(BX(4.8, .1, .12), T.mat(0x2a2632), g2, [0, h + .62, 1.05]);
      for (const o of [-2, -1.35, 1.35, 2]) T.mesh(BX(.36, 1.8, .4), och, g2, [o, h + 1, .12]); T.mesh(BX(1.5, 1.6, .2), dk, g2, [0, h + .95, .12]); T.mesh(BX(.1, 1.6, .1), w, g2, [0, h + .95, .25]); T.mesh(BX(4.9, .3, .6), och, g2, [0, h + 2, .15]);
      T.mesh(new THREE.CylinderGeometry(2.4, 2.4, .5, 28, 1, false, -Math.PI / 2, Math.PI), w, g2, [0, h + 2.1, .15], [1, 1, .55]).rotation.set(-Math.PI / 2, 0, 0); T.mesh(new THREE.TorusGeometry(2.4, .16, 6, 24, Math.PI), och, g2, [0, h + 2.1, .4], [1, .55, 1]);
      T.outline(g2); const o = solidify(g2); o.position.set(mx, b.y, mz); o.rotation.y = a; G.add(o);
      for (const q of [-1, 1]) { const fl = new THREE.Group(); T.mesh(new THREE.CylinderGeometry(.06, .08, 7, 8), T.mat(0xe8e8f0), fl, [0, 3.5, 0]); T.mesh(BX(1.15, 3.4, .06), T.mat(0x0a4a96), fl, [.65, 5, 0]); const X = mx + Math.sin(a) * 5 + Math.cos(a) * q * 4.5, Z = mz + Math.cos(a) * 5 - Math.sin(a) * q * 4.5; const f = solidify(fl); f.position.set(X, height(X, Z), Z); f.rotation.y = a; G.add(f); const tx = T.tex(64, 192, c2 => { c2.fillStyle = '#fff'; c2.font = '900 54px Arial, sans-serif'; c2.translate(32, 96); c2.rotate(-Math.PI / 2); c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('WHU', 0, 2); }); for (const sd of [1, -1]) T.decal(tx, 1.05, 3.2, f, [.65, 5, .05 * sd], sd < 0 ? [0, Math.PI, 0] : null); }
      sign('WHU Marienburg', x, top + 6, z, 2.1, '#fff', '#0a4a96');
    }
  });
  { // bridge to Niederwerth
    const a = [-86, 84], b = [-150, 118], L = Math.hypot(b[0] - a[0], b[1] - a[1]), g2 = new THREE.Group(); const cc = T.mat(0xcfcac0); T.mesh(BX(5, .7, L), cc, g2, [0, 3.4, 0]); T.mesh(BX(3.6, .1, L), T.mat(0x6f6d78), g2, [0, 3.8, 0]); for (const o of [-2.4, 2.4]) T.mesh(BX(.15, .8, L), T.mat(0x8f98a8), g2, [o, 4.1, 0]); for (let q = -L / 2 + 8; q < L / 2; q += 16) T.mesh(BX(3.4, 6, 1.4), cc, g2, [0, .4, q]); T.outline(g2); const o = solidify(g2); o.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); o.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); G.add(o); }
  // ---- cover
  const extra = [];
  // ---- merged props: many copies of few models, one mesh per map cell and material
  const lod = [], batch = {}, bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), bv = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const stamp = (model, x, y, z, a) => { bm.compose(new THREE.Vector3(x, y, z), bq.setFromAxisAngle(UP, a), one); const k = key(Math.floor((x + 150) / 60), Math.floor((z + 150) / 60)), nm = new THREE.Matrix3().setFromMatrix4(bm); batch[k] = batch[k] || [0, 1].map(() => ({ p: [], n: [], c: [], i: [] })); model.children.forEach((m, j) => { const S = batch[k][j], A = m.geometry.attributes, off = S.p.length / 3; batch[k][j].m = m.material; for (let i = 0; i < A.position.count; i++) { bv.fromBufferAttribute(A.position, i).applyMatrix4(bm); S.p.push(bv.x, bv.y, bv.z); bv.fromBufferAttribute(A.normal, i).applyMatrix3(nm); S.n.push(bv.x, bv.y, bv.z); S.c.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); } const ix = m.geometry.index; for (let i = 0; i < ix.count; i++) S.i.push(off + ix.getX(i)); }); };
  const flush = () => Object.values(batch).forEach(L => L.forEach(S => { const q = new THREE.BufferGeometry(); for (const [n, a] of [['position', S.p], ['normal', S.n], ['color', S.c]]) q.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); q.setIndex(S.i); const m = new THREE.Mesh(q, S.m); G.add(m); if (S === L[1]) { q.computeBoundingSphere(); lod.push({ s: q.boundingSphere, l: [[m], []], d: [75] }); } }));
  // ---- benches at the mapped spots
  const BEN = [[17.9, -23.1, -2.1], [18.2, -24.9, -2.1], [16.5, -25.4, 1.05], [16.2, -23.6, 1.05], [-28, -11.1, -.75], [-39.4, -21.9, 2.4]];
  M.cover = M.cover.filter(c => BEN.every(b => Math.hypot(b[0] - c[0], b[1] - c[1]) > 3.2)); M.trees = M.trees.filter(t => BEN.every(b => Math.hypot(b[0] - t[0], b[1] - t[1]) > 1.6));
  const solidAt = (p, h) => { const n = p.length; for (let q = 0; q < n; q += 2) addSeg(p[q], p[q + 1], p[(q + 2) % n], p[(q + 3) % n]); extra.push({ p, h }); };
  { const b = new THREE.Group(), wo = T.mat(0xa8683a), ir = T.mat(0x2f3440); for (const z of [-.24, -.02, .2]) T.mesh(BX(2.3, .09, .17), wo, b, [0, .52, z]); for (const [y, z] of [[.78, -.36], [1.02, -.42]]) T.mesh(BX(2.3, .18, .08), wo, b, [0, y, z], null, [-.2, 0, 0]); for (const x of [-.95, .95]) { T.mesh(BX(.1, .5, .1), ir, b, [x, .25, .2]); T.mesh(BX(.1, 1.1, .1), ir, b, [x, .55, -.34], null, [-.16, 0, 0]); T.mesh(BX(.1, .08, .62), ir, b, [x, .44, -.05]); T.mesh(BX(.09, .07, .5), ir, b, [x, .8, 0]); } T.outline(b); const B0 = solidify(b);
    for (const [x, z, a] of BEN) { stamp(B0, x, height(x, z), z, a); const c = Math.cos(a), q = Math.sin(a), p = []; for (const [u, v] of [[-1.2, -.45], [1.2, -.45], [1.2, .35], [-1.2, .35]]) p.push(x + u * c + v * q, z - u * q + v * c); solidAt(p, height(x, z) + .75); } }
  { const wh = new THREE.Group(), cr = new THREE.Group(), y1 = T.mat(0xffc928), y2 = T.mat(0xf09a1a), wd = T.mat(0xb98149), w2 = T.mat(0x8c5b30); for (const h of [.55, 1.6]) { T.mesh(new THREE.CylinderGeometry(1.25, 1.25, .98, 28), y1, wh, [0, h, 0]); T.mesh(new THREE.CylinderGeometry(1.31, 1.31, .22, 28), y2, wh, [0, h, 0]); for (let i = 0; i < 8; i++) { const a = i * .785 + h; T.ball(y2, wh, [Math.sin(a) * 1.24, h + .3 * Math.sin(i * 4), Math.cos(a) * 1.24], [.14, .14, .05], [0, a, 0]).userData.noOutline = true; } }
    for (const [x, y, z, r] of [[-.72, .7, 0, 0], [.72, .7, .1, .1], [0, 2.05, 0, .35]]) { const q = T.group(cr, [x, y, z], [0, r, 0]); T.mesh(BX(1.36, 1.36, 1.36), wd, q); for (const u of [-.6, .6]) { T.mesh(BX(1.44, .2, 1.44), w2, q, [0, u, 0]).userData.noOutline = true; T.mesh(BX(.2, 1.4, 1.44), w2, q, [u, 0, 0]).userData.noOutline = true; } }
    T.outline(wh); T.outline(cr); const W0 = solidify(wh), C0 = solidify(cr), cols = [0xff5a5f, 0x2f7fd8, 0xe8e8ee, 0x39424f, 0xffd21f], cars = cols.map((c, i) => carModel(c, i === 2));
    M.cover.forEach(([x, z, a, k], i) => { stamp(k === 1 ? cars[i % 5] : k === 2 ? C0 : W0, x, height(x, z) - .05, z, a); const hw = k === 1 ? .85 : k === 2 ? 1.45 : 1.2, hd = k === 1 ? 1.6 : k === 2 ? .75 : 1.2, c = Math.cos(a), s = Math.sin(a), p = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x + u * hw * c + v * hd * s, z - u * hw * s + v * hd * c); for (let q = 0; q < 8; q += 2) addSeg(p[q], p[q + 1], p[(q + 2) % 8], p[(q + 3) % 8]); extra.push({ p, h: height(x, z) + (k === 1 ? 1.55 : k === 2 ? 2 : 2.1) }); }); }
  // ---- trees (instanced)
  { const geoT = new THREE.CylinderGeometry(.17, .27, 3.6, 7), ico = new THREE.IcosahedronGeometry(1, 2), icoF = new THREE.IcosahedronGeometry(1, 1), icoT = new THREE.IcosahedronGeometry(1.12, 0); icoT.setAttribute('normal', new THREE.BufferAttribute(icoT.attributes.position.array.map(v => v / 1.12), 3)); for (const pt of [ico.attributes.position, icoF.attributes.position]) for (let i = 0; i < pt.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pt, i), k = 1 + .09 * Math.sin(v.x * 7 + v.y * 5) * Math.sin(v.z * 6 + 1); pt.setXYZ(i, v.x * k, v.y * k * .92, v.z * k); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), pa = [0x58a83c, 0x6fbb42, 0x4b9640, 0x86c44a], mt = holed(new THREE.MeshLambertMaterial({ color: 0x8a5a3c }), true), ml = holed(new THREE.MeshToonMaterial({ gradientMap: T.mat(0xffffff).gradientMap }), true), mo = holed(new THREE.MeshBasicMaterial({ color: 0x24301f, side: THREE.BackSide }), true), cells = {};
    M.trees.filter(t => { let d = 99; for (let k = -10; k < 16; k += 2) d = Math.min(d, Math.hypot(t[0] - STAGE[0] + .68 * k, t[1] - STAGE[1] - .73 * k)); return d > 6.5; }).forEach(t => { const k = key(Math.floor((t[0] + 150) / 50), Math.floor((t[1] + 150) / 50)); (cells[k] = cells[k] || []).push(t); });
    Object.values(cells).forEach(L => { const n = L.length, tm = new THREE.InstancedMesh(geoT, mt, n), cr = new THREE.InstancedMesh(ico, ml, n * 2), ol = new THREE.InstancedMesh(ico, mo, n * 2);
      L.forEach(([x, z, s], i) => { const y = height(x, z); m.compose(new THREE.Vector3(x, y + 1.7 * s, z), q, new THREE.Vector3(s, s, s)); tm.setMatrixAt(i, m); [[0, 4.3, 0, 1.6], [.6, 5.4, .3, 1.1]].forEach(([a, b, d, r], j) => { const p = new THREE.Vector3(x + a * s, y + b * s, z + d * s); m.compose(p, q, new THREE.Vector3(r * s, r * s, r * s)); cr.setMatrixAt(i * 2 + j, m); cr.setColorAt(i * 2 + j, c.set(pa[(i + j) % 4])); const r2 = r * s + .055; m.compose(p, q, new THREE.Vector3(r2, r2, r2)); ol.setMatrixAt(i * 2 + j, m); }); });
      const cf = new THREE.InstancedMesh(icoF, ml, n * 2), of = new THREE.InstancedMesh(icoF, mo, n * 2); cf.instanceMatrix = cr.instanceMatrix; cf.instanceColor = cr.instanceColor; of.instanceMatrix = ol.instanceMatrix; const ct = new THREE.InstancedMesh(icoT, ml, n * 2), ot = new THREE.InstancedMesh(icoT, mo, n * 2); ct.instanceMatrix = cr.instanceMatrix; ct.instanceColor = cr.instanceColor; ot.instanceMatrix = ol.instanceMatrix;
      [tm, cr, ol, cf, of, ct, ot].forEach(o => { o.computeBoundingSphere(); G.add(o); }); lod.push({ s: cr.boundingSphere, l: [[cr, ol], [cf, of], [ct, ot]], d: [26, 80] }); }); }
  BURGPLATZ.build({ G, M, base, height, roofAt, solidAt, Buf, holed });
  edge(); flush(); extra.forEach(addHome);
  // the world outside: meadow up to the hills, hedge along the end of the walkable area
  function edge(){
    { const b = new Buf(), n = 40, c1 = new THREE.Color(0x86ad55), c2 = new THREE.Color(0x7fb950), P = [], R = [[150, 0], [172, .55], [206, 1]]; for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) { const t = -1 + 2 * i / n; P.push([[t, -1], [1, t], [-t, 1], [-1, -t]][s]); }
      const pt = (i, r) => { const [a, d] = P[(i + P.length) % P.length], h = base(a * 150, d * 150), l = Math.hypot(a, d), k = r[0] === 150 ? 150 : r[0] / l * (1 + (l - 1) * .5); return [a * k, h < 0 ? -1.6 - r[1] : h * (1 - r[1] * .5) + (r[1] ? 1.2 * Math.sin(i * 1.7) * r[1] : 0), d * k]; };
      for (let i = 0; i < P.length; i++) for (let k = 0; k < 2; k++) { const a = pt(i, R[k]), q = pt(i + 1, R[k]), e = pt(i + 1, R[k + 1]), f = pt(i, R[k + 1]); b.tri(a, q, e, [0, 0], [0, 0], [0, 0], k ? c2 : c1); b.tri(a, e, f, [0, 0], [0, 0], [0, 0], k ? c2 : c1); }
      G.add(new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); }
    const mk = (g1, c, s) => { const g2 = new THREE.Group(); T.mesh(g1, T.mat(c), g2, [0, .62 * s, 0], [1.25, .8 * s, .62]); T.outline(g2); return solidify(g2); }, ic = new THREE.IcosahedronGeometry(1, 1), H3 = [mk(ic, 0x4b9640, 1), mk(ic, 0x58a83c, 1.15), mk(ic, 0x6fbb42, .95)]; let i = 0;
    const [x0, z0, x1, z1] = M.play; for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.9), a = Math.atan2(-(bz - az), bx - ax); for (let k = 0; k < n; k++) { const X = ax + (bx - ax) * (k + .5) / n, Z = az + (bz - az) * (k + .5) / n; if (roofAt(X, Z) > -90 || river(X, Z) || base(X, Z) < 0) continue; stamp(H3[i++ % 3], X, base(X, Z) - .05, Z, a + (i % 2) * Math.PI); } }
  }
  // ---- walk raster: 0 blocked, 1 free, 2 water
  const cs = .75, X0 = M.play[0], Z0 = M.play[1], gw = Math.floor((M.play[2] - X0) / cs), gh = Math.floor((M.play[3] - Z0) / cs);
  function raster(sw){ const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh; const c = cv.getContext('2d', { willReadFrequently: true }), f = (p, i) => [(p[i] - X0) / cs, (p[i + 1] - Z0) / cs]; const path = p => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](...f(p, i)); c.closePath(); }; c.fillStyle = '#000'; c.fillRect(0, 0, gw, gh); c.fillStyle = '#0f0'; M.river.forEach(p => { path(p); c.fill(); }); c.fillStyle = c.strokeStyle = '#f00'; c.lineWidth = sw / cs; M.b.concat(extra).forEach(b => { path(b.p); c.fill(); if (sw) c.stroke(); }); const d = c.getImageData(0, 0, gw, gh).data, o = new Uint8Array(gw * gh); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] > 110 ? 0 : d[i * 4 + 1] > 110 ? 2 : 1; return o; }
  const ras = raster(.8), thin = raster(0); const at = (r, x, z) => { const i = Math.floor((x - X0) / cs), j = Math.floor((z - Z0) / cs); return i < 0 || j < 0 || i >= gw || j >= gh ? 0 : r[j * gw + i]; };
  // keep only the part of town you can really walk to
  const DI = [1, -1, gw, -gw, gw + 1, gw - 1, -gw + 1, -gw - 1];
  for (let i = 0; i < gw; i++) ras[i] = ras[(gh - 1) * gw + i] = 0; for (let j = 0; j < gh; j++) ras[j * gw] = ras[j * gw + gw - 1] = 0;
  // moves[a]: bit k set = step k from a is allowed (diagonals only if both sides are open)
  const moves = new Uint8Array(gw * gh); for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const a = j * gw + i; if (ras[a] !== 1) { let m = 0; for (let k = 0; k < 8; k++) if (ras[a + DI[k]] === 1) m |= 1 << k; moves[a] = m; continue; } let m = 0; for (let k = 0; k < 8; k++) { const b = a + DI[k]; if (ras[b] !== 1) continue; if (k > 3) { const dx = (k === 4 || k === 6) ? 1 : -1; if (ras[a + dx] !== 1 || ras[b - dx] !== 1) continue; } m |= 1 << k; } moves[a] = m; }
  function bfs(x, z, out, far){ out.fill(65535); const q = bfs.q, D0 = DI[0], D1 = DI[1], D2 = DI[2], D3 = DI[3], D4 = DI[4], D5 = DI[5], D6 = DI[6], D7 = DI[7], lim = far ? far / cs : 65000; let h = 0, t = 0; const i0 = Math.max(1, Math.min(gw - 2, Math.floor((x - X0) / cs))), j0 = Math.max(1, Math.min(gh - 2, Math.floor((z - Z0) / cs))), s = j0 * gw + i0; out[s] = 0; q[t++] = s; while (h < t) { const a = q[h++], d = out[a] + 1, m = moves[a]; if (d > lim) break; let b;
      if (m & 1 && out[b = a + D0] === 65535) { out[b] = d; q[t++] = b; } if (m & 2 && out[b = a + D1] === 65535) { out[b] = d; q[t++] = b; } if (m & 4 && out[b = a + D2] === 65535) { out[b] = d; q[t++] = b; } if (m & 8 && out[b = a + D3] === 65535) { out[b] = d; q[t++] = b; }
      if (m & 16 && out[b = a + D4] === 65535) { out[b] = d; q[t++] = b; } if (m & 32 && out[b = a + D5] === 65535) { out[b] = d; q[t++] = b; } if (m & 64 && out[b = a + D6] === 65535) { out[b] = d; q[t++] = b; } if (m & 128 && out[b = a + D7] === 65535) { out[b] = d; q[t++] = b; } } return t; }
  bfs.q = new Uint32Array(gw * gh + 8);
  const home = [3, 8], reach = new Uint16Array(gw * gh); { let best = 0; for (const [x, z] of [[-9, -12], [3, 8], [-8, -16], [-40, 20], [10, -46], [-30, 60], [20, 30]]) { if (at(ras, x, z) !== 1) continue; const c = bfs(x, z, reach); if (c > best) { best = c; home[0] = x; home[1] = z; } if (best > 3e4) break; } bfs(home[0], home[1], reach); }
  const free = (x, z) => { const i = Math.floor((x - X0) / cs), j = Math.floor((z - Z0) / cs); return i > 1 && j > 1 && i < gw - 2 && j < gh - 2 && reach[j * gw + i] !== 65535; };
  function nearest(x, z){ if (free(x, z)) return [x, z]; for (let r = .75; r < 60; r += .75) for (let a = 0; a < 16; a++) { const X = x + Math.cos(a * .3927) * r, Z = z + Math.sin(a * .3927) * r; if (free(X, Z)) return [X, Z]; } return home.slice(); }
  function collide(p, r, ox, oz){ for (let it = 0; it < 2; it++) { const L = segs[key(Math.floor(p.x / C), Math.floor(p.z / C))]; if (L) for (const s of L) { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / (dx * dx + dz * dz || 1))), ex = p.x - s[0] - dx * t, ez = p.z - s[1] - dz * t, d = Math.hypot(ex, ez); if (d < r && d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); } } } p.x = Math.max(M.play[0] + .6, Math.min(M.play[2] - .6, p.x)); p.z = Math.max(M.play[1] + .6, Math.min(M.play[3] - .6, p.z)); if (ox !== undefined && blocked(p.x, p.z) && !blocked(ox, oz)) { p.x = ox; p.z = oz; } }
  function spot(seed, i, rect){ const b = Array.isArray(rect) ? rect : CORE, x0 = Math.max(b[0], M.play[0]), z0 = Math.max(b[1], M.play[1]), x1 = Math.min(b[2], M.play[2]), z1 = Math.min(b[3], M.play[3]), e = Math.min(4, (x1 - x0) / 6, (z1 - z0) / 6); let s = (seed * 9301 + i * 49297 + 233) % 233280; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let k = 0; k < 300; k++) { const x = x0 + e + R() * (x1 - x0 - 2 * e), z = z0 + e + R() * (z1 - z0 - 2 * e); if (free(x, z)) return [x, z]; } return nearest((x0 + x1) / 2, (z0 + z1) / 2); }
  // names for the big map and the two capture-the-flag bases
  const places = [['Burgplatz', -8, -16], ['Marienburg', -24, -33], ['Kirche', -16, -90], ['REWE', -30, 40], ['Stadthalle', -22, 73], ['Bahnhof', -108, 7], ['Rathaus', 90, -65], ['Rheinufer', -70, 90], ['Hochhaus', 103, 128]].map(([n, x, z]) => ({ n, x, z }));
  const roomy = (x, z) => { for (let a = 0; a < 16; a++) for (const r of [1, 2, 3]) if (at(ras, x + Math.cos(a * .3927) * r, z + Math.sin(a * .3927) * r) !== 1) return false; return free(x, z); };
  const flagAt = (x, z, tx, tz) => { let b = nearest(x, z); find: for (let r = 0; r < 24; r += .5) for (let a = 0; a < 24; a++) { const X = x + Math.cos(a * .2618) * r, Z = z + Math.sin(a * .2618) * r; if (roomy(X, Z)) { b = [X, Z]; break find; } } return [Math.round(b[0] * 100) / 100, Math.round(b[1] * 100) / 100, Math.atan2(tx - b[0], tz - b[1])]; };
  const bases = [flagAt(-10, -15, -36, 46), flagAt(-40, 48, -10, -15)];
  function step(f, x, z){ let i = Math.floor((x - X0) / cs), j = Math.floor((z - Z0) / cs), a = j * gw + i; if (i < 1 || j < 1 || i >= gw - 1 || j >= gh - 1) return null; for (let n = 0; n < 3; n++) { let b = a, m = f[a]; for (let k = 0; k < 8; k++) { const q = a + DI[k]; if (f[q] < m) { if (k > 3) { const dx = (k === 4 || k === 6) ? 1 : -1; if (ras[a + dx] !== 1 || ras[q - dx] !== 1) continue; } m = f[q]; b = q; } } if (b === a) break; a = b; } return [X0 + (a % gw + .5) * cs, Z0 + (Math.floor(a / gw) + .5) * cs, f[a]]; }
  return { group: G, signs, ray, height, collide, free, nearest, spot, bfs, step, cells: gw * gh, isWater: (x, z) => at(thin, x, z) === 2, isWall: blocked, core: CORE.slice(), play: M.play, places, bases, update: t => { wm.uniforms.t.value = t; BURGPLATZ.update(t); const p = HOLE.uC.value; lod.forEach(o => { const d = o.s.center.distanceTo(p), k = d < o.d[0] ? 0 : o.d.length < 2 || d < o.d[1] ? 1 : 2; if (k !== o.k) { o.k = k; o.l.forEach((L, i) => L.forEach(m => { m.visible = i === k; })); } }); }, home };
};
})();
