// Zellen: Feste Teile einer Welt liegen je Material in einem einzigen Netz, sortiert nach kleinen Zellen. Vor jedem Bild wird bestimmt,
// welche Zellen im Blickfeld und in Sichtweite liegen; nur deren Abschnitte werden gezeichnet, nahe zuerst, gebündelt in einem Aufruf
// (WEBGL_multi_draw). Spart gegenüber einem Netz je Gebiet und Material die meisten Zeichenaufrufe und die Dreiecke hinter dem Rücken.
import * as THREE from 'three';
import { still } from './scenegraph.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WERKE = new Set();   // alle Werke (Prüfwerkzeuge schalten darüber Reichweite und Verdeckung ab)
const M = new THREE.Matrix4(), F = new THREE.Frustum(), P = new Float32Array(24);
const H = new Uint32Array(64);   // Zellen je Entfernungsring
const DUNST = { an: false, linie: null, nr: 0, x: 0, y: 0, z: 0, t: 0 };   // Dunstgrenze dieses Bildes: Blickrichtung (in der Welt), Tiefe, dazu die Horizontlinie (horizont.js)
// Liegt der Kasten (gegenüber dem Auge) ganz im Dunst?
const imDunst = (x0, x1, y0, y1, z0, z1) => (DUNST.x > 0 ? x0 : x1) * DUNST.x + (DUNST.y > 0 ? y0 : y1) * DUNST.y + (DUNST.z > 0 ? z0 : z1) * DUNST.z > DUNST.t;
// Zelle i eines Werks: steht sie hinter einem Hügel, oder liegt sie im Dunst, ohne in den Himmel zu ragen (dann hat sie überall genau die Farbe dessen, was hinter ihr liegt)?
// A merkt sich je Zelle die Antwort der Horizontlinie: [Stand, Antwort], neu gefragt wird erst nach einem Stück Weg
const verborgen = (A, i, umriss, x0, x1, y0, y1, z0, z1) => { const k = i * 2; if (A[k] !== DUNST.nr) { A[k] = DUNST.nr; A[k + 1] = DUNST.linie.frage(x0, x1, y1, z0, z1); } const q = A[k + 1]; return !!(q & 1) || (!!q && !umriss && DUNST.an && imDunst(x0, x1, y0, y1, z0, z1)); };
export const ZELLEN = { alles: false, grob: 0, naeher: 1, enger: 1, dunst: true, huegel: true };   // huegel: was hinter einem Hügel steht, wird nicht gezeichnet; dunst: was ganz im Dunst verschwindet, ebenso (siehe sichten, horizont.js); enger: Kleinkram mit begrenzter Sichtweite (opts.enger) verschwindet um diesen Faktor früher (Entlastung in tempo.js); alles: alles zeichnen (Vorwärmen, Prüfwerkzeuge); grob: mindestens diese Fernstufe (kleine Nebenbilder wie die Wasserspiegelung); naeher: Fernstufen beginnen um diesen Faktor früher (Entlastung in tempo.js)
let ext, extGl = null;
const FERN0 = 5.5 ** 2, FERN1 = 6.5 ** 2, FERN2 = 10 ** 2, FERN3 = 11 ** 2;   // erste Fernstufe ab 6,5 m (zurück unter 5,5), zweite ab 11 m (zurück unter 10); zum Rand der Zelle, auch in der Höhe (Höhlendecke, Blick vom Besen)

// Nach der ersten Teilstrecke, die three selbst zeichnet, sind Programm und Puffer noch gebunden: die übrigen gleich hinterher
function rest(renderer) {
  const z = this.userData.zellen, n = z.n - 1; if (n < 1) return;
  const gl = renderer.getContext(); if (extGl !== gl) { extGl = gl; ext = gl.getExtension('WEBGL_multi_draw'); }
  if (z.typ) {
    if (ext) ext.multiDrawElementsWEBGL(gl.TRIANGLES, z.anzahl, 1, z.typ, z.ab, 1, n);
    else for (let i = 1; i <= n; i++) gl.drawElements(gl.TRIANGLES, z.anzahl[i], z.typ, z.ab[i]);
  } else if (ext) ext.multiDrawArraysWEBGL(gl.TRIANGLES, z.ab, 1, z.anzahl, 1, n);
  else for (let i = 1; i <= n; i++) gl.drawArrays(gl.TRIANGLES, z.ab[i], z.anzahl[i]);
  let s = 0; for (let i = 1; i <= n; i++) s += z.anzahl[i]; renderer.info.render.triangles += s / 3;
}

// Fertige Weltnetze schlank machen: Textur-Lage nur mit Textur, Normalen in 4 statt 12 Byte, Eckfarben in 8 statt 12 oder 16; nach dem Hochladen auf die Grafikkarte
// wird die Kopie im Arbeitsspeicher freigegeben (globalThis.RW_BEHALTEN lässt sie stehen, für Prüfwerkzeuge).
export const ohneTextur = (mat) => mat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && (mat.isMeshLambertMaterial || mat.isMeshBasicMaterial) && !Object.values(mat).some(v => v?.isTexture);
function schlank(geo, mat) {
  const T = geo.attributes, N = T.normal, C = T.color, frei = function () { this.array = null; };
  if (T.uv && ohneTextur(mat)) geo.deleteAttribute('uv');
  // Bewegungsdaten (rfmove.js) sind je Teil gleich und klein: halbe Genauigkeit genügt
  for (const k of ['rfA', 'rfB', 'rfC', 'rfD']) { const a = T[k]; if (!(a?.array instanceof Float32Array)) continue; const A = a.array, B = new Uint16Array(A.length); for (let i = 0; i < A.length; i++) B[i] = i > 3 && A[i] === A[i - 4] ? B[i - 4] : THREE.DataUtils.toHalfFloat(A[i]); geo.setAttribute(k, new THREE.Float16BufferAttribute(B, 4)); }
  if (N?.array instanceof Float32Array && N.itemSize === 3) { const A = N.array, n = N.count, B = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], k = 127 / (Math.hypot(x, y, z) || 1); B[i * 4] = Math.round(x * k); B[i * 4 + 1] = Math.round(y * k); B[i * 4 + 2] = Math.round(z * k); } geo.setAttribute('normal', new THREE.BufferAttribute(B, 4, true)); }
  if (C?.array instanceof Float32Array) { const A = C.array, n = C.count, s = C.itemSize; let ok = s === 3 || s === 4; for (let i = 0; ok && i < A.length; i++) if (!(A[i] >= 0 && A[i] <= 1)) ok = false;
    if (ok) { const B = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { B[i * 4] = A[i * s] * 65535 + 0.5; B[i * 4 + 1] = A[i * s + 1] * 65535 + 0.5; B[i * 4 + 2] = A[i * s + 2] * 65535 + 0.5; B[i * 4 + 3] = s === 4 ? A[i * s + 3] * 65535 + 0.5 : 65535; } geo.setAttribute('color', s === 4 ? new THREE.BufferAttribute(B, 4, true) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(B, 4), 3, 0, true)); } }   // drei Werte im Raster von vier: ohne Deckkraft im Shader
  if (!geo.boundingSphere) geo.computeBoundingSphere(); if (globalThis.RW_BEHALTEN) return; for (const a of Object.values(geo.attributes)) (a.data || a).onUpload(frei); geo.index?.onUpload(frei);
}

const sichtbar = (o) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; };

// opts.range: Sichtweite in Metern; opts.mehr = { v }: Zuschlag, den die Welt laufend ändern darf (große Hallen); opts.ab: Zellen, die ganz näher liegen, entfallen (Fernstufen); opts.rand: Zuschlag in Metern, wenn der
// Shader Ecken verschiebt; opts.verdeckt(cx, cy, cz, B, b): true, wenn die Zelle hinter einer Mauer liegt (das Schloss: Blick durch den Türbogen). parent darf verschoben sein (nicht gedreht).
const KEIN_MEHR = { v: 0 };
const grenzwerte = (s) => s ? [(s[0] - 1.5) ** 2, s[0] ** 2, (s[1] - 2) ** 2, s[1] ** 2, ((s[2] || 1e9) - 4) ** 2, (s[2] || 1e9) ** 2, ((s[3] || 1e9) - 6) ** 2, (s[3] || 1e9) ** 2, ((s[4] || 1e9) - 9) ** 2, (s[4] || 1e9) ** 2] : [FERN0, FERN1, FERN2, FERN3, Infinity, Infinity, Infinity, Infinity, Infinity, Infinity];
export class Zellwerk {
  constructor(parent, opts = {}) { this.parent = parent; this.range = opts.range ?? 1e9; this.enger = !!opts.enger; this.mehr = opts.mehr || KEIN_MEHR; this.grenzen = grenzwerte(opts.stufen); this.ab = opts.ab ?? 0; this.rand = opts.rand ?? 0; this.umriss = !!opts.umriss; this.verdeckt = opts.verdeckt; this.weit = null; this.plan = null; this.keys = new Map(); this.box = []; this.netze = []; WERKE.add(this); }
  zelle(key) { let i = this.keys.get(key); if (i === undefined) { i = this.box.length / 6; this.keys.set(key, i); this.box.push(1e9, 1e9, 1e9, -1e9, -1e9, -1e9); } return i; }
  // teile: [{ key, start, count, box? }] in der Reihenfolge des Netzes (start und count in Indizes oder Ecken)
  netz(geo, mat, teile) {
    const mesh = new THREE.Mesh(geo, mat); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.onAfterRender = rest;
    const I = geo.index?.array, A = geo.attributes.position.array, C = geo.attributes.center?.array, B = this.box, byte = I ? I.BYTES_PER_ELEMENT : 1;
    const von = [[], [], [], [], [], []], zahl = [[], [], [], [], [], []]; let nah = 0; for (const t of teile) {
      const c = this.zelle(t.key), b = c * 6; for (let k = 0; k < 6; k++) { const f = k && t.fern, o = f ? Math.min(k * 2 - 2, f.length - 2) : 0; von[k][c] = f ? f[o] : t.start; zahl[k][c] = f ? f[o + 1] : t.count; } nah += t.count; if (t.fern) this.weit ??= true;
      if (t.box) { for (let q = 0; q < 3; q++) { if (t.box[q] < B[b + q]) B[b + q] = t.box[q]; if (t.box[q + 3] > B[b + 3 + q]) B[b + 3 + q] = t.box[q + 3]; } continue; }
      for (let k = t.start; k < t.start + t.count; k++) { const v = (I ? I[k] : k) * 3; for (let q = 0; q < 3; q++) { const w = A[v + q]; if (w < B[b + q]) B[b + q] = w; if (w > B[b + 3 + q]) B[b + 3 + q] = w; }
        if (C) for (const q of [0, 2]) { const w = C[v + q]; if (w < B[b + q]) B[b + q] = w; if (w > B[b + 3 + q]) B[b + 3 + q] = w; } }
    }
    const n = teile.length; mesh.userData.zellen = { n: 1, ab: new Int32Array(n), anzahl: new Int32Array(n), typ: I ? (byte === 4 ? 5125 : 5123) : 0, byte, von, zahl, ganz: teile[0]?.fern ? nah : I ? I.length : A.length / 3, werk: this };
    schlank(geo, mat); this.netze.push(mesh); this.plan = null; this.parent.add(mesh); return mesh;
  }
  // liste: [{ key, geo }] mit gleichen Attributen (ohne Index), wird zu einem Netz zusammengefasst
  ausTeilen(liste, mat) { let start = 0; const teile = liste.map(({ key, geo }) => { const count = geo.attributes.position.count, t = { key, start, count }; start += count; return t; }), m = this.netz(mergeGeometries(liste.map(q => q.geo)), mat, teile); for (const q of liste) q.geo.dispose(); return m; }
  fertig() { this.box = new Float32Array(this.box); const r = this.rand; if (r) for (let i = 0; i < this.box.length; i++) this.box[i] += i % 6 < 3 ? -r : r; this.dist = new Float32Array(this.box.length / 6); if (this.weit) this.weit = new Uint8Array(this.box.length / 6); return this; }
  // Je Zelle die Netze, die in ihr etwas zu zeichnen haben, mit Anfang und Länge je Stufe: So wird je Bild nur angefasst, was wirklich da ist
  planen() {
    const nz = this.box.length / 6, Z = this.netze.map(m => m.userData.zellen), ab = new Uint32Array(nz + 1); for (const z of Z) for (const c in z.von[0]) ab[+c + 1]++;
    for (let i = 0; i < nz; i++) ab[i + 1] += ab[i]; const n = ab[nz], wo = ab.slice(), netz = new Uint16Array(n), von = new Int32Array(n * 6), zahl = new Int32Array(n * 6);
    Z.forEach((z, k) => { for (const q in z.von[0]) { const c = +q, j = wo[c]++; netz[j] = k; for (let w = 0; w < 6; w++) { von[j * 6 + w] = z.von[w][c]; zahl[j * 6 + w] = z.zahl[w][c]; } } });
    return this.plan = { ab, netz, von, zahl, Z, q: new Int32Array(Z.length), ende: new Int32Array(Z.length), ring: new Uint8Array(nz), folge: new Uint32Array(nz), sortiert: new Uint32Array(nz), weite: new Float64Array(Z.length), menge: new Float64Array(Z.length) };
  }
  sichten(cx, cz, cy) {
    const [F0, F1, F2, F3, F4, F5, F6, F7, F8, F9] = this.grenzen, B = this.box, zu = this.verdeckt, W = this.weit, { ab, netz, von, zahl, Z, q, ende, ring: K, folge: S, sortiert: O } = this.plan || this.planen(), R2 = (this.range * (this.enger ? ZELLEN.enger : 1) + this.mehr.v) ** 2, A2 = this.ab * this.ab, NA = ZELLEN.naeher ** 2, um = this.umriss, A = DUNST.linie && (this.blick ||= new Uint16Array(this.box.length / 3)); let n = 0; H.fill(0); q.fill(0); ende.fill(-1);
    for (let i = 0, b = 0; b < B.length; i++, b += 6) {
      const x0 = B[b] - cx, x1 = B[b + 3] - cx, z0 = B[b + 2] - cz, z1 = B[b + 5] - cz, dx = x0 > 0 ? x0 : x1 < 0 ? x1 : 0, dz = z0 > 0 ? z0 : z1 < 0 ? z1 : 0, d = dx * dx + dz * dz;
      if (d > R2) continue;
      if (A2) { const fx = Math.max(-x0, x1), fz = Math.max(-z0, z1); if (fx * fx + fz * fz < A2) continue; }
      let da = true; for (let p = 0; p < 24; p += 4) if (P[p] * B[P[p] > 0 ? b + 3 : b] + P[p + 1] * B[P[p + 1] > 0 ? b + 4 : b + 1] + P[p + 2] * B[P[p + 2] > 0 ? b + 5 : b + 2] + P[p + 3] < 0) { da = false; break; }
      if (!da || (A && verborgen(A, i, um, x0, x1, B[b + 1] - cy, B[b + 4] - cy, z0, z1)) || zu?.(cx, cy, cz, B, b)) continue;
      if (W) { const y0 = B[b + 1] - cy, y1 = B[b + 4] - cy, dy = y0 > 0 ? y0 : y1 < 0 ? y1 : 0, f = (d + dy * dy) * NA; W[i] = f > (W[i] > 4 ? F8 : F9) ? 5 : f > (W[i] > 3 ? F6 : F7) ? 4 : f > (W[i] > 2 ? F4 : F5) ? 3 : f > (W[i] > 1 ? F2 : F3) ? 2 : f > (W[i] ? F0 : F1) ? 1 : 0; }   // Fernstufe mit Spielraum, damit sie an der Grenze nicht flackert
      // Ring nach Entfernung: nah 2,5 m breit, ab 40 m 10 m (nahe zuerst zeichnen, verdeckte Flächen dahinter spart sich die Grafikkarte)
      const r = Math.sqrt(d), k = r < 40 ? r * 0.4 : Math.min(63, 12 + r * 0.1); H[k | 0]++; K[i] = k; S[n++] = i;
    }
    for (let k = 0, s = 0; k < 64; k++) { const l = H[k]; H[k] = s; s += l; } for (let k = 0; k < n; k++) { const i = S[k]; O[H[K[i]]++] = i; }
    for (let k = 0; k < n; k++) { const c = O[k], w = W ? Math.max(W[c], ZELLEN.grob) : 0; for (let j = ab[c], e = ab[c + 1]; j < e; j++) { const l = zahl[j * 6 + w]; if (!l) continue; const m = netz[j], z = Z[m], a = von[j * 6 + w]; if (a === ende[m]) z.anzahl[q[m] - 1] += l; else { z.ab[q[m]] = a * z.byte; z.anzahl[q[m]++] = l; } ende[m] = a + l; } }
    this.gezeigt = n; for (let k = 0; k < Z.length; k++) { const m = this.netze[k], z = Z[k], n = z.n = q[k]; m.visible = n > 0; if (n) m.geometry.setDrawRange(z.ab[0] / z.byte, z.anzahl[0]); }
    if (this.folge) { const s = this.plan.weite, g = this.plan.menge; s.fill(0); g.fill(0); for (let k = 0; k < n; k++) { const c = O[k], w = W ? Math.max(W[c], ZELLEN.grob) : 0, r = K[c]; for (let j = ab[c], e = ab[c + 1]; j < e; j++) { const l = zahl[j * 6 + w]; s[netz[j]] += r * l; g[netz[j]] += l; } } for (let k = 0; k < Z.length; k++) { const m = this.netze[k]; if (g[k] && m.renderOrder > 0.25 && m.renderOrder < 0.65) m.renderOrder = 0.3 + s[k] / g[k] * 0.005; } }
  }
  ganz() { for (const m of this.netze) { const z = m.userData.zellen; z.n = 1; m.visible = true; m.geometry.setDrawRange(0, z.ganz); } }
  weg() { WERKE.delete(this); }
}

// Ein großes festes Netz (Gelände, Höhlendecke) in Kacheln teilen: ordnet nur die Dreiecke um. Die Lage des Netzes muss schon eingerechnet sein.
// fern = { n, stufen: [ab1, ab2] }: Gitternetz mit n Ecken je Zeile (PlaneGeometry). Ab diesen Entfernungen (m) fasst jede Kachel innen 2×2 bzw. 4×4 Felder zusammen,
// soweit sich die Höhe dadurch um höchstens 8 bzw. 25 cm ändert (fehler: [m, m]);
// ihre Randecken bleiben stehen, deshalb schließen Kacheln verschiedener Stufen ohne Ritzen aneinander. Nur zusätzliche Dreieckslisten, dieselben Ecken und Normalen.
// range: Sichtweite des Netzes in Metern (Lichtkreise und Spuren blenden selbst aus)
export function kacheln(parent, geo, mat, feld, verdeckt, fern = null, range = undefined) {   // Gelände: der Umriss vor dem Himmel bleibt immer stehen
  const A = geo.attributes.position.array, I = geo.index?.array || Uint32Array.from({ length: A.length / 3 }, (_, i) => i), n = I.length / 3, K = new Int32Array(n), zahl = new Map(), N = fern?.n;
  // fern.nie(x, z): Dort ist das Netz nie zu sehen (Sand über der Höhlendecke, Decke unter dem Sand). Kacheln, für die das an jeder Ecke gilt, entfallen ganz
  const nie = fern?.nie && Uint8Array.from({ length: A.length / 3 }, (_, v) => fern.nie(A[v * 3], A[v * 3 + 2]) ? 1 : 0), offen = nie && new Set();
  const Z = N ? Math.max(4, Math.round(feld / Math.hypot(A[3] - A[0], A[5] - A[2]) / 4) * 4) : 0;   // Felder je Kachel, durch vier teilbar
  for (let t = 0; t < n; t++) {
    const p = I[t * 3], q = I[t * 3 + 1], r = I[t * 3 + 2], a = p * 3, b = q * 3, c = r * 3;
    const k = N ? Math.floor(Math.min(p % N, q % N, r % N) / Z) * 1024 + Math.floor(Math.floor(Math.min(p, q, r) / N) / Z) : (Math.floor((A[a] + A[b] + A[c]) / 3 / feld) + 512) * 1024 + Math.floor((A[a + 2] + A[b + 2] + A[c + 2]) / 3 / feld) + 512; K[t] = k; zahl.set(k, (zahl.get(k) || 0) + 3); if (nie && !(nie[p] && nie[q] && nie[r])) offen.add(k);
  }
  if (nie) for (const k of [...zahl.keys()]) if (!offen.has(k)) zahl.delete(k);
  let gesamt = 0; for (const c of zahl.values()) gesamt += c;
  const J = new I.constructor(gesamt), wo = new Map(), teile = []; let s = 0; for (const [key, count] of zahl) { wo.set(key, s); teile.push({ key, start: s, count }); s += count; }
  for (let t = 0; t < n; t++) { const o = wo.get(K[t]); if (o === undefined) continue; J[o] = I[t * 3]; J[o + 1] = I[t * 3 + 1]; J[o + 2] = I[t * 3 + 2]; wo.set(K[t], o + 3); }
  let L = J; if (N) {
    const rand = new Set(), L2 = Array.from(J), letzte = N - 1;   // Randecken von Löchern im Netz: Kanten, die nur ein Dreieck hat
    { const E = new Map(); for (let t = 0; t < J.length; t += 3) for (let e = 0; e < 3; e++) { const a = J[t + e], b = J[t + (e + 1) % 3], k = Math.min(a, b) * 1048576 + Math.max(a, b); E.set(k, (E.get(k) || 0) + 1); } for (const [k, z] of E) if (z === 1) { rand.add(Math.floor(k / 1048576)); rand.add(k % 1048576); } }
    const nach = (v, w) => { if (rand.has(v)) return v; const x = v % N, y = (v - x) / N, i = x % Z, j = y % Z; if (!i || !j || x === letzte || y === letzte) return v; const r = (e, g, m) => { const o = g - e, u = Math.min(Z, m - o); let q = Math.round(e / w) * w; if (q < w) q = w; if (q > u - w) q = Math.max(w, u - w); return q >= u ? g : o + q; }, z = r(j, y, letzte) * N + r(i, x, letzte); return rand.has(z) ? v : z; };
    // größter Höhenunterschied zwischen dem feinen Netz und einer groben Liste
    const abweichung = (l) => { let m = 0; for (let k = 0; k < l.length; k += 3) { const a = l[k], b = l[k + 1], c = l[k + 2], ax = a % N, bx = b % N, cx = c % N, ay = (a - ax) / N, by = (b - bx) / N, cy = (c - cx) / N, f = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!f) continue; const ha = A[a * 3 + 1], hb = A[b * 3 + 1] - ha, hc = A[c * 3 + 1] - ha;
      for (let y = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy); y <= y1; y++) for (let x = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx); x <= x1; x++) { const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / f, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / f; if (u < 0 || v < 0 || u + v > 1) continue; const d = Math.abs(ha + u * hb + v * hc - A[(y * N + x) * 3 + 1]); if (d > m) m = d; } } return m; };
    const grenze = fern.fehler || [0.08, 0.25];
    for (const t of teile) {
      let loch = false; for (let k = t.start; k < t.start + t.count && !loch; k++) { const v = J[k], x = v % N; loch = rand.has(v) && x > 0 && x < letzte && v >= N && v < N * letzte; }
      const D = [t.start, t.count]; t.fern = [...D, ...D]; if (loch) continue;   // Kacheln am Rand eines Lochs bleiben fein
      for (const w of [2, 4]) {
        const l = []; for (let k = t.start; k < t.start + t.count; k += 3) { const a = nach(J[k], w), b = nach(J[k + 1], w), c = nach(J[k + 2], w); if (a !== b && b !== c && a !== c) l.push(a, b, c); }
        const m = abweichung(l); if (m > grenze[1]) break; const ab = L2.length; for (const v of l) L2.push(v); if (m <= grenze[0]) { t.fern[0] = ab; t.fern[1] = l.length; } t.fern[2] = ab; t.fern[3] = l.length;
      }
    }
    L = new I.constructor(L2);
  }
  geo.setIndex(new THREE.BufferAttribute(L, 1)); const g = still(new THREE.Group()); parent.add(g); const w = new Zellwerk(g, { verdeckt, stufen: fern?.stufen, range, umriss: true }), m = w.netz(geo, mat, teile); w.fertig(); return m;
}

// Instanzen nach Feldern sortieren (an Ort und Stelle), damit je Bild nur die Felder in Reichweite durchgesehen werden. Je Feld: Mitte x, Mitte z, von, bis
const FELD = 8;
function felderSortiert(mats, kugel, n) {
  const key = new Float64Array(n), ord = new Uint32Array(n); for (let i = 0; i < n; i++) { key[i] = (Math.floor(mats[i * 16 + 12] / FELD) + 4096) * 8192 + Math.floor(mats[i * 16 + 14] / FELD) + 4096; ord[i] = i; }
  ord.sort((a, b) => key[a] - key[b] || a - b); const M = mats.slice(), K = kugel.slice(), G = []; let vor = -1;
  for (let i = 0; i < n; i++) {
    const o = ord[i]; mats.set(M.subarray(o * 16, o * 16 + 16), i * 16); kugel[i * 2] = K[o * 2]; kugel[i * 2 + 1] = K[o * 2 + 1];
    if (key[o] !== vor) { vor = key[o]; G.push((Math.floor(M[o * 16 + 12] / FELD) + 0.5) * FELD, (Math.floor(M[o * 16 + 14] / FELD) + 0.5) * FELD, i, i + 1); } else G[G.length - 1] = i + 1;
  }
  return G;
}

const KEINE_STUFEN = [1e9, 1e9];
// Einzelne Bäume (oder andere Instanzen) bis zu einer Entfernung: ein Aufruf je Baumart und Teil, gefüllt nur mit dem, was zu sehen ist
export class Streuwerk {
  constructor(parent, dist, ab = 0, verdeckt = null) { this.parent = parent; this.dist = dist; this.ab = ab; this.verdeckt = verdeckt; this.arten = []; WERKE.add(this); }   // ab: nähere Instanzen entfallen (die feinere Stufe zeichnet sie) · verdeckt(cx, cy, cz, x, z, r, y): true, wenn die Instanz hinter einer Mauer liegt
  // mats: Float32Array mit 16 Werten je Instanz, kugel: [Höhe der Mitte, Radius] je Instanz
  // grob: gröbere Fassungen derselben Pflanze (je eine Liste wie teile), gewechselt ab den Entfernungen in stufen [ab1, ab2]
  art(teile, mats, kugel, grob = [], stufen = null, name = '') {
    const n = mats.length / 16, felder = felderSortiert(mats, kugel, n), st = [teile, ...grob].map(l => {
      const attr = new THREE.InstancedBufferAttribute(new Float32Array(mats), 16).setUsage(THREE.DynamicDrawUsage), netze = l.map(([geo, mat]) => { const im = new THREE.InstancedMesh(geo, mat, 0); im.instanceMatrix = attr; im.frustumCulled = false; im.matrixAutoUpdate = false; this.parent.add(im); return im; });
      return { attr, netze, liste: new Int32Array(n).fill(-1), n: 0, z: -1, neu: false };
    });
    st[0].netze[0].userData.zellen = { werk: this }; this.arten.push({ name, stufen, n, mats, kugel, felder, st, wo: st.length > 1 ? new Uint8Array(n) : null });
  }
  fertig() { return this; }
  sichten(cx, cz, cy) {
    const zu = this.verdeckt, R2 = (this.dist + 0.5) ** 2, A2 = this.ab > 0.5 ? (this.ab - 0.5) ** 2 : 0, NA = ZELLEN.naeher ** 2;
    for (const a of this.arten) {
      const [E0, E1] = a.stufen || KEINE_STUFEN, S0 = (E0 - 1) ** 2, S1 = E0 * E0, S2 = (E1 - 1.5) ** 2, S3 = E1 * E1, Q = a.mats, wo = a.wo, st = a.st, letzte = st.length - 1; for (const N of st) { N.n = 0; N.neu = false; }
      const G = a.felder, W2 = (this.dist + 0.5 + FELD * 0.7072) ** 2;
      for (let f = 0; f < G.length; f += 4) { const fx = G[f] - cx, fz = G[f + 1] - cz; if (fx * fx + fz * fz > W2) continue; for (let i = G[f + 2]; i < G[f + 3]; i++) {
        const x = Q[i * 16 + 12], z = Q[i * 16 + 14], dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz; if (d2 > R2 || d2 < A2) continue;
        const y = Q[i * 16 + 13] + a.kugel[i * 2], r = a.kugel[i * 2 + 1]; let da = true;
        for (let p = 0; p < 24; p += 4) if (P[p] * x + P[p + 1] * y + P[p + 2] * z + P[p + 3] < -r) { da = false; break; }
        if (!da || zu?.(cx, cy, cz, x, z, r, y)) continue;
        let k = 0; if (wo) { const f = d2 * NA, w = wo[i]; k = wo[i] = f > (w > 1 ? S2 : S3) ? 2 : f > (w ? S0 : S1) ? 1 : 0; if (k < ZELLEN.grob) k = ZELLEN.grob; if (k > letzte) k = letzte; }   // mit Spielraum, damit an der Grenze nichts flackert
        const N = st[k], L = N.liste; if (L[N.n] !== i) { L[N.n] = i; N.neu = true; } N.n++;
      } }
      for (const N of st) {
        const n = N.n, L = N.liste; if (N.neu || n > N.z) { const T = N.attr.array; for (let k = 0; k < n; k++) { const o = L[k] * 16; for (let e = 0; e < 16; e++) T[k * 16 + e] = Q[o + e]; } N.attr.clearUpdateRanges(); N.attr.addUpdateRange(0, n * 16); N.attr.needsUpdate = n > 0; }
        N.z = n; for (const m of N.netze) { m.count = n; m.visible = n > 0; }
      }
    }
  }
  ganz() { for (const a of this.arten) a.st.forEach((N, k) => { N.z = -1; N.liste.fill(-1); if (!k) { N.attr.array.set(a.mats); N.attr.clearUpdateRanges(); N.attr.needsUpdate = true; } for (const m of N.netze) { m.count = k ? 0 : a.n; m.visible = !k; } }); }
  weg() { WERKE.delete(this); }
}

// Häufige gleiche Bausteine als Instanzen mit denselben Nah- und Fernstufen wie ein Zellwerk: Die Ecken liegen nur einmal im Grafikspeicher statt an jeder Stelle neu.
// opts wie Zellwerk (range, mehr, stufen, verdeckt); art(geo, mat, listen, mats): listen[s] = Dreiecksliste der Stufe s (undefined: ganze Form, null: dort nichts)
export class Stufenwerk {
  constructor(parent, opts) { this.parent = parent; this.range = opts.range ?? 1e9; this.enger = !!opts.enger; this.mehr = opts.mehr || KEIN_MEHR; this.umriss = !!opts.umriss; this.verdeckt = opts.verdeckt; this.grenzen = grenzwerte(opts.stufen); this.arten = []; this.zahl = 0; WERKE.add(this); }
  art(geo, mat, listen, mats) {
    const n = mats.length, M = new Float32Array(n * 16), B = new Float32Array(n * 6), K = new THREE.Box3(); if (!geo.boundingBox) geo.computeBoundingBox();
    mats.forEach((m, i) => { m.toArray(M, i * 16); K.copy(geo.boundingBox).applyMatrix4(m); B.set([K.min.x, K.min.y, K.min.z, K.max.x, K.max.y, K.max.z], i * 6); });
    // eigene Merkmale über denselben Feldern: Werden die Vorlagen von der Karte genommen (grafikFrei), bleiben diese hier heil
    const G = {}, roh = new Map(); for (const [k, a] of Object.entries(geo.attributes)) if (a.isInterleavedBufferAttribute) { if (!roh.has(a.data)) roh.set(a.data, new THREE.InterleavedBuffer(a.data.array, a.data.stride)); G[k] = new THREE.InterleavedBufferAttribute(roh.get(a.data), a.itemSize, a.offset, a.normalized); } else { G[k] = new a.constructor(a.array, a.itemSize, a.normalized); if (a.gpuType) G[k].gpuType = a.gpuType; }
    const netze = [], fach = []; for (const l of listen) { const v = listen.indexOf(l); fach.push(l === null ? -1 : v < fach.length ? fach[v] : netze.push(this.netz(G, l || geo.index?.array, geo, mat, n)) - 1); }
    netze[0].im.userData.zellen = { werk: this }; this.arten.push({ n, M, B, netze, fach, stufe: new Uint8Array(n) }); this.zahl += netze.length;
  }
  netz(G, I, geo, mat, n) {
    const g = new THREE.BufferGeometry(); for (const k in G) g.setAttribute(k, G[k]); if (I) g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere || geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    const im = new THREE.InstancedMesh(g, mat, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.visible = false; im.frustumCulled = false; im.matrixAutoUpdate = false; im.userData.stufenwerk = this; this.parent.add(im); return { im, liste: new Int32Array(n).fill(-1), n: 0, z: 0, neu: false };
  }
  fertig() { return this; }
  sichten(cx, cz, cy) {
    const zu = this.verdeckt, R2 = (this.range * (this.enger ? ZELLEN.enger : 1) + this.mehr.v) ** 2, NA = ZELLEN.naeher ** 2, um = this.umriss, [F0, F1, F2, F3, F4, F5, F6, F7, F8, F9] = this.grenzen;
    for (const a of this.arten) {
      const { M, B, netze, fach, stufe } = a, A = DUNST.linie && (a.blick ||= new Uint16Array(a.n * 2)); for (const N of netze) { N.n = 0; N.neu = false; }
      for (let i = 0, b = 0; i < a.n; i++, b += 6) {
        const x0 = B[b] - cx, x1 = B[b + 3] - cx, z0 = B[b + 2] - cz, z1 = B[b + 5] - cz, dx = x0 > 0 ? x0 : x1 < 0 ? x1 : 0, dz = z0 > 0 ? z0 : z1 < 0 ? z1 : 0, d = dx * dx + dz * dz; if (d > R2) continue;
        let da = true; for (let p = 0; p < 24; p += 4) if (P[p] * B[P[p] > 0 ? b + 3 : b] + P[p + 1] * B[P[p + 1] > 0 ? b + 4 : b + 1] + P[p + 2] * B[P[p + 2] > 0 ? b + 5 : b + 2] + P[p + 3] < 0) { da = false; break; }
        if (!da || (A && verborgen(A, i, um, x0, x1, B[b + 1] - cy, B[b + 4] - cy, z0, z1)) || zu?.(cx, cy, cz, B, b)) continue;
        const y0 = B[b + 1] - cy, y1 = B[b + 4] - cy, dy = y0 > 0 ? y0 : y1 < 0 ? y1 : 0, f = (d + dy * dy) * NA, w = stufe[i], s = stufe[i] = f > (w > 4 ? F8 : F9) ? 5 : f > (w > 3 ? F6 : F7) ? 4 : f > (w > 2 ? F4 : F5) ? 3 : f > (w > 1 ? F2 : F3) ? 2 : f > (w ? F0 : F1) ? 1 : 0, k = fach[Math.max(s, ZELLEN.grob)]; if (k < 0) continue;
        const N = netze[k]; if (N.liste[N.n] !== i) { N.liste[N.n] = i; N.neu = true; } N.n++;
      }
      for (const N of netze) {
        if (N.neu || N.n > N.z) { const A = N.im.instanceMatrix, T = A.array; for (let k = 0; k < N.n; k++) { const o = N.liste[k] * 16; for (let e = 0; e < 16; e++) T[k * 16 + e] = M[o + e]; } A.clearUpdateRanges(); A.addUpdateRange(0, N.n * 16); A.needsUpdate = N.n > 0; }
        N.z = N.n; N.im.count = N.n; N.im.visible = N.n > 0;
      }
    }
  }
  ganz() { for (const a of this.arten) a.netze.forEach((N, k) => { N.liste.fill(-1); N.z = 0; N.im.visible = k === a.fach[0]; if (N.im.visible) { N.im.instanceMatrix.array.set(a.M); N.im.instanceMatrix.clearUpdateRanges(); N.im.instanceMatrix.needsUpdate = true; N.im.count = a.n; } }); }
  weg() { WERKE.delete(this); }
}

// Reihenfolge der deckenden Netze (three ordnet sonst nach der Nummer des Stoffs): erst Figuren, dann Instanzen, Bausteine von nah nach fern, einzelne Netze, Gelände, große Hüllen, Wasser und Lava.
// Was vorn steht, verdeckt so schon, was dahinter kommt, und die Grafikkarte malt weniger Punkte doppelt (gemessen über 24 Blicke je Ebene: Wiese −13 %, Wüste −5 %, Höllenschlund −24 %).
export function zeichenfolge(wurzel) {
  wurzel.traverse(o => {
    const m = o.material; if (!o.isMesh || o.isSkinnedMesh || o.renderOrder !== 0 || Array.isArray(m) || m.transparent || !m.depthWrite) return; const w = o.userData.zellen?.werk;
    if (o.isInstancedMesh) o.renderOrder = 0.2; else if (w instanceof Zellwerk) { if (w.umriss) o.renderOrder = 0.7; else { w.folge = true; o.renderOrder = 0.3; } }
    else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const gross = o.geometry.boundingSphere.radius > 40; o.renderOrder = m.isShaderMaterial ? (gross ? 0.9 : 0.85) : gross ? 0.8 : 0.65; }
  });
}

// Vor jedem Zeichnen (scene.onBeforeRender): In VR ist camera das gemeinsame Blickfeld beider Augen
// nebel: Ab nebel.far (Tiefe in Blickrichtung) hat alles genau die Farbe des Dunstes. Was dort nicht über die Horizontlinie ragt (nebel.horizont, horizont.js), entfällt; Gelände bleibt (opts.umriss)
// nur: Menge der Werke, die gebraucht werden (Nebenbilder wie die Dachkarte)
export function sichten(camera, nebel = null, nur = null) {
  M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); F.setFromProjectionMatrix(M);
  for (let i = 0; i < 6; i++) { const q = F.planes[i]; P[i * 4] = q.normal.x; P[i * 4 + 1] = q.normal.y; P[i * 4 + 2] = q.normal.z; P[i * 4 + 3] = q.constant; }
  const e = camera.matrixWorld.elements; let ox = 0, oy = 0, oz = 0;
  const l = nebel?.isFog && !camera.isOrthographicCamera && nebel.horizont; DUNST.linie = l && ZELLEN.huegel ? l : null; DUNST.an = !!DUNST.linie && ZELLEN.dunst;
  if (DUNST.linie) { l.setze(e[12], e[13], e[14]); DUNST.nr = l.nr; const q = -1 / Math.hypot(e[8], e[9], e[10]); DUNST.x = e[8] * q; DUNST.y = e[9] * q; DUNST.z = e[10] * q; DUNST.t = nebel.far * 0.95 + 0.5; }   // bei 95 % der Tiefe deckt der Dunst zu 99 %; Zuschlag: In VR liegt die gemeinsame Kamera ein Stück hinter den Augen
  for (const w of nur || WERKE) { if (!w.dist && !w.arten) w.fertig(); if (!sichtbar(w.parent)) continue; if (ZELLEN.alles) { w.ganz(); continue; }
    const o = w.parent.matrixWorld.elements, x = o[12], y = o[13], z = o[14];   // Ebenen in die Lage der Gruppe umrechnen
    if (x !== ox || y !== oy || z !== oz) { for (let i = 0; i < 24; i += 4) P[i + 3] += P[i] * (x - ox) + P[i + 1] * (y - oy) + P[i + 2] * (z - oz); ox = x; oy = y; oz = z; }
    if (x !== w.lx || y !== w.ly || z !== w.lz) { w.lx = x; w.ly = y; w.lz = z; w.blick?.fill(0); if (w.arten) for (const a of w.arten) a.blick?.fill(0); }   // verschoben: gemerkte Antworten der Horizontlinie gelten nicht mehr
    w.sichten(e[12] - x, e[14] - z, e[13] - y); }
}
