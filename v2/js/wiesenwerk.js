// Objekte der Wiese (Ebene 1) außerhalb des Dorfs: Windmühle, Pilzhaus, Heißluftballon, Bienenkörbe, Vogelscheuche, Heu, Vogelhaus, Blumenwagen, Picknick,
// Kaninchenbau, Feenpilze und Sonnenblumen (assets/wiesenwerk.glb und wiesenwerk_mobil.glb, Bausteine WS_<Name>, Quelle tools/wiesenwerk/).
// ladeWiese() läuft nach dem Zusatzkit assets/lebenswelt/w1: dort heißen die Objekte MH_<Name>. Ihre festen und bewegten Teile werden hier durch die neuen ersetzt,
// Gras am Fuß, Bienen, Schmetterlinge, Flamme und Sporen bleiben. Karte, Kollision, Umriss und Rauchpunkte gelten weiter. Fehlt das Kit, bleibt alles beim Alten.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lib } from './assets.js';
import { ladeHD, tauscheHD, fuerEbene } from './hd.js';
import { moveInfo, moveGeo, moveMaterial } from './rfmove.js';

const S10 = Math.sin(Math.PI / 18), C10 = Math.cos(Math.PI / 18), GRAS = (p) => p.mat.name === 'MH_Grass' && !p.mov, FREI = (p) => p.mov && !p.mov.alt;
// Ein Teil: [Baustein, x, y, z, Drehung um y, Größe, Bewegung, Drehpunkt (sonst x, y, z), Art, Stoff]; Bewegung = Werte wie extras.mov (rfmove.js)
export const starr = (spin, achse, osc = 0, hz = 0, hub = 0, hubhz = 0, takt = 0) => [spin, ...achse, osc, hz, hub, hubhz, 1, 1, 1, 0, 0, takt];
export const atmen = (hz, takt) => [0, 0, 1, 0, 0, 0, 0, 0, 0.965, 1.035, 1.6, hz, 0, takt], WIND = [0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0];
const wimpel = [1, 3, 5, 7].map(i => { const w = i * Math.PI / 4, s = Math.sin(w), c = Math.cos(w); return ['Ballon_Wimpel', s * 0.925, 2.655, c * 0.925, w, 1, [0, s, 0, c, 0, 0.33333, 0, 0, 1, 1, 0.64, 0, 0.07], null, 'tuch']; });
//             x, z, Stielhöhe, Hut (Halbmesser), Farbe
const FEEN = [[0, 0, 1.45, 0.58, 'B'], [0.70, 0.28, 0.92, 0.38, 'V'], [-0.62, 0.35, 1.08, 0.42, 'A'], [0.30, -0.62, 0.70, 0.30, 'B'], [-0.42, -0.48, 0.52, 0.24, 'V'], [0.95, -0.35, 0.46, 0.20, 'A'], [-1.0, -0.10, 0.40, 0.18, 'V'], [0.12, 0.72, 0.36, 0.17, 'B']], HUT = { B: 0.58, V: 0.40, A: 0.30 };
const BLUMEN = [['A', 0, 0, 0.976, 0.1], ['B', 0.52, 0.20, 0.953, 0.5], ['B', -0.48, 0.26, 1.047, -0.35], ['A', 0.18, -0.50, 1.07, -0.1], ['C', -0.62, -0.38, 1.0, -0.6], ['A', 0.80, -0.42, 0.886, 0.35], ['C', -0.10, 0.62, 0.80, 0.15]];
const BAU = {
  Windmuehle: { bleibt: GRAS, teile: [['Windmuehle'], ['Windmuehle_Fluegel', 0, 6.92, 2.30, 0, 1, starr(-0.5236, [0, S10, C10])], ['Windmuehle_Fahne', 0, 9.60, 0, 0, 1, starr(0, [0, 1, 0], 0.66, 0.16667)]] },
  Pilzhaus: { bleibt: GRAS, teile: [['Pilzhaus'], ['Pilzhaus_Laterne', 0.86, 1.755, 0.92, 0.4, 1, starr(0, [0, 0, 1], 0.122, 0.25)]] },
  Ballon: { bleibt: (p) => p.feuer || p.mov && p.mov.bew !== 'tuch', teile: [['Ballon'], ...wimpel] },
  Bienenkoerbe: { bleibt: (p) => GRAS(p) || p.mov, teile: [['Bienenkoerbe']] },
  Vogelscheuche: { bleibt: GRAS, teile: [['Vogelscheuche'], ['Vogelscheuche_Koerper', 0, 0, 0, 0, 1, starr(0, [0.287, 0, 0.958], 0.035, 0.16667), [0, 0.98, 0]], ['Vogelscheuche_Schal', -0.01, 1.775, 0.225, 0, 1, [0, 0, 0, 1, 0, 0.33333, 0, 0, 1, 1, 0.424, 0, 0.06], null, 'tuch'],
    ['Vogelscheuche_Kraehe', -0.52, 1.79, 0, 0.5, 1, starr(0, [0, 0.371, 0.928], 0.20, 0.41667)]] },
  Heuhaufen: { bleibt: () => false, teile: [['Heuhaufen'], ['Strohhut', 0.92, 2.275, 1.30, 0.3, 1, starr(0, [0, 0, 1], 0.105, 0.25), [0.92, 2.36, 1.30]]] },
  Heuballen: { bleibt: () => false, teile: [['Heuballen']] },
  Vogelhaus: { bleibt: GRAS, teile: [['Vogelhaus'], ['Meise', 0, 2.045, 0.08, 0.5, 1, starr(0, [0, 1, 0], 0.30, 0.33333, 0.008, 0.5)], ['Rotkehlchen', 0.40, 1.478, 0.09, -0.9, 1, starr(0, [0.62, 0, 0.78], 0.24, 0.58333, 0, 0, 0.4)], ['Meise', 0, 1.615, 0.125, 0, 0.95, starr(0, [1, 0, 0], 0.13, 0.25, 0, 0, 0.7)]] },
  Blumenwagen: { bleibt: (p) => p.mov, teile: [['Blumenwagen']] },
  Picknick: { bleibt: (p) => GRAS(p) || p.mov, teile: [['Picknick']] },
  Kaninchenbau: { bleibt: () => false, teile: [['Kaninchenbau'], ['Hase', 0.46, 0.505, 0.80, 0.10, 1, starr(0, [0.958, 0, 0.287], 0.10472, 0.25, 0.03, 0.16667)], ['Hase', -0.775, 0.525, 0.66, -0.55, 0.86, starr(0, [0.958, 0, 0.287], 0.10472, 0.25, 0.03, 0.16667, 0.5)]] },
  Feenpilze: { bleibt: (p) => GRAS(p) || p.mov?.bew === 'funken', teile: [['Feenpilze'], ...FEEN.map(([x, z, h, r, f], i) => ['Feenhut_' + f, x, h * 0.9, z, i * 1.9, r / HUT[f], atmen(i % 2 ? 0.25 : 0.16667, i * 0.19), null, 'starr', 'glanz'])] },
  Sonnenblumen: { bleibt: () => false, teile: [['Sonnenbeet'], ...BLUMEN.map(([a, x, z, s, r]) => ['Sonnenblume_' + a, x, 0, z, r, s, WIND, null, 'wind'])] },
};
// Fenster der beiden Häuser: Mitte der Scheibe und Richtung nach außen (Objektkoordinaten), für Lichtschein und Stimmung (cozy1.js); Winkel 0 = vorn, nach rechts wachsend
const FENSTER = { MH_Pilzhaus: [[1.08, 1.12, 1.02], [-1.02, 1.08, 1.02], [2.55, 1.06, 1.02], [-2.42, 1.12, 1.02], [0, 2.74, 1.40]], MH_Windmuehle: [[1.25, 2.15, 2.0], [-1.25, 2.15, 2.0], [3.0, 2.2, 2.0], [0, 4.62, 1.9], [Math.PI, 4.62, 1.9]] };
let NEU = false; const GLANZ = [];
export const wiesenfenster = (name) => NEU && FENSTER[name] ? FENSTER[name].map(([w, y, r]) => ({ x: Math.sin(w) * r, y, z: Math.cos(w) * r, nx: Math.sin(w), nz: Math.cos(w) })) : null;

const komma = (a) => { if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) return a.clone(); const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) o[i * a.itemSize + k] = a.getComponent(i, k); return new THREE.BufferAttribute(o, a.itemSize); };
// Netz eines Bausteins an seinen Platz setzen; die Fernlisten zeigen auf dieselben Ecken und gelten weiter
function setze(geo, M) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, M && (k === 'position' || k === 'normal') ? komma(a) : a); g.setIndex(geo.index); g.userData = { ...geo.userData, shared: true }; if (M) g.applyMatrix4(M); g.computeBoundingBox(); return g; }
// Mehrere Stücke mit demselben Stoff als ein Netz, die Fernlisten werden mit zusammengelegt
function verbinde(L) {
  if (L.length < 2) return L[0]; const g = mergeGeometries(L); g.userData = { shared: true }; const holen = { 0: q => q.userData.fern?.[0], 1: q => q.userData.fern?.[1] || q.userData.fern?.[0], weit: q => q.userData.weit || q.userData.fern?.[1] || q.userData.fern?.[0] };
  const liste = (f) => { let v = 0; const W = []; for (const q of L) { for (const i of f(q) || q.index.array) W.push(i + v); v += q.attributes.position.count; } return v < 65536 ? Uint16Array.from(W) : Uint32Array.from(W); };
  if (L.some(q => q.userData.fern)) g.userData.fern = [liste(holen[0]), liste(holen[1])]; if (L.some(q => q.userData.weit)) g.userData.weit = liste(holen.weit); g.computeBoundingBox(); return g;
}
// Bausteine <alt>_<Name> bekommen die Teile aus der Tabelle (Kit mit dem Vorsatz <kurz>); auch für die Fundstücke der Wüste (wuestenwerk.js).
// glanzstoff(m) gibt den Stoff der Teile mit dem Vermerk 'glanz' (leuchten immer)
export function ersetze(tabelle, alt, kurz, glanzstoff) {
  const EINS = new THREE.Vector3(0, 1, 0), QUER = new THREE.Vector3(1, 0, 0), um = (a, w) => new THREE.Quaternion().setFromAxisAngle(a, w), dreh = (r) => Array.isArray(r) ? um(EINS, r[0]).multiply(um(QUER, r[1])) : um(EINS, r);   // rot = Drehung um die Hochachse oder [Drehung, Kippen nach vorn]
  for (const [name, { bleibt, teile }] of Object.entries(tabelle)) {
    const e = lib[`${alt}_${name}`]; if (!e || teile.some(([n]) => !lib[`${kurz}_${n}`])) continue; const gruppen = new Map();
    teile.forEach(([n, x = 0, y = 0, z = 0, rot = 0, s = 1, mov, piv, art = 'starr', stoff], i) => { for (const p of lib[`${kurz}_${n}`].parts) {
      const M = x || y || z || rot || s !== 1 ? new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), dreh(rot), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)) : null, still = stoff ? glanzstoff(p.mat) : p.mat, g = setze(p.geo, M);
      let info = null; if (mov) { info = moveInfo(`${kurz}_${name}_Teil${i}`, art, piv || [x, y, z], g.boundingBox, mov); moveGeo(g, info); } const key = still.uuid + '|' + !!mov, n = g.attributes.position.count; let q = gruppen.get(key); if (!q || q.n + n > 65535) { gruppen.set(q ? key + '|' + gruppen.size : key, q || { still, info, L: [], n: 0 }); gruppen.set(key, q = { still, info, L: [], n: 0 }); } q.L.push(g); q.n += n; } });   // höchstens 65535 Ecken je Netz
    const neu = [...gruppen.values()].filter(q => q.L.length).map(({ still, info, L }) => info ? { geo: verbinde(L), mat: moveMaterial(still), still, mov: info, node: info.name } : { geo: verbinde(L), mat: still });
    e.parts = [...neu, ...e.parts.filter(p => bleibt(p))]; delete e.luecken; e.box = new THREE.Box3(); for (const p of e.parts) { p.geo.computeBoundingBox(); e.box.union(p.geo.boundingBox); }
    delete lib[`${alt}_${name}_fern`]; delete lib[`${alt}_${name}_mittel`];   // die alten Fernnetze zeigen noch die alten Objekte; die neuen haben eigene Listen
  }
}
const glanz = new Map(), glanzstoff = (m) => { if (!glanz.has(m)) { const c = m.clone(); c.name = m.name + '_Fee'; c.userData = { ...m.userData, shared: true }; glanz.set(m, c); GLANZ.push(c); } return glanz.get(m); };
export async function ladeWiese(loadKit, leicht) {
  if (NEU || !lib.MH_Windmuehle || !await ladeHD(loadKit, 'wiesenwerk', 'WS', leicht)) return; NEU = true; ersetze(BAU, 'MH', 'WS', glanzstoff);
}
fuerEbene(1, () => tauscheHD('WS', () => null));

// Fenster und Laternen leuchten je nach Stimmung (0 … 1), die Hüte der Feenpilze immer
export function wiesenlicht(win) {
  const da = new Set(); for (const n in lib) if (n.startsWith('WS_')) for (const p of lib[n].parts) { da.add(p.mat); da.add(moveMaterial(p.mat)); }
  for (const m of da) if (m.emissiveMap) { m.emissive.setRGB(1, 1 - 0.20 * win, 1 - 0.52 * win); m.emissiveIntensity = 0.10 + 0.95 * win; }
  for (const m of GLANZ) for (const q of [m, moveMaterial(m)]) if (q.emissiveMap) { q.emissive.setRGB(1, 1, 1); q.emissiveIntensity = 0.55 + 0.65 * win; }
}
