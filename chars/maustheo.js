// MAUS THEO — very tall, very lanky, sitting on a sauna bench with the towel under his FEET
// (not under his bottom), both hands modestly in front, dying of embarrassment.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.maustheo = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, A = Math.abs, PI = Math.PI;
  const c01 = function(x){ return x < 0 ? 0 : x > 1 ? 1 : x; };
  const sm = function(x){ x = c01(x); return x * x * (3 - 2 * x); };
  const lerp = function(a, b, k){ return a + (b - a) * k; };
  const pop = function(x){ x = c01(x); return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };

  const group = new THREE.Group();

  // ---------- tiny geometry merge ----------
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function P(geo, pos, scale, rot){
    const sc = (scale === undefined || scale === null) ? [1, 1, 1] : (typeof scale === 'number' ? [scale, scale, scale] : scale);
    const r = rot || [0, 0, 0], ps = pos || [0, 0, 0];
    return [geo, new THREE.Matrix4().compose(_p.set(ps[0], ps[1], ps[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(sc[0], sc[1], sc[2]))];
  }
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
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
  const rb = function(w, h, d, r){ return TOON.rboxGeo(w, h, d, r === undefined ? 0.015 : r); };

  // ---------- sauna set ----------
  const SEAT = 0.60, STEP = 0.315, ZS = -0.42;
  const woodM = TOON.mat(0xf6cf90), woodDk = TOON.mat(0xc98b4a), towelM = TOON.mat(0x2f7bff), stripeM = TOON.mat(0xffffff);
  // seat slats
  (function(){
    const ps = [];
    [-0.72, -0.545, -0.37, -0.195].forEach(function(z){ ps.push(P(rb(1.7, 0.05, 0.155), [0, SEAT - 0.025, z])); });
    TOON.mesh(merge(ps), woodM, group);
    const ls = [];
    [-0.005, 0.2, 0.405].forEach(function(z){ ls.push(P(rb(1.31, 0.05, 0.185), [0.195, STEP - 0.025, z])); });
    TOON.mesh(merge(ls), woodM, group);
    const ws = [];
    [0.87, 1.08, 1.29, 1.5, 1.71].forEach(function(y){ ws.push(P(rb(1.7, 0.185, 0.04), [0, y, -0.8])); });
    TOON.mesh(merge(ws), woodM, group);
    TOON.mesh(merge([
      P(rb(0.07, 1.84, 0.07), [0.8, 0.92, -0.855]), P(rb(0.07, 1.84, 0.07), [-0.8, 0.92, -0.855]),
      P(rb(0.07, 0.55, 0.07), [0.8, 0.275, -0.16]), P(rb(0.07, 0.55, 0.07), [-0.8, 0.275, -0.16]),
      P(rb(0.06, 0.07, 0.66), [0.8, 0.515, -0.49]), P(rb(0.06, 0.07, 0.66), [-0.8, 0.515, -0.49]),
      P(rb(0.07, 0.265, 0.07), [0.8, 0.1325, 0.44]), P(rb(0.07, 0.265, 0.07), [-0.41, 0.1325, 0.44]),
      P(rb(0.06, 0.06, 0.58), [0.8, 0.235, 0.19]), P(rb(0.06, 0.06, 0.58), [-0.41, 0.235, 0.19])
    ]), woodDk, group);
  })();
  // the towel — under the FEET
  const towelG = TOON.group(group, [0, STEP, 0.215]);
  TOON.mesh(merge([P(rb(0.62, 0.04, 0.5, 0.018), [0, 0.02, 0]), P(rb(0.62, 0.17, 0.035, 0.015), [0, -0.05, 0.262])]), towelM, towelG);
  TOON.mesh(merge([
    P(rb(0.628, 0.046, 0.06, 0.012), [0, 0.02, 0.14]), P(rb(0.628, 0.046, 0.06, 0.012), [0, 0.02, -0.17]), P(rb(0.628, 0.046, 0.025, 0.01), [0, 0.02, 0.06]), P(rb(0.628, 0.046, 0.025, 0.01), [0, 0.02, -0.09]),
    P(rb(0.628, 0.05, 0.043, 0.012), [0, -0.075, 0.262]), P(rb(0.628, 0.022, 0.05, 0.008), [0, -0.135, 0.262])
  ]), stripeM, towelG);
  // sauna stove with stones
  const STV = [-0.72, 0, 0.3];
  TOON.mesh(merge([P(rb(0.36, 0.44, 0.36, 0.03), [0, 0.22, 0]), P(rb(0.41, 0.05, 0.41, 0.02), [0, 0.455, 0])]), TOON.mat(0x4b4d5c), group, STV);
  (function(){
    const st = [];
    [[-0.09, 0.5, -0.08, 0.085], [0.08, 0.5, -0.07, 0.08], [0, 0.51, 0.07, 0.09], [-0.1, 0.5, 0.09, 0.065], [0.11, 0.5, 0.08, 0.07], [0, 0.57, -0.02, 0.075], [0.07, 0.56, 0.03, 0.06]].forEach(function(s){ st.push(P(SL, [s[0], s[1], s[2]], [s[3], s[3] * 0.75, s[3]])); });
    TOON.mesh(merge(st), TOON.mat(0x9a9aa6), group, STV);
    TOON.decal(TOON.tex(128, 128, function(c){
      c.fillStyle = '#23232b'; c.fillRect(8, 8, 112, 112);
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ff7a1a' : '#ffb01a'; c.fillRect(18, 18 + i * 20, 92, 11); }
    }), 0.26, 0.26, group, [STV[0], 0.2, STV[2] + 0.183]);
  })();
  // bucket + ladle
  const BKT = [-0.6, SEAT, -0.42];
  TOON.mesh(new THREE.CylinderGeometry(0.135, 0.105, 0.2, 14), woodM, group, [BKT[0], BKT[1] + 0.1, BKT[2]]);
  TOON.mesh(merge([P(new THREE.TorusGeometry(0.115, 0.014, 5, 16), [0, 0.05, 0], null, [PI / 2, 0, 0]), P(new THREE.TorusGeometry(0.131, 0.014, 5, 16), [0, 0.16, 0], null, [PI / 2, 0, 0]),
    P(new THREE.TorusGeometry(0.13, 0.011, 5, 12, PI), [0, 0.2, 0], null, [0.5, 0, 0])]), TOON.mat(0x6b5a4a), group, BKT);
  const water = TOON.mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.01, 14), TOON.flat(0x58c6ff), group, [BKT[0], BKT[1] + 0.185, BKT[2]]); water.userData.noOutline = true;
  const ladle = TOON.group(group);
  TOON.mesh(merge([stick([0, 0, 0], [0, 0.4, 0], 0.016), P(new THREE.CylinderGeometry(0.06, 0.045, 0.06, 10), [0, 0, 0.03], null, [0, 0, 0])]), woodDk, ladle);
  // sand timer (on the wall)
  const timerG = TOON.group(group, [-0.7, 1.36, -0.75]);
  TOON.mesh(merge([P(rb(0.2, 0.035, 0.1), [0, 0.15, 0]), P(rb(0.2, 0.035, 0.1), [0, -0.15, 0]), stick([0.08, -0.15, 0], [0.08, 0.15, 0], 0.012), stick([-0.08, -0.15, 0], [-0.08, 0.15, 0], 0.012)]), woodDk, timerG);
  const cone = new THREE.ConeGeometry(0.06, 0.135, 12);
  TOON.mesh(cone, TOON.glossy(0xd9f6ff, 120), timerG, [0, 0.066, 0], null, [PI, 0, 0]);
  TOON.mesh(cone, TOON.mat(0xffa51a), timerG, [0, -0.066, 0]);
  // thermometer (on the wall)
  TOON.mesh(rb(0.15, 0.46, 0.03, 0.02), TOON.mat(0xfff6e3), group, [-0.44, 1.4, -0.765]);
  TOON.decal(TOON.tex(96, 288, function(c){
    c.strokeStyle = '#1a1420'; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(58, 40 + i * 24); c.lineTo(i % 2 ? 72 : 82, 40 + i * 24); c.stroke(); }
    c.fillStyle = '#fff'; c.fillRect(34, 22, 18, 210); c.strokeRect(34, 22, 18, 210);
    c.fillStyle = '#ff2a2a'; c.fillRect(37, 42, 12, 200); c.beginPath(); c.arc(43, 248, 22, 0, PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#ff2a2a'; c.font = '900 26px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.fillText('110°', 50, 20);
  }), 0.14, 0.42, group, [-0.44, 1.4, -0.747]);
  // house rule sign
  TOON.mesh(rb(0.52, 0.34, 0.03, 0.02), TOON.mat(0xffffff), group, [0.56, 1.5, -0.765], [0, 0, -0.06]);
  TOON.decal(TOON.tex(384, 248, function(c, w, h){
    c.strokeStyle = '#e0202a'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = '#1a1420'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 50px "Arial Black", Impact, sans-serif'; c.fillText('HANDTUCH', w / 2, 58);
    c.fillStyle = '#e0202a'; c.font = '900 58px "Arial Black", Impact, sans-serif'; c.fillText('UNTER DEN', w / 2, 122);
    c.font = '900 76px "Arial Black", Impact, sans-serif'; c.fillText('PO!', w / 2, 192);
  }), 0.5, 0.323, group, [0.56, 1.5, -0.747], [0, 0, -0.06]);

  // ---------- Theo ----------
  const HR = 0.3;
  const rig = TOON.mouse({ fur: 0x9aa3b5, belly: 0xf3ecdf, lanky: true, legLen: 0.95, armLen: 1.45, torsoH: 0.8, torsoW: 0.72, headR: HR, earR: 0.17, tailLen: 0.75 });
  group.add(rig.root);
  // blush circles
  const blush = TOON.mesh(merge([P(SL, [0.215, -0.035, 0.205], [0.078, 0.058, 0.02], [0, 0.72, 0]), P(SL, [-0.215, -0.035, 0.205], [0.078, 0.058, 0.02], [0, -0.72, 0])]), TOON.flat(0xff5f86), rig.head);
  blush.userData.noOutline = true;
  // felt sauna hat
  const hat = TOON.group(rig.head, [0, 0.13, -0.01], [-0.12, 0, 0]);
  TOON.mesh(merge([
    P(SPH, [0, 0.03, 0], [0.245, 0.24, 0.235]), P(new THREE.TorusGeometry(0.245, 0.04, 7, 18), [0, 0.02, 0], null, [PI / 2, 0, 0]),
    P(new THREE.ConeGeometry(0.07, 0.16, 10), [0, 0.3, 0]), P(SL, [0, 0.385, 0], 0.03)
  ]), TOON.mat(0xf7efdd), hat);
  TOON.decal(TOON.tex(128, 48, function(c){ c.fillStyle = '#2f7bff'; c.font = '900 36px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SAUNA', 64, 26); }), 0.22, 0.082, hat, [0, 0.14, 0.232], [-0.28, 0, 0]);
  // the towel as a wrap (only once he is up and dancing)
  const wrap = TOON.group(rig.hips, [0, -0.04, 0]);
  TOON.mesh(new THREE.CylinderGeometry(0.215, 0.245, 0.3, 16), towelM, wrap);
  TOON.mesh(merge([P(new THREE.CylinderGeometry(0.243, 0.248, 0.05, 16), [0, -0.1, 0]), P(SL, [0.13, 0.13, 0.17], [0.06, 0.05, 0.04])]), stripeM, wrap);
  wrap.visible = false;

  // ---------- sprites ----------
  const dropTex = TOON.tex(64, 96, function(c){
    c.beginPath(); c.moveTo(32, 6); c.bezierCurveTo(32, 30, 58, 46, 58, 66); c.arc(32, 66, 26, 0, PI, false); c.bezierCurveTo(6, 46, 32, 30, 32, 6); c.closePath();
    c.fillStyle = '#6fd0ff'; c.fill(); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#1a1420'; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(22, 62, 6, 10, 0.3, 0, PI * 2); c.fill();
  });
  const ND = 10, drops = [];
  for (let i = 0; i < ND; i++) { const d = TOON.sprite(dropTex, 0.1, 0.15, group, [0, -5, 0]); d.visible = false; drops.push(d); }
  const NP = 14, puffs = [];
  for (let i = 0; i < NP; i++) { const p = TOON.sprite(TOON.puffTex(), 0.3, 0.3, group, [0, -5, 0]); p.visible = false; puffs.push(p); }
  const zisch = TOON.sprite(TOON.bubbleTex('ZISCH!', { color: '#2f7bff' }), 0.8, 0.4, group, [0, -5, 0]); zisch.visible = false; zisch.renderOrder = 5;
  const splash = TOON.sprite(dropTex, 0.1, 0.15, group, [0, -5, 0]); splash.visible = false;

  TOON.outline(group);

  // ---------- poses ----------
  let prev = null, tEnter = 0, towelFly = 0, lastBurst = -99;
  const hp = new THREE.Vector3();
  const DART = [-1, 1, -1, 0.15, 1, -0.4, 0.9, -1];
  function gaze(t, speed){
    const x = t * speed, i = Math.floor(x), f = x - i;
    const a = DART[((i % 8) + 8) % 8], b = DART[(((i + 1) % 8) + 8) % 8];
    return lerp(a, b, sm((f - 0.78) / 0.22));
  }
  // sit on the bare bench, knees together, toes in, hands in front. tight 0..1 = clench even more
  function sit(t, tight, kneeJit){
    rig.hips.position.set(0, SEAT + 0.13, ZS);
    for (let s = -1; s <= 1; s += 2) {
      const l = s > 0 ? rig.legL : rig.legR, f = 1.99 + tight * 0.05, kn = 1.89 + tight * 0.03;
      l.hip.rotation.set(-f, -s * (0.1 + S(t * 31 + s) * kneeJit), 0, 'YXZ');
      l.knee.rotation.set(kn, 0, s * 0.27);
      l.foot.rotation.set(f - kn, -s * 0.38, -s * 0.27);
    }
    rig.spine.rotation.x = 0.3 + tight * 0.16; rig.chest.rotation.x = 0.22 + tight * 0.1;
    rig.neck.rotation.x = -0.1; rig.head.rotation.x = -0.3 - tight * 0.1;
    rig.armL.sh.position.y = rig.armR.sh.position.y = 0.035 + tight * 0.03;   // hunched shoulders
  }
  function cover(tight, wob){
    rig.arm('L', 0.357 - tight * 0.06, 0.4 + wob, 1.12 + tight * 0.1, -1.12);
    rig.arm('R', 0.357 - tight * 0.06, 0.36 - wob, 1.12 + tight * 0.1, -1.12);
  }

  function update(t, state, dt){
    dt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    if (state !== prev) { prev = state; tEnter = t; }
    const tL = t - tEnter;
    rig.reset();
    rig.armL.sh.position.y = rig.armR.sh.position.y = -0.02;
    let sweat = 4, sweatSpeed = 1, mode = 0, burstAge = 99, pourK = 0, tip = 0, blushK = 1, seated = true, steamBoost = 0;
    const a = ((t % 8) + 8) % 8;

    if (state === 'selected') {
      mode = 2; seated = false;
      TOON.freakOut(rig, tL);
      rig.root.position.y = rig.root.position.y * 0.35 + STEP + 0.02; rig.root.position.z = 0.16;
      rig.arm('L', 0.05, 0.32, 0.44, -1.57); rig.arm('R', 0.05, 0.28, 0.44, -1.57);   // still covering with BOTH hands, mid-air
      rig.spine.rotation.x = 0.12; rig.head.rotation.x = -0.4; rig.brows(0.3, 0.1);
      sweat = 10; sweatSpeed = 1.8; blushK = 1.35; steamBoost = 1; burstAge = (tL % 0.9);
    } else if (state === 'celebrate') {
      mode = 3; seated = false;
      TOON.emote(rig, 'orange', t);
      rig.root.position.y += STEP; rig.root.position.z = 0.16;
      rig.brows(0.15, 0.05); sweat = 3; blushK = 1.1;
    } else if (state === 'sniffed') {
      mode = 1;
      TOON.nervous(rig, t);                                   // tremble, ears flat, frown
      sit(t, 1, 0.05); cover(1, 0);
      rig.eyeScale(1.3); rig.look(S(t * 9) * 0.2, -0.75); rig.brows(0.6, 0.09);
      rig.head.rotation.z = S(t * 47) * 0.02; rig.mouth('frown');
      sweat = 10; sweatSpeed = 2; blushK = 1.4;
    } else {
      // ----- idle: sit, cover, sweat, glance around -----
      const gz = gaze(t, 1.5);
      sit(t, 0, 0.012); cover(0, S(t * 2.3) * 0.02);
      rig.look(gz * 0.95, -0.1); rig.head.rotation.y = gz * 0.34; rig.head.rotation.z = S(t * 1.1) * 0.05;
      rig.brows(0.42, 0.05 + A(gz) * 0.02); rig.mouth('flat');
      rig.spine.rotation.z = S(t * 0.9) * 0.03; rig.spine.rotation.y = gz * 0.06;
      // Aufguss every 8 s: ladle lifts at 6.1, pours at 7.0, HISS at 7.25
      if (a > 6.1 && a < 7.9) { pourK = sm((a - 6.1) / 0.75) * (1 - sm((a - 7.45) / 0.45)); tip = sm((a - 6.9) / 0.2) * (1 - sm((a - 7.4) / 0.15)); }
      burstAge = a >= 7.25 ? a - 7.25 : a + 0.75;
      if (burstAge < 1.0) {      // flinch at the hiss: scrunch up, eyes shut tight
        const fl = sm(burstAge / 0.08) * (1 - sm((burstAge - 0.45) / 0.5));
        sit(t, fl * 0.9, 0.03); cover(fl * 0.9, 0);
        rig.lids(fl * 0.9); rig.mouth('frown'); rig.head.rotation.y *= (1 - fl); rig.head.rotation.x += 0.15 * fl;
        rig.root.position.y = S(c01(burstAge / 0.25) * PI) * 0.06;
        sweat = 8; sweatSpeed = 1.6;
      }
      // brow wipe at 2.4 .. 4.3: one hand sneaks away, relief, then PANIC and back
      if (a > 2.4 && a < 4.4) {
        const up = sm((a - 2.4) / 0.3) * (1 - sm((a - 3.72) / 0.1)), w = S((a - 2.7) * 9);
        const R = rig.armR;
        // blend right arm from cover to forehead
        rig.arm('R', lerp(0.357, 1.25 + w * 0.08, up), lerp(0.36, 1.35, up), lerp(1.12, 2.05 + w * 0.12, up), lerp(-1.12, 0.55, up));
        R.hand.rotation.z = 0.5 * up;
        rig.arm('L', 0.2, 0.42, 1.3, -1.12);                 // the other hand has to do the job alone
        if (a < 3.5) { rig.lids(0.9 * up); rig.mouth('o'); rig.head.rotation.y = 0; rig.head.rotation.x = -0.45; rig.head.rotation.z = -0.1 * up; rig.brows(0.2, 0.06); }
        else if (a < 3.95) { rig.eyeScale(1.35); rig.look(0, -0.5); rig.brows(0.6, 0.1); rig.mouth('open', 0.5); rig.head.rotation.y = 0; }
        if (a > 3.72 && a < 4.2) { const sl = S(c01((a - 3.72) / 0.4) * PI); sit(t, sl * 0.8, 0.03); rig.arm('L', 0.2, 0.42, 1.3, -1.12); blushK = 1 + sl * 0.4; sweat = 8; }
      }
    }
    // squash to soften state switches
    if (mode !== 2 && tL >= 0 && tL < 0.2) { const q = 1 - tL / 0.2; rig.root.scale.set(1 + 0.08 * q, 1 - 0.12 * q, 1 + 0.08 * q); }
    blush.scale.setScalar(blushK * (1 + S(t * 3) * 0.04));
    wrap.visible = mode === 3;

    rig.tick(t, 7);
    if (seated) { rig.tail[0].rotation.z += 1.25; rig.tail[0].rotation.x += 0.5; }

    // ----- towel: under his feet / whipping through the air / wrapped around him -----
    towelFly += ((mode === 2 ? 1 : 0) - towelFly) * Math.min(1, dt * 10);
    towelG.visible = mode !== 3;
    if (towelFly > 0.01) {
      const k = towelFly, w = tL * 8;
      towelG.position.set(lerp(0, C(w) * 0.72, k), lerp(STEP, 1.5 + S(tL * 5.3) * 0.5, k), lerp(0.215, 0.16 + S(w) * 0.72, k));
      towelG.rotation.set(k * (1.2 + S(tL * 19) * 0.7), -w * k + PI / 2 * k, k * S(tL * 13) * 0.6);
      towelG.scale.set(1, 1, 1 + 0.25 * k * S(tL * 23));
    } else { towelG.position.set(0, STEP, 0.215); towelG.rotation.set(0, 0, 0); towelG.scale.set(1, 1, 1); }

    // ----- ladle / Aufguss -----
    const lk = pourK;
    ladle.position.set(lerp(BKT[0] + 0.03, STV[0] - 0.02, lk), lerp(BKT[1] + 0.07, 0.86, lk) + S(lk * PI) * 0.25, lerp(BKT[2], STV[2] - 0.06, lk));
    ladle.rotation.set(lerp(-0.45, 0.2, lk) + tip * 1.5, 0, lerp(-0.3, 0, lk));
    timerG.rotation.z = Math.floor((t + 0.75) / 8) * PI + sm(burstAge / 0.5) * PI;
    if (tip > 0.3 && mode === 0) { splash.visible = true; const f = (t * 3) % 1; splash.position.set(STV[0], 0.82 - f * 0.22, STV[2] + 0.06); splash.scale.set(0.08, 0.12, 1); }
    else splash.visible = false;

    // ----- steam -----
    for (let i = 0; i < NP; i++) {
      const p = puffs[i];
      if (i < 5) {               // lazy steam from the stones (+ two wisps behind the bench)
        const onStove = i < 3, ph = ((t * (onStove ? 0.36 : 0.27) + i * 0.37) % 1);
        const bx = onStove ? STV[0] : (i === 3 ? 0.6 : -0.15), bz = onStove ? STV[2] : -0.62, by = onStove ? 0.62 : 1.9;
        p.visible = true;
        p.position.set(bx + S(t * 1.3 + i * 2) * 0.07 + (onStove ? 0 : S(i) * 0.1), by + ph * (onStove ? 1.5 : 0.9), bz);
        const sc = (0.16 + ph * 0.4) * (1 + steamBoost * 0.5) * Math.min(1, ph * 7) * Math.min(1, (1 - ph) * 4); p.scale.set(sc, sc, 1);
        p.material.opacity = 1; p.material.rotation = S(t + i) * 0.4;
      } else {                   // the hiss burst
        const j = i - 5, age = burstAge - j * 0.03;
        if (mode === 1 || mode === 3 || age < 0 || age > 1.3) { p.visible = false; continue; }
        const k = age / 1.3, an = j * 0.75 + 0.3, e = 1 - Math.pow(1 - k, 2.2);
        p.visible = true;
        p.position.set(STV[0] + (C(an) * 0.6 - 0.3) * e * (0.25 + (j % 3) * 0.12), 0.62 + e * (0.75 + (j % 4) * 0.28), STV[2] + S(an) * e * 0.22 + 0.05);
        const sc = (0.2 + e * 0.42) * (1 + steamBoost * 0.3) * Math.min(1, k * 12) * Math.min(1, (1 - k) * 3.5); p.scale.set(sc, sc, 1);
        p.material.opacity = 1; p.material.rotation = j + age;
      }
    }
    if ((mode === 0 || mode === 2) && burstAge < 0.95) {
      const k = pop(burstAge / 0.16) * (burstAge > 0.8 ? 1 - (burstAge - 0.8) / 0.15 : 1) * (1 + S(t * 40) * 0.03);
      zisch.visible = true; zisch.scale.set(0.74 * k, 0.37 * k, 1);
      zisch.position.set(STV[0] + 0.1 + 0.185 * k * 0.74, 0.95 + 0.185 * k, STV[2] + 0.5);
    } else zisch.visible = false;

    // ----- sweat drops flying off his head -----
    group.updateWorldMatrix(true, true);
    rig.head.getWorldPosition(hp); group.worldToLocal(hp);
    for (let i = 0; i < ND; i++) {
      const d = drops[i];
      if (i >= sweat) { d.visible = false; continue; }
      const ph = ((t * 1.15 * sweatSpeed + i * 0.317) % 1), sd = i % 2 ? 1 : -1, sp = 0.32 + (i % 3) * 0.13;
      d.visible = true;
      d.position.set(hp.x + sd * (0.24 + ph * sp), hp.y + 0.12 + (i % 4) * 0.05 + ph * 0.5 - ph * ph * 0.85, hp.z + 0.16);
      const sc = 0.1 * (1 + (i % 3) * 0.2) * Math.min(1, ph * 10) * (1 - ph * ph * 0.7);
      d.scale.set(sc, sc * 1.5, 1); d.material.rotation = -sd * (1.1 - ph * 1.6);
    }
  }

  return { group: group, update: update, cheeseDecal: TOON.tex(256, 256, function(c){
    c.fillStyle = '#f6cf90'; c.strokeStyle = '#1a1420'; c.lineWidth = 10; c.lineJoin = 'round';
    c.beginPath(); c.rect(28, 60, 200, 136); c.fill(); c.stroke();
    c.lineWidth = 5; [94, 128, 162].forEach(function(y){ c.beginPath(); c.moveTo(28, y); c.lineTo(228, y); c.stroke(); });
    c.fillStyle = '#e0202a'; c.font = '900 50px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9; c.strokeStyle = '#fff';
    c.strokeText('SAUNA', 128, 110); c.fillText('SAUNA', 128, 110);
    c.fillStyle = '#2f7bff'; c.font = '900 38px "Arial Black", Impact, sans-serif'; c.strokeText('110°C', 128, 160); c.fillText('110°C', 128, 160);
  }), theme: { primary: '#e0a55a', accent: '#2f7bff' } };
};
