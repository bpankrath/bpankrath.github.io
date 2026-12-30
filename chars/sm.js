// SM — the smooth operator. Sits on his cheese in a silk robe and strokes his own thighs with relish ("gunnen"), non-stop.
window.CHARACTERS = window.CHARACTERS || {};
window.CHARACTERS.sm = function(THREE, TOON){
  'use strict';
  const PURPLE = 0x5b2a9a, GOLD = 0xffc21f;
  const HR = 0.4, AK = 1.25, LEG = 0.56, TH = 0.52, SC = 1.0;
  const SITY = 0.16, ROOTZ = -0.24;
  const upL = 0.24 * AK, L2 = 0.22 * AK + 0.03, thL = LEG * 0.5;
  const PI = Math.PI, S = Math.sin, C = Math.cos;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  const group = new THREE.Group();
  const rig = TOON.mouse({ fur: 0x6a657d, belly: 0xcfc8dc, shirt: PURPLE, pants: PURPLE, shoe: GOLD, scale: SC, legLen: LEG, armLen: AK, torsoH: TH, headR: HR, earR: 0.19, tailLen: 1.1 });
  group.add(rig.root);
  rig.bellyMesh.visible = true;
  rig.mouthG.position.z = HR * 1.17;                  // kit workaround: the smile arc sits inside the muzzle otherwise                       // open robe: chest fur shows

  const goldM = TOON.glossy(GOLD, 60), purM = TOON.mat(PURPLE), lilM = TOON.mat(0x8f5fd6);
  // robe skirt + belt + gold lapels
  // proper thighs worth stroking
  const furM = rig.mats.fur;
  TOON.capsule(0.098, thL - 0.05, furM, rig.legL.hip, [0, -thL / 2 - 0.01, 0]);
  TOON.capsule(0.098, thL - 0.05, furM, rig.legR.hip, [0, -thL / 2 - 0.01, 0]);
  TOON.capsule(0.08, thL - 0.05, furM, rig.legL.knee, [0, -thL / 2 + 0.01, 0]);
  TOON.capsule(0.08, thL - 0.05, furM, rig.legR.knee, [0, -thL / 2 + 0.01, 0]);
  TOON.mesh(new THREE.TorusGeometry(0.238, 0.03, 6, 20), lilM, rig.spine, [0, 0.085, 0], [1, 0.9, 1], [PI / 2, 0, 0]);
  TOON.ball(lilM, rig.spine, [0.13, 0.085, 0.2], [0.05, 0.04, 0.04]);
  TOON.capsule(0.022, 0.09, lilM, rig.spine, [0.17, 0.03, 0.2], [0.3, 0, 0.9]);
  TOON.capsule(0.034, 0.34, lilM, rig.spine, [0.085, 0.3, 0.2], [-0.22, 0, -0.36]);
  TOON.capsule(0.034, 0.34, lilM, rig.spine, [-0.085, 0.3, 0.2], [-0.22, 0, 0.36]);
  // gold chain + medallion
  TOON.mesh(new THREE.TorusGeometry(0.2, 0.024, 6, 20), goldM, rig.chest, [0, -0.07, 0.085], [1, 1.1, 1], [PI / 2 + 0.62, 0, 0]);
  const pend = TOON.group(rig.chest, [0, -0.2, 0.27]);
  const med = TOON.mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 16), goldM, pend, [0, -0.07, 0.0], null, [PI / 2, 0, 0]);
  med.userData.outline = 0.8;
  const medTex = TOON.tex(64, 64, function(c){ c.clearRect(0, 0, 64, 64); c.fillStyle = '#7a4a00'; c.font = '900 50px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 32, 35); });
  TOON.decal(medTex, 0.14, 0.14, pend, [0, -0.07, 0.016]);
  // slicked-back hair
  const hairM = TOON.mat(0x2a2140);
  const coneG = new THREE.ConeGeometry(1, 1, 9); coneG.translate(0, 0.5, 0);
  TOON.ball(hairM, rig.head, [0, HR * 0.74, -HR * 0.1], [HR * 0.7, HR * 0.36, HR * 0.78], [-0.15, 0, 0]);        // gelled cap
  TOON.mesh(coneG, hairM, rig.head, [0, HR * 0.9, HR * 0.3], [0.15, 0.5, 0.13], [-1.0, 0, 0]);                    // slicked-back spikes
  TOON.mesh(coneG, hairM, rig.head, [-0.11, HR * 0.86, HR * 0.24], [0.12, 0.42, 0.11], [-1.05, 0, 0.3]);
  TOON.mesh(coneG, hairM, rig.head, [0.11, HR * 0.86, HR * 0.24], [0.12, 0.42, 0.11], [-1.05, 0, -0.3]);
  TOON.mesh(coneG, hairM, rig.head, [0, HR * 0.7, -HR * 0.3], [0.13, 0.36, 0.12], [-1.35, 0, 0]);
  TOON.ball(hairM, rig.head, [0, HR * 0.93, HR * 0.4], [HR * 0.5, HR * 0.2, HR * 0.24]);                           // front roll
  TOON.capsule(0.035, 0.1, hairM, rig.head, [HR * 0.88, HR * 0.22, HR * 0.38], [0.2, 0, 0.1]);                     // sideburns
  TOON.capsule(0.035, 0.1, hairM, rig.head, [-HR * 0.88, HR * 0.22, HR * 0.38], [0.2, 0, -0.1]);
  // gold earring
  TOON.mesh(new THREE.TorusGeometry(0.035, 0.011, 5, 10), goldM, rig.earL, [0.13, 0.03, 0.03], null, [0, 0.4, 0]);
  // sweat drop (sniffed only)
  const sweat = TOON.ball(TOON.mat(0x8fe0ff), rig.head, [HR * 0.8, HR * 0.3, HR * 0.55], [0.045, 0.065, 0.045]);
  sweat.visible = false;

  const cheeseDecal = TOON.tex(512, 512, function(c, w, h){
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#ffc21f'; c.beginPath(); c.arc(256, 256, 222, 0, PI * 2); c.fill();
    c.fillStyle = '#4a1f85'; c.beginPath(); c.arc(256, 256, 198, 0, PI * 2); c.fill();
    c.strokeStyle = '#ffc21f'; c.lineWidth = 6; c.beginPath(); c.arc(256, 256, 176, 0, PI * 2); c.stroke();
    c.fillStyle = '#ffc21f'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'italic bold 230px Georgia, "Times New Roman", "DejaVu Serif", serif'; c.fillText('SM', 250, 268);
  });

  TOON.outline(group);

  // ---- helpers ----
  const _t = new THREE.Vector3(), _h = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
  const _e = new THREE.Euler(), _X = new THREE.Vector3(1, 0, 0);
  function reachWorld(arm, swivel){            // target in _t (world)
    const sh = arm.sh, par = sh.parent;
    par.updateWorldMatrix(true, false); par.worldToLocal(_t); _t.sub(sh.position);
    const d = clamp(_t.length(), Math.abs(upL - L2) + 0.02, (upL + L2) * 0.995);
    const bend = PI - Math.acos(clamp((upL * upL + L2 * L2 - d * d) / (2 * upL * L2), -1, 1));
    arm.el.rotation.set(-bend, 0, 0);
    _h.set(0, -upL - L2 * C(bend), L2 * S(bend)).normalize(); _t.normalize();
    _q.setFromUnitVectors(_h, _t);
    if (swivel) { _q2.setFromAxisAngle(_t, swivel * arm.side); _q.premultiply(_q2); }
    sh.quaternion.copy(_q);
  }
  // hand glides along the top of the thigh: u = 0 at the hip .. 1 at the knee (and a bit beyond)
  function stroke(arm, leg, u, press){
    leg.hip.updateWorldMatrix(true, false);
    _t.set(-leg.side * 0.01, -u * thL, (u > 1 ? 0.175 - (u - 1) * 0.05 : 0.175) - press * 0.012); leg.hip.localToWorld(_t);
    reachWorld(arm, 0.75);
    leg.hip.getWorldQuaternion(_qa); _q2.setFromAxisAngle(_X, 0.12); _qa.multiply(_q2);
    arm.el.getWorldQuaternion(_qb).invert().multiply(_qa);
    arm.hand.quaternion.copy(_qb);
  }
  function legSit(l, k, fwd, spread, knee, footRx){
    _qa.copy(l.hip.quaternion);
    _e.set(-fwd, l.side * spread, 0, 'YXZ'); _qb.setFromEuler(_e);
    l.hip.quaternion.copy(_qa).slerp(_qb, k);
    l.knee.rotation.x += (knee - l.knee.rotation.x) * k;
    l.foot.rotation.x += (footRx - l.foot.rotation.x) * k;
  }

  let prev = null, st = 0, sit = 1, ph = 0, lastT = null, wink = 0;
  const U0 = 0.2, U1 = 1.85;

  function update(t, state, dt){
    dt = clamp(dt || 0.016, 0, 0.1);
    if (state !== prev) { prev = state; st = 0; } else st += dt;
    const sitting = state === 'idle' || state === 'sniffed';
    sit += ((sitting ? 1 : 0) - sit) * (1 - Math.exp(-10 * dt));
    group.updateWorldMatrix(true, false);

    // stroke phase: integrates so it can freeze (sniffed) or go triple speed (selected) without jumping
    const speed = state === 'sniffed' ? 0 : (state === 'selected' ? 3 : 1);
    if (state === 'idle' || state === 'celebrate') ph = t * 1.55; else ph += dt * 1.55 * speed;
    // drift between "both together" and "alternating"
    const alt = PI * smooth(-0.25, 0.25, S(t * 0.23));
    const uL = 0.5 - 0.5 * C(ph), uR = 0.5 - 0.5 * C(ph + alt);
    const avg = (uL + uR) * 0.5;

    rig.reset();
    wink = 0; sweat.visible = false;
    let doStroke = true, legK = sit;

    if (state === 'celebrate') {
      TOON.emote(rig, 'carlton', t);
      rig._lid = 0.35; rig.mouth('smirk'); rig.brows(-0.1, 0.05);
      doStroke = sit > 0.5;
    } else if (state === 'selected') {
      TOON.freakOut(rig, st);
      legK = 1;                                 // legs shot forward in mid-air so he can keep stroking
    } else if (state === 'sniffed') {
      // frozen mid-stroke. Only the eyes move.
      rig.root.position.x = S(t * 60) * 0.006;
      rig.spine.rotation.x = -0.22 + 0.8 * avg; rig.chest.rotation.z = (uL - uR) * 0.1; rig.chest.rotation.y = (uR - uL) * 0.4;
      rig.head.rotation.x = 0.08; rig.head.rotation.y = 0;
      rig.mouth('flat'); rig.brows(-0.45, 0.1); rig.eyeScale(1.28);
      const dart = smooth(0.1, 0.5, st);
      rig.look(S(t * 5) * 0.25 * dart, -0.8 * dart);
      rig.earL.rotation.z = -0.25 - 0.75 * dart; rig.earR.rotation.z = 0.25 + 0.75 * dart;
      sweat.visible = true; const sd = (st * 0.7) % 1;
      sweat.position.set(HR * (0.86 - 0.08 * sd), HR * (0.45 - 0.9 * sd), HR * 0.5); sweat.scale.set(0.045, 0.065 * (0.6 + sd * 0.6), 0.045);
    } else {
      // ---------------- idle: gunnen ----------------
      const c7 = t % 7;
      const g = smooth(4.9, 5.4, c7) * (1 - smooth(6.5, 6.9, c7));          // the knowing nod + wink at the viewer
      const gk = clamp((c7 - 5.2) / 1.4, 0, 1);
      const bliss = 1 - avg;                                                // hands coming back up to the hips = peak relish
      rig.spine.rotation.x = -0.22 + 0.8 * avg;
      rig.spine.rotation.z = S(t * 0.8) * 0.04;
      rig.chest.rotation.z = (uL - uR) * 0.12;
      rig.chest.rotation.y = (uR - uL) * 0.4;
      rig.head.rotation.x = (-0.3 * bliss + 0.02) * (1 - g) + g * (0.05 + 0.3 * S(gk * PI) * S(gk * PI));
      rig.head.rotation.z = (S(t * 0.8) * 0.16) * (1 - g) + g * 0.1;
      rig.head.rotation.y = (S(t * 0.47) * 0.28) * (1 - g);
      rig._lid = (0.5 + 0.32 * bliss) * (1 - g) + g * 0.42;
      rig.look(S(t * 0.6) * 0.2 * (1 - g), (-0.2 - 0.3 * avg) * (1 - g));
      rig.brows(-0.3, 0.07 + 0.04 * bliss + g * 0.03);
      rig.browL.position.y += 0.035 + g * 0.03;                             // one cocky eyebrow
      if (g > 0.5) rig.mouth('smirk'); else if (bliss > 0.8) rig.mouth('open', 0.35); else rig.mouth('smile');
      wink = smooth(0.45, 0.55, gk) * (1 - smooth(0.8, 0.92, gk)) * (g > 0.5 ? 1 : 0);
      rig.earL.rotation.z = -0.25 - bliss * 0.25; rig.earR.rotation.z = 0.25 + bliss * 0.25;
    }

    // ---- sitting pose ----
    if (legK > 0.002) {
      if (state !== 'selected') {
        rig.hips.position.y += (SITY - rig.hips.position.y) * legK;
        rig.hips.position.x *= (1 - legK);
        rig.root.position.z += ROOTZ * legK;
      }
      const fast = state === 'selected';
      const toeL = 0.45 + (fast ? S(st * 30) * 0.4 : 0.3 * uL), toeR = 0.45 + (fast ? S(st * 30 + 2) * 0.4 : 0.3 * uR);
      const kick = fast ? 0.22 : 0;
      legSit(rig.legL, legK, 1.5 - kick + (fast ? S(st * 22) * 0.2 : 0), 0.6, 0.08, state === 'sniffed' ? 0.1 : toeL);
      legSit(rig.legR, legK, 1.5 - kick - (fast ? S(st * 22) * 0.2 : 0), 0.6, 0.08, state === 'sniffed' ? 0.1 : toeR);
    }
    const popk = Math.exp(-7 * st) * C(st * 17) * 0.14;
    if (state !== 'selected') { rig.root.scale.y *= 1 + popk; rig.root.scale.x *= 1 - popk * 0.5; rig.root.scale.z *= 1 - popk * 0.5; }

    // ---- the hands: hip -> knee -> hip, forever ----
    if (doStroke && state !== 'celebrate') {
      stroke(rig.armL, rig.legL, U0 + (U1 - U0) * uL, S(ph * 2));
      stroke(rig.armR, rig.legR, U0 + (U1 - U0) * uR, S(ph * 2 + 1));
    }
    // chain medallion swings
    pend.rotation.z = state === 'selected' ? S(st * 19) * 0.9 : (state === 'celebrate' ? S(t * 3.6) * 0.5 : S(t * 1.55) * 0.12);
    pend.rotation.x = state === 'selected' ? -0.8 + S(st * 23) * 0.4 : -rig.spine.rotation.x * 0.8;

    rig.tick(t, 7);

    if (wink > 0.03) {                          // wink with the viewer-side eye
      const e = rig.eyeR; e.lid.visible = true; e.lid.position.y = HR * 0.1 - Math.max(wink, rig._lid || 0) * HR * 0.62;
    }
  }

  return { group: group, _raw: update, update: function(t, state, dt){ try { update(t, state, dt); } catch (e) { /* never throw */ } }, cheeseDecal: cheeseDecal, theme: { primary: '#5b2a9a', accent: '#ffc21f' } };
};
