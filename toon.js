// TOON kit — cel shading, ink outlines, and a rigged cartoon mouse.
// Global: window.TOON. Requires window.THREE (r160 UMD).
// Conventions: characters face +Z, feet at y=0, a standard mouse is ~1.55 units tall.
(function(){
'use strict';
const T = {};
const THREE = window.THREE;

// ---------- materials ----------
let _grad = null;
function gradientMap(){
  if (_grad) return _grad;
  const d = new Uint8Array([70, 70, 70, 255, 190, 190, 190, 255, 255, 255, 255, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
  _grad.generateMipmaps = false;
  _grad.needsUpdate = true;
  return _grad;
}
const _matCache = new Map();
// Cel-shaded material. opts: {map, transparent, opacity, side, emissive}
T.mat = function(color, opts){
  const key = !opts ? 'c' + color : null;
  if (key && _matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshToonMaterial(Object.assign({ color: color, gradientMap: gradientMap() }, opts || {}));
  if (key) _matCache.set(key, m);
  return m;
};
// Wet / oily / plastic look with a hard white highlight (for puffer vests, vapes, disco balls)
T.glossy = function(color, shininess){
  return new THREE.MeshPhongMaterial({ color: color, specular: 0xffffff, shininess: shininess || 140 });
};
// Unlit flat colour (pupils, screens, glowing tips)
T.flat = function(color, opts){
  return new THREE.MeshBasicMaterial(Object.assign({ color: color }, opts || {}));
};
T.INK = 0x1a1420;

// ---------- outlines (inverted hull, near-constant screen width) ----------
const _outlineMats = new Map();
function outlineMat(th){
  const k = th.toFixed(4);
  if (_outlineMats.has(k)) return _outlineMats.get(k);
  const m = new THREE.ShaderMaterial({
    uniforms: { thickness: { value: th }, color: { value: new THREE.Color(T.INK) } },
    vertexShader: 'uniform float thickness; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); float d = clamp(-mv.z, 2.0, 40.0); mv.xyz += n * thickness * d; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }',
    side: THREE.BackSide
  });
  _outlineMats.set(k, m);
  return m;
}
// Add ink outlines to every solid mesh under root. Call ONCE after building.
// Skip a mesh with mesh.userData.noOutline = true. Per-mesh width: mesh.userData.outline = 1.5 (multiplier).
T.outline = function(root, thickness){
  thickness = thickness || 0.0042;
  const list = [];
  root.traverse(function(o){
    if (!o.isMesh || o.userData.isOutline || o.userData.noOutline || o.userData.hasOutline) return;
    const m = o.material;
    if (!m || m.transparent || m.side === THREE.DoubleSide) return;
    const t = o.geometry && o.geometry.type;
    if (t === 'PlaneGeometry' || t === 'CircleGeometry' || t === 'RingGeometry' || t === 'ShapeGeometry') return;
    list.push(o);
  });
  list.forEach(function(o){
    const ol = new THREE.Mesh(o.geometry, outlineMat(thickness * (o.userData.outline || 1)));
    ol.userData.isOutline = true;
    ol.castShadow = false; ol.receiveShadow = false;
    ol.raycast = function(){};
    o.add(ol);
    o.userData.hasOutline = true;
  });
  return root;
};

// ---------- geometry helpers ----------
const _geo = new Map();
function cached(key, make){ if (!_geo.has(key)) _geo.set(key, make()); return _geo.get(key); }
T.sphereGeo = function(){ return cached('s', function(){ return new THREE.SphereGeometry(1, 18, 12); }); };
T.capGeo = function(r, len){ return cached('c' + r.toFixed(3) + '_' + len.toFixed(3), function(){ return new THREE.CapsuleGeometry(r, len, 5, 12); }); };
// Rounded box, centred at origin
T.rboxGeo = function(w, h, d, r){
  r = Math.min(r === undefined ? 0.04 : r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const iw = w - 2 * r, ih = h - 2 * r;
  const s = new THREE.Shape();
  s.moveTo(-iw / 2, -ih / 2); s.lineTo(iw / 2, -ih / 2); s.lineTo(iw / 2, ih / 2); s.lineTo(-iw / 2, ih / 2); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, steps: 1 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  g.computeVertexNormals();
  return g;
};
// Mesh shortcut: T.mesh(geo, mat, parent, [x,y,z], [sx,sy,sz] | s, [rx,ry,rz])
T.mesh = function(geo, mat, parent, pos, scale, rot){
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scale !== undefined && scale !== null) { if (typeof scale === 'number') m.scale.setScalar(scale); else m.scale.set(scale[0], scale[1], scale[2]); }
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
};
T.ball = function(mat, parent, pos, scale, rot){ return T.mesh(T.sphereGeo(), mat, parent, pos, scale, rot); };
T.capsule = function(r, len, mat, parent, pos, rot){ return T.mesh(T.capGeo(r, len), mat, parent, pos, null, rot); };
T.box = function(w, h, d, mat, parent, pos, rot, r){ return T.mesh(T.rboxGeo(w, h, d, r), mat, parent, pos, null, rot); };
T.group = function(parent, pos, rot){
  const g = new THREE.Group();
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  if (parent) parent.add(g);
  return g;
};

// ---------- canvas textures / decals ----------
// T.tex(w, h, (ctx, w, h) => {...}) -> sRGB CanvasTexture
T.tex = function(w, h, draw){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  draw(ctx, w, h);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
};
// Flat unlit textured quad (logos, screens, signs). Faces +Z. No outline.
T.decal = function(tex, w, h, parent, pos, rot){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.userData.noOutline = true;
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.renderOrder = 2;
  if (parent) parent.add(m);
  return m;
};
// Camera-facing sprite (smoke puffs, tears, sparkles, speech bubbles)
T.sprite = function(tex, w, h, parent, pos){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(w, h, 1);
  if (pos) s.position.set(pos[0], pos[1], pos[2]);
  if (parent) parent.add(s);
  return s;
};
// Comic speech bubble texture with text
T.bubbleTex = function(text, opts){
  opts = opts || {};
  return T.tex(512, 256, function(c, w, h){
    c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 12; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(60, 20); c.lineTo(452, 20); c.quadraticCurveTo(496, 20, 496, 64); c.lineTo(496, 150); c.quadraticCurveTo(496, 194, 452, 194);
    c.lineTo(200, 194); c.lineTo(130, 244); c.lineTo(146, 194); c.lineTo(60, 194); c.quadraticCurveTo(16, 194, 16, 150); c.lineTo(16, 64); c.quadraticCurveTo(16, 20, 60, 20);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = opts.color || '#1a1420'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = opts.size || 84; c.font = '900 ' + size + 'px "Arial Black", Impact, system-ui, sans-serif';
    while (c.measureText(text).width > 440 && size > 20) { size -= 4; c.font = '900 ' + size + 'px "Arial Black", Impact, system-ui, sans-serif'; }
    c.fillText(text, 256, 108);
  });
};
// Soft cartoon puff texture (smoke/steam)
let _puff = null;
T.puffTex = function(){
  if (_puff) return _puff;
  _puff = T.tex(128, 128, function(c){
    c.fillStyle = '#fff'; c.strokeStyle = '#1a1420'; c.lineWidth = 6;
    c.beginPath();
    const pts = [[44, 50, 26], [78, 44, 28], [92, 74, 24], [62, 86, 28], [36, 76, 22]];
    pts.forEach(function(p){ c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, Math.PI * 2); });
    c.stroke(); c.fill();
  });
  return _puff;
};

// ---------- lights (shared by test harness and final scene) ----------
T.lights = function(scene){
  const amb = new THREE.AmbientLight(0xffffff, 1.15);
  scene.add(amb);
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(5, 11, 7);
  scene.add(key);
  return { amb: amb, key: key };
};

// ---------- the rigged toon mouse ----------
// opts (all optional):
//  fur, belly, skin (ears/nose/tail pink), shirt (torso+upper arms colour), pants (hips+thigh colour),
//  glove (hand colour, default white), shoe (colour or null for bare pink feet),
//  scale (overall), legLen (0.34), armLen (1.0 multiplier), torsoH (0.5), torsoW (1.0 mult), headR (0.37),
//  earR (0.2), lanky (bool: thinner + longer limbs), teeth (bool buck teeth), tailLen (1.0)
T.mouse = function(opts){
  opts = opts || {};
  const fur = opts.fur !== undefined ? opts.fur : 0x9a8f8a;
  const bellyC = opts.belly !== undefined ? opts.belly : 0xf3e6d6;
  const skin = opts.skin !== undefined ? opts.skin : 0xff9db5;
  const furM = T.mat(fur), bellyM = T.mat(bellyC), skinM = T.mat(skin);
  const shirtM = opts.shirt !== undefined ? T.mat(opts.shirt) : furM;
  const pantsM = opts.pants !== undefined ? T.mat(opts.pants) : furM;
  const gloveM = T.mat(opts.glove !== undefined ? opts.glove : 0xffffff);
  const shoeM = opts.shoe !== undefined && opts.shoe !== null ? T.mat(opts.shoe) : skinM;
  const ink = T.flat(T.INK), white = T.flat(0xffffff);
  const legLen = opts.legLen || 0.34, armK = opts.armLen || 1, torsoH = opts.torsoH || 0.5, torsoW = opts.torsoW || 1, headR = opts.headR || 0.4, earR = opts.earR || 0.2;
  const limbR = opts.lanky ? 0.042 : 0.052;

  const rig = { opts: opts, mats: { fur: furM, belly: bellyM, skin: skinM, shirt: shirtM, pants: pantsM, glove: gloveM, shoe: shoeM } };
  const root = rig.root = new THREE.Group();
  const body = rig.body = T.group(root);            // scaled container
  body.scale.setScalar(opts.scale || 1);
  const hips = rig.hips = T.group(body, [0, legLen + 0.06, 0]);
  rig.hipsMesh = T.ball(pantsM, hips, [0, 0.04, 0], [0.25 * torsoW, 0.19, 0.22 * torsoW]);

  // spine / torso (pear shape)
  const spine = rig.spine = T.group(hips, [0, 0.06, 0]);
  rig.torsoMesh = T.ball(shirtM, spine, [0, torsoH * 0.46, 0], [0.26 * torsoW, torsoH * 0.62, 0.23 * torsoW]);
  rig.bellyMesh = T.ball(bellyM, spine, [0, torsoH * 0.36, 0.075 * torsoW], [0.19 * torsoW, torsoH * 0.44, 0.17 * torsoW]);
  rig.bellyMesh.userData.noOutline = true;
  if (opts.shirt !== undefined) rig.bellyMesh.visible = false;
  const chest = rig.chest = T.group(spine, [0, torsoH * 0.86, 0]);

  // head
  const neck = rig.neck = T.group(chest, [0, 0.06, 0]);
  const head = rig.head = T.group(neck, [0, headR * 0.8, 0.02]);
  rig.skull = T.ball(furM, head, [0, 0, 0], [headR * 1.05, headR * 0.95, headR]);
  rig.muzzle = T.ball(bellyM, head, [0, -headR * 0.28, headR * 0.72], [headR * 0.56, headR * 0.4, headR * 0.5]);
  rig.nose = T.ball(T.mat(opts.nose !== undefined ? opts.nose : 0x2a1a22), head, [0, -headR * 0.1, headR * 1.2], [headR * 0.17, headR * 0.13, headR * 0.12]);
  // ears
  function ear(side){
    const e = T.group(head, [side * headR * 0.78, headR * 0.72, -0.02], [0, 0, -side * 0.25]);
    T.ball(furM, e, [0, earR * 0.5, 0], [earR, earR, earR * 0.28]);
    const inner = T.ball(skinM, e, [0, earR * 0.5, earR * 0.12], [earR * 0.68, earR * 0.68, earR * 0.2]);
    inner.userData.noOutline = true;
    return e;
  }
  rig.earL = ear(1); rig.earR = ear(-1);
  // eyes
  function eye(side){
    const g = T.group(head, [side * headR * 0.34, headR * 0.2, headR * 0.8]);
    T.ball(white, g, [0, 0, 0], [headR * 0.27, headR * 0.37, headR * 0.16]);
    const pupil = T.ball(ink, g, [0, -0.01, headR * 0.12], [headR * 0.12, headR * 0.17, headR * 0.07]);
    pupil.userData.noOutline = true;
    const hl = T.ball(white, pupil, [0.35, 0.4, 0.7], 0.3); hl.userData.noOutline = true;
    // upper lid: hidden above the eye, slides down for half-lidded / sad / blink
    const lid = T.group(g, [0, headR * 0.1, 0]);
    const lm = T.ball(furM, lid, [0, headR * 0.42, 0.01], [headR * 0.3, headR * 0.3, headR * 0.19]);
    lm.userData.noOutline = true;
    return { g: g, pupil: pupil, lid: lid, lidMesh: lm, side: side };
  }
  rig.eyeL = eye(1); rig.eyeR = eye(-1);
  function brow(side){
    const b = T.group(head, [side * headR * 0.36, headR * 0.66, headR * 0.86]);
    const m = T.capsule(0.022, headR * 0.34, ink, b, [0, 0, 0], [0, 0, Math.PI / 2]);
    m.userData.noOutline = true;
    return b;
  }
  rig.browL = brow(1); rig.browR = brow(-1);
  // whiskers
  (function(){
    const pts = [];
    [-1, 1].forEach(function(s){ for (let i = 0; i < 3; i++) { pts.push(s * headR * 0.42, -headR * 0.26 + (i - 1) * 0.02, headR * 0.98, s * headR * 1.25, -headR * 0.2 + (i - 1) * 0.11, headR * 0.86); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    rig.whiskers = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: T.INK }));
    head.add(rig.whiskers);
  })();
  // mouth: smile arc + open mouth, switch with rig.mouth(name, open)
  const mouth = rig.mouthG = T.group(head, [0, -headR * 0.5, headR * 1.17]);
  const arcGeo = new THREE.TorusGeometry(headR * 0.26, 0.016, 6, 16, Math.PI * 0.8);
  rig.smileArc = T.mesh(arcGeo, ink, mouth, [0, headR * 0.2, 0], null, [0, 0, Math.PI + Math.PI * 0.1]);
  rig.smileArc.userData.noOutline = true; rig.smileArc.castShadow = false;
  rig.openMouth = T.group(mouth, [0, -0.01, -0.02]);
  const om = T.ball(T.flat(0x5a1020), rig.openMouth, [0, 0, 0], [headR * 0.3, headR * 0.26, headR * 0.12]);
  om.userData.outline = 0.8;
  const tongue = T.ball(T.flat(0xff6f8f), rig.openMouth, [0, -headR * 0.12, headR * 0.05], [headR * 0.18, headR * 0.1, headR * 0.07]); tongue.userData.noOutline = true;
  rig.openMouth.visible = false;
  if (opts.teeth !== false) {
    rig.teeth = T.box(headR * 0.2, headR * 0.15, 0.03, T.flat(0xffffff), head, [0, -headR * 0.5, headR * 1.1], null, 0.012);
    rig.teeth.userData.outline = 0.7;
  }

  // arms
  const upL = 0.24 * armK, loL = 0.22 * armK;
  function arm(side){
    const sh = T.group(chest, [side * 0.24 * torsoW, -0.02, 0]);
    T.ball(shirtM, sh, [0, 0, 0], limbR * 1.35);
    T.capsule(limbR, upL, shirtM, sh, [0, -upL / 2, 0]);
    const el = T.group(sh, [0, -upL, 0]);
    T.capsule(limbR * 0.95, loL, furM, el, [0, -loL / 2, 0]);
    const hand = T.group(el, [0, -loL - 0.03, 0]);
    T.ball(gloveM, hand, [0, -0.03, 0], [0.085, 0.09, 0.07]);
    for (let i = -1; i <= 1; i++) T.ball(gloveM, hand, [i * 0.045, -0.115, 0.01], [0.032, 0.05, 0.034]);
    T.ball(gloveM, hand, [side * -0.075, -0.04, 0.03], [0.03, 0.045, 0.03]);
    const cuff = T.mesh(cached('cuff', function(){ return new THREE.TorusGeometry(0.062, 0.022, 6, 14); }), gloveM, hand, [0, 0.035, 0], null, [Math.PI / 2, 0, 0]);
    return { sh: sh, el: el, hand: hand, side: side, cuff: cuff };
  }
  rig.armL = arm(1); rig.armR = arm(-1);

  // legs
  const thL = legLen * 0.5, shL = legLen * 0.5;
  function leg(side){
    const hip = T.group(hips, [side * 0.12 * torsoW, -0.04, 0]);
    T.capsule(limbR * 1.1, thL, pantsM, hip, [0, -thL / 2, 0]);
    const knee = T.group(hip, [0, -thL, 0]);
    T.capsule(limbR, shL, furM, knee, [0, -shL / 2, 0]);
    const foot = T.group(knee, [0, -shL - 0.01, 0]);
    const fm = T.ball(shoeM, foot, [0, 0.0, 0.07], [0.1, 0.065, 0.19]);
    return { hip: hip, knee: knee, foot: foot, footMesh: fm, side: side };
  }
  rig.legL = leg(1); rig.legR = leg(-1);

  // tail
  rig.tail = [];
  (function(){
    let parent = T.group(hips, [0, 0.02, -0.18], [-0.9, 0, 0]);
    const n = 7, segL = 0.13 * (opts.tailLen || 1);
    for (let i = 0; i < n; i++) {
      const j = T.group(parent, [0, i === 0 ? 0 : segL, 0]);
      const r = 0.034 * (1 - i / (n + 1));
      const m = T.capsule(r, segL, skinM, j, [0, segL / 2, 0]);
      m.userData.outline = 0.8;
      rig.tail.push(j); parent = j;
    }
  })();

  // ----- pose API (absolute; call rig.reset() at the top of every update) -----
  // Arms hang straight down in neutral.
  // rig.arm(side, raise, forward, bend, twist): side 'L'|'R'. raise = lift sideways (0 down, PI/2 horizontal, PI straight up).
  // forward = swing forward (+) / back (-). bend = elbow flex (0 straight .. 2.4). twist = rotate around arm axis (changes where the elbow bends to).
  rig.arm = function(side, raise, forward, bend, twist){
    const a = side === 'L' ? rig.armL : rig.armR, s = a.side;
    a.sh.rotation.set(-(forward || 0), s * (twist || 0), s * (raise || 0), 'ZXY');
    a.el.rotation.set(-(bend || 0), 0, 0);
    return a;
  };
  // rig.leg(side, forward, out, knee): forward = swing leg forward (+) / back (-), out = spread sideways, knee = bend (0..2.4)
  rig.leg = function(side, forward, out, knee){
    const l = side === 'L' ? rig.legL : rig.legR, s = l.side;
    l.hip.rotation.set(-(forward || 0), 0, s * (out || 0), 'ZXY');
    l.knee.rotation.set(knee || 0, 0, 0);
    l.foot.rotation.set(0, 0, 0);
    return l;
  };
  // Mouth: 'smile' | 'frown' | 'flat' | 'smirk' | 'open' (happy/shout) | 'o' (small round) ; open 0..1 scales the open mouth
  rig.mouth = function(kind, open){
    const arc = rig.smileArc, om = rig.openMouth;
    arc.visible = true; om.visible = false;
    arc.position.set(0, headR * 0.2, 0); arc.scale.set(1, 1, 1);
    if (kind === 'smile') { arc.rotation.z = Math.PI + Math.PI * 0.1; }
    else if (kind === 'frown') { arc.rotation.z = Math.PI * 0.1; arc.position.y = -headR * 0.3; }
    else if (kind === 'flat') { arc.rotation.z = Math.PI + Math.PI * 0.1; arc.scale.set(0.8, 0.12, 1); arc.position.y = -headR * 0.02; }
    else if (kind === 'smirk') { arc.rotation.z = Math.PI + Math.PI * 0.32; arc.position.x = headR * 0.1; arc.scale.set(0.85, 0.75, 1); }
    else if (kind === 'open' || kind === 'o') {
      arc.visible = false; om.visible = true;
      const k = open === undefined ? 1 : open;
      if (kind === 'o') om.scale.set(0.5, 0.6, 1); else om.scale.set(0.9 + 0.3 * k, 0.3 + 1.1 * k, 1);
    }
    if (rig.teeth) rig.teeth.visible = (kind !== 'frown');
  };
  // Eyes: look(x,y) in -1..1 ; lids(0 open .. 1 closed) ; brows(angle, lift): angle + = sad/worried (outer ends down), - = angry V
  rig.look = function(x, y){
    [rig.eyeL, rig.eyeR].forEach(function(e){ e.pupil.position.x = (x || 0) * headR * 0.11; e.pupil.position.y = -0.01 + (y || 0) * headR * 0.13; });
  };
  rig.lids = function(a){
    rig._lid = a;
  };
  rig.brows = function(angle, lift){
    rig.browL.rotation.z = -(angle || 0); rig.browR.rotation.z = (angle || 0);
    rig.browL.position.y = rig.browR.position.y = headR * 0.66 + (lift || 0);
  };
  rig.eyeScale = function(s){ rig.eyeL.g.scale.setScalar(s); rig.eyeR.g.scale.setScalar(s); };
  // Reset every joint to neutral standing pose. Call first in update().
  rig.reset = function(){
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
    hips.position.set(0, legLen + 0.06, 0); hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0); chest.rotation.set(0, 0, 0); neck.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    spine.scale.set(1, 1, 1); head.scale.set(1, 1, 1);
    rig.arm('L', 0.12, 0, 0.15); rig.arm('R', 0.12, 0, 0.15);
    rig.armL.hand.rotation.set(0, 0, 0); rig.armR.hand.rotation.set(0, 0, 0);
    rig.leg('L', 0, 0.04, 0); rig.leg('R', 0, 0.04, 0);
    rig.earL.rotation.set(0, 0, -0.25); rig.earR.rotation.set(0, 0, 0.25);
    rig.mouth('smile'); rig.look(0, 0); rig._lid = 0; rig.brows(0, 0); rig.eyeScale(1);
  };
  // Ambient life: blink, tail wag, ear twitch, breathing. Call LAST in update() (after posing). seed de-syncs characters.
  rig.tick = function(t, seed){
    seed = seed || 0;
    const bt = (t + seed * 1.7) % 3.4;
    const blink = bt < 0.12 ? Math.sin(bt / 0.12 * Math.PI) : 0;
    const lid = Math.max(rig._lid || 0, blink);
    [rig.eyeL, rig.eyeR].forEach(function(e){ e.lid.visible = lid > 0.03; e.lid.position.y = headR * 0.1 - lid * headR * 0.62; });
    for (let i = 0; i < rig.tail.length; i++) {
      rig.tail[i].rotation.z = Math.sin(t * 2.6 + seed - i * 0.55) * 0.2;
      rig.tail[i].rotation.x = (i === 0 ? 0 : 0.22) + Math.sin(t * 1.7 + seed - i * 0.4) * 0.06;
    }
    rig.earL.rotation.x += Math.sin(t * 9 + seed) * 0.02 * (Math.sin(t * 0.9 + seed) > 0.8 ? 4 : 0);
    spine.scale.y *= 1 + Math.sin(t * 2.2 + seed) * 0.012;
  };
  rig.reset();
  return rig;
};

// ---------- shared performances ----------
// All of these pose the WHOLE rig (call after rig.reset()). They may move rig.root.position.y (jumps).
const S = Math.sin, C = Math.cos, A = Math.abs;

// Fortnite-style emotes. names: 'floss' | 'default' | 'orange' | 'takeL' | 'hype' | 'carlton' | 'pump' | 'twist' | 'robot' | 'disco'
T.EMOTES = ['floss', 'default', 'orange', 'takeL', 'hype', 'carlton', 'pump', 'twist', 'robot', 'disco'];
T.emote = function(rig, name, t){
  const b = t * 7.2;  // beat phase
  rig.mouth('open', 0.55 + 0.25 * S(b)); rig.brows(0.12, 0.03);
  switch (name) {
    case 'floss': {
      const s = S(b), s2 = S(b * 0.5) >= 0 ? 1 : -1;
      rig.hips.rotation.y = -s * 0.25; rig.hips.position.x += s * 0.07; rig.spine.rotation.z = s * 0.08;
      rig.arm('L', 0.45, s * s2 * 0.9, 0.05, 0); rig.arm('R', 0.45, s * s2 * -0.9 * -1, 0.05, 0);
      rig.armL.sh.rotation.z += s * 0.5; rig.armR.sh.rotation.z += s * 0.5;
      rig.leg('L', 0, 0.12, 0.15 + A(s) * 0.1); rig.leg('R', 0, 0.12, 0.15 + A(s) * 0.1);
      rig.root.position.y = A(S(b)) * 0.03;
      break; }
    case 'default': {
      const s = S(b), c = C(b);
      rig.arm('L', 0.7 + s * 0.3, 0.6, 1.5 + c * 0.4); rig.arm('R', 0.7 - s * 0.3, 0.6, 1.5 - c * 0.4);
      rig.hips.rotation.y = s * 0.35; rig.spine.rotation.y = -s * 0.3;
      rig.leg('L', Math.max(0, s) * 0.5, 0.15, Math.max(0, s) * 0.9); rig.leg('R', Math.max(0, -s) * 0.5, 0.15, Math.max(0, -s) * 0.9);
      rig.root.position.y = A(c) * 0.06; rig.head.rotation.z = s * 0.12;
      break; }
    case 'orange': {
      const s = S(b);
      rig.arm('L', 2.3 + s * 0.5, 0.2, 0.4); rig.arm('R', 2.3 - s * 0.5, 0.2, 0.4);
      rig.hips.position.x += s * 0.1; rig.spine.rotation.z = -s * 0.22;
      rig.leg('L', 0, 0.2 + s * 0.2, 0.3); rig.leg('R', 0, 0.2 - s * 0.2, 0.3);
      rig.root.position.y = A(S(b)) * 0.07; rig.head.rotation.z = s * 0.2;
      break; }
    case 'takeL': {
      const s = S(b);
      rig.arm('R', 1.2, 1.3, 2.0, 0.6); rig.armR.hand.rotation.z = 0.4;   // L on forehead
      rig.arm('L', 0.5, s * 0.5, 0.6);
      rig.leg('L', s * 0.7, 0.1, Math.max(0, s) * 1.2); rig.leg('R', -s * 0.7, 0.1, Math.max(0, -s) * 1.2);
      rig.root.position.y = A(s) * 0.09; rig.spine.rotation.x = 0.12; rig.mouth('smirk');
      break; }
    case 'hype': {
      const s = S(b), c = C(b);
      rig.arm('L', 1.3, 0.9 + s * 0.6, 1.2); rig.arm('R', 1.3, 0.9 - s * 0.6, 1.2);
      rig.spine.rotation.x = 0.25 + c * 0.1; rig.hips.rotation.y = s * 0.3;
      rig.leg('L', 0.2, 0.25, 0.7 + s * 0.3); rig.leg('R', 0.2, 0.25, 0.7 - s * 0.3);
      rig.root.position.y = A(c) * 0.05 - 0.05;
      break; }
    case 'carlton': {
      const s = S(b * 0.5);
      rig.arm('L', 0.9, 0.5 + s * 0.9, 0.7); rig.arm('R', 0.9, 0.5 + s * 0.9, 0.7);
      rig.armL.sh.rotation.y = -s * 0.8; rig.armR.sh.rotation.y = -s * 0.8;
      rig.hips.rotation.y = s * 0.3; rig.spine.rotation.z = s * 0.15; rig.hips.position.x += s * 0.08;
      rig.leg('L', 0, 0.1, 0.2 + A(s) * 0.25); rig.leg('R', 0, 0.1, 0.2 + A(s) * 0.25);
      rig.head.rotation.y = s * 0.3; rig.mouth('smile');
      break; }
    case 'pump': {
      const s = S(b);
      rig.arm('L', 2.6, 0.2, 0.4 + Math.max(0, s) * 1.2); rig.arm('R', 0.4, 0.3, 0.9);
      rig.root.position.y = Math.max(0, s) * 0.22;
      rig.leg('L', 0, 0.1, Math.max(0, -s) * 0.6); rig.leg('R', 0, 0.1, Math.max(0, -s) * 0.6);
      rig.hips.position.y -= Math.max(0, -s) * 0.07;
      break; }
    case 'twist': {
      const s = S(b);
      rig.hips.rotation.y = s * 0.6; rig.spine.rotation.y = -s * 1.0;
      rig.arm('L', 0.8, 0.5, 1.4); rig.arm('R', 0.8, 0.5, 1.4);
      rig.leg('L', 0, 0.15, 0.45); rig.leg('R', 0, 0.15, 0.45); rig.hips.position.y -= 0.07 + S(b * 0.5) * 0.03;
      break; }
    case 'robot': {
      const q = Math.floor(b / 1.6) % 4, f = (b / 1.6) % 1 < 0.2 ? 0.5 : 1;
      rig.arm('L', 1.57, 0, [1.57, 0, 1.57, 2.2][q] * f); rig.arm('R', 1.57, 0, [0, 1.57, 2.2, 1.57][q] * f);
      rig.head.rotation.y = [0.5, -0.5, 0.5, 0][q]; rig.spine.rotation.y = [0.2, -0.2, 0, 0][q];
      rig.leg('L', 0, 0.12, 0.1); rig.leg('R', 0, 0.12, 0.1); rig.mouth('flat');
      break; }
    case 'disco': default: {
      const s = S(b * 0.5), up = s > 0;
      rig.arm('L', up ? 2.5 : 0.5, 0.3, 0.2, up ? 0 : 0.5); rig.arm('R', 0.7, 0.2, 1.3);
      rig.armL.sh.rotation.z += up ? -0.5 : 0.6;
      rig.hips.position.x += s * 0.08; rig.hips.rotation.y = s * 0.3; rig.spine.rotation.z = -s * 0.1;
      rig.leg('L', 0, 0.18, 0.2); rig.leg('R', 0, 0.18, 0.2); rig.root.position.y = A(S(b)) * 0.05;
      break; }
  }
};
// Chosen! Absolutely loses it: huge jumps, flailing, spinning, screaming. tLocal = seconds since selection.
T.freakOut = function(rig, t){
  const j = (t * 1.35) % 1, h = 4 * j * (1 - j);
  rig.root.position.y = h * 1.15;
  rig.root.rotation.y = t * 9;
  rig.root.scale.set(1 - h * 0.12 + (1 - h) * 0.14, 1 + h * 0.2 - (1 - h) * 0.16, 1 - h * 0.12 + (1 - h) * 0.14);
  const f = t * 26;
  rig.arm('L', 2.5 + S(f) * 0.5, S(f * 0.7) * 0.4, 0.3 + A(S(f)) * 0.5); rig.arm('R', 2.5 + S(f + 2) * 0.5, S(f * 0.7 + 1) * 0.4, 0.3 + A(S(f + 2)) * 0.5);
  rig.leg('L', S(f * 0.8) * 0.9, 0.3, 0.5 + A(S(f * 0.8)) * 0.9); rig.leg('R', -S(f * 0.8) * 0.9, 0.3, 0.5 + A(S(f * 0.8)) * 0.9);
  rig.head.rotation.x = -0.35; rig.head.rotation.z = S(f * 0.5) * 0.25;
  rig.mouth('open', 1); rig.brows(0.25, 0.09); rig.eyeScale(1.3); rig.look(S(f) * 0.3, 0.2);
};
// Being sniffed by the rat: frozen, trembling, sweaty, eyes dart toward the rat (which is in front, lower).
T.nervous = function(rig, t){
  const tr = S(t * 55) * 0.012;
  rig.root.position.x = tr; rig.spine.rotation.x = -0.12; rig.head.rotation.x = 0.1;
  rig.arm('L', 0.9, 0.9, 2.2, 0.3); rig.arm('R', 0.9, 0.9, 2.2, 0.3);
  rig.leg('L', 0, 0.1 + S(t * 40) * 0.05, 0.25); rig.leg('R', 0, 0.1 - S(t * 40) * 0.05, 0.25); rig.hips.position.y -= 0.03;
  rig.mouth('frown'); rig.brows(0.5, 0.06); rig.eyeScale(1.2); rig.look(S(t * 6) * 0.5, -0.7);
  rig.earL.rotation.z = -0.9; rig.earR.rotation.z = 0.9;
};

window.TOON = T;
})();
