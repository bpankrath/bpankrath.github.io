// SKIN: turns a spinner character (hundreds of small meshes) into 2-3 skinned draw calls, so ten of them run on a phone.
(function(){
'use strict';
const inkMat = new THREE.ShaderMaterial({ side: THREE.BackSide,
  vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nvec4 mv=modelViewMatrix*vec4(transformed,1.0); vec3 n=normalize(normalMatrix*objectNormal); mv.xyz+=n*.0034*clamp(-mv.z,2.0,30.0); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'void main(){ gl_FragColor=vec4(.0103,.007,.0144,1.); }' });
let toonMat = null, glossMat = null;
window.bakeSkin = function(group, root){
  toonMat = toonMat || new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON.mat(0xffffff).gradientMap });
  glossMat = glossMat || new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 90 });
  const objs = [], bones = []; root.traverse(o => objs.push(o));
  const sets = { t: mk(), g: mk(), o: mk() };
  function mk(){ return { p: [], n: [], c: [], b: [], i: [] }; }
  const idx = new Map(); objs.forEach(o => { idx.set(o, bones.length); bones.push(o); });
  function add(S, m, col){ const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, off = S.p.length / 3, b = idx.get(m); for (let i = 0; i < p.count; i++) { S.p.push(p.getX(i), p.getY(i), p.getZ(i)); S.n.push(n.getX(i), n.getY(i), n.getZ(i)); if (col) { const vc = m.material.vertexColors && g.attributes.color; S.c.push(col.r * (vc ? vc.getX(i) : 1), col.g * (vc ? vc.getY(i) : 1), col.b * (vc ? vc.getZ(i) : 1)); } S.b.push(b, 0, 0, 0); } if (g.index) for (let i = 0; i < g.index.count; i++) S.i.push(off + g.index.getX(i)); else for (let i = 0; i < p.count; i++) S.i.push(off + i); }
  objs.forEach(o => {
    if (o.isSprite) { o.layers.mask = 0; return; }
    if (!o.isMesh || o.userData.isOutline) return;
    const m = o.material; if (Array.isArray(m) || m.map || m.transparent || !m.color || m.isShaderMaterial || !o.geometry.attributes.normal) return;
    add(m.isMeshPhongMaterial ? sets.g : sets.t, o, m.color); if (o.userData.hasOutline) add(sets.o, o);
    o.layers.mask = 0; o.children.forEach(c => { if (c.userData.isOutline) c.layers.mask = 0; });
  });
  const sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), vis = new Uint8Array(bones.length), par = bones.map(b => idx.has(b.parent) ? idx.get(b.parent) : -1);
  let stamp = -1;
  sk.update = function(){ if (stamp === bakeSkin.frame) return; stamp = bakeSkin.frame; const a = sk.boneMatrices; for (let i = 0; i < bones.length; i++) { vis[i] = bones[i].visible && (par[i] < 0 || vis[par[i]]) ? 1 : 0; if (vis[i]) bones[i].matrixWorld.toArray(a, i * 16); else a.fill(0, i * 16, i * 16 + 16); } if (sk.boneTexture) sk.boneTexture.needsUpdate = true; };
  for (const [k, mat] of [['t', toonMat], ['g', glossMat], ['o', inkMat]]) { const S = sets[k]; if (!S.i.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); if (S.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(S.b, 4)); const w = new Float32Array(S.b.length); for (let i = 0; i < w.length; i += 4) w[i] = 1; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setIndex(S.i); const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.bind(sk, new THREE.Matrix4()); group.add(m); }
  return sk;
};
bakeSkin.frame = 0;
// Make a character and get hold of its rig.
window.makeChar = function(slug, bake, pre){
  const org = TOON.mouse; let rig = null; TOON.mouse = o => { const r = org(o); if (!rig) rig = r; return r; };
  let ch; try { ch = CHARACTERS[slug](THREE, TOON); } finally { TOON.mouse = org; }
  if (!bake) return { ch, rig, group: ch.group };
  if (slug === 'maustheo') { const tw = T.mesh(new THREE.CylinderGeometry(.24, .3, .44, 16), T.mat(0xffffff), rig.hips, [0, -.1, 0]); T.mesh(new THREE.TorusGeometry(.25, .035, 6, 18), T.mat(0x2f7fd6), rig.hips, [0, .1, 0], null, [Math.PI / 2, 0, 0]); T.outline(tw); }
  if (pre) pre(rig);
  let top = rig.root; while (top.parent && top.parent !== ch.group) top = top.parent;
  ch.group.children.forEach(c => { if (c !== top) c.visible = false; });
  rig.reset(); const g = new THREE.Group(); g.add(ch.group); g.updateMatrixWorld(true); bakeSkin(g, ch.group);
  return { ch, rig, group: g };
};
const T = TOON;
})();

{
const T = TOON, PI = Math.PI;
function solidify(g){
  const s = new THREE.Group(); T.outline(g); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), a = { p: [], n: [], c: [], i: [] }, o = { p: [], n: [], c: [], i: [] }, v = new THREE.Vector3(), nm = new THREE.Matrix3(), m4 = new THREE.Matrix4();
  g.traverse(m => { if (!m.isMesh || m.userData.isOutline || !m.material.color) return; m4.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(m4); for (const S of m.userData.hasOutline ? [a, o] : [a]) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, off = S.p.length / 3; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); S.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); S.n.push(v.x, v.y, v.z); const c = m.material.color, vc = m.material.vertexColors && m.geometry.attributes.color; S.c.push(c.r * (vc ? vc.getX(i) : 1), c.g * (vc ? vc.getY(i) : 1), c.b * (vc ? vc.getZ(i) : 1)); } const ix = m.geometry.index; for (let i = 0; i < (ix ? ix.count : p.count); i++) S.i.push(off + (ix ? ix.getX(i) : i)); } });
  const mk = S => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); q.setIndex(S.i); return q; };
  s.add(new THREE.Mesh(mk(a), solidify.m = solidify.m || new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T.mat(0xffffff).gradientMap })));
  s.add(new THREE.Mesh(mk(o), solidify.o = solidify.o || new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); mv.xyz+=normalize(normalMatrix*normal)*.0036*clamp(-mv.z,2.0,40.0); gl_Position=projectionMatrix*mv; }', fragmentShader: 'void main(){ gl_FragColor=vec4(.0103,.007,.0144,1.); }' })));
  return s;
}
function carModel(col, van){ const g = new THREE.Group(), b = T.mat(col), k = T.mat(0x24222e), gl = T.mat(0x9fdcff); T.box(1.5, .6, 3, b, g, [0, .62, 0], null, .2); T.box(1.3, van ? .95 : .62, van ? 2.1 : 1.6, b, g, [0, van ? 1.3 : 1.15, van ? -.3 : -.1], null, .18); T.box(1.12, .4, .06, gl, g, [0, 1.17, van ? .77 : .7], [-.12, 0, 0], .02); T.box(1.34, .36, 1.2, gl, g, [0, 1.17, -.1], null, .04); for (const x of [-.72, .72]) for (const z of [-.95, .95]) { T.mesh(new THREE.CylinderGeometry(.34, .34, .26, 14), k, g, [x, .34, z], null, [0, 0, PI / 2]); T.mesh(new THREE.CylinderGeometry(.16, .16, .3, 10), T.mat(0xe8e8f0), g, [x, .34, z], null, [0, 0, PI / 2]).userData.noOutline = true; } for (const x of [-.5, .5]) { T.ball(T.mat(0xfff6b8), g, [x, .68, 1.5], [.16, .14, .07]); T.ball(T.mat(0xff3b3b), g, [x, .68, -1.5], [.15, .1, .05]); } T.box(1.2, .14, .1, k, g, [0, .42, 1.5], null, .04); return solidify(g); }
window.solidify = solidify; window.carModel = carModel;
}
