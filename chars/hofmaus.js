// HOFMAUS (HM) — arms crossed, "NÖ!", polo-player shirt, gelled-back hair, and a backside that never stops bouncing.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.hofmaus = function(THREE, TOON){
  'use strict';
  const S = Math.sin, C = Math.cos, PI = Math.PI;
  const clamp = function(x, a, b){ return Math.max(a, Math.min(b, x)); };
  const sstep = function(a, b, x){ x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const NAVY = '#1c2b5e', CREAM = '#fff3d6', GOLD = '#f5b921';

  const W = 1.22, H = 0.7, HR = 0.4, LEG = 0.36;
  const group = new THREE.Group();
  const rig = TOON.mouse({ fur: 0xe2b98c, belly: 0xfff1dc, shirt: 0x1c2b5e, pants: 0xf1e2c0, shoe: 0x6e3f20, torsoW: W, torsoH: H, headR: HR, legLen: LEG, armLen: 1.4 });
  // untucked polo: the shirt hangs down over the trousers
  rig.torsoMesh.position.y -= 0.04; rig.torsoMesh.scale.set(0.26 * W + 0.02, 0.62 * H + 0.05, 0.23 * W + 0.03);
  group.add(rig.root);

  // ------------------------------------------------------------------ the polo player
  function pony(c, x, y, s, col, extra){
    c.save(); c.translate(x, y); c.scale(s / 100, s / 100);
    c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    const e = extra || 0;
    function line(w, pts){ c.lineWidth = w + e; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
    c.lineWidth = e; c.beginPath(); c.ellipse(2, 8, 24, 11, -0.08, 0, PI * 2); c.fill(); if (e) c.stroke();   // horse body
    line(12, [-14, 4, -29, -11]);                 // neck
    line(8, [-30, -13, -43, -3]);                 // head
    line(3, [-28, -17, -26, -24]);                // ear
    line(5, [-14, 14, -28, 24, -41, 20]);         // front legs (gallop)
    line(5, [-9, 16, -18, 31, -29, 37]);
    line(5, [20, 14, 32, 25, 45, 22]);            // hind legs
    line(5, [15, 16, 22, 31, 35, 38]);
    c.lineWidth = 4 + e; c.beginPath(); c.moveTo(25, 4); c.quadraticCurveTo(41, -1, 45, 11); c.stroke();     // tail
    line(10, [4, -2, -4, -20]);                   // rider torso
    c.lineWidth = e; c.beginPath(); c.arc(-7, -28, 6.5, 0, PI * 2); c.fill(); if (e) c.stroke();             // helmet
    line(3, [-12, -30, -17, -29]);
    line(5, [-3, -18, 10, -27]);                  // raised arm
    line(3, [10, -27, 34, -47]);                  // mallet
    line(6, [30, -50, 38, -44]);
    c.restore();
  }
  function bigPony(c, x, y, s){ pony(c, x, y, s, '#14204a', 9); pony(c, x, y, s, CREAM, 5); pony(c, x, y, s, GOLD, 0); }

  // torso: all-over print + one enormous pony on the chest and one on the back. front = u 0.25
  const shirtTex = TOON.tex(1024, 512, function(c, w, h){
    c.fillStyle = NAVY; c.fillRect(0, 0, w, h);
    const big = [[256, 286, 108, 104], [768, 225, 130, 125]];
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
      const x = (i + (r % 2) * 0.5) * (w / 9) + 30, y = 52 + r * 96;
      let skip = false; big.forEach(function(b){ if (Math.abs(x - b[0]) < b[2] && Math.abs(y - b[1]) < b[3]) skip = true; });
      if (!skip) { pony(c, x, y, 92, CREAM, 0); if (x > w - 50) pony(c, x - w, y, 92, CREAM, 0); }
    }
    bigPony(c, 256, 286, 190); bigPony(c, 768, 225, 250);
    c.fillStyle = CREAM; c.fillRect(256 - 13, 0, 26, 170);                 // button placket
    c.fillStyle = GOLD; [90, 125, 158].forEach(function(y){ c.beginPath(); c.arc(256, y, 6.5, 0, PI * 2); c.fill(); });
    c.fillStyle = CREAM; c.fillRect(0, 352, w, 9);                         // hem stripe
  });
  rig.torsoMesh.material = TOON.mat(0xffffff, { map: shirtTex });
  const sleeveTex = TOON.tex(256, 128, function(c, w, h){
    c.fillStyle = NAVY; c.fillRect(0, 0, w, h);
    pony(c, 64, 40, 74, CREAM, 1); pony(c, 192, 92, 74, CREAM, 1);
  });
  sleeveTex.wrapS = sleeveTex.wrapT = THREE.RepeatWrapping;
  const sleeveM = TOON.mat(0xffffff, { map: sleeveTex });
  [rig.armL, rig.armR].forEach(function(a){ a.sh.children.forEach(function(m){ if (m.isMesh) m.material = sleeveM; }); });
  // sleeve cuffs (cream ribbing)
  const creamM = TOON.mat(0xfff3d6), goldM = TOON.mat(0xf5b921);
  [rig.armL, rig.armR].forEach(function(a){ TOON.mesh(new THREE.TorusGeometry(0.058, 0.02, 6, 12), creamM, a.el, [0, 0.0, 0], null, [PI / 2, 0, 0]).userData.outline = 0.6; });
  // popped polo collar
  (function(){
    const P = function(x, y){ return new THREE.Vector2(x, y); }, r0 = 0.27, r1 = 0.36, h = 0.15, th = 0.03, gap = 1.0;
    const g = new THREE.LatheGeometry([P(r0 - th, 0), P(r0, 0), P(r1, h), P(r1 - th, h), P(r0 - th, 0)], 20, gap / 2, PI * 2 - gap);
    g.computeVertexNormals();
    TOON.mesh(g, creamM, rig.chest, [0, -0.075, 0]);
  })();

  // ------------------------------------------------------------------ gelled, slicked-back hair
  const gelM = TOON.glossy(0x3b2416, 150);
  TOON.ball(gelM, rig.head, [0, 0.2, -0.14], [0.415, 0.262, 0.405]);
  const streakM = TOON.flat(0x8a6240);
  [-0.26, -0.13, 0, 0.13, 0.26].forEach(function(x){              // gelled strands, combed front to back
    const a = Math.abs(x);
    TOON.ball(gelM, rig.head, [x, 0.435 - a * a * 2.1, -0.13], [0.062, 0.05, 0.37 - a * 0.3], [0.1, 0, -x * 1.7]).userData.outline = 0.7;
  });
  [-0.195, -0.065, 0.065, 0.195].forEach(function(x){             // comb lines
    const a = Math.abs(x);
    const m = TOON.ball(streakM, rig.head, [x, 0.452 - a * a * 2.1, -0.12], [0.009, 0.012, 0.27 - a * 0.3], [0.1, 0, -x * 1.7]); m.userData.noOutline = true;
  });
  TOON.ball(gelM, rig.head, [0, 0.35, 0.185], [0.12, 0.055, 0.085], [0.55, 0, 0]).userData.outline = 0.6;      // widow's peak
  TOON.ball(gelM, rig.head, [0, 0.06, -0.53], [0.21, 0.07, 0.12], [-1.0, 0, 0]);                             // ducktail flick at the nape
  const starTex = TOON.tex(64, 64, function(c){
    c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 7 : 29; c.lineTo(32 + C(a) * r, 32 + S(a) * r); }
    c.closePath(); c.stroke(); c.fill();
  });
  const gleam = TOON.sprite(starTex, 0.16, 0.16, rig.head, [0.17, 0.5, 0.12]);

  // ------------------------------------------------------------------ the backside
  const cheeks = [1, -1].map(function(s){ return TOON.ball(rig.mats.pants, rig.hips, [s * 0.115, -0.01, -0.13], [0.165, 0.165, 0.17]); });

  // ------------------------------------------------------------------ riding crop, tucked under the crossed arms
  const crop = TOON.group(rig.chest, [0.0, -0.13, 0.36], [0, -0.25, 0.5]);
  TOON.capsule(0.014, 0.6, TOON.mat(0x2a1a10), crop, [0.32, 0, 0], [0, 0, PI / 2]).userData.outline = 0.7;
  TOON.ball(goldM, crop, [-0.06, 0, 0], 0.04);
  TOON.capsule(0.03, 0.12, goldM, crop, [0.02, 0, 0], [0, 0, PI / 2]);
  const flap = TOON.box(0.15, 0.05, 0.02, TOON.mat(0x8a4a22), crop, [0.7, 0, 0], null, 0.012);

  // ------------------------------------------------------------------ hobby horse (nur der Reiter...)
  const horse = TOON.group(group, [-0.84, 0, -0.28], [0, 0.55, 0]);
  const horseTilt = TOON.group(horse, null, [0.12, 0, 0]);
  const whiteM = TOON.mat(0xfffaf0), maneM = TOON.mat(0xf5b921), navyM = TOON.mat(0x1c2b5e);
  TOON.capsule(0.03, 0.95, TOON.mat(0xb8793a), horseTilt, [0, 0.5, 0]);
  const hHead = TOON.group(horseTilt, [0, 1.0, 0]);
  TOON.ball(whiteM, hHead, [0, 0.03, -0.01], [0.105, 0.2, 0.12], [0.35, 0, 0]);                 // neck
  TOON.ball(whiteM, hHead, [0, 0.17, 0.14], [0.1, 0.105, 0.2], [0.55, 0, 0]);                   // head
  TOON.ball(TOON.mat(0xffc9d2), hHead, [0, 0.085, 0.275], [0.082, 0.07, 0.085], [0.55, 0, 0]);  // muzzle
  [1, -1].forEach(function(s){
    TOON.ball(whiteM, hHead, [s * 0.06, 0.3, 0.05], [0.032, 0.075, 0.03], [0, 0, -s * 0.25]);
    const e = TOON.ball(TOON.flat(TOON.INK), hHead, [s * 0.088, 0.2, 0.17], [0.022, 0.034, 0.03]); e.userData.noOutline = true;
  });
  [[0.27, -0.03, 0.085], [0.15, -0.105, 0.09], [0.02, -0.12, 0.085]].forEach(function(m){ TOON.ball(maneM, hHead, [0, m[0], m[1]], [0.05, m[2], 0.07]); });
  TOON.mesh(new THREE.TorusGeometry(0.088, 0.018, 6, 14), navyM, hHead, [0, 0.115, 0.225], null, [0.55, 0, 0]).userData.outline = 0.6;   // bridle

  // ------------------------------------------------------------------ speech bubbles
  function bubble(lines, size, col){
    return TOON.tex(512, 320, function(c, w, h){
      c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 12; c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(60, 20); c.lineTo(452, 20); c.quadraticCurveTo(496, 20, 496, 64); c.lineTo(496, 210); c.quadraticCurveTo(496, 254, 452, 254);
      c.lineTo(200, 254); c.lineTo(130, 308); c.lineTo(146, 254); c.lineTo(60, 254); c.quadraticCurveTo(16, 254, 16, 210); c.lineTo(16, 64); c.quadraticCurveTo(16, 20, 60, 20);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = col || '#1a1420'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 ' + size + 'px "Arial Black", Impact, system-ui, sans-serif';
      const lh = size * 1.08, y0 = 137 - (lines.length - 1) * lh / 2;
      lines.forEach(function(l, i){ c.fillText(l, 256, y0 + i * lh, 450); });
    });
  }
  const TEX = {
    no: bubble(['NÖ!'], 150),
    reiter: bubble(['NUR DER REITER', 'BRINGT DICH', 'WEITER!'], 50, '#1c2b5e'),
    nono: bubble(['NÖ NÖ', 'NÖ!!!'], 92, '#c81e2c'),
    ja: bubble(['JA!!!'], 150, '#e0a100')
  };
  const bub = TOON.sprite(TEX.no, 1, 0.625, group, [0.3, 2.0, 0.1]);
  bub.center.set(0.254, 0.04); bub.renderOrder = 5; bub.material.depthTest = false;

  // butt impact puffs
  const puffs = [0, 1, 2].map(function(){ const p = TOON.sprite(TOON.puffTex(), 0.3, 0.3, group, [0, 0.1, 0]); p.visible = false; return p; });

  TOON.outline(group);

  // ------------------------------------------------------------------ animation
  let last = null, t0 = 0;
  function plant(leg, fx, fy, fz){
    const hp = rig.hips.position, s = leg.side;
    const dx = fx - (hp.x + s * 0.12 * W), dy = fy - (hp.y - 0.04), dz = fz - hp.z;
    const D = Math.hypot(dx, dy), o = Math.atan2(dx, -dy), L = LEG;
    const Lt = Math.min(L, Math.hypot(D, dz)), a = Math.acos(Lt / L), f = Math.atan2(dz, D) + a, k = 2 * a;
    leg.hip.rotation.set(-f, 0, o, 'ZXY'); leg.knee.rotation.set(k, 0, 0); leg.foot.rotation.set(f - k, 0, -o);
  }
  function crossArms(tight){
    rig.arm('L', -0.25, 1.2, 1.2 + tight * 0.08, -1.4); rig.arm('R', -0.25, 1.05, 1.1 + tight * 0.08, -1.4);
    rig.armL.hand.rotation.set(0, 0, 0.3); rig.armR.hand.rotation.set(0, 0, -0.3);
  }
  // the bounce. ph = phase (0 = butt hits the cheese). amp 0..1. returns impact strength
  function bounce(ph, amp){
    const f = ph - Math.floor(ph), h = Math.pow(S(PI * f), 0.8), k = clamp(1 - h * 3.2, 0, 1) * amp;
    const top = LEG + 0.03, low = 0.185;
    rig.hips.position.y = top - (top - low) * (1 - h) * amp - 0.055 * k;
    rig.hips.position.z = -0.03 - 0.17 * (1 - h) * amp;
    plant(rig.legL, 0.225, 0.01, 0.07); plant(rig.legR, -0.225, 0.01, 0.07);
    const lean = 0.1 + 0.52 * (1 - h) * amp;
    rig.spine.rotation.x = lean; rig.neck.rotation.x = -lean * 0.85;
    rig.root.scale.set(1 + 0.07 * k, 1 - 0.1 * k + 0.05 * h * amp, 1 + 0.07 * k);
    const jig = S(f * PI * 4) * Math.exp(-f * 3.5) * 0.035 * amp;
    for (let i = 0; i < 2; i++) {
      const c = cheeks[i];
      c.scale.set(0.165 * (1 + 0.38 * k), 0.165 * (1 - 0.4 * k), 0.17 * (1 + 0.3 * k));
      c.position.set((i ? -1 : 1) * 0.115 * (1 + 0.75 * k), -0.01 + 0.03 * k + jig, -0.13 - 0.02 * k);
    }
    rig.hipsMesh.scale.y = 0.19 * (1 - 0.3 * k);
    // tail whips up on impact
    rig.tail[0].rotation.x = -0.5 * k;
    // puffs
    const a = f / 0.5;
    for (let i = 0; i < 3; i++) {
      const p = puffs[i];
      if (a < 1 && amp > 0.5) {
        const dir = i === 0 ? -1 : i === 1 ? 1 : 0;
        p.visible = true;
        p.position.set(dir * (0.34 + a * 0.26), 0.07 + a * 0.1, dir === 0 ? -0.5 - a * 0.2 : -0.22 - a * 0.1);
        p.scale.setScalar(0.2 + a * 0.3); p.material.opacity = 1 - a * a; p.material.rotation = dir * a * 1.4 + i;
      } else p.visible = false;
    }
    return k;
  }
  function setBubble(tex, sc, wob){
    if (bub.material.map !== tex) { bub.material.map = tex; bub.material.needsUpdate = true; }
    bub.visible = sc > 0.02; bub.scale.set(sc, sc * 0.625, 1); bub.material.rotation = wob || 0;
  }
  const popIn = function(v, dur){ const x = clamp(v / dur, 0, 1); return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };  // back-out

  function update(t, state, dt){
    if (state !== last || t < t0) { last = state; t0 = t; }
    const tl = t - t0;
    rig.reset();
    rig.hipsMesh.scale.y = 0.19;
    cheeks[0].scale.set(0.165, 0.165, 0.17); cheeks[1].scale.set(0.165, 0.165, 0.17);
    cheeks[0].position.set(0.115, -0.01, -0.13); cheeks[1].position.set(-0.115, -0.01, -0.13);
    puffs[0].visible = puffs[1].visible = puffs[2].visible = false;
    crop.position.set(0, -0.13, 0.36); crop.rotation.set(0, -0.25, 0.5); crop.visible = true;
    flap.rotation.z = S(t * 13) * 0.25;
    horse.position.y = 0; horse.rotation.set(0, 0.55, 0); hHead.rotation.set(0, 0, 0);
    gleam.visible = false;
    let bubY = 0;

    if (state === 'selected') {
      TOON.freakOut(rig, tl);
      const j = S(tl * 28);
      cheeks[0].position.y += j * 0.04; cheeks[1].position.y -= j * 0.04;
      setBubble(TEX.ja, (1.2 + 0.18 * S(tl * 18)) * popIn(tl, 0.18), S(tl * 22) * 0.12);
      bubY = 0.25;
      crop.position.set(0.3 + tl * 0.2, 0.2 + Math.abs(S(tl * 5)) * 0.7, 0.3); crop.rotation.set(tl * 17, tl * 9, tl * 23);   // crop goes flying
      horse.position.y = Math.abs(S(tl * 8.5)) * 0.45; horse.rotation.y = 0.55 + tl * 12; hHead.rotation.x = S(tl * 25) * 0.3;
      gleam.visible = true; gleam.scale.setScalar(0.25);
    } else if (state === 'sniffed') {
      // arms stay crossed, but the bouncing turns into pure panic
      const k = bounce(t * 3.7, 0.9);
      crossArms(1);
      rig.root.position.x = S(t * 55) * 0.012;
      rig.head.rotation.set(0.22, S(t * 24) * 0.42, 0);
      rig.mouth('o'); rig.brows(0.5, 0.09); rig.eyeScale(1.25); rig.look(S(t * 7) * 0.4, -0.75);
      rig.earL.rotation.z = -0.9; rig.earR.rotation.z = 0.9;
      setBubble(TEX.nono, (1.05 + 0.08 * S(t * 23)) * popIn(tl, 0.15), S(t * 31) * 0.07);
      hHead.rotation.x = S(t * 30) * 0.08;
      void k;
    } else if (state === 'celebrate') {
      TOON.emote(rig, 'robot', t);
      // even while doing the robot the backside keeps going
      const f = t * 2.3 - Math.floor(t * 2.3), d = 0.07 * (1 - S(PI * f));
      rig.hips.position.y -= d; rig.hips.position.z -= d * 0.8;
      plant(rig.legL, 0.2, 0.01, 0.03); plant(rig.legR, -0.2, 0.01, 0.03);
      cheeks[0].position.y += S(t * 14.4) * 0.03; cheeks[1].position.y -= S(t * 14.4) * 0.03;
      rig.mouth('smile'); rig.brows(-0.1, 0.05);
      setBubble(TEX.no, 0);
      crop.position.set(-0.3, -0.42, -0.02); crop.rotation.set(0, PI / 2, -1.2);    // crop hangs at his side
      hHead.rotation.x = S(t * 7.2) * 0.25; horse.position.y = Math.abs(S(t * 7.2)) * 0.08;
      gleam.visible = S(t * 3) > 0.6; gleam.scale.setScalar(0.2);
    } else {
      // ---- idle: NÖ. (bounce) NÖ. (bounce) NÖ. ... NUR DER REITER BRINGT DICH WEITER
      const u = ((t % 8.6) + 8.6) % 8.6, reiter = u >= 6.0;
      const rw = sstep(6.0, 6.25, u) * (1 - sstep(8.3, 8.55, u));      // pointing weight
      const k = bounce(t * 2.1, 1);
      crossArms(k * 0.5);
      // right arm un-crosses to point at the enormous pony
      if (rw > 0) {
        const a = rig.armR, tap = 0.12 * S(t * 12);
        const r0 = -0.25, f0 = 1.05, b0 = 1.1, w0 = -1.4;
        rig.arm('R', r0 + (0.75 - r0) * rw, f0 + (0.55 - f0) * rw, b0 + (1.95 + tap - b0) * rw, w0 + (-0.7 - w0) * rw);
        a.hand.rotation.set(0.5 * rw, 0, -0.9 * rw);
      }
      const v = u % 1.5, saying = !reiter && v > 0.03 && v < 0.95;
      if (reiter) {
        rig.head.rotation.set(-0.12 + 0.07 * S(t * 12), -0.18 * rw, 0.1 * rw);
        rig.mouth('open', 0.35 + 0.3 * Math.abs(S(t * 12))); rig.brows(-0.2, 0.07); rig.lids(0.25); rig.look(0.2, 0.1);
        setBubble(TEX.reiter, 1.22 * popIn(u - 6.0, 0.2) * (1 - sstep(8.35, 8.5, u)), S(t * 3) * 0.02);
        hHead.rotation.x = 0.25 * Math.abs(S(t * 6));     // the hobby horse agrees
      } else {
        const sh = saying ? S(v * 21) * 0.5 * (1 - sstep(0.6, 0.95, v)) : 0;
        rig.head.rotation.set(-0.2, sh, 0);
        if (saying && v < 0.6) rig.mouth('o'); else rig.mouth('frown');
        rig.brows(-0.3, 0.02); rig.lids(saying ? 0.8 : 0.42); rig.look(0.15, 0);
        setBubble(TEX.no, v < 1.0 ? popIn(v, 0.14) * (1 - sstep(0.92, 1.0, v)) : 0, S(v * 20) * 0.06 * (1 - sstep(0.2, 0.6, v)));
      }
      // gel gleam
      const g = (t % 2.6) / 0.5; gleam.visible = g < 1; if (g < 1) { gleam.scale.setScalar(0.24 * S(PI * g)); gleam.material.rotation = g * 1.5; }
      horse.rotation.x = -0.05 * k;
    }
    // bubble follows the head a little
    bub.position.set(0.33, 1.74 + rig.hips.position.y * 0.5 + rig.root.position.y * 0.6 + bubY, 0.1);
    rig.tick(t, 6.1);
  }

  const cheeseDecal = TOON.tex(256, 256, function(c, w, h){
    bigPony(c, 128, 112, 190);
    c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 64px "Arial Black", Impact, system-ui, sans-serif';
    c.lineWidth = 14; c.strokeStyle = '#14204a'; c.strokeText('NÖ.', 128, 214); c.fillStyle = CREAM; c.fillText('NÖ.', 128, 214);
  });

  update(0, 'idle', 0);
  return { group: group, update: update, cheeseDecal: cheeseDecal, theme: { primary: '#1c2b5e', accent: '#f5b921' } };
};
