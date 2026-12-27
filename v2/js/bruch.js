// Bruchwerk: zerlegt Modelle in Stücke (nach Zusammenhang oder an schrägen Bruchflächen, mit geschlossenen Bruchkanten) und lässt sie als starre Körper fallen, aufschlagen, kippen und liegen bleiben.
// Alle Stücke eines Stoffs liegen in einem einzigen Netz (je Stück ein Knochen): ein Zeichenaufruf, egal wie viele Trümmer fliegen. Benutzt von tore.js.
import * as THREE from 'three';

// ---- Netze lesen, zerteilen, schneiden. Ein Stück: { A: { Name: { s, v } }, I }
export function lese(geo, M = null) {
  const A = {}, N = new THREE.Matrix3(); if (M) N.getNormalMatrix(M);
  for (const [k, a] of Object.entries(geo.attributes)) { if (a.isInstancedBufferAttribute) continue; const s = a.itemSize, n = a.count, v = new Float32Array(n * s);
    if (!a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array) v.set(a.array.subarray(0, n * s)); else for (let i = 0; i < n; i++) for (let e = 0; e < s; e++) v[i * s + e] = a.getComponent(i, e);
    if (M && k === 'position') { const m = M.elements; for (let i = 0; i < v.length; i += s) { const x = v[i], y = v[i + 1], z = v[i + 2]; v[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; v[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; v[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } }
    else if (M && k === 'normal') { const m = N.elements; for (let i = 0; i < v.length; i += s) { const x = v[i], y = v[i + 1], z = v[i + 2], a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z, c = m[2] * x + m[5] * y + m[8] * z, l = Math.sqrt(a * a + b * b + c * c) || 1; v[i] = a / l; v[i + 1] = b / l; v[i + 2] = c / l; } }
    A[k] = { s, v }; }
  return { A, I: geo.index ? Array.from(geo.index.array) : Array.from({ length: geo.attributes.position.count }, (_, i) => i) };
}
let NEU = new Int32Array(4096);   // Merkfeld für knapp, zwischen zwei Aufrufen immer leer
export function knapp(S) {   // nur die benutzten Ecken behalten
  const zahl = S.A.position.v.length / S.A.position.s, L = [], I = new Array(S.I.length), A = {}; if (NEU.length < zahl) NEU = new Int32Array(zahl); const neu = NEU;
  for (let t = 0; t < I.length; t++) { const i = S.I[t]; if (!neu[i]) { L.push(i); neu[i] = L.length; } I[t] = neu[i] - 1; } for (const i of L) neu[i] = 0;
  for (const k in S.A) { const a = S.A[k], s = a.s, q = a.v, v = new Float32Array(L.length * s); for (let n = 0, o = 0; n < L.length; n++) for (let e = 0, i = L[n] * s; e < s; e++) v[o++] = q[i + e]; A[k] = { s, v }; } return { A, I };
}
export function kasten(...Ss) {
  let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity; for (const S of Ss) { const v = S.A.position.v, s = S.A.position.s, I = S.I; for (let t = 0; t < I.length; t++) { const i = I[t] * s, x = v[i], y = v[i + 1], z = v[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; } }
  return new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f));
}
export function einzeln(S) {   // zusammenhängende Stücke: über gemeinsame Ecken, gleiche Orte (auf einen halben Millimeter) gelten als eine Ecke
  const P = S.A.position, v = P.v, n = v.length / P.s, I = S.I, W = new Int32Array(n), f = (i) => { while (W[i] !== i) i = W[i] = W[W[i]]; return i; }, da = new Uint8Array(n), K = new Map(); for (let i = 0; i < n; i++) W[i] = i;
  const X = new Int32Array(n * 3); let g = 16; while (g < n * 2) g *= 2; const T = new Int32Array(g), M = g - 1;
  for (let t = 0; t < I.length; t++) { const i = I[t]; if (da[i]) continue; da[i] = 1; const x = X[i * 3] = Math.round(v[i * P.s] * 2000), y = X[i * 3 + 1] = Math.round(v[i * P.s + 1] * 2000), z = X[i * 3 + 2] = Math.round(v[i * P.s + 2] * 2000); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & M;
    for (let q; ; h = (h + 1) & M) { q = T[h] - 1; if (q < 0) { T[h] = i + 1; break; } if (X[q * 3] === x && X[q * 3 + 1] === y && X[q * 3 + 2] === z) { W[f(i)] = f(q); break; } } }
  for (let t = 0; t < I.length; t += 3) { const a = f(I[t]); W[f(I[t + 1])] = a; W[f(I[t + 2])] = f(a); } for (let t = 0; t < I.length; t += 3) { const k = f(I[t]); let e = K.get(k); if (!e) K.set(k, e = []); e.push(I[t], I[t + 1], I[t + 2]); }
  return [...K.values()].map(I => knapp({ A: S.A, I }));
}
// An der Ebene n·p = d teilen: [Seite in Richtung n, andere Seite]; fehlt eine Seite, steht dort null. hell: Aufhellung der frischen Bruchfläche
export function schneide(S, n, d, hell = 1.2) {
  const P = S.A.position, N = Object.keys(S.A), I = S.I, zahl = P.v.length / P.s, F = new Float64Array(zahl); let vorn = true, hinten = true;
  for (let i = 0, o = 0; i < zahl; i++, o += P.s) { const f = F[i] = P.v[o] * n.x + P.v[o + 1] * n.y + P.v[o + 2] * n.z - d; if (f <= 0) vorn = false; if (f >= 0) hinten = false; }
  if (vorn || hinten) { if (!I.length) return [null, null]; const k = knapp(S); return vorn ? [k, null] : [null, k]; }   // die Ebene trifft das Stück nicht
  // je Seite: Ecken als (i, j, Anteil), erst am Schluss in einem Zug gefüllt. j < 0: Ecke des Stücks, sonst Schnittpunkt auf der Kante i–j
  const seite = [0, 1].map(() => ({ i: [], j: [], t: [], I: [], alt: new Int32Array(zahl), kante: new Map() })), schnitt = [], V = [0, 0, 0, 0, 0, 0];
  const ecke = (q, i) => { let e = q.alt[i]; if (!e) { q.i.push(i); q.j.push(-1); q.t.push(0); e = q.alt[i] = q.i.length; } return e - 1; };
  const kante = (q, i, j, t) => { const k = i * zahl + j; let e = q.kante.get(k); if (e === undefined) { e = q.i.length; q.kante.set(k, e); q.i.push(i); q.j.push(j); q.t.push(t); } return e; };
  for (let t = 0; t < I.length; t += 3) for (let w = 0; w < 2; w++) { const q = seite[w]; let c = 0;
    for (let e = 0; e < 3; e++) { const i = I[t + e], j = I[t + (e + 1) % 3], a = w ? -F[i] : F[i], b = w ? -F[j] : F[j]; if (a >= 0) V[c++] = ecke(q, i); if ((a >= 0) !== (b >= 0)) { const v = V[c++] = i < j ? kante(q, i, j, a / (a - b)) : kante(q, j, i, b / (b - a)); if (!w) schnitt.push(v); } }
    for (let e = 2; e < c; e++) q.I.push(V[0], V[e - 1], V[e]); }
  const L = [...new Set(schnitt)], deckel = L.length > 2 && seite[1].I.length > 0;
  for (const q of seite) { const m = q.i.length; q.c = m; q.A = {}; for (const k of N) { const a = S.A[k], s = a.s, x = a.v, v = new Float32Array((m + (deckel ? L.length + 1 : 0)) * s); for (let e = 0, o = 0; e < m; e++) { const i = q.i[e] * s, j = q.j[e], t = q.t[e]; if (j < 0) for (let u = 0; u < s; u++) v[o++] = x[i + u]; else for (let u = 0, r = j * s; u < s; u++) v[o++] = x[i + u] * (1 - t) + x[r + u] * t; } q.A[k] = { s, v }; } }
  // Bruchfläche: Schnittpunkte um ihre Mitte sortieren und als Fächer schließen (die Stücke sind näherungsweise konvex)
  if (deckel) { const q0 = seite[0], pv = q0.A.position.v, m = new THREE.Vector3(), a = new THREE.Vector3(), u = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(), w = new THREE.Vector3().crossVectors(n, u); for (const i of L) m.add(a.fromArray(pv, i * 3)); m.divideScalar(L.length);
    const O = L.map(i => { a.fromArray(pv, i * 3).sub(m); return [Math.atan2(a.dot(w), a.dot(u)), i]; }).sort((x, y) => x[0] - y[0]).map(x => x[1]); let hellste = O[0], hm = -1; if (q0.A.color) for (const i of O) { const s = S.A.color.s, v = q0.A.color.v, x = v[i * s] + v[i * s + 1] + v[i * s + 2]; if (x > hm) { hm = x; hellste = i; } }
    for (let s = 0; s < 2; s++) { const q = seite[s], r = s ? 1 : -1, b = q.c, W = O.length;
      for (const k of N) { const z = q.A[k].v, g = S.A[k].s, x = q0.A[k].v; let o = b * g; for (let i = -1; i < W; i++) { if (k === 'normal') { z[o++] = n.x * r; z[o++] = n.y * r; z[o++] = n.z * r; } else if (k === 'position') { if (i < 0) { z[o++] = m.x; z[o++] = m.y; z[o++] = m.z; } else for (let e = 0; e < 3; e++) z[o++] = pv[O[i] * 3 + e]; } else for (let e = 0; e < g; e++) { const h = x[hellste * g + e]; z[o++] = k === 'color' && e < 3 ? h * hell : h; } } }
      for (let i = 0; i < W; i++) { const j = (i + 1) % W; if (s) q.I.push(b, b + 1 + i, b + 1 + j); else q.I.push(b, b + 1 + j, b + 1 + i); } } }
  return seite.map(q => q.I.length ? { A: q.A, I: q.I } : null);
}
// Mehrfach teilen: Schnitte [{ n, d }] nacheinander auf alle Stücke
export const splittere = (S, schnitte, hell) => schnitte.reduce((L, s) => L.flatMap(q => schneide(q, s.n, s.d, hell).filter(Boolean)), [S]);
export function alsNetz(L) {   // Stücke zu einem Netz zusammenlegen
  const N = Object.keys(L[0].A).filter(k => L.every(S => S.A[k]?.s === L[0].A[k].s)), g = new THREE.BufferGeometry(); let b = 0, n = 0, o = 0; for (const S of L) { b += S.A.position.v.length / S.A.position.s; n += S.I.length; }
  const I = b > 65535 ? new Uint32Array(n) : new Uint16Array(n); b = 0; for (const S of L) { const Q = S.I; for (let t = 0; t < Q.length; t++) I[o++] = Q[t] + b; b += S.A.position.v.length / S.A.position.s; }
  for (const k of N) { const v = new Float32Array(b * L[0].A[k].s); let o = 0; for (const S of L) { v.set(S.A[k].v, o); o += S.A[k].v.length; } g.setAttribute(k, new THREE.BufferAttribute(v, L[0].A[k].s)); } g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// Spitze Späne in der Farbe eines Stücks: für Holzsplitter und Eissplitter. Liefert Stücke um den Punkt c
export function spaene(S, c, anzahl, lang, dick, zufall, richtung = null) {
  const L = [], N = Object.keys(S.A), m = S.A.position.v.length / S.A.position.s; for (let i = 0; i < anzahl; i++) { const q = Math.floor(zufall() * m), l = lang * (0.45 + zufall() * 0.9), r = dick * (0.6 + zufall() * 0.8), ax = richtung ? new THREE.Vector3().copy(richtung).multiplyScalar(zufall() < 0.5 ? 1 : -1) : new THREE.Vector3(zufall() - 0.5, zufall() - 0.5, zufall() - 0.5).normalize(); ax.x += (zufall() - 0.5) * 0.4; ax.y += (zufall() - 0.5) * 0.4; ax.normalize();
    const u = new THREE.Vector3(0.3, 0.2, 1).cross(ax).normalize(), v = new THREE.Vector3().crossVectors(ax, u), o = new THREE.Vector3(c.x + (zufall() - 0.5) * dick * 3, c.y + (zufall() - 0.5) * dick * 5, c.z + (zufall() - 0.5) * dick * 2), E = [o.clone().addScaledVector(ax, l * 0.62), ...[0, 1, 2].map(k => o.clone().addScaledVector(ax, -l * 0.38 * (0.7 + 0.3 * k)).addScaledVector(u, r * Math.cos(k * 2.1)).addScaledVector(v, r * Math.sin(k * 2.1)))], F = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]], A = Object.fromEntries(N.map(k => [k, { s: S.A[k].s, v: [] }])), I = [];
    for (const f of F) { const nn = new THREE.Vector3().subVectors(E[f[1]], E[f[0]]).cross(new THREE.Vector3().subVectors(E[f[2]], E[f[0]])).normalize(); for (const e of f) { for (const k of N) { const a = S.A[k]; if (k === 'position') A[k].v.push(E[e].x, E[e].y, E[e].z); else if (k === 'normal') A[k].v.push(nn.x, nn.y, nn.z); else for (let x = 0; x < a.s; x++) A[k].v.push(a.v[q * a.s + x] * (k === 'color' && x < 3 ? 1.25 : 1)); } I.push(I.length); } } L.push({ A: Object.fromEntries(N.map(k => [k, { s: A[k].s, v: Float32Array.from(A[k].v) }])), I }); }
  return L;
}

// ---- Trümmer als starre Körper. koerper: [{ teile: [{ S, mat }], dichte, luft, prall }]; alles in den Koordinaten von gruppe (nur um die Hochachse gedreht), boden(x, z) liefert dort die Höhe
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _s = new THREE.Vector3();
export class Truemmer {
  constructor(gruppe, koerper, { boden = () => 0, prall = 0.28, reibung = 0.55, g = 9.8, aufprall = null } = {}) {
    this.boden = boden; this.prall = prall; this.reibung = reibung; this.g = g; this.aufprall = aufprall; this.zeit = 0; this.laeuft = false; this.root = new THREE.Group(); this.root.name = 'Truemmer'; gruppe.add(this.root); const je = new Map();
    this.K = koerper.map((k, i) => { const b = kasten(...k.teile.map(t => t.S)), c = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).multiplyScalar(0.5); h.x = Math.max(h.x, 0.006); h.y = Math.max(h.y, 0.006); h.z = Math.max(h.z, 0.006); for (const t of k.teile) { if (!je.has(t.mat)) je.set(t.mat, []); je.get(t.mat).push([t.S, i]); }
      const m = Math.max(0.02, h.x * h.y * h.z * 8 * (k.dichte || 600)), iv = new THREE.Vector3(3 / (m * (h.y * h.y + h.z * h.z)), 3 / (m * (h.x * h.x + h.z * h.z)), 3 / (m * (h.x * h.x + h.y * h.y)));
      return { i, c0: c, h, m, iv, p: c.clone(), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), s: 1, frei: false, ruht: false, still: 0, alter: 0, luft: k.luft || 0, prall: k.prall ?? prall, r: h.length(), daten: k.daten || {}, takt: Math.random() * 9 }; });
    const knochen = this.K.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), inv = this.K.map(k => new THREE.Matrix4().makeTranslation(-k.c0.x, -k.c0.y, -k.c0.z)); this.skelett = new THREE.Skeleton(knochen, inv);
    this.netze = [...je].map(([mat, L]) => { const g_ = alsNetz(L.map(l => l[0])), n = g_.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0; for (const [S, i] of L) { const c = S.A.position.v.length / S.A.position.s; for (let e = 0; e < c; e++) { si[(o + e) * 4] = i; sw[(o + e) * 4] = 1; } o += c; } g_.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g_.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const netz = new THREE.SkinnedMesh(g_, mat); netz.bindMode = THREE.DetachedBindMode; netz.bind(this.skelett, new THREE.Matrix4()); netz.frustumCulled = false; netz.raycast = () => {}; netz.visible = false; this.root.add(netz); return netz; });
    this.lege();
  }
  zeige(an) { for (const n of this.netze) n.visible = an; }
  heil() { this.laeuft = false; this.zeit = 0; this.zeige(false); for (const k of this.K) { k.p.copy(k.c0); k.q.identity(); k.v.set(0, 0, 0); k.w.set(0, 0, 0); k.s = 1; k.frei = k.ruht = false; k.still = k.alter = 0; } this.lege(); }
  lege() { for (const k of this.K) this.skelett.bones[k.i].matrixWorld.compose(k.p, k.q, _s.setScalar(Math.max(k.s, 1e-4))); }
  // Lösen: Geschwindigkeit v, Drehung w (rad/s)
  los(k, v, w) { k.frei = true; k.ruht = false; k.v.copy(v); k.w.copy(w); this.laeuft = true; }
  stoss(k, r, n, j) { k.v.addScaledVector(n, j / k.m); _k.crossVectors(r, n).multiplyScalar(j).applyQuaternion(_qi).multiply(k.iv).applyQuaternion(k.q); k.w.add(_k); }
  gegen(k, r, n) { _k.crossVectors(r, n).applyQuaternion(_qi).multiply(k.iv).applyQuaternion(k.q).cross(r); return 1 / k.m + _k.dot(n); }   // Kehrwert der wirksamen Masse
  schritt(k, h) {
    k.v.y -= this.g * h; if (k.luft) { k.v.multiplyScalar(Math.exp(-k.luft * h)); k.takt += h; k.v.x += Math.sin(k.takt * 5.1 + k.i) * k.luft * 0.5 * h; k.v.z += Math.cos(k.takt * 4.3 + k.i * 2) * k.luft * 0.4 * h; k.w.multiplyScalar(Math.exp(-0.6 * h)); } k.p.addScaledVector(k.v, h); const wl = k.w.length(); if (wl > 30) k.w.multiplyScalar(30 / wl);
    _q.set(k.w.x * h * 0.5, k.w.y * h * 0.5, k.w.z * h * 0.5, 0).multiply(k.q); k.q.set(k.q.x + _q.x, k.q.y + _q.y, k.q.z + _q.z, k.q.w + _q.w).normalize(); const y0 = this.boden(k.p.x, k.p.z); if (k.p.y - k.r > y0 + 0.02) return 0;
    _qi.copy(k.q).invert(); let tief = 0, hart = 0; k.auf = 0; for (let e = 0; e < 8; e++) { _r.set(e & 1 ? k.h.x : -k.h.x, e & 2 ? k.h.y : -k.h.y, e & 4 ? k.h.z : -k.h.z).applyQuaternion(k.q); const u = this.boden(k.p.x + _r.x, k.p.z + _r.z) - (k.p.y + _r.y); if (u > -0.02) k.auf++; if (u <= 0) continue; tief = Math.max(tief, u); _u.crossVectors(k.w, _r).add(k.v); const vy = _u.y; if (vy >= 0) continue; hart = Math.max(hart, -vy);
      const N = _t.set(0, 1, 0).clone(), j = -(1 + (vy < -0.7 ? k.prall : 0)) * vy / this.gegen(k, _r, N); this.stoss(k, _r, N, j); const q = _u.crossVectors(k.w, _r).add(k.v); q.y = 0; const l = q.length(); if (l > 1e-3) { const T = q.clone().divideScalar(-l); this.stoss(k, _r, T, Math.min(l / this.gegen(k, _r, T), this.reibung * j)); } }
    if (tief > 0) { k.p.y += tief * 0.85; k.v.multiplyScalar(1 - 0.6 * h); k.w.multiplyScalar(1 - 2.4 * h); } return hart;
  }
  // ende(k, dt): eigenes Vergehen (schmelzen, versinken); gibt true zurück, wenn das Stück weg ist
  update(dt, ende = null) {
    if (!this.laeuft) return; dt = Math.min(dt, 0.05); this.zeit += dt; const n = Math.max(2, Math.ceil(dt / 0.009)), h = dt / n; let wach = 0;
    for (const k of this.K) { if (!k.frei) { wach++; continue; } k.alter += dt; if (k.s <= 0) continue; if (!k.ruht) { wach++; let hart = 0; for (let i = 0; i < n; i++) hart = Math.max(hart, this.schritt(k, h)); if (hart > 1.1) this.aufprall?.(k, hart); if (k.v.lengthSq() + k.w.lengthSq() * k.r * k.r * 0.3 < 0.035 && k.p.y - k.r < this.boden(k.p.x, k.p.z) + 0.05) { if ((k.still += dt) > 0.25 && k.auf < 3 && k.still < 3) { k.still = 0.05; _k.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(); k.w.addScaledVector(_k, 0.9); } else if (k.still > 0.25) { k.ruht = true; k.hoehe = k.p.y - this.boden(k.p.x, k.p.z); k.v.set(0, 0, 0); k.w.set(0, 0, 0); } } else k.still = 0; }
      if (ende) { if (ende(k, dt)) k.s = 0; else wach++; } }
    this.lege(); if (!wach) this.laeuft = false; if (this.K.every(k => k.s <= 0)) this.zeige(false);
  }
}
