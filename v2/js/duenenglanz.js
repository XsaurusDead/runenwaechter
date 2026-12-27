// Dünenglanz: hochaufgelöste Modelle für Die versunkene Wüste (Kits duenenglanz.glb und duenenglanz_mobil.glb, dazu assets/duenenglanz/ mit den
// Kreaturen, dem Sandboden und dem Höhlenfels). Jeder Baustein DG_<Name> hat Ursprung, Maße und Blickrichtung des bisherigen (SG_… oder SZ_…) und
// tritt in lib an dessen Stelle: Layout, Kollision und alle Aufrufe bleiben, wie sie sind. Fehlt das Kit, bleibt alles beim alten Bausatz.
//   <Name>  nah · <Name>_mittel  ab der ersten Grenze · <Name>_fern  ab der zweiten; Bausteine ohne eigene Fernfassung bringen gröbere Dreieckslisten
//   auf denselben Ecken mit (duenenglanz_fern.bin). Angriffseffekte liegen unter denselben Namen wie bisher in assets/spells/.
import * as THREE from 'three';
import { lib } from './assets.js';
import { makeRng } from './rng.js';
import { kitHD, hatHD, ladeHD, zusatzHD, tauscheHD, fuerEbene, bild, KORN } from './hd.js';
import { RFT } from './rfmove.js';
import { beckenstoff } from './wasser.js';
import { PYR_ARTEN } from './pyramidenbau.js';

// an: Kit geladen und eingesetzt · leicht: Quest-Fassung · sand, fels: Feinstruktur · sandR, felsR: Relief dazu (nur PC)
export const DG = { hallenlicht: {}, sand: null, fels: null, sandR: null, felsR: null, get an() { return kitHD('DG').an; }, get da() { return kitHD('DG').geladen; }, get leicht() { return kitHD('DG').leicht; } };
export const hatDG = (name) => hatHD('DG', name);
// Umschaltgrenzen in Metern: Bauten und feste Dinge, Kleinkram, Innenräume, Schmuck der Höhlendecke. In der Brille beginnt eine Vorstufe schon bei 12 m (duenenglanz_mobil*_vor.bin)
export const GRENZEN = () => DG.leicht ? { fest: [10, 23, 56, 110, 180], klein: [12, 17, 36], raum: [12, 19, 42], decke: [12, 30, 60] } : { fest: [19, 58], klein: [14, 34], raum: [16, 36], decke: [42, 85] };

export async function ladeDuenenglanz(loadKit, leicht) {
  if (!await ladeHD(loadKit, 'duenenglanz', 'DG', leicht) || DG.sand) return;
  await zusatzHD(loadKit, 'duenenglanz' + (leicht ? '_mobil_plus' : '_plus'), 'DG').catch(e => console.warn('Zusatz fehlt:', e));   // Bausteine mit mehr Schmuck und Form: Quest aus dem PC-Kit, PC aus den vollen Einzelmodellen (tools/assets/voll_kit.mjs, kit_schonend.mjs)
  await zusatzHD(loadKit, 'stage4_neu' + (leicht ? '_mobil' : ''), 'DG').catch(e => console.warn('Neue Pyramiden fehlen:', e));   // sechs verschiedene kleine Pyramiden mit Hallen und Prunkstücken (pyramidenbau.js)
  const b = (n) => bild('assets/duenenglanz/DG_' + n + '.jpg');
  [DG.sand, DG.fels, DG.sandR, DG.felsR] = await Promise.all([b('Boden'), b('Fels'), b('Boden_Relief'), b('Fels_Relief')]);
}
// Welcher bisherige Baustein ersetzt wird: gleicher Name mit SZ_ (Teile aus „Sonnenfeuer“) oder SG_, Beute ohne Vorsatz. Der alte Bausatz muss dafür nicht geladen sein
export const SZ = ['Zwischenwand', 'Oasensee', 'Deckenzapfen', 'Wurzelhang', 'Sternenhimmel', 'Sonnenkristall', 'Glutader', 'Sonnenzeichen', 'Wuestenrose', 'Sonnenuhr', 'Schreiberpult', 'Lotuslaterne', 'Schlangenfackel', 'Glutbecken'];
const NEU = /^(Uferstein|Schilfguertel|Warnkreis|Pfeil$)/;   // hat kein Vorbild
fuerEbene(4, () => {
  if (!tauscheHD('DG', (kurz) => NEU.test(kurz) ? null : [(SZ.includes(kurz) || kurz === 'Sonnentor' ? 'SZ_' : 'SG_') + kurz, lib[BEUTE[kurz]] ? BEUTE[kurz] : null].filter(Boolean))) return;
  const M = new Set(); for (const n in lib) if (n.startsWith('DG_')) for (const p of lib[n].parts) { M.add(p.mat); if (p.still) M.add(p.still); if (DG.leicht) vorn(p); }
  // Lichtschacht: die flache Sandscheibe am Boden weglassen, ihr Rand schnitt hart in den gerippelten Sand (den Schein malt world4.js auf den Boden)
  for (const p of lib.DG_Lichtschacht?.parts || []) { const I = p.geo.index, y = p.geo.attributes.position; if (p.mat.name !== 'DG_Atlas' || !I) continue; const B = []; for (let i = 0; i < I.count; i += 3) if (Math.max(y.getY(I.getX(i)), y.getY(I.getX(i + 1)), y.getY(I.getX(i + 2))) > 0.5) B.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); if (B.length < I.count) p.geo.setIndex(B); }
  // Der Strahl des Lichtschachts bestand aus durchsichtigen Säulen mit harten Kanten; lichtschaechte() malt ihn weich
  for (const n of Object.keys(lib)) if (/^(DG|SG)_Lichtschacht(_mittel|_fern)?$/.test(n)) lib[n].parts = lib[n].parts.filter(p => p.mat.name !== 'DG_Strahl'); DG.schacht = true;
  // Ebenso der Sandwirbel: eckige, durchsichtige Tüten; die kreisenden Steinchen und der Sandring bleiben, den Staub malt sandwirbel()
  for (const n of Object.keys(lib)) if (/^(DG|SG)_Sandwirbel(_mittel|_fern)?$/.test(n)) { lib[n].parts = lib[n].parts.filter(p => p.mat.name !== 'DG_Staub');
    // Die Sandscheibe am Fuß ist kantig, halb offen und heller als der Boden: unter den Sand damit
    for (const { geo } of lib[n].parts) { const P = geo.attributes.position, I = geo.index?.array; if (!P?.array || !I) continue; const weg = new Set(); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; if (Math.max(P.getY(a), P.getY(b), P.getY(c)) < 0.4 && Math.max(Math.hypot(P.getX(a) - P.getX(b), P.getZ(a) - P.getZ(b)), Math.hypot(P.getX(c) - P.getX(b), P.getZ(c) - P.getZ(b))) > 0.14) weg.add(a).add(b).add(c); }
      for (const i of weg) P.setY(i, P.getY(i) - 1.6); } }
  // Dasselbe in den Pyramiden mit Loch im Dach: Lage und Weite des Strahls aus dem Modell lesen, dann weglassen
  for (const n of Object.keys(lib)) if (/^(DG|SG)_Pyr\w+_Halle(_mittel|_fern)?$/.test(n)) { const art = n.match(/_Pyr([A-Z][a-z]+)_/)[1], q = lib[n].parts.find(p => p.mat.name === 'DG_Strahl'); if (!q) continue;
    if (!DG.hallenlicht[art] && !/_(mittel|fern)$/.test(n)) { const A = q.geo.attributes.position; q.geo.computeBoundingBox(); const B = q.geo.boundingBox, ring = (y) => { const c = new THREE.Vector3(), v = new THREE.Vector3(), R = []; for (let i = 0; i < A.count; i++) if (Math.abs(A.getY(i) - y) < 0.4) R.push(v.fromBufferAttribute(A, i).clone()); for (const o of R) c.addScaledVector(o, 1 / R.length); return { c, r: Math.max(...R.map(o => Math.hypot(o.x - c.x, o.z - c.z))) }; }; DG.hallenlicht[art] = [ring(B.min.y), ring(B.max.y)]; }
    lib[n].parts = lib[n].parts.filter(p => p.mat.name !== 'DG_Strahl'); if (art === 'Schief' && DG.hallenlicht.Schief && lib[n].kuppe !== true) { lib[n].kuppe = true; const k = kuppe(lib[n].parts, DG.hallenlicht.Schief[0].c); if (k) lib[n].parts.push(k); } }
  // Decken der Eingangsgänge: im Modell zeigt ihre Sichtseite nach oben, von innen sah man durch sie in die Höhle
  wende('DG_PyramideKlein', (x, y, z) => Math.abs(x) < 1.6 && y > 2.3 && y < 2.65 && z > 9.2 && z < 13.8); wende('DG_Pyramide', (x, y, z) => Math.abs(x) < 2.6 && y > 3.2 && y < 3.45 && z > 25.8 && z < 34.4);
  sandstreifen(); felsunterseiten(); for (const m of M) if (/^DG_(Atlas|Farbstoff|Inhalt)$/.test(m.name)) sandstoff(m);
  if (!lib.WH_Halme1) { const g = [...M].find(m => m.name === 'DG_Grass'); if (g) { lib.WH_Halme1 = halme(g, 15, 0.98, 0.36, 71); lib.WH_Halme2 = halme(g, 15, 0.52, 0.46, 72); } }
  for (const m of M) if (/^DG_(Flamme|Sonne|Glut)$/.test(m.name)) glutstoff(m); else if (m.name === 'DG_Wasser') beckenstoff(m, RFT); else if (m.name === 'DG_Himmel') eckenlicht(m, 0.30, 0.27, 0.30); else if (m.name === 'DG_Stern') eckenlicht(m, 1.25, 1.0, 0.62, true);
});
// Rückfall: Ist der Bausatz der neuen Pyramiden (stage4_neu) nicht angekommen, stehen überall wieder die bisherigen kleinen Pyramiden mit ihrer Halle
fuerEbene(4, () => { for (const a of PYR_ARTEN) if (!lib['SG_Pyr' + a] && lib.SG_PyramideKlein) lib['SG_Pyr' + a] = lib.SG_PyramideKlein; });
// Brille: die Listen rücken eine Stufe weiter, davor kommt die Vorstufe. Teile mit drei fertigen Listen (wuestenwerk.js) tragen den Vermerk schon
function vorn(p) {
  const u = p.geo.userData; if (!p.vorn) { p.vorn = true; if (p.stufen) p.stufen = [p.geo, ...p.stufen]; }
  if (u.vorn) return; u.vorn = true; const v = u.vor, [a, b] = u.fern || []; if (v || a) { u.fern = [v || p.geo.index.array, a || v]; u.weit = b || a || v; }
}
// Nach oben zeigende Dreiecke, deren drei Ecken im angegebenen Bereich liegen, nach unten drehen
function wende(name, drin) {
  for (const p of lib[name]?.parts || []) { const P = p.geo.attributes.position, N = p.geo.attributes.normal, I = p.geo.index; if (!I || p.mat.name !== 'DG_Atlas') continue;
    for (let i = 0; i < I.count; i += 3) { const T = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!T.every(k => drin(P.getX(k), P.getY(k), P.getZ(k)))) continue; const [a, b, c] = T, ny = (P.getZ(b) - P.getZ(a)) * (P.getX(c) - P.getX(a)) - (P.getX(b) - P.getX(a)) * (P.getZ(c) - P.getZ(a)); if (ny <= 0 || Math.max(...T.map(k => P.getY(k))) - Math.min(...T.map(k => P.getY(k))) > 0.05) continue; I.setX(i + 1, c); I.setX(i + 2, b); for (const k of T) N.setXYZ(k, 0, -1, 0); } }
}
// Trockenes Dünengras: Büschel aus gebogenen Halmen (je 5 Dreiecke), Stoff und Blattstreifen des Atlas wie beim Papyrus, strohfarben über die Eckfarben
function halme(mat, zahl, hoch, weit, seed) {
  const r = makeRng(seed), P = [], N = [], U = [], C = [], I = [];
  for (let k = 0; k < zahl; k++) {
    const a = r() * 6.283, d = weit * 0.32 * Math.sqrt(r()), x0 = Math.cos(a) * d, z0 = Math.sin(a) * d, w = a + (r() - 0.5) * 1.6, dx = Math.cos(w), dz = Math.sin(w), h = hoch * (0.6 + 0.4 * r()), neig = weit * (0.5 + 0.9 * r()), b = 0.013 + 0.008 * r(), u0 = 0.125 * Math.floor(r() * 8) + 0.008, v0 = 0.81 + 0.05 * r(), hell = 0.8 + 0.35 * r(), o = P.length / 3;
    for (let i = 0; i < 3; i++) { const t = [0, 0.5, 1][i], y = h * (t - 0.18 * t * t * t), q = neig * t * t, br = b * (1 - 0.35 * t), f = [0.3, 0.66, 1][i] * hell; for (const s of i < 2 ? [-1, 1] : [0]) { P.push(x0 + dx * q - dz * br * s, y - (i ? 0 : 0.05), z0 + dz * q + dx * br * s); N.push(dx * 0.35, 0.94, dz * 0.35); U.push(u0 + 0.108 * t, v0 + 0.012 * s); C.push(Math.min(1, 0.95 * f), 0.55 * f, 0.19 * f); } }
    I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const g = new THREE.BufferGeometry(); for (const [n, v, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), k));
  g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.shared = true; return { parts: [{ geo: g, mat }], box: g.boundingBox.clone() };
}
// Sand an den Modellen (Verwehungen, Haufen, Sockel) hat die Farbe des Bodens der jeweiligen Stimmung: sonst lägen in der blauen Sternenhöhle beige Flecken.
// Im Atlas gehört ihm der Streifen v 0,342 … 0,392; ein Teil liegt auf dem grauen Streifen und ist nur über die Eckfarben sandig, der zieht einmalig um.
export const SANDTON = { value: new THREE.Color(0.7, 0.5, 0.25) };   // Bodenfarbe (linear), setzt world4.js
const HELL = [0.918, 0.771, 0.529], GRAU = [0.661, 0.649, 0.638], SANDIG = /^DG_(Duene|Sandhaufen|Sandfall|Sandwirbel|Riesengerippe|Uferstein\d|Oase|Fels\w+|Geroell|Stalagmit|Bernstein|Hoehlenwand|Tunnel|SaeuleBruch)(_mittel|_fern)?$/;
let umgezogen = false;
function sandstreifen() {
  if (umgezogen) return; umgezogen = true; const fertig = new Set();
  for (const n in lib) if (SANDIG.test(n) || /^DG_Treibsand/.test(n)) for (const p of lib[n].parts) {
    const U = p.geo.attributes.uv, C = p.geo.attributes.color, I = p.geo.index; if (!U || !C || !I || fertig.has(U) || p.mat.name !== 'DG_Atlas') continue; fertig.add(U);
    if (/Treibsand/.test(n)) { const P = p.geo.attributes.position; let innen = 9; for (let i = 0; i < P.count; i++) innen = Math.min(innen, Math.hypot(P.getX(i), P.getZ(i))); if (innen > 2) { for (let i = 0; i < P.count; i++) { const v = U.getY(i), k = v < 0.3425 || v > 0.3925 ? 1 : 0.9 - 0.18 * Math.min(1, Math.abs(Math.hypot(P.getX(i), P.getZ(i)) - 2.3) / 0.3); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); } C.needsUpdate = true; continue; }
      { let a = 9, b = -9; const S = []; for (let i = 0; i < U.count; i++) { const v = U.getY(i); if (v < 0.3425 || v > 0.3925 || P.getY(i) > 0.1 || p.geo.attributes.normal && p.geo.attributes.normal.getY(i) < 0.6) continue; S.push(i); a = Math.min(a, U.getX(i)); b = Math.max(b, U.getX(i)); } for (const i of S) { const w = Math.atan2(P.getZ(i), P.getX(i)) / (Math.PI * 2) + 0.5; U.setX(i, a + (b - a) * Math.abs(2 * w - 1)); } }   // das Muster läuft einmal hin und zurück um den Strudel, sonst dreht sich eine gerade Naht mit
      // der aufgeworfene Rand nimmt die Farbe des Sandes ringsum an
      for (let i = 0; i < U.count; i++) { const v = U.getY(i); if (v < 0.3425 || v > 0.3925) continue; const q = [C.getX(i) * HELL[0] / GRAU[0], C.getY(i) * HELL[1] / GRAU[1], C.getZ(i) * HELL[2] / GRAU[2]], k = 1 / Math.max(1, ...q); U.setY(i, v + 0.21875); C.setXYZ(i, q[0] * k, q[1] * k, q[2] * k); } U.needsUpdate = C.needsUpdate = true; continue; }   // Gefahr: hebt sich vom Boden ab
    // Das Riesengerippe steckt im echten Boden: sein eigener Sandsockel stünde als hellerer Fladen mit eckigem Rand darauf, die Rippen reichen 0,2 m unter die Oberfläche
    if (/Riesengerippe/.test(n)) { const P = p.geo.attributes.position, flach = (i) => { const v = U.getY(i); return v > 0.3425 && v < 0.3925 && P.getY(i) < 0.5; }, rest = []; for (let t = 0; t < I.count; t += 3) { const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!q.every(flach)) rest.push(...q); } if (rest.length && rest.length < I.count) p.geo.setIndex(rest); continue; }
    const N = U.count, w = new Int32Array(N).map((_, i) => i), find = (i) => { while (w[i] !== i) i = w[i] = w[w[i]]; return i; }, S = new Float32Array(N * 3);
    for (let t = 0; t < I.count; t += 3) { const a = find(I.getX(t)), b = find(I.getX(t + 1)); w[b] = a; w[find(I.getX(t + 2))] = find(a); }
    const grau = (i) => { const v = U.getY(i); return v > 0.5615 && v < 0.6105; };
    for (let i = 0; i < N; i++) { const o = find(i) * 3; S[o] += C.getX(i); S[o + 1] += C.getY(i); S[o + 2] += grau(i) ? C.getZ(i) : 1e6; }   // Stücke, die nur zum Teil grau sind, bleiben
    for (let i = 0; i < N; i++) { const o = find(i) * 3, r = S[o], g = S[o + 1] / r, b = S[o + 2] / r; if (g < 0.58 || g > 0.82 || b < 0.26 || b > 0.5) continue;
      U.setY(i, U.getY(i) - 0.21875); C.setXYZ(i, Math.min(1, C.getX(i) * GRAU[0] / HELL[0]), Math.min(1, C.getY(i) * GRAU[1] / HELL[1]), Math.min(1, C.getZ(i) * GRAU[2] / HELL[2])); }
    U.needsUpdate = C.needsUpdate = true;
  }
}
// Unter Überhängen liegt kein Sand: Die Unterseiten der Felsschichten standen im Sandton da (in der Sternenhöhle als violette Streifen unter jeder Stufe).
// Ecken, die nur zu nach unten zeigenden Dreiecken gehören, ziehen in das Felsbild um (dunkle Schichten bei v 0,155 … 0,215).
function felsunterseiten() {
  const fertig = new Set();
  for (const n in lib) if (/^DG_(Fels\w+|Tunnel|Hoehlenwand|Uferstein\d|Tropfstein|Deckenzapfen|Stalagmit|Geroell|Bernstein|Wurzelhang)(_mittel|_fern)?$/.test(n)) for (const p of lib[n].parts) {
    const { uv: U, position: P } = p.geo.attributes, I = p.geo.index; if (!U || !I || fertig.has(U) || p.mat.name !== 'DG_Atlas') continue; fertig.add(U); const M = new Uint8Array(P.count), T = [0, 0, 0];
    for (let i = 0; i < I.count; i += 3) { for (let k = 0; k < 3; k++) T[k] = I.getX(i + k); const [a, b, c] = T, v = (U.getY(a) + U.getY(b) + U.getY(c)) / 3; if (v < 0.3425 || v > 0.3925) continue;
      const ax = P.getX(b) - P.getX(a), ay = P.getY(b) - P.getY(a), az = P.getZ(b) - P.getZ(a), bx = P.getX(c) - P.getX(a), by = P.getY(c) - P.getY(a), bz = P.getZ(c) - P.getZ(a), nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, unten = ny < -0.3 * Math.hypot(nx, ny, nz); for (const q of T) M[q] |= unten ? 1 : 2; }
    for (let i = 0; i < M.length; i++) if (M[i] === 1) { const x = P.getX(i), z = P.getZ(i); U.setXY(i, 0.5 + 0.09 * x + 0.05 * z, 0.185 + 0.03 * Math.sin(0.8 * x - 1.1 * z)); } U.needsUpdate = true;
  }
}
function sandstoff(m) {
  const nah = m.userData.sippe === 'nahkorn'; if ((m.userData.sippe && !nah) || m.userData.dgSand) return; const vor = m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? m.onBeforeCompile : null, key = vor ? m.customProgramCacheKey.call(m) : '';   // bewegte Teile behalten ihren Shader
  m.userData[vor && !nah ? 'dgSand' : 'sippe'] = nah ? 'dgsandkorn' : 'dgsand';
  m.onBeforeCompile = (sh, r) => { if (vor) vor.call(m, sh, r); sh.uniforms.uSandTon = SANDTON; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSandTon;').replace('#include <color_fragment>', `#include <color_fragment>
#ifdef USE_MAP
  { float hell = step(0.3425, vMapUv.y) * step(vMapUv.y, 0.3925); diffuseColor.rgb = mix(diffuseColor.rgb, uSandTon * (0.35 + 0.65 * dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) / 0.40), hell); }
#endif`); };
  m.customProgramCacheKey = () => 'dgsand' + key; m.needsUpdate = true;
}
const BEUTE = { Schriftrolle: 'Zauberrolle', Muenze: 'Muenze', Trank: 'Trank', Trank_Korken: 'Trank_Korken', KeyGold: 'KeyGold' };
// Flammen, Glut und Sonnen leuchten in ihren Eckfarben (roter Saum, gelber Kern) und nehmen kaum fremdes Licht an: mit einer einzigen Leuchtfarbe und den
// Lichtern der Feuer dicht daneben liefen sie in der Tonkurve zu Creme aus.
function glutstoff(m) {
  if (m.userData.dgGlut) return; m.userData.dgGlut = true; m.color.setRGB(0.10, 0.07, 0.04); m.emissive.setRGB(1.3, 0.46, 0.06); const vor = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { vor.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
  totalEmissiveRadiance *= vColor.rgb;
#endif`); };
  m.customProgramCacheKey = () => 'dgglut'; m.needsUpdate = true;
}
// Gemalte Sternendecke der Grabhallen: leuchtet schwach in ihren Eckfarben, damit sie auch ohne Fackel daneben nachtblau bleibt; die Sterne funkeln einzeln
function eckenlicht(m, r, g, b, funkeln = false) {
  if (m.userData.dgGlut) return; m.userData.dgGlut = true; m.emissive.setRGB(r, g, b); const vor = m.onBeforeCompile;
  m.onBeforeCompile = (sh, re) => { vor.call(m, sh, re); if (funkeln) { sh.uniforms.uFunkel = RFT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFunkel;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFunkel = position;'); }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + (funkeln ? '\nvarying vec3 vFunkel; uniform float uFunkel;' : '')).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
  totalEmissiveRadiance *= vColor.rgb;
#endif
  ${funkeln ? 'totalEmissiveRadiance *= 0.62 + 0.38 * sin(uFunkel * 1.6 + dot(vFunkel, vec3(1.9, 2.7, 1.3))) + 0.35 * pow(max(0.0, sin(uFunkel * 0.7 + dot(vFunkel, vec3(0.8, 1.1, 2.1)))), 12.0);' : ''}`); };
  m.customProgramCacheKey = () => 'dgecken' + funkeln; m.needsUpdate = true;
}
// Kreaturen: Fassung dieses Pakets, sonst die bisherige
export const kreaturDG = (loadCreature, leicht) => (k, url) => loadCreature(k, url.replace('assets/creatures/', 'assets/duenenglanz/').replace('.glb', leicht ? '_mobil.glb' : '.glb')).catch(() => loadCreature(k, url));

// ---- Feinstruktur: Lage aus der Weltposition. Flacher Boden bekommt Windrippeln, Körner und Kiesel, Steilhänge und Decke geklüfteten Fels (von den
// Seiten her aufgetragen, damit nichts verzerrt). Dazu Relief in der Nähe (in der Brille bis 13 m und nicht an der Decke, dafür vor den Füßen feines Korn).
export function feinstruktur(mat, { decke = false } = {}) {
  if (!DG.sand || !DG.fels) return mat; const rel = !!(DG.sandR && DG.felsR) && !(decke && DG.leicht), kurz = DG.leicht;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uSand: { value: DG.sand }, uFels: { value: DG.fels } }, rel ? { uSandR: { value: DG.sandR }, uFelsR: { value: DG.felsR } } : {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWo; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWo = position; vWn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWo; varying vec3 vWn; uniform sampler2D uSand; uniform sampler2D uFels; ${rel ? 'uniform sampler2D uSandR; uniform sampler2D uFelsR;' : ''}
vec2 dgFels() { vec3 a = abs(vWn); return (a.y > 0.72 ? vWo.xz : a.x > a.z ? vWo.zy : vWo.xy) / 9.0; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float dgSteil = ${decke ? '1.0' : 'smoothstep(0.42, 0.72, 1.0 - normalize(vWn).y + (texture2D(uFels, vWo.xz / 31.0).g - 0.52) * 0.5)'};
  { vec3 dgF = texture2D(uFels, dgFels()).rgb * 1.9; dgF *= 0.55 + 0.45 * texture2D(uFels, dgFels() * 0.23 + 0.37).g * 1.9;
    ${decke ? '' : 'vec3 dgS = texture2D(uSand, vWo.xz / 4.0).rgb * 1.9; dgS *= 0.70 + 0.30 * texture2D(uSand, vWo.zx / 23.0).g * 1.9; dgF = mix(dgS, dgF, dgSteil);'} diffuseColor.rgb *= dgF; }`);
    if (rel) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float weg = length(vViewPosition), nah = 1.0 - smoothstep(${decke ? '40.0, 90.0' : kurz ? '5.0, 13.0' : '8.0, 34.0'}, weg); if (nah > 0.0) { vec2 q = dgFels(), rn = mix(${decke ? 'vec2(0.0)' : 'texture2D(uSandR, vWo.xz / 4.0).xy * 2.0 - 1.0'}, texture2D(uFelsR, q).xy * 2.0 - 1.0, dgSteil);
    vec3 a = abs(vWn), d = (a.y > 0.72 || dgSteil < 0.5) ? vec3(rn.x, 0.0, rn.y) : a.x > a.z ? vec3(0.0, rn.y, rn.x) : vec3(rn.x, rn.y, 0.0); normal = normalize(normal + (viewMatrix * vec4(d, 0.0)).xyz * ${decke ? '0.8' : '0.62'} * nah);${kurz ? KORN('(dgSteil < 0.5 ? texture2D(uSand, vWo.zx * 0.93) : texture2D(uFels, q.yx * 6.1))') : ''} } }`);
  };
  mat.customProgramCacheKey = () => 'duenenglanz' + decke + rel; return mat;
}
// Buckel der Höhlendecke (m, nach unten): grobe Wülste und kleine Nasen, damit die Decke nicht wie ein glattes Tuch hängt
export const deckenbuckel = (x, z) => { const s = Math.sin, a = s(x * 0.23 + 1.7 * s(z * 0.11)) * s(z * 0.19 + 1.3 * s(x * 0.13)), b = s(x * 0.61 + z * 0.27 + 2 * s(z * 0.31)) * s(z * 0.53 - x * 0.21); return 0.5 + 0.34 * a + 0.16 * b; };
// Weg des Sonnentors beim Öffnen: k 0…1 -> Meter nach unten, erst ein Ruck, dann schneller (derselbe Lauf wie der Clip „Open“)
export const torweg = (k) => { const q = Math.min(1, Math.max(0, (k * 2.86 - 0.30) / 2.44)); return 5.6 * (0.35 * q + 0.65 * q * q * (3 - 2 * q)); };

// Der Sandhaufen unter dem Lichtloch der schiefen Pyramide war oben offen (nur sein Rand war gebaut): Kuppe mit demselben Sand über den Randecken schließen
function kuppe(parts, m) {
  const q = parts.find(p => p.mat.name === 'DG_Atlas'), P = q?.geo.attributes.position; if (!P) return null;
  const R = [], da = new Set(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = x.toFixed(2) + z.toFixed(2); if (y > 0.055 && y < 0.6 && Math.hypot(x - m.x, z - m.z) < 1.85 && !da.has(k)) { da.add(k); R.push(i); } }
  if (R.length < 6) return null; let cx = 0, cz = 0; for (const i of R) { cx += P.getX(i) / R.length; cz += P.getZ(i) / R.length; } R.sort((a, b) => Math.atan2(P.getX(a) - cx, P.getZ(a) - cz) - Math.atan2(P.getX(b) - cx, P.getZ(b) - cz));
  const n = R.length, g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(i, j, n + i, j, n + j, n + i, n + i, n + j, 2 * n); }
  for (const [name, A] of Object.entries(q.geo.attributes)) { const w = A.itemSize, F = new Float32Array((2 * n + 1) * w), c = new Float32Array(w), get = (i, e) => A.getComponent(i, e); R.forEach((i, k) => { for (let e = 0; e < w; e++) { F[k * w + e] = get(i, e); c[e] += get(i, e) / n; } });
    if (name === 'position') { let hoch = 0; for (const i of R) hoch = Math.max(hoch, P.getY(i)); c[1] = hoch + 0.10; } if (name === 'normal') c.set([0, 1, 0]);
    for (let k = 0; k < n; k++) for (let e = 0; e < w; e++) F[(n + k) * w + e] = name === 'position' && e === 1 ? c[1] - 0.05 - (c[1] - 0.05 - F[k * w + 1]) * 0.22 : F[k * w + e] * 0.5 + c[e] * 0.5; F.set(c, 2 * n * w); g.setAttribute(name, new THREE.BufferAttribute(F, w)); }
  g.setIndex(I); return { geo: g, mat: q.mat };
}

// Lichtschächte: Kegel aus Licht von der Höhlendecke bis zum Sand, in den Pyramiden auch schräg. Wie hell ein Bildpunkt ist, hängt davon ab, wie nah der Blickstrahl an der
// Achse vorbeigeht, darum hat der Kegel aus keiner Richtung eine Kante. liste: [{ u: [x, y, z] unten, o: [x, y, z] oben, r: Halbmesser unten, r1: oben, k: Stärke }]
export function lichtschaechte(liste, farbe, kraft, sicht) {
  if (!DG.schacht || !liste.length) return null;
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, 0.5, 0)), O = new Float32Array(liste.length * 4), K = new Float32Array(liste.length * 4), F = new Float32Array(liste.length * 2); liste.forEach((q, i) => { O.set([...q.u, i * 2.399], i * 4); K.set([q.o[0] - q.u[0], q.o[1] - q.u[1], q.o[2] - q.u[2], q.k ?? 1], i * 4); F.set([q.r, q.r1], i * 2); });
  g.setAttribute('ort', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('achse', new THREE.InstancedBufferAttribute(K, 4)); g.setAttribute('mass', new THREE.InstancedBufferAttribute(F, 2)); g.instanceCount = liste.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Lichtschacht', transparent: true, depthWrite: false, fog: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { t: RFT, farbe: { value: new THREE.Vector3(...farbe) }, kraft: { value: kraft }, sicht: { value: sicht } },
    vertexShader: `attribute vec4 ort, achse; attribute vec2 mass; varying vec3 vP, vA; varying vec4 vO; varying vec4 vH; void main(){ float h = position.y, R = mix(mass.x, mass.y, h); vP = ort.xyz + achse.xyz * h + vec3(position.x, 0.0, position.z) * R * 1.06; vA = normalize(achse.xyz); vO = ort; vH = vec4(h, h * length(achse.xyz), R, achse.w); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `uniform float t, kraft, sicht; uniform vec3 farbe; varying vec3 vP, vA; varying vec4 vO; varying vec4 vH; void main(){ vec3 c = cross(vP - cameraPosition, vA), a = vO.xyz - cameraPosition; float s = dot(a, c) / max(length(c), 1e-3) / vH.z, k = max(0.0, 1.0 - s * s); if (k < 0.004) discard; float w = vO.w, ab = length(cross(a, vA));
      float str = 0.62 + 0.24 * sin(s * 7.0 + w + t * 0.21 + 0.5 * sin(vH.y * 0.32 - t * 0.17)) + 0.14 * sin(s * 17.0 - t * 0.34 + w * 3.0) + 0.10 * sin(vH.y * 0.9 - t * 0.5 + s * 3.0 + w);
      float al = k * sqrt(k) * str * mix(0.42, 1.0, vH.x) * smoothstep(0.0, 1.6, vH.y) * smoothstep(1.0, 0.86, vH.x) * smoothstep(0.4, 4.0, ab) * smoothstep(sicht, sicht * 0.35, ab) * kraft * vH.w; gl_FragColor = vec4(farbe * al, 1.0); }` }));
  m.name = 'lichtschaechte'; m.frustumCulled = false; m.renderOrder = 5; m.matrixAutoUpdate = false; return m;
}

// Kleine Windhosen an festen Plätzen: ein Trichter aus treibendem Staub, der sich dreht und oben ausfranst. liste: [{ x, y, z, s }]
export function sandwirbel(liste, farbe) {
  if (!DG.schacht || !liste.length) return null;
  const c = new THREE.CylinderGeometry(1, 1, 1, DG.leicht ? 18 : 30, DG.leicht ? 7 : 14, true).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry().copy(c), n = liste.length, O = new Float32Array(n * 8), K = new Float32Array(n * 4); for (let i = 0; i < n * 2; i++) { const q = liste[i >> 1]; O.set([q.x, q.y, q.z, (i >> 1) * 2.399], i * 4); K.set([q.s, i % 2], i * 2); }
  g.setAttribute('ort', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('mass', new THREE.InstancedBufferAttribute(K, 2)); g.instanceCount = n * 2;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Sandwirbel', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { t: RFT, farbe: { value: new THREE.Vector3(...farbe) } },
    vertexShader: `uniform float t; attribute vec4 ort; attribute vec2 mass; varying vec2 vU; varying float vA, vI; void main(){ float h = position.y, i = mass.y, R = (0.10 + 0.95 * pow(h, 1.35) + 0.42 * exp(-h * 16.0)) * mix(1.0, 0.55, i) * mass.x; vec2 bi = vec2(sin(t * 1.1 + h * 3.2 + ort.w), cos(t * 0.9 + h * 2.7 + ort.w)) * h * 0.34 * mass.x; vec3 o = vec3(ort.x + bi.x + position.x * R, ort.y + 0.03 + h * 3.9 * mass.x, ort.z + bi.y + position.z * R), a = o - cameraPosition; float d = length(a);
      vec3 no = normalize(vec3(position.x, -0.25, position.z)); vA = smoothstep(0.05, 0.75, abs(dot(no, a / d))) * smoothstep(0.8, 2.6, d) * smoothstep(120.0, 70.0, d); vU = vec2(uv.x * 6.28319, h); vI = i; gl_Position = projectionMatrix * viewMatrix * vec4(o, 1.0); }`,
    fragmentShader: `uniform float t; uniform vec3 farbe; varying vec2 vU; varying float vA, vI; void main(){ float w = vU.x + vU.y * 5.2 - t * mix(3.1, 4.6, vI), a = 0.5 + 0.5 * sin(w * 2.0 + 1.3 * sin(w + vU.y * 4.0) + vU.y * 3.0), b = 0.5 + 0.5 * sin(w * 5.0 - vU.y * 9.0 + 1.7 * sin(w * 2.0 - t * 0.6)), c = 0.5 + 0.5 * sin(w * 3.0 + vU.y * 21.0 + t * 1.1);
      float al = (0.16 + 0.62 * a * a * (0.45 + 0.55 * b) + 0.22 * b * c) * smoothstep(0.0, 0.05, vU.y) * smoothstep(1.0, 0.35, vU.y + 0.16 * (a - 0.5)) * vA * mix(0.72, 0.60, vI); if (al < 0.005) discard; gl_FragColor = vec4(farbe * (0.80 + 0.34 * a * b), al); }` }));
  m.name = 'sandwirbel'; m.frustumCulled = false; m.renderOrder = 5; m.matrixAutoUpdate = false; return m;
}
