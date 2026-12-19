// Leistungsoptimierung für die Quest: weniger Draw Calls durch Zusammenfassen statischer Teile.
import * as THREE from 'three';
import { GLOW } from './fx.js';

const tmpM = new THREE.Matrix4();

// Nicht indizierte Geometrien mit gleichen Attributen aneinanderhängen
function concat(geos, withUv) {
  let n = 0;
  const parts = geos.map(g => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = withUv ? new Float32Array(n * 2) : null;
  let o = 0;
  for (const g of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (uv) { if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); }
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}

function bakedGeometry(mesh, matrix, withUv) {
  const g = mesh.geometry.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(withUv && k === 'uv')) g.deleteAttribute(k);
  g.applyMatrix4(matrix);
  return g;
}

// ---------------------------------------------------------------- Kreaturen
// Findet durch Probe-Animation heraus, welche Teile sich bewegen, und verschmilzt den Rest.
export function freezeModel(model) {
  const all = [];
  model.g.traverse(o => all.push(o));
  const sig = (o) => `${o.position.x.toFixed(4)},${o.position.y.toFixed(4)},${o.position.z.toFixed(4)},${o.quaternion.x.toFixed(4)},${o.quaternion.y.toFixed(4)},${o.quaternion.z.toFixed(4)},${o.quaternion.w.toFixed(4)},${o.scale.x.toFixed(4)},${o.scale.y.toFixed(4)},${o.scale.z.toFixed(4)},${o.visible}`;
  const base = all.map(sig);
  const animated = new Set();
  const states = [];
  for (const st of [0, 1, 2, 3, 4, 6]) for (const [move, wind, fly] of [[0, 0, false], [1, 0.5, true], [0.5, 1, false]]) states.push({ st, move, wind, fly });
  let t = 0.37;
  for (const s of states) {
    for (let k = 0; k < 2; k++) {
      t += 0.61;
      model.anim({ ...s, t, dt: 0.016 });
      all.forEach((o, i) => { if (!animated.has(o) && sig(o) !== base[i]) animated.add(o); });
    }
  }
  model.anim({ st: 1, move: 0, wind: 0, fly: false, t: 0, dt: 0.016 });
  const keep = new Set(animated);
  for (const o of animated) { let p = o.parent; while (p) { keep.add(p); p = p.parent; } }
  process(model.g, keep);
  return model;
}

function isLeafMesh(o) { return o.isMesh && !o.isInstancedMesh && o.children.length === 0; }
function hasKeepOrSprite(o, keep) { let r = false; o.traverse(c => { if (c !== o && (keep.has(c) || c.isSprite || c.isPoints)) r = true; }); return r; }

function process(node, keep) {
  // 1) Unbewegte Untergruppen ohne bewegte Teile in den Elternknoten auflösen
  for (const c of [...node.children]) {
    if (c.isMesh || c.isSprite || c.isPoints || keep.has(c)) continue;
    if (hasKeepOrSprite(c, keep)) continue;
    c.updateMatrix();
    const leaves = [];
    c.traverse(d => { if (d !== c && d.isMesh) leaves.push(d); });
    if (leaves.some(l => l.children.length)) continue;
    for (const l of leaves) {
      // Matrix relativ zu node berechnen
      const m = new THREE.Matrix4();
      let p = l; const chain = [];
      while (p && p !== node) { p.updateMatrix(); chain.push(p.matrix); p = p.parent; }
      for (let i = chain.length - 1; i >= 0; i--) m.multiply(chain[i]);
      m.decompose(l.position, l.quaternion, l.scale);
      node.add(l);
    }
    node.remove(c);
  }
  // 2) Rekursiv
  for (const c of node.children) if (!c.isMesh || c.children.length) if (!c.isSprite && !c.isPoints) process(c, keep);
  // 3) Unbewegte Blätter gleichen Materials verschmelzen
  const buckets = new Map();
  for (const c of node.children) {
    if (!isLeafMesh(c) || keep.has(c) || Array.isArray(c.material)) continue;
    if (!buckets.has(c.material)) buckets.set(c.material, []);
    buckets.get(c.material).push(c);
  }
  for (const [mat, list] of buckets) {
    if (list.length < 2) continue;
    const geos = list.map(m => { m.updateMatrix(); return bakedGeometry(m, m.matrix, false); });
    const merged = new THREE.Mesh(concat(geos, false), mat);
    for (const m of list) node.remove(m);
    node.add(merged);
  }
}

// ---------------------------------------------------------------- Welt
// Alle statischen Meshes nach Materialeigenschaften bündeln, Leuchtpunkte zu Partikelwolken.
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map(), sprites = new Map();
  const remove = [];
  group.traverse(o => {
    if (o.userData.keep) return;
    let p = o.parent; while (p && p !== group) { if (p.userData.keep) return; p = p.parent; }
    if (o.isSprite && o.material.map === GLOW) {
      const m = o.material;
      const size = Math.round(o.scale.x * 2) / 2;
      const key = m.color.getHex() + '|' + size + '|' + m.opacity.toFixed(2);
      if (!sprites.has(key)) sprites.set(key, { color: m.color.getHex(), size, opacity: m.opacity, pts: [] });
      sprites.get(key).pts.push(new THREE.Vector3().setFromMatrixPosition(tmpM.multiplyMatrices(inv, o.matrixWorld)));
      remove.push(o);
      return;
    }
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    const m = o.material;
    if (m.isShaderMaterial || m.vertexColors) return;
    const key = [m.type, m.color?.getHex(), m.emissive?.getHex(), m.transparent, m.opacity, m.side, m.map?.uuid, m.wireframe, m.blending, m.depthWrite].join('|');
    if (!buckets.has(key)) buckets.set(key, { mat: m, list: [] });
    buckets.get(key).list.push(o);
  });
  for (const { mat, list } of buckets.values()) {
    if (list.length < 2) continue;
    const withUv = !!mat.map;
    const geos = list.map(o => bakedGeometry(o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), withUv));
    const merged = new THREE.Mesh(concat(geos, withUv), mat);
    merged.matrixAutoUpdate = false;
    group.add(merged);
    for (const o of list) remove.push(o);
  }
  for (const o of remove) o.parent?.remove(o);
  // Leere Gruppen entfernen
  const empty = [];
  group.traverse(o => { if (o !== group && !o.isMesh && !o.isSprite && !o.isPoints && !o.isLight && o.children.length === 0 && o.type === 'Group') empty.push(o); });
  for (const o of empty) o.parent?.remove(o);
  for (const s of sprites.values()) {
    const geo = new THREE.BufferGeometry().setFromPoints(s.pts);
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: s.color, size: s.size * 1.4, map: GLOW, transparent: true, opacity: s.opacity, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false }));
    group.add(pts);
  }
}
