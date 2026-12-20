// Lädt die GLB-Kits und stellt Bausteine bereit: Einzelteile, zusammengefasste Geometrie, Instanzen, Kreaturen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const lib = {};        // Name -> { parts: [{ geo, mat }], box }
export const creatures = {};  // Schlüssel -> { scene, clips }
const loader = new GLTFLoader();
const matCache = new Map();

const TINT = {};
const ALPHA = /Leaves|Leaf|Grass|Flowers|Vine|Mushroom|Flag|Banner/i;

// Standard-Material -> günstiges Lambert-Material (für die Quest)
export function toLambert(m, geo) {
  const key = m.uuid + (geo?.attributes.color ? 'c' : '');
  if (matCache.has(key)) return matCache.get(key);
  const p = { color: m.color?.clone() ?? new THREE.Color(0xffffff), map: m.map || null, name: m.name };
  if (m.map) { m.map.anisotropy = 8; }
  if (TINT[m.name]) p.color.set(TINT[m.name]);
  if (m.normalMap) { p.normalMap = m.normalMap; p.normalScale = new THREE.Vector2(0.9, 0.9); m.normalMap.anisotropy = 4; } // Relief für Mauerwerk, Holz, Rinde, Fels
  const out = new THREE.MeshLambertMaterial(p);
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.01) { out.emissive.copy(m.emissive); out.emissiveIntensity = Math.min(1.5, m.emissiveIntensity ?? 1); }
  if (m.map && (m.transparent || m.alphaTest > 0 || ALPHA.test(m.name))) { out.alphaTest = 0.45; out.side = THREE.DoubleSide; }
  else if (m.transparent && m.opacity < 1) { out.transparent = true; out.opacity = m.opacity; out.depthWrite = false; }
  if (/RoundTiles|WoodTrim|Plaster|UnevenBrick|RockTrim/.test(m.name)) out.side = THREE.DoubleSide; // Dächer und Wände auch von innen sichtbar
  if (geo?.attributes.color && m.vertexColors) out.vertexColors = true;
  if (m.name === 'MI_WindowGlass') { out.color.set(0x9fc4d8); out.emissive.set(0x1a2a34); }
  out.userData.shared = true; // gehört zum Kit, wird beim Entsorgen einer Welt nicht freigegeben
  matCache.set(key, out);
  return out;
}

export async function loadKit(url) {
  const gltf = await loader.loadAsync(url);
  gltf.scene.updateMatrixWorld(true);
  for (const top of gltf.scene.children) {
    const parts = [];
    const inv = new THREE.Matrix4().copy(top.matrixWorld).invert();
    top.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); geo.userData.shared = true;
      parts.push({ geo, mat: toLambert(o.material, geo) });
    });
    const box = new THREE.Box3();
    for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    lib[top.name] = { parts, box };
  }
}

export async function loadCreature(key, url) {
  const gltf = await loader.loadAsync(url);
  gltf.scene.traverse(o => {
    if (o.isMesh) {
      const src = o.material;
      const m = new THREE.MeshLambertMaterial({ color: src.color?.clone() ?? 0xffffff, map: src.map || null, name: src.name });
      if (src.emissiveMap) { m.emissiveMap = src.emissiveMap; m.emissive.set(0xffffff); } // leuchtende Runen und Augen
      if (src.vertexColors) m.vertexColors = true;
      o.material = m; o.frustumCulled = false;
    }
  });
  // Mehrere Farb-Teile zu einem Mesh verschmelzen (Farbe pro Ecke): ein Zeichenaufruf pro Kreatur
  const skinned = []; gltf.scene.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  if (skinned.length > 1 && skinned.every(m => m.skeleton === skinned[0].skeleton && !m.material.map)) {
    const geos = skinned.map(m => {
      const g = m.geometry.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3), c = m.material.color;
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'skinIndex', 'skinWeight', 'color'].includes(k)) g.deleteAttribute(k);
      g.morphAttributes = {};
      return g;
    });
    const merged = mergeGeometries(geos, false);
    if (merged) {
      const first = skinned[0];
      const mesh = new THREE.SkinnedMesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true }));
      mesh.position.copy(first.position); mesh.quaternion.copy(first.quaternion); mesh.scale.copy(first.scale);
      first.parent.add(mesh); mesh.bind(first.skeleton, first.bindMatrix); mesh.frustumCulled = false;
      for (const m of skinned) m.parent.remove(m);
    }
  }
  const clips = {};
  for (const c of gltf.animations) clips[c.name.replace(/^.*\|/, '').replace(/^(Spider|Rat|Wasp|Snake|Frog)_/, '')] = c;
  const box = new THREE.Box3().setFromObject(gltf.scene);
  creatures[key] = { scene: gltf.scene, clips, box };
}

// Eigene Instanz einer Kreatur mit eigenem Skelett und eigenen (einfärbbaren) Materialien
export function spawnCreature(key) {
  const src = creatures[key];
  const root = SkeletonUtils.clone(src.scene);
  const mats = [];
  root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } });
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  for (const [n, c] of Object.entries(src.clips)) actions[n] = mixer.clipAction(c);
  return { root, mixer, actions, mats, box: src.box };
}

// Einzelnes bewegliches Objekt aus einem Kit-Baustein
export function instantiate(name) {
  const e = lib[name];
  if (!e) { console.warn('Baustein fehlt:', name); return new THREE.Group(); }
  const g = new THREE.Group(); g.name = name;
  for (const p of e.parts) g.add(new THREE.Mesh(p.geo, p.mat));
  return g;
}

// ---------------------------------------------------------------- Detailstufen per Shader
// Blendet Geometrie abhängig vom Abstand ihres "Zentrums" (Standort der Pflanze) zur Kamera ein oder aus.
// mode 'near': sichtbar bis dist (schrumpft davor weich ein). mode 'far': sichtbar ab dist.
// Wind: Gras, Blumen und Laub wiegen sich leicht. WIND.value ist die laufende Zeit (setzt die Welt jedes Bild).
export const WIND = { value: 0 };
const SWAY = /Grass|Flowers|Leaves|Leaf|Wheat/i;
const windCache = new Map();
export function windMaterial(mat) {
  if (!SWAY.test(mat.name)) return mat;
  if (windCache.has(mat.uuid)) return windCache.get(mat.uuid);
  const m = mat.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 wC = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float wH = max(0.0, transformed.y - 0.8), wP = wC.x * 0.35 + wC.z * 0.27;
          transformed.x += sin(uWind * 1.3 + wP + transformed.y * 0.5) * 0.022 * wH; transformed.z += cos(uWind * 1.05 + wP * 1.3 + transformed.y * 0.4) * 0.016 * wH;
        #endif`);
  };
  m.customProgramCacheKey = () => 'wind';
  m.userData.shared = true;
  windCache.set(mat.uuid, m);
  return m;
}
const lodCache = new Map();
export function lodMaterial(mat, mode, dist, instanced) {
  const key = mat.uuid + mode + dist + (instanced ? 'i' : 'm');
  if (lodCache.has(key)) return lodCache.get(key);
  const m = mat.clone(), sway = SWAY.test(mat.name), band = mode === 'band', tree = /Leaves_|Leaf/.test(mat.name);   // Baumkronen wiegen sich sanfter als Gras
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLod = { value: band ? dist[1] : dist }; sh.uniforms.uLod0 = { value: band ? dist[0] : 0 }; sh.uniforms.uWind = WIND;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uLod; uniform float uLod0; uniform float uWind;\n${instanced ? '' : 'attribute vec3 center;'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${instanced
          ? 'vec3 lodC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;'
          : 'vec3 lodC = (modelMatrix * vec4(center, 1.0)).xyz;'}
        float lodD = distance(lodC.xz, cameraPosition.xz);
        float lodK = ${mode === 'near' ? '1.0 - smoothstep(uLod - 6.0, uLod, lodD)' : mode === 'cut' ? 'step(lodD, uLod)' : band ? 'smoothstep(uLod0 - 6.0, uLod0, lodD) * (1.0 - smoothstep(uLod - 8.0, uLod, lodD))' : 'step(uLod, lodD)'};
        ${instanced && sway ? 'float wH = max(0.0, transformed.y - 0.8), wP = lodC.x * 0.35 + lodC.z * 0.27; transformed.x += sin(uWind * 1.3 + wP + transformed.y * 0.5) * 0.022 * wH; transformed.z += cos(uWind * 1.05 + wP * 1.3 + transformed.y * 0.4) * 0.016 * wH;' : ''}
        ${instanced ? 'transformed *= lodK;' : 'transformed = center + (transformed - center) * lodK;'}
        ${!instanced && sway && !tree ? 'float wH = max(0.0, transformed.y - center.y), wP = center.x * 0.6 + center.z * 0.5; transformed.x += sin(uWind * 1.7 + wP) * 0.07 * wH; transformed.z += cos(uWind * 1.4 + wP * 1.2) * 0.05 * wH;' : ''}
        ${!instanced && tree ? 'float wY = transformed.y - center.y, wH = max(0.0, wY - 0.8), wP = center.x * 0.35 + center.z * 0.27; transformed.x += sin(uWind * 1.3 + wP + wY * 0.5) * 0.022 * wH; transformed.z += cos(uWind * 1.05 + wP * 1.3 + wY * 0.4) * 0.016 * wH;' : ''}`);
  };
  m.customProgramCacheKey = () => 'lod' + mode + (instanced ? 'i' : 'm') + (sway ? 'w' : '') + (tree ? 't' : '');
  m.userData.shared = true;
  lodCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- Geometrie zusammenfassen (mit Index)
function concat(list, withColor, withCenter) {
  let nv = 0, ni = 0;
  for (const { geo } of list) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const col = withColor ? new Float32Array(nv * 3).fill(1) : null, cen = withCenter ? new Float32Array(nv * 3) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const { geo, matrix } of list) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color, c = P.count;
    nm.getNormalMatrix(matrix);
    const e = matrix.elements;
    for (let i = 0; i < c; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(matrix); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
      if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z; }
      if (U) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      if (col && C) { col[(vo + i) * 3] = C.getX(i); col[(vo + i) * 3 + 1] = C.getY(i); col[(vo + i) * 3 + 2] = C.getZ(i); }
      if (cen) { cen[(vo + i) * 3] = e[12]; cen[(vo + i) * 3 + 1] = e[13]; cen[(vo + i) * 3 + 2] = e[14]; }
    }
    if (geo.index) { const I = geo.index.array; for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo; io += I.length; }
    else { for (let i = 0; i < c; i++) idx[io + i] = vo + i; io += c; }
    vo += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (cen) out.setAttribute('center', new THREE.BufferAttribute(cen, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

// Viele feste Bausteine -> wenige Meshes (eins pro Material und Gebiet).
// opts.lod = ['near'|'far', dist] blendet per Shader; opts.range = Sichtweite des ganzen Gebiets.
export class StaticBatch {
  constructor(opts = {}) { this.buckets = new Map(); this.opts = opts; }
  add(name, matrix, chunk = '') {
    const e = lib[name];
    if (!e) { console.warn('Baustein fehlt:', name); return; }
    for (const p of e.parts) this.addGeo(p.geo, p.mat, matrix, chunk);
  }
  addGeo(geo, mat, matrix, chunk = '') {
    const key = chunk + '|' + mat.uuid;
    if (!this.buckets.has(key)) this.buckets.set(key, { mat, chunk, list: [] });
    this.buckets.get(key).list.push({ geo, matrix: matrix.clone() });
  }
  // Gibt Gebiete zurück: { x, z, r, group }
  build(parent) {
    const chunks = new Map(), lod = this.opts.lod;
    for (const { mat, chunk, list } of this.buckets.values()) {
      const geo = concat(list, !!mat.vertexColors, !!lod);
      const mesh = new THREE.Mesh(geo, lod ? lodMaterial(mat, lod[0], lod[1], false) : mat);
      mesh.matrixAutoUpdate = false;
      let c = chunks.get(chunk);
      if (!c) { c = { key: chunk, group: new THREE.Group(), box: new THREE.Box3() }; parent.add(c.group); chunks.set(chunk, c); }
      c.group.add(mesh);
      geo.computeBoundingBox(); c.box.union(geo.boundingBox);
    }
    this.buckets.clear();
    const out = [];
    for (const c of chunks.values()) { const s = c.box.getBoundingSphere(new THREE.Sphere()); out.push({ key: c.key, x: s.center.x, z: s.center.z, r: s.radius, group: c.group, range: this.opts.range ?? 1e9 }); }
    return out;
  }
}

// Gleiche Bausteine als Instanzen (volle Bäume), nach Gebiet gruppiert.
// dist < 1e8: Shader blendet jede Instanz ab dist Metern aus (mode 'near' weich, 'cut' hart – für den Wechsel auf eine
// Fernstufe, die als zusammengefasstes Netz mit lod ['far', dist] danebenliegt). Sonst immer sichtbar.
export class Scatter {
  constructor(cell, dist, mode = 'near') { this.cell = cell; this.dist = dist; this.mode = mode; this.map = new Map(); }
  add(name, x, y, z, rot, scale) {
    const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    const key = `${cx},${cz}|${name}`;
    let b = this.map.get(key);
    if (!b) { b = { cx, cz, name, list: [] }; this.map.set(key, b); }
    b.list.push(x, y, z, rot, scale);
  }
  build(parent) {
    const chunks = new Map();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const b of this.map.values()) {
      const e = lib[b.name];
      if (!e) { console.warn('Baustein fehlt:', b.name); continue; }
      const ck = `${b.cx},${b.cz}`;
      let c = chunks.get(ck);
      if (!c) { c = { key: ck, x: (b.cx + 0.5) * this.cell, z: (b.cz + 0.5) * this.cell, r: this.cell * 0.71, group: new THREE.Group(), range: this.dist }; parent.add(c.group); chunks.set(ck, c); }
      const n = b.list.length / 5;
      for (const part of e.parts) {
        const im = new THREE.InstancedMesh(part.geo, this.dist < 1e8 ? lodMaterial(part.mat, this.mode, this.dist, true) : windMaterial(part.mat), n);
        for (let i = 0; i < n; i++) {
          const o = i * 5;
          q.setFromAxisAngle(up, b.list[o + 3]);
          m.compose(p.set(b.list[o], b.list[o + 1], b.list[o + 2]), q, s.setScalar(b.list[o + 4]));
          im.setMatrixAt(i, m);
        }
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        im.matrixAutoUpdate = false;
        c.group.add(im);
      }
    }
    this.map.clear();
    return [...chunks.values()];
  }
}

// Gebiete ein- und ausschalten: sichtbar, wenn die Kamera näher als range + Gebietsradius ist
export function updateChunks(chunks, cam) {
  for (const c of chunks) c.group.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < c.range + c.r;
}

// Eine gebaute Welt wieder freigeben (für Zufallskarten, die je Run neu entstehen). Geometrie und Materialien der Kits
// bleiben erhalten; freigegeben wird nur, was die Welt selbst erzeugt hat (zusammengefasste Geometrie, gemalte Texturen).
export function disposeGroup(group) {
  group.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) {
      if (!m || m.userData.shared) continue;
      for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = m[k]; if (t && (t.isCanvasTexture || t.isDataTexture || t.userData.own)) t.dispose(); }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) { const t = u?.value; if (t?.isTexture && (t.isCanvasTexture || t.isDataTexture || t.userData.own)) t.dispose(); }
      m.dispose();
    }
  });
  group.removeFromParent();
}

// Material eines Kits nach Namen (z. B. 'MI_WoodTrim' für eigene Geometrie mit den Texturen des Dorf-Pakets)
export function libMat(name) { for (const e of Object.values(lib)) for (const p of e.parts) if (p.mat.name === name) return p.mat; return null; }
