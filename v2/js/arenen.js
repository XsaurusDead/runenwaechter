// Kampfarenen der Bosse: je Ebene ein eigener Baukasten (tools/arena/a<N>.py, assets/arena/a<N>.glb) und ein gemalter Boden (tools/arena/boden.py).
// Alle Bausteine einer Arena teilen sich einen Stoff mit Farb-, Relief- und Glutbild: ein Zeichenaufruf. Die Glut (Runen, Adern, Kristalle, Laternen) atmet,
// Wellen laufen von der Mitte nach außen; im Bosskampf wechseln die Runen die Farbe und schlagen schneller. Der Grundriss kommt aus layoutN.js:
//   L.arenaBau = { nr, x, z, rot, R, teile: [{ n, x, z, rot, s, y }], feuer: [{ x, z, y, b, h }], laub: [{ x, y, z, s, n }], schatten: [{ x, z, r }] }
import * as THREE from 'three';
import { lib, StaticBatch, instantiate, weltbilder } from './assets.js';
import { bild } from './hd.js';
import { fernstufen } from './mondschloss.js';
import { RFT } from './rfmove.js';
import { feuer, feuerMesh, feuerDa } from './feuer.js';
import { lichthoefe } from './lichthof.js';

// Boden: R außen, r0 Mittelbild, n Sektoren; glut: Farbe im Kampf · wahl: welche Glut mitwechselt (Anteil der Farbkanäle) · korn: Stärke der Feinzeichnung
const DATEN = {
  1: { r0: 4.7, R: 18.7, n: 12, kampf: [1.0, 0.34, 0.06], wahl: [-1.6, 1.6, 0], glut: 1.0, korn: 0.30 },
  2: { r0: 6.0, R: 22.6, n: 12, kampf: [0.78, 0.22, 1.0], wahl: [-1.8, 0.7, 0.9], glut: 1.0, korn: 0.20 },
  3: { r0: 5.6, R: 19.5, n: 16, kampf: [1.0, 0.07, 0.015], wahl: [-1.8, 0.8, 0.9], glut: 1.6, korn: 0.26 },
};
const AR = {}, KAMPF = { value: 0 }, MITTE = { value: new THREE.Vector2() }; let ziel = 0, KORN = null;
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
  m.emissive.set(0xffffff); m.emissiveIntensity = d.glut; m.userData.shared = true; m.userData.arena = true; const eigen = { uKampf: KAMPF, uMitte: MITTE, uZeit: RFT, uKorn: { value: kornbild() }, uFarbe: { value: new THREE.Color(...d.kampf) }, uWahl: { value: new THREE.Vector3(...d.wahl) }, uStark: { value: d.korn } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, eigen);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vArW, vArN;').replace('#include <project_vertex>', '#include <project_vertex>\nvArW = (modelMatrix * vec4(transformed, 1.0)).xyz; vArN = mat3(modelMatrix) * objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vArW, vArN; uniform sampler2D uKorn; uniform vec2 uMitte; uniform float uKampf, uZeit, uStark; uniform vec3 uFarbe, uWahl;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 an = abs(vArN); vec2 ku = ${boden ? 'vArW.xz' : 'an.y > an.x && an.y > an.z ? vArW.xz : an.x > an.z ? vArW.zy : vArW.xy'}; diffuseColor.rgb *= 1.0 + (texture2D(uKorn, ku * 0.71).g - 0.5) * uStark * 2.0 + (texture2D(uKorn, ku * 0.173).g - 0.5) * uStark; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float ab = distance(vArW.xz, uMitte), w = 0.5 + 0.5 * sin(ab * 0.55 - uZeit * mix(1.1, 3.4, uKampf)); w *= w; w *= w; float puls = 0.52 + 0.16 * sin(uZeit * 1.3 + ab * 0.2) + w * mix(0.45, 0.9, uKampf);
          float hell = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)), an = smoothstep(0.35, 0.8, dot(totalEmissiveRadiance / max(hell, 1e-4), uWahl)) * smoothstep(0.004, 0.03, hell); diffuseColor.rgb = mix(diffuseColor.rgb, uFarbe * (0.08 + 0.75 * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), an * uKampf * 0.9); totalEmissiveRadiance = mix(totalEmissiveRadiance, uFarbe * hell * 1.15, an * uKampf) * mix(1.0, puls, an); }`);
  };
  m.customProgramCacheKey = () => 'arena' + (boden ? 'b' : 't'); m.needsUpdate = true; return m;
}

export async function ladeArena(nr, loadKit, leicht) {
  if (AR[nr]) return true; const u = `assets/arena/a${nr}${leicht ? '_mobil' : ''}`, d = DATEN[nr];
  try { await loadKit(u + '.glb'); } catch (e) { console.warn('Arena-Kit fehlt:', u, e); return false; }
  const [f, r, g] = await Promise.all(['farbe', 'relief', 'glut'].map(k => bild(`assets/arena/boden${nr}_${k}${leicht && k !== 'farbe' ? '_mobil' : ''}.webp`))); for (const t of [f, g]) if (t) t.colorSpace = THREE.SRGBColorSpace; for (const t of [f, r, g]) if (t) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = leicht ? 4 : 8; }
  const stoffe = new Set(), P = `AR${nr}_`; for (const [n, e] of Object.entries(lib)) if (n.startsWith(P)) for (const p of e.parts) stoffe.add(p.mat); for (const m of stoffe) runenstoff(m, d, false);
  await fernstufen(`assets/arena/a${nr}_fern.bin`).catch(e => console.warn('Fernstufen der Arena fehlen, alles bleibt fein:', nr, e));
  const m = new THREE.MeshLambertMaterial({ map: f, normalMap: r, emissiveMap: g }); m.normalScale.set(1.25, 1.25); m.name = `AR${nr}_Boden`; AR[nr] = { boden: runenstoff(m, d, true), stoffe, leicht }; return true;
}

// Bodennetz: n Sektoren (abwechselnd gespiegelt) aus dem linken Halbbild, die Mitte aus dem Viertel rechts oben
function bodennetz(d) {
  const { R, r0, n } = d, P = [], N = [], U = [], I = [], al = Math.PI * 2 / n, W = Math.max(2, Math.round(24 * 2 / n)), radien = [r0]; { let r = r0; while (r < R - 0.01) { r = Math.min(R, r + Math.max(0.9, r * 0.22)); if (R - r < 0.6) r = R; radien.push(r); } }
  const pu = 1 / 2048, ecke = (x, z, u, v) => { P.push(x, 0, z); N.push(0, 1, 0); U.push(u, v); return P.length / 3 - 1; };
  for (let k = 0; k < n; k++) { const o = P.length / 3, B = radien.length; for (let i = 0; i <= W; i++) for (const r of radien) { const a = (k + i / W) * al, u = k % 2 ? 1 - i / W : i / W; ecke(Math.cos(a) * r, -Math.sin(a) * r, pu + u * (0.5 - 2 * pu), pu + (r - r0) / (R - r0) * (1 - 2 * pu)); }
    for (let i = 0; i < W; i++) for (let j = 0; j < B - 1; j++) { const a = o + i * B + j, b = a + B; I.push(a, a + 1, b + 1, a, b + 1, b); } }
  const m = ecke(0, 0, 0.75, 0.75), E = n * W, q = (0.25 - pu) / r0, erst = P.length / 3; for (let i = 0; i < E; i++) { const a = i / E * Math.PI * 2, x = Math.cos(a) * r0, y = Math.sin(a) * r0; ecke(x, -y, 0.75 + x * q, 0.75 + y * q); } for (let i = 0; i < E; i++) I.push(m, erst + i, erst + (i + 1) % E);
  { let o = P.length / 3; const S = 72; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, u = pu + (0.5 - 2 * pu) * Math.abs((i / S * n) % 2 - 1); for (const [r, y] of [[R, 0], [R + 0.06, -0.14]]) { P.push(Math.cos(a) * r, y, -Math.sin(a) * r); N.push(Math.cos(a) * 0.7, 0.7, -Math.sin(a) * 0.7); U.push(u, 0.997); } } for (let i = 0; i < S; i++) { const a = o + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// weiche Standschatten unter Säulen, Stelen, Schalen: ein Netz
function standschatten(l, hoch) {
  const P = [], A = [], I = [], E = 14; for (const q of l) { const o = P.length / 3; P.push(q.x, hoch(q) + 0.012, q.z); A.push(q.k ?? 0.62); for (const [f, a] of [[0.55, q.k ?? 0.62], [1, 0]]) for (let i = 0; i < E; i++) { const w = i / E * Math.PI * 2; P.push(q.x + Math.cos(w) * q.r * f, hoch(q) + 0.012, q.z + Math.sin(w) * q.r * f); A.push(a); } for (let i = 0; i < E; i++) { const j = (i + 1) % E; I.push(o, o + 1 + j, o + 1 + i, o + 1 + i, o + 1 + j, o + 1 + E + j, o + 1 + i, o + 1 + E + j, o + 1 + E + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('kraft', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute float kraft; varying float vK; void main(){ vK = kraft; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vK; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, vK * vK); }' })); m.name = 'standschatten'; m.renderOrder = -2; m.matrixAutoUpdate = false; return m;
}

// Arena in die Welt setzen. hoehe(x, z): Geländehöhe · grenzen: Entfernungen der gröberen Fassungen · hof: Kraft der Lichtkreise unter den Feuern
export function baueArena(L, group, { hoehe, grenzen, verdeckt, hof = 0.3, sicht = 1e9, laubstoff = null } = {}) {
  const A = L.arenaBau; if (!A || !AR[A.nr]) return null; const d = DATEN[A.nr], g = new THREE.Group(), y0 = hoehe(A.x, A.z), hoch = (q) => y0 + 0.03 + (q.yb || 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), OBEN = new THREE.Vector3(0, 1, 0); g.name = 'arena'; group.add(g); MITTE.value.set(A.x, A.z);
  const lage = (q) => new THREE.Matrix4().compose(new THREE.Vector3(q.x, y0 + 0.03 + (q.y || 0), q.z), Q.setFromAxisAngle(OBEN, q.rot || 0).clone(), new THREE.Vector3(q.sx || q.s || 1, q.sy || q.s || 1, q.s || 1));
  const B = new StaticBatch({ stufen: grenzen, cell: 9, verdeckt }); for (const q of A.teile) if (lib[q.n]) B.add(q.n, lage(q)); else console.warn('Arena-Baustein fehlt:', q.n); B.build(g);
  if (A.laub?.length) { const W = new StaticBatch({ lod: ['near', 512], stufen: grenzen, verdeckt }), c = new THREE.Vector3(); for (const q of A.laub) { const e = lib[q.n]; if (!e) continue; for (const p of e.parts) if (/Leaves|Laub/.test(p.mat.name)) { p.geo.boundingBox || p.geo.computeBoundingBox(); p.geo.boundingBox.getCenter(c).multiplyScalar(-q.s); M.compose(new THREE.Vector3(q.x, y0 + q.y, q.z), Q.setFromAxisAngle(OBEN, q.rot || 0), new THREE.Vector3(q.s, q.s, q.s)).multiply(new THREE.Matrix4().makeTranslation(c.x / q.s, c.y / q.s, c.z / q.s)); W.addGeo(p.geo, p.mat, M, '', p.stufen); } } W.build(g); }
  const boden = new THREE.Mesh(bodennetz(d), AR[A.nr].boden); boden.position.set(A.x, y0 + 0.03, A.z); boden.rotation.y = A.rot || 0; boden.updateMatrix(); boden.matrixAutoUpdate = false; boden.name = 'arenaboden'; boden.receiveShadow = true; g.add(boden);
  if (A.schatten?.length) g.add(standschatten(A.schatten, hoch));
  let flammen = null; if (A.feuer?.length && feuerDa()) { flammen = feuerMesh(A.feuer.flatMap(f => feuer({ x: f.x, y: y0 + 0.03 + f.y, z: f.z, bx: f.b, h: f.h, ton: f.ton, funken: f.funken }))); flammen.name = 'arenafeuer'; g.add(flammen); }
  if (hof && A.feuer?.length) lichthoefe(g, A.feuer.map(f => ({ x: f.x, z: f.z, r: f.hof || 5, c: f.farbe || 0xff9a40, k: 1, feuer: 1 })), { hoehe: () => y0 + 0.03, kraft: hof });
  return { gruppe: g, boden, update(dt, t, cam) { KAMPF.value += (ziel - KAMPF.value) * Math.min(1, dt * 1.4); const w = Math.hypot(cam.x - A.x, cam.z - A.z); g.visible = w < sicht; if (flammen) flammen.visible = w < 95; } };
}
