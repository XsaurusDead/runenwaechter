// Stuben der Häuser im Offenen Grasland zeichnen (Daten: stuben.js): Möbel und Kleinkram, Rauchfang vom Kamin zum Schornstein, Kerzen- und Feuerschein.
// Gezeichnet wird nur, was man sieht: von außen reicht der Blick nur durch die Tür, und dort nur in den Ausschnitt, den die Öffnung freigibt.
import * as THREE from 'three';
import { lib, StaticBatch } from './assets.js';
import { hat, lege, lichter } from './mondschloss.js';
import { GLOW } from './fx.js';
import { fensterOrte } from './cozy1.js';
import { turmfenster } from './dorf.js';
import { makeRng } from './rng.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const mtx = (x, y, z, rot = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), typeof s === 'number' ? V(s, s, s) : V(...s));

// Blick ins Haus: Lage der Kamera in Hauskoordinaten, dann der Fächer durch die Türöffnung (halbe Breite 0,75 m)
function blick(L) {
  const H = L.houses.map(h => ({ x: h.x, z: h.z, c: Math.cos(h.rot), s: Math.sin(h.rot), w: h.w / 2, l: h.l / 2, tuer: h.type === 'C' ? 1 : 0 }));
  return (cx, cy, cz, B, b) => {
    const mx = (B[b] + B[b + 3]) / 2, mz = (B[b + 2] + B[b + 5]) / 2, rad = Math.hypot(B[b + 3] - B[b], B[b + 5] - B[b + 2]) / 2; let h = null, best = 1e9;
    for (const q of H) { const d = (q.x - mx) ** 2 + (q.z - mz) ** 2; if (d < best) { best = d; h = q; } }
    if (!h || best > 36) return false;
    const dx = cx - h.x, dz = cz - h.z, X = dx * h.c - dz * h.s, Z = dx * h.s + dz * h.c;
    if (Math.abs(X) < h.w + 0.3 && Math.abs(Z) < h.l + 0.3) return false;   // drinnen oder in der Tür
    if (Z < h.l) return true;
    const ex = mx - h.x, ez = mz - h.z, x = ex * h.c - ez * h.s, z = Math.min(h.l - 0.05, ex * h.s + ez * h.c), t = (Z - z) / (Z - h.l);
    const a = X + (h.tuer - 0.85 - X) * t, e = X + (h.tuer + 0.85 - X) * t;
    return x + rad < Math.min(a, e) || x - rad > Math.max(a, e);
  };
}

// Umgekehrt: wer in einem Haus oder Wachturm steht, sieht die Landschaft nur durch die Tür (siehe unten). zelle: für StaticBatch und Zellwerk · kugel(cx, cy, cz, x, z, r): für Scatter
export function draussen(L) {
  const H = L.houses.map(h => ({ x: h.x, y: h.y, z: h.z, c: Math.cos(h.rot), s: Math.sin(h.rot), w: h.w / 2, l: h.l / 2, tuer: h.type === 'C' ? 1 : 0 }));
  // Wachtürme: Tür und offene Schlitze (nur im alten Bausatz, die neuen Fenster sind verglast und undurchsichtig) je Stockwerk als Strecken in der Wand (lokal), seitlich etwas Luft für beide Augen
  const T = (L.towers || []).map(t => { const auf = [[[0.1, 2, 1.9, 2]], []]; for (const p of t.pieces || []) { const w = /Window/.test(p.n) ? 0.6 : 0; if (w) auf[p.y > 1 ? 1 : 0].push([p.x - w * Math.cos(p.r), p.z + w * Math.sin(p.r), p.x + w * Math.cos(p.r), p.z - w * Math.sin(p.r)]); } return { x: t.x, y: t.y, z: t.z, c: Math.cos(t.rot), s: Math.sin(t.rot), auf, turm: true, sicht: [] }; });
  // Trifft der Kreis (x, z, r) den Blickkegel von (X, Z) durch die Strecke a?
  const kegel = (a, x, z, r) => { let ax = a[0] - X, az = a[1] - Z, bx = a[2] - X, bz = a[3] - Z; if (ax * bz - az * bx < 0) { let q = ax; ax = bx; bx = q; q = az; az = bz; bz = q; } const qx = x - X, qz = z - Z; return ax * qz - az * qx > -r * Math.hypot(ax, az) && qx * bz - qz * bx > -r * Math.hypot(bx, bz) && qx * (ax + bx) + qz * (az + bz) > -r; };
  let vx = 1e9, vy = 0, vz = 0, h = null, X = 0, Z = 0;
  const haus = (cx, cy, cz) => { if (cx === vx && cz === vz && cy === vy) return h; vx = cx; vy = cy; vz = cz; h = null;
    for (const q of H) { const dx = cx - q.x, dz = cz - q.z; if (dx * dx + dz * dz > 40 || cy < q.y - 0.5 || cy > q.y + 3) continue; const x = dx * q.c - dz * q.s, z = dx * q.s + dz * q.c; if (Math.abs(x) < q.w - 0.05 && z > 0.05 - q.l && z < q.l - 0.4) { h = q; X = x; Z = z; break; } }
    if (!h) for (const q of T) { const dx = cx - q.x, dz = cz - q.z, hoch = cy - q.y; if (dx * dx + dz * dz > 8 || hoch < -0.5 || hoch > 6.4) continue; const x = dx * q.c - dz * q.s, z = dx * q.s + dz * q.c; if (Math.abs(x) > 1.8 || Math.abs(z) > 1.8) continue; q.sicht.length = 0; if (hoch < 4.5) q.sicht.push(...q.auf[0]); if (hoch > 2.6) q.sicht.push(...q.auf[1]);
      if (!q.sicht.some(a => Math.hypot((a[0] + a[2]) / 2 - x, (a[1] + a[3]) / 2 - z) < 0.75)) { h = q; X = x; Z = z; } break; }   // dicht an Tür oder Fenster: alles zeichnen
    return h; };
  const zu = (x, z, r) => { const dx = x - h.x, dz = z - h.z, lx = dx * h.c - dz * h.s, lz = dx * h.s + dz * h.c;
    if (h.turm) { if (Math.abs(lx) < 3.4 + r && Math.abs(lz) < 3.4 + r) return false; for (const a of h.sicht) if (kegel(a, lx, lz, r)) return false; return true; }
    if (Math.abs(lx) < h.w + 1.2 + r && lz > -h.l - 1.2 - r && lz < h.l + 1.2 + r) return false;   // das Haus selbst und was daran steht
    if (lz + r < h.l) return true;
    const t = (lz + r - Z) / (h.l - Z), a = X + (h.tuer - 0.8 - X) * t, e = X + (h.tuer + 0.8 - X) * t; return lx + r < Math.min(a, h.tuer - 0.8) || lx - r > Math.max(e, h.tuer + 0.8); };
  // Zellen genau: der Kasten muss in den Grundriss ragen (der Bau selbst und seine Einrichtung) oder mit einer Ecke in jeden Rand des Blickkegels durch eine Öffnung
  const EX = new Float64Array(4), EZ = new Float64Array(4), TUER = [[0, 0, 0, 0]];
  const kasten = (B, b) => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < 4; i++) { const dx = B[b + (i & 1) * 3] - h.x, dz = B[b + 2 + (i >> 1) * 3] - h.z, x = EX[i] = dx * h.c - dz * h.s, z = EZ[i] = dx * h.s + dz * h.c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const w = h.turm ? 2.3 : h.w + 0.2, l = h.turm ? 2.3 : h.l + 0.2; if (x0 < w && x1 > -w && z0 < l && z1 > -l) return false;
    let O = h.sicht; if (!h.turm) { O = TUER; const a = TUER[0]; a[0] = h.tuer - 0.95; a[2] = h.tuer + 0.95; a[1] = a[3] = h.l; }
    for (const a of O) { let ax = a[0] - X, az = a[1] - Z, bx = a[2] - X, bz = a[3] - Z; if (ax * bz - az * bx < 0) { let q = ax; ax = bx; bx = q; q = az; az = bz; bz = q; } let m = 0; for (let i = 0; i < 4; i++) { const qx = EX[i] - X, qz = EZ[i] - Z; if (ax * qz - az * qx >= 0) m |= 1; if (qx * bz - qz * bx >= 0) m |= 2; if (qx * (ax + bx) + qz * (az + bz) >= 0) m |= 4; } if (m === 7) return false; }
    return true;
  };
  return { zelle: (cx, cy, cz, B, b) => !!haus(cx, cy, cz) && kasten(B, b), kugel: (cx, cy, cz, x, z, r) => !!haus(cx, cy, cz) && zu(x, z, r) };
}

// Verputzter Rauchfang: vom Kaminsims schräg hinauf zum Schornstein, der unter dem Dach endet. u: Schornstein x0, x1, z0, z1 (x von der Wand weg gemessen)
function rauchfang({ seite, z0, z1, u: [ux0, ux1, uz0, uz1] }) {
  const y0 = 1.58, y1 = 3.97, N = 6, P = [], C = [], I = [], farbe = new THREE.Color(), russ = new THREE.Color(0x6b5a4a), putz = new THREE.Color(0xd9c9a4);
  // Querschnitt in Höhe t: vorn (zum Raum), Seiten; hinten an der Wand offen
  const ring = (t) => { const f = t * t * (3 - 2 * t), vorn = 2.02 + (ux0 - 2.02) * f, hinten = 2.86 + (ux1 - 2.86) * f, a = z0 + (uz0 - z0) * f, e = z1 + (uz1 - z1) * f; return [[hinten, a], [vorn, a], [vorn, e], [hinten, e], [hinten, a]]; };
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, A = ring(t0), B = ring(t1), n = P.length / 3;
    for (const [q, t] of [[A[k], t0], [A[k + 1], t0], [B[k + 1], t1], [B[k], t1]]) { P.push(seite * q[0], y0 + (y1 - y0) * t, q[1]); farbe.copy(russ).lerp(putz, Math.min(1, 0.35 + t * 2.2)); C.push(farbe.r, farbe.g, farbe.b); }
    if (seite > 0) I.push(n, n + 1, n + 2, n, n + 2, n + 3); else I.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingBox(); return g;
}

// Blick durch die Butzenscheiben: Himmel, Ferne und Wiese verschwommen gemalt, je Stimmung andere Farben [oben, Horizont, Wiese, Bäume]
const AUSSICHT = { tag: ['#86bfe8', '#f2f6e0', '#8cc46a', '#3f7a48'], nacht: ['#0c1536', '#33487e', '#101d30', '#0a1424'], herbst: ['#d98a58', '#ffe2a4', '#b98444', '#7a4424'], gewitter: ['#3c4a58', '#8b99a3', '#3c4c42', '#22302c'] };
const bilder = new Map();
function aussicht(art) {
  if (bilder.has(art)) return bilder.get(art);
  const [o, h, w, b] = AUSSICHT[art] || AUSSICHT.tag, c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), r = makeRng(77);
  const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, o); v.addColorStop(0.6, h); v.addColorStop(0.64, w); v.addColorStop(1, w); g.fillStyle = v; g.fillRect(0, 0, 512, 128);
  const fleck = (x, y, R, farbe, a) => { for (const X of [x - 512, x, x + 512]) { const f = g.createRadialGradient(X, y, 0, X, y, R); f.addColorStop(0, farbe); f.addColorStop(0.55, farbe); f.addColorStop(1, farbe + '00'); g.globalAlpha = a; g.fillStyle = f; g.fillRect(X - R, y - R, 2 * R, 2 * R); } };
  for (let i = 0; i < 9; i++) fleck(r() * 512, 14 + r() * 40, 16 + r() * 22, h, 0.35); for (let i = 0; i < 26; i++) fleck(r() * 512, 74 - r() * 14, 9 + r() * 15, b, 0.6); for (let i = 0; i < 20; i++) fleck(r() * 512, 92 + r() * 34, 6 + r() * 12, h, 0.22);
  if (art === 'nacht') { fleck(140, 26, 15, '#e8ecff', 0.9); for (let i = 0; i < 24; i++) fleck(r() * 512, r() * 66, 2.4, '#dfe6ff', 0.8); }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.userData.shared = true; bilder.set(art, t); return t;
}
// Vieleck an den vier Zimmerwänden beschneiden (Hauskoordinaten x, z)
const beschnitten = (poly, w, l) => { for (const [i, g, s] of [[0, w, 1], [0, -w, -1], [1, l, 1], [1, -l, -1]]) { const out = []; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], ia = a[i] * s <= g * s, ib = b[i] * s <= g * s; if (ia) out.push(a); if (ia !== ib) { const t = (g - a[i]) / (b[i] - a[i]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } poly = out; if (!poly.length) break; } return poly; };
// Fenster von innen: Scheiben mit Aussicht hinter den Sprossen (Öffnung 0,75 × 1,0 m) und Sonnenflecken auf den Dielen. sonne: Richtung zur Sonne oder null
function fenster(L, group, sonne) {
  const P = [], T = [], I = [], F = [], r = makeRng(L.seed ^ 0x3e1);
  for (const h of [...L.houses, ...(L.towers || []).map((t, i) => ({ x: t.x, y: t.y, z: t.z, rot: t.rot, w: 4, l: 4, orte: turmfenster(i) }))]) {
    const base = mtx(h.x, h.y, h.z, h.rot), c = Math.cos(h.rot), s = Math.sin(h.rot), S = sonne && [sonne.x * c - sonne.z * s, sonne.y, sonne.x * s + sonne.z * c];
    for (const w of h.orte || fensterOrte(h)) {
      const oben = w.y > 3 ? w.y - 1.63 : 0, nx = Math.round(w.nx), nz = Math.round(w.nz), x = w.x - nx * 0.346, z = w.z - nz * 0.346, tx = nz, tz = -nx, u0 = r(), n = P.length / 3;   // tx, tz: von draußen gesehen nach rechts, von innen nach links
      for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const q = V(x + tx * a * 0.375, 1.135 + oben + b * 1.01, z + tz * a * 0.375).applyMatrix4(base); P.push(q.x, q.y, q.z); T.push(u0 - a * 0.094, b); }
      I.push(n, n + 2, n + 1, n, n + 3, n + 2);
      if (oben || !S || S[1] < 0.12 || nx * S[0] + nz * S[2] < 0.12) continue;
      for (const [a0, a1] of [[-0.36, -0.035], [0.035, 0.36]]) for (const [b0, b1] of [[1.15, 1.69], [1.75, 2.12]]) {
        const eck = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, y]) => { const t = (y - 0.09) / S[1]; return [x + tx * a - S[0] * t, z + tz * a - S[2] * t]; }), poly = beschnitten(eck, h.w / 2 - 0.2, h.l / 2 - 0.2);
        for (let k = 1; k < poly.length - 1; k++) for (const e of [poly[0], poly[k], poly[k + 1]]) { const q = V(e[0], 0.09, e[1]).applyMatrix4(base); F.push(q.x, q.y, q.z); } }
    }
  }
  if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: aussicht(L.variant), fog: false }))); }
  if (F.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: { herbst: 0xff9a48, nacht: 0x7f9cff }[L.variant] || 0xffe0a0, transparent: true, opacity: L.variant === 'nacht' ? 0.16 : 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = 1; group.add(m); }
}

// stufen: Umschaltgrenzen der Fernstufen; gibt { update(t, camPos) } zurück
export function baueStuben(L, group, stufen, sonne) {
  fenster(L, group, sonne);
  const verdeckt = blick(L), gross = new StaticBatch({ range: 30, stufen, verdeckt }), klein = new StaticBatch({ range: 13, stufen, verdeckt }), kerzen = [], feuer = [], fehlt = new Set();
  const putz = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), KOPF = new THREE.Matrix4().makeRotationX(Math.PI), LIEGT = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  for (const h of L.houses) {
    const base = mtx(h.x, h.y, h.z, h.rot), feld = (x, z) => `${h.id}:${Math.floor((x + h.w / 2) / 2)},${Math.floor((z + h.l / 2) / 2)}`;
    for (const p of h.furniture) {
      const kurz = p.n.replace(/^(MO|MH|RW)_/, ''), n = lib[p.n] ? p.n : lib[kurz] ? kurz : null; if (!n) { if (!fehlt.has(p.n)) { fehlt.add(p.n); console.warn('Stube: Baustein fehlt', p.n); } continue; }
      const m = base.clone().multiply(mtx(p.x, p.y, p.z, p.r, p.s)), B = p.klein ? klein : gross, ck = feld(p.x, p.z); if (p.kopf) m.multiply(p.kopf === 'liegt' ? LIEGT : KOPF);
      if (n.startsWith('MO_') && hat(kurz)) lege(B, kurz, m, ck, p.ton); else B.add(n, m, ck);
      const ziel = kurz === 'Kaminfeuer' ? feuer : kerzen, ab = ziel.length; for (const l of lib[n].licht || []) { const q = V(...l).applyMatrix4(m); let nah = false; for (let k = ab; k < ziel.length; k += 3) nah ||= Math.hypot(ziel[k] - q.x, ziel[k + 1] - q.y, ziel[k + 2] - q.z) < 0.12; if (!nah) ziel.push(q.x, q.y, q.z); }   // dicht stehende Kerzen teilen sich einen Schein
    }
    if (h.rauchfang && hat('Kamin')) gross.addGeo(rauchfang(h.rauchfang), putz, base, feld(h.rauchfang.seite * 2.2, h.rauchfang.z0));
  }
  gross.build(group); klein.build(group);
  const schein = (P, size, color, opacity) => { if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, color, size, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(o); return o; };
  const kerze = schein(kerzen, 0.42, 0xffb860, 0.55), glut = schein(feuer, 2.1, 0xff8a30, 0.5);
  return { update(t) { const f = 0.9 + 0.06 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 14.7 + 1.3); if (kerze) kerze.material.opacity = 0.55 * f; if (glut) { glut.material.opacity = 0.5 * f; glut.material.size = 2.1 * (0.94 + 0.06 * f); } } };
}
