// SAD RICK — inconsolable mouse in a greased-up, wet-shiny Moncler puffer vest. Tears. So many tears.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.sadrick = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, PI = Math.PI, A = Math.abs;
  const INK = TOON.INK, TEAR = 0x86d6ff;
  const FONT = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
  const group = new THREE.Group();
  const lerp = function(a, b, k){ return a + (b - a) * k; };
  const sstep = function(a, b, x){ const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const win = function(c, a, b, r){ return sstep(a, a + r, c) * (1 - sstep(b - r, b, c)); };

  // ---------- merged geometry helper ----------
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
      e.set(r[0], r[1], r[2]); q.setFromEuler(e); m4.compose(p, q, s); n3.getNormalMatrix(m4); c.set(pt[4] === undefined ? 0xffffff : pt[4]);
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
  function M(parts, parent, pos, rot, mat){ return TOON.mesh(mergeGeo(parts), mat || vcMat, parent, pos, null, rot); }
  const sp = function(pos, scale, color, rot){ return [SPH, pos, scale, rot, color]; };

  // ---------- two-bone IK ----------
  const DOWN = new THREE.Vector3(0, -1, 0);
  const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _q = new THREE.Quaternion();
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
  function rrect(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
  // the BIG FAT badge: white felt patch, rooster between two peaks in red + blue, wordmark
  function drawLogo(c){
    const NAVY = '#14204a', BLUE = '#1d49b8', REDC = '#e0202c';
    c.lineJoin = 'round'; c.lineCap = 'round';
    rrect(c, 14, 14, 484, 484, 86); c.fillStyle = '#fbf9f1'; c.fill(); c.lineWidth = 20; c.strokeStyle = NAVY; c.stroke();
    c.save(); c.setLineDash([16, 12]); rrect(c, 40, 40, 432, 432, 64); c.lineWidth = 5; c.strokeStyle = '#9aa5c4'; c.stroke(); c.restore();
    // twin peaks
    c.lineJoin = 'miter'; c.lineCap = 'butt'; c.lineWidth = 36;
    c.strokeStyle = BLUE; c.beginPath(); c.moveTo(92, 326); c.lineTo(158, 132); c.lineTo(226, 300); c.stroke();
    c.strokeStyle = REDC; c.beginPath(); c.moveTo(420, 326); c.lineTo(354, 132); c.lineTo(286, 300); c.stroke();
    // rooster
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = 13;
    c.strokeStyle = REDC; c.beginPath(); c.moveTo(236, 258); c.quadraticCurveTo(196, 236, 198, 186); c.stroke();
    c.strokeStyle = BLUE; c.beginPath(); c.moveTo(238, 252); c.quadraticCurveTo(210, 226, 216, 176); c.stroke();
    c.strokeStyle = NAVY; c.beginPath(); c.moveTo(242, 248); c.quadraticCurveTo(226, 220, 236, 172); c.stroke();
    c.fillStyle = NAVY;
    c.beginPath(); c.ellipse(258, 256, 40, 31, -0.2, 0, PI * 2); c.fill();
    c.beginPath(); c.moveTo(262, 240); c.lineTo(266, 190); c.lineTo(296, 198); c.lineTo(292, 248); c.closePath(); c.fill();
    c.beginPath(); c.arc(280, 192, 21, 0, PI * 2); c.fill();
    c.fillStyle = REDC;
    [[266, 170], [279, 163], [292, 171]].forEach(function(p){ c.beginPath(); c.arc(p[0], p[1], 10, 0, PI * 2); c.fill(); });
    c.beginPath(); c.arc(293, 215, 8, 0, PI * 2); c.fill();
    c.fillStyle = '#f5b400'; c.beginPath(); c.moveTo(298, 185); c.lineTo(322, 194); c.lineTo(298, 202); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(285, 188, 5, 0, PI * 2); c.fill();
    c.strokeStyle = '#f5b400'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(250, 284); c.lineTo(246, 312); c.moveTo(270, 284); c.lineTo(274, 312); c.stroke();
    // wordmark
    c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'middle';
    let px = 96; c.font = '900 ' + px + 'px ' + FONT;
    while (c.measureText('MONCLER').width > 412 && px > 20) { px -= 2; c.font = '900 ' + px + 'px ' + FONT; }
    c.fillText('MONCLER', 256, 398);
  }
  const logoTex = TOON.tex(512, 512, function(c, w, h){ c.clearRect(0, 0, w, h); drawLogo(c); });
  const tearTex = TOON.tex(64, 64, function(c){
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(32, 5); c.bezierCurveTo(36, 22, 54, 30, 54, 42); c.bezierCurveTo(54, 54, 44, 60, 32, 60); c.bezierCurveTo(20, 60, 10, 54, 10, 42); c.bezierCurveTo(10, 30, 28, 22, 32, 5); c.closePath();
    c.fillStyle = '#86d6ff'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#1a1420'; c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(24, 43, 5, 8, 0.4, 0, PI * 2); c.fill();
  });
  const boxTex = TOON.tex(256, 128, function(c, w, h){
    c.fillStyle = '#ffffff'; rrect(c, 6, 6, 244, 116, 22); c.fill(); c.lineWidth = 8; c.strokeStyle = '#1a1420'; c.stroke();
    c.fillStyle = '#1b4fd0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 46px ' + FONT; c.fillText('HEUL', 128, 44);
    c.font = '900 40px ' + FONT; c.fillText('DOCH!', 128, 88);
  });

  // ---------- the mouse ----------
  const R = 0.4, upL = 0.24, loL = 0.22;
  const rig = TOON.mouse({ fur: 0x93a0ba, belly: 0xe9eef8, skin: 0xf5a3b8, pants: 0x4a5266, shoe: 0xffffff, nose: 0xe2506c, tailLen: 0.9, torsoH: 0.62, torsoW: 1.15, legLen: 0.36, scale: 0.92 });
  group.add(rig.root);
  const shY = rig.armL.sh.position.y;
  // watery eyes: a second highlight + a tear welling up on each lower lid
  const white = TOON.flat(0xffffff), tearMat = TOON.glossy(TEAR, 90);
  const wells = [rig.eyeL, rig.eyeR].map(function(e){
    const hl = TOON.ball(white, e.pupil, [-0.3, -0.35, 0.75], 0.2); hl.userData.noOutline = true;
    return TOON.ball(tearMat, e.g, [e.side * 0.01, -R * 0.3, R * 0.11], [R * 0.17, R * 0.09, R * 0.07]);
  });
  // wet streaks down both cheeks
  const streaks = [1, -1].map(function(s){
    const g = TOON.group(rig.head, [s * R * 0.4, -R * 0.2, R * 0.84], [0.35, s * 0.35, s * -0.1]);
    const m = TOON.capsule(0.03, 0.15, tearMat, g, [0, -0.1, 0]); m.scale.set(1, 1, 0.5);
    return g;
  });

  // big quivering pout (own mouth: the kit frown hides under the muzzle)
  const pout = TOON.group(rig.head, [0, -R * 0.58, R * 1.185], [0.12, 0, 0]);
  const poutArc = TOON.mesh(new THREE.TorusGeometry(R * 0.2, 0.021, 6, 16, PI * 0.74), TOON.flat(INK), pout, [0, 0, 0], null, [0, 0, PI * 0.13]);
  poutArc.userData.noOutline = true;
  const lip = TOON.ball(TOON.mat(0xf58aa5), pout, [0, R * 0.06, -0.006], [R * 0.12, R * 0.07, R * 0.06]);

  // ---------- the OILED Moncler puffer vest ----------
  const vestMat = TOON.glossy(0x121728, 55);
  const RINGS = [[0.04, 0.345, 0.31, 0.092], [0.158, 0.39, 0.35, 0.098], [0.278, 0.405, 0.365, 0.1], [0.398, 0.39, 0.35, 0.098], [0.508, 0.35, 0.305, 0.09]];
  const rings = RINGS.map(function(r){ return TOON.ball(vestMat, rig.spine, [0, r[0], 0], [r[1], r[3], r[2]]); });
  // shoulder yoke + high collar
  const yokeGeo = mergeGeo([sp([0.18, 0.59, 0], [0.16, 0.07, 0.23]), sp([-0.18, 0.59, 0], [0.16, 0.07, 0.23]), sp([0, 0.585, -0.08], [0.24, 0.08, 0.19])]);
  TOON.mesh(yokeGeo, vestMat, rig.spine);
  const collar = TOON.mesh(new THREE.TorusGeometry(0.225, 0.08, 8, 20), vestMat, rig.spine, [0, 0.665, 0.0], [1, 1, 1.25], [PI / 2 + 0.12, 0, 0]);
  // painted grease highlights on every puffy section
  (function(){
    const parts = [];
    RINGS.forEach(function(r, i){
      const a = -0.85 + (i % 2) * 0.12, x = S(a) * r[1] * 0.93, z = C(a) * r[2] * 0.93, y = r[0] + r[3] * 0.42;
      parts.push(sp([x, y, z], [0.07, 0.013, 0.012], 0xffffff, [0, a, 0.0]));
      parts.push(sp([S(a + 0.42) * r[1] * 0.95, y - 0.004, C(a + 0.42) * r[2] * 0.95], [0.016, 0.012, 0.01], 0xffffff, [0, a + 0.42, 0]));
      const b = PI - 0.7;
      parts.push(sp([S(b) * r[1] * 0.93, y, C(b) * r[2] * 0.93], [0.06, 0.012, 0.012], 0xffffff, [0, b, 0]));
    });
    parts.push(sp([-0.14, 0.735, 0.2], [0.05, 0.013, 0.012], 0xffffff, [0, -0.5, 0.1]));
    const m = M(parts, rig.spine, null, null, white); m.userData.noOutline = true; m.castShadow = false;
  })();
  // zipper
  M([[TOON.rboxGeo(0.032, 0.56, 0.02, 0.008), [0, 0.27, 0.0], null, null, 0xc9ced8]], TOON.group(rig.spine, [-0.02, 0.0, 0.366], [0, 0, 0]));
  TOON.box(0.045, 0.075, 0.025, TOON.glossy(0xd8dde6, 120), rig.spine, [-0.02, 0.585, 0.335], [0.2, 0, 0.1], 0.01);
  // the badge: big on the chest, even bigger on the back
  const patchMat = TOON.mat(0xfbf9f1);
  const patchF = TOON.group(rig.spine, [0.17, 0.3, 0.34], [-0.02, 0.45, 0]);
  TOON.box(0.31, 0.31, 0.03, patchMat, patchF, [0, 0, 0], null, 0.012);
  TOON.decal(logoTex, 0.325, 0.325, patchF, [0, 0, 0.0175]);
  const patchB = TOON.group(rig.spine, [0, 0.28, -0.352], [0, PI, 0]);
  TOON.box(0.38, 0.38, 0.03, patchMat, patchB, [0, 0, 0], null, 0.012);
  TOON.decal(logoTex, 0.398, 0.398, patchB, [0, 0, 0.0175]);

  // ---------- props ----------
  // tissue in his left hand
  const tissue = TOON.group(rig.armL.hand, [0, -0.11, 0.05]);
  M([sp([0, 0, 0], [0.085, 0.07, 0.07], 0xffffff), sp([0.05, -0.05, 0.02], [0.05, 0.07, 0.04], 0xffffff, [0, 0, 0.5]), sp([-0.04, -0.06, 0], [0.045, 0.08, 0.035], 0xf2f4fa, [0, 0, -0.4]), sp([0.01, 0.05, 0.03], 0.045, 0xf2f4fa)], tissue);
  // tissue box beside him
  const box = TOON.group(group, [0.86, 0, 0.22], [0, -0.45, 0]);
  M([
    [TOON.rboxGeo(0.4, 0.2, 0.26, 0.03), [0, 0.1, 0], null, null, 0x58a8f5],
    sp([0, 0.2, 0], [0.12, 0.012, 0.06], 0x1b2b55),
    sp([0, 0.26, 0], [0.07, 0.09, 0.03], 0xffffff, [0, 0.3, 0.15]), sp([0.03, 0.31, 0.0], [0.05, 0.07, 0.025], 0xffffff, [0, -0.2, -0.4]), sp([-0.035, 0.29, 0.01], [0.04, 0.06, 0.02], 0xf2f4fa, [0, 0, 0.5])
  ], box);
  TOON.decal(boxTex, 0.3, 0.15, box, [0, 0.1, 0.134]);
  // used tissues
  const used = [[-0.62, 0.34, 1], [-0.84, 0.08, 0.8], [0.36, 0.62, 0.9]].map(function(u, i){
    const g = TOON.group(group, [u[0], 0.05 * u[2], u[1]], [0, i * 1.9, 0]);
    M([sp([0, 0, 0], [0.07, 0.055, 0.065], 0xffffff), sp([0.04, 0.015, 0.02], 0.04, 0xf2f4fa), sp([-0.035, 0.02, -0.02], 0.042, 0xffffff), sp([0, -0.01, 0.045], 0.036, 0xeef1f8)], g).scale.setScalar(u[2]);
    return g;
  });
  // puddle of tears
  const puddle = TOON.group(group, [0, 0.004, 0.12]);
  const PUD = 0x8fdcff;
  M([sp([0, 0, 0], [0.6, 0.014, 0.5], PUD), sp([0.38, 0, 0.2], [0.3, 0.013, 0.24], PUD), sp([-0.4, 0, 0.16], [0.28, 0.013, 0.22], PUD), sp([-0.12, 0, -0.36], [0.34, 0.013, 0.22], PUD), sp([0.3, 0, -0.3], [0.2, 0.012, 0.16], PUD)], puddle);
  (function(){
    const m = M([sp([-0.2, 0.016, 0.28], [0.16, 0.003, 0.03], 0xffffff, [0, 0.3, 0]), sp([0.02, 0.016, 0.34], [0.04, 0.003, 0.022], 0xffffff, [0, 0.3, 0]), sp([0.36, 0.015, 0.1], [0.1, 0.003, 0.024], 0xffffff, [0, -0.5, 0]), sp([-0.3, 0.015, -0.28], [0.09, 0.003, 0.022], 0xffffff, [0, 0.6, 0])], puddle, null, null, white);
    m.userData.noOutline = true; m.castShadow = false;
  })();
  const ripples = [0, 1].map(function(){
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -PI / 2; m.position.y = 0.02; m.userData.noOutline = true; puddle.add(m); return m;
  });
  // his personal rain cloud
  const cloud = TOON.group(group, [0, 2.1, 0]);
  const CG = 0x8b96ad, CG2 = 0xa9b3c8;
  M([sp([0, 0, 0], [0.26, 0.15, 0.2], CG), sp([0.2, -0.02, 0], [0.17, 0.12, 0.15], CG), sp([-0.21, -0.02, 0.02], [0.18, 0.12, 0.15], CG), sp([0.07, 0.1, -0.01], [0.16, 0.13, 0.15], CG2), sp([-0.1, 0.08, 0], [0.14, 0.11, 0.14], CG2)], cloud);
  const rain = [];
  for (let i = 0; i < 9; i++) { const s = TOON.sprite(tearTex, 0.05, 0.085, group, [0, -5, 0]); rain.push(s); }

  // ---------- tears (pooled sprites) ----------
  const NT = 52, tears = [], tp = new Float32Array(NT * 3), tv = new Float32Array(NT * 3), tl_ = new Float32Array(NT), tsz = new Float32Array(NT);
  for (let i = 0; i < NT; i++) { const s = TOON.sprite(tearTex, 0.1, 0.1, group, [0, -5, 0]); s.visible = false; tears.push(s); tl_[i] = -1; }
  let tNext = 0, tSeed = 0, accL = 0, accR = 0;
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), tgt = new THREE.Vector3(), _c = new THREE.Vector3();
  function rnd(){ tSeed++; const x = S(tSeed * 12.9898) * 43758.5453; return x - Math.floor(x); }
  function emit(side, speed, dx, dy, dz, size){
    let i = -1;
    for (let k = 0; k < NT; k++) { const j = (tNext + k) % NT; if (tl_[j] < 0) { i = j; break; } }
    if (i < 0) return;
    tNext = (i + 1) % NT;
    const eye = side > 0 ? rig.eyeL.g : rig.eyeR.g;
    _a.set(side * 0.03, -0.09, 0.05); eye.localToWorld(_a); group.worldToLocal(_a);
    _b.set(0, 0, 0); rig.head.localToWorld(_b); group.worldToLocal(_b);
    _c.set(side, 0, 0.15); rig.head.localToWorld(_c); group.worldToLocal(_c);
    _c.sub(_b); _c.y *= 0.35; _c.normalize();                       // sideways, mostly level
    _b.set(_c.x * dx, dy + _c.y * dx, _c.z * dx + dz);
    _b.normalize().multiplyScalar(speed * (0.88 + 0.24 * rnd()));
    tp[i * 3] = _a.x; tp[i * 3 + 1] = _a.y; tp[i * 3 + 2] = _a.z;
    tv[i * 3] = _b.x; tv[i * 3 + 1] = _b.y; tv[i * 3 + 2] = _b.z + (rnd() - 0.5) * 0.25;
    tl_[i] = 0; tsz[i] = size * (0.85 + 0.3 * rnd());
  }
  function stepTears(d){
    for (let i = 0; i < NT; i++) {
      const s = tears[i];
      if (tl_[i] < 0) { s.visible = false; continue; }
      tl_[i] += d;
      tv[i * 3 + 1] -= 6.5 * d;
      const x = tp[i * 3] += tv[i * 3] * d, y = tp[i * 3 + 1] += tv[i * 3 + 1] * d, z = tp[i * 3 + 2] += tv[i * 3 + 2] * d;
      if (y < 0.05 || tl_[i] > 1.6 || x * x + z * z > 1.5) { tl_[i] = -1; s.visible = false; continue; }
      s.visible = true; s.position.set(x, y, z);
      const g = Math.min(1, tl_[i] / 0.12), sz = tsz[i] * (0.5 + 0.5 * g);
      s.scale.set(sz, sz * 1.15, 1);
      s.material.rotation = Math.atan2(tv[i * 3], -tv[i * 3 + 1]);
    }
  }

  // ---------- speech bubbles ----------
  const bubWail = TOON.sprite(TOON.bubbleTex('BUÄÄÄH!'), 0.95, 0.475, group, [-0.72, 2.25, 0.1]); bubWail.visible = false; bubWail.renderOrder = 6;
  const bubHonk = TOON.sprite(TOON.bubbleTex('TRÖÖÖT!'), 0.8, 0.4, group, [-0.7, 1.75, 0.2]); bubHonk.visible = false; bubHonk.renderOrder = 6;
  const bubJoy = TOON.sprite(TOON.bubbleTex('JAAA! *schnief*'), 1.15, 0.575, group, [0.1, 2.95, 0.1]); bubJoy.visible = false; bubJoy.renderOrder = 6;

  TOON.outline(group);

  // ---------- update ----------
  let prev = '', t0 = 0, pudS = 0.95;
  function sadFace(t, quiver){
    rig.mouth('frown');
    pout.scale.set(1 + S(t * 33) * 0.1 * quiver, 1 + S(t * 27) * 0.1 * quiver, 1);
    pout.position.x = S(t * 41) * 0.008 * quiver;
    lip.position.y = R * 0.06 + S(t * 36) * 0.006 * quiver;
    rig.brows(-0.55, 0.1); rig.eyeScale(1.12);
  }
  function update(t, state, dt){
    if (state !== prev) { prev = state; t0 = t; }
    const tl = Math.max(0, t - t0);
    const d = (dt > 0 && dt < 0.1) ? dt : 0.033;
    rig.reset();
    bubWail.visible = false; bubHonk.visible = false; bubJoy.visible = false;
    let rate = 13, speed = 1.7, dx = 0.8, dy = 1.0, dz = 0.2, size = 0.125;   // tear stream settings
    let heave = 0, shrug = 0.045, droop = 1, pudT = 0.95, useIK = false, earDroop = 1, wetK = 1;
    tgt.set(0.3, -0.5, 0.16);

    if (state === 'selected') {
      // tears of JOY: still a fountain, but grinning and bouncing
      TOON.freakOut(rig, tl);
      rig.brows(-0.2, 0.12); rig.lids(0.35); rig.eyeScale(1.25);
      rig.mouth('open', 1);
      rate = 30; speed = 2.5; dx = 1.0; dy = 0.9; dz = 0.1; size = 0.14;
      shrug = 0; droop = 0; pudT = 1.28; earDroop = 0; wetK = 1.5;
      bubJoy.visible = true; const bs = 1 + S(tl * 12) * 0.07; bubJoy.scale.set(1.15 * bs, 0.575 * bs, 1);
    } else if (state === 'sniffed') {
      // cries even harder
      TOON.nervous(rig, t);
      heave = Math.pow(A(S(t * 9)), 2);
      rig.spine.rotation.x = 0.1 - heave * 0.12; rig.head.rotation.x = -0.25 - heave * 0.12; rig.head.rotation.z = S(t * 23) * 0.05;
      rig.mouth('open', 0.75 + S(t * 38) * 0.2); rig.brows(-0.8, 0.09); rig.eyeScale(1.25); rig.lids(0.2); rig.look(S(t * 6) * 0.3, -0.8);
      rate = 30; speed = 2.2; dx = 0.85; dy = 1.15; dz = 0.12; size = 0.135;
      pudT = 1.25; wetK = 1.5; shrug = 0.07;
      bubWail.visible = true; const bs = 1 + S(t * 19) * 0.08; bubWail.scale.set(0.95 * bs, 0.475 * bs, 1);
    } else if (state === 'celebrate') {
      TOON.emote(rig, 'twist', t);
      // dances, sniffling: wobbly brave smile, tears keep running
      rig.mouth('smile'); rig.smileArc.scale.set(0.9 + S(t * 30) * 0.08, 0.7, 1);
      rig.brows(-0.55, 0.06); rig.lids(0.25); rig.eyeScale(1.1); rig.look(0, -0.1);
      rate = 10; speed = 1.5; shrug = 0.02; droop = 0.6; pudT = 1.0; earDroop = 0.6;
      heave = Math.pow(Math.max(0, S(t * 7.2)), 2) * 0.5;
    } else {
      // idle: sob ... blow nose ... WAIL (8 s loop)
      const c = ((t % 8) + 8) % 8;
      const wWipe = win(c, 3.3, 5.0, 0.35), wWail = win(c, 5.75, 7.7, 0.28), inhale = win(c, 5.35, 5.9, 0.25);
      const sobRhythm = 0.55 + 0.45 * S(t * 1.3);
      heave = Math.pow(Math.max(0, S(t * 4.4)), 2) * sobRhythm * (1 - wWail) + inhale * 0.9;
      const shake = S(t * 46) * wWail;
      rig.spine.rotation.x = lerp(0.27 + heave * 0.05, -0.2, wWail) - inhale * 0.08;
      rig.spine.scale.y = 1 + heave * 0.035;
      rig.head.rotation.x = lerp(0.1 - heave * 0.16, -0.78, wWail) + inhale * 0.1;
      rig.head.rotation.z = S(t * 0.9) * 0.07 * (1 - wWail) + shake * 0.04 + S(t * 26) * 0.07 * wWipe;
      rig.head.rotation.y = S(t * 0.6) * 0.12 * (1 - wWail) + 0.12 * wWipe;
      rig.hips.position.y -= lerp(0.035, 0, wWail);
      rig.leg('L', 0, lerp(0.0, 0.14, wWail), lerp(0.28, 0.05, wWail)); rig.leg('R', 0, lerp(0.0, 0.14, wWail), lerp(0.28, 0.05, wWail));
      rig.legL.foot.rotation.y = -0.38 * (1 - wWail); rig.legR.foot.rotation.y = 0.38 * (1 - wWail);
      rig.root.position.x = shake * 0.006;
      rig.arm('R', lerp(0.06, 0.5, wWail) + shake * 0.03, lerp(0.3 + heave * 0.06, -0.3, wWail), lerp(0.12, 0.25, wWail));
      useIK = true;
      tgt.set(lerp(0.29, 0.52, wWail), lerp(-0.5, -0.42, wWail) + shake * 0.015, lerp(0.2, -0.1, wWail));
      sadFace(t, 1);
      rig.lids(lerp(0.32, 0.75, Math.max(wWail, wWipe))); rig.look(0, -0.55 * (1 - wWail));
      if (wWail > 0.25) { rig.mouth('open', 0.6 + wWail * 0.4 + S(t * 37) * 0.12); rig.brows(-0.8, 0.1); }
      // tears: steady streams, fountains while wailing
      rate = lerp(13, 30, wWail); speed = lerp(1.7, 2.3, wWail); dx = lerp(0.8, 0.9, wWail); dy = lerp(1.0, 1.25, wWail); dz = lerp(0.2, 0.1, wWail); size = lerp(0.125, 0.145, wWail);
      pudT = 0.95 + 0.22 * Math.max(wWail, sstep(7.7, 7.71, c) * (1 - sstep(7.7, 8, c))) + 0.06 * S(t * 0.8);
      shrug = lerp(0.05 + heave * 0.035, 0.02, wWail); wetK = 1 + wWail * 0.5;
      if (wWail > 0.4) { bubWail.visible = true; const bs = (0.6 + 0.4 * sstep(0.4, 0.9, wWail)) * (1 + S(t * 19) * 0.06); bubWail.scale.set(0.95 * bs, 0.475 * bs, 1); }
      if (wWipe > 0.5 && c > 3.9 && c < 4.75) { bubHonk.visible = true; const bs = 1 + S(t * 25) * 0.07; bubHonk.scale.set(0.8 * bs, 0.4 * bs, 1); }
      // nose wipe: tissue to the nose via IK
      if (wWipe > 0.001) {
        group.updateWorldMatrix(true, true);
        _c.set(0.03, -R * 0.24, R * 1.36); rig.head.localToWorld(_c); rig.chest.worldToLocal(_c);
        _c.y += 0.1; _c.x += S(t * 26) * 0.012 * wWipe;
        tgt.lerp(_c, wWipe);
      }
    }
    pout.visible = !rig.openMouth.visible && state === 'idle';
    if (pout.visible) rig.smileArc.visible = false;
    // hunched shoulders + droopy ears
    rig.armL.sh.position.y = shY + shrug; rig.armR.sh.position.y = shY + shrug;
    if (earDroop > 0) {
      const ez = lerp(0.25, 1.28 - heave * 0.12, earDroop);
      rig.earL.rotation.set(0.25 * earDroop, 0, -ez); rig.earR.rotation.set(0.25 * earDroop, 0, ez);
    }
    group.updateWorldMatrix(true, true);
    if (useIK) ik(rig.armL.sh, rig.armL.el, upL, loL + 0.09, tgt, 1, -0.4, -0.5);
    rig.tick(t, 7);
    if (droop > 0) {
      const dr = [-1.45, -0.25, 0.42, 0.42, 0.2, 0.06, 0.02];
      for (let i = 0; i < rig.tail.length; i++) {
        rig.tail[i].rotation.x = lerp(rig.tail[i].rotation.x, dr[i], droop);
        rig.tail[i].rotation.z *= (1 - droop * 0.8);
      }
    }
    // vest jiggles with every sob
    for (let i = 0; i < rings.length; i++) {
      const r = RINGS[i], k = heave * (0.6 + 0.4 * S(t * 9 + i));
      rings[i].scale.set(r[1] * (1 + k * 0.03), r[3] * (1 + k * 0.1), r[2] * (1 + k * 0.03));
    }
    // welling tears + cheek streams
    for (let i = 0; i < 2; i++) {
      const w = 1 + S(t * 7 + i * 2) * 0.18;
      wells[i].scale.set(R * 0.17 * wetK, R * 0.09 * w * wetK, R * 0.07);
      streaks[i].scale.set(wetK, 0.85 + S(t * 5 + i * 1.7) * 0.15 + (wetK - 1) * 0.3, 1);
    }
    // tear fountains
    accL += rate * d; accR += rate * d;
    let guard = 0;
    while (accL >= 1 && guard++ < 6) { accL -= 1; emit(1, speed, dx, dy, dz, size); }
    guard = 0;
    while (accR >= 1 && guard++ < 6) { accR -= 1; emit(-1, speed, dx, dy, dz, size); }
    if (accL > 1) accL = 0; if (accR > 1) accR = 0;
    stepTears(d);
    // puddle grows and shimmers
    pudS += (pudT - pudS) * Math.min(1, d * 2.2);
    puddle.scale.set(pudS * (1 + S(t * 3.1) * 0.015), 1, pudS * (1 + C(t * 2.7) * 0.015));
    for (let i = 0; i < 2; i++) {
      const ph = ((t * 0.7 + i * 0.5) % 1 + 1) % 1, rr = 0.12 + ph * 0.34;
      ripples[i].scale.set(rr, rr * 0.8, 1); ripples[i].position.set(i ? 0.3 : -0.28, 0.021, i ? 0.12 : 0.2);
      ripples[i].material.opacity = 0.85 * (1 - ph);
    }
    // cloud follows his head and rains on him
    _a.set(0, 0, 0); rig.head.localToWorld(_a); group.worldToLocal(_a);
    cloud.position.set(_a.x * 0.85, _a.y + 0.78 + S(t * 1.7) * 0.03, _a.z * 0.85 - 0.02);
    cloud.scale.set(1 + S(t * 2.3) * 0.03, 1 - S(t * 2.3) * 0.03, 1);
    for (let i = 0; i < rain.length; i++) {
      const ph = ((t * 1.5 + i * 0.37) % 1 + 1) % 1;
      rain[i].position.set(cloud.position.x + ((i * 5) % 9 / 8 - 0.5) * 0.52, cloud.position.y - 0.12 - ph * 0.36, cloud.position.z + ((i * 7) % 9 / 8 - 0.5) * 0.22);
      rain[i].material.opacity = ph > 0.75 ? (1 - ph) * 4 : 1;
    }
    // props
    box.position.y = state === 'selected' ? A(S(tl * 8)) * 0.18 : 0;
    box.rotation.z = state === 'selected' ? S(tl * 16) * 0.15 : 0;
    for (let i = 0; i < used.length; i++) used[i].position.y = 0.05 + (state === 'selected' ? A(S(tl * 9 + i * 1.4)) * 0.3 : 0);
  }

  return { group: group, update: update, cheeseDecal: logoTex, theme: { primary: '#141c3a', accent: '#86d6ff' } };
};
