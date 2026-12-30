// Baby S — tiny ginger baby consultant. Sits on his McKinsey cheese, hammers a laptop, proudly shows his bar-chart slide.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.babys = function(THREE, TOON){
  'use strict';
  const NAVY = 0x0b2a5b, GINGER = 0xff5a14, GINGER_D = 0xe8400a;
  const SC = 0.92, HR = 0.47, AK = 1.28, LEG = 0.3, TH = 0.46, TW = 1.1;
  const SITY = 0.18;                       // hips height (body units) when the nappy rests on the cheese
  const upL = 0.24 * AK, L2 = 0.22 * AK + 0.03;
  const PI = Math.PI, S = Math.sin, C = Math.cos;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  const group = new THREE.Group();
  const rig = TOON.mouse({ fur: 0xf0cfa8, belly: 0xfff3e2, shirt: 0xcfe4fa, shoe: null, scale: SC, legLen: LEG, armLen: AK, torsoH: TH, torsoW: TW, headR: HR, earR: 0.21, teeth: false, tailLen: 0.7 });
  group.add(rig.root);
  rig.mouthG.position.z = HR * 1.17;                  // kit workaround: the mouth arc sits inside the muzzle otherwise

  // ---- ginger hair: a proper quiff ----
  const gM = TOON.mat(GINGER), gD = TOON.mat(GINGER_D);
  const hair = TOON.group(rig.head, [0, HR * 0.79, 0.0]);
  const coneG = new THREE.ConeGeometry(1, 1, 10); coneG.translate(0, 0.5, 0);
  TOON.ball(gD, hair, [0, 0.0, -0.03], [0.28, 0.13, 0.27]);                                   // cap
  TOON.ball(gM, hair, [0, 0.05, 0.1], [0.2, 0.1, 0.13]);                                      // fringe roll
  const curl = TOON.group(hair, [0, 0.05, 0.1], [0.8, 0, 0]);
  TOON.mesh(coneG, gM, curl, [0, 0, 0], [0.12, 0.36, 0.12]);                                  // big front quiff
  TOON.mesh(coneG, gM, hair, [-0.12, 0.04, 0.07], [0.095, 0.28, 0.095], [0.55, 0, 0.5]);
  TOON.mesh(coneG, gM, hair, [0.12, 0.04, 0.07], [0.095, 0.28, 0.095], [0.55, 0, -0.5]);
  TOON.mesh(coneG, gD, hair, [0.03, 0.07, -0.04], [0.11, 0.27, 0.11], [-0.05, 0, -0.12]);
  TOON.mesh(coneG, gD, hair, [-0.07, 0.04, -0.14], [0.1, 0.2, 0.1], [-0.7, 0, 0.25]);
  TOON.mesh(coneG, gD, hair, [0.09, 0.04, -0.13], [0.09, 0.19, 0.09], [-0.6, 0, -0.4]);
  TOON.mesh(coneG, gM, hair, [0.07, 0.07, 0.17], [0.05, 0.17, 0.05], [1.25, 0, -0.35]);        // loose flick

  // ---- consultant kit: collar + navy tie ----
  const navyM = TOON.mat(NAVY), whiteM = TOON.mat(0xffffff);
  TOON.ball(whiteM, rig.spine, [0.085, TH * 0.86, 0.15], [0.085, 0.04, 0.06], [0.3, 0, -0.35]);
  TOON.ball(whiteM, rig.spine, [-0.085, TH * 0.86, 0.15], [0.085, 0.04, 0.06], [0.3, 0, 0.35]);
  const tie = TOON.group(rig.spine, [0, TH * 0.8, 0.2]);
  const knot = TOON.ball(navyM, tie, [0, 0, 0.01], [0.055, 0.045, 0.04]);
  const blade = TOON.group(tie, [0, -0.03, 0.02]);
  TOON.box(0.11, 0.2, 0.025, navyM, blade, [0, -0.1, 0.035], [0.12, 0, 0], 0.01);
  TOON.box(0.08, 0.08, 0.025, navyM, blade, [0, -0.2, 0.047], [0.12, 0, PI / 4], 0.008);
  const stripe = TOON.box(0.115, 0.03, 0.03, gM, blade, [0, -0.1, 0.036], [0.12, 0, 0.5], 0.008); stripe.userData.noOutline = true;

  // ---- nappy with safety pin ----
  TOON.ball(whiteM, rig.hips, [0, 0.02, 0], [0.31, 0.2, 0.28]);
  TOON.capsule(0.018, 0.07, TOON.glossy(0xffc41a, 80), rig.hips, [0.15, 0.1, 0.215], [0, 0, 1.2]);

  // ---- pacifier (lives in group space so it can fly off) ----
  const pacAnchor = TOON.group(rig.head, [0, -HR * 0.5, HR * 1.07]);
  const pac = TOON.group(group);
  TOON.ball(TOON.mat(0x2fb4ff), pac, [0, 0, 0], [0.16, 0.105, 0.04]);
  TOON.ball(TOON.mat(0xffffff), pac, [0, 0, 0.04], [0.05, 0.05, 0.035]);
  TOON.mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 14), gM, pac, [0, -0.05, 0.075], null, [0.5, 0, 0]);

  // ---- textures ----
  function mckDraw(c, w, h){
    c.clearRect(0, 0, w, h);
    const y0 = h * 0.24, hh = h * 0.52;
    c.fillStyle = '#ffffff'; c.fillRect(0, y0 - 8, w, hh + 16);
    c.fillStyle = '#0b2a5b'; c.fillRect(8, y0, w - 16, hh);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const fam = 'Georgia, "Times New Roman", "DejaVu Serif", "Liberation Serif", serif';
    let s = 170; c.font = 'bold ' + s + 'px ' + fam;
    while (c.measureText('McKinsey').width > w * 0.86 && s > 20) { s -= 4; c.font = 'bold ' + s + 'px ' + fam; }
    c.fillText('McKinsey', w / 2, y0 + hh * 0.34);
    let s2 = 110; c.font = 'bold ' + s2 + 'px ' + fam;
    while (c.measureText('& Company').width > w * 0.78 && s2 > 20) { s2 -= 4; c.font = 'bold ' + s2 + 'px ' + fam; }
    c.fillText('& Company', w / 2, y0 + hh * 0.74);
  }
  const cheeseDecal = TOON.tex(512, 512, mckDraw);
  const slideTex = TOON.tex(512, 330, function(c, w, h){
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0b2a5b'; c.fillRect(0, 0, w, 70);
    c.fillStyle = '#fff'; c.font = '900 46px "Arial Black", Impact, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText('SYNERGIEN', 18, 38);
    const bx = [40, 150, 260, 370], bh = [60, 105, 150, 215];
    for (let i = 0; i < 4; i++) { c.fillStyle = i === 3 ? '#ff5a14' : '#0b2a5b'; c.fillRect(bx[i], h - 22 - bh[i], 84, bh[i]); }
    c.fillStyle = '#0b2a5b'; c.fillRect(20, h - 24, w - 40, 8);
    c.strokeStyle = '#ff5a14'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(60, 200); c.lineTo(190, 150); c.lineTo(300, 110); c.lineTo(350, 88); c.stroke();
    c.fillStyle = '#ff5a14'; c.beginPath(); c.moveTo(380, 74); c.lineTo(338, 70); c.lineTo(356, 110); c.closePath(); c.fill();
    c.fillStyle = '#0b2a5b'; c.font = '900 44px "Arial Black", Impact, sans-serif'; c.fillText('+300%', 22, 108);
  });
  const keysTex = TOON.tex(256, 128, function(c, w, h){
    c.fillStyle = '#3a4252'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e9edf3';
    for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) c.fillRect(8 + i * 24.4, 8 + r * 22, 19, 16);
    c.fillRect(70, 98, 116, 20);
  });

  // ---- laptop (group space; screen faces local +Z, hinge at the back) ----
  const lap = TOON.group(group);
  const silver = TOON.mat(0xd5dae2);
  TOON.box(0.4, 0.03, 0.27, silver, lap, [0, 0.015, 0], null, 0.012);
  TOON.decal(keysTex, 0.34, 0.18, lap, [0, 0.032, 0.01], [-PI / 2, 0, 0]);
  const lid = TOON.group(lap, [0, 0.03, -0.125]);
  TOON.box(0.4, 0.28, 0.026, silver, lid, [0, 0.14, 0], null, 0.012);
  TOON.decal(slideTex, 0.36, 0.235, lid, [0, 0.142, 0.0145]);
  TOON.decal(cheeseDecal, 0.36, 0.36, lid, [0, 0.142, -0.0145], [0, PI, 0]);

  TOON.outline(group);

  // ---- helpers (no per-frame allocation) ----
  const _t = new THREE.Vector3(), _h = new THREE.Vector3(), _v = new THREE.Vector3(), _p0 = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qi = new THREE.Quaternion();
  const _e = new THREE.Euler(), _m = new THREE.Matrix4(), _X = new THREE.Vector3(1, 0, 0);
  // two-bone IK: put the wrist of `arm` at a point given in group-local space
  function reach(arm, x, y, z, swivel){
    const sh = arm.sh, par = sh.parent;
    _t.set(x, y, z); group.localToWorld(_t);
    par.updateWorldMatrix(true, false); par.worldToLocal(_t); _t.sub(sh.position);
    const d = clamp(_t.length(), Math.abs(upL - L2) + 0.02, (upL + L2) * 0.995);
    const bend = PI - Math.acos(clamp((upL * upL + L2 * L2 - d * d) / (2 * upL * L2), -1, 1));
    arm.el.rotation.set(-bend, 0, 0);
    _h.set(0, -upL - L2 * C(bend), L2 * S(bend)).normalize(); _t.normalize();
    _q.setFromUnitVectors(_h, _t);
    if (swivel) { _q2.setFromAxisAngle(_t, swivel * arm.side); _q.premultiply(_q2); }
    sh.quaternion.copy(_q);
  }
  // point the fingers: hand orientation = group orientation * Rx(pitch), blended by w
  function handAim(arm, pitch, w){
    group.getWorldQuaternion(_qa); _q2.setFromAxisAngle(_X, pitch); _qa.multiply(_q2);
    arm.el.getWorldQuaternion(_qb).invert().multiply(_qa);
    arm.hand.quaternion.slerpQuaternions(_qi, _qb, w);
  }
  function legSit(l, k, fwd, spread, knee, footRx){
    _qa.copy(l.hip.quaternion);
    _e.set(-fwd, l.side * spread, 0, 'YXZ'); _qb.setFromEuler(_e);
    l.hip.quaternion.copy(_qa).slerp(_qb, k);
    l.knee.rotation.x += (knee - l.knee.rotation.x) * k;
    l.foot.rotation.x += (footRx - l.foot.rotation.x) * k;
  }
  function lapPoint(x, y, z, out){ out.set(x, y, z); lap.updateWorldMatrix(true, false); lap.localToWorld(out); group.worldToLocal(out); return out; }

  // laptop pose state (smoothed)
  const LP = { x: 0, y: 0.02, z: 0.52, rx: 0, ry: PI, rz: 0, lid: -0.3, s: 1 };
  function lapTo(x, y, z, rx, ry, rz, ld, s, a){
    LP.x += (x - LP.x) * a; LP.y += (y - LP.y) * a; LP.z += (z - LP.z) * a;
    LP.rx += (rx - LP.rx) * a; LP.ry += (ry - LP.ry) * a; LP.rz += (rz - LP.rz) * a;
    LP.lid += (ld - LP.lid) * a; LP.s += (s - LP.s) * a;
    lap.position.set(LP.x, LP.y, LP.z); lap.rotation.set(LP.rx, LP.ry, LP.rz, 'YXZ'); lap.scale.setScalar(LP.s); lid.rotation.x = LP.lid;
  }

  let prev = null, st = 0, sit = 1, pacOut = false;
  const LAPY = 0.085, LAPZ = 0.52, LAPS = 1.4;

  function update(t, state, dt){
    dt = clamp(dt || 0.016, 0, 0.1);
    if (state !== prev) { prev = state; st = 0; } else st += dt;
    const sitting = state !== 'celebrate' && state !== 'selected';
    sit += ((sitting ? 1 : 0) - sit) * (1 - Math.exp(-11 * dt));
    group.updateWorldMatrix(true, false);
    const a = 1 - Math.exp(-13 * dt);

    rig.reset();
    let suck = 1 + 0.07 * S(t * 9);
    pacOut = false;

    if (state === 'celebrate') {
      TOON.emote(rig, 'floss', t);
      rig.mouth('flat');
      rig.head.rotation.z = S(t * 7.2) * 0.14;
      lapTo(0.62, 0.0, 0.6, -0.1, 0.35, 0, -0.3, 1.4, a);
      suck = 1 + 0.12 * S(t * 14.4);
    } else if (state === 'selected') {
      TOON.freakOut(rig, st);
      // laptop is launched and tumbles overhead
      const up = smooth(0, 0.35, st);
      lapTo(S(st * 3.1) * 0.75, 0.2 + up * 2.0 + S(st * 7) * 0.22, 0.15 + C(st * 3.1) * 0.5, st * 10, PI + st * 6.5, S(st * 5) * 0.6, -0.5, 1.15, 1 - Math.exp(-22 * dt));
      pacOut = true;
    } else if (state === 'sniffed') {
      TOON.nervous(rig, t);
      const duck = 0.5 + 0.5 * S(t * 3.3);
      rig.spine.rotation.x = -0.08 + duck * 0.06; rig.head.rotation.x = 0.1 + duck * 0.08;
      rig.look(S(t * 6) * 0.45, -0.75); rig.brows(-0.55, 0.1); rig.eyeScale(1.22);
      // laptop becomes a shield: logo side to the rat, eyes peek over the rim
      lapTo(S(t * 47) * 0.006, 0.4 + duck * 0.04, 0.55, 0.0, PI, 0, -0.06, 1.4, a);
      suck = 1 + 0.22 * S(t * 42);
    } else {
      // ---------------- idle ----------------
      const c8 = t % 8, odd = Math.floor(t / 8) % 2 === 1;
      const sw = smooth(4.5, 4.95, c8) * (1 - smooth(6.9, 7.35, c8));      // "TA-DAA" slide reveal
      const aw = smooth(1.5, 1.8, c8) * (1 - smooth(2.9, 3.2, c8));        // tie adjust (every cycle)
      const tw = 1 - sw;
      const hop = 4 * sw * (1 - sw);
      lapTo(0, LAPY + hop * 0.25 + sw * 0.02, LAPZ + sw * 0.06, -0.33, PI * (1 - sw) * (odd ? -1 : 1), 0, -0.2 + 0.1 * sw, LAPS + 0.3 * sw, 1 - Math.exp(-18 * dt));
      // body: hunched over the keyboard, leaning back with pride for the reveal
      rig.spine.rotation.x = 0.26 * tw * (1 - aw * 0.7) - 0.16 * sw;
      rig.spine.rotation.z = S(t * 1.3) * 0.03;
      rig.head.rotation.x = 0.06 * tw * (1 - aw) - 0.12 * sw + S(t * 22) * 0.012 * tw;
      rig.head.rotation.z = S(t * 2.1) * 0.06 + sw * S(t * 5) * 0.1 + aw * 0.12;
      rig.head.rotation.y = S(t * 0.7) * 0.08 * tw;
      rig.look(S(t * 3.1) * 0.25 * tw * (1 - aw), -0.65 * tw * (1 - aw));
      rig.brows(0.18 * tw * (1 - aw) - 0.2 * sw, 0.02 + 0.07 * sw + 0.05 * aw);
      rig._lid = 0;
      rig.eyeScale(1 + 0.12 * sw);
      rig.mouth('smile');
      rig.earL.rotation.z = -0.25 - sw * 0.25 * (0.5 + 0.5 * S(t * 12)); rig.earR.rotation.z = 0.25 + sw * 0.25 * (0.5 + 0.5 * S(t * 12));
      suck = 1 + 0.07 * S(t * 9) + aw * 0.08 * S(t * 20);
    }

    // ---- sitting pose (blended so getting up / sitting down does not pop) ----
    const k = state === 'selected' ? 0 : sit;
    if (k > 0.002) {
      rig.hips.position.y += (SITY - rig.hips.position.y) * k;
      rig.hips.position.x *= (1 - k);
      const wig = state === 'sniffed' ? S(t * 40) * 0.05 : S(t * 2.4) * 0.05;
      legSit(rig.legL, k, 1.52, 0.66 + wig, 0.1, 0.25 + S(t * 3.1) * 0.2);
      legSit(rig.legR, k, 1.52, 0.66 - wig, 0.1, 0.25 + S(t * 3.1 + 2) * 0.2);
    }
    // pop of squash and stretch on every state change
    const popk = Math.exp(-7 * st) * C(st * 17) * 0.16;
    if (state !== 'selected') { rig.root.scale.y *= 1 + popk; rig.root.scale.x *= 1 - popk * 0.5; rig.root.scale.z *= 1 - popk * 0.5; }

    // ---- hands ----
    if (state === 'idle') {
      const c8 = t % 8;
      const sw = smooth(4.5, 4.95, c8) * (1 - smooth(6.9, 7.35, c8));
      const aw = smooth(1.5, 1.8, c8) * (1 - smooth(2.9, 3.2, c8));
      const tw = (1 - sw);
      // typing targets on the keyboard (laptop local, user side is local +Z)
      const tapL = Math.max(0, S(t * 23)) * 0.04, tapR = Math.max(0, S(t * 23 + 2.4)) * 0.04;
      lapPoint(-0.085 + S(t * 3.3) * 0.03, 0.105 + tapL, 0.07, _v);          // world-left of laptop is local -X because it is turned
      let lx = _v.x, ly = _v.y, lz = _v.z;
      lapPoint(0.085 + S(t * 2.7) * 0.03, 0.105 + tapR, 0.07, _v);
      let rx = _v.x, ry = _v.y, rz = _v.z;
      if (lx < rx) { const ax = lx, ay = ly, az = lz; lx = rx; ly = ry; lz = rz; rx = ax; ry = ay; rz = az; }
      // TA-DAA: both arms thrown up and out
      const wv = S(t * 11) * 0.05;
      lx += (0.6 - lx) * sw; ly += (0.98 + wv - ly) * sw; lz += (0.12 - lz) * sw;
      rx += (-0.6 - rx) * sw; ry += (0.98 - wv - ry) * sw; rz += (0.12 - rz) * sw;
      // tie adjust with the right hand (viewer's left)
      knot.getWorldPosition(_v); group.worldToLocal(_v);
      const kx = _v.x - 0.08, ky = _v.y - 0.07 + S(t * 15) * 0.012, kz = _v.z + 0.085;
      rx += (kx - rx) * aw; ry += (ky - ry) * aw; rz += (kz - rz) * aw;
      reach(rig.armL, lx, ly, lz, 0.5);
      reach(rig.armR, rx, ry, rz, 0.5 + aw * 0.5);
      handAim(rig.armL, -PI / 2 + 0.75, tw * sit);
      handAim(rig.armR, -PI / 2 + 0.75, tw * (1 - aw) * sit);
      tie.rotation.z = aw * S(t * 15) * 0.12;
    } else {
      tie.rotation.z = 0;
      if (state === 'sniffed') {
        lapPoint(-0.2, 0.1, -0.1, _v); const ax = _v.x, ay = _v.y, az = _v.z;
        lapPoint(0.2, 0.1, -0.1, _v);
        if (ax > _v.x) { reach(rig.armL, ax, ay, az, 0.6); reach(rig.armR, _v.x, _v.y, _v.z, 0.6); }
        else { reach(rig.armR, ax, ay, az, 0.6); reach(rig.armL, _v.x, _v.y, _v.z, 0.6); }
      }
    }
    // tie + hair secondary motion
    blade.rotation.x = state === 'selected' ? -1.2 + S(st * 20) * 0.5 : (state === 'celebrate' ? S(t * 7.2) * 0.25 : 0);
    blade.rotation.z = state === 'celebrate' ? S(t * 7.2) * 0.5 : (state === 'selected' ? S(st * 17) * 0.6 : 0);
    const bounce = state === 'idle' ? S(t * 23) * 0.035 : (state === 'sniffed' ? S(t * 50) * 0.05 : S(t * 14) * 0.14);
    hair.rotation.x = bounce; curl.rotation.x = bounce * 2.2 + S(t * 3) * 0.08; curl.rotation.z = S(t * 2.2) * 0.12;

    rig.tick(t, 4);

    // ---- pacifier ----
    if (!pacOut) {
      pacAnchor.updateWorldMatrix(true, false);
      _m.copy(group.matrixWorld).invert().multiply(pacAnchor.matrixWorld);
      _m.decompose(pac.position, pac.quaternion, pac.scale);
      pac.scale.multiplyScalar(suck); pac.visible = true;
      _p0.copy(pac.position);
    } else {
      // plop! shoots out of the mouth, spinning
      const g = st;
      pac.position.set(_p0.x + 0.9 * g, _p0.y + 3.4 * g - 4.6 * g * g, _p0.z + 1.3 * g);
      pac.rotation.set(g * 14, g * 9, 0); pac.scale.setScalar(SC);
      pac.visible = pac.position.y > -1.2;
    }
  }

  return { group: group, _raw: update, update: function(t, state, dt){ try { update(t, state, dt); } catch (e) { /* never throw */ } }, cheeseDecal: cheeseDecal, theme: { primary: '#0b2a5b', accent: '#ff5a14' } };
};
