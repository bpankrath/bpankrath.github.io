// Mausblair — lies in the RELAXO pose on his cheese, scrolls Instagram Reels, drags on his IQOS,
// and lazily strokes his own thigh in between.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.mausblair = function(THREE, TOON){
  'use strict';
  const S = Math.sin, PI = Math.PI;
  const clamp = function(x, a, b){ return x < a ? a : (x > b ? b : x); };
  const sm = function(a, b, x){ x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const lerp = function(a, b, k){ return a + (b - a) * k; };

  const LEG = 0.56, ARMK = 1.12, TW = 1.42, TH = 0.56, HR = 0.4;
  const PSI = -0.14;              // yaw of the reclined body (feet towards front-left, head back-right)
  const LEAN = 1.02;              // how far the hips are tipped back
  const FLAT = PI / 2 - LEAN;     // leg 'forward' value that lays a leg flat on the cheese
  const REC = [0.05, 0, 0.08], STAND = [0, 0, 0.35];

  const group = new THREE.Group();
  const rig = TOON.mouse({ fur: 0x8f9cbb, belly: 0xfff0dc, pants: 0x4b4f66, legLen: LEG, armLen: ARMK, torsoW: TW, torsoH: TH, headR: HR, tailLen: 0.9 });
  group.add(rig.root);

  rig.armL.sh.position.x = 0.42; rig.armR.sh.position.x = -0.42;   // shoulders outside the fat
  // ----- the Relaxo belly -----
  const belly = TOON.ball(rig.mats.belly, rig.spine, [0, TH * 0.34, 0.15], [0.33, 0.31, 0.3]);
  const navel = TOON.ball(TOON.flat(TOON.INK), belly, [0, -0.12, 0.985], [0.05, 0.07, 0.03]); navel.userData.noOutline = true;
  // chubby cheeks
  [-1, 1].forEach(function(s){ const c = TOON.ball(rig.mats.fur, rig.head, [s * HR * 0.62, -HR * 0.34, HR * 0.42], [HR * 0.36, HR * 0.3, HR * 0.34]); c.userData.noOutline = true; });

  // ----- bed: cushions (static, in the reclined frame) -----
  const bed = TOON.group(group, REC, [0, PSI, 0]);
  const pinkM = TOON.mat(0xff4f9a), orangeM = TOON.mat(0xff9a3c);
  TOON.ball(pinkM, bed, [0, 0.3, -0.56], [0.56, 0.3, 0.36], [-0.55, 0, 0]);
  TOON.ball(orangeM, bed, [0.02, 0.62, -0.84], [0.36, 0.2, 0.24], [-0.9, 0, 0.1]);
  // IQOS pocket charger lying on the cheese
  const chargerTex = TOON.tex(128, 64, function(c, w, h){
    c.clearRect(0, 0, w, h); c.fillStyle = '#1a1420'; c.font = '900 44px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('IQOS', w / 2, h / 2 + 2);
  });
  const charger = TOON.group(group, [0.12, 0.045, 1.0], [0, 0.25, 0]);
  TOON.box(0.3, 0.09, 0.17, TOON.glossy(0xf4f1ea, 90), charger, [0, 0, 0], null, 0.04);
  TOON.decal(chargerTex, 0.2, 0.1, charger, [0, 0.047, 0], [-PI / 2, 0, 0]);
  const cled = TOON.ball(TOON.flat(0x5dffb0), charger, [0.115, 0.046, 0], [0.014, 0.006, 0.014]); cled.userData.noOutline = true;

  // ----- phone with a scrolling reels feed -----
  const NREEL = 4;
  const reelTex = TOON.tex(128, 256 * NREEL, function(c, w, h){
    const cols = [['#ff3f8e', '#ffb13d'], ['#2f6bff', '#7df0ff'], ['#8a3ffc', '#ff6ad5'], ['#12b886', '#e6ff5a']];
    for (let i = 0; i < NREEL; i++) {
      const y = i * 256;
      const g = c.createLinearGradient(0, y, w, y + 256); g.addColorStop(0, cols[i][0]); g.addColorStop(1, cols[i][1]);
      c.fillStyle = g; c.fillRect(0, y, w, 256);
      c.save(); c.translate(52, y + 128); c.lineJoin = 'round'; c.lineCap = 'round';
      if (i === 0) {            // cat
        c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(-34, -18); c.lineTo(-30, -52); c.lineTo(-8, -32); c.lineTo(8, -32); c.lineTo(30, -52); c.lineTo(34, -18); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.arc(0, 0, 36, 0, PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#1a1420'; c.beginPath(); c.arc(-14, -6, 6, 0, PI * 2); c.arc(14, -6, 6, 0, PI * 2); c.fill();
        c.beginPath(); c.arc(0, 8, 12, 0.15, PI - 0.15); c.stroke();
      } else if (i === 1) {     // dancing guy
        c.strokeStyle = '#fff'; c.lineWidth = 12; c.fillStyle = '#fff';
        c.beginPath(); c.arc(0, -44, 16, 0, PI * 2); c.fill();
        c.beginPath(); c.moveTo(0, -26); c.lineTo(-4, 22); c.moveTo(-2, -12); c.lineTo(-38, -40); c.moveTo(-2, -12); c.lineTo(34, 6);
        c.moveTo(-4, 22); c.lineTo(-30, 62); c.moveTo(-4, 22); c.lineTo(26, 58); c.stroke();
      } else if (i === 2) {     // cheese
        c.fillStyle = '#ffd43b'; c.strokeStyle = '#1a1420'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(-42, 30); c.lineTo(40, -34); c.lineTo(40, 30); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#f08c00'; c.beginPath(); c.arc(18, 8, 9, 0, PI * 2); c.arc(-8, 18, 6, 0, PI * 2); c.arc(28, -12, 5, 0, PI * 2); c.fill();
      } else {                  // LOL
        c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 8; c.font = '900 50px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.rotate(-0.2); c.strokeText('LOL', 0, 0); c.fillText('LOL', 0, 0);
      }
      c.restore();
      // reel UI
      c.fillStyle = '#fff'; c.font = '900 20px "Arial Black", Impact, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('Reels', 8, y + 26);
      const hx = 108, hy = y + 122;        // heart
      c.fillStyle = i % 2 === 0 ? '#ff1744' : '#fff'; c.beginPath(); c.moveTo(hx, hy + 12); c.bezierCurveTo(hx - 22, hy - 4, hx - 10, hy - 18, hx, hy - 6); c.bezierCurveTo(hx + 10, hy - 18, hx + 22, hy - 4, hx, hy + 12); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(108, y + 160, 10, 0, PI * 2); c.fill();          // comment
      c.beginPath(); c.moveTo(100, y + 164); c.lineTo(98, y + 176); c.lineTo(110, y + 168); c.fill();
      c.beginPath(); c.moveTo(96, y + 190); c.lineTo(120, y + 186); c.lineTo(106, y + 208); c.lineTo(105, y + 197); c.closePath(); c.fill();   // share
      c.beginPath(); c.arc(18, y + 222, 10, 0, PI * 2); c.fill();                                   // avatar + name
      c.fillRect(34, y + 216, 46, 7); c.globalAlpha = 0.7; c.fillRect(34, y + 228, 30, 5); c.globalAlpha = 1;
      c.fillStyle = 'rgba(26,20,32,0.55)'; c.fillRect(0, y + 248, w, 8); c.fillStyle = '#fff'; c.fillRect(0, y + 248, 30 + i * 22, 8);
    }
  });
  reelTex.wrapT = THREE.RepeatWrapping; reelTex.repeat.set(1, 1 / NREEL);
  const phone = TOON.group(group);
  const phoneIn = TOON.group(phone, [0, 0.17, 0]);
  TOON.box(0.3, 0.56, 0.045, TOON.mat(0x23222e), phoneIn, [0, 0, 0], null, 0.022);
  const screen = TOON.mesh(new THREE.PlaneGeometry(0.262, 0.524), new THREE.MeshBasicMaterial({ map: reelTex }), phoneIn, [0, 0, 0.0236]);
  screen.userData.noOutline = true; screen.castShadow = false;
  TOON.box(0.11, 0.11, 0.02, TOON.mat(0x3a3948), phoneIn, [0.07, 0.19, -0.03], null, 0.009);
  const thumb = TOON.ball(rig.mats.glove, phoneIn, [-0.07, -0.2, 0.05], [0.036, 0.06, 0.03], [0, 0, -0.5]);

  // ----- IQOS (points along +Z: the stick end goes into the mouth) -----
  const iqos = TOON.group(group); iqos.scale.setScalar(1.3);
  const pearlM = TOON.glossy(0xf7f3ee, 110);
  TOON.capsule(0.027, 0.3, pearlM, iqos, [0, 0, 0.1], [PI / 2, 0, 0]);
  TOON.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12), TOON.mat(0x20c5c0), iqos, [0, 0, 0.265], null, [PI / 2, 0, 0]);
  TOON.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), TOON.mat(0xffffff), iqos, [0, 0, 0.33], null, [PI / 2, 0, 0]);
  TOON.mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.035, 10), TOON.mat(0xe2a24f), iqos, [0, 0, 0.363], null, [PI / 2, 0, 0]);
  const ledM = TOON.flat(0x9dffd0);
  const led = TOON.ball(ledM, iqos, [0, 0.027, 0.2], [0.011, 0.007, 0.022]); led.userData.noOutline = true;

  TOON.outline(group);

  // ----- sprites: smoke puffs, heart, sweat, bubble -----
  const NP = 8, puffs = [];
  for (let i = 0; i < NP; i++) { const p = TOON.sprite(TOON.puffTex(), 0.3, 0.3, group, [0, -5, 0]); p.visible = false; p.renderOrder = 5; puffs.push(p); }
  const heartTex = TOON.tex(96, 96, function(c){
    c.fillStyle = '#ff1744'; c.strokeStyle = '#1a1420'; c.lineWidth = 7; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(48, 82); c.bezierCurveTo(-6, 44, 18, 2, 48, 30); c.bezierCurveTo(78, 2, 102, 44, 48, 82); c.closePath(); c.stroke(); c.fill();
  });
  const heart = TOON.sprite(heartTex, 0.2, 0.2, group, [0, -5, 0]); heart.visible = false; heart.renderOrder = 6;
  const dropTex = TOON.tex(64, 64, function(c){
    c.fillStyle = '#7fd8ff'; c.strokeStyle = '#1a1420'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(32, 6); c.bezierCurveTo(54, 34, 52, 58, 32, 58); c.bezierCurveTo(12, 58, 10, 34, 32, 6); c.closePath(); c.stroke(); c.fill();
  });
  const drops = [0, 1, 2].map(function(){ const d = TOON.sprite(dropTex, 0.13, 0.13, group, [0, -5, 0]); d.visible = false; d.renderOrder = 6; return d; });
  const bubble = TOON.sprite(TOON.bubbleTex('ICH STEH AUF!!'), 1.3, 0.65, group, [1.1, 2.75, 0.3]); bubble.visible = false; bubble.renderOrder = 7;

  // ----- cheese decal -----
  const cheeseDecal = TOON.tex(256, 256, function(c, w, h){
    c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(30, 226, 226, 30); g.addColorStop(0, '#feda75'); g.addColorStop(0.35, '#fa7e1e'); g.addColorStop(0.65, '#d62976'); g.addColorStop(1, '#962fbf');
    const rr = function(x, y, ww, hh, r){ c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + ww - r, y); c.quadraticCurveTo(x + ww, y, x + ww, y + r); c.lineTo(x + ww, y + hh - r); c.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); c.lineTo(x + r, y + hh); c.quadraticCurveTo(x, y + hh, x, y + hh - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); };
    c.fillStyle = g; c.strokeStyle = '#1a1420'; c.lineWidth = 10; rr(26, 26, 204, 204, 54); c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 16; rr(68, 68, 120, 120, 34); c.stroke();
    c.beginPath(); c.arc(128, 128, 30, 0, PI * 2); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(164, 92, 9, 0, PI * 2); c.fill();
  });

  // ----- tiny two-bone IK so hands land exactly where they should -----
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const UP = 0.24 * ARMK, LO = 0.22 * ARMK + 0.03 + 0.06;
  function reach(arm, target, swivel){
    v1.copy(target); rig.chest.worldToLocal(v1); v1.sub(arm.sh.position);
    const d = clamp(v1.length(), Math.abs(UP - LO) + 0.02, UP + LO - 0.004);
    const bend = PI - Math.acos(clamp((UP * UP + LO * LO - d * d) / (2 * UP * LO), -1, 1));
    v2.set(0, -UP - LO * Math.cos(bend), LO * Math.sin(bend)).normalize();
    v1.normalize();
    q1.setFromUnitVectors(v2, v1);
    if (swivel) { q2.setFromAxisAngle(v1, swivel); q1.premultiply(q2); }
    arm.sh.quaternion.copy(q1); arm.el.rotation.set(-bend, 0, 0);
  }
  function grip(arm, out){ return arm.hand.localToWorld(out.set(0, -0.07, 0.03)); }

  // ----- state -----
  let prev = null, tStart = 0, stand = 0, celeb = 0, lastT = 0;
  const phoneLast = new THREE.Vector3(-0.4, 1.0, 0.5), iqosLast = new THREE.Vector3(0.4, 0.5, 0.6);
  const cyc = { stroke: 0, drag: 0, inhale: 0, exh: 0, smirk: 0, p: 0 };

  function reclinePose(ti, r){
    const p = cyc.p = ((ti % 12) + 12) % 12;
    cyc.stroke = sm(2.3, 2.9, p) * (1 - sm(5.0, 5.5, p));
    cyc.drag = sm(5.3, 6.0, p) * (1 - sm(7.1, 7.6, p));
    cyc.inhale = sm(6.0, 6.3, p) * (1 - sm(6.9, 7.1, p));
    cyc.exh = sm(7.5, 7.7, p) * (1 - sm(8.9, 9.3, p));
    cyc.smirk = sm(9.5, 9.8, p) * (1 - sm(11.0, 11.4, p));
    rig.spine.rotation.x = 0.3 * r; rig.neck.rotation.x = 0.22 * r;
    rig.head.rotation.set((0.12 - cyc.exh * 0.4 + cyc.smirk * 0.05) * r, (-0.2 + cyc.drag * 0.18 + cyc.smirk * 0.3) * r, (-0.1 + cyc.smirk * 0.12) * r);
    rig.leg('L', (FLAT + 0.08 + S(ti * 0.7) * 0.03) * r, 1.22 * r, 1.7 * r);
    rig.leg('R', (FLAT + 0.03) * r, 0.14 * r, 0.06 * r);
    rig.legR.foot.rotation.x = (-0.5 + S(ti * 1.4) * 0.3) * r;      // lazy toe wiggle
    rig.legL.foot.rotation.x = 0.35 * r;
    // face: bored, half-lidded
    rig.lids(Math.min(0.92, 0.46 + cyc.inhale * 0.4 + cyc.exh * 0.3 - cyc.smirk * 0.12));
    rig.brows(-0.1 - cyc.smirk * 0.1, 0.0 + cyc.smirk * 0.05);
    rig.look(-0.75 + cyc.drag * 0.3, 0.1);
    if (cyc.inhale > 0.4) rig.mouth('o');
    else if (cyc.exh > 0.3) rig.mouth('o');
    else if (cyc.smirk > 0.4) rig.mouth('smirk');
    else rig.mouth('flat');
    const br = 1 + S(ti * 1.7) * 0.035 + cyc.inhale * 0.1;
    belly.scale.set(0.33 * br, 0.31 * br, 0.3 * br);
    rig.earL.rotation.z = -0.55; rig.earR.rotation.z = 0.55;
  }

  function update(t, state, dt){
    dt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    if (state !== prev || t < lastT - 0.5) { prev = state; tStart = t; }
    lastT = t;
    const tl = t - tStart;
    rig.reset();

    const wantStand = (state === 'selected' && tl > 0.16) || state === 'celebrate';
    stand += ((wantStand ? 1 : 0) - stand) * Math.min(1, dt * 9); if (Math.abs(stand - (wantStand ? 1 : 0)) < 0.003) stand = wantStand ? 1 : 0;
    celeb += ((state === 'celebrate' ? 1 : 0) - celeb) * Math.min(1, dt * 8); if (celeb < 0.003) celeb = 0;
    const r = 1 - stand;
    let frozen = 0, shock = 0;
    let ti = t;

    if (state === 'celebrate') {
      TOON.emote(rig, 'takeL', t);
      rig.brows(-0.2, 0.05);
    } else if (state === 'selected' && tl > 0.16) {
      TOON.freakOut(rig, tl - 0.16);
    } else {
      if (state === 'sniffed') { frozen = sm(1.15, 1.3, tl); if (tl > 1.2) ti = tStart + 1.2; }
      if (state === 'selected') { shock = 1; ti = tStart; }
      reclinePose(ti, r);
      if (frozen > 0) {
        // finally noticed: only the eyes move, everything else is frozen stiff
        rig.lids(0.46 * (1 - frozen)); rig.eyeScale(1 + 0.4 * frozen);
        rig.look(lerp(-0.75, 0.95, frozen) + S(t * 7) * 0.06 * frozen, lerp(0.1, -0.75, frozen));
        rig.brows(-0.45 * frozen, 0.07 * frozen); rig.mouth('frown');
        rig.earL.rotation.z = -0.55 - 0.5 * frozen; rig.earR.rotation.z = 0.55 + 0.5 * frozen;
        rig.root.position.x += S(t * 55) * 0.008 * frozen;
      }
      if (shock) { rig.lids(0); rig.eyeScale(1.55); rig.mouth('open', 1); rig.brows(-0.4, 0.1); rig.look(0.5, -0.4); rig.head.rotation.x -= 0.25; rig.spine.rotation.x += 0.25; }
    }

    // blend between lying and standing
    rig.hips.position.y = lerp(rig.hips.position.y, 0.2, r);
    rig.hips.rotation.x += -LEAN * r;
    rig.root.rotation.y += PSI * r;
    rig.root.position.x += lerp(STAND[0], REC[0], r);
    rig.root.position.z += lerp(STAND[2], REC[2], r);

    group.updateWorldMatrix(true, true);
    const lying = !(state === 'celebrate' || (state === 'selected' && tl > 0.16));

    // ---- arms ----
    if (lying) {
      // R hand (far side) holds the phone up
      const show = cyc.smirk * (1 - frozen);
      v3.set(lerp(-0.47, -0.52, show), lerp(-0.02, 0.04, show), lerp(0.5, 0.52, show));
      rig.head.localToWorld(v3);
      v3.y += S(ti * 1.1) * 0.01 + S(t * 60) * 0.006 * frozen;
      reach(rig.armR, v3, -0.5);
      // L hand: rests on / strokes the thigh, or brings the IQOS to the mouth
      const thL = LEG * 0.5;
      const f = lerp(0.8, 0.82 + 0.3 * S((cyc.p - 2.9) * 5.6), cyc.stroke);
      v4.set(0.0, -thL * f, 0.0); rig.legL.hip.localToWorld(v4); v4.y += 0.085;
      v5.set(0.02 + 0.47, -0.2 - 0.1, 0.42 + 0.08); rig.head.localToWorld(v5);
      v4.lerp(v5, cyc.drag); v4.y += S(PI * cyc.drag) * 0.06;
      reach(rig.armL, v4, lerp(1.0, 0.3, cyc.drag));
      rig.armL.hand.rotation.z = cyc.stroke * S((cyc.p - 2.9) * 5.6 + 1) * 0.25;
      rig.root.updateMatrixWorld(true);
    }

    // ---- phone ----
    const flick = (ti / 1.2) % 1, idx = Math.floor(ti / 1.2);
    const fk = sm(0.05, 0.3, flick);
    reelTex.offset.y = -((idx + fk) % NREEL) / NREEL;
    thumb.position.y = -0.2 + S(clamp(flick / 0.35, 0, 1) * PI) * 0.1 - frozen * 0.02;
    thumb.position.z = 0.05 + frozen * 0.05;
    if (state === 'selected') {
      // the phone flies
      const u = tl;
      v1.set(-0.72 + 0.14 * S(u * 3.1), 1.0 + 1.5 * Math.abs(S(u * 2.5 + 0.5)), 0.35);
      phone.position.copy(phoneLast).lerp(v1, sm(0, 0.22, u));
      phone.rotation.set(u * 13, u * 7, u * 9);
      v1.set(0.85 + 0.1 * S(u * 2.3), 0.7 + 1.3 * Math.abs(S(u * 3.1 + 0.2)), 0.45);
      iqos.position.copy(iqosLast).lerp(v1, sm(0, 0.22, u));
      iqos.rotation.set(u * 17, u * 5, u * 11);
    } else {
      // phone: in the right hand, screen turned between his face and the audience
      grip(rig.armR, v1);
      rig.head.getWorldPosition(v2).sub(v1).normalize();
      v3.set(0.45, 0.2, 1).normalize().transformDirection(group.matrixWorld);
      const k = lerp(0.62, 0.93, cyc.smirk * (1 - frozen));
      v2.lerp(v3, k).normalize();
      group.worldToLocal(v4.copy(v1));
      // celebrate: the phone stays on the cushion
      v5.set(-0.62, 0.12, -0.2); bed.localToWorld(v5); v3.copy(v5); group.worldToLocal(v5);
      phone.position.copy(v4).lerp(v5, celeb);
      if (celeb > 0) { v1.lerp(v3, celeb); v3.set(0.1, 0.45, 1).normalize().transformDirection(group.matrixWorld); v2.lerp(v3, celeb).normalize(); }
      phone.lookAt(v1.add(v2));
      phone.rotateZ(lerp(0.12, -0.05, cyc.smirk) * (1 - celeb) + celeb * 0.12);
      phoneLast.copy(phone.position);

      // IQOS: in the left hand
      grip(rig.armL, v1);
      group.worldToLocal(v4.copy(v1)); iqos.position.copy(v4); iqosLast.copy(v4);
      if (lying) {
        v2.set(0.02, -0.2, 0.42); rig.head.localToWorld(v2);                 // mouth
        v3.set(0.7, 0.8, 0.5).normalize().transformDirection(group.matrixWorld).multiplyScalar(0.3).add(v1);   // idle aim: up
        v3.lerp(v2, sm(0.5, 1, cyc.drag));
      } else {
        v3.set(0, -0.1, 0.4); rig.armL.hand.localToWorld(v3);
      }
      iqos.lookAt(v3);
    }
    const glow = 0.55 + 0.45 * cyc.inhale * (0.7 + 0.3 * S(t * 30));
    ledM.color.setRGB(0.5 * glow, 1.0 * glow + 0.1, 0.75 * glow);
    led.scale.set(0.011 + cyc.inhale * 0.008, 0.007 + cyc.inhale * 0.006, 0.022 + cyc.inhale * 0.01);

    // ---- sprites ----
    rig.head.localToWorld(v1.set(0, -0.2, 0.44)); group.worldToLocal(v1);         // mouth (group space)
    rig.head.localToWorld(v2.set(0, 0.25, 1.44)); group.worldToLocal(v2); v2.sub(v1).normalize();   // exhale direction
    for (let i = 0; i < NP; i++) {
      const pf = puffs[i]; pf.visible = false;
      if (state === 'selected') {
        // dust burst when he finally gets up
        const a = tl - 0.16 - i * 0.03;
        if (a > 0 && a < 1.0) {
          const ang = i / NP * PI * 2, k = 1 - Math.pow(1 - a, 2);
          pf.visible = true; pf.position.set(REC[0] + Math.cos(ang) * (0.3 + k * 0.75), 0.2 + k * 0.5 + (i % 2) * 0.2, REC[2] - 0.1 + Math.sin(ang) * (0.3 + k * 0.6));
          const sc = (0.3 + k * 0.5) * (1 - sm(0.6, 1, a)); pf.scale.set(sc, sc, 1); pf.material.opacity = 1; pf.material.rotation = i + a;
        }
      } else if (lying && frozen < 0.5) {
        const a = cyc.p - 7.55 - i * 0.16, life = 2.1;
        if (a > 0 && a < life) {
          const k = a / life, e = 1 - Math.pow(1 - k, 2);
          pf.visible = true;
          pf.position.copy(v1).addScaledVector(v2, 0.12 + e * 0.75);
          pf.position.y += e * e * 0.55 + S(a * 3 + i) * 0.03; pf.position.x += (S(i * 2.4) * 0.3 + S(a * 2.2 + i * 1.7) * 0.06) * e; pf.position.z += Math.cos(i * 1.9) * 0.18 * e;
          const sc = (0.12 + e * 0.36 + (i % 3) * 0.03) * (1 - 0.8 * sm(0.65, 1, k)); pf.scale.set(sc, sc, 1);
          pf.material.opacity = 1 - sm(0.88, 1, k); pf.material.rotation = i * 1.3 + a * 0.5;
        }
      } else if (state === 'celebrate') {
        const a = (t * 0.9 + i * 0.37) % 3;
        if (i < 3 && a < 1.2) {
          const k = a / 1.2;
          pf.visible = true; pf.position.copy(iqos.position); pf.position.y += 0.15 + k * 0.6; pf.position.x += S(a * 4 + i) * 0.06;
          const sc = (0.1 + k * 0.2) * (1 - sm(0.7, 1, k)); pf.scale.set(sc, sc, 1); pf.material.opacity = 1;
        }
      }
    }
    // heart pops out of the phone when a reel makes him smirk
    const ha = cyc.p - 9.85;
    heart.visible = lying && state === 'idle' && ha > 0 && ha < 1.3;
    if (heart.visible) {
      const k = ha / 1.3; phoneIn.localToWorld(v3.set(0, 0.1, 0.05)); group.worldToLocal(v3);
      heart.position.copy(v3); heart.position.y += 0.15 + k * 0.5; heart.position.x += S(ha * 6) * 0.05; heart.position.z += 0.15;
      const sc = 0.26 * (sm(0, 0.15, k) + 0.25 * S(clamp(k / 0.3, 0, 1) * PI)); heart.scale.set(sc, sc, 1); heart.material.opacity = 1 - sm(0.7, 1, k);
    }
    // sweat when frozen
    rig.head.getWorldPosition(v3); group.worldToLocal(v3);
    for (let i = 0; i < 3; i++) {
      const d = drops[i]; const a = (t * 1.3 + i * 0.33) % 1;
      d.visible = frozen > 0.5;
      if (d.visible) { const ang = -0.3 + i * 0.85; d.position.set(v3.x + Math.cos(ang) * (0.38 + a * 0.3), v3.y + 0.28 + Math.sin(ang) * 0.1 + a * 0.25 - a * a * 0.3, v3.z + 0.25); d.material.opacity = 1 - a; d.material.rotation = -ang * 0.6; }
    }
    bubble.visible = state === 'selected' && tl > 0.35;
    if (bubble.visible) { const k = sm(0.35, 0.5, tl) * (1 + 0.06 * S(t * 18)); bubble.scale.set(1.3 * k, 0.65 * k, 1); bubble.material.rotation = S(t * 9) * 0.06; }

    rig.tick(t, 3.3);
  }

  return { group: group, update: update, cheeseDecal: cheeseDecal, theme: { primary: '#E1306C', accent: '#F77737' } };
};
