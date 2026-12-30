// GLOBULUS — finance bro at the rave: Patagonia fleece vest, combat boots, 140 BPM techno stomp under his own disco ball.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.globulus = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, PI = Math.PI;
  const clamp = function(x, a, b){ return Math.max(a, Math.min(b, x)); };
  const sstep = function(a, b, x){ x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const win = function(x, a, b, e){ return sstep(a - e, a + e, x) * (1 - sstep(b - e, b + e, x)); };

  const group = new THREE.Group();
  const W = 1.14, H = 0.6, HR = 0.385, LEG = 0.56;
  const rig = TOON.mouse({ fur: 0xb9b1b3, belly: 0xf6ecdd, shirt: 0xbfe3ff, pants: 0xd8bd8a, shoe: 0x222228, torsoW: W, torsoH: H, headR: HR, legLen: LEG });
  group.add(rig.root);

  // ------------------------------------------------------------------ fleece vest
  const VA = 0.26 * W + 0.05, VB = 0.62 * H + 0.035, VC = 0.23 * W + 0.055, VY = 0.46 * H + 0.015;       // vest ellipsoid on rig.spine
  const fleeceTex = TOON.tex(256, 128, function(c, w, h){
    c.fillStyle = '#2f4378'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {                            // knitted fleece flecks
      c.fillStyle = i % 3 === 0 ? 'rgba(160,185,255,0.22)' : 'rgba(10,16,40,0.25)';
      c.fillRect((i * 73) % w, (i * 37 + (i % 7) * 11) % h, 7, 2);
    }
  });
  const fleeceM = TOON.mat(0xffffff, { map: fleeceTex });
  const trimM = TOON.mat(0x16203f), zipM = TOON.mat(0xe4e9f1), shirtM = TOON.mat(0xdff1ff);
  const vest = TOON.ball(fleeceM, rig.spine, [0, VY, 0], [VA, VB, VC]);
  // zip: half torus on the front meridian (child of the scaled ball, so it hugs the surface)
  const zip = TOON.mesh(new THREE.TorusGeometry(1.0, 0.04, 6, 22, PI * 0.8), zipM, vest, null, null, [0, -PI / 2, -PI / 2 + PI * 0.14]);
  zip.userData.outline = 0.45;
  // hem trim
  TOON.mesh(new THREE.TorusGeometry(0.835, 0.055, 6, 26), trimM, vest, [0, -0.55, 0], null, [PI / 2, 0, 0]).userData.outline = 0.6;
  // armhole trims (sleeveless!)
  [1, -1].forEach(function(s){
    const r = TOON.mesh(new THREE.TorusGeometry(0.086, 0.022, 6, 14), trimM, rig.chest, [s * (0.24 * W + 0.024), -0.015, 0], null, [0, PI / 2, 0]);
    r.rotation.set(0, PI / 2 + s * 0.0, s * -0.0); r.userData.outline = 0.6;
  });
  // place things on the vest surface
  function onVest(x, y, lift){
    const dy = y - VY, z = VC * Math.sqrt(Math.max(0.0001, 1 - (x / VA) * (x / VA) - (dy / VB) * (dy / VB)));
    let nx = x / (VA * VA), ny = dy / (VB * VB), nz = z / (VC * VC); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    return { pos: [x + nx * lift, y + ny * lift, z + nz * lift], rx: -Math.asin(ny), ry: Math.atan2(nx, nz) };
  }
  function stick(o, p){ o.position.set(p.pos[0], p.pos[1], p.pos[2]); o.rotation.order = 'YXZ'; o.rotation.set(p.rx, p.ry, 0); return o; }
  // the label: mountain skyline + "patagonia"
  const labelTex = TOON.tex(320, 200, function(c, w, h){
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.rect(8, 8, w - 16, h - 16); c.clip();
    const bands = ['#5b3fa8', '#3f6fd8', '#39a8e8', '#f08a2c', '#f6c23a'];
    bands.forEach(function(col, i){ c.fillStyle = col; c.fillRect(0, 8 + i * 24, w, 25); });
    c.fillStyle = '#14121a'; c.beginPath();
    c.moveTo(0, 130); c.lineTo(0, 96); c.lineTo(30, 78); c.lineTo(52, 92); c.lineTo(84, 52); c.lineTo(104, 74); c.lineTo(128, 30); c.lineTo(150, 22);
    c.lineTo(170, 62); c.lineTo(196, 44); c.lineTo(222, 82); c.lineTo(250, 66); c.lineTo(282, 96); c.lineTo(w, 84); c.lineTo(w, 130); c.closePath(); c.fill();
    c.fillRect(0, 124, w, h);
    c.restore();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 54px Georgia, "Times New Roman", serif'; c.fillText('patagonia', w / 2, 158, w - 30);
    c.strokeStyle = '#14121a'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  });
  stick(TOON.decal(labelTex, 0.25, 0.156, rig.spine), onVest(0.15, 0.43, 0.012));
  // chest pocket: zip line + pull tab under the label
  const pz = stick(TOON.capsule(0.012, 0.17, zipM, rig.spine, null, null), onVest(0.15, 0.3, 0.004)); pz.rotation.z = PI / 2; pz.userData.outline = 0.45;
  const pt = stick(TOON.box(0.026, 0.05, 0.014, trimM, rig.spine, null, null, 0.006), onVest(0.06, 0.28, 0.008)); pt.userData.outline = 0.45;
  // zip pull at the collar
  const zp = stick(TOON.box(0.034, 0.07, 0.016, zipM, rig.spine, null, null, 0.007), onVest(0, 0.5, 0.012)); zp.userData.outline = 0.5;
  // collars
  function collar(r0, r1, h, th, gap, mat, parent, y){
    const P = function(x, yy){ return new THREE.Vector2(x, yy); };
    const g = new THREE.LatheGeometry([P(r0 - th, 0), P(r0, 0), P(r1, h), P(r1 - th, h), P(r0 - th, 0)], 20, gap / 2, PI * 2 - gap);
    g.computeVertexNormals();
    return TOON.mesh(g, mat, parent, [0, y, 0]);
  }
  collar(0.275, 0.315, 0.1, 0.03, 0.95, fleeceM, rig.chest, -0.06);
  [1, -1].forEach(function(s){   // shirt collar points peeking out of the vest
    TOON.box(0.105, 0.03, 0.075, shirtM, rig.chest, [s * 0.08, -0.015, 0.25], [0.75, s * -0.25, s * -0.45], 0.012).userData.outline = 0.7;
  });

  // ------------------------------------------------------------------ combat boots (Springerstiefel)
  const leatherM = TOON.mat(0x3b3b48), tongueM = TOON.mat(0x5d5d6c), toeM = TOON.glossy(0x2a2a34, 260), soleM = TOON.mat(0x121216), weltM = TOON.mat(0xf4c81d), laceM = TOON.flat(0xf4c81d);
  const shaftGeo = new THREE.CylinderGeometry(0.128, 0.104, 0.25, 14), cuffGeo = new THREE.TorusGeometry(0.12, 0.032, 6, 14);
  function boot(leg){
    leg.foot.remove(leg.footMesh);
    const f = leg.foot, k = leg.knee;
    TOON.box(0.26, 0.075, 0.5, soleM, f, [0, 0.0275, 0.115], null, 0.022).userData.outline = 1.3;       // fat lug sole
    TOON.box(0.268, 0.02, 0.508, weltM, f, [0, 0.072, 0.115], null, 0.008).userData.noOutline = true;   // yellow welt stitching
    TOON.ball(leatherM, f, [0, 0.105, 0.175], [0.119, 0.078, 0.15]);                                  // forefoot
    TOON.ball(toeM, f, [0, 0.1, 0.28], [0.122, 0.078, 0.1]);                                          // shiny steel toe cap
    TOON.ball(leatherM, f, [0, 0.08, -0.005], [0.106, 0.09, 0.11]);                                   // heel / ankle
    TOON.mesh(shaftGeo, leatherM, k, [0, -0.085, 0]);                                                 // tall shaft, over the knee
    TOON.mesh(cuffGeo, tongueM, k, [0, 0.04, 0], null, [PI / 2, 0, 0]);
    TOON.ball(rig.mats.pants, k, [0, 0.035, 0], [0.112, 0.085, 0.112]).userData.noOutline = true;        // trouser knee tucked into the boot
    TOON.box(0.1, 0.25, 0.03, tongueM, k, [0, -0.085, 0.106], [-0.09, 0, 0], 0.012).userData.outline = 0.6;   // tongue
    [[k, 0.0, 0.14], [k, -0.055, 0.135], [k, -0.11, 0.13], [k, -0.165, 0.125]].forEach(function(l){
      const m = TOON.capsule(0.02, 0.11, laceM, l[0], [0, l[1], l[2]], [0, 0, PI / 2]); m.userData.noOutline = true;
    });
    TOON.mesh(cuffGeo, weltM, k, [0, 0.06, -0.13], [0.3, 0.45, 0.3], [0, PI / 2, 0]).userData.outline = 0.6;   // pull loop
  }
  boot(rig.legL); boot(rig.legR);

  // ------------------------------------------------------------------ tiny techno shades
  const shades = TOON.group(rig.head, [0, HR * 0.17, HR * 1.0]);
  const lensM = TOON.glossy(0x17131f, 180);
  [1, -1].forEach(function(s){
    const l = TOON.ball(lensM, shades, [s * HR * 0.345, 0, 0.0], [HR * 0.31, HR * 0.2, 0.03], [0, s * 0.28, 0]);
    const g = TOON.ball(TOON.flat(0x7df3ff), l, [-0.35, 0.3, 0.75], [0.3, 0.12, 0.2], [0, 0, 0.6]); g.userData.noOutline = true;
  });
  TOON.capsule(0.013, 0.06, lensM, shades, [0, 0.02, 0.012], [0, 0, PI / 2]);

  // ------------------------------------------------------------------ disco ball rig
  const PX = -0.74, PZ = -0.84, TOPY = 3.12, CORD = 0.52, BR = 0.33;
  const steelM = TOON.mat(0x3d4152);
  TOON.capsule(0.032, TOPY - 0.06, steelM, group, [PX, TOPY / 2, PZ]);
  TOON.mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.07, 14), steelM, group, [PX, 0.035, PZ]);
  const armG = TOON.group(group, [PX, TOPY, PZ], [0, -Math.atan2(-PZ, -PX), 0]);
  const armLen = Math.hypot(PX, PZ);
  TOON.capsule(0.03, armLen, steelM, armG, [armLen / 2, 0, 0], [0, 0, PI / 2]);
  TOON.capsule(0.022, 0.5, steelM, armG, [0.2, -0.2, 0], [0, 0, PI / 4]);
  const pend = TOON.group(group, [0, TOPY, 0]);
  TOON.capsule(0.012, CORD - BR, TOON.mat(0x20202a), pend, [0, -(CORD - BR) / 2, 0]).userData.outline = 0.5;
  const ballG = TOON.group(pend, [0, -CORD, 0]);
  const mirrorTex = TOON.tex(256, 128, function(c, w, h){
    const pal = ['#ffffff', '#eef4ff', '#c9d6ec', '#9fb0cf', '#7f90b4', '#ff8fee', '#86f4ff', '#ffffff', '#d7e2f5'];
    const nx = 16, ny = 8, tw = w / nx, th = h / ny;
    c.fillStyle = '#2b3350'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { c.fillStyle = pal[(x * 7 + y * 13 + ((x * y) % 5)) % pal.length]; c.fillRect(x * tw + 1.5, y * th + 1.5, tw - 3, th - 3); }
  });
  const mirrorM = TOON.glossy(0xd9e2f2, 220); mirrorM.map = mirrorTex; mirrorM.flatShading = true; mirrorM.emissive = new THREE.Color(0x1c2440);
  const ball = TOON.mesh(new THREE.SphereGeometry(1, 16, 9), mirrorM, ballG, null, BR); ball.userData.outline = 1.4;
  TOON.mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.07, 10), steelM, ballG, [0, BR, 0]);
  // glints
  const starTex = TOON.tex(64, 64, function(c){
    c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 7 : 29; c.lineTo(32 + C(a) * r, 32 + S(a) * r); }
    c.closePath(); c.stroke(); c.fill();
  });
  const stars = [];
  for (let i = 0; i < 4; i++) stars.push(TOON.sprite(starTex, 0.2, 0.2, ballG, [0, 0, 0]));
  // light beams + spots on the cheese
  const beamCols = [0xff2bd6, 0x1fe5ff, 0xfff23a, 0x7dff3a];
  const coneGeo = new THREE.ConeGeometry(1, 1, 14, 1, true); coneGeo.translate(0, -0.5, 0);
  const spotGeo = new THREE.CircleGeometry(1, 20);
  const beamRoot = TOON.group(group, [0, TOPY - CORD, 0]);
  const beams = beamCols.map(function(col){
    const bm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    const piv = TOON.group(beamRoot); piv.rotation.order = 'YXZ';
    const cone = new THREE.Mesh(coneGeo, bm); cone.userData.noOutline = true; cone.renderOrder = 3; piv.add(cone);
    const sm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false });
    const spot = new THREE.Mesh(spotGeo, sm); spot.rotation.x = -PI / 2; spot.userData.noOutline = true; spot.renderOrder = 1; group.add(spot);
    return { piv: piv, cone: cone, spot: spot, bm: bm, sm: sm, base: new THREE.Color(col) };
  });
  // stomp dust
  const puffs = [0, 1].map(function(){ const p = TOON.sprite(TOON.puffTex(), 0.3, 0.3, group, [0, 0.1, 0]); p.visible = false; return p; });

  TOON.outline(group);

  // ------------------------------------------------------------------ animation
  const BPM = 140;
  const _v = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
  let ballAng = 0, last = null, t0 = 0;

  // two-bone IK: put the ankle of a leg at (fx,fy,fz) in root space, sole flat. Hips must be unrotated.
  function plant(leg, fx, fy, fz, toe){
    const hp = rig.hips.position, s = leg.side;
    const dx = fx - (hp.x + s * 0.12 * W), dy = fy - (hp.y - 0.04), dz = fz - hp.z;
    const D = Math.hypot(dx, dy), o = Math.atan2(dx, -dy), L = LEG;
    const Lt = Math.min(L, Math.hypot(D, dz)), a = Math.acos(Lt / L), f = Math.atan2(dz, D) + a, k = 2 * a;
    leg.hip.rotation.set(-f, 0, o, 'ZXY'); leg.knee.rotation.set(k, 0, 0); leg.foot.rotation.set(f - k + (toe || 0), 0, -o);
  }
  const A4 = [[0, 0, 0, 0], [0, 0, 0, 0]];
  function addArm(i, w, r, f, b, tw){ const a = A4[i]; a[0] += w * r; a[1] += w * f; a[2] += w * b; a[3] += w * tw; }

  // the stiff Berlin two-step. bt = time in beats. amt scales the bounce.
  function dance(bt){
    const beat = Math.floor(bt), ph = bt - beat, xb = ((bt % 16) + 16) % 16, cyc = Math.floor(bt / 16);
    const hit = Math.pow(1 - ph, 3);
    const lift = ph < 0.72 ? S(ph / 0.72 * PI / 2) : C((ph - 0.72) / 0.28 * PI / 2);
    const sA = (beat & 1) ? 1 : -1;                         // side of the boot that just slammed down
    const legA = sA > 0 ? rig.legL : rig.legR, legB = sA > 0 ? rig.legR : rig.legL;
    const wBoth = win(xb, 8, 12, 0.2), wPoint = win(xb, 12, 14, 0.2), wSpin = win(xb, 14.05, 15.7, 0.2), wBasic = clamp(1 - wBoth - wPoint - wSpin, 0, 1);
    // body
    rig.hips.position.x = sA * 0.075 * C(PI * ph);
    rig.hips.position.y = LEG + 0.04 - 0.055 * hit;
    plant(legA, sA * 0.205, 0.01, 0.0, 0);
    plant(legB, -sA * 0.22, 0.01 + 0.25 * lift, 0.08 * lift, 0.3 * lift);
    rig.spine.rotation.x = 0.2 + 0.13 * hit - 0.22 * wPoint;
    rig.spine.rotation.z = -sA * 0.1 * C(PI * ph);
    rig.spine.rotation.y = sA * 0.16 * C(PI * ph) * (1 - wSpin);
    rig.head.rotation.x = 0.06 + 0.3 * hit - 0.42 * wPoint;
    rig.head.rotation.z = sA * 0.06 * C(PI * ph);
    rig.root.scale.set(1 + 0.025 * hit, 1 - 0.045 * hit, 1 + 0.025 * hit);
    rig.root.rotation.y = xb > 14 ? PI * 2 * sstep(14.1, 15.6, xb) : 0;
    // arms: P pumps, O is tucked. sides swap every 16 beats
    const pR = (cyc & 1) === 0;
    A4[0][0] = A4[0][1] = A4[0][2] = A4[0][3] = A4[1][0] = A4[1][1] = A4[1][2] = A4[1][3] = 0;
    addArm(0, wBasic, 0.35, 1.0 + 0.6 * (1 - hit), 2.05 - 1.35 * hit, 0); addArm(1, wBasic, 0.3, -0.25 + 0.45 * hit, 0.75 + 0.35 * hit, 0);
    addArm(0, wBoth, 0.3, 2.55 - 1.6 * hit, 1.35 - 1.0 * hit, 0);         addArm(1, wBoth, 0.3, 2.55 - 1.6 * hit, 1.35 - 1.0 * hit, 0);
    addArm(0, wPoint, 2.9, 0.15, 0.05 + 0.4 * hit, 0);                    addArm(1, wPoint, 0.8, -0.1, 1.7, -0.9);
    addArm(0, wSpin, 1.5, 0, 0.25, 0);                                    addArm(1, wSpin, 1.5, 0, 0.25, 0);
    rig.arm(pR ? 'R' : 'L', A4[0][0], A4[0][1], A4[0][2], A4[0][3]);
    rig.arm(pR ? 'L' : 'R', A4[1][0], A4[1][1], A4[1][2], A4[1][3]);
    // face: deadpan raver, yells when pointing at the ceiling
    if (wPoint > 0.5 || wSpin > 0.5) rig.mouth('open', 0.7 + 0.3 * hit); else rig.mouth(wBoth > 0.5 ? 'frown' : 'flat');
    rig.brows(-0.3 * (1 - wPoint), 0.02 + 0.05 * wPoint);   // kit sign: negative = angry V
    rig.earL.rotation.x = rig.earR.rotation.x = -0.25 * hit;
    return { hit: hit, ph: ph, sA: sA, wSpin: wSpin };
  }

  function update(t, state, dt){
    if (state !== last || t < t0) { last = state; t0 = t; }
    const tl = t - t0;
    dt = clamp(dt || 0, 0, 0.1);
    const bt = t * BPM / 60, bph = bt - Math.floor(bt), bhit = Math.pow(1 - bph, 3);
    rig.reset();
    shades.position.set(0, HR * 0.17, HR); shades.rotation.set(0, 0, 0);
    let spin = 1.3, beamSpeed = 0.9, beamOp = 0.15 + 0.1 * bhit, swing = S(t * 1.7) * 0.05, swingX = 0, pulse = 1 + 0.04 * bhit, tilt = 0.34, rainbow = 0;
    puffs[0].visible = puffs[1].visible = false;

    if (state === 'selected') {
      TOON.freakOut(rig, tl);
      rig.root.position.y *= 0.4;                                         // stay under the ball
      shades.position.y = 0.3 + Math.abs(S(tl * 13)) * 0.12; shades.position.z = 0.33; shades.rotation.set(-0.5, 0, S(tl * 20) * 0.35);
      spin = 26; beamSpeed = 9; beamOp = 0.5; swing = S(tl * 9) * 0.6; swingX = C(tl * 7.3) * 0.3; pulse = 1.15 + 0.15 * S(tl * 30); tilt = 0.34; rainbow = 1;
    } else if (state === 'sniffed') {
      // record scratch: frozen mid-stomp, one boot in the air, fist still up
      const k = sstep(0, 0.18, tl);
      dance(2.6);
      rig.root.rotation.y = 0;
      rig.root.scale.set(1 + 0.1 * (1 - k), 1 - 0.14 * (1 - k), 1 + 0.1 * (1 - k));
      rig.root.position.x = S(t * 55) * 0.012;
      rig.legL.hip.rotation.x += S(t * 38) * 0.05; rig.armR.sh.rotation.x += S(t * 47) * 0.04;
      rig.head.rotation.set(0.2, S(t * 0.9) * 0.05, 0);
      rig.spine.rotation.x = 0.02;
      rig.mouth('frown'); rig.brows(0.45, 0.09); rig.eyeScale(1.25); rig.look(S(t * 6) * 0.5, -0.75);
      rig.earL.rotation.z = -0.9; rig.earR.rotation.z = 0.9;
      shades.position.set(0, -0.085 - 0.01 * S(t * 50), 0.47); shades.rotation.set(0.35, 0, 0.12);   // slid down the nose
      spin = 0; beamSpeed = 0; beamOp = 0.12; swing = S(tl * 5) * 0.12 * Math.exp(-tl * 1.2); pulse = 1; tilt = 0.34;
    } else if (state === 'celebrate') {
      TOON.emote(rig, 'disco', t);
      rig.head.rotation.x += 0.22 * bhit;
      rig.spine.rotation.x += 0.1 * bhit;
      rig.mouth('smile');
      spin = 4; beamSpeed = 2.4; beamOp = 0.2 + 0.12 * bhit; tilt = 0.34;
    } else {
      const d = dance(bt);
      // boot slam dust
      if (d.ph < 0.55 && d.wSpin < 0.5) {
        const a = d.ph / 0.55;
        for (let i = 0; i < 2; i++) {
          const p = puffs[i], dir = i ? 1 : -1;
          p.visible = true; p.position.set(d.sA * 0.205 + dir * (0.19 + a * 0.2), 0.07 + a * 0.08, 0.16 + a * 0.06);
          p.scale.setScalar(0.12 + a * 0.2); p.material.opacity = 1 - a * a; p.material.rotation = dir * a * 1.2;
        }
      }
    }
    rig.tick(t, 3.3);

    // ---- disco ball
    ballAng += dt * spin;
    ball.rotation.y = ballAng;
    ballG.scale.setScalar(pulse);
    pend.rotation.set(swingX, 0, swing);
    _e.set(swingX, 0, swing); _v.set(0, -CORD, 0).applyEuler(_e);
    beamRoot.position.set(_v.x, TOPY + _v.y, _v.z);
    const oy = beamRoot.position.y;
    for (let i = 0; i < 4; i++) {
      const b = beams[i];
      const yaw = (state === 'sniffed' ? 0.6 : t * beamSpeed * (i % 2 ? -1 : 1)) + i * PI / 2 + 0.4;
      const th = tilt * (0.86 + 0.14 * S(t * 1.3 * (beamSpeed > 3 ? 6 : 1) + i * 1.9));
      b.piv.rotation.set(th, yaw, 0);
      const Lc = oy / C(th);
      b.cone.scale.set(0.13, Lc, 0.13);
      b.spot.position.set(beamRoot.position.x - S(th) * S(yaw) * Lc, 0.012 + i * 0.002, beamRoot.position.z - S(th) * C(yaw) * Lc);
      b.spot.scale.setScalar(0.165);
      if (rainbow) { _c.setHSL((t * 2.5 + i * 0.25) % 1, 1, 0.55); b.bm.color.copy(_c); b.sm.color.copy(_c); }
      else { b.bm.color.copy(b.base); b.sm.color.copy(b.base); }
      b.bm.opacity = beamOp; b.sm.opacity = Math.min(0.85, beamOp * 3.2);
    }
    for (let i = 0; i < 4; i++) {
      const st = stars[i], sp = state === 'sniffed' ? 0 : (rainbow ? 9 : 2.2);
      const a = i * 1.7 + 0.5, tw = Math.max(0, S(t * sp + i * 2.1));
      st.position.set(C(a + Math.floor(t * 0.7 + i) * 1.3) * BR * 0.95, S(i * 2.3 + Math.floor(t * 0.7 + i)) * BR * 0.6, S(a + Math.floor(t * 0.7 + i) * 1.3) * BR * 0.95 + 0.05);
      const sc = (state === 'sniffed' ? 0.1 : 0.1 + 0.22 * tw) * (rainbow ? 1.5 : 1);
      st.scale.set(sc, sc, 1); st.material.rotation = t * 1.5 + i;
    }
  }

  const cheeseDecal = TOON.tex(256, 256, function(c, w, h){
    c.translate(w / 2, h / 2); c.rotate(-0.1);
    c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 76px "Arial Black", Impact, system-ui, sans-serif';
    c.lineWidth = 16; c.strokeStyle = '#1a1420'; c.strokeText('140', 0, -52); c.fillStyle = '#ff2bd6'; c.fillText('140', 0, -52);
    c.strokeText('BPM', 0, 24); c.fillStyle = '#1fe5ff'; c.fillText('BPM', 0, 24);
    c.font = '900 30px "Arial Black", Impact, system-ui, sans-serif'; c.lineWidth = 9;
    c.strokeText('TECHNO', 0, 88); c.fillStyle = '#fff'; c.fillText('TECHNO', 0, 88);
  });

  update(0, 'idle', 0);
  return { group: group, update: update, cheeseDecal: cheeseDecal, theme: { primary: '#ff2bd6', accent: '#1fe5ff' } };
};
