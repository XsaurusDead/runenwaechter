// Kampfarenen der Bosse: je Ebene ein eigener Baukasten (tools/arena/a<N>.py, assets/arena/a<N>.glb) und ein gemalter Boden (tools/arena/boden.py).
// Alle Bausteine einer Arena teilen sich einen Stoff mit Farb-, Relief- und Glutbild: ein Zeichenaufruf. Die Glut (Runen, Adern, Kristalle, Laternen) atmet,
// Wellen laufen von der Mitte nach außen; im Bosskampf wechseln die Runen die Farbe und schlagen schneller. Der Grundriss kommt aus layoutN.js:
//   L.arenaBau = { nr, x, z, rot, R, teile: [{ n, x, z, rot, s, y }], feuer: [{ x, z, y, b, h }], laub: [{ x, y, z, s, n }], schatten: [{ x, z, r }] }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lib, StaticBatch, instantiate, weltbilder } from './assets.js';
import { bild } from './hd.js';
import { fernstufen, horizont } from './mondschloss.js';
import { rueckseiten } from './rueckseiten.js';
import { RFT } from './rfmove.js';
import { feuer, feuerMesh, feuerDa } from './feuer.js';
import { lichthoefe } from './lichthof.js';

// Eigenes Licht des Sonnentempels (Ebene 4): Die Halle ist achtfach gespiegelt, darum genügt ein Achtel. Sonne der Barke in der Mitte (Säulen werfen lange Schatten nach
// außen), Feuerschalen vor den Ecken und Seiten, nachtblauer Schein von der Decke, warmer Widerschein vom Boden. p = Ort ab Hallenmitte, n = Richtung der Fläche
const TEMPELLICHT = `
  vec3 arenalicht(vec3 p, vec3 n, float k, float t) {
    vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.z < 0.0 ? -1.0 : 1.0), q = p.xz * s, m = n.xz * s; if (q.y > q.x) { q = q.yx; m = m.yx; }
    vec3 L = vec3(0.0, 13.6, 0.0) - p; float d2 = dot(L, L), nl = max(0.0, dot(n, L) / sqrt(d2) * 0.86 + 0.14);
    float laengs = dot(q, vec2(0.92388, 0.38268)), quer = abs(q.y * 0.92388 - q.x * 0.38268), weich = 0.12 + max(0.0, laengs - 18.0) * 0.07, schatten = 1.0 - 0.72 * (1.0 - smoothstep(1.12 - weich, 1.12 + weich, quer * 18.0 / max(laengs, 18.0))) * smoothstep(18.4, 19.4, laengs) * (1.0 - smoothstep(11.6, 12.4, p.y));
    float puls = 1.0 + k * 0.22 * sin(t * 4.2), fl = 1.0 + 0.10 * sin(t * 9.0 + p.x) * sin(t * 5.3 + p.z);
    vec3 c = mix(vec3(1.0, 0.80, 0.50), vec3(1.0, 0.42, 0.20), k) * (nl * schatten * puls * mix(215.0, 175.0, k) / (60.0 + d2));
    vec3 A = vec3(20.4 - q.x, 2.3 - p.y, 14.0 - q.y), B = vec3(21.3 - q.x, 2.3 - p.y, 4.9 - q.y); float a2 = dot(A, A), b2 = dot(B, B); vec3 nf = vec3(m.x, n.y, m.y);
    c += vec3(1.0, 0.50, 0.18) * fl * (max(0.0, dot(nf, A) / sqrt(a2) * 0.8 + 0.2) * 10.5 / (2.2 + a2) + max(0.0, dot(nf, B) / sqrt(b2) * 0.8 + 0.2) * 9.0 / (2.2 + b2));
    c += mix(vec3(0.135, 0.175, 0.38), vec3(0.25, 0.10, 0.20), k) * (0.62 + 0.38 * n.y) + mix(vec3(0.30, 0.21, 0.11), vec3(0.28, 0.10, 0.05), k) * max(0.0, 0.5 - 0.5 * n.y) * exp(-max(p.y, 0.0) * 0.10);
    return c * (0.80 + 0.20 * smoothstep(0.0, 1.6, p.y + (n.y > 0.5 ? 1.6 : 0.0)));
  }`;
// Licht der Krone der Drachen (Ebene 5): Lava glüht von unten und rundum, aus dem Rachen des Schädels im Norden kommt das Hauptlicht, zwei große Pylonfeuer im Osten
// und Westen, zwölf Schalen (alle 30°, durch Spiegeln auf eine zurückgeführt), violetter Schein von oben. p = Ort ab Plattformmitte
const GLUTLICHT = `
  vec3 arenalicht(vec3 p, vec3 n, float k, float t) {
    float r = length(p.xz), aussen = smoothstep(29.4, 31.6, r), unten = 0.5 - 0.5 * n.y, seite = 1.0 - abs(n.y), fl = 1.0 + 0.10 * sin(t * 9.0 + p.x * 0.7) * sin(t * 5.3 + p.z * 0.6);
    vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.z < 0.0 ? -1.0 : 1.0), q = p.xz * s, m = n.xz * s; vec3 P = vec3(34.6 - q.x, 6.8 - p.y, -q.y); float p2 = dot(P, P), pl = max(0.0, dot(vec3(m.x, n.y, m.y), P) / sqrt(p2) * 0.85 + 0.15);
    if (q.x > q.y) { q = q.yx; m = m.yx; } vec2 B = vec2(7.96, 19.22) - q; float becken = exp(-max(0.0, length(B) - 2.0) * 0.55) * exp(-max(0.0, p.y) * 0.5) * smoothstep(-15.0, -11.0, p.z);
    float o = dot(q, vec2(0.8660254, -0.5)); if (o > 0.0) { q -= 2.0 * o * vec2(0.8660254, -0.5); m -= 2.0 * dot(m, vec2(0.8660254, -0.5)) * vec2(0.8660254, -0.5); }
    vec3 A = vec3(7.325 - q.x, 2.5 - p.y, 27.34 - q.y); float a2 = dot(A, A), al = max(0.0, dot(vec3(m.x, n.y, m.y), A) / sqrt(a2) * 0.8 + 0.2);
    vec3 S = vec3(0.0, 8.0, -29.0) - p; float s2 = dot(S, S), sl = max(0.0, dot(n, S) / sqrt(s2) * 0.82 + 0.18), puls = 1.0 + k * 0.24 * sin(t * 4.2 - r * 0.12);
    vec3 glut = mix(vec3(1.0, 0.44, 0.15), vec3(1.0, 0.24, 0.07), k), c = glut * puls * (sl * mix(0.34, 1.0, smoothstep(-33.0, -29.0, p.z)) * 330.0 / (190.0 + s2)) + vec3(1.0, 0.52, 0.20) * fl * (al * 10.0 / (2.4 + a2) + pl * 170.0 / (70.0 + p2));
    c += vec3(1.0, 0.27, 0.05) * puls * (becken * (0.55 + 0.45 * seite) + exp(-(p.y + 2.6) * 0.13) * (unten * 1.05 + seite * 0.55) * mix(0.16, 1.0, aussen));
    c += mix(vec3(0.30, 0.25, 0.44), vec3(0.34, 0.16, 0.26), k) * (0.62 + 0.38 * n.y) + vec3(0.26, 0.10, 0.04) * seite;
    return c * mix(0.80 + 0.20 * smoothstep(0.0, 1.6, p.y + (n.y > 0.5 ? 1.6 : 0.0)), 1.0, aussen);
  }`;
// Boden: R außen, r0 Mittelbild, n Sektoren; glut: Farbe im Kampf · wahl: welche Glut mitwechselt (Anteil der Farbkanäle), schwelle: ab wann · korn: Stärke der Feinzeichnung · satt: Glut dunkler unterlegt und kräftiger gefärbt · facette: leuchtende Flächen je nach Neigung und Blickwinkel heller oder dunkler, damit Kristalle Kanten zeigen
const DATEN = {
  1: { r0: 4.7, R: 18.7, n: 12, kampf: [1.0, 0.34, 0.06], wahl: [-1.6, 1.6, 0], schwelle: '0.14, 0.5', glut: 1.0, korn: 0.30, horizont: true },
  2: { r0: 6.0, R: 22.6, n: 12, kampf: [0.78, 0.22, 1.0], wahl: [-1.8, 0.7, 0.9], glut: 1.0, korn: 0.20, figuren: true, extra: ['mine'], horizont: true },
  3: { r0: 5.6, R: 19.5, n: 16, kampf: [1.0, 0.07, 0.015], wahl: [-1.8, 1.2, 0.3], schwelle: '0.2, 0.6', glut: 1.6, korn: 0.26, satt: 0.55, facette: 1, figuren: true },
  4: { r0: 4.75, R: 27.2, n: 16, kampf: [0.78, 0.085, 0.012], wahl: [-1.8, 0.8, 0.9], glut: 1.15, korn: 0.22, licht: TEMPELLICHT },
  5: { r0: 6.5, R: 30.3, n: 16, kampf: [1.0, 0.15, 0.03], wahl: [0.6, 0.0, 0.0], glut: 0.95, korn: 0.24, satt: 0.75, licht: GLUTLICHT, figuren: true, horizont: true },
};
const AR = {}, MITTE = { value: new THREE.Vector2() }, BODEN = { value: 0 };
export const WELLE = { value: new THREE.Vector3() };   // Glutwelle durch die Runen: Radius, Stärke, Breite (ausbruch.js)
export const KAMPF = { value: 0 }, LICHTTON = { value: new THREE.Color(1, 1, 1) }, WELTLICHT = { value: 1 };   // 0…1 Bosskampf · Färbung des eigenen Lichts je Stimmung · Anteil der Punktlichter und der Sonne draußen
let ziel = 0, KORN = null;
export const arenaDa = (nr) => !!AR[nr];
export const arenaStoffe = (nr) => AR[nr] ? [AR[nr].boden, ...AR[nr].stoffe] : [];   // für Welten mit eigenem Licht (Mine)
export const setzeKampf = (an) => { ziel = an ? 1 : 0; };

function kornbild() {   // Feinzeichnung für Stein aus der Nähe: kachelbares Rauschen
  if (KORN) return KORN; const n = 256, F = new Float32Array(n * n), z = (() => { let s = 77; return () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296); })();
  for (const [w, k] of [[8, 0.30], [16, 0.30], [32, 0.35], [64, 0.45], [128, 0.5]]) { const G = Float32Array.from({ length: w * w }, z), q = n / w; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / q, b = y / q, i = a | 0, j = b | 0, u = a - i, v = b - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), g = (p, r) => G[(r % w) * w + p % w]; F[y * n + x] += k * ((g(i, j) * (1 - su) + g(i + 1, j) * su) * (1 - sv) + (g(i, j + 1) * (1 - su) + g(i + 1, j + 1) * su) * sv - 0.5); } }
  const D = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const c = Math.max(0, Math.min(255, 128 + F[i] * 210)); D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = c; D[i * 4 + 3] = 255; }
  KORN = new THREE.DataTexture(D, n, n); KORN.wrapS = KORN.wrapT = THREE.RepeatWrapping; KORN.magFilter = THREE.LinearFilter; KORN.minFilter = THREE.LinearMipmapLinearFilter; KORN.generateMipmaps = true; KORN.anisotropy = 4; KORN.userData.shared = true; KORN.needsUpdate = true; weltbilder.add(KORN); return KORN;
}
// Lambert-Stoff um Runenpuls und Feinzeichnung erweitern
function runenstoff(m, d, boden) {
  m.emissive.set(0xffffff); m.emissiveIntensity = d.glut; m.userData.shared = true; m.userData.arena = true; const eigen = { uKampf: KAMPF, uWelle: WELLE, uMitte: MITTE, uZeit: RFT, uKorn: { value: kornbild() }, uBoden: BODEN, uTon: LICHTTON, uWelt: WELTLICHT, uFarbe: { value: new THREE.Color(...d.kampf) }, uWahl: { value: new THREE.Vector3(...d.wahl) }, uStark: { value: d.korn } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, eigen);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vArW, vArN;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvArW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vArN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);\n#else\nvArW = (modelMatrix * vec4(transformed, 1.0)).xyz; vArN = mat3(modelMatrix) * objectNormal;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vArW, vArN; uniform sampler2D uKorn; uniform vec2 uMitte; uniform float uKampf, uZeit, uStark; uniform vec3 uFarbe, uWahl, uWelle;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 an = abs(vArN); vec2 ku = ${boden ? 'vArW.xz' : 'an.y > an.x && an.y > an.z ? vArW.xz : an.x > an.z ? vArW.zy : vArW.xy'}; diffuseColor.rgb *= 1.0 + (texture2D(uKorn, ku * 0.71).g - 0.5) * uStark * 2.0 + (texture2D(uKorn, ku * 0.173).g - 0.5) * uStark; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float ab = distance(vArW.xz, uMitte), w = 0.5 + 0.5 * sin(ab * 0.55 - uZeit * mix(1.1, 3.4, uKampf)); w *= w; w *= w;
          float front = min(ab / ${d.R.toFixed(1)}, 1.25) * 0.55, kl = smoothstep(front, front + 0.28, uKampf), verlosch = 4.0 * kl * (1.0 - kl);   // Farbwechsel läuft als Ring von der Mitte nach außen; dazwischen verlöschen die Runen, statt sich zu Beige zu mischen
          float puls = 0.52 + 0.16 * sin(uZeit * 1.3 + ab * 0.2) + w * mix(0.45, 0.9, uKampf);
          float hell = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)), an = smoothstep(${d.schwelle || '0.35, 0.8'}, dot(totalEmissiveRadiance / max(hell, 1e-4), uWahl)) * smoothstep(0.012, 0.07, hell);${d.satt ? ` diffuseColor.rgb *= 1.0 - 0.85 * smoothstep(0.05, 0.5, hell); totalEmissiveRadiance *= mix(vec3(1.0), totalEmissiveRadiance / max(hell, 1e-4), ${d.satt.toFixed(2)});` : ''} diffuseColor.rgb = mix(diffuseColor.rgb, uFarbe * (0.08 + 0.75 * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), an * kl * 0.9); totalEmissiveRadiance = mix(totalEmissiveRadiance, uFarbe * hell * 1.15, an * kl) * mix(1.0, puls * (1.0 - 0.88 * verlosch), an);${d.facette ? `
          vec3 fv = normalize(vViewPosition), fw = inverseTransformDirection(normal, viewMatrix); float fr = 1.0 - abs(dot(normal, fv)), fl = 0.5 + 0.5 * dot(fw, vec3(0.36, 0.80, 0.48)), gl = pow(max(dot(normal, normalize(fv + vec3(0.25, 0.75, 0.35))), 0.0), 60.0);
          float fm = smoothstep(0.05, 0.35, hell); totalEmissiveRadiance *= mix(1.0, 0.32 + 0.66 * fl * fl + 0.55 * fr * fr, fm); totalEmissiveRadiance += (0.25 + totalEmissiveRadiance) * gl * 0.9 * fm;` : ''}
          float wd = (ab - uWelle.x) / max(uWelle.z, 0.1), wk = uWelle.y * (exp(-wd * wd) + (wd < 0.0 ? 0.35 * exp(wd * 0.45) : 0.0)); totalEmissiveRadiance += (totalEmissiveRadiance * 0.7 + vec3(1.0, 0.46, 0.10) * smoothstep(0.02, 0.3, hell) * 0.75 + diffuseColor.rgb * vec3(0.45, 0.15, 0.03)) * wk; }`);
    if (d.licht) s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uBoden, uWelt; uniform vec3 uTon;${d.licht}\nvoid main() {`).replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= 0.12; reflectedLight.directDiffuse *= uWelt; reflectedLight.indirectDiffuse += diffuseColor.rgb * uTon * arenalicht(vArW - vec3(uMitte.x, uBoden, uMitte.y), inverseTransformDirection(normal, viewMatrix), uKampf, uZeit);`);
  };
  m.customProgramCacheKey = () => 'arena' + (boden ? 'b' : 't') + (d.licht ? d.r0 : ''); m.needsUpdate = true; return m;
}

export async function ladeArena(nr, loadKit, leicht) {
  if (AR[nr]) return true; const u = `assets/arena/a${nr}${leicht ? '_mobil' : ''}`, d = DATEN[nr];
  try { await loadKit(u + '.glb'); } catch (e) { console.warn('Arena-Kit fehlt:', u, e); return false; }
  for (const k of d.extra || []) await loadKit(u.replace(/a\d/, '$&_' + k) + '.glb').catch(e => console.warn('Zusatzstück der Arena fehlt:', nr, k, e));   // einzelne Bausteine mit eigenem Bild
  if (d.figuren) await loadKit(u.replace(/a\d/, '$&_figuren') + '.glb').catch(e => console.warn('Statuen der Arena fehlen:', nr, e));   // tools/arena/figuren<N>.py: eigenes Bild; „<Baustein>Figur“ steht am Platz des Bausteins
  const [f, r, g] = await Promise.all(['farbe', 'relief', 'glut'].map(k => bild(`assets/arena/boden${nr}_${k}${leicht && k !== 'farbe' ? '_mobil' : ''}.webp`))); for (const t of [f, g]) if (t) t.colorSpace = THREE.SRGBColorSpace; for (const t of [f, r, g]) if (t) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = leicht ? 4 : 8; }
  const stoffe = new Set(), P = `AR${nr}_`; for (const [n, e] of Object.entries(lib)) if (n.startsWith(P)) for (const p of e.parts) stoffe.add(p.mat); for (const m of stoffe) runenstoff(m, d, false);
  await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen der Arena fehlen, alles bleibt fein:', nr, e));
  for (const k of d.extra || []) await fernstufen(`assets/arena/a${nr}_${k}_fern.bin`).catch(e => console.warn('Fernstufen des Zusatzstücks fehlen:', nr, k, e));
  if (d.figuren) await fernstufen(u.replace(/a\d/, '$&_figuren') + '_fern.bin').catch(e => console.warn('Fernstufen der Statuen fehlen:', nr, e));
  await rueckseiten(`assets/arena/a${nr}_rueck.bin`).catch(e => console.warn('Rückseiten der Arena fehlen:', nr, e));
  if (leicht && d.horizont) await horizont(`assets/arena/a${nr}_horizont.bin`).catch(e => console.warn('Horizontstufe der Arena fehlt:', nr, e));   // offenes Gelände: die Arena steht oft weit hinten im Bild
  const m = new THREE.MeshLambertMaterial({ map: f, normalMap: r, emissiveMap: g }); m.normalScale.set(1.25, 1.25); m.name = `AR${nr}_Boden`; AR[nr] = { boden: runenstoff(m, d, true), stoffe, leicht }; return true;
}

// Bausteine der Arena im Freien: dieselben Netze mit gewöhnlichem Tageslicht statt des Hallenlichts. lib bekommt <vor><Name> neben AR<nr>_<Name>
export function aussenstoffe(nr, vor) {
  if (!AR[nr]) return false; const P = `AR${nr}_`, d = { ...DATEN[nr], licht: null }, je = new Map(), stoff = (m) => { let q = je.get(m); if (!q) { q = m.clone(); q.name = m.name.replace(P, vor); je.set(m, runenstoff(q, d, false)); } return q; };
  for (const [n, e] of Object.entries(lib)) if (n.startsWith(P) && !lib[vor + n.slice(P.length)]) lib[vor + n.slice(P.length)] = { ...e, parts: e.parts.map(p => ({ ...p, mat: AR[nr].stoffe.has(p.mat) ? stoff(p.mat) : p.mat })) };
  return true;
}

// Ritternische (Ebene 2): Zwischen Rückwand und Bogen klaffte ringsum ein Spalt, durch den der helle Himmel schien. Dieser Rand schließt ihn
const NISCHE = new THREE.MeshLambertMaterial({ color: 0x2a3454 }); NISCHE.name = 'AR2_Nischenrand'; let RAND = null;
const nischenrand = () => { if (RAND) return RAND; const bogen = (F, w) => { F.moveTo(-w, 0.98); F.lineTo(-w, 4.1); F.absarc(0, 4.1, w, Math.PI, 0, true); F.lineTo(w, 0.98); F.closePath(); return F; }, F = bogen(new THREE.Shape(), 2.45); F.holes.push(bogen(new THREE.Path(), 1.66)); RAND = new THREE.ShapeGeometry(F, 14).translate(0, 0, -0.035); RAND.userData.shared = true; return RAND; };

// Bodennetz: n Sektoren (abwechselnd gespiegelt) aus dem linken Halbbild, die Mitte aus dem Viertel rechts oben
function bodennetz(d, ohneMitte = false) {
  const { R, r0, n } = d, P = [], N = [], U = [], I = [], al = Math.PI * 2 / n, W = Math.max(2, Math.round(24 * 2 / n)), radien = [r0]; { let r = r0; while (r < R - 0.01) { r = Math.min(R, r + Math.max(0.9, r * 0.22)); if (R - r < 0.6) r = R; radien.push(r); } }
  const pu = 1 / 2048, ecke = (x, z, u, v) => { P.push(x, 0, z); N.push(0, 1, 0); U.push(u, v); return P.length / 3 - 1; };
  for (let k = 0; k < n; k++) { const o = P.length / 3, B = radien.length; for (let i = 0; i <= W; i++) for (const r of radien) { const a = (k + i / W) * al, u = k % 2 ? 1 - i / W : i / W; ecke(Math.cos(a) * r, -Math.sin(a) * r, pu + u * (0.5 - 2 * pu), pu + (r - r0) / (R - r0) * (1 - 2 * pu)); }
    for (let i = 0; i < W; i++) for (let j = 0; j < B - 1; j++) { const a = o + i * B + j, b = a + B; I.push(a, a + 1, b + 1, a, b + 1, b); } }
  if (!ohneMitte) { const m = ecke(0, 0, 0.75, 0.75), E = n * W, q = (0.25 - pu) / r0, erst = P.length / 3; for (let i = 0; i < E; i++) { const a = i / E * Math.PI * 2, x = Math.cos(a) * r0, y = Math.sin(a) * r0; ecke(x, -y, 0.75 + x * q, 0.75 + y * q); } for (let i = 0; i < E; i++) I.push(m, erst + i, erst + (i + 1) % E); }
  { let o = P.length / 3; const S = 72; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, u = pu + (0.5 - 2 * pu) * Math.abs((i / S * n) % 2 - 1); for (const [r, y] of [[R, 0], [R + 0.06, -0.14]]) { P.push(Math.cos(a) * r, y, -Math.sin(a) * r); N.push(Math.cos(a) * 0.7, 0.7, -Math.sin(a) * 0.7); U.push(u, 0.997); } } for (let i = 0; i < S; i++) { const a = o + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// Mitte des Bodens als Platten (drei Ringe), die einzeln abstürzen können: [{ geo, piv, spaet }], Ursprung jeder Platte in ihrer Mitte
function scherben(d) {
  const L = [], q = (0.25 - 1 / 2048) / d.r0, dick = 0.34, zu = (() => { let s = 4711; return () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296); })(), S = 4;
  for (const [r0, r1, n] of [[0, 1.55, 3], [1.55, 3.15, 7], [3.15, d.r0, 12]]) { const w = Array.from({ length: n }, (_, i) => (i + 0.32 * zu()) / n * Math.PI * 2 + r1);
    for (let i = 0; i < n; i++) {
      const a0 = w[i], a1 = i + 1 < n ? w[i + 1] : w[0] + Math.PI * 2, R = []; for (let k = 0; k <= S; k++) { const a = a0 + (a1 - a0) * k / S; R.push([Math.cos(a) * r1, Math.sin(a) * r1]); } if (r0) for (let k = S; k >= 0; k--) { const a = a0 + (a1 - a0) * k / S; R.push([Math.cos(a) * r0, Math.sin(a) * r0]); } else R.push([0, 0]);
      const am = (a0 + a1) / 2, rm = r0 ? (r0 + r1) / 2 : r1 * 0.55, px = Math.cos(am) * rm, py = Math.sin(am) * rm, P = [], N = [], U = [], I = [], pu = (x, y, h, nx, ny, nz) => { P.push(x - px, h, py - y); N.push(nx, ny, nz); U.push(0.75 + x * q, 0.75 + y * q); return P.length / 3 - 1; }, m = R.length;
      for (const oben of [1, 0]) { const o = P.length / 3; for (const [x, y] of R) pu(oben ? x : px + (x - px) * 0.86, oben ? y : py + (y - py) * 0.86, oben ? 0 : -dick, 0, oben ? 1 : -1, 0); const dr = (a, b, c) => oben ? I.push(o + a, o + b, o + c) : I.push(o + a, o + c, o + b); if (r0) for (let k = 0; k < S; k++) { dr(k, k + 1, m - 2 - k); dr(k, m - 2 - k, m - 1 - k); } else for (let k = 0; k < S; k++) dr(m - 1, k, k + 1); }
      for (let k = 0; k < m; k++) { const [x, y] = R[k], [u, v] = R[(k + 1) % m], l = Math.hypot(u - x, v - y) || 1, nx = (v - y) / l, nz = (u - x) / l, f = (a, b) => [px + (a - px) * 0.86, py + (b - py) * 0.86], [x2, y2] = f(x, y), [u2, v2] = f(u, v), o = pu(x, y, 0, nx, 0, nz); pu(u, v, 0, nx, 0, nz); pu(u2, v2, -dick, nx, 0, nz); pu(x2, y2, -dick, nx, 0, nz); I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); L.push({ geo: g, piv: [px, -py], spaet: 0.05 + zu() * 0.55 + r0 * 0.05, kanten: R.slice(0, -1).map((e, k) => [[e[0], -e[1]], [R[k + 1][0], -R[k + 1][1]]]) });
    } }
  return L;
}
// weiche Standschatten unter Säulen, Stelen, Schalen: ein Netz
function standschatten(l, hoch) {
  const P = [], A = [], I = [], E = 14; for (const q of l) { const o = P.length / 3; P.push(q.x, hoch(q) + 0.012, q.z); A.push(q.k ?? 0.62); for (const [f, a] of [[0.55, q.k ?? 0.62], [1, 0]]) for (let i = 0; i < E; i++) { const w = i / E * Math.PI * 2; P.push(q.x + Math.cos(w) * q.r * f, hoch(q) + 0.012, q.z + Math.sin(w) * q.r * f); A.push(a); } for (let i = 0; i < E; i++) { const j = (i + 1) % E; I.push(o, o + 1 + j, o + 1 + i, o + 1 + i, o + 1 + j, o + 1 + E + j, o + 1 + i, o + 1 + E + j, o + 1 + E + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('kraft', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), fog: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute float kraft; varying float vK;\n#ifdef USE_FOG\nuniform float fogNear, fogFar;\n#endif\nvoid main(){ vK = kraft; vec4 q = modelViewMatrix * vec4(position, 1.0);\n#ifdef USE_FOG\nvK *= sqrt(1.0 - smoothstep(fogNear, fogFar, -q.z));\n#endif\ngl_Position = projectionMatrix * q; }', fragmentShader: 'varying float vK; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, vK * vK); }' })); m.name = 'standschatten'; m.renderOrder = -2; m.matrixAutoUpdate = false; return m;
}

// Arena in die Welt setzen. hoehe(x, z): Geländehöhe · grenzen: Entfernungen der gröberen Fassungen · hof: Kraft der Lichtkreise unter den Feuern
export function baueArena(L, group, { hoehe, grenzen, verdeckt, hof = 0.3, sicht = 1e9, laubstoff = null, zelle = 9, sturzbild = null } = {}) {
  const A = L.arenaBau; if (!A || !AR[A.nr]) return null; const d = DATEN[A.nr], g = new THREE.Group(), y0 = hoehe(A.x, A.z), hoch = (q) => y0 + 0.03 + (q.yb || 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), OBEN = new THREE.Vector3(0, 1, 0); g.name = 'arena'; group.add(g); MITTE.value.set(A.x, A.z); BODEN.value = y0 + 0.03;
  const lage = (q) => q.achsen ? new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.achsen[0]).multiplyScalar(q.sx || 1), new THREE.Vector3().crossVectors(new THREE.Vector3(...q.achsen[1]), new THREE.Vector3(...q.achsen[0])), new THREE.Vector3(...q.achsen[1])).setPosition(q.x, y0 + 0.03 + q.y, q.z) : new THREE.Matrix4().compose(new THREE.Vector3(q.x, y0 + 0.03 + (q.y || 0), q.z), Q.setFromAxisAngle(OBEN, q.rot || 0).clone(), new THREE.Vector3(q.sx || q.s || 1, q.sy || q.s || 1, q.s || 1));
  const B = new StaticBatch({ stufen: grenzen, cell: zelle, verdeckt }); for (const q of A.teile) if (lib[q.n]) { B.add(q.n, lage(q)); if (lib[q.n + 'Figur']) B.add(q.n + 'Figur', lage(q)); } else console.warn('Arena-Baustein fehlt:', q.n); if (A.nr === 2) for (const q of A.teile) if (q.n === 'AR2_Ritter') B.addGeo(nischenrand(), NISCHE, lage(q)); B.build(g);
  // Krone des Ahnenbaums; ab der zweiten Grenze (später als bei den Steinen, der Baum ist die Landmarke) das ferne Laub derselben Eiche
  if (A.laub?.length) { const W = new StaticBatch({ lod: ['near', 512], stufen: grenzen && [grenzen[0], grenzen[1] + 17, (grenzen[2] || 1e9) + 18], verdeckt }), c = new THREE.Vector3(); for (const q of A.laub) { const e = lib[q.n], fernlaub = lib[q.n.replace(/_mittel$/, '_fern')]?.parts.find(p => /Leaves|Laub/.test(p.mat.name))?.geo; if (!e) continue; for (const p of e.parts) if (/Leaves|Laub/.test(p.mat.name)) { p.geo.boundingBox || p.geo.computeBoundingBox(); p.geo.boundingBox.getCenter(c).multiplyScalar(-q.s); M.compose(new THREE.Vector3(q.x, y0 + q.y, q.z), Q.setFromAxisAngle(OBEN, q.rot || 0), new THREE.Vector3(q.s, q.s, q.s)).multiply(new THREE.Matrix4().makeTranslation(c.x / q.s, c.y / q.s, c.z / q.s)); W.addGeo(p.geo, p.mat, M, '', p.stufen || (fernlaub && [p.geo, fernlaub])); } } W.build(g); }
  const netz = (geo) => { const m = new THREE.Mesh(geo, AR[A.nr].boden); m.position.set(A.x, y0 + 0.03, A.z); m.rotation.y = A.rot || 0; m.receiveShadow = true; g.add(m); return m; }, boden = netz(bodennetz(d, !!A.loch)); boden.updateMatrix(); boden.matrixAutoUpdate = false; boden.name = 'arenaboden';
  // Mitte, die nach dem Sieg einbricht: steht als ein Netz da, beim Einsturz übernehmen die einzelnen Platten
  let platten = null, sturz = -1, beben = 0; if (A.loch) { const T = scherben(d), halter = netz(new THREE.BufferGeometry()), ganz = []; halter.visible = false; platten = { halter, L: T.map(q => { const m = new THREE.Mesh(q.geo, AR[A.nr].boden); m.position.set(q.piv[0], 0, q.piv[1]); m.name = 'arenaplatte'; halter.add(m); const h = q.geo.clone().translate(q.piv[0], 0, q.piv[1]); ganz.push(h); return { m, q, v: 0, w: [Math.sin(q.spaet * 91) * 1.6, Math.cos(q.spaet * 57) * 1.2] }; }) }; if (sturzbild) { platten.bild = sturzbild(halter, T, AR[A.nr].boden, d.r0); halter.visible = true; for (const l of platten.L) l.m.visible = false; } platten.ganz = netz(mergeGeometries(ganz)); platten.ganz.name = 'arenamitte'; platten.ganz.updateMatrix(); platten.ganz.matrixAutoUpdate = false; for (const h of ganz) h.dispose(); }
  if (A.schatten?.length) g.add(standschatten(A.schatten, hoch));
  let flammen = null; if (A.feuer?.length && feuerDa()) { flammen = feuerMesh(A.feuer.flatMap(f => feuer({ x: f.x, y: y0 + 0.03 + f.y, z: f.z, bx: f.b, h: f.h, ton: f.ton, funken: f.funken }))); flammen.name = 'arenafeuer'; g.add(flammen); }
  if (hof && A.feuer?.length) lichthoefe(g, A.feuer.map(f => ({ x: f.x, z: f.z, r: f.hof || 5, c: f.farbe || 0xff9a40, k: 1, feuer: 1 })), { hoehe: () => y0 + 0.03, kraft: hof });
  return { gruppe: g, boden, update(dt, t, cam) { KAMPF.value += (ziel - KAMPF.value) * Math.min(1, dt * 1.4); const w = Math.hypot(cam.x - A.x, cam.z - A.z); g.visible = w < sicht; if (flammen) flammen.visible = w < 95;
      if (beben > 0) { beben -= dt; const m = platten.ganz, k = Math.max(0, beben) > 0 ? 0.035 : 0; m.position.y = y0 + 0.03 - k * Math.abs(Math.sin(beben * 47)); m.rotation.x = k * 0.10 * Math.sin(beben * 39); m.rotation.z = k * 0.10 * Math.sin(beben * 53); m.updateMatrix(); }
      if (sturz >= 0) { sturz += dt; let da = false; for (const l of platten.L) { if (sturz < l.q.spaet) { da = true; continue; } if (l.m.position.y < -16) { l.m.visible = false; continue; } da = true; l.v -= 9.8 * dt; l.m.position.y += l.v * dt; l.m.rotation.x += l.w[0] * dt; l.m.rotation.z += l.w[1] * dt; } if (!da) { platten.halter.visible = false; sturz = -1; } } },
    beben(d) { if (platten) { beben = d; platten.bild?.beben(d); } }, bruchreif() { platten?.bild?.vor(); }, sturzlauf(dt, t, fx) { platten?.bild?.update(dt, t, fx); },
    einsturz() { if (!platten) return; beben = 0; platten.ganz.visible = false; platten.halter.visible = true; if (platten.bild) platten.bild.los(); else sturz = 0; },
    heil() { if (!platten) return; sturz = -1; beben = 0; platten.ganz.position.y = y0 + 0.03; platten.ganz.rotation.x = platten.ganz.rotation.z = 0; platten.ganz.updateMatrix(); platten.ganz.visible = true; if (platten.bild) { platten.bild.zu(); return; } platten.halter.visible = false; for (const l of platten.L) { l.v = 0; l.m.visible = true; l.m.position.set(l.q.piv[0], 0, l.q.piv[1]); l.m.rotation.set(0, 0, 0); } } };
}
