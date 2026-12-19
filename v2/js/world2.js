// Ebene 2 – Die verlassene Kohlemine: baut aus dem Layout die sichtbare Welt.
// Der Fels entsteht aus dem Raster (Sohle, Stöße, Firste mit gemeinsamen Eckpunkten, dadurch überall dicht).
// Licht: das Meiste ist vorab in die Eckfarben gerechnet (Lampen mit Sichtprüfung), dazu ein Punktlicht am Spieler und eines am Portal.
import * as THREE from 'three';
import { lib, StaticBatch, updateChunks, instantiate } from './assets.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const M4 = () => new THREE.Matrix4();
const mtx = (x, y, z, rot = 0, s = 1) => M4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), typeof s === 'number' ? V(s, s, s) : s);
const CHUNK = 15; // Rasterzellen je Gebiet (12 m)
const LAMP = 3.4; // Stärke der Lampe am Spieler

// Material, das die Eckfarbe als vorab berechnetes Licht behandelt (statt als Farbe der Oberfläche):
// Ergebnis = Oberfläche × (gebackenes Licht + echte Lichter)
const baked = new Map();
function bakedMat(src, tint) {
  const key = src.uuid + (tint ?? '');
  if (baked.has(key)) return baked.get(key);
  const m = src.clone(); m.vertexColors = true; if (tint != null) m.color.multiply(new THREE.Color(tint));
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * diffuseColor.rgb;'); };
  m.customProgramCacheKey = () => 'mine-bake';
  baked.set(key, m); return m;
}
function findMat(name, fallback) {
  for (const e of Object.values(lib)) for (const p of e.parts) if (p.mat.name === name) return p.mat;
  return new THREE.MeshLambertMaterial({ color: fallback });
}

// ---- gemalte Texturen
function rockTexture(r) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#5c606b'; g.fillRect(0, 0, 512, 512);
  const wrap = (fn) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
  // Schichtung: wellige Bänder, heller und dunkler
  for (let i = 0; i < 26; i++) { const y = r() * 512, h = 6 + r() * 26, a = r() * 6, amp = 4 + r() * 10, dark = r() < 0.55; g.fillStyle = dark ? `rgba(34,38,48,${0.1 + r() * 0.2})` : `rgba(168,178,190,${0.06 + r() * 0.12})`; wrap(() => { g.beginPath(); g.moveTo(-10, y); for (let x = -10; x <= 522; x += 16) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 2 * 2 + a) * amp); for (let x = 522; x >= -10; x -= 16) g.lineTo(x, y + h + Math.sin(x / 512 * Math.PI * 2 * 3 + a) * amp); g.closePath(); g.fill(); }); }
  // Flecken, Risse, Kohleadern
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, s = 8 + r() * 40; g.fillStyle = r() < 0.5 ? `rgba(30,34,44,${0.08 + r() * 0.14})` : `rgba(190,200,210,${0.04 + r() * 0.08})`; wrap(() => { g.beginPath(); g.ellipse(x, y, s, s * (0.3 + r() * 0.5), r() * 3, 0, 7); g.fill(); }); }
  g.lineCap = 'round';
  for (let i = 0; i < 22; i++) { let x = r() * 512, y = r() * 512; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 44; y += (r() - 0.3) * 30; pts.push([x, y]); } g.strokeStyle = `rgba(16,18,26,${0.22 + r() * 0.28})`; g.lineWidth = 0.8 + r() * 1.4; wrap(() => { g.beginPath(); pts.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); }); g.strokeStyle = 'rgba(200,210,220,0.14)'; g.lineWidth = 1; wrap(() => { g.beginPath(); pts.forEach(([px, py], k) => k ? g.lineTo(px + 1.5, py + 1.5) : g.moveTo(px + 1.5, py + 1.5)); g.stroke(); }); }
  for (let i = 0; i < 9; i++) { const x = r() * 512, y = r() * 512, w = 14 + r() * 40, h = 1.5 + r() * 3, a = (r() - 0.5) * 0.4; g.fillStyle = 'rgba(12,13,18,0.5)'; wrap(() => { g.beginPath(); g.ellipse(x, y, w, h, a, 0, 7); g.fill(); }); }
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(220,230,240,0.10)' : 'rgba(20,22,30,0.16)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function webTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(210,225,230,0.85)'; g.lineWidth = 1.3;
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; g.beginPath(); g.moveTo(2, 2); g.lineTo(2 + Math.cos(a) * 124, 2 + Math.sin(a) * 124); g.stroke(); }
  for (let k = 1; k <= 6; k++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2, rr = k * 19 * (i % 2 ? 0.93 : 1.0); const x = 2 + Math.cos(a) * rr, y = 2 + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildWorld2(L, scene, Q = 1) {
  const r = makeRng(L.seed * 31 + 7);
  const group = new THREE.Group(); group.name = 'mine'; scene.add(group);
  const { GS, X0, Z0, CW, CH, walk } = L;
  const range = 19 + 9 * Q; // Sichtweite der Gebiete; dahinter schluckt die Dunkelheit alles
  const fog = new THREE.Fog(0x070b10, 2.5, range - 1.5), background = new THREE.Color(0x05080c);

  // ================================================================ Gebackenes Licht
  const LB = 8, buckets = new Map(), LR = 10.5;
  for (const l of L.lamps) for (let bx = Math.floor((l.x - (l.R || LR)) / LB); bx <= Math.floor((l.x + (l.R || LR)) / LB); bx++) for (let bz = Math.floor((l.z - (l.R || LR)) / LB); bz <= Math.floor((l.z + (l.R || LR)) / LB); bz++) { const k = bx * 1000 + bz; (buckets.get(k) || buckets.set(k, []).get(k)).push(l); }
  const AMB = [0.02, 0.03, 0.042];
  function light(x, y, z, out, los = true) {
    let R = AMB[0], G = AMB[1], B = AMB[2];
    const list = buckets.get(Math.floor(x / LB) * 1000 + Math.floor(z / LB));
    if (list) for (const l of list) {
      const dx = x - l.x, dy = y - l.y, dz = z - l.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, dy);
      const lr = l.R || LR; if (d > lr) continue;
      if (los && dh > 1.2) { const n = Math.ceil(dh / 0.45); let hit = false; for (let i = 1; i < n - 1; i++) { if (!L.walkAt(l.x + dx * i / n, l.z + dz * i / n)) { hit = true; break; } } if (hit) continue; }
      const k = l.k * 1.15 / (1 + d * d / (l.soft || 4.5)) * (1 - d / lr) * (1 - d / lr);
      R += l.c[0] * k; G += l.c[1] * k; B += l.c[2] * k;
    }
    out[0] = R; out[1] = G; out[2] = B; return out;
  }

  // ================================================================ Fels: Sohle, Stöße, Firste aus dem Raster
  const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const LEAN = [0, -0.16, 0.06, 0.5], AMP = [0, 0.17, 0.2, 0.22], FRAC = [0, 0.4, 0.78, 1];
  const vcache = new Map(), tmpL = [0, 0, 0];
  // Eckpunkt (i, j) des Rasters auf Höhe level 0..3: Lage und gebackene Farbe
  function vert(i, j, level) {
    const key = (i * 1024 + j) * 4 + level; let v = vcache.get(key); if (v) return v;
    const x = X0 + i * GS, z = Z0 + j * GS;
    // Richtung zum begehbaren Raum (Summe über die vier Zellen um die Ecke)
    let nx = 0, nz = 0, open = 0;
    for (const [di, dj] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const w = walk(i + di, j + dj); if (w) open++; const s = w ? 1 : -1; nx += s * (di + 0.5); nz += s * (dj + 0.5); }
    const nl = Math.hypot(nx, nz), edge = open > 0 && open < 4;
    if (nl > 1e-6) { nx /= nl; nz /= nl; }
    const H = L.ceilAt(x, z);
    let px = x, pz = z, py = FRAC[level] * H;
    if (edge) { const a = hash(i, j, level) * 6.283, m = hash(j, i, level + 7) * AMP[level]; px += nx * LEAN[level] * (H / 3.15) + Math.cos(a) * m; pz += nz * LEAN[level] * (H / 3.15) + Math.sin(a) * m; }
    if (level === 3) py += (hash(i, j, 11) - 0.5) * 0.4;
    light(x + nx * 0.35, Math.max(0.2, py - 0.2), z + nz * 0.35, tmpL);
    const tint = level === 0 ? 0.62 + hash(i, j, 3) * 0.2 : level === 3 ? 0.72 : 0.85 + hash(i, j, level + 20) * 0.25;
    v = { x: px, y: py, z: pz, r: tmpL[0] * tint, g: tmpL[1] * tint, b: tmpL[2] * tint };
    vcache.set(key, v); return v;
  }
  const shell = new Map(); // Gebiet -> { pos, col, uv, box }
  const bucket = (i, j) => { const k = Math.floor(i / CHUNK) + ',' + Math.floor(j / CHUNK); let b = shell.get(k); if (!b) { b = { pos: [], col: [], uv: [], cx: (Math.floor(i / CHUNK) + 0.5) * CHUNK * GS + X0, cz: (Math.floor(j / CHUNK) + 0.5) * CHUNK * GS + Z0 }; shell.set(k, b); } return b; };
  const T = 2.5;
  const tri = (b, a, c, d, wall) => { for (const v of [a, c, d]) { b.pos.push(v.x, v.y, v.z); b.col.push(v.r, v.g, v.b); if (wall) b.uv.push((v.x + v.z) / T, v.y / T); else b.uv.push(v.x / T, v.z / T); } };
  const quad = (b, p0, p1, p2, p3, wall) => { tri(b, p0, p1, p2, wall); tri(b, p0, p2, p3, wall); };
  for (let j = 1; j < CH - 1; j++) for (let i = 1; i < CW - 1; i++) {
    if (!walk(i, j)) continue;
    const b = bucket(i, j);
    quad(b, vert(i, j, 0), vert(i, j + 1, 0), vert(i + 1, j + 1, 0), vert(i + 1, j, 0), false);
    quad(b, vert(i, j, 3), vert(i + 1, j, 3), vert(i + 1, j + 1, 3), vert(i, j + 1, 3), false);
    // Stöße zu den vier Nachbarn (Ecken so geordnet, dass die Fläche in den Gang zeigt)
    const sides = [[i, j, i + 1, j, 0, -1], [i + 1, j, i + 1, j + 1, 1, 0], [i + 1, j + 1, i, j + 1, 0, 1], [i, j + 1, i, j, -1, 0]];
    for (const [ai, aj, bi, bj, di, dj] of sides) { if (walk(i + di, j + dj)) continue; for (let k = 0; k < 3; k++) quad(b, vert(ai, aj, k), vert(bi, bj, k), vert(bi, bj, k + 1), vert(ai, aj, k + 1), true); }
  }
  const rockMat = bakedMat(new THREE.MeshLambertMaterial({ map: rockTexture(r), flatShading: true }));
  const chunks = [];
  const chunkOf = new Map();
  for (const [k, b] of shell) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.computeVertexNormals();
    const cg = new THREE.Group(); const mesh = new THREE.Mesh(g, rockMat); mesh.matrixAutoUpdate = false; cg.add(mesh); group.add(cg);
    const c = { key: k, x: b.cx, z: b.cz, r: CHUNK * GS * 0.75, group: cg, range }; chunks.push(c); chunkOf.set(k, c);
  }
  const ckey = (x, z) => Math.floor((x - X0) / GS / CHUNK) + ',' + Math.floor((z - Z0) / GS / CHUNK);

  // ================================================================ Ausbau und Gerät (zusammengefasst je Gebiet und Material)
  const batch = new StaticBatch({ range });
  const tmpC = [0, 0, 0];
  // Geometrie mit einheitlichem gebackenem Licht am Standort versehen und einreihen
  function put(geo, mat, m, lx, ly, lz, k = 1, tint) {
    light(lx, ly, lz, tmpC, L.walkAt(lx, lz));
    const g = geo.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = tmpC[0] * k; col[i * 3 + 1] = tmpC[1] * k; col[i * 3 + 2] = tmpC[2] * k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    batch.addGeo(g, bakedMat(mat, tint), m, ckey(lx, lz));
  }
  // Einfarbige Teile (der ganze Minen-Bausatz) landen ohne Rücksicht auf ihr Material in EINEM Mesh je Gebiet:
  // Farbe pro Ecke, das gebackene Licht (und das Eigenleuchten von Lampenglas und Kristall) als eigene Größe „bake“.
  const flat = new Map(), nm = new THREE.Matrix3(), tv = V();
  function putFlat(geo, mat, m, lx, ly, lz, k = 1) {
    light(lx, ly, lz, tmpC, L.walkAt(lx, lz)); // Teile, die im Fels stecken (Säulen, Geröll), ohne Sichtprüfung
    const ck = ckey(lx, lz); let b = flat.get(ck); if (!b) { b = { pos: [], nor: [], col: [], bake: [] }; flat.set(ck, b); }
    const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index, n = I ? I.count : P.count, c = mat.color, e = mat.emissive, ei = (e && (e.r + e.g + e.b) > 0.01) ? (/Kristall/.test(mat.name) ? 1.0 : /Rune/.test(mat.name) ? 1.1 : 1.6) : 0;
    const dim = /Kristall/.test(mat.name) ? 0.22 : 1;
    nm.getNormalMatrix(m);
    for (let q = 0; q < n; q++) { const i = I ? I.getX(q) : q; tv.fromBufferAttribute(P, i).applyMatrix4(m); b.pos.push(tv.x, tv.y, tv.z); tv.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.nor.push(tv.x, tv.y, tv.z); b.col.push(c.r * dim, c.g * dim, c.b * dim); b.bake.push(c.r * dim * tmpC[0] * k + (ei ? e.r * ei : 0), c.g * dim * tmpC[1] * k + (ei ? e.g * ei : 0), c.b * dim * tmpC[2] * k + (ei ? e.b * ei : 0)); }
  }
  const model = (name, x, y, z, rot = 0, s = 1, k = 1) => { const e = lib[name]; if (!e) { console.warn('Baustein fehlt:', name); return; } const m = mtx(x, y, z, rot, s); for (const p of e.parts) (p.mat.map ? put : putFlat)(p.geo, p.mat, m, x, y + 1.0, z, k); };

  // ---- Holz: Stämme und Bretter mit der Holztextur des Dorf-Pakets (Maserung längs)
  const woodSrc = findMat('MI_WoodTrim', 0x6a4a2c);
  const WOOD_NEW = 0xc8b8a0, WOOD_OLD = 0x7a8a72;
  function log(a, b, rad, dark = true) {
    const d = b.clone().sub(a), len = d.length(), g = new THREE.CylinderGeometry(rad * 0.94, rad, len, 7, 1);
    const uv = g.attributes.uv, u0 = r() * 3, v0 = dark ? 0.37 : 0.04, vh = dark ? 0.18 : 0.22;
    for (let i = 0; i < uv.count; i++) { const cu = uv.getX(i), cv = uv.getY(i); uv.setXY(i, u0 + cv * len / 2.0, v0 + cu * vh); }
    g.applyMatrix4(M4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), V(1, 1, 1)));
    return g;
  }
  function board(cx, cy, cz, sx, sy, sz, rotY = 0, rotZ = 0) {
    const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, u0 = r() * 3, long = Math.max(sx, sz);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * long / 2.0, 0.05 + uv.getY(i) * 0.2);
    g.applyMatrix4(M4().makeRotationY(rotY).multiply(M4().makeRotationZ(rotZ))); g.translate(cx, cy, cz); return g;
  }
  const merge = (list) => { // einfache Zusammenfassung (position, normal, uv)
    let n = 0; for (const g of list) n += (g.index ? g.index.count : g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return out;
  };
  // Türstock: zwei Stempel, eine Kappe. w = lichte Breite der Strecke
  function frameGeo(w, kind) {
    const h = w / 2, parts = [];
    if (kind === 'neu' || kind === 'alt') {
      const sag = kind === 'alt' ? 0.16 + r() * 0.14 : 0;
      parts.push(log(V(-h + 0.16, 0, 0), V(-h + 0.4, 2.9, 0), 0.115), log(V(h - 0.16, 0, 0), V(h - 0.4 - (kind === 'alt' ? 0.12 : 0), 2.9 - sag * 0.4, 0), 0.115));
      if (sag) { parts.push(log(V(-h + 0.12, 2.98, 0), V(0.1, 2.98 - sag, 0), 0.125), log(V(-0.05, 2.9 - sag, 0), V(h - 0.2, 2.94 - sag * 0.4, 0), 0.12)); parts.push(log(V(-h + 0.3, 1.5, 0.05), V(-h + 1.25, 2.85, 0.05), 0.07)); }
      else { parts.push(log(V(-h + 0.1, 2.99, 0), V(h - 0.1, 2.99, 0), 0.125)); parts.push(board(-h + 0.52, 2.86, 0, 0.26, 0.09, 0.2), board(h - 0.52, 2.86, 0, 0.26, 0.09, 0.2)); }
    } else { // gebrochen: ein Stumpf steht, Kappe hängt schräg, zweiter Stempel liegt
      parts.push(log(V(-h + 0.16, 0, 0), V(-h + 0.34, 2.2, 0.1), 0.115), log(V(-h + 0.3, 2.3, 0), V(h * 0.4, 0.2, 0.5), 0.12), log(V(h - 0.5, 0.12, -0.6), V(h - 0.2, 0.14, 1.5), 0.11), log(V(h - 0.16, 0, 0), V(h - 0.22, 0.9, -0.05), 0.115));
    }
    return merge(parts);
  }
  const frameCache = new Map();
  for (const f of L.frames) {
    const key = f.w.toFixed(1) + f.kind + (f.kind === 'neu' ? Math.floor(r() * 2) : Math.floor(r() * 3));
    let g = frameCache.get(key); if (!g) { g = frameGeo(f.w, f.kind); frameCache.set(key, g); }
    const m = M4().compose(V(f.x, 0, f.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.rot, f.tilt)), V(1, 1, 1));
    put(g, woodSrc, m, f.x, 2.2, f.z, 1, f.kind === 'neu' ? WOOD_NEW : WOOD_OLD);
  }
  // Verzug: Bretter unter der Firste zwischen zwei Türstöcken
  for (const p of L.planks) {
    const parts = [], n = Math.floor(p.w / 0.5);
    for (let i = 0; i < n; i++) { if (r() < (p.old ? 0.4 : 0.15)) continue; const x = -p.w / 2 + 0.45 + i * (p.w - 0.9) / Math.max(1, n - 1); const droop = p.old && r() < 0.3 ? 0.35 : 0; parts.push(board(x, 3.1 - droop * 0.5, 0, 0.2, 0.035, 2.5, (r() - 0.5) * 0.06, 0).applyMatrix4(M4().makeRotationX(droop * 0.25))); }
    if (parts.length) put(merge(parts), woodSrc, mtx(p.x, 0, p.z, p.rot), p.x, 2.6, p.z, 0.9, p.old ? WOOD_OLD : WOOD_NEW);
  }
  // Wegweiser: Pfahl mit Pfeilbrett in Richtung des richtigen Wegs
  for (const s of L.signs) {
    const tip = new THREE.CylinderGeometry(0.19, 0.19, 0.035, 3); tip.rotateX(Math.PI / 2); tip.rotateZ(-Math.PI / 2); tip.translate(0.44, 1.55, 0.06); { const uv = tip.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.2 + uv.getX(i) * 0.1, 0.06 + uv.getY(i) * 0.18); }
    const g = merge([log(V(0, 0, 0), V(0.04, 1.9, 0), 0.06), board(0, 1.55, 0.06, 0.7, 0.2, 0.035), tip]);
    put(g, woodSrc, mtx(s.x, 0, s.z, s.dir - Math.PI / 2), s.x, 1.5, s.z, 1.2, WOOD_NEW);
  }
  // Kohleflöz: schwarzes, kantiges Band am Stoß
  const coalMat = findMat('Mine_Kohle', 0x17181e), coalGlint = findMat('Mine_Kohleglanz', 0x2c3442);
  for (const s of L.seams) {
    const along = s.horiz ? [1, 0] : [0, 1], out = s.horiz ? [0, s.side] : [s.side, 0];
    const wx = s.x + out[0] * (s.w / 2), wz = s.z + out[1] * (s.w / 2), n = Math.ceil(s.len / 0.55), pos = [], uv = [];
    const pt = (t, y, d) => [wx + along[0] * t - out[0] * d, y, wz + along[1] * t - out[1] * d];
    let prev = null;
    for (let i = 0; i <= n; i++) { const t = -s.len / 2 + i * s.len / n, top = pt(t, 1.5 + r() * 0.35, 0.02), mid = pt(t + (r() - 0.5) * 0.2, 0.95 + r() * 0.2, 0.2 + r() * 0.16), bot = pt(t, 0.42 - r() * 0.2, 0.03); if (prev) { for (const [a, b, c] of [[prev.top, prev.mid, top], [top, prev.mid, mid], [prev.mid, prev.bot, mid], [mid, prev.bot, bot]]) { pos.push(...a, ...b, ...c); uv.push(0, 0, 0, 0, 0, 0); } } prev = { top, mid, bot }; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    // beide Seiten sichtbar machen (Reihenfolge der Ecken hängt von der Wandseite ab)
    const g2 = g.clone(); { const p = g2.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g2.computeVertexNormals(); }
    const lx = wx - out[0] * 0.6, lz = wz - out[1] * 0.6;
    putFlat(g, r() < 0.5 ? coalMat : coalGlint, M4(), lx, 1.2, lz, 1.4); putFlat(g2, coalMat, M4(), lx, 1.2, lz, 1.4);
  }
  // Gleise, Drehplatten, Loren, Geröll, Kisten …
  for (const q of L.rails) model('Gleis', q.x, 0.0, q.z, q.rot);
  for (const p of L.props) {
    if (p.n === 'Prellbock') { const g = merge([log(V(-0.42, 0, 0), V(-0.42, 0.9, 0.12), 0.09), log(V(0.42, 0, 0), V(0.42, 0.9, 0.12), 0.09), log(V(-0.62, 0.62, 0.02), V(0.62, 0.62, 0.02), 0.1), log(V(-0.42, 0.8, 0.1), V(-0.42, 0, 0.95), 0.06), log(V(0.42, 0.8, 0.1), V(0.42, 0, 0.95), 0.06)]); put(g, woodSrc, mtx(p.x, 0, p.z, p.rot), p.x, 1, p.z, 1, WOOD_NEW); continue; }
    model(p.n, p.x, p.y, p.z, p.rot, p.s, p.k || 1);
  }
  // Lampen: Modell am Haken, Leuchtpunkt als Sprite
  const glowPos = [], glowCol = [];
  for (const l of L.lamps) {
    if (l.hidden) continue;
    if (!l.crystal) model(l.green ? 'Grubenlampe_Gruen' : 'Grubenlampe', l.x, l.y + 0.34, l.z, r() * 6.28, 1, 1.5);
    glowPos.push(l.x, l.y + (l.crystal ? 0.1 : 0), l.z); const k = l.crystal ? 0.55 : 0.9; glowCol.push(l.c[0] * k, l.c[1] * k, l.c[2] * k);
  }
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); glowGeo.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glows = new THREE.Points(glowGeo, new THREE.PointsMaterial({ map: GLOW, size: 1.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })); glows.frustumCulled = false; group.add(glows);
  // Eingang: das Dungeon-Tor von Ebene 1 im Rücken
  { const e = L.entry, z = e.z + 3.72; model('DoorsGothicArch', e.x, 0, z, Math.PI, 1.0, 1.2); model('ArchGothic', e.x, 0, z + 0.1, Math.PI, V(0.86, 0.9, 1), 1.2); }
  // Portal der Wächterhalle
  model('Portalbogen', L.portal.x, 0, L.portal.z, 0, 0.92, 1.6);
  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  flatMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bake;\nvarying vec3 vBake;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvBake = bake;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vBake;');
  };
  flatMat.customProgramCacheKey = () => 'mine-flat';
  for (const [k, b] of flat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setAttribute('bake', new THREE.Float32BufferAttribute(b.bake, 3));
    const mesh = new THREE.Mesh(g, flatMat); mesh.matrixAutoUpdate = false;
    let c = chunkOf.get(k); if (!c) { const cg = new THREE.Group(); group.add(cg); g.computeBoundingSphere(); c = { key: k, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, group: cg, range }; chunks.push(c); chunkOf.set(k, c); }
    c.group.add(mesh);
  }
  const batchChunks = batch.build(group);
  // die Gebiete der Ausstattung an die des Felsens hängen (eine Sichtprüfung für beides)
  for (const bc of batchChunks) { const c = chunkOf.get(bc.key); if (c) c.group.add(bc.group); else chunks.push(bc); }

  // Spinnweben: durchscheinende Dreiecke in den oberen Ecken der alten Türstöcke
  if (L.webs.length) {
    const pos = [], uv = [];
    for (const w of L.webs) { const m = mtx(w.x, 0, w.z, w.rot), h = w.w / 2 - 0.35, s = 1.15 + r() * 0.5; const a = V(w.side * h, 2.9, 0).applyMatrix4(m), b = V(w.side * (h - s), 2.92, 0).applyMatrix4(m), c = V(w.side * (h - 0.12), 2.9 - s, 0).applyMatrix4(m); pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); uv.push(0, 1, 1, 1, 0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const webs = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: webTexture(), transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, color: 0x9ab0b4 })); webs.frustumCulled = false; group.add(webs);
  }

  // ================================================================ Echte Lichter: Himmelslicht (schwach), Lampe am Spieler, Portal
  group.add(new THREE.HemisphereLight(0x5a7890, 0x161a20, 0.3));
  const myLamp = new THREE.PointLight(0xc4e2ff, LAMP, 13, 1.25); group.add(myLamp);
  const portalLight = new THREE.PointLight(0x4ae8d0, 2, 26, 1.0); portalLight.position.set(L.portal.x, 2.4, L.portal.z + 2.5); group.add(portalLight);
  const portalMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { t: { value: 0 }, open: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform float open; varying vec2 vU; void main(){ float d = length(vU) * 2.0; float a = atan(vU.y, vU.x);
      float sw = sin(a * 3.0 + d * 9.0 - t * 2.2) * 0.5 + 0.5; vec3 c = mix(vec3(0.05,0.35,0.4), vec3(0.45,1.0,0.9), sw * (1.0 - d * 0.6));
      c = mix(c, vec3(1.0,0.45,0.15), smoothstep(0.55, 0.0, d) * open * 0.55);
      float al = smoothstep(1.0, 0.82, d) * mix(0.14, 0.92, open); gl_FragColor = vec4(c, al); }` });
  const portal = new THREE.Mesh(new THREE.CircleGeometry(1.78, 28), portalMat); portal.position.set(L.portal.x, 1.12, L.portal.z + 0.05); group.add(portal);
  let portalOpen = 0, portalTarget = 0;

  // Steinschlag des Wächters: Brocken fallen von der Firste
  const rocks = [];
  const rockGeo = lib.Fels_2?.parts[0].geo, rockMatFall = new THREE.MeshLambertMaterial({ color: 0x6a6e78, emissive: 0x0c1418, flatShading: true });
  function rockfall(x, z, delay) { if (!rockGeo) return; const m = new THREE.Mesh(rockGeo, rockMatFall); const y0 = Math.min(8, L.ceilAt(x, z) - 0.6); m.position.set(x, y0, z); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); m.scale.setScalar(0.8 + Math.random() * 0.5); m.visible = false; group.add(m); rocks.push({ m, t: 0, delay, y0 }); }

  const tmp = V();
  let dustAcc = 0;
  return {
    group, fog, background, chunks, rockfall,
    reset() { portalOpen = portalTarget = 0; for (const q of rocks) group.remove(q.m); rocks.length = 0; },
    onObj(ev) { if (ev.k === 'portal') portalTarget = 1; },
    update(dt, t, camPos, fx) {
      updateChunks(chunks, camPos);
      myLamp.position.set(camPos.x, camPos.y + 0.25, camPos.z); myLamp.intensity = LAMP * (1 + Math.sin(t * 13) * 0.02);
      glows.material.size = 1.5 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04;
      portalOpen += (portalTarget - portalOpen) * Math.min(1, dt * 1.5);
      portalMat.uniforms.t.value = t; portalMat.uniforms.open.value = portalOpen; portalLight.intensity = 2 + portalOpen * 5 + Math.sin(t * 2.1) * 0.3;
      for (let i = rocks.length - 1; i >= 0; i--) { const q = rocks[i]; q.t += dt; const fall = 0.45, k = (q.t - (q.delay - fall)) / fall; if (k > 0) { q.m.visible = true; q.m.position.y = Math.max(0.3, q.y0 * (1 - Math.min(1, k) ** 2)); q.m.rotation.x += dt * 5; } if (q.t > q.delay + 1.6) { group.remove(q.m); rocks.splice(i, 1); } else if (q.t > q.delay + 0.9) q.m.scale.multiplyScalar(Math.max(0, 1 - dt * 3)); }
      // Staub im Lampenlicht
      if (fx) { dustAcc += dt * 5; while (dustAcc > 1) { dustAcc--; fx.emit(tmp.set(camPos.x + (Math.random() - 0.5) * 7, 0.4 + Math.random() * 2.2, camPos.z + (Math.random() - 0.5) * 7), 1, 0x6a8a98, { speed: 0.06, life: 2.6, gravity: -0.03, drag: 0.5 }); } }
      if (fx && portalOpen > 0.5 && Math.random() < dt * 14) fx.emit(tmp.set(L.portal.x + (Math.random() - 0.5) * 3, 0.5 + Math.random() * 3, L.portal.z + 0.3), 1, 0x6affe0, { speed: 0.5, life: 1.2, gravity: -0.6 });
    },
  };
}
