// Bruchwerk: zerlegt Modelle in Stücke (nach Zusammenhang oder an schrägen Bruchflächen, mit geschlossenen Bruchkanten) und lässt sie als starre Körper fallen, aufschlagen, kippen und liegen bleiben.
// Alle Stücke eines Stoffs liegen in einem einzigen Netz (je Stück ein Knochen): ein Zeichenaufruf, egal wie viele Trümmer fliegen. Benutzt von tore.js.
import * as THREE from 'three';

// ---- Netze lesen, zerteilen, schneiden. Ein Stück: { A: { Name: { s, v } }, I }
export function lese(geo, M = null) {
  const A = {}, N = new THREE.Matrix3(), p = new THREE.Vector3(); if (M) N.getNormalMatrix(M);
  for (const [k, a] of Object.entries(geo.attributes)) { if (a.isInstancedBufferAttribute) continue; const s = a.itemSize, v = new Float32Array(a.count * s); for (let i = 0; i < a.count; i++) for (let e = 0; e < s; e++) v[i * s + e] = a.getComponent(i, e);
    if (M && (k === 'position' || k === 'normal')) for (let i = 0; i < a.count; i++) { p.fromArray(v, i * s); if (k === 'position') p.applyMatrix4(M); else p.applyMatrix3(N).normalize(); p.toArray(v, i * s); } A[k] = { s, v }; }
  return { A, I: geo.index ? Array.from(geo.index.array) : Array.from({ length: geo.attributes.position.count }, (_, i) => i) };
}
export function knapp(S) {   // nur die benutzten Ecken behalten
  const neu = new Map(), L = [], I = S.I.map(i => { let n = neu.get(i); if (n === undefined) { neu.set(i, n = L.length); L.push(i); } return n; }), A = {}; for (const [k, a] of Object.entries(S.A)) { const v = new Float32Array(L.length * a.s); L.forEach((i, n) => { for (let e = 0; e < a.s; e++) v[n * a.s + e] = a.v[i * a.s + e]; }); A[k] = { s: a.s, v }; } return { A, I };
}
export function kasten(...Ss) { const b = new THREE.Box3(), p = new THREE.Vector3(); for (const S of Ss) for (const i of S.I) b.expandByPoint(p.fromArray(S.A.position.v, i * S.A.position.s)); return b; }
export function einzeln(S) {   // zusammenhängende Stücke
  const P = S.A.position, n = P.v.length / P.s, W = Int32Array.from({ length: n }, (_, i) => i), f = (i) => { while (W[i] !== i) i = W[i] = W[W[i]]; return i; }, o = new Map(), K = new Map();
  for (const i of new Set(S.I)) { const k = `${Math.round(P.v[i * P.s] * 2000)},${Math.round(P.v[i * P.s + 1] * 2000)},${Math.round(P.v[i * P.s + 2] * 2000)}`; if (o.has(k)) W[f(i)] = f(o.get(k)); else o.set(k, i); }
  for (let t = 0; t < S.I.length; t += 3) { const a = f(S.I[t]); W[f(S.I[t + 1])] = a; W[f(S.I[t + 2])] = f(a); } for (let t = 0; t < S.I.length; t += 3) { const k = f(S.I[t]); let e = K.get(k); if (!e) K.set(k, e = []); e.push(S.I[t], S.I[t + 1], S.I[t + 2]); }
  return [...K.values()].map(I => knapp({ A: S.A, I }));
}
// An der Ebene n·p = d teilen: [Seite in Richtung n, andere Seite]; fehlt eine Seite, steht dort null. hell: Aufhellung der frischen Bruchfläche
export function schneide(S, n, d, hell = 1.2) {
  const P = S.A.position, N = Object.keys(S.A), D = (i) => P.v[i * P.s] * n.x + P.v[i * P.s + 1] * n.y + P.v[i * P.s + 2] * n.z - d, seite = [0, 1].map(() => ({ A: Object.fromEntries(N.map(k => [k, { s: S.A[k].s, v: [] }])), I: [], m: new Map(), c: 0 })), schnitt = [];
  const ecke = (q, i, j, t) => { const key = j < 0 ? i : i < j ? i + '_' + j : j + '_' + i; let e = q.m.get(key); if (e !== undefined) return e; q.m.set(key, e = q.c++); for (const k of N) { const a = S.A[k], z = q.A[k].v; for (let x = 0; x < a.s; x++) z.push(j < 0 ? a.v[i * a.s + x] : a.v[i * a.s + x] * (1 - t) + a.v[j * a.s + x] * t); } return e; };
  for (let t = 0; t < S.I.length; t += 3) { const T = [S.I[t], S.I[t + 1], S.I[t + 2]], F = T.map(D); for (let w = 0; w < 2; w++) { const z = w ? -1 : 1, V = [], q = seite[w]; for (let e = 0; e < 3; e++) { const i = T[e], j = T[(e + 1) % 3], a = F[e] * z, b = F[(e + 1) % 3] * z; if (a >= 0) V.push(ecke(q, i, -1, 0)); if ((a >= 0) !== (b >= 0)) { const v = i < j ? ecke(q, i, j, a / (a - b)) : ecke(q, j, i, b / (b - a)); V.push(v); if (!w) schnitt.push(v); } } for (let e = 2; e < V.length; e++) q.I.push(V[0], V[e - 1], V[e]); } }
  // Bruchfläche: Schnittpunkte um ihre Mitte sortieren und als Fächer schließen (die Stücke sind näherungsweise konvex)
  const q0 = seite[0], pv = q0.A.position.v, L = [...new Set(schnitt)]; if (L.length > 2 && seite[1].I.length) { const m = new THREE.Vector3(), a = new THREE.Vector3(), u = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(), w = new THREE.Vector3().crossVectors(n, u); for (const i of L) m.add(a.fromArray(pv, i * 3)); m.divideScalar(L.length);
    const O = L.map(i => { a.fromArray(pv, i * 3).sub(m); return [Math.atan2(a.dot(w), a.dot(u)), i]; }).sort((x, y) => x[0] - y[0]).map(x => x[1]); let hellste = 0, hm = -1; if (q0.A.color) O.forEach((i, z) => { const s = S.A.color.s, v = q0.A.color.v, x = v[i * s] + v[i * s + 1] + v[i * s + 2]; if (x > hm) { hm = x; hellste = z; } }); const quelle = {}; for (const k of N) quelle[k] = O.map(i => q0.A[k].v.slice(i * S.A[k].s, (i + 1) * S.A[k].s));
    for (let s = 0; s < 2; s++) { const q = seite[s], r = s ? 1 : -1, b = q.c; for (let i = -1; i < O.length; i++) { for (const k of N) { const s_ = S.A[k].s, z = q.A[k].v, Q = quelle[k]; if (k === 'normal') z.push(n.x * r, n.y * r, n.z * r); else if (k === 'position') z.push(...(i < 0 ? [m.x, m.y, m.z] : Q[i])); else for (let e = 0; e < s_; e++) { const x = Q[hellste][e]; z.push(k === 'color' && e < 3 ? x * hell : x); } } q.c++; }
      for (let i = 0; i < O.length; i++) { const j = (i + 1) % O.length; if (s) q.I.push(b, b + 1 + i, b + 1 + j); else q.I.push(b, b + 1 + j, b + 1 + i); } } }
  return seite.map(q => q.I.length ? { A: Object.fromEntries(N.map(k => [k, { s: q.A[k].s, v: Float32Array.from(q.A[k].v) }])), I: q.I } : null);
}
// Mehrfach teilen: Schnitte [{ n, d }] nacheinander auf alle Stücke
export const splittere = (S, schnitte, hell) => schnitte.reduce((L, s) => L.flatMap(q => schneide(q, s.n, s.d, hell).filter(Boolean)), [S]);
export function alsNetz(L) {   // Stücke zu einem Netz zusammenlegen
  const N = Object.keys(L[0].A).filter(k => L.every(S => S.A[k]?.s === L[0].A[k].s)), g = new THREE.BufferGeometry(), I = []; let b = 0; for (const S of L) { for (const i of S.I) I.push(i + b); b += S.A.position.v.length / S.A.position.s; }
  for (const k of N) { const v = new Float32Array(b * L[0].A[k].s); let o = 0; for (const S of L) { v.set(S.A[k].v, o); o += S.A[k].v.length; } g.setAttribute(k, new THREE.BufferAttribute(v, L[0].A[k].s)); } g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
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
