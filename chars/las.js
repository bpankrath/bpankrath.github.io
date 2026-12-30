// LAS — the "Monkey aus Düsseldorf": monkey-faced mouse in an FC Bayern kit, dancing the Schuhplattler,
// with a little troop of monkeys and alpacas on his cheese.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.las = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, PI = Math.PI, A = Math.abs;
  const RED = 0xdc052d, BROWN = 0x8a5a3a, TAN = 0xf2cfa0, MBROWN = 0x9c6236, INK = TOON.INK;
  const FONT = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
  const group = new THREE.Group();

  // ---------- merged vertex-colour geometry (many parts, one mesh) ----------
  const SPH = TOON.sphereGeo();
  const vcMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON.mat(0xffffff).gradientMap });
  function mergeGeo(parts){
    const pos = [], nor = [], col = [], idx = [];
    const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    let base = 0;
    parts.forEach(function(pt){
      const g = pt[0], sc = pt[2], r = pt[3] || [0, 0, 0];
      p.fromArray(pt[1] || [0, 0, 0]);
      if (typeof sc === 'number') s.setScalar(sc); else if (sc) s.fromArray(sc); else s.set(1, 1, 1);
      e.set(r[0], r[1], r[2]); q.setFromEuler(e); m4.compose(p, q, s); n3.getNormalMatrix(m4); c.set(pt[4]);
      const P = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
        col.push(c.r, c.g, c.b);
      }
      if (g.index) { for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); }
      else { for (let i = 0; i < P.count; i++) idx.push(base + i); }
      base += P.count;
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.setIndex(idx);
    return out;
  }
  function M(parts, parent, pos, rot){ return TOON.mesh(mergeGeo(parts), vcMat, parent, pos, null, rot); }
  const sp = function(pos, scale, color, rot){ return [SPH, pos, scale, rot, color]; };
  const cp = function(r, len, pos, color, rot){ return [TOON.capGeo(r, len), pos, null, rot, color]; };

  // ---------- two-bone IK (no allocations) ----------
  const DOWN = new THREE.Vector3(0, -1, 0);
  const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _q = new THREE.Quaternion();
  // target + pole are in the shoulder's parent space
  function ik(sh, el, la, lb, target, px, py, pz){
    _d.copy(target).sub(sh.position);
    let d = _d.length();
    const maxd = (la + lb) * 0.998, mind = A(la - lb) + 0.002;
    if (d > maxd) { _d.multiplyScalar(maxd / d); d = maxd; }
    if (d < mind) { if (d < 1e-5) _d.set(0, -mind, 0); else _d.multiplyScalar(mind / d); d = mind; }
    _n.copy(_d).multiplyScalar(1 / d);
    const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
    _p.set(px, py, pz); _p.addScaledVector(_n, -_p.dot(_n));
    if (_p.lengthSq() < 1e-6) _p.set(1, 0, 0);
    _p.normalize();
    _e.copy(_n).multiplyScalar(x).addScaledVector(_p, h);
    _f.copy(_e).normalize();
    sh.quaternion.setFromUnitVectors(DOWN, _f);
    _f.copy(_d).sub(_e).normalize();
    _q.copy(sh.quaternion).invert(); _f.applyQuaternion(_q);
    el.quaternion.setFromUnitVectors(DOWN, _f);
  }

  // ---------- canvas art ----------
  function arcText(c, str, cx, cy, rad, mid, px, flip){
    c.save(); c.font = '900 ' + px + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    let total = 0; const ws = [];
    for (let i = 0; i < str.length; i++) { const w = c.measureText(str[i]).width + px * 0.06; ws.push(w); total += w; }
    let a = mid - (flip ? -1 : 1) * total / rad / 2;
    for (let i = 0; i < str.length; i++) {
      const da = ws[i] / rad * (flip ? -1 : 1);
      const am = a + da / 2;
      c.save(); c.translate(cx + C(am) * rad, cy + S(am) * rad); c.rotate(am + (flip ? -PI / 2 : PI / 2)); c.fillText(str[i], 0, 0); c.restore();
      a += da;
    }
    c.restore();
  }
  function crest(c, cx, cy, r){
    c.save(); c.translate(cx, cy);
    c.fillStyle = '#1a1420'; c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r * 0.94, 0, PI * 2); c.fill();
    c.fillStyle = '#dc052d'; c.beginPath(); c.arc(0, 0, r * 0.87, 0, PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r * 0.53, 0, PI * 2); c.fill();
    // white-blue diamonds
    c.save(); c.beginPath(); c.arc(0, 0, r * 0.47, 0, PI * 2); c.clip();
    c.fillStyle = '#0a6fd0'; c.fillRect(-r, -r, 2 * r, 2 * r);
    c.fillStyle = '#ffffff';
    const dw = r * 0.2, dh = r * 0.3;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      if ((i + j) % 2 === 0) continue;
      const x = i * dw + j * dw * 0.5, y = j * dh;
      c.beginPath(); c.moveTo(x, y - dh); c.lineTo(x + dw, y); c.lineTo(x, y + dh); c.lineTo(x - dw, y); c.closePath(); c.fill();
    }
    c.restore();
    c.fillStyle = '#ffffff';
    arcText(c, 'FC BAYERN', 0, 0, r * 0.7, -PI / 2, r * 0.27, false);
    arcText(c, 'MÜNCHEN', 0, 0, r * 0.7, PI / 2, r * 0.25, true);
    c.restore();
  }
  // jersey wraps the torso sphere: u=0.25 is the chest, u=0.75 the back
  const jerseyTex = TOON.tex(1024, 512, function(c, w, h){
    c.fillStyle = '#dc052d'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c4042a'; for (let i = 0; i < 16; i++) c.fillRect(i * 64 + 16, 0, 32, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 16, h); c.fillRect(w - 16, 0, 16, h); c.fillRect(496, 0, 32, h);
    // front: crest on his left chest, maker stripes on the right
    c.save(); c.translate(328, 196); c.scale(1, 0.72); crest(c, 0, 0, 104); c.restore();
    c.save(); c.translate(176, 170); c.rotate(-0.5); c.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) c.fillRect(-26 + i * 20, -22, 12, 44);
    c.restore();
    // back: name + number
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(768, 150); c.scale(1.5, 1); c.font = '900 72px ' + FONT; c.fillText('LAS', 0, 0); c.restore();
    c.save(); c.translate(768, 290); c.scale(1.2, 1); c.font = '900 170px ' + FONT; c.fillText('10', 0, 0); c.restore();
  });
  // monkey head: brown fur with a tan heart-shaped face around the eyes
  const headTex = TOON.tex(1024, 512, function(c, w, h){
    c.fillStyle = '#8a5a3a'; c.fillRect(0, 0, w, h);
    const parts = [[196, 200, 74, 88], [316, 200, 74, 88], [256, 305, 132, 104]];
    c.strokeStyle = '#4f311d'; c.lineWidth = 12;
    parts.forEach(function(p){ c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, PI * 2); c.stroke(); });
    c.fillStyle = '#f2cfa0';
    parts.forEach(function(p){ c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, PI * 2); c.fill(); });
    // rosy cheeks
    c.fillStyle = 'rgba(240,120,110,0.45)';
    c.beginPath(); c.ellipse(160, 300, 30, 20, 0, 0, PI * 2); c.fill();
    c.beginPath(); c.ellipse(352, 300, 30, 20, 0, 0, PI * 2); c.fill();
  });
  const starTex = TOON.tex(128, 128, function(c){
    c.translate(64, 64); c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 26 : 56, a = i / 16 * PI * 2; c.lineTo(C(a) * r, S(a) * r); }
    c.closePath(); c.fillStyle = '#ffe23a'; c.strokeStyle = '#1a1420'; c.lineWidth = 8; c.stroke(); c.fill();
    c.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 12 : 28, a = i / 16 * PI * 2; c.lineTo(C(a) * r, S(a) * r); }
    c.closePath(); c.fillStyle = '#ffffff'; c.fill();
  });

  // emoji-style faces for the cheese print
  function monkeyFace(c, x, y, s, rot, blind){
    c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = '#1a1420'; c.lineWidth = s * 0.09;
    [-1, 1].forEach(function(k){
      c.fillStyle = '#8a5a3a'; c.beginPath(); c.arc(k * 0.86 * s, -0.05 * s, 0.3 * s, 0, PI * 2); c.stroke(); c.fill();
      c.fillStyle = '#f2cfa0'; c.beginPath(); c.arc(k * 0.88 * s, -0.05 * s, 0.16 * s, 0, PI * 2); c.fill();
    });
    c.fillStyle = '#8a5a3a'; c.beginPath(); c.ellipse(0, 0, 0.8 * s, 0.76 * s, 0, 0, PI * 2); c.stroke(); c.fill();
    c.fillStyle = '#f2cfa0';
    c.beginPath(); c.arc(-0.29 * s, -0.14 * s, 0.34 * s, 0, PI * 2); c.fill();
    c.beginPath(); c.arc(0.29 * s, -0.14 * s, 0.34 * s, 0, PI * 2); c.fill();
    c.beginPath(); c.ellipse(0, 0.27 * s, 0.6 * s, 0.42 * s, 0, 0, PI * 2); c.fill();
    c.fillStyle = '#1a1420';
    c.beginPath(); c.arc(-0.07 * s, 0.14 * s, 0.035 * s, 0, PI * 2); c.fill();
    c.beginPath(); c.arc(0.07 * s, 0.14 * s, 0.035 * s, 0, PI * 2); c.fill();
    c.lineWidth = s * 0.07; c.beginPath(); c.arc(0, 0.2 * s, 0.32 * s, 0.14 * PI, 0.86 * PI); c.stroke();
    if (!blind) {
      [-1, 1].forEach(function(k){
        c.fillStyle = '#1a1420'; c.beginPath(); c.ellipse(k * 0.28 * s, -0.14 * s, 0.1 * s, 0.14 * s, 0, 0, PI * 2); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(k * 0.28 * s + 0.035 * s, -0.19 * s, 0.035 * s, 0, PI * 2); c.fill();
      });
    } else {
      [-1, 1].forEach(function(k){
        c.save(); c.translate(k * 0.3 * s, -0.12 * s); c.rotate(k * -0.35);
        c.fillStyle = '#a86c40'; c.lineWidth = s * 0.07;
        c.beginPath(); c.ellipse(0, 0, 0.36 * s, 0.26 * s, 0, 0, PI * 2); c.stroke(); c.fill();
        c.lineWidth = s * 0.04;
        for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-k * 0.08 * s + i * 0.11 * s * -k, -0.22 * s); c.lineTo(-k * 0.08 * s + i * 0.11 * s * -k, -0.04 * s); c.stroke(); }
        c.restore();
      });
    }
    c.restore();
  }
  function alpacaFace(c, x, y, s, rot, wool){
    c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round'; c.lineCap = 'round';
    const blobs = [[0, 0.95, 0.36], [0, 0.6, 0.34], [-0.12, 1.25, 0.34], [0.12, 1.25, 0.34], [0, 0, 0.56], [-0.3, -0.42, 0.22], [0.3, -0.42, 0.22], [0, -0.55, 0.3], [-0.42, 0.1, 0.22], [0.42, 0.1, 0.22]];
    const ears = [[-0.52, -0.62, -0.5], [0.52, -0.62, 0.5]];
    c.strokeStyle = '#1a1420'; c.lineWidth = s * 0.16;
    ears.forEach(function(e){ c.save(); c.translate(e[0] * s, e[1] * s); c.rotate(e[2]); c.beginPath(); c.ellipse(0, 0, 0.12 * s, 0.3 * s, 0, 0, PI * 2); c.stroke(); c.restore(); });
    blobs.forEach(function(b){ c.beginPath(); c.arc(b[0] * s, b[1] * s, b[2] * s, 0, PI * 2); c.stroke(); });
    c.fillStyle = wool;
    ears.forEach(function(e){ c.save(); c.translate(e[0] * s, e[1] * s); c.rotate(e[2]); c.beginPath(); c.ellipse(0, 0, 0.12 * s, 0.3 * s, 0, 0, PI * 2); c.fill(); c.fillStyle = '#ffb3c0'; c.beginPath(); c.ellipse(0, 0.03 * s, 0.05 * s, 0.18 * s, 0, 0, PI * 2); c.fill(); c.restore(); });
    c.fillStyle = wool;
    blobs.forEach(function(b){ c.beginPath(); c.arc(b[0] * s, b[1] * s, b[2] * s, 0, PI * 2); c.fill(); });
    // muzzle
    c.fillStyle = '#fffaf0'; c.lineWidth = s * 0.05; c.strokeStyle = '#c9b089';
    c.beginPath(); c.ellipse(0, 0.2 * s, 0.3 * s, 0.24 * s, 0, 0, PI * 2); c.fill(); c.stroke();
    c.strokeStyle = '#1a1420'; c.fillStyle = '#1a1420';
    [-1, 1].forEach(function(k){
      c.beginPath(); c.ellipse(k * 0.27 * s, -0.08 * s, 0.075 * s, 0.1 * s, 0, 0, PI * 2); c.fill();
      c.lineWidth = s * 0.035;
      c.beginPath(); c.moveTo(k * 0.33 * s, -0.16 * s); c.lineTo(k * 0.42 * s, -0.22 * s); c.stroke();
    });
    c.fillStyle = '#ffffff';
    [-1, 1].forEach(function(k){ c.beginPath(); c.arc(k * 0.27 * s + 0.025 * s, -0.11 * s, 0.028 * s, 0, PI * 2); c.fill(); });
    c.fillStyle = '#8a5a4a'; c.beginPath(); c.ellipse(0, 0.1 * s, 0.085 * s, 0.05 * s, 0, 0, PI * 2); c.fill();
    c.lineWidth = s * 0.045; c.strokeStyle = '#1a1420';
    c.beginPath(); c.moveTo(0, 0.14 * s); c.lineTo(0, 0.24 * s); c.stroke();
    c.beginPath(); c.arc(-0.09 * s, 0.22 * s, 0.09 * s, 0.05 * PI, 0.9 * PI); c.stroke();
    c.beginPath(); c.arc(0.09 * s, 0.22 * s, 0.09 * s, 0.1 * PI, 0.95 * PI); c.stroke();
    c.restore();
  }
  const cheeseDecal = TOON.tex(512, 512, function(c, w, h){
    c.clearRect(0, 0, w, h);
    monkeyFace(c, 118, 122, 86, -0.18, false);
    alpacaFace(c, 372, 118, 78, 0.12, '#fff1d6');
    monkeyFace(c, 256, 290, 78, 0.1, true);
    alpacaFace(c, 96, 372, 66, -0.14, '#ffffff');
    monkeyFace(c, 410, 392, 80, 0.2, false);
  });

  // ---------- LAS ----------
  const R = 0.37, ARMK = 1.15, upL = 0.24 * ARMK, loL = 0.22 * ARMK;
  const rig = TOON.mouse({ fur: BROWN, belly: TAN, skin: BROWN, shirt: RED, pants: RED, glove: TAN, shoe: 0x1c1c24, legLen: 0.5, torsoH: 0.6, torsoW: 1.1, armLen: ARMK, headR: R, scale: 0.9, teeth: false, nose: 0x4a2a1a, tailLen: 0.85 });
  group.add(rig.root);
  rig.torsoMesh.material = TOON.mat(0xffffff, { map: jerseyTex });
  rig.skull.material = TOON.mat(0xffffff, { map: headTex });
  rig.eyeL.lidMesh.material = rig.mats.belly; rig.eyeR.lidMesh.material = rig.mats.belly;
  rig.whiskers.visible = false;
  rig.earL.visible = false; rig.earR.visible = false;
  rig.muzzle.position.set(0, -R * 0.36, R * 0.68); rig.muzzle.scale.set(R * 0.76, R * 0.5, R * 0.52);
  rig.nose.position.set(0, -R * 0.13, R * 1.15); rig.nose.scale.set(R * 0.15, R * 0.075, R * 0.08);
  rig.mouthG.position.set(0, -R * 0.58, R * 1.1);
  // round monkey ears at the sides
  const sideEars = [1, -1].map(function(s){
    const g = TOON.group(rig.head, [s * R * 0.96, R * 0.06, -0.02]);
    M([sp([s * 0.085, 0, 0], [0.145, 0.155, 0.05], BROWN), sp([s * 0.09, 0, 0.034], [0.092, 0.1, 0.028], TAN)], g);
    return g;
  });
  // the wide grin
  const grinG = TOON.group(rig.head, [0, -R * 0.2, R * 1.1]);
  const grin = TOON.mesh(new THREE.TorusGeometry(R * 0.44, R * 0.125, 8, 20, PI * 0.76), TOON.flat(0xffffff), grinG, [0, 0, 0], [1, 1, 0.45], [0, 0, PI + PI * 0.12]);
  grin.userData.outline = 1.0;
  const grinLine = TOON.mesh(new THREE.TorusGeometry(R * 0.44, 0.008, 5, 20, PI * 0.76), TOON.flat(INK), grinG, [0, 0, R * 0.05], null, [0, 0, PI + PI * 0.12]);
  grinLine.userData.noOutline = true;
  // jersey trim
  TOON.mesh(new THREE.TorusGeometry(0.12, 0.032, 6, 16), TOON.mat(0xffffff), rig.chest, [0, 0.005, 0.0], [1, 1, 1], [PI / 2, 0, 0]);
  const cuffGeo = new THREE.TorusGeometry(0.057, 0.022, 6, 14);
  [rig.armL, rig.armR].forEach(function(a){ TOON.mesh(cuffGeo, TOON.mat(0xffffff), a.sh, [0, -upL + 0.035, 0], null, [PI / 2, 0, 0]); });
  // socks + boot details
  const ringGeo = new THREE.TorusGeometry(0.061, 0.016, 6, 14);
  [rig.legL, rig.legR].forEach(function(l){
    M([sp([0, 0.005, 0], 0.064, BROWN), cp(0.061, 0.13, [0, -0.15, 0], 0xffffff), [ringGeo, [0, -0.07, 0], null, [PI / 2, 0, 0], RED]], l.knee);
    const parts = [];
    for (let i = 0; i < 3; i++) { parts.push(sp([0.05, -0.058, 0.0 + i * 0.075], 0.022, 0xd8d8e0)); parts.push(sp([-0.05, -0.058, 0.0 + i * 0.075], 0.022, 0xd8d8e0)); }
    for (let i = 0; i < 3; i++) { parts.push(sp([0.088, 0.012, 0.03 + i * 0.045], [0.014, 0.04, 0.014], 0xffffff, [0.5, 0, 0])); parts.push(sp([-0.088, 0.012, 0.03 + i * 0.045], [0.014, 0.04, 0.014], 0xffffff, [0.5, 0, 0])); }
    M(parts, l.foot);
  });
  // Bavarian hat with Gamsbart
  const hat = TOON.group(rig.head, [0.02, R * 0.84, -0.02], [0.06, 0, -0.14]);
  const HATG = 0x3f8a52;
  M([
    sp([0, 0, 0], [0.3, 0.035, 0.3], HATG),
    [new THREE.CylinderGeometry(0.125, 0.175, 0.2, 18), [0, 0.11, 0], null, null, HATG],
    sp([0, 0.205, 0], [0.126, 0.05, 0.126], HATG),
    [new THREE.TorusGeometry(0.172, 0.024, 6, 18), [0, 0.045, 0], null, [PI / 2, 0, 0], 0xffffff],
    [new THREE.TorusGeometry(0.166, 0.016, 6, 18), [0, 0.085, 0], null, [PI / 2, 0, 0], 0x2f8fe0],
    sp([0.165, 0.07, 0.07], 0.035, 0xf2c230)
  ], hat);
  const bart = TOON.group(hat, [-0.15, 0.06, -0.06], [-0.2, 0, 0.3]);
  M([
    [new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), [0, 0.05, 0], null, null, 0x2a1d18],
    [new THREE.CylinderGeometry(0.075, 0.02, 0.17, 12), [0, 0.17, 0], null, null, 0x3a2820],
    sp([0, 0.26, 0], [0.078, 0.028, 0.078], 0xffffff)
  ], bart);

  // ---------- companions ----------
  function makeMonkey(parent, fur){
    const g = TOON.group(parent);
    M([
      sp([0, 0.2, 0], [0.12, 0.14, 0.11], fur), sp([0, 0.19, 0.062], [0.085, 0.1, 0.062], TAN),
      cp(0.03, 0.06, [0.06, 0.07, 0.01], fur), cp(0.03, 0.06, [-0.06, 0.07, 0.01], fur),
      sp([0.065, 0.026, 0.04], [0.05, 0.03, 0.075], TAN), sp([-0.065, 0.026, 0.04], [0.05, 0.03, 0.075], TAN)
    ], g);
    const tail = TOON.group(g, [0, 0.14, -0.1]);
    M([[new THREE.TorusGeometry(0.085, 0.02, 6, 14, PI * 1.45), [0, 0.085, -0.02], null, [0, PI / 2, -0.3], fur]], tail);
    const head = TOON.group(g, [0, 0.37, 0.01]);
    const smile = new THREE.TorusGeometry(0.046, 0.008, 5, 12, PI * 0.8);
    M([
      sp([0, 0, 0], [0.16, 0.148, 0.146], fur),
      sp([0.056, 0.022, 0.1], [0.072, 0.078, 0.055], TAN), sp([-0.056, 0.022, 0.1], [0.072, 0.078, 0.055], TAN),
      sp([0, -0.055, 0.105], [0.1, 0.068, 0.075], TAN),
      sp([0.168, 0.01, 0], [0.062, 0.064, 0.024], fur), sp([-0.168, 0.01, 0], [0.062, 0.064, 0.024], fur),
      sp([0.172, 0.01, 0.016], [0.038, 0.04, 0.014], TAN), sp([-0.172, 0.01, 0.016], [0.038, 0.04, 0.014], TAN),
      sp([0.056, 0.03, 0.15], [0.024, 0.032, 0.016], INK), sp([-0.056, 0.03, 0.15], [0.024, 0.032, 0.016], INK),
      sp([0.062, 0.04, 0.163], 0.008, 0xffffff), sp([-0.05, 0.04, 0.163], 0.008, 0xffffff),
      sp([0.016, -0.028, 0.176], 0.008, 0x4a2a1a), sp([-0.016, -0.028, 0.176], 0.008, 0x4a2a1a),
      [smile, [0, -0.04, 0.172], null, [0.2, 0, PI + PI * 0.1], INK],
      sp([0, 0.15, 0.01], [0.03, 0.035, 0.03], fur), sp([0.03, 0.14, 0.0], [0.024, 0.03, 0.024], fur)
    ], head);
    function arm(s){
      const sh = TOON.group(g, [s * 0.118, 0.29, 0]);
      M([cp(0.025, 0.11, [0, -0.055, 0], fur)], sh);
      const el = TOON.group(sh, [0, -0.11, 0]);
      M([cp(0.023, 0.09, [0, -0.05, 0], fur), sp([0, -0.12, 0], [0.042, 0.042, 0.036], TAN)], el);
      return { sh: sh, el: el, s: s };
    }
    return { g: g, head: head, tail: tail, aL: arm(1), aR: arm(-1) };
  }
  function makeAlpaca(parent, wool, muz, legC){
    const g = TOON.group(parent);
    const parts = [
      sp([0, 0.3, 0], [0.17, 0.15, 0.22], wool),
      sp([0.09, 0.37, 0.1], 0.09, wool), sp([-0.09, 0.37, 0.1], 0.09, wool),
      sp([0.1, 0.35, -0.1], 0.09, wool), sp([-0.1, 0.35, -0.1], 0.09, wool),
      sp([0, 0.41, 0], 0.1, wool), sp([0, 0.31, -0.2], 0.1, wool), sp([0, 0.3, 0.18], 0.1, wool),
      sp([0.13, 0.26, 0], 0.085, wool), sp([-0.13, 0.26, 0], 0.085, wool),
      sp([0, 0.38, -0.28], 0.05, wool)
    ];
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function(k){
      parts.push(cp(0.032, 0.14, [k[0] * 0.085, 0.11, k[1] * 0.12], legC));
      parts.push(sp([k[0] * 0.085, 0.024, k[1] * 0.12 + 0.012], [0.038, 0.026, 0.046], 0x5a4032));
    });
    M(parts, g);
    const neck = TOON.group(g, [0, 0.4, 0.16]);
    M([sp([0, 0.05, 0.02], 0.082, wool), sp([0, 0.13, 0.035], 0.072, wool), sp([0, 0.21, 0.045], 0.067, wool), sp([0, 0.285, 0.05], 0.063, wool)], neck);
    const head = TOON.group(neck, [0, 0.365, 0.06]);
    M([
      sp([0, 0, 0], [0.09, 0.084, 0.092], wool),
      sp([0, -0.02, 0.085], [0.06, 0.05, 0.076], muz),
      sp([0, 0.004, 0.158], [0.024, 0.014, 0.012], 0x8a5a4a),
      cp(0.004, 0.02, [0, -0.02, 0.16], INK),
      sp([0, -0.052, 0.146], [0.021, 0.016, 0.008], 0xffffff),
      sp([0.056, 0.02, 0.068], [0.021, 0.027, 0.015], INK), sp([-0.056, 0.02, 0.068], [0.021, 0.027, 0.015], INK),
      sp([0.058, 0.026, 0.083], 0.006, 0xffffff), sp([-0.05, 0.026, 0.083], 0.006, 0xffffff),
      sp([0.058, 0.04, 0.066], [0.026, 0.016, 0.018], wool), sp([-0.058, 0.04, 0.066], [0.026, 0.016, 0.018], wool),
      sp([0.066, 0.1, -0.01], [0.021, 0.052, 0.016], wool, [0, 0, -0.5]), sp([-0.066, 0.1, -0.01], [0.021, 0.052, 0.016], wool, [0, 0, 0.5]),
      sp([0.066, 0.1, 0.0], [0.011, 0.034, 0.01], 0xffb3c0, [0, 0, -0.5]), sp([-0.066, 0.1, 0.0], [0.011, 0.034, 0.01], 0xffb3c0, [0, 0, 0.5]),
      sp([0, 0.088, 0.015], 0.056, wool), sp([0.04, 0.074, 0.035], 0.04, wool), sp([-0.04, 0.074, 0.035], 0.04, wool), sp([0, 0.07, 0.062], 0.036, wool)
    ], head);
    const jaw = TOON.group(head, [0, -0.06, 0.08]);
    M([sp([0, 0, 0], [0.046, 0.022, 0.054], muz)], jaw);
    return { g: g, neck: neck, head: head, jaw: jaw };
  }
  const comp = TOON.group(group);
  const m0 = makeMonkey(comp, MBROWN), m2 = makeMonkey(comp, 0x7b4a2c);
  const a0 = makeAlpaca(comp, 0xfff1d6, 0xfffaf0, 0xf0dcb4), a1 = makeAlpaca(comp, 0xffffff, 0xf6e6cc, 0xe9e4dc);
  const m1 = makeMonkey(a1.g, 0xb0763f);           // this one rides the white alpaca
  const monkeys = [m0, m1, m2], alpacas = [a0, a1];
  const MB = [[-0.95, 0.34, 0.5, 1.0], [0, 0, 0, 1.0], [0.95, 0.36, -0.5, 1.0]];      // x, z, rotY, scale
  const AB = [[-0.72, -0.52, 0.8, 0.82], [0.7, -0.54, -0.95, 0.84]];
  m1.g.scale.setScalar(0.95);
  [0, 2].forEach(function(i){ monkeys[i].g.scale.setScalar(MB[i][3]); });
  alpacas.forEach(function(a, i){ a.g.scale.setScalar(AB[i][3]); });

  // ---------- fx ----------
  const stars = [];
  for (let i = 0; i < 6; i++) { const s = TOON.sprite(starTex, 0.3, 0.3, group, [0, -5, 0]); s.visible = false; s.renderOrder = 5; s.material.depthTest = false; stars.push(s); }
  const bubA = TOON.sprite(TOON.bubbleTex('JUHUUU!'), 0.9, 0.45, group, [0.62, 2.2, 0.1]); bubA.visible = false; bubA.renderOrder = 6;
  const bubB = TOON.sprite(TOON.bubbleTex('MIA SAN MIA!'), 1.1, 0.55, group, [0.2, 2.75, 0.1]); bubB.visible = false; bubB.renderOrder = 6;

  TOON.outline(group);

  // ---------- Schuhplattler ----------
  // body pose per beat. legs: [forward, out, knee]; sx/sz/sy spine; hd hips drop; hy/hz head; hop height
  function P(o){ return Object.assign({ L: [0, 0.04, 0], R: [0, 0.04, 0], sx: 0, sz: 0, sy: 0, hd: 0, hy: 0, hz: 0, hx: 0, hop: 0, tL: 'hip', tR: 'hip', star: '' }, o); }
  const POSES = [
    P({ R: [1.3, 0.1, 1.5], L: [0, 0.04, 0.2], sx: 0.2, sz: 0.05, hz: 0.12, hop: 0.07, tR: 'thighR', tL: 'hip', star: 'R' }),
    P({ R: [-0.25, 0.85, 2.2], L: [0, 0.04, 0.15], sx: 0.0, sz: 0.3, sy: -0.2, hy: 0.05, hz: 0.2, hop: 0.07, tR: 'soleR', tL: 'up', star: 'R' }),
    P({ R: [0.15, 0.1, 0.35], L: [0.15, 0.1, 0.35], sx: 0.12, hd: 0.02, hop: 0.03, tR: 'clap', tL: 'clap', star: 'C' }),
    P({ L: [1.3, 0.1, 1.5], R: [0, 0.04, 0.2], sx: 0.2, sz: -0.05, hz: -0.12, hop: 0.07, tL: 'thighL', tR: 'hip', star: 'L' }),
    P({ L: [-0.25, 0.85, 2.2], R: [0, 0.04, 0.15], sx: 0.0, sz: -0.3, sy: 0.2, hy: -0.05, hz: -0.2, hop: 0.07, tL: 'soleL', tR: 'up', star: 'L' }),
    P({ R: [0.15, 0.1, 0.35], L: [0.15, 0.1, 0.35], sx: 0.12, hd: 0.02, hop: 0.03, tR: 'clap', tL: 'clap', star: 'C' }),
    P({ R: [0.8, 0.4, 1.05], L: [0.8, 0.4, 1.05], sx: 0.34, hd: 0.07, hx: -0.3, tR: 'thighR', tL: 'thighL', star: 'LR' }),
    P({ R: [0.9, 0.35, 1.7], L: [0.9, 0.35, 1.7], sx: -0.12, hx: -0.2, hop: 0.42, tR: 'up', tL: 'up', star: '' })
  ];
  const _w = new THREE.Vector3(), tA = new THREE.Vector3(), tB = new THREE.Vector3(), tLv = new THREE.Vector3(), tRv = new THREE.Vector3(), _s = new THREE.Vector3();
  const lerp = function(a, b, k){ return a + (b - a) * k; };
  // hand targets in chest space
  function target(name, s, out){
    const leg = name.charAt(name.length - 1) === 'L' ? rig.legL : rig.legR;
    if (name.indexOf('thigh') === 0) { out.set(0, -0.16, 0.085); leg.hip.localToWorld(out); rig.chest.worldToLocal(out); }
    else if (name.indexOf('sole') === 0) { out.set(0, -0.075, 0.09); leg.foot.localToWorld(out); rig.chest.worldToLocal(out); }
    else if (name === 'clap') out.set(s * 0.03, -0.06, 0.42);
    else if (name === 'up') out.set(s * 0.5, 0.56, 0.04);
    else if (name === 'out') out.set(s * 0.52, 0.02, 0.1);
    else out.set(s * 0.33, -0.5, 0.08);       // hand on hip
    return out;
  }
  function bodyPose(a, b, k){
    rig.leg('L', lerp(a.L[0], b.L[0], k), lerp(a.L[1], b.L[1], k), lerp(a.L[2], b.L[2], k));
    rig.leg('R', lerp(a.R[0], b.R[0], k), lerp(a.R[1], b.R[1], k), lerp(a.R[2], b.R[2], k));
    rig.spine.rotation.set(lerp(a.sx, b.sx, k), lerp(a.sy, b.sy, k), lerp(a.sz, b.sz, k));
    rig.hips.position.y -= lerp(a.hd, b.hd, k);
    rig.head.rotation.set(lerp(a.hx, b.hx, k), lerp(a.hy, b.hy, k), lerp(a.hz, b.hz, k));
  }
  function solveArms(){
    ik(rig.armL.sh, rig.armL.el, upL, loL + 0.09, tLv, 1, -0.25, -0.75);
    ik(rig.armR.sh, rig.armR.el, upL, loL + 0.09, tRv, -1, -0.25, -0.75);
  }
  function starAt(i, chestPos, k, size, rot){
    const s = stars[i];
    _s.copy(chestPos); rig.chest.localToWorld(_s); group.worldToLocal(_s);
    s.position.copy(_s); s.visible = true;
    const sc = size * (0.45 + 0.75 * Math.sqrt(Math.min(1, k * 2.4)));
    s.scale.set(sc, sc, 1); s.material.opacity = k < 0.8 ? 1 : Math.max(0, 1 - (k - 0.8) / 0.2); s.material.rotation = rot;
  }
  function setGrin(on, flip){
    grinG.visible = on && !rig.openMouth.visible;
    if (grinG.visible) { rig.smileArc.visible = false; grinG.scale.y = flip ? 0.38 : 1; grinG.position.y = flip ? -R * 0.4 : -R * 0.2; }
  }
  function hatFx(up, spin){ hat.position.y = R * 0.84 + up; hat.rotation.set(0.06, spin, -0.14); }

  // ---------- companions animation ----------
  function monkeyArms(m, lx, ly, lz, rx, ry, rz){
    ik(m.aL.sh, m.aL.el, 0.11, 0.125, _w.set(lx, ly, lz), 1, -0.2, 0.25);
    ik(m.aR.sh, m.aR.el, 0.11, 0.125, _w.set(rx, ry, rz), -1, -0.2, 0.25);
  }
  function placeCompanions(){
    [0, 2].forEach(function(i){ const b = MB[i], m = monkeys[i]; m.g.position.set(b[0], 0, b[1]); m.g.rotation.set(0, b[2], 0); m.g.scale.setScalar(b[3]); });
    m1.g.position.set(0, 0.41, -0.03); m1.g.rotation.set(0, 0, 0); m1.g.scale.setScalar(0.95);
    alpacas.forEach(function(a, i){ const b = AB[i]; a.g.position.set(b[0], 0, b[1]); a.g.rotation.set(0, b[2], 0); a.g.scale.setScalar(b[3]);
      a.neck.rotation.set(0.08, 0, 0); a.neck.scale.set(1, 1, 1); a.head.rotation.set(0, 0, 0); a.jaw.position.set(0, -0.06, 0.08); });
    monkeys.forEach(function(m){ m.head.rotation.set(0, 0, 0); m.tail.rotation.set(0, 0, 0); });
  }
  function chew(a, t, seed, amt){
    const c = S(t * 7.5 + seed);
    a.jaw.position.x = c * 0.016 * amt; a.jaw.position.y = -0.06 - A(C(t * 7.5 + seed)) * 0.008 * amt;
    a.head.rotation.z = c * 0.05 * amt;
  }
  function companions(t, state, tl, beatF, beatI){
    placeCompanions();
    const pulse = Math.pow(0.5 + 0.5 * C(beatF * PI * 2), 3);      // 1 on the beat
    const hopB = A(S(beatF * PI));
    if (state === 'sniffed') {
      monkeys.forEach(function(m, i){
        const tr = S(t * 47 + i * 2) * 0.006;
        m.g.position.x += tr; m.head.rotation.x = 0.18; m.g.scale.y *= 0.95;
        const peek = (i === 2 && ((t * 0.8) % 1) > 0.62) ? 1 : 0;
        monkeyArms(m, 0.05, 0.4, 0.2, -0.05 - peek * 0.05, 0.4 - peek * 0.11, 0.2);
        m.tail.rotation.x = S(t * 30 + i) * 0.15;
      });
      alpacas.forEach(function(a, i){
        a.g.position.x += S(t * 43 + i * 3) * 0.005;
        a.neck.rotation.set(-0.12, i ? 0.35 : -0.35, 0); a.neck.scale.y = 1.16; a.head.rotation.x = 0.1;
      });
      return;
    }
    if (state === 'selected') {
      monkeys.forEach(function(m, i){
        const j = A(S(tl * 6.5 + i * 1.3));
        m.g.position.y += j * (i === 1 ? 0.22 : 0.5);
        if (i !== 1) m.g.rotation.y += tl * 7 * (i ? -1 : 1);
        m.g.scale.y *= 0.9 + j * 0.2;
        const wv = S(tl * 22 + i) * 0.07;
        monkeyArms(m, 0.16 + wv, 0.52, 0.04, -0.16 + wv, 0.52, 0.04);
        m.head.rotation.z = S(tl * 13 + i) * 0.3; m.tail.rotation.x = S(tl * 20) * 0.4;
      });
      alpacas.forEach(function(a, i){
        const j = A(S(tl * 5.6 + 0.8 + i * 1.7));
        a.g.position.y += j * 0.4; a.g.rotation.z = S(tl * 11 + i) * 0.14; a.g.scale.y *= 0.9 + j * 0.2;
        a.neck.rotation.x = 0.1 + S(tl * 15 + i * 2) * 0.45; a.neck.rotation.z = S(tl * 9 + i) * 0.3;
        a.jaw.position.y = -0.075;
      });
      return;
    }
    const cele = state === 'celebrate';
    // --- monkey 0: claps along on every beat
    (function(m){
      const open = 0.03 + 0.085 * (1 - pulse);
      monkeyArms(m, open, 0.285, 0.185, -open, 0.285, 0.185);
      m.g.position.y += hopB * 0.045; m.g.scale.y *= 1 - pulse * 0.08;
      m.head.rotation.z = S(beatI * PI + beatF * PI) * 0.16; m.head.rotation.x = -0.08 + pulse * 0.14;
      m.tail.rotation.x = S(t * 5) * 0.25;
    })(m0);
    // --- monkey 1 (rider): scratches his head, sometimes throws both arms up
    (function(m){
      const cyc = (t + 2.5) % 9, wave = cyc > 7.4 || cele;
      if (wave) {
        const wv = S(t * 16) * 0.06;
        monkeyArms(m, 0.17 + wv, 0.52, 0.03, -0.17 + wv, 0.52, 0.03);
        m.head.rotation.x = -0.25; m.g.position.y += A(S(t * 9)) * 0.03;
      } else {
        const sc = S(t * 19) * 0.022;
        monkeyArms(m, 0.12, 0.13, 0.11, -0.07 + sc, 0.535, 0.03 + C(t * 19) * 0.012);
        m.head.rotation.set(0.05, 0.25, -0.22 + sc * 1.5);
      }
      m.tail.rotation.x = S(t * 3.3) * 0.3;
    })(m1);
    // --- monkey 2: bounces and swings his arms to the beat
    (function(m){
      const sw = S((beatI + beatF) * PI);
      m.g.position.y += hopB * (cele ? 0.14 : 0.1); m.g.scale.y *= 1 - pulse * 0.1;
      m.g.rotation.z = sw * 0.14; m.g.rotation.y += sw * 0.25;
      monkeyArms(m, 0.19, 0.3 + Math.max(0, sw) * 0.24, 0.07, -0.19, 0.3 + Math.max(0, -sw) * 0.24, 0.07);
      m.head.rotation.z = -sw * 0.2; m.tail.rotation.x = sw * 0.35;
    })(m2);
    // --- alpacas: chew sideways, nod to the beat now and then
    alpacas.forEach(function(a, i){
      const seed = i * 2.3;
      chew(a, t, seed, 1);
      const bar = Math.floor(beatI / 8);
      const nodding = cele || ((bar + i) % 2 === 0);
      a.neck.rotation.x = 0.08 + (nodding ? pulse * 0.38 : S(t * 1.1 + seed) * 0.05);
      a.neck.rotation.y = S(t * 0.55 + seed * 2) * 0.4 + (i ? -0.15 : 0.15);
      a.head.rotation.x = nodding ? -pulse * 0.2 : 0;
      a.g.scale.y *= 1 + S(t * 2 + seed) * 0.015 - (nodding ? pulse * 0.04 : 0);
      if (cele) a.g.position.y += hopB * 0.05;
    });
  }

  // ---------- update ----------
  let prev = '', t0 = 0;
  function update(t, state, dt){
    if (state !== prev) { prev = state; t0 = t; }
    const tl = Math.max(0, t - t0);
    rig.reset();
    for (let i = 0; i < stars.length; i++) stars[i].visible = false;
    bubA.visible = false; bubB.visible = false;
    hatFx(0, 0); bart.rotation.set(-0.2, 0, 0.3);
    let earWig = 0, tailCurl = 0.3;
    let bf = t * 2, bi = Math.floor(bf), f = bf - bi;

    if (state === 'selected') {
      TOON.freakOut(rig, tl);
      const j = (tl * 1.35) % 1, h = 4 * j * (1 - j);
      hatFx(0.25 + h * 0.5, tl * 14);
      bubB.visible = true; const bs = 1 + S(tl * 12) * 0.08; bubB.scale.set(1.1 * bs, 0.55 * bs, 1);
      for (let i = 0; i < 6; i++) {
        const slot = Math.floor(tl * 5 + i * 0.37), k = (tl * 5 + i * 0.37) % 1;
        const a = slot * 2.4 + i * 1.05, rr = 0.55 + ((slot * 7 + i * 3) % 5) * 0.12;
        const s = stars[i]; s.visible = true; s.position.set(C(a) * rr, 0.5 + ((slot * 5 + i * 2) % 7) * 0.26, S(a) * rr * 0.6 + 0.2);
        const sc = 0.34 * (0.4 + k); s.scale.set(sc, sc, 1); s.material.opacity = k < 0.8 ? 1 : (1 - k) * 5; s.material.rotation = a;
      }
      earWig = S(tl * 30) * 0.3; f = (tl * 2.7) % 1; bi = Math.floor(tl * 2.7);
    } else if (state === 'sniffed') {
      // frozen mid-slap on one leg, wobbling
      bodyPose(POSES[0], POSES[0], 1);
      const wob = S(t * 4.6) * 0.13 + S(t * 11) * 0.03;
      rig.root.rotation.z = wob; rig.root.position.x = S(t * 52) * 0.008;
      rig.spine.rotation.z = -wob * 0.9; rig.legR.hip.rotation.x += S(t * 9) * 0.06;
      rig.head.rotation.set(0.12, 0, -wob * 0.6);
      group.updateWorldMatrix(true, true);
      target('thighR', -1, tRv); tRv.y += 0.16; tRv.z += 0.03;          // hand frozen above the thigh
      tLv.set(0.5, 0.12 + wob * 1.6 + S(t * 13) * 0.04, 0.06);          // other arm flails for balance
      solveArms();
      rig.brows(-0.5, 0.07); rig.eyeScale(1.25); rig.look(S(t * 5) * 0.35, -0.75);
      hatFx(0.02, 0); hat.rotation.z = -0.14 - wob * 1.2;
      earWig = S(t * 40) * 0.08; tailCurl = 0.05;
      setGrin(true, true);
    } else if (state === 'celebrate') {
      TOON.emote(rig, 'hype', t);
      const eb = t * 7.2 / PI; bi = Math.floor(eb); f = eb - bi;
      hatFx(A(S(t * 7.2)) * 0.05, 0); earWig = S(t * 7.2) * 0.15;
      rig.mouth('smile'); rig.brows(-0.1, 0.05);
      setGrin(true, false);
    } else {
      // idle: Schuhplattler at 120 BPM, 8-beat phrase
      const b = ((bi % 8) + 8) % 8, bar = Math.floor(bi / 8), gag = (bar % 2 === 1);
      const cur = POSES[b], prv = POSES[(b + 7) % 8];
      const k0 = Math.min(1, f / 0.38), k = k0 * k0 * (3 - 2 * k0);
      bodyPose(prv, cur, k);
      let hop = cur.hop * S(Math.min(1, f / 0.9) * PI);
      if (b === 7) {
        const jf = 4 * f * (1 - f);
        hop = (gag ? 0.62 : 0.42) * jf;
        if (gag) { rig.root.rotation.y = PI * 2 * (f * f * (3 - 2 * f)); hatFx(jf * 0.45, f * PI * 4); }
        else hatFx(jf * 0.12, 0);
        rig.root.scale.set(1 - jf * 0.08, 1 + jf * 0.12, 1 - jf * 0.08);
      } else if (b === 0 && f < 0.22) {
        const q = 1 - f / 0.22; rig.root.scale.set(1 + q * 0.12, 1 - q * 0.14, 1 + q * 0.12);
      } else {
        const q = (f < 0.12 ? 1 - f / 0.12 : 0) * 0.05; rig.root.scale.set(1 + q, 1 - q, 1 + q);
      }
      rig.root.position.y = hop;
      if ((b === 7 && gag && f > 0.25) || (b === 0 && bar % 2 === 0 && bi >= 8 && f < 0.8)) {
        bubA.visible = true; const bs = 1 + S(t * 14) * 0.06; bubA.scale.set(0.9 * bs, 0.45 * bs, 1);
      }
      group.updateWorldMatrix(true, true);
      target(prv.tL, 1, tA); target(cur.tL, 1, tB); tLv.copy(tA).lerp(tB, k);
      target(prv.tR, -1, tA); target(cur.tR, -1, tB); tRv.copy(tA).lerp(tB, k);
      if (cur.tL === 'up') tLv.x += S(t * 12.5) * 0.03;
      if (cur.tR === 'up') tRv.x += S(t * 12.5) * 0.03;
      solveArms();
      if (f >= 0.36 && cur.star) {
        const sk = Math.min(1, (f - 0.36) / 0.5);
        if (cur.star.indexOf('L') >= 0) starAt(0, tLv, sk, 0.36, bi * 0.9);
        if (cur.star.indexOf('R') >= 0) starAt(1, tRv, sk, 0.36, bi * 0.9 + 0.4);
        if (cur.star === 'C') { tA.set(0, tLv.y + 0.0, tLv.z + 0.06); starAt(2, tA, sk, 0.4, bi * 0.9); }
      }
      rig.brows(-0.12, 0.05 + (b === 7 ? 0.04 : 0));
      rig.look(rig.head.rotation.y * -0.8, b === 6 ? 0.1 : 0);
      if (b === 7) { rig.mouth('open', 0.9); rig.eyeScale(1.1); }
      earWig = S(f * PI * 2) * 0.12 * (1 - f); tailCurl = 0.3 + S(f * PI) * 0.1;
      setGrin(true, false);
    }
    if (state === 'selected') setGrin(false, false);
    rig.root.position.z += 0.1;
    // secondary motion
    sideEars[0].rotation.z = earWig; sideEars[1].rotation.z = -earWig;
    bart.rotation.x = -0.2 + S(t * 13) * 0.08 + earWig * 0.8; bart.rotation.z = 0.3 + C(t * 9) * 0.06;
    rig.tick(t, 4);
    for (let i = 2; i < rig.tail.length; i++) rig.tail[i].rotation.x += tailCurl;
    companions(t, state, tl, f, bi);
  }

  return { group: group, update: update, cheeseDecal: cheeseDecal, theme: { primary: '#dc052d', accent: '#0066b2' } };
};
