// Ebene 3 – eigene Bausteine aus Eis und Stein, alle im Code gebaut: Eis-Material mit Lichtkante, Eisnadeln, Eishöhle,
// Zelte, Eisbrücken und das Frostschloss (Hofmauer mit Zinnen, Türme mit blauen Spitzdächern, Torhaus mit Spitzbogen und
// Eissperre, Bergfried, Freitreppe mit Balustraden und goldenen Kandelabern). Die Geometrie wird je Material zusammengefasst.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { libMat, frostMaterial } from './assets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0);
export const mtx = (x, y, z, rot = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), V(s, s, s));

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

// ---------------------------------------------------------------- Eisnadeln und Kristalle
// Ein Kristall: sechseckige Säule mit Spitze (Basis bei y = 0)
export function crystalGeo(w, h) {
  const body = new THREE.CylinderGeometry(w, w * 1.08, h * 0.74, 6).translate(0, h * 0.37, 0), tip = new THREE.CylinderGeometry(0, w, h * 0.26, 6).translate(0, h * 0.74 + h * 0.13, 0);
  return mergeGeometries([body.toNonIndexed(), tip.toNonIndexed()]);
}
// Gruppe schräger Eisnadeln an einem Ort
export function spireCluster(merger, mat, s, H, rnd) {
  const y = Math.min(H(s.x, s.z), H(s.x + s.w, s.z), H(s.x - s.w, s.z), H(s.x, s.z + s.w), H(s.x, s.z - s.w)) - 0.5 - s.h * 0.06;   // am Hang tief genug einsetzen
  for (let i = 0; i < s.n; i++) {
    const h = s.h * (i ? 0.45 + rnd() * 0.4 : 1), w = s.w * (i ? 0.5 + rnd() * 0.3 : 1), a = s.rot + i * 2.1, off = i ? s.w * 1.1 : 0;
    const g = crystalGeo(w, h), m = new THREE.Matrix4().compose(V(s.x + Math.cos(a) * off, y, s.z + Math.sin(a) * off), new THREE.Quaternion().setFromEuler(new THREE.Euler(s.tilt + (i ? (rnd() - 0.5) * 0.7 : 0), a, (i ? (rnd() - 0.5) * 0.6 : s.tilt * 0.5))), V(1, 1, 1));
    merger.add(g, mat, m);
  }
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

// ---------------------------------------------------------------- Zelt der Expedition (vierseitige Pyramide mit Stange)
export function tentGeo() {
  const g = new THREE.ConeGeometry(1.7, 2.2, 4, 1, true).rotateY(Math.PI / 4).translate(0, 1.1, 0);
  return g;
}

// ---------------------------------------------------------------- Eisbrücke über die Spalte
export function iceBridge(merger, ice, rail, crev, b, H) {
  const t = b * crev.len, cx = crev.ax + crev.ux * t, cz = crev.az + crev.uz * t, span = crev.w + 3.4, rot = Math.atan2(crev.nx, crev.nz);
  const y0 = (H(cx + crev.nx * span / 2, cz + crev.nz * span / 2) + H(cx - crev.nx * span / 2, cz - crev.nz * span / 2)) / 2;
  for (let i = 0; i < 9; i++) {
    const u = (i / 8 - 0.5) * span, arch = Math.cos((i / 8 - 0.5) * Math.PI) * 0.25;
    merger.add(new THREE.BoxGeometry(3.6, 0.42, span / 8 + 0.08), ice, new THREE.Matrix4().compose(V(cx + crev.nx * u, y0 - 0.2 + arch, cz + crev.nz * u), new THREE.Quaternion().setFromAxisAngle(up, rot), V(1, 1, 1)));
  }
  for (const sd of [-1, 1]) for (let i = 0; i <= 4; i++) { const u = (i / 4 - 0.5) * span, px = cx + crev.nx * u + crev.ux * sd * 1.7, pz = cz + crev.nz * u + crev.uz * sd * 1.7; merger.add(crystalGeo(0.12, 1.2), ice, mtx(px, y0 + Math.cos((i / 4 - 0.5) * Math.PI) * 0.25, pz, rot)); }
  for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(0.08, 0.08, span); merger.add(g, rail, new THREE.Matrix4().compose(V(cx + crev.ux * sd * 1.7, y0 + 1.0, cz + crev.uz * sd * 1.7), new THREE.Quaternion().setFromAxisAngle(up, rot), V(1, 1, 1))); }
}

// ---------------------------------------------------------------- Frostschloss
// Gibt { group, gate (Eissperre), runes (3 Runenscheiben über dem Tor), glows (Fenster/Lampen als Punkte), lamps }
export function buildCastle(C, H, rnd, pal) {
  const group = new THREE.Group(), M = new Merger(), { stone, roof, gold } = castleMats(), ice = iceMaterial(0xa8dcf4, { rimK: 0.7 });
  const win = new THREE.MeshBasicMaterial({ color: pal.window, fog: true }), Y = C.h;
  const glowPos = [], glowCol = [], wc = new THREE.Color(pal.window);
  const glow = (x, y, z, c = wc, k = 1) => { glowPos.push(x, y, z); glowCol.push(c.r * k, c.g * k, c.b * k); };
  // Turm: Schaft, Kranz, Spitzdach, Knauf, Fensterschlitze
  const tower = (x, z, r, h, roofH, base = Y) => {
    M.add(stoneCyl(r, r * 1.06, h, 12), stone, mtx(x, base + h / 2 - 0.3, z));
    M.add(stoneCyl(r * 1.18, r * 1.18, 0.7, 12), stone, mtx(x, base + h - 0.05, z));
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; M.add(stoneBox(0.5, 0.6, 0.4), stone, mtx(x + Math.cos(a) * r * 1.12, base + h + 0.55, z + Math.sin(a) * r * 1.12, -a)); }
    M.add(new THREE.ConeGeometry(r * 1.3, roofH, 12).translate(0, roofH / 2, 0), roof, mtx(x, base + h + 0.25, z));
    M.add(new THREE.ConeGeometry(0.12, 1.4, 6).translate(0, 0.7, 0), gold, mtx(x, base + h + 0.2 + roofH, z));
    M.add(new THREE.SphereGeometry(0.16, 8, 6), gold, mtx(x, base + h + 0.25 + roofH, z));
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + x, wy = base + h * (0.45 + 0.2 * (k % 2)); const wx = x + Math.cos(a) * (r * 1.02), wz = z + Math.sin(a) * (r * 1.02); M.add(new THREE.PlaneGeometry(0.42, 0.95), win, new THREE.Matrix4().compose(V(wx, wy, wz), new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2 - a), V(1, 1, 1))); glow(wx + Math.cos(a) * 0.2, wy, wz + Math.sin(a) * 0.2, wc, 0.8); }
  };
  // ---- Hofmauer mit Zinnen (Tor bei +z)
  const R = C.wallR, N = C.N, WH = 7, gx = C.gate.w / 2 + 0.4;
  const pt = (a) => [C.x + Math.cos(a) * R, C.z + Math.sin(a) * R];
  for (let i = 0; i < N; i++) {
    let a0 = i / N * 6.283 + Math.PI / 2, a1 = (i + 1) / N * 6.283 + Math.PI / 2, p0 = pt(a0), p1 = pt(a1);
    if (i === 0) p0 = [C.x - gx - 1.6, C.z + R]; if (i === N - 1) p1 = [C.x + gx + 1.6, C.z + R];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, rot = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) + Math.PI / 2;
    M.add(stoneBox(len + 0.4, WH, 1.4), stone, mtx(mx, Y + WH / 2 - 0.4, mz, rot));
    const nm = Math.floor(len / 1.25); for (let k = 0; k < nm; k++) { const u = (k + 0.5) / nm - 0.5; M.add(stoneBox(0.6, 0.7, 1.5), stone, mtx(mx + Math.sin(rot - Math.PI / 2) * u * len * 0 + (p1[0] - p0[0]) * u, Y + WH, mz + (p1[1] - p0[1]) * u, rot)); }
    if (i > 0 && i < N) tower(p0[0], p0[1], 1.9, 10 + rnd() * 2.5, 5 + rnd() * 2);
  }
  // ---- Torhaus: zwei hohe Türme, Torwand mit Spitzbogen, Emblem
  const gz = C.gate.z;
  for (const sd of [-1, 1]) tower(C.x + sd * (gx + 2.4), gz, 2.6, 13.5, 9.5);
  { const w = gx * 2 + 3.2, h = 10.5, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
    const hole = new THREE.Path(), hw = C.gate.w / 2, ah = 3.6; hole.moveTo(-hw, 0); hole.lineTo(-hw, ah); hole.quadraticCurveTo(-hw, ah + 1.6, 0, ah + 2.4); hole.quadraticCurveTo(hw, ah + 1.6, hw, ah); hole.lineTo(hw, 0); hole.lineTo(-hw, 0); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: false }).translate(0, 0, -1.0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
    M.add(g, stone, mtx(C.x, Y - 0.3, gz));
    for (let k = 0; k < 6; k++) M.add(stoneBox(0.6, 0.7, 2.1), stone, mtx(C.x - w / 2 + 0.4 + k * (w - 0.8) / 5, Y + 10.5, gz));
    // Rahmen des Bogens in Gold, Emblem (Schneestern) darüber
    const arch = new THREE.Shape(); arch.moveTo(-hw - 0.3, 0); arch.lineTo(-hw - 0.3, ah); arch.quadraticCurveTo(-hw - 0.3, ah + 1.9, 0, ah + 2.75); arch.quadraticCurveTo(hw + 0.3, ah + 1.9, hw + 0.3, ah); arch.lineTo(hw + 0.3, 0); arch.lineTo(hw, 0); arch.lineTo(hw, ah); arch.quadraticCurveTo(hw, ah + 1.6, 0, ah + 2.4); arch.quadraticCurveTo(-hw, ah + 1.6, -hw, ah); arch.lineTo(-hw, 0);
    M.add(new THREE.ExtrudeGeometry(arch, { depth: 0.2, bevelEnabled: false }), gold, mtx(C.x, Y - 0.3, gz + 1.0));
    for (let k = 0; k < 6; k++) M.add(new THREE.BoxGeometry(0.16, 1.6, 0.1), gold, new THREE.Matrix4().compose(V(C.x, Y + 7.8, gz + 1.08), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), k / 6 * Math.PI), V(1, 1, 1)));
    glow(C.x, Y + 7.8, gz + 1.3, new THREE.Color(pal.rune), 1.4);
  }
  // Eissperre im Tor (bricht, wenn alle Siegel gefallen sind) mit drei Runen
  const barrierMat = iceMaterial(0x7fd4ff, { opacity: 0.72, rim: 0xe0fbff, rimK: 1.3, emissive: 0x1a5a7a, side: THREE.DoubleSide });
  const bs = new THREE.Shape(), hw = C.gate.w / 2, ah = 3.6; bs.moveTo(-hw, 0); bs.lineTo(-hw, ah); bs.quadraticCurveTo(-hw, ah + 1.6, 0, ah + 2.4); bs.quadraticCurveTo(hw, ah + 1.6, hw, ah); bs.lineTo(hw, 0);
  const gate = new THREE.Mesh(new THREE.ShapeGeometry(bs, 8), barrierMat); gate.position.set(C.x, Y - 0.3, gz + 0.2); group.add(gate);
  const runes = [-1, 0, 1].map((k) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 6), new THREE.MeshBasicMaterial({ color: 0x8aa0b8, side: THREE.DoubleSide, fog: false })); m.position.set(C.x + k * 1.1, Y + 1.8 + (k ? 0 : 1.2), gz + 0.26); group.add(m); return m; });
  // ---- Bergfried im Norden: großer Turm mit hoher Spitze und vier Ecktürmchen
  { const K = C.keep; tower(K.x, K.z, 5, 19, 13);
    M.add(new THREE.ConeGeometry(0.5, 7, 8).translate(0, 3.5, 0), roof, mtx(K.x, Y + 19 + 13, K.z)); M.add(new THREE.SphereGeometry(0.35, 8, 6), gold, mtx(K.x, Y + 19 + 13 + 7.1, K.z));
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + Math.PI / 4; tower(K.x + Math.cos(a) * 5.6, K.z + Math.sin(a) * 5.6, 1.7, 14 + (k % 2) * 4, 7 + (k % 2) * 2); }
    // Verbindungsbau zum Hof (hinter dem Thron)
    M.add(stoneBox(13, 9, 5), stone, mtx(K.x, Y + 4.2, K.z + 5.2)); M.add(new THREE.ConeGeometry(7.4, 4.5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.42).translate(0, 2.25, 0), roof, mtx(K.x, Y + 8.6, K.z + 5.2));
    for (let k = -2; k <= 2; k++) { const wx = K.x + k * 2.3, wz = K.z + 7.75; M.add(new THREE.PlaneGeometry(0.7, 1.6), win, mtx(wx, Y + 5.2, wz)); glow(wx, Y + 5.2, wz + 0.2); }
  }
  // ---- Balustrade am Plateaurand (offen an der Treppe), Freitreppe mit Geländer und Kandelabern
  const BR = C.P - 0.4, S = C.stairs;
  for (let i = 0; i < 84; i++) {
    const a = i / 84 * 6.283, x = C.x + Math.cos(a) * BR, z = C.z + Math.sin(a) * BR; if (Math.sin(a) > 0 && Math.abs(x - C.x) < S.w / 2 + 0.2) continue;
    M.add(stoneBox(0.34, 1.0, 0.34), stone, mtx(x, Y + 0.5, z, -a));
    const a1 = (i + 1) / 84 * 6.283, x1 = C.x + Math.cos(a1) * BR, z1 = C.z + Math.sin(a1) * BR; if (Math.sin(a1) > 0 && Math.abs(x1 - C.x) < S.w / 2 + 0.2) continue;
    M.add(stoneBox(Math.hypot(x1 - x, z1 - z) + 0.1, 0.2, 0.42), stone, mtx((x + x1) / 2, Y + 1.05, (z + z1) / 2, Math.atan2(x1 - x, z1 - z) + Math.PI / 2));
  }
  { const n = Math.max(8, Math.round((Y - S.y1) / 0.3)), len = S.z1 - S.z0;
    for (let i = 0; i < n; i++) { const z0 = S.z0 + len * i / n, z1 = S.z0 + len * (i + 1) / n, y = Y + (S.y1 - Y) * (i + 0.5) / n; M.add(stoneBox(S.w, 0.8, z1 - z0 + 0.02), stone, mtx(S.x, y - 0.32, (z0 + z1) / 2)); }
    for (const sd of [-1, 1]) { const x = S.x + sd * (S.w / 2 + 0.25), dy = S.y1 - Y, ang = Math.atan2(-dy, len), g = stoneBox(0.5, 1.0, Math.hypot(len, dy) + 0.5); M.add(g, stone, new THREE.Matrix4().compose(V(x, (Y + S.y1) / 2 + 0.4, (S.z0 + S.z1) / 2), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ang), V(1, 1, 1))); }
    // Treppenwangen bis zum Boden (keine Lücke unter dem Geländer)
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const z = S.z0 + len * (i + 0.5) / 6, yTop = Y + (S.y1 - Y) * (i + 0.5) / 6, yb = H(S.x + sd * (S.w / 2 + 0.4), z) - 1; M.add(stoneBox(0.5, Math.max(0.5, yTop - yb), len / 6 + 0.05), stone, mtx(S.x + sd * (S.w / 2 + 0.25), (yTop + yb) / 2, z)); }
  }
  const lamps = [];
  for (const l of C.lamps) {   // Sockel; die goldenen Kandelaber setzt world3 aus dem Dorf-Paket darauf
    const y = H(l.x, l.z); M.add(stoneBox(0.5, 1.9, 0.5), stone, mtx(l.x, y + 0.95, l.z)); M.add(stoneBox(0.7, 0.2, 0.7), stone, mtx(l.x, y + 1.95, l.z));
    lamps.push({ x: l.x, y: y + 2.05 + 1.05, z: l.z }); glow(l.x, y + 3.1, l.z, new THREE.Color(pal.lamp), 1.3);
  }
  // ---- Hof: Säulen aus Eis, Eiszapfen unter dem Torbogen
  for (const p of C.pillars) { M.add(crystalGeo(0.9, 6.2), ice, mtx(p.x, Y - 0.3, p.z, p.x)); M.add(stoneCyl(1.2, 1.3, 0.6, 8), stone, mtx(p.x, Y, p.z)); }
  M.build(group);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  return { group, gate, runes, glowGeo: gg, lamps, barrierMat, iceMat: ice };
}
