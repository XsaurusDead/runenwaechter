// Ebene 2 – was die Raureif-Bausteine ergänzt, im Code gebaut: Eis-Material mit Lichtkante, Tunnel der Eishöhle, Mauerreste der
// Ruine, die Eissperre im Schlosstor und die Anordnung der Prunktreppe (Läufe, Geländer, Pfeiler) und der Plateau-Brüstung.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { libMat, frostMaterial } from './assets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0);
export const mtx = (x, y, z, rot = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), V(s, s, s));
export const mtxS = (x, y, z, rot, sx, sy, sz) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), V(sx, sy, sz));

// ---------------------------------------------------------------- Materialien
// Eis: facettiert, mit leuchtender Kante (Fresnel) und etwas Eigenlicht – wirkt auch ohne Bloom „kalt und durchscheinend“
export function iceMaterial(color = 0x9fd8f4, o = {}) {
  const m = new THREE.MeshLambertMaterial({ color, emissive: o.emissive ?? 0x0b2a3c, flatShading: o.flat ?? true, transparent: o.opacity != null, opacity: o.opacity ?? 1, depthWrite: o.opacity == null, side: o.side ?? THREE.FrontSide });
  const rim = { value: new THREE.Color(o.rim ?? 0xc8f4ff) }, rimK = { value: o.rimK ?? 0.85 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = rim; sh.uniforms.uRimK = rimK;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimK;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); totalEmissiveRadiance += uRim * fr * uRimK; }');
  };
  m.customProgramCacheKey = () => 'eis' + (o.flat ?? true);
  m.userData.rim = rim; m.userData.rimK = rimK; m.userData.frost = [0.15, 0.8];
  return m;
}
// Mauerwerk aus dem Dorf-Paket, hell und kühl getönt (der Frost-Shader legt Schnee auf alle Oberseiten)
let STONE = null, ROOF = null, GOLD = null;
export function castleMats() {
  if (!STONE) {
    const b = libMat('MI_UnevenBrick') || libMat('MI_Brick'); const s = b ? b.clone() : new THREE.MeshLambertMaterial({ color: 0xdce6f0 });
    s.color = new THREE.Color().setRGB(1.32, 1.42, 1.62); s.name = 'Eisstein'; s.userData = { shared: true, frost: [0.5, 1.0] }; STONE = frostMaterial(s);   // hell, kühl, fast weiß
    const rf = new THREE.MeshLambertMaterial({ color: 0x3f74c4, flatShading: true, emissive: 0x081a3a }); rf.name = 'Eisdach'; rf.userData = { shared: true, frost: [0.0, 0.55] }; ROOF = frostMaterial(rf);
    GOLD = new THREE.MeshLambertMaterial({ color: 0xf0c050, emissive: 0x3a2808 }); GOLD.userData.shared = true;
  }
  return { stone: STONE, roof: ROOF, gold: GOLD };
}

// ---------------------------------------------------------------- Geometrie-Helfer (Texturkoordinaten nach Maß, 2 m je Kachel)
export function stoneBox(w, h, d, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const [su, sv] = nx > 0.5 ? [d, h] : ny > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * su / tile, uv.getY(i) * sv / tile); }
  return g;
}
export function stoneCyl(r0, r1, h, seg = 10, tile = 2, open = false) {
  const g = new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), uv = g.attributes.uv, circ = Math.PI * 2 * Math.max(r0, r1);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ / tile, uv.getY(i) * h / tile);
  return g;
}
// Sammelt Geometrien je Material und baut am Ende je Material ein Netz
export class Merger {
  constructor() { this.m = new Map(); }
  add(geo, mat, matrix) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (matrix) g.applyMatrix4(matrix); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); (this.m.get(mat) || this.m.set(mat, []).get(mat)).push(g); }
  build(parent) { for (const [mat, list] of this.m) { const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); parent.add(mesh); list.forEach(g => g.dispose()); } this.m.clear(); }
}

// ---------------------------------------------------------------- Eishöhle: Tunnel aus Eisbögen (lokal längs z, Eingang bei +z)
export function caveTunnel(merger, ice, o, H) {
  const half = o.len / 2, R = o.wIn / 2 + 1.1, y0 = H(o.x, o.z) - 0.2;
  for (let t = -half; t <= half + 0.01; t += 1.5) {
    const ring = Math.max(0.8, 1 - Math.max(0, Math.abs(t) - half + 2) * 0.12);
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * k / 8, bx = Math.cos(a) * R * ring, by = Math.sin(a) * R * 0.92 * ring + 0.2, sz = 1.15 + ((k * 7 + Math.round(t * 3)) % 5) * 0.12;
      const [wx, wz] = o.toW(bx, t), g = new THREE.BoxGeometry(sz, sz * 0.9, 1.6), m = new THREE.Matrix4().compose(V(wx, y0 + by, wz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1 * Math.sin(k + t), o.rot, a - Math.PI / 2 + Math.sin(k * 3 + t) * 0.15, 'YXZ')), V(1, 1, 1));
      merger.add(g, ice, m);
    }
  }
  // Rückwand
  for (let k = 0; k < 6; k++) { const [wx, wz] = o.toW((k - 2.5) * 0.95, -half - 0.3), g = new THREE.BoxGeometry(1.1, 3.6 - Math.abs(k - 2.5) * 0.4, 1.2); merger.add(g, ice, mtx(wx, y0 + 1.6, wz, o.rot)); }
}


// ---------------------------------------------------------------- Prunktreppe und Brüstung aus Raureif-Teilen
// Gibt eine Liste [Baustein, Matrix]: drei Treppenläufe (RF_Treppe, auf Länge und Höhe gestreckt), dazwischen und daneben
// Geländerstücke, die der Schräge folgen (gescherte Matrix: die Docken bleiben senkrecht), und Pfeiler an den Enden;
// die Brüstung am Plateaurand läuft ringsum, an der Treppe offen.
export function stairParts(C) {
  const S = C.stairs, out = [], n = 3, len = S.z1 - S.z0, L = len / n, rise = C.h - S.y1, h = rise / n, slope = rise / len;
  for (let k = 0; k < n; k++) out.push(['RF_Treppe', mtxS(S.x, S.y1 + k * h, S.z1 - k * L, 0, 1, h / 2.5, L / 5.5)]);
  const yAt = (z) => S.y1 + (S.z1 - z) * slope;
  const pieces = Math.ceil(len / 2.4), pl = len / pieces;
  for (const sd of [-1, 1]) for (let i = 0; i < pieces; i++) {
    const zc = S.z1 - (i + 0.5) * pl, m = new THREE.Matrix4().makeTranslation(S.x + sd * 4.55, yAt(zc) + 0.02, zc);
    const sh = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -slope, 0, 0, 0, 1, 0, 0, 0, 0, 1);   // Höhe steigt nach -z
    out.push(['RF_Gelaender', m.multiply(sh).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(pl / 2.4, 1, 1))]);
  }
  for (const sd of [-1, 1]) for (const z of [S.z0 - 0.2, S.z1 + 0.2]) out.push(['RF_Pfosten', mtx(S.x + sd * 4.55, z < S.z0 + 1 ? C.h : S.y1, z)]);
  // Brüstung: Stücke auf dem Kreis, alle sechs Stücke ein Pfeiler
  const R = C.P - 0.4, M = Math.round(2 * Math.PI * R / 2.4), gap = S.w / 2 + 0.6;
  for (let i = 0; i < M; i++) {
    const a = (i + 0.5) / M * 2 * Math.PI, x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R;
    if (Math.sin(a) > 0 && Math.abs(x - C.x) < gap) continue;
    out.push(['RF_Gelaender', mtxS(x, C.h, z, Math.atan2(Math.cos(a), Math.sin(a)), 2 * Math.PI * R / M / 2.4, 1, 1)]);   // lokale x-Achse entlang des Kreises
    if (i % 6 === 0) { const a0 = i / M * 2 * Math.PI; out.push(['RF_Pfosten', mtx(C.x + Math.cos(a0) * R, C.h, C.z + Math.sin(a0) * R, -a0)]); }
  }
  for (const sd of [-1, 1]) { const x = C.x + sd * gap, z = C.z + Math.sqrt(R * R - gap * gap); out.push(['RF_Pfosten', mtx(x, C.h, z)]); }
  return out;
}

// ---------------------------------------------------------------- Eissperre im Torbau (Durchgang 3,6 × 5 m, Spitzbogen) mit drei Runen
export function gateBarrier(C) {
  const group = new THREE.Group(), barrierMat = iceMaterial(0x7fd4ff, { opacity: 0.72, rim: 0xe0fbff, rimK: 1.3, emissive: 0x1a5a7a, side: THREE.DoubleSide });
  const s = new THREE.Shape(), hw = 1.8, ah = 3.3; s.moveTo(-hw, 0); s.lineTo(-hw, ah); s.quadraticCurveTo(-hw, ah + 1.2, 0, 5.0); s.quadraticCurveTo(hw, ah + 1.2, hw, ah); s.lineTo(hw, 0);
  const gate = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), barrierMat); gate.position.set(C.x, C.h - 0.05, C.gate.z + 0.25); group.add(gate);
  const runes = [-1, 0, 1].map((k) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.4, 6), new THREE.MeshBasicMaterial({ color: 0x8aa0b8, side: THREE.DoubleSide, fog: false })); m.position.set(C.x + k * 1.0, C.h + 1.8 + (k ? 0 : 1.2), C.gate.z + 0.32); group.add(m); return m; });
  return { group, gate, runes, barrierMat };
}
