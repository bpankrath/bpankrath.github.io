// Paul Arendt — buried in Amazon parcels, chain-vaping three Elf Bars in rotation.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.paularendt = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, PI = Math.PI;
  const clamp = function(x, a, b){ return x < a ? a : (x > b ? b : x); };
  const sm = function(a, b, x){ x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const lerp = function(a, b, k){ return a + (b - a) * k; };

  const LEG = 0.44, ARMK = 1.18, TW = 1.05, TH = 0.5, HR = 0.4;
  const SEAT = 0.42, SITY = 0.55;

  const group = new THREE.Group();
  const rig = TOON.mouse({ fur: 0x7a5238, belly: 0xf6e7d2, shirt: 0xff9900, pants: 0x232f3e, shoe: 0xffffff, legLen: LEG, armLen: ARMK, torsoW: TW, torsoH: TH, headR: HR });
  group.add(rig.root);
  // hoodie: hood + strings + smile on the chest
  TOON.ball(rig.mats.shirt, rig.chest, [0, 0.03, -0.17], [0.22, 0.17, 0.15], [0.3, 0, 0]);
  [-1, 1].forEach(function(s){ TOON.capsule(0.013, 0.1, TOON.mat(0xffffff), rig.chest, [s * 0.06, -0.1, 0.2], [0.25, 0, s * 0.12]); });
  const smileTex = TOON.tex(256, 128, function(c, w, h){
    c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#232f3e'; c.lineWidth = 22; c.beginPath(); c.moveTo(34, 40); c.quadraticCurveTo(120, 118, 214, 52); c.stroke();
    c.fillStyle = '#232f3e'; c.beginPath(); c.moveTo(232, 30); c.lineTo(226, 82); c.lineTo(186, 44); c.closePath(); c.fill();
  });
  TOON.decal(smileTex, 0.26, 0.13, rig.spine, [0, TH * 0.5, 0.245 * TW]);

  // ----- cardboard -----
  const CARD = '#d9a566', TAPE = '#1f1a17';
  const tapeMotif = function(c, x, y){ c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - 5, 8, 0.25 * PI, 0.75 * PI); c.stroke(); };
  const topTex = TOON.tex(128, 128, function(c, w, h){
    c.fillStyle = CARD; c.fillRect(0, 0, w, h); c.fillStyle = TAPE; c.fillRect(w * 0.39, 0, w * 0.22, h);
    for (let y = 16; y < h; y += 32) tapeMotif(c, w / 2, y);
  });
  const frontTex = TOON.tex(128, 128, function(c, w, h){
    c.fillStyle = CARD; c.fillRect(0, 0, w, h); c.fillStyle = TAPE; c.fillRect(w * 0.39, 0, w * 0.22, h * 0.24);
    tapeMotif(c, w / 2, 16);
  });
  const cardM = TOON.mat(0xd9a566), insideM = TOON.mat(0x8a5c34);
  const topM = TOON.mat(0xffffff, { map: topTex }), frontM = TOON.mat(0xffffff, { map: frontTex });
  const boxMats = [cardM, cardM, topM, cardM, frontM, frontM];
  const openMats = [cardM, cardM, insideM, cardM, cardM, cardM];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const logoTex = TOON.tex(256, 128, function(c, w, h){
    c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = '#1f1a17'; c.font = '900 62px "Arial Black", Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('amazon', w / 2, 62);
    c.strokeStyle = '#1f1a17'; c.lineWidth = 19; c.beginPath(); c.moveTo(40, 80); c.quadraticCurveTo(124, 126, 206, 84); c.stroke();
    c.fillStyle = '#1f1a17'; c.beginPath(); c.moveTo(232, 66); c.lineTo(224, 110); c.lineTo(186, 78); c.closePath(); c.fill();
    c.strokeStyle = '#ff9900'; c.lineWidth = 10; c.beginPath(); c.moveTo(40, 80); c.quadraticCurveTo(124, 126, 206, 84); c.stroke();
    c.fillStyle = '#ff9900'; c.beginPath(); c.moveTo(225, 73); c.lineTo(220, 100); c.lineTo(196, 80); c.closePath(); c.fill();
  });
  const labelTex = TOON.tex(128, 96, function(c, w, h){
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f1a17'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#1f1a17'; c.font = '900 30px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PAUL', w / 2, 28);
    let x = 14; const ws = [5, 3, 7, 3, 4, 8, 3, 5, 3, 7, 4, 3, 6];
    for (let i = 0; i < ws.length && x < w - 16; i++) { c.fillRect(x, 48, ws[i], 34); x += ws[i] + 4; }
  });
  const logoGeo = new THREE.PlaneGeometry(1, 0.5), labelGeo = new THREE.PlaneGeometry(0.17, 0.128);
  const logoM = new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false });
  const labelM = new THREE.MeshBasicMaterial({ map: labelTex });
  const pile = TOON.group(group);
  const boxes = [];
  // origin of each box group = centre of its bottom face. o: {logo: 0|1, label: [x,y] | null, open}
  function mkBox(w, h, d, x, y, z, ry, o){
    o = o || {};
    const g = TOON.group(pile, [x, y, z], [0, ry || 0, 0]);
    const m = TOON.mesh(boxGeo, o.open ? openMats : boxMats, g, [0, h / 2, 0], [w, h, d]);
    if (o.logo !== 0) {
      const lw = Math.min(w * 0.74, h * 1.25);
      const l = TOON.mesh(logoGeo, logoM, g, [o.label ? -w * 0.1 : 0, h * (o.open ? 0.5 : 0.4), d / 2 + 0.004], [lw, lw, 1]);
      l.userData.noOutline = true; l.castShadow = false; l.renderOrder = 2;
    }
    if (o.label) {
      const l = TOON.mesh(labelGeo, labelM, g, [o.label[0] * w, o.label[1] * h, d / 2 + 0.005], null, [0, 0, o.label[2] || 0]);
      l.userData.noOutline = true; l.castShadow = false; l.renderOrder = 3;
    }
    const b = { g: g, mesh: m, w: w, h: h, d: d, x: x, y: y, z: z, ry: ry || 0 };
    boxes.push(b); return b;
  }
  const seat = mkBox(0.62, SEAT, 0.5, 0, 0, -0.1, 0, { label: [0.3, 0.3, -0.1] });
  const b1 = mkBox(0.64, 0.58, 0.46, -0.5, 0, -0.66, 0.06, {});
  const b2 = mkBox(0.62, 0.5, 0.46, 0.5, 0, -0.66, -0.05, { label: [0.3, 0.3, 0.12] });
  const b3 = mkBox(0.5, 0.4, 0.4, -0.5, 0.58, -0.66, 0.2, {});
  const b4 = mkBox(0.54, 0.5, 0.4, 0.5, 0.5, -0.66, -0.14, {});
  const b5 = mkBox(0.36, 0.3, 0.32, -0.47, 0.98, -0.66, -0.3, {});
  const b6 = mkBox(0.42, 0.32, 0.36, 0.52, 1.0, -0.66, 0.22, {});
  const c1 = mkBox(0.42, 0.38, 0.42, -0.8, 0, 0.02, 0.22, { open: 1 });
  const r1 = mkBox(0.46, 0.4, 0.44, 0.76, 0, 0.12, -0.04, {});
  const r2 = mkBox(0.44, 0.34, 0.42, 0.76, 0.4, 0.12, 0.03, { logo: 0 });
  const sm1 = mkBox(0.3, 0.2, 0.26, 0.4, 0, 0.82, 0.5, {});
  const lap = mkBox(0.66, 0.4, 0.3, 0, 0.6, 0.4, 0, { label: [0.3, 0.26, -0.08] });
  const drop = mkBox(0.36, 0.3, 0.32, 0.52, 1.32, -0.66, -0.2, { label: [0.26, 0.3, 0.1] });
  // half-open box: flaps + packing paper
  const flapL = TOON.mesh(boxGeo, cardM, c1.g, [-0.21, 0.38, 0], [0.02, 0.2, 0.4]); flapL.geometry = boxGeo;
  const flapR = TOON.mesh(boxGeo, cardM, c1.g, [0.21, 0.38, 0], [0.02, 0.2, 0.4]);
  const paperM = TOON.mat(0xf3e2bd);
  const paper1 = TOON.ball(paperM, c1.g, [-0.05, 0.42, 0.03], [0.15, 0.11, 0.14], [0.3, 0.2, 0.4]);
  const paper2 = TOON.ball(paperM, c1.g, [0.09, 0.4, -0.06], [0.11, 0.1, 0.12], [0.1, 0.5, -0.3]);

  // ----- the three Elf Bars (mouthpiece along +Z, origin = where the hand grips) -----
  const BARCOL = [0xff4fa8, 0x2f9bff, 0x35d06a], CLOUD = [0xffa6d6, 0x9fd6ff, 0xa8f5b4];
  const cloudCol = CLOUD.map(function(c){ return new THREE.Color(c); });
  const BS = 1.3, TIP = 0.235 * BS;
  const elfTex = TOON.tex(64, 192, function(c, w, h){
    c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2); c.rotate(-PI / 2);
    c.fillStyle = '#fff'; c.font = '900 44px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ELF BAR', 0, 3);
  });
  const elfGeo = new THREE.PlaneGeometry(0.058, 0.174), elfM = new THREE.MeshBasicMaterial({ map: elfTex, transparent: true, depthWrite: false });
  const MOUTHCOL = [0xc2186f, 0x1561c9, 0x16963f];
  const bars = BARCOL.map(function(col, i){
    const g = TOON.group(group); g.scale.setScalar(BS);
    TOON.box(0.08, 0.042, 0.24, TOON.glossy(col, 120), g, [0, 0, 0.05], null, 0.02);
    TOON.box(0.042, 0.024, 0.075, TOON.glossy(MOUTHCOL[i], 120), g, [0, 0, 0.2], null, 0.011);
    const lb = TOON.mesh(elfGeo, elfM, g, [0, -0.0222, 0.05], null, [PI / 2, 0, 0]); lb.userData.noOutline = true; lb.castShadow = false; lb.renderOrder = 3;
    const ledM = TOON.flat(0xffffff);
    const led = TOON.ball(ledM, g, [0, 0, -0.07], [0.022, 0.012, 0.012]); led.userData.noOutline = true;
    return { g: g, ledM: ledM, pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  });
  const SLOTY = 0.74 + 0.07 * BS + 0.004;
  const slot = [new THREE.Vector3(0.62, SLOTY, 0.18), new THREE.Vector3(0.76, SLOTY, 0.18), new THREE.Vector3(0.9, SLOTY, 0.18)];

  TOON.outline(group);

  // ----- sprites -----
  const NP = 12, puffs = [];
  for (let i = 0; i < NP; i++) { const p = TOON.sprite(TOON.puffTex(), 0.3, 0.3, group, [0, -5, 0]); p.visible = false; p.renderOrder = 5; puffs.push(p); }
  const dropTex = TOON.tex(64, 64, function(c){
    c.fillStyle = '#7fd8ff'; c.strokeStyle = '#1a1420'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(32, 6); c.bezierCurveTo(54, 34, 52, 58, 32, 58); c.bezierCurveTo(12, 58, 10, 34, 32, 6); c.closePath(); c.stroke(); c.fill();
  });
  const drops = [0, 1].map(function(){ const d = TOON.sprite(dropTex, 0.13, 0.13, group, [0, -5, 0]); d.visible = false; d.renderOrder = 6; return d; });

  const cheeseDecal = TOON.tex(256, 256, function(c, w, h){
    c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = '#d9a566'; c.strokeStyle = '#1a1420'; c.lineWidth = 10; c.beginPath(); c.rect(28, 46, 200, 170); c.fill(); c.stroke();
    c.fillStyle = '#1f1a17'; c.fillRect(106, 46, 44, 52);
    c.strokeStyle = '#1f1a17'; c.lineWidth = 24; c.beginPath(); c.moveTo(62, 138); c.quadraticCurveTo(126, 198, 186, 146); c.stroke();
    c.fillStyle = '#1f1a17'; c.beginPath(); c.moveTo(212, 118); c.lineTo(206, 176); c.lineTo(164, 138); c.closePath(); c.fill();
    c.strokeStyle = '#ff9900'; c.lineWidth = 13; c.beginPath(); c.moveTo(62, 138); c.quadraticCurveTo(126, 198, 186, 146); c.stroke();
    c.fillStyle = '#ff9900'; c.beginPath(); c.moveTo(204, 128); c.lineTo(200, 164); c.lineTo(174, 140); c.closePath(); c.fill();
  });

  // ----- helpers -----
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), v6 = new THREE.Vector3();
  const pMouth = new THREE.Vector3(), pMouthHand = new THREE.Vector3(), pExh = new THREE.Vector3(), hand = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const ZAX = new THREE.Vector3(0, 0, 1), YAX = new THREE.Vector3(0, 1, 0);
  const UPL = 0.24 * ARMK, LOL = 0.22 * ARMK + 0.03 + 0.06;
  function reach(arm, target, swivel){
    v1.copy(target); rig.chest.worldToLocal(v1); v1.sub(arm.sh.position);
    const d = clamp(v1.length(), Math.abs(UPL - LOL) + 0.02, UPL + LOL - 0.004);
    const bend = PI - Math.acos(clamp((UPL * UPL + LOL * LOL - d * d) / (2 * UPL * LOL), -1, 1));
    v2.set(0, -UPL - LOL * Math.cos(bend), LOL * Math.sin(bend)).normalize();
    v1.normalize();
    q1.setFromUnitVectors(v2, v1);
    if (swivel) { q2.setFromAxisAngle(v1, swivel); q1.premultiply(q2); }
    arm.sh.quaternion.copy(q1); arm.el.rotation.set(-bend, 0, 0);
  }
  // world point -> group space (in place)
  function toG(v){ return group.worldToLocal(v); }
  function gripG(arm, out){ arm.hand.localToWorld(out.set(0, -0.07, 0.03)); return toG(out); }
  function toW(v){ return group.localToWorld(v); }
  function placeBox(b, x, y, z, ry, sy, rz, rx){
    b.g.position.set(x, y, z); b.g.rotation.set(rx || 0, ry, rz || 0);
    const k = sy === undefined ? 1 : sy, w = 1 / Math.sqrt(Math.max(k, 0.2));
    b.g.scale.set(w, k, w);
  }

  // ----- state -----
  let prev = null, tStart = 0, lastT = 0, stand = 0, inited = false;
  const lapPos = new THREE.Vector3(0, 0.6, 0.4), lapTarget = new THREE.Vector3();
  let lapRz = 0;

  function update(t, state, dt){
    dt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    if (state !== prev || t < lastT - 0.5) { prev = state; tStart = t; }
    lastT = t;
    const tl = t - tStart;
    const idle = state === 'idle', sniff = state === 'sniffed', sel = state === 'selected', cel = state === 'celebrate';
    const wantStand = sel || cel;
    stand += ((wantStand ? 1 : 0) - stand) * Math.min(1, dt * 9); if (Math.abs(stand - (wantStand ? 1 : 0)) < 0.003) stand = wantStand ? 1 : 0;
    const r = 1 - stand;
    const follow = !inited ? 1 : (sel ? 1 : Math.min(1, dt * 26));
    inited = true;

    rig.reset();
    // vape cycle: bar index + phase within its 3 s slot
    const cycT = ((t % 9) + 9) % 9, bi = Math.floor(cycT / 3), u = cycT - bi * 3;
    const inhale = idle ? sm(0.4, 0.55, u) * (1 - sm(1.1, 1.25, u)) : 0;
    const exh = idle ? sm(1.22, 1.36, u) * (1 - sm(2.05, 2.35, u)) : 0;
    const lean = idle ? Math.max(sm(1.75, 2.15, u), 1 - sm(0.0, 0.3, u)) : 0;
    // parcel drop cycle
    const q = cycT;
    const glance = idle ? sm(2.2, 2.5, q) * (1 - sm(3.3, 3.7, q)) : 0;
    let duck = 0;

    if (cel) {
      TOON.emote(rig, 'pump', t);
    } else if (sel) {
      TOON.freakOut(rig, tl);
    } else {
      // sitting on a parcel, legs dangling
      const kick = S(t * 3.1);
      rig.leg('L', 1.42 + kick * 0.1, 0.2, 1.25 + kick * 0.3);
      rig.leg('R', 1.42 - kick * 0.1, 0.2, 1.25 - kick * 0.3);
      rig.spine.rotation.z = -0.2 * lean; rig.spine.rotation.x = 0.04 + inhale * 0.06 - exh * 0.12;
      rig.spine.rotation.y = 0.12 * lean + glance * 0.25;
      rig.head.rotation.set(0.05 + inhale * 0.1 - exh * 0.32 - glance * 0.22, glance * 0.75 + lean * 0.12 * (1 - glance), S(t * 1.3) * 0.04 - lean * 0.06 + glance * 0.1);
      rig.lids(Math.max(inhale * 0.9, exh * 0.45, 0.12) * (1 - glance));
      rig.brows(-0.12 - exh * 0.1 - glance * 0.1, 0.02 + exh * 0.04 + glance * 0.07);
      if (inhale > 0.3) { rig.mouth('o'); rig.head.scale.set(0.95, 1.03, 0.97); }
      else if (exh > 0.15) { rig.mouth('open', 0.35 + exh * 0.3); }
      else rig.mouth('smile');
      rig.look(glance * 0.7 + lean * 0.5 * (1 - glance), glance * 0.5 - lean * 0.3 * (1 - glance));
      rig.spine.scale.set(1 + inhale * 0.05, 1 + inhale * 0.04, 1 + inhale * 0.08);
      if (sniff) {
        // dive behind the lap parcel, only the eyes peek over the edge
        const hide = sm(0.05, 0.3, tl);
        duck = sm(0.0, 0.25, (tl % 2.6) - 1.9) * (1 - sm(0.45, 0.6, (tl % 2.6) - 1.9));
        rig.spine.rotation.set(-0.1 * hide, 0, 0); rig.hips.position.y -= duck * 0.12;
        rig.head.rotation.set(0.06 * hide, S(t * 2.2) * 0.08, 0);
        rig.lids(0); rig.eyeScale(1 + 0.3 * hide); rig.brows(-0.5, 0.08); rig.mouth('frown');
        rig.look(S(t * 5.5) * 0.7, -0.55);
        rig.earL.rotation.z = -0.25 - 0.6 * hide; rig.earR.rotation.z = 0.25 + 0.6 * hide;
        rig.root.position.x += S(t * 55) * 0.007;
        rig.leg('L', 1.5, 0.12, 1.9 + S(t * 40) * 0.05); rig.leg('R', 1.5, 0.12, 1.9 - S(t * 40) * 0.05);
      }
    }
    // sit <-> stand on the seat parcel
    rig.hips.position.y = lerp(rig.hips.position.y, SITY - SEAT, r);
    rig.root.position.y += SEAT;
    if (r > 0 && wantStand) { rig.legL.hip.rotation.x -= 1.42 * r; rig.legR.hip.rotation.x -= 1.42 * r; rig.legL.knee.rotation.x += 1.25 * r; rig.legR.knee.rotation.x += 1.25 * r; }

    group.updateWorldMatrix(true, true);

    // ---- lap parcel ----
    if (sel) {
      lapTarget.set(-0.75 + 0.2 * S(tl * 2.3), 1.2 + 1.5 * Math.abs(S(tl * 2.6 + 0.7)), 0.55);
      lapRz = tl * 9;
    } else if (cel) { lapTarget.set(-0.2, 0, 0.82); lapRz = 0; }
    else if (sniff) { lapTarget.set(S(t * 50) * 0.006, 1.08 + duck * 0.05 + S(t * 37) * 0.005, 0.62); lapRz = S(t * 43) * 0.02; }
    else { lapTarget.set(0, 0.615 + S(t * 3.1 + 1) * 0.006, 0.42); lapRz = S(t * 3.1) * 0.015; }
    lapPos.lerp(lapTarget, !inited ? 1 : (sel ? Math.min(1, dt * 14) : Math.min(1, dt * 11)));
    placeBox(lap, lapPos.x, lapPos.y, lapPos.z, cel ? -0.3 * stand : 0, 1, lapRz, sel ? tl * 6 : 0);

    // ---- arms ----
    // key points (group space)
    rig.head.localToWorld(pMouth.set(0, -0.2, 0.45)); toG(pMouth);
    rig.head.localToWorld(pMouthHand.set(0.215, -0.29, 0.63)); toG(pMouthHand);     // hand position while dragging
    rig.chest.localToWorld(pExh.set(0.5, -0.12, 0.34)); toG(pExh);                    // hand position while exhaling
    if (idle || sniff) {
      if (sniff) {
        v1.set(lapPos.x + 0.36, lapPos.y + 0.24, lapPos.z + 0.02); toW(v1); reach(rig.armL, v1, 0.6);
        v1.set(lapPos.x - 0.36, lapPos.y + 0.24, lapPos.z + 0.02); toW(v1); reach(rig.armR, v1, -0.6);
      } else {
        const sA = slot[bi], sB = slot[(bi + 1) % 3];
        if (u < 0.45) { v1.copy(sA); v1.y += 0.1; v1.lerp(pMouthHand, sm(0.0, 0.45, u)); v1.y += S(sm(0, 0.45, u) * PI) * 0.06; }
        else if (u < 1.2) v1.copy(pMouthHand);
        else if (u < 1.85) v1.copy(pMouthHand).lerp(pExh, sm(1.2, 1.5, u));
        else if (u < 2.2) { v1.copy(pExh).lerp(sA, sm(1.85, 2.2, u)); v1.y += S(sm(1.85, 2.2, u) * PI) * 0.05; }
        else if (u < 2.6) { v1.copy(sA).lerp(sB, sm(2.24, 2.56, u)); v1.y += S(sm(2.24, 2.56, u) * PI) * 0.09; }
        else { v1.copy(sB); v1.y += 0.1 * sm(2.6, 3.0, u); }
        toW(v1); reach(rig.armL, v1, 0.5);
        // right arm lounges on the lap parcel, tapping; little fist pump when a new parcel lands
        v2.set(-0.2 + S(t * 0.6) * 0.03, lapPos.y + 0.44 + Math.max(0, S(t * 6.2)) * 0.035 * (1 - glance) + glance * (0.28 + 0.07 * S(t * 16)), lapPos.z - 0.02 + glance * 0.1);
        toW(v2); reach(rig.armR, v2, -0.7);
      }
      rig.root.updateMatrixWorld(true);
    }
    gripG(rig.armL, hand);

    // ---- bars ----
    for (let j = 0; j < 3; j++) {
      const b = bars[j];
      const uj = (((t - 3 * j) % 9) + 9) % 9;
      let held = idle && (uj < 2.2 || uj > 8.6) ? 1 : 0;
      let glow = 0.25;
      if (sel) {
        // all three in the mouth at once
        v1.set((j - 1) * 0.42, -0.2 - 0.1, 0.45 + 0.9).normalize();
        rig.head.localToWorld(v2.set(0, -0.2, 0.4)); 
        rig.head.localToWorld(v3.set(v1.x * TIP, -0.2 + v1.y * TIP * 0.4, 0.4 + v1.z * TIP));
        toG(v2); toG(v3);
        b.pos.copy(v3); v4.copy(v2).sub(v3).normalize(); b.quat.setFromUnitVectors(ZAX, v4);
        glow = 0.7 + 0.3 * S(t * 30 + j);
      } else if (cel && j === 0) {
        b.pos.copy(hand);
        rig.armL.hand.localToWorld(v2.set(0, 0.3, 0.2)); toG(v2); v2.sub(hand).normalize(); b.quat.setFromUnitVectors(ZAX, v2);
        glow = 0.6 + 0.4 * S(t * 14);
      } else if (held) {
        b.pos.copy(hand);
        const wm = uj > 8.6 ? 0 : sm(0.08, 0.42, uj) * (1 - sm(1.2, 1.5, uj));
        v2.set(0.25, 1, 0.3).normalize();
        if (uj > 1.2 && uj < 8) { v3.set(0.5, 1, 0.5).normalize(); v2.lerp(v3, 1); v2.lerp(YAX, sm(1.85, 2.2, uj)).normalize(); }
        else if (uj > 8) v2.copy(YAX); else v2.lerp(YAX, 1 - sm(0, 0.2, uj)).normalize();
        v3.copy(pMouth).sub(hand).normalize();
        v2.lerp(v3, wm).normalize();
        b.quat.setFromUnitVectors(ZAX, v2);
        glow = 0.25 + 0.75 * sm(0.4, 0.55, uj) * (1 - sm(1.1, 1.25, uj));
      } else {
        b.pos.copy(slot[j]); b.quat.setFromUnitVectors(ZAX, YAX);
      }
      b.g.position.lerp(b.pos, follow); b.g.quaternion.slerp(b.quat, follow);
      b.ledM.color.setRGB(glow, glow, glow);
    }

    // ---- parcels: the drop + pile reactions ----
    let impact = 0;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (b === lap || b === drop) continue;
      if (sel) {
        const ph = tl * 7.5 + i * 1.7, hp = Math.abs(S(ph));
        placeBox(b, b.x, b.y + (b === seat ? 0 : hp * (0.22 + (i % 3) * 0.08)), b.z, b.ry + S(tl * 5 + i) * 0.25 * (b === seat ? 0 : 1), 0.84 + hp * 0.3, S(tl * 9 + i * 2) * (b === seat ? 0.02 : 0.16));
      } else {
        placeBox(b, b.x, b.y, b.z, b.ry, 1, 0);
      }
    }
    if (sel) {
      const a = (tl * 1.9) % 1, n = Math.floor(tl * 1.9);
      const dx = [0.52, -0.5, 0.1, 0.8, -0.85][n % 5], dz = [-0.66, -0.66, 0.9, 0.3, 0.3][n % 5];
      placeBox(drop, dx, Math.max(0.3, 3.2 - a * a * 3.0), dz, drop.ry + n, a > 0.95 ? 0.7 : 1, a * 3);
      paper1.position.y = 0.42 + Math.abs(S(tl * 6)) * 0.9; paper2.position.y = 0.4 + Math.abs(S(tl * 6 + 1.2)) * 1.2;
      flapL.rotation.z = 0.5 + S(tl * 20) * 0.5; flapR.rotation.z = -0.5 - S(tl * 20 + 1) * 0.5;
    } else {
      paper1.position.y = 0.42; paper2.position.y = 0.4;
      flapL.rotation.z = 0.75 + S(t * 1.1) * 0.04; flapR.rotation.z = -0.6;
      // appears high up at q=1.55, lands at q=2.4, is gone again at q=1.3 of the next round
      const top = 1.32, hgt = 3.0;
      let y = top, sc = 1, sq = 1, rz = 0;
      if (q >= 1.55 && q < 2.4) { const a = (q - 1.55) / 0.85; y = top + (hgt - top) * (1 - a * a); sc = sm(0, 0.18, a); rz = (1 - a) * 0.5; sq = 1 + a * 0.2; }
      else if (q >= 2.4) { const a = q - 2.4; impact = Math.exp(-a * 5.5) * C(a * 17); sq = 1 - 0.38 * impact; }
      else if (q > 1.15) { sc = 1 - sm(1.15, 1.32, q); }
      if (q >= 1.32 && q < 1.55) sc = 0;
      if (!idle) { y = top; sc = 1; sq = 1; rz = 0; impact = 0; }
      drop.g.visible = sc > 0.01;
      placeBox(drop, drop.x, y, drop.z, drop.ry, sq, rz);
      drop.g.scale.multiplyScalar(Math.max(sc, 0.01));
      if (impact !== 0) {
        placeBox(b6, b6.x, b6.y - 0.5 * 0.1 * impact, b6.z, b6.ry, 1 - 0.16 * impact, 0);
        placeBox(b4, b4.x, b4.y, b4.z, b4.ry, 1 - 0.1 * impact, 0);
        drop.g.position.y = top - (0.32 * 0.16 + 0.5 * 0.1) * impact;
        b6.g.position.y = b6.y - 0.5 * 0.1 * impact;
      }
    }
    flapL.position.set(-0.21 - 0.07, 0.38 + 0.06, 0); flapR.position.set(0.21 + 0.06, 0.38 + 0.07, 0);

    // ---- clouds ----
    for (let i = 0; i < NP; i++) {
      const pf = puffs[i]; pf.visible = false;
      if (sel) {
        const life = 1.3, a = (tl + i * life / NP) % life, k = a / life, e = 1 - Math.pow(1 - k, 2);
        if (tl > i * life / NP * 0.3) {
          const ang = i * 2.4 + 0.5, rad = 0.35 + e * 1.25;
          pf.visible = true; pf.position.set(pMouth.x * 0.5 + C(ang) * rad * 1.15, Math.max(0.9, pMouth.y * 0.6 + 0.9 + S(ang) * rad * 0.9), -0.45 - (i % 3) * 0.12);
          const sc = (0.5 + e * 0.9) * (1 - sm(0.75, 1, k)); pf.scale.set(sc, sc, 1);
          pf.material.color.copy(cloudCol[i % 3]); pf.material.rotation = i + a;
        }
      } else if (idle) {
        // cloud of the current bar, and the tail of the previous one
        let a = u - 1.27 - (i % 8) * 0.085 - (i >= 8 ? 0.3 : 0), ci = bi;
        if (a < 0) { a += 3; ci = (bi + 2) % 3; }
        const life = 2.0;
        if (a > 0 && a < life && (t > 3 || ci === bi)) {
          const k = a / life, e = 1 - Math.pow(1 - k, 2.4);
          pf.visible = true;
          pf.position.set(pMouth.x - 0.05 - e * (0.8 + (i % 3) * 0.2) + S(a * 2 + i) * 0.04, pMouth.y + 0.02 + e * (0.35 + (i % 4) * 0.2) + S(i * 2.3) * 0.12 * e, pMouth.z + 0.12 + e * (0.22 + C(i * 1.7) * 0.25));
          const sc = (0.18 + e * (0.5 + (i % 3) * 0.12)) * (1 - sm(0.7, 1, k)); pf.scale.set(sc, sc, 1);
          pf.material.color.copy(cloudCol[ci]); pf.material.rotation = i * 1.3 + a * 0.4;
        }
      } else if (cel) {
        const life = 1.1, a = (t * 1.0 + i * 0.29) % 2.2;
        if (i < 5 && a < life) {
          const k = a / life;
          pf.visible = true; pf.position.copy(bars[0].g.position); pf.position.y += 0.4 + k * 0.55; pf.position.x += 0.12 + S(a * 5 + i) * 0.1 + k * 0.25; pf.position.z -= 0.1;
          const sc = (0.14 + k * 0.26) * (1 - sm(0.7, 1, k)); pf.scale.set(sc, sc, 1); pf.material.color.copy(cloudCol[0]);
        }
      }
    }
    // sweat
    rig.head.getWorldPosition(v3); toG(v3);
    for (let i = 0; i < 2; i++) {
      const d = drops[i], a = (t * 1.4 + i * 0.5) % 1; d.visible = sniff && tl > 0.3;
      if (d.visible) { const s = i ? 1 : -1; d.position.set(v3.x + s * (0.46 + a * 0.25), v3.y + 0.3 + a * 0.2 - a * a * 0.3, v3.z + 0.1); d.material.opacity = 1 - a; d.material.rotation = -s * 0.6; }
    }

    rig.tick(t, 7.1);
  }

  return { group: group, update: update, cheeseDecal: cheeseDecal, theme: { primary: '#FF9900', accent: '#B5793C' } };
};
