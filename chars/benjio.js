// BENJIO — the smug beach pretty boy, surrounded by three adoring mouse ladies in swimsuits.
// "DU BIST DER SCHÖNSTE AUF DER WELT"
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.benjio = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, A = Math.abs, PI = Math.PI;
  const c01 = function(x){ return x < 0 ? 0 : x > 1 ? 1 : x; };
  const sm = function(x){ x = c01(x); return x * x * (3 - 2 * x); };
  const lerp = function(a, b, k){ return a + (b - a) * k; };
  const pop = function(x){ x = c01(x); return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); }; // overshoot ease 0->1

  const group = new THREE.Group();

  // ---------- tiny geometry merge (keeps the mesh count low) ----------
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function P(geo, pos, scale, rot){
    const sc = (scale === undefined || scale === null) ? [1, 1, 1] : (typeof scale === 'number' ? [scale, scale, scale] : scale);
    const r = rot || [0, 0, 0], ps = pos || [0, 0, 0];
    return [geo, new THREE.Matrix4().compose(_p.set(ps[0], ps[1], ps[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(sc[0], sc[1], sc[2]))];
  }
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
  function stick(a, b, r){
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]);
    const len = _a.distanceTo(_b);
    _p.copy(_a).add(_b).multiplyScalar(0.5);
    _q.setFromUnitVectors(UP, _b.clone().sub(_a).normalize());
    return [CYL, new THREE.Matrix4().compose(_p, _q, _s.set(r, len, r))];
  }
  function merge(parts){
    const pos = [], nor = [];
    parts.forEach(function(p){
      const g = p[0].index ? p[0].toNonIndexed() : p[0].clone();
      g.applyMatrix4(p[1]);
      const pa = g.attributes.position.array, na = g.attributes.normal.array;
      for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); }
      g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return out;
  }
  const SPH = TOON.sphereGeo(), SL = new THREE.SphereGeometry(1, 14, 10);
  const cap = function(r, l){ return TOON.capGeo(r, l); };

  // ---------- textures ----------
  function heartPath(c, x, y, s){
    c.beginPath(); c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.15, x, y - s * 0.35);
    c.bezierCurveTo(x + s * 0.75, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); c.closePath();
  }
  const heartTex = TOON.tex(96, 96, function(c){
    c.lineJoin = 'round'; heartPath(c, 48, 50, 34); c.fillStyle = '#ff2e6e'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#1a1420'; c.stroke();
    c.fillStyle = '#ffd0e0'; c.beginPath(); c.ellipse(32, 36, 7, 10, -0.6, 0, PI * 2); c.fill();
  });
  const starTex = TOON.tex(96, 96, function(c){
    c.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 9 : 44, a = i * PI / 4; c.lineTo(48 + S(a) * r, 48 - C(a) * r); }
    c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#1a1420'; c.stroke();
  });
  // Hawaiian print
  const printTex = TOON.tex(256, 256, function(c, w, h){
    c.fillStyle = '#ff3d9a'; c.fillRect(0, 0, w, h);
    function leaf(x, y, a){ c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#12b8b0'; c.beginPath(); c.ellipse(0, 0, 30, 10, 0, 0, PI * 2); c.fill(); c.restore(); }
    function flower(x, y, r, col){
      c.fillStyle = col;
      for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; c.beginPath(); c.arc(x + C(a) * r, y + S(a) * r, r * 0.8, 0, PI * 2); c.fill(); }
      c.fillStyle = '#ff7a00'; c.beginPath(); c.arc(x, y, r * 0.5, 0, PI * 2); c.fill();
    }
    leaf(40, 70, 0.7); leaf(100, 40, -0.5); leaf(200, 110, 0.4); leaf(150, 200, -0.8); leaf(60, 190, 0.2); leaf(230, 230, 0.9);
    flower(64, 56, 22, '#ffffff'); flower(184, 84, 24, '#ffe14d'); flower(96, 180, 24, '#ffe14d'); flower(212, 204, 20, '#ffffff'); flower(16, 128, 16, '#ffffff'); flower(140, 128, 14, '#ffffff');
  });
  printTex.wrapS = printTex.wrapT = THREE.RepeatWrapping; printTex.repeat.set(3, 2);
  const printM = TOON.mat(0xffffff, { map: printTex });
  function suitTex(kind, bg, fg){
    const tx = TOON.tex(128, 128, function(c, w, h){
      c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg;
      if (kind === 'dots') { [[32, 32], [96, 32], [0, 96], [64, 96], [128, 96]].forEach(function(p){ c.beginPath(); c.arc(p[0], p[1], 17, 0, PI * 2); c.fill(); }); }
      else if (kind === 'stripes') { c.fillRect(0, 0, w, 34); c.fillRect(0, 64, w, 34); }
      else { [[32, 34], [96, 98]].forEach(function(p){ heartPath(c, p[0], p[1], 20); c.fill(); }); }
    });
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(5, 3);
    return TOON.mat(0xffffff, { map: tx });
  }
  // big multi-line bubble for the main sentence (TOON.bubbleTex would shrink it to unreadable on one line)
  function mainBubble(tailRight){
    return TOON.tex(512, 448, function(c, w, h){
      c.save(); if (tailRight) { c.translate(w, 0); c.scale(-1, 1); }
      c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 13; c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(60, 14); c.lineTo(452, 14); c.quadraticCurveTo(498, 14, 498, 60); c.lineTo(498, 296); c.quadraticCurveTo(498, 342, 452, 342);
      c.lineTo(300, 342); c.lineTo(190, 436); c.lineTo(226, 342); c.lineTo(60, 342); c.quadraticCurveTo(14, 342, 14, 296); c.lineTo(14, 60); c.quadraticCurveTo(14, 14, 60, 14);
      c.closePath(); c.fill(); c.stroke(); c.restore();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const f = function(px){ c.font = '900 ' + px + 'px "Arial Black", Impact, system-ui, sans-serif'; };
      c.fillStyle = '#1a1420'; f(60); c.fillText('DU BIST DER', 256, 70);
      f(88); c.lineWidth = 12; c.strokeStyle = '#1a1420'; c.strokeText('SCHÖNSTE', 256, 172); c.fillStyle = '#ff2e8a'; c.fillText('SCHÖNSTE', 256, 172);
      c.fillStyle = '#1a1420'; f(53); c.fillText('AUF DER WELT!', 256, 276);
    });
  }
  const TEX = {
    mainL: mainBubble(false), mainR: mainBubble(true),
    v: [TOON.bubbleTex('SO SCHÖN!', { color: '#ff2e8a' }), TOON.bubbleTex('HACH! ♥'), TOON.bubbleTex('♥ ♥ ♥', { color: '#ff2e6e' }), TOON.bubbleTex('WOW!!', { color: '#12a8a0' })],
    sel: [TOON.bubbleTex('JAAAA!!', { color: '#ff2e8a' }), TOON.bubbleTex('BENJIO ♥'), TOON.bubbleTex('KREISCH!', { color: '#12a8a0' })],
    rat: TOON.bubbleTex('IIIIH!!')
  };

  // ---------- Benjio ----------
  const HR = 0.38;
  const rig = TOON.mouse({ fur: 0xe2a660, belly: 0xfdebd0, shirt: 0xff3d9a, pants: 0x14c4bc, scale: 0.85, armLen: 1.15, headR: HR, earR: 0.19, torsoW: 1.04 });
  const holder = TOON.group(group, [0, 0, 0.14]);
  holder.add(rig.root);
  rig.root.traverse(function(o){ if (o.isMesh && o.material === rig.mats.shirt) o.material = printM; });
  // open shirt: strip of chest fur down the front
  rig.bellyMesh.visible = true; rig.bellyMesh.userData.noOutline = false;
  rig.bellyMesh.position.set(0, 0.2, 0.075); rig.bellyMesh.scale.set(0.15, 0.3, 0.19);
  // collar flaps
  const dkPink = TOON.mat(0xe01f80), gold = TOON.glossy(0xffc21a, 90);
  TOON.mesh(merge([
    P(TOON.rboxGeo(0.19, 0.045, 0.11, 0.02), [0.135, 0.0, 0.13], null, [0.55, -0.6, -0.5]),
    P(TOON.rboxGeo(0.19, 0.045, 0.11, 0.02), [-0.135, 0.0, 0.13], null, [0.55, 0.6, 0.5])
  ]), dkPink, rig.chest);
  // gold chain + medallion
  TOON.mesh(new THREE.TorusGeometry(0.2, 0.022, 7, 20), gold, rig.chest, [0, -0.05, 0.085], null, [PI / 2 + 0.55, 0, 0]);
  const med = TOON.mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 14), gold, rig.chest, [0, -0.2, 0.275], null, [PI / 2 - 0.15, 0, 0]);
  TOON.decal(TOON.tex(64, 64, function(c){ c.fillStyle = '#7a4a00'; c.font = '900 54px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('B', 32, 35); }), 0.1, 0.1, med, [0, 0.017, 0], [-PI / 2, 0, 0]);
  // biceps (pump up when flexing)
  const bicL = TOON.ball(printM, rig.armL.sh, [0, -0.15, 0.02], 0.05), bicR = TOON.ball(printM, rig.armR.sh, [0, -0.15, 0.02], 0.05);
  // perfect hair tuft
  const hairG = TOON.group(rig.head, [0, HR * 0.8, 0.02]);
  const hairM = TOON.mat(0x9a4614);
  const spike = new THREE.ConeGeometry(1, 1, 12);
  TOON.mesh(merge([
    P(SPH, [0, 0.035, -0.03], [0.21, 0.085, 0.2]),                                   // neat cap of hair
    P(spike, [0, 0.2, 0.17], [0.12, 0.4, 0.12], [0.85, 0, 0]),                       // the tuft: three swept spikes
    P(spike, [0.11, 0.15, 0.13], [0.09, 0.3, 0.09], [0.8, 0, -0.5]),
    P(spike, [-0.11, 0.15, 0.13], [0.09, 0.3, 0.09], [0.8, 0, 0.5])
  ]), hairM, hairG);
  // sunglasses
  const shades = TOON.group(rig.head);
  TOON.mesh(merge([
    P(TOON.rboxGeo(0.215, 0.16, 0.04, 0.03), [0.128, 0.08, 0.385], null, [0, 0.16, 0]),
    P(TOON.rboxGeo(0.215, 0.16, 0.04, 0.03), [-0.128, 0.08, 0.385], null, [0, -0.16, 0])
  ]), TOON.glossy(0x17131f, 160), shades);
  TOON.mesh(merge([
    stick([-0.06, 0.12, 0.4], [0.06, 0.12, 0.4], 0.016),
    stick([0.235, 0.12, 0.365], [0.39, 0.1, 0.0], 0.014), stick([-0.235, 0.12, 0.365], [-0.39, 0.1, 0.0], 0.014),
    stick([0.03, 0.158, 0.4], [0.235, 0.158, 0.37], 0.014), stick([-0.03, 0.158, 0.4], [-0.235, 0.158, 0.37], 0.014)
  ]), gold, shades);
  // hand mirror (left hand)
  const mirror = TOON.group(rig.armL.hand);
  TOON.mesh(merge([P(cap(0.024, 0.17), [0, -0.17, 0]), P(new THREE.CylinderGeometry(0.175, 0.175, 0.04, 20), [0, -0.43, 0], null, [PI / 2, 0, 0])]), TOON.mat(0x14c4bc), mirror);
  const glassTex = TOON.tex(128, 128, function(c){
    c.beginPath(); c.arc(64, 64, 60, 0, PI * 2); c.fillStyle = '#c9f1ff'; c.fill(); c.save(); c.clip();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(20, 128); c.lineTo(70, 0); c.lineTo(92, 0); c.lineTo(42, 128); c.fill();
    c.beginPath(); c.moveTo(60, 128); c.lineTo(110, 0); c.lineTo(118, 0); c.lineTo(68, 128); c.fill(); c.restore();
    c.lineWidth = 6; c.strokeStyle = '#1a1420'; c.beginPath(); c.arc(64, 64, 60, 0, PI * 2); c.stroke();
  });
  TOON.decal(glassTex, 0.3, 0.3, mirror, [0, -0.43, 0.023]);
  TOON.decal(glassTex, 0.3, 0.3, mirror, [0, -0.43, -0.023], [0, PI, 0]);

  // ---------- lifeguard chair (for girl no. 2) + beach ball ----------
  const SEAT = 1.25;
  TOON.mesh(merge([
    stick([0.27, 0, -0.5], [0.21, SEAT, -0.57], 0.03), stick([-0.27, 0, -0.5], [-0.21, SEAT, -0.57], 0.03),
    stick([0.27, 0, -1.0], [0.21, SEAT, -0.92], 0.03), stick([-0.27, 0, -1.0], [-0.21, SEAT, -0.92], 0.03),
    stick([-0.26, 0.3, -0.515], [0.26, 0.3, -0.515], 0.024), stick([-0.24, 0.62, -0.535], [0.24, 0.62, -0.535], 0.024), stick([-0.225, 0.94, -0.553], [0.225, 0.94, -0.553], 0.024),
    stick([0.27, 0.3, -0.52], [0.25, 0.5, -0.97], 0.02), stick([-0.27, 0.3, -0.52], [-0.25, 0.5, -0.97], 0.02),
    stick([0.21, SEAT, -0.92], [0.21, SEAT + 0.5, -0.96], 0.026), stick([-0.21, SEAT, -0.92], [-0.21, SEAT + 0.5, -0.96], 0.026)
  ]), TOON.mat(0xffffff), group);
  TOON.mesh(merge([
    P(TOON.rboxGeo(0.56, 0.06, 0.46, 0.02), [0, SEAT, -0.745]),
    P(TOON.rboxGeo(0.5, 0.2, 0.04, 0.015), [0, SEAT + 0.4, -0.955])
  ]), TOON.mat(0xff4b3e), group);
  const ballTex = TOON.tex(128, 32, function(c, w, h){ ['#ff3d9a', '#ffffff', '#14c4bc', '#ffe14d', '#ff3d9a', '#ffffff', '#14c4bc', '#ffe14d'].forEach(function(col, i){ c.fillStyle = col; c.fillRect(i * w / 8, 0, w / 8 + 1, h); }); });
  const beachBall = TOON.ball(TOON.mat(0xffffff, { map: ballTex }), group, [0.5, 0.15, 0.86], 0.15, [0.5, 0.3, 0.4]);

  // ---------- the three ladies ----------
  const inkM = TOON.flat(TOON.INK), whiteM = TOON.flat(0xffffff), blushM = TOON.flat(0xff8fb0), skinM = TOON.mat(0xff9db5), creamM = TOON.mat(0xfff3e0);
  const GS = 0.85;
  function makeGirl(o){
    const G = { sit: !!o.sit, home: o.home, hideTo: o.hideTo, rotY: o.rotY, hideRot: o.hideRot };
    const g = G.g = TOON.group(group, o.home); g.scale.setScalar(GS); g.rotation.y = o.rotY;
    const body = G.body = TOON.group(g);
    const furM = TOON.mat(o.fur);
    const parts = [P(SPH, [0, 0.53, 0], [0.135, 0.12, 0.115])];
    [-1, 1].forEach(function(s){
      if (o.sit) parts.push(P(cap(0.04, 0.14), [s * 0.075, 0.3, 0.1], null, [PI / 2, 0, 0]), P(cap(0.036, 0.14), [s * 0.075, 0.2, 0.2]), P(SL, [s * 0.075, 0.09, 0.24], [0.055, 0.04, 0.095]));
      else parts.push(P(cap(0.04, 0.2), [s * 0.075, 0.15, 0]), P(SL, [s * 0.075, 0.035, 0.04], [0.06, 0.04, 0.1]));
    });
    TOON.mesh(merge(parts), furM, body);                                                    // 1 legs + chest
    TOON.mesh(SPH, o.suit, body, [0, 0.4, 0], [0.172, 0.2, 0.152], [0, -PI / 2, 0]);          // 2 swimsuit
    const tl = TOON.mesh(new THREE.TorusGeometry(0.13, 0.017, 6, 12, PI * 1.25), skinM, body, [0, 0.36, -0.19], null, [0, PI / 2, -0.5]); tl.userData.outline = 0.8; // 3 tail
    const armGeo = merge([P(cap(0.032, 0.2), [0, -0.12, 0]), P(SL, [0, -0.275, 0], [0.052, 0.055, 0.046])]);
    G.armL = TOON.group(body, [0.15, 0.585, 0]); TOON.mesh(armGeo, furM, G.armL);            // 4
    G.armR = TOON.group(body, [-0.15, 0.585, 0]); TOON.mesh(armGeo, furM, G.armR);           // 5
    const head = G.head = TOON.group(body, [0, 0.64, 0]);
    TOON.mesh(merge([P(SPH, [0, 0.22, 0], [0.26, 0.235, 0.245]), P(SL, [0.2, 0.42, -0.02], [0.125, 0.125, 0.036], [0, 0, -0.25]), P(SL, [-0.2, 0.42, -0.02], [0.125, 0.125, 0.036], [0, 0, 0.25])]), furM, head); // 6
    const ie = TOON.mesh(merge([P(SL, [0.2, 0.42, 0.012], [0.083, 0.083, 0.02], [0, 0, -0.25]), P(SL, [-0.2, 0.42, 0.012], [0.083, 0.083, 0.02], [0, 0, 0.25])]), skinM, head); ie.userData.noOutline = true; // 7
    TOON.mesh(SL, creamM, head, [0, 0.15, 0.185], [0.13, 0.095, 0.11]);                      // 8 muzzle
    TOON.mesh(SL, TOON.mat(0xff4f7d), head, [0, 0.19, 0.295], [0.036, 0.028, 0.028]);        // 9 nose
    const wh = TOON.mesh(merge([P(SL, [0.095, 0.275, 0.2], [0.07, 0.095, 0.045]), P(SL, [-0.095, 0.275, 0.2], [0.07, 0.095, 0.045])]), whiteM, head); wh.userData.outline = 0.8; // 10
    const lash = [];
    [-1, 1].forEach(function(s){
      lash.push(P(SL, [s * 0.098, 0.268, 0.236], [0.04, 0.058, 0.02]));                      // pupil
      for (let i = 0; i < 3; i++) { const a = 0.25 + i * 0.5; lash.push(P(cap(0.011, 0.05), [s * (0.115 + i * 0.024 + S(a) * 0.035), 0.352 - i * 0.022 + C(a) * 0.035, 0.222 - i * 0.008], null, [0, 0, -s * a])); }
      lash.push(stick([s * 0.04, 0.355, 0.235], [s * 0.155, 0.345, 0.215], 0.009));          // lid line
    });
    const pl = TOON.mesh(merge(lash), inkM, head); pl.userData.noOutline = true;             // 11 pupils + lashes
    const mo = TOON.mesh(new THREE.TorusGeometry(0.05, 0.011, 5, 10, PI * 0.8), inkM, head, [0, 0.135, 0.288], null, [0, 0, PI + PI * 0.1]); mo.userData.noOutline = true; // 12 smile
    const bl = TOON.mesh(merge([P(SL, [0.175, 0.17, 0.165], [0.045, 0.03, 0.02], [0, 0.7, 0]), P(SL, [-0.175, 0.17, 0.165], [0.045, 0.03, 0.02], [0, -0.7, 0])]), blushM, head); bl.userData.noOutline = true; // 13 blush
    if (o.acc === 'bow') {
      const cone = new THREE.ConeGeometry(0.1, 0.17, 10);
      TOON.mesh(merge([P(cone, [0.085, 0.47, 0.03], null, [0, 0, PI / 2]), P(cone, [-0.085, 0.47, 0.03], null, [0, 0, -PI / 2]), P(SL, [0, 0.47, 0.035], 0.05)]), TOON.mat(0xff2e4d), head); // 14
    } else if (o.acc === 'hat') {
      const hat = TOON.group(head, [0, 0.4, -0.01], [-0.22, 0, 0.08]);
      TOON.mesh(merge([P(new THREE.CylinderGeometry(0.37, 0.37, 0.022, 20), [0, 0, 0]), P(new THREE.CylinderGeometry(0.15, 0.185, 0.15, 16), [0, 0.08, 0])]), TOON.mat(0xffe59a), hat); // 14
      TOON.mesh(new THREE.CylinderGeometry(0.19, 0.194, 0.05, 16), TOON.mat(0xff3d9a), hat, [0, 0.04, 0]); // 15
    } else {
      const pet = [];
      for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; pet.push(P(SL, [0.185 + C(a) * 0.06, 0.38 + S(a) * 0.06, 0.13], [0.05, 0.05, 0.022])); }
      TOON.mesh(merge(pet), TOON.mat(0xffffff), head);                                       // 14
      TOON.mesh(SL, TOON.mat(0xffc21a), head, [0.185, 0.38, 0.15], [0.032, 0.032, 0.022]);   // 15
    }
    return G;
  }
  const girls = [
    makeGirl({ fur: 0xfff7ee, suit: suitTex('dots', '#ff3d9a', '#ffffff'), acc: 'bow', home: [-0.9, 0, 0.16], hideTo: [-0.52, 0, -0.32], rotY: 0.8, hideRot: 0.25 }),
    makeGirl({ fur: 0xb9b3c9, suit: suitTex('hearts', '#ffd91a', '#ff2e4d'), acc: 'flower', sit: true, home: [0, SEAT + 0.03 - 0.26 * GS, -0.67], hideTo: [0, SEAT + 0.03 - 0.26 * GS, -0.7], rotY: 0, hideRot: 0 }),
    makeGirl({ fur: 0xc98850, suit: suitTex('stripes', '#14c4bc', '#ffffff'), acc: 'hat', home: [0.9, 0, 0.16], hideTo: [0.52, 0, -0.32], rotY: -0.8, hideRot: -0.25 })
  ];

  // ---------- sprites (not meshes) ----------
  const NH = 12, hearts = [];
  for (let i = 0; i < NH; i++) { const h = TOON.sprite(heartTex, 0.2, 0.2, group, [0, -5, 0]); h.visible = false; hearts.push(h); }
  const kiss = TOON.sprite(heartTex, 0.2, 0.2, group, [0, -5, 0]); kiss.visible = false;
  const star = TOON.sprite(starTex, 0.3, 0.3, group, [0, -5, 0]); star.visible = false;
  const bub = [];
  for (let i = 0; i < 3; i++) { const b = TOON.sprite(TEX.mainL, 1, 1, group, [0, -5, 0]); b.visible = false; b.renderOrder = 5; bub.push(b); }
  // anchor (tail tip) of each girl's bubble, and side the bubble opens to
  const BA = [[-0.86, 1.2, 0.5], [0.0, 2.2, -0.45], [0.86, 1.2, 0.5]];
  function showBubble(i, tex, big, k, right){
    const b = bub[i]; if (k <= 0.02) { b.visible = false; return; }
    b.visible = true; if (b.material.map !== tex) { b.material.map = tex; }
    const w = big ? 1.08 : 0.8, h = big ? 0.945 : 0.4;
    const tx = (big ? (190 / 512 - 0.5) : (130 / 512 - 0.5)) * w * (right && big ? -1 : 1), ty = -h / 2;
    b.scale.set(w * k, h * k, 1);
    b.position.set(BA[i][0] - tx * k, BA[i][1] - ty * k, BA[i][2]);
  }

  TOON.outline(group);

  // ---------- idle pose table ----------
  // 0-3 armL, 4-7 armR, 8-10 head, 11-13 spine, 14 hipsY, 15 shades, 16 lids, 17 browAngle, 18 browLift, 19 lookX, 20 lookY, 21 biceps
  const REST_L = [1.05, 0.15, 1.9, 1.57];
  const PZ = [
    [0.78, 0.49, 1.7, 0.85,   0.75, -0.15, 1.75, -1.2,   -0.05, 0.75, 0.1,    0, 0.2, 0,   -0.1,  1, 0.3, -0.22, 0.04,  0.8, 0.1,  0],   // A mirror
    [REST_L[0], REST_L[1], REST_L[2], REST_L[3],   2.85, 0.5, 0.8, 1.57,   -0.2, -0.1, -0.16,   -0.08, 0, 0.06,  0.1,  1, 0.95, 0.12, 0.05,  0, 0,  0], // B hair
    [REST_L[0], REST_L[1], REST_L[2], REST_L[3],   -0.98, 1.11, 0.99, -1.04,   0.05, 0, 0,   0.05, 0, 0,   0,  1, 0.35, 0.08, 0.04,  0, -0.1,  0],          // C kiss
    [1.6, 0, 2.0, 1.57,   1.6, 0, 2.0, 1.57,   -0.06, 0, 0,   -0.12, 0, 0,   0,  0, 0, -0.3, 0.02,  0, 0,  1]                                              // D flex
  ];
  const V = new Float32Array(22);
  const SEG = 2.6, CYC = SEG * 4;

  let prev = null, tEnter = 0, shU = 1, hide = 0, bicK = 0, mYaw = PI / 2;
  const HD = [];
  for (let i = 0; i < NH; i++) HD.push([S(i * 2.4) * 0.9, 0.6 + (i * 0.37 % 1) * 0.8, C(i * 2.4) * 0.5 + 0.3]);

  function girlArms(G, lx, lz, rx, rz){ G.armL.rotation.set(lx, 0, lz); G.armR.rotation.set(rx, 0, rz); }

  function update(t, state, dt){
    dt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    if (state !== prev) { prev = state; tEnter = t; }
    const tL = t - tEnter;
    rig.reset();
    let stretch = 0, mYawT = PI / 2;
    let shT = 1, bicT = 0, wink = 0, kissU = -1, starK = 0, starWhere = 0, hairW = 0, seg = -1, u = 0, mode = 0; // mode 0 idle,1 sniffed,2 selected,3 celebrate

    if (state === 'selected') {
      mode = 2; TOON.freakOut(rig, tL);
      shT = S(tL * 14) > 0 ? 1 : -0.6; hairW = S(tL * 30) * 0.3; rig.brows(0.25, 0.1);
    } else if (state === 'sniffed') {
      mode = 1; TOON.nervous(rig, t);
      shT = -1;
      // right hand drags the sunglasses down his nose, mirror clutched to the chest like a shield
      rig.arm('R', 0.75, 1.15, 2.25, -0.55); rig.arm('L', REST_L[0], REST_L[1], REST_L[2] + S(t * 45) * 0.05, REST_L[3]);
      rig.head.rotation.x = 0.22; rig.eyeScale(1.38); rig.look(S(t * 7) * 0.25, -0.75); rig.brows(0.55, 0.1);
      rig.mouth('o'); hairW = S(t * 40) * 0.12;
      rig.spine.rotation.x = -0.18;
    } else if (state === 'celebrate') {
      mode = 3; TOON.emote(rig, 'default', t); shT = 0; hairW = S(t * 14.4) * 0.15;
      rig.brows(-0.12, 0.03); rig.mouth('smile');
    } else {
      const p = ((t % CYC) + CYC) % CYC; seg = Math.floor(p / SEG); u = (p - seg * SEG) / SEG;
      const k = sm((u - 0.87) / 0.13), a = PZ[seg], b = PZ[(seg + 1) % 4];
      for (let i = 0; i < 22; i++) V[i] = lerp(a[i], b[i], k);
      const env = sm(u / 0.12) * (1 - k);
      let mouth = 'smirk';
      if (seg === 0) {            // admire himself in the mirror, eyebrow waggle, tooth sparkle
        mYawT = k > 0.5 ? PI / 2 : -0.17; V[18] += S(t * 10) * 0.035 * env; V[10] += S(t * 2.4) * 0.08 * env; V[2] += S(t * 3) * 0.06 * env;
        mouth = (u > 0.4 && u < 0.78) ? 'open' : 'smirk';
        if (u > 0.42 && u < 0.7) { starK = S((u - 0.42) / 0.28 * PI); starWhere = 0; }
      } else if (seg === 1) {     // hand through the hair
        const sw = S(u * PI * 3);
        V[4] += sw * 0.05 * env; V[5] += C(u * PI * 3) * 0.3 * env; stretch = env; V[10] += sw * 0.06 * env; hairW = sw * 0.25 * env;
        mouth = 'smile';
      } else if (seg === 2) {     // blow a kiss
        const kk = sm((u - 0.36) / 0.1) * (1 - k);
        V[4] = lerp(V[4], 1.9, kk); V[5] = lerp(V[5], 0.9, kk); V[6] = lerp(V[6], 0.2, kk); V[7] = lerp(V[7], 0, kk);
        V[9] += -0.15 * kk; V[10] += 0.14 * kk; V[8] += -0.12 * kk;
        mouth = u < 0.4 ? 'o' : 'smile'; wink = u > 0.36 && u < 0.87 ? 1 : 0;
        if (u > 0.38) kissU = (u - 0.38) / 0.62;
      } else {                    // double biceps, sunglasses drop
        const pu = S(t * 9);
        V[2] += pu * 0.18 * env; V[6] -= pu * 0.18 * env; V[9] += S(u * PI * 2) * 0.55 * env; V[12] += S(u * PI * 2) * 0.12 * env;
        V[11] -= A(pu) * 0.03 * env; mouth = 'open';
        if (u > 0.1 && u < 0.32) { starK = S((u - 0.1) / 0.22 * PI); starWhere = 1; }
        if (k > 0.3) V[15] = 1;
      }
      rig.arm('L', V[0], V[1], V[2], V[3]); rig.arm('R', V[4], V[5], V[6], V[7]);
      rig.head.rotation.set(V[8], V[9], V[10]); rig.spine.rotation.set(V[11], V[12], V[13]); rig.hips.rotation.y = V[14];
      rig.lids(V[16]); rig.brows(V[17], V[18]); rig.look(V[19], V[20]);
      shT = V[15]; bicT = V[21];
      if (mouth === 'open') rig.mouth('open', 0.35); else rig.mouth(mouth);
      // contrapposto + cocky weight shift
      const ws = S(t * 1.2);
      rig.hips.position.x += ws * 0.025; rig.hips.rotation.z = ws * 0.05; rig.spine.rotation.z += -ws * 0.05;
      rig.leg('L', 0.06, 0.13, 0.0); rig.leg('R', -0.03, 0.1, 0.05);
      rig.root.position.y = A(S(t * 2.4)) * 0.012;
      if (seg === 3) { rig.spine.scale.x = 1 + 0.1 * env; rig.spine.scale.z = 1 + 0.1 * env; }
    }
    // soften state switches with a quick squash
    if (mode !== 2 && tL >= 0 && tL < 0.2) { const q = 1 - tL / 0.2; rig.root.scale.set(1 + 0.1 * q, 1 - 0.14 * q, 1 + 0.1 * q); }

    // sunglasses: +1 pushed up into the hair, 0 worn, -1 slid down the nose
    shU += (shT - shU) * Math.min(1, dt * 14);
    const su = shU;
    if (su >= 0) { shades.position.set(0, 0, -0.045 * su); shades.rotation.x = -0.78 * su; }
    else { shades.position.set(0, 0.15 * su, -0.075 * su); shades.rotation.x = -0.32 * su; }
    rig.armR.el.scale.y = 1 + 0.6 * stretch; rig.armR.hand.scale.y = 1 / (1 + 0.6 * stretch);
    mYaw += (mYawT - mYaw) * Math.min(1, dt * 10); mirror.rotation.y = mYaw;
    bicK += (bicT - bicK) * Math.min(1, dt * 12);
    const bp = bicK * (1 + 0.12 * S(t * 9));
    bicL.scale.set(0.05 + 0.045 * bp, 0.05 + 0.07 * bp, 0.05 + 0.065 * bp); bicR.scale.copy(bicL.scale);
    hairG.rotation.set(hairW * 0.4, 0, hairW); hairG.scale.y = 1 + A(hairW) * 0.25;

    rig.tick(t, 3);
    if (wink) { rig.eyeR.lid.visible = true; rig.eyeR.lid.position.y = HR * 0.1 - HR * 0.62; }

    // ----- the ladies -----
    hide += ((mode === 1 ? 1 : 0) - hide) * Math.min(1, dt * 9);
    const slot = Math.floor(t / SEG), bt = t - slot * SEG, speaker = ((slot % 3) + 3) % 3;
    for (let i = 0; i < 3; i++) {
      const G = girls[i], ph = t + i * 1.9, hk = sm(hide);
      G.g.position.set(lerp(G.home[0], G.hideTo[0], hk), lerp(G.home[1], G.hideTo[1], hk), lerp(G.home[2], G.hideTo[2], hk));
      G.g.rotation.y = lerp(G.rotY, G.hideRot, hk);
      G.g.scale.set(GS, GS, GS);
      const B = G.body, H = G.head;
      B.position.set(0, 0, 0); B.rotation.set(G.sit ? 0.16 : 0, 0, 0); H.rotation.set(G.sit ? 0.25 : -0.22, 0, 0);
      const sd = i === 0 ? 1 : i === 2 ? -1 : 0;
      if (mode === 1) {            // EEK, a rat: hide behind Benjio and peek
        const tr = S(t * 50 + i) * 0.012;
        B.position.x = tr;
        if (G.sit) { girlArms(G, -2.75, -0.42, -2.75, 0.42); B.rotation.x = -0.28 * hk; H.rotation.x = 0.1; B.position.y = -0.02; }
        else { G.g.scale.y = GS * (1 - 0.14 * hk); B.rotation.z = -sd * 0.3 * hk; H.rotation.z = -sd * 0.2 * hk; H.rotation.x = 0.05; girlArms(G, -2.35, -0.45, -2.35, 0.45); }
      } else if (mode === 2) {     // he was chosen: jump and throw hearts
        const j = A(S(tL * 8 + i * 1.3));
        B.position.y = j * (G.sit ? 0.16 : 0.34); B.rotation.z = S(tL * 8 + i) * 0.15;
        const th = S(tL * 16 + i * 2);
        girlArms(G, -2.2 - th * 0.8, 0.35, -2.2 + th * 0.8, -0.35); H.rotation.x = -0.35;
      } else if (mode === 3) {     // dance along
        const s = S(t * 7.2 + i * 2.1);
        B.position.y = A(s) * 0.07; B.rotation.z = s * 0.14; B.rotation.y = s * 0.25;
        girlArms(G, s > 0 ? -2.9 : -0.9, 0.4, s > 0 ? -0.9 : -2.9, -0.4); H.rotation.z = -s * 0.15;
      } else {
        // sway + one of: sigh / clap / fan, rotating with his poses; everybody swoons at the kiss, claps at the flex
        B.rotation.z = S(ph * 2.1) * 0.07; B.position.y = A(S(ph * 2.1)) * 0.015;
        let beh = (seg + i) % 3;
        if (seg === 2 && u > 0.4) beh = 0; if (seg === 3) beh = i === 1 ? 2 : 1;
        if (beh === 0) {           // sigh, hands clasped at the cheek, melting
          girlArms(G, -2.25, -0.5, -2.15, 0.62); H.rotation.z = 0.28 + S(ph * 1.6) * 0.06; B.rotation.z += S(ph * 1.3) * 0.06;
          B.rotation.x += -0.12; B.position.y += -0.02 + S(ph * 1.6) * 0.012;
        } else if (beh === 1) {    // clap
          const cl = A(S(t * 13 + i));
          girlArms(G, -1.45, -0.28 - cl * 0.32, -1.45, 0.28 + cl * 0.32); B.position.y += (1 - cl) * 0.05; H.rotation.z = S(ph * 4) * 0.08;
        } else {                   // fan herself (so hot!)
          girlArms(G, -0.25, 0.5, -2.45, 0.25 + S(t * 24 + i) * 0.28); H.rotation.z = -0.15; H.rotation.x += -0.08; B.rotation.z += 0.05;
        }
        if (i === speaker && bt < 2.2) { B.position.y += A(S(bt * 9)) * 0.05 * (bt < 0.7 ? 1 : 0.3); }
      }
    }

    // ----- speech bubbles, in turn -----
    if (mode === 0) {
      const k = bt < 0.22 ? pop(bt / 0.22) : bt > 2.25 ? Math.max(0, 1 - (bt - 2.25) / 0.15) : 1 + S(bt * 6) * 0.015;
      const isMain = (slot % 2) === 0;
      for (let i = 0; i < 3; i++) {
        if (i !== speaker) { bub[i].visible = false; continue; }
        if (isMain) showBubble(i, i === 2 ? TEX.mainR : TEX.mainL, true, k, i === 2);
        else showBubble(i, TEX.v[(((slot - 1) / 2 | 0) % 4 + 4) % 4], false, k * 1.15, false);
      }
    } else if (mode === 2) {
      for (let i = 0; i < 3; i++) showBubble(i, TEX.sel[i], false, pop((tL - i * 0.12) / 0.2) * (1.15 + S(tL * 20 + i) * 0.06), false);
    } else if (mode === 1) {
      bub[0].visible = false; bub[2].visible = false;
      showBubble(1, TEX.rat, false, pop(tL / 0.2) * 1.1, false);
    } else { for (let i = 0; i < 3; i++) bub[i].visible = false; }

    // ----- hearts -----
    for (let i = 0; i < NH; i++) {
      const h = hearts[i], gi = i % 3, G = girls[gi], gp = G.g.position, hy = gp.y + (G.sit ? 0.62 : 0.86) * GS;
      if (mode === 1) { h.visible = false; continue; }
      h.visible = true;
      if (mode === 2) {           // thrown hearts: radial bursts
        const ph = ((tL * 1.5 + i * 0.29) % 1), d = HD[i];
        h.position.set(gp.x + d[0] * ph * 0.75, hy + d[1] * ph * 1.5 - ph * ph * 0.9, gp.z + d[2] * ph * 0.6);
        const sc = 0.36 * S(Math.min(1, ph * 1.15) * PI * 0.92 + 0.12); h.scale.set(sc, sc, 1); h.material.rotation = S(i * 3 + tL * 6) * 0.5;
      } else {                    // floating up
        const ph = ((t * 0.42 + i * 0.283) % 1);
        h.position.set(gp.x + S(t * 2.3 + i * 1.7) * 0.07 + (gi === 0 ? -0.1 : gi === 2 ? 0.1 : (i % 2 ? 0.3 : -0.3)), hy + 0.12 + ph * 0.62, gp.z + 0.12);
        const sc = (0.1 + 0.08 * ph) * Math.min(1, ph * 6) * Math.min(1, (1 - ph) * 5); h.scale.set(sc, sc, 1); h.material.rotation = S(t * 2 + i) * 0.3;
      }
    }
    // the blown kiss
    if (kissU >= 0 && kissU < 1) {
      kiss.visible = true;
      kiss.position.set(-0.18 - kissU * 0.25 + S(kissU * 9) * 0.05, 1.02 + kissU * 0.75, 0.62 + kissU * 0.42);
      const sc = (0.14 + 0.2 * kissU) * Math.min(1, (1 - kissU) * 5); kiss.scale.set(sc, sc, 1);
    } else kiss.visible = false;
    // "ting!" sparkle on the teeth / on the sunglasses
    if (starK > 0.02) {
      star.visible = true; star.material.rotation = t * 3;
      if (starWhere === 0) star.position.set(0.2, 0.93, 0.62); else star.position.set(0.17, 1.2, 0.55);
      const sc = 0.34 * starK; star.scale.set(sc, sc, 1);
    } else star.visible = false;
    beachBall.position.y = 0.15 + (mode === 2 ? A(S(tL * 7)) * 0.5 : mode === 3 ? A(S(t * 7.2)) * 0.12 : 0);
    beachBall.rotation.z = 0.4 + (mode >= 2 ? t * 3 : 0);
  }

  return { group: group, update: update, cheeseDecal: TOON.tex(256, 256, function(c){
    c.lineJoin = 'round'; heartPath(c, 128, 120, 88); c.fillStyle = '#ff3d9a'; c.fill(); c.lineWidth = 12; c.strokeStyle = '#1a1420'; c.stroke();
    c.fillStyle = '#fff'; c.font = '900 40px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeText('BENJIO', 128, 104); c.fillText('BENJIO', 128, 104);
    c.font = '900 22px "Arial Black", Impact, sans-serif'; c.strokeText('DER SCHÖNSTE', 128, 144); c.fillText('DER SCHÖNSTE', 128, 144);
  }), theme: { primary: '#ff3d9a', accent: '#14c4bc' } };
};
