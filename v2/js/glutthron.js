// Glutthron: der Höllenschlund (Ebene 5) hochaufgelöst. Kits glutthron.glb und glutthron_mobil.glb (Bausteine GT_<Name>), dazu assets/glutthron/ mit
// Kreaturen, Bodenbildern und dem Lavafeld. baueGlutthron(L, scene, Q) stellt dieselbe Halle wie buildWorld5 auf: Flächen, Kollision und alle Plätze kommen
// unverändert aus layout5.js, die Schnittstelle der Welt ist gleich. Fehlt das Kit, baut level5.js die bisherige Welt.
//   Licht: eine Lichtkarte (Fackeln, Becken, Lavafälle, Portal) über die ganze Ebene, dazu Glut von unten; Vulkanglas, Eisen und Gold spiegeln den Lavasee.
//   Lava:  Schollenfeld (GT_Lavafeld) in zwei versetzten Strömungsphasen; See, Becken, Fälle, Blasen und Spritzer bewegen sich im Shader.
import { Wetter } from './wetter.js';
import { hatHimmel, istLeicht } from './himmel.js';
import { nimmLuft } from './luft.js';
import * as THREE from 'three';
import { still } from './scenegraph.js';
import { lib, FOLIAGE, FROST, StaticBatch, disposeGroup } from './assets.js';
import { kitHD, ladeHD, zusatzHD, tauscheHD, fuerEbene, bild, lage } from './hd.js';
import { RFT } from './rfmove.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { LAVA_Y, PLAT_R, WALL_R } from './layout5.js';
import { sichtfeld } from './erzherz.js';
import { baueArena, arenaDa, LICHTTON, WELTLICHT } from './arenen.js';
import { baueStadt5, festungDa } from './stadt5.js';
import { portalauftritt, aufstieg } from './tore.js';
import { lavaausbruch } from './ausbruch.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const GT = { boden: null, relief: null, fels: null, feld: null, get an() { return kitHD('GT').an; }, get da() { return kitHD('GT').geladen; }, get leicht() { return kitHD('GT').leicht; } };
const U = { t: RFT, heat: { value: 1 }, licht: { value: null }, richt: { value: null }, feld: { value: null }, fels: { value: null } };
// Umschaltgrenzen in Metern: Kleinteile und Ränder, große Bauten, Hallenwand
const GRENZEN = () => GT.leicht ? { fest: [5, 13, 25, 64], gross: [11, 25, 42, 80], wand: [9, 34, 60, 90] } : { fest: [7.5, 21], gross: [18, 48], wand: [12, 52] };

export async function ladeGlutthron(loadKit, leicht) {
  if (!await ladeHD(loadKit, 'glutthron', 'GT', leicht) || GT.feld) return;
  await zusatzHD(loadKit, 'glutthron' + (leicht ? '_mobil_plus' : '_plus'), 'GT').catch(e => console.warn('Zusatz fehlt:', e));   // Bausteine mit mehr Schmuck und Form: Quest aus dem PC-Kit, PC aus den vollen Einzelmodellen (tools/assets/voll_kit.mjs, kit_schonend.mjs)
  await Promise.all([['boden', 'Boden'], ['fels', 'Fels'], ['feld', 'Lavafeld'], ['relief', leicht ? 'Boden_Relief' : 'Boden_Relief_fein']].map(([k, n]) => bild(`assets/glutthron/GT_${n}.jpg`).then(t => { if (t && (k === 'boden' || k === 'fels')) t.colorSpace = THREE.SRGBColorSpace; GT[k] = t; })));
  U.feld.value = GT.feld; U.fels.value = GT.fels;
}
// Stoffe, die ein Baustein nur in der Ferne (oder nah nur als bewegtes Teil) hat: hd.js ordnet die Fernfassungen je Stoff zu und ließe sie sonst weg.
// Ein Dreieck ohne Fläche hält ihnen nah den Platz frei. Einmal, bevor tauscheHD die Stufen zuordnet
const leer = (geo) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(a.itemSize * 3), a.itemSize, a.normalized)); g.setIndex([0, 1, 2]); g.userData.shared = true; return g; };
function ergaenze() {
  if (GT.ergaenzt || !kitHD('GT').geladen) return; GT.ergaenzt = true;
  for (const n of ['FallMaul', 'Falllippe']) for (const x of ['', '_mittel', '_fern']) { const e = lib['GT_' + n + x]; if (e) e.parts = e.parts.filter(p => !/Lava/.test(p.mat.name)); }   // die stehenden Lavazungen ersetzt der fließende Strom in faelle()
  for (const n of Object.keys(lib)) {
    if (!n.startsWith('GT_') || /_(mittel|fern)$/.test(n)) continue; const e = lib[n], da = new Set(e.parts.map(p => p.mat));
    for (const x of ['_mittel', '_fern']) for (const p of lib[n + x]?.parts || []) if (!da.has(p.mat)) { da.add(p.mat); e.parts.push({ ...p, geo: leer(p.geo) }); }
  }
}
// Truhe und Beute gelten nur in dieser Ebene
export function tauscheGlutthron() {
  ergaenze();
  if (!tauscheHD('GT', (kurz) => /^(Truhe_Korpus|Truhe_Deckel|Trank|Trank_Korken|Zauberrolle|KeyGold|Muenze)$/.test(kurz) ? kurz : null)) return;
  const M = new Set(); for (const n in lib) if (n.startsWith('GT_')) for (const p of lib[n].parts) { M.add(p.mat); if (p.still) M.add(p.still); }
  for (const m of M) stoff(m);
}
fuerEbene(5, tauscheGlutthron);

// ================================================================ Licht und Spiegelung
// Lichtkarten: 256 × 256 Punkte über x −94…94, z −94…150. Erste: rgb = Farbe, a = Höhe der Lichtquelle; zweite: rg = Weg zur Lichtquelle in Metern (±9)
const KX = -94, KZ = -94, KW = 188, KH = 244;
function lichtkarte(quellen) {
  const N = 256, D = new Uint8Array(N * N * 4), E = new Uint8Array(N * N * 4), F = new Float32Array(N * N * 7);
  for (const { x, y, z, r, c } of quellen) {
    const i0 = Math.max(0, Math.floor((x - r - KX) / KW * N)), i1 = Math.min(N - 1, Math.ceil((x + r - KX) / KW * N)), j0 = Math.max(0, Math.floor((z - r - KZ) / KH * N)), j1 = Math.min(N - 1, Math.ceil((z + r - KZ) / KH * N));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = KX + (i + 0.5) / N * KW - x, dz = KZ + (j + 0.5) / N * KH - z, q = Math.max(0, 1 - Math.hypot(dx, dz) / r), k = q * q * (0.45 + 0.55 * q); if (!k) continue; const o = (j * N + i) * 7, w = k * (c[0] + c[1] + c[2]); F[o] += c[0] * k; F[o + 1] += c[1] * k; F[o + 2] += c[2] * k; F[o + 3] += w; F[o + 4] += w * y; F[o + 5] -= w * dx; F[o + 6] -= w * dz; }
  }
  for (let i = 0; i < N * N; i++) { const o = i * 7, w = F[o + 3]; for (let k = 0; k < 3; k++) D[i * 4 + k] = 255 * Math.sqrt(Math.min(1, F[o + k] / 2)); D[i * 4 + 3] = w ? 255 * Math.min(1, Math.max(0, (F[o + 4] / w + 4) / 36)) : 34; for (let k = 0; k < 2; k++) E[i * 4 + k] = 127.5 + 127.5 * Math.max(-1, Math.min(1, w ? F[o + 5 + k] / w / 9 : 0)); }
  return [D, E].map(a => { const t = new THREE.DataTexture(a, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
}
const KOPF = `varying vec3 vGW; uniform sampler2D uLicht, uRicht, uFeld, uFels; uniform float uGt, uHeiss;
  vec3 gtLicht(vec3 w, vec3 n){ vec2 kq = vec2((w.x - ${KX}.0) / ${KW}.0, (w.z - ${KZ}.0) / ${KH}.0); vec4 L = texture2D(uLicht, kq); vec2 R = (texture2D(uRicht, kq).xy * 2.0 - 1.0) * 9.0; vec3 c = L.rgb * L.rgb * 2.0; float hy = L.a * 36.0 - 4.0;
    float fl = 0.93 + 0.05 * sin(uGt * 9.0 + w.x * 0.7) + 0.04 * sin(uGt * 23.0 + w.z), nd = dot(n, normalize(vec3(R.x, clamp(hy - w.y, -3.0, 3.0) + 0.35, R.y) + n * 0.4)); c *= exp(-abs(w.y - hy) * mix(0.22, 0.085, smoothstep(80.0, 70.0, w.z))) * fl * (0.16 + 1.25 * max(nd, 0.0) + 0.10 * (1.0 + nd));
    float tief = exp(-max(w.y + 2.6, 0.0) * 0.21) * smoothstep(92.0, 80.0, w.z); float g = (max(-n.y, 0.0) * 1.15 + (1.0 - abs(n.y)) * (0.34 + 0.24 * sin(atan(n.x, n.z) * 2.0 + 0.6)) + 0.04) * tief;
    float halle = smoothstep(82.0, 68.0, w.z), hoch = clamp((w.y + 3.0) / 50.0, 0.0, 1.0);
    vec3 fuell = mix(mix(vec3(0.62, 0.40, 0.34), vec3(1.70, 0.86, 0.48), halle) * mix(1.0, 0.50, hoch), mix(vec3(0.50, 0.46, 0.60), vec3(0.74, 0.66, 0.80), halle) * mix(1.0, 0.72, hoch), 0.5 + 0.5 * n.y);
    return fuell + c * 1.9 + vec3(1.0, 0.27, 0.05) * g * (1.9 + 0.25 * sin(uGt * 0.9 + w.x * 0.11 + w.z * 0.07)) * (0.55 + 0.45 * uHeiss); }
  vec3 gtUmgebung(vec3 r){ float n = 0.5 + 0.28 * sin(r.x * 2.3 + uGt * 0.31) * cos(r.z * 1.9 - uGt * 0.23) + 0.14 * sin(r.x * 4.1 - r.z * 3.3 + uGt * 0.47); vec3 lava = mix(vec3(1.30, 0.44, 0.10), vec3(0.36, 0.06, 0.018), n); vec3 oben = vec3(0.085, 0.036, 0.034) + vec3(0.10, 0.03, 0.015) * (0.5 + 0.4 * sin(r.x * 3.1 + 1.0) * sin(r.z * 2.7));
    return mix(lava, oben, smoothstep(-0.30, 0.16, r.y)) + vec3(1.5, 0.55, 0.14) * pow(max(0.0, 1.0 - abs(r.y - 0.05) * 1.7), 14.0); }`;
const ATLAS = `#ifdef USE_MAP
  { vec4 tx = texture2D(map, vMapUv); vec3 fn = abs(normalize(cross(dFdx(vGW), dFdy(vGW)))); float weite = length(vViewPosition);
    if (vMapUv.y < 0.1245 && fn.y < 0.8) {
      vec2 q = fn.x > fn.z ? vGW.zy : vGW.xy; float korn = max(texture2D(uFels, q * 0.83 + 0.17).g / 0.066, 0.62), bruch = max(texture2D(uFels, q * vec2(0.34, 0.15)).g / 0.066, 0.42);
      float u = vMapUv.x * 1.6 / 0.74 + (korn - 1.0) * 0.018, i = floor(u), h1 = fract(sin(mod(i, 61.0) * 12.9898) * 43758.5453), h2 = fract(h1 * 17.31 + 0.37), ort = 0.22 + 0.56 * h1, d = (u - i - ort) * 0.74, b = 0.008 + weite * 0.0011;
      float h0 = fract(sin(mod(i - 1.0, 61.0) * 12.9898) * 43758.5453), trommel = d > 0.0 ? h1 : h0; float fuge = 1.0 - smoothstep(b, b * 2.4 + 0.006, abs(d)), kante = smoothstep(0.075, 0.018, -d) * step(d, 0.0) * smoothstep(0.75, 1.25, korn);
      tx.rgb = vec3(0.58) * mix(1.0, min(korn, 1.7), 0.60) * mix(1.0, min(bruch, 1.4), 0.50) * (0.70 + 0.60 * trommel) * (1.0 + 0.55 * kante) * (1.0 - 0.86 * fuge * (0.55 + 0.45 * h2)); }
    else if (vMapUv.y < 0.2180) tx.rgb = vec3(0.56, 0.55, 0.57) * mix(1.0, min(texture2D(uFels, vGW.xz * 0.71 + vGW.y * 0.1).g / 0.066, 1.6), 0.55);
    else if (vMapUv.y > 0.5150 && vMapUv.y < 0.5790) tx.rgb = mix(vec3(0.56), tx.rgb, 0.30);
    diffuseColor *= tx; }
  #endif`;
const fertig = new WeakSet();
export function stoff(m, art = null) {
  if (fertig.has(m) || m.userData.feuer) return m; fertig.add(m); const n = m.name, vor = m.onBeforeCompile, schluessel = m.customProgramCacheKey;
  art ||= /Lava/.test(n) ? 'lava' : /Gluehen|Flamme|Glut|Aqua|Lila|Gruen/.test(n) ? 'glut' : /Obsidian/.test(n) ? 'glas' : /Glanz/.test(n) ? 'metall' : 'fels';
  m.onBeforeCompile = (sh, r) => {
    if (vor && vor !== THREE.Material.prototype.onBeforeCompile) vor.call(m, sh, r);
    Object.assign(sh.uniforms, { uLicht: U.licht, uRicht: U.richt, uFeld: U.feld, uFels: U.fels, uGt: U.t, uHeiss: U.heat });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        vGW = (modelMatrix * q).xyz; }`);
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF + (art === 'lava' ? RAMPE : ''));
    if (art === 'lava') f = f.replace('#include <map_fragment>', '#ifdef USE_MAP\n  vec4 sampledDiffuseColor = texture2D(map, vMapUv + vec2(uGt * 0.011, 0.0)); diffuseColor *= sampledDiffuseColor;\n#endif')
      .replace('#include <opaque_fragment>', 'vec3 lc = diffuseColor.rgb; outgoingLight = (lc * lc * vec3(1.25, 0.66, 0.22) + lc * vec3(0.42, 0.24, 0.12) + vec3(0.16, 0.020, 0.004)) * (1.0 + 0.22 * sin(uGt * 1.7 + vGW.x * 1.3 + vGW.y * 0.9 + vGW.z)) * (0.6 + 0.4 * uHeiss);\n{ vec3 fn = abs(normalize(cross(dFdx(vGW), dFdy(vGW)))); if (fn.y < 0.55) { vec2 q = fn.x > fn.z ? vGW.zy : vGW.xy; vec3 W = texture2D(uFeld, q * 0.083 + vec2(0.37, uGt * 0.003)).rgb; q += (W.gb - 0.45) * 1.1; vec3 F = texture2D(uFeld, q * vec2(0.31, 0.21) + vec2(0.0, uGt * 0.006)).rgb, E = texture2D(uFeld, q * vec2(0.92, 0.55) + vec2(0.41, uGt * 0.011)).rgb; float heiss = smoothstep(0.22, 0.72, W.g + 0.12 * sin(uGt * 0.5 + q.x)), hz = max(1.0 - smoothstep(0.02, mix(0.20, 0.66, heiss), F.r + (E.g - 0.45) * 0.22), (1.0 - smoothstep(0.02, 0.30, E.r)) * 0.55 * heiss); outgoingLight = mix(outgoingLight, mix(vec3(0.10, 0.026, 0.014) * (0.5 + F.b), glutfarbe(0.10 + hz * 0.86) * (0.92 + 0.10 * sin(uGt * 1.3 + F.g * 14.0)), smoothstep(0.02, 0.26, hz)), smoothstep(0.55, 0.35, fn.y)); } }\n#include <opaque_fragment>');
    else if (art === 'glut') f = f.replace('#include <opaque_fragment>', `{ vec3 v = normalize(vViewPosition); float k = pow(1.0 - abs(dot(normal, v)), 1.4); vec3 c = diffuseColor.rgb; if (c.r > c.b * 1.05) c *= vec3(1.0, 0.80, 0.52); outgoingLight = mix(c * 1.12 + c * c * 0.25, c * c * 0.95, k) * (0.96 + 0.08 * sin(uGt * 2.1 + vGW.x + vGW.z)); }\n#include <opaque_fragment>`);
    else f = (art === 'metall' ? f.replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor *= vec4(mix(vec3(0.70), texture2D(map, vMapUv).rgb, 0.24), 1.0);\n#endif') : art === 'fels' && /Atlas/.test(n) ? f.replace('#include <map_fragment>', ATLAS) : f).replace('#include <lights_lambert_fragment>', `{ float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), bunt = smoothstep(0.12, 0.45, (hi - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / (hi + 1e-4)); diffuseColor.rgb *= mix(${art === 'fels' ? 'vec3(0.33, 0.40, 0.55)' : art === 'metall' ? 'vec3(0.34, 0.37, 0.46)' : 'vec3(0.30, 0.30, 0.34)'}, vec3(${art === 'glas' ? '0.45' : '1.0'}), bunt); }
#include <lights_lambert_fragment>`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 gn = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance += diffuseColor.rgb * gtLicht(vGW, gn);
        ${art === 'fels' ? '' : `vec3 b = normalize(vGW - cameraPosition), rn = inverseTransformDirection(normalize(mix(nonPerturbedNormal, normal, 0.16)), viewMatrix), sp = gtUmgebung(reflect(b, rn)); float fr = pow(1.0 - max(dot(rn, -b), 0.0), 4.0);
        totalEmissiveRadiance += sp * ${art === 'glas' ? '(vec3(0.17, 0.14, 0.22) + fr * 0.8)' : '(diffuseColor.rgb * 1.3 + 0.035 + fr * 0.30)'};`} }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'gt' + art + (/Atlas/.test(n) ? 'A' : '') + (schluessel ? schluessel.call(m) : ''); m.needsUpdate = true; return m;
}
// Fels ohne eigene Bildkoordinaten (Kuppel, Unterbauten): Bild nach Weltkoordinaten
function felsstoff(farbe, mass = 0.11) {
  const m = stoff(new THREE.MeshLambertMaterial({ color: farbe, side: THREE.DoubleSide }), 'fels'), vor = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { vor.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
    { vec3 a = abs(normalize(cross(dFdx(vGW), dFdy(vGW)))); vec2 q = a.x > a.y && a.x > a.z ? vGW.zy : a.y > a.z ? vGW.xz : vGW.xy; vec3 fels = texture2D(uFels, q * ${mass.toFixed(3)}).rgb; fels = mix(max(fels, vec3(0.034, 0.030, 0.031)), texture2D(uFels, q * ${(mass * 2.7).toFixed(3)} + 0.41).rgb, 0.28); diffuseColor.rgb *= fels * (0.55 + 0.9 * texture2D(uFels, q * ${(mass * 0.23).toFixed(3)} + 0.3).g / 0.25); }`); };
  m.customProgramCacheKey = () => 'gtwelt' + mass; return m;
}

// ================================================================ Lava
const RAMPE = `vec3 glutfarbe(float t){ t = clamp(t, 0.0, 1.0); return vec3(0.78, 0.055, 0.008) * smoothstep(0.0, 0.35, t) + vec3(0.42, 0.34, 0.03) * smoothstep(0.22, 0.72, t) + vec3(0.10, 0.42, 0.24) * smoothstep(0.66, 1.0, t); }`;
const seeStoff = (fog, fein) => new THREE.ShaderMaterial({
  uniforms: { t: U.t, heat: U.heat, uFeld: U.feld, uLicht: U.licht, fogc: { value: fog } },
  vertexShader: 'attribute float ufer; varying float vU; varying vec3 vW; varying float vD; uniform float t; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); w.y += (sin(w.x * 0.31 + t * 0.5) + sin(w.z * 0.27 - t * 0.42) + sin((w.x + w.z) * 0.19 + t * 0.3)) * 0.05 * (1.0 - ufer); vU = ufer; vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform float t, heat; uniform vec3 fogc; uniform sampler2D uFeld, uLicht; varying vec3 vW; varying float vD, vU; ${RAMPE}
    void main(){ vec2 p = vW.xz; vec4 L = texture2D(uLicht, vec2((p.x - ${KX}.0) / ${KW}.0, (p.y - ${KZ}.0) / ${KH}.0));
      vec2 rot = vec2(-p.y, p.x) / (length(p) + 14.0), fl = rot * 0.8 + vec2(sin(p.y * 0.07 + 1.0), cos(p.x * 0.06)) * 0.55; float g1 = fract(t * 0.045), g2 = fract(t * 0.045 + 0.5), w = abs(g1 * 2.0 - 1.0);
      float mass = mix(0.062, 0.17, vU); vec2 q1 = p * mass - fl * (g1 - 0.5) * 0.19, q2 = p * mass + vec2(0.37, 0.61) - fl * (g2 - 0.5) * 0.19;
      vec3 A = texture2D(uFeld, q1).rgb, B = texture2D(uFeld, q2).rgb, m = mix(A, B, smoothstep(0.25, 0.75, w)); float gross = texture2D(uFeld, p * 0.013 + vec2(t * 0.0022, t * 0.0016)).g;
      float h = clamp(smoothstep(0.22, 0.70, gross) * 0.85 + dot(L.rgb, vec3(0.5)) * 0.75 + vU * 0.62 + (heat - 1.0) * 0.5, 0.0, 1.35), br = mix(0.16, 0.92, h), hz = 1.0 - smoothstep(0.0, br, m.r);
      float puls = 0.88 + 0.12 * sin(t * 1.3 + m.g * 14.0); vec3 kruste = vec3(0.060, 0.026, 0.024) * (0.45 + 1.25 * m.b); 
      ${fein ? `vec2 e = vec2(0.006, 0.0); float dx = texture2D(uFeld, q1 + e.xy).b - A.b + (texture2D(uFeld, q1 + e.xy).r - A.r) * 0.8, dy = texture2D(uFeld, q1 + e.yx).b - A.b + (texture2D(uFeld, q1 + e.yx).r - A.r) * 0.8; vec3 n = normalize(vec3(-dx, 0.55, -dy)); vec3 v = normalize(cameraPosition - vW); kruste *= 0.55 + 1.5 * max(dot(n, normalize(vec3(0.4, 0.8, 0.45))), 0.0); kruste += vec3(0.55, 0.15, 0.04) * pow(max(dot(n, normalize(v + vec3(0.0, 0.35, -0.9))), 0.0), 24.0) * 0.5 + vec3(0.30, 0.06, 0.015) * pow(1.0 - max(v.y, 0.0), 5.0) * 0.35;` : ''}
      kruste += vec3(0.50, 0.045, 0.005) * exp(-max(m.r - br, 0.0) * 5.0) * (0.35 + 0.65 * h); vec3 col = mix(kruste, glutfarbe(hz * 1.12 + (h - 0.4) * 0.30) * puls * 1.18, smoothstep(0.0, 0.16, hz));
      col = mix(col, fogc * 1.5, smoothstep(55.0, 190.0, vD) * 0.62); gl_FragColor = vec4(col, 1.0); }` });
// Blasen: wölben sich, platzen, sinken zurück
function blasen(plaetze, r) {
  const g = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), n = plaetze.length, I = new THREE.InstancedBufferGeometry(); I.index = g.index; I.setAttribute('position', g.attributes.position); I.setAttribute('normal', g.attributes.normal);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 2); plaetze.forEach(([x, y, z, s], i) => { A.set([x, y, z, s], i * 4); B.set([r(), 2.2 + r() * 4.5], i * 2); }); I.setAttribute('ort', new THREE.InstancedBufferAttribute(A, 4)); I.setAttribute('takt', new THREE.InstancedBufferAttribute(B, 2)); I.instanceCount = n;
  const m = new THREE.Mesh(I, new THREE.ShaderMaterial({ uniforms: { t: U.t, uFeld: U.feld }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 ort; attribute vec2 takt; uniform float t; varying vec3 vN, vP; varying float vK, vS; void main(){ float k = fract(t / takt.y + takt.x); float s = smoothstep(0.0, 0.62, k), p = smoothstep(0.78, 0.92, k); vec3 q = position * ort.w * s; q.y *= 0.75 * (1.0 + 0.10 * sin(t * 9.0 + takt.x * 30.0) * s) * (1.0 - p * 0.85); q.xz *= 1.0 + p * 0.55; vK = p; vS = takt.x * 7.0; vP = position; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(q + ort.xyz, 1.0); }',
    fragmentShader: `uniform sampler2D uFeld; uniform float t; varying vec3 vN, vP; varying float vK, vS; ${RAMPE} void main(){ vec3 m = texture2D(uFeld, vP.xz * 0.16 + vS).rgb; if (vK > 0.0 && m.b * 0.8 + vP.y * 0.4 < vK * 1.3) discard; float r = abs(normalize(vN).z); vec3 c = glutfarbe(0.42 + 0.55 * (1.0 - r) + (0.4 - m.r) * 0.7); c = mix(c, vec3(0.07, 0.025, 0.02), smoothstep(0.45, 0.8, m.r) * smoothstep(0.25, 0.8, vP.y) * 0.85); gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
}
const maul = (f) => ({ s: f.w * 0.44, rad: f.rad - f.w * 0.28, y: f.top + 0.53 + f.w * 0.16 });   // Lage und Größe des Drachenkopfs über einem großen Fall
function faelle(liste, polar, fein) {
  const nx = fein ? 12 : 6, nl = fein ? 26 : 13, pos = [], uv = [], sd = [], aus = [], idx = []; let n = 0;
  for (const f of liste) {
    const o = polar(f.a, 1), t = polar(f.a + Math.PI / 2, 1), prof = [[f.rad + 3.2, f.top + 0.9], [f.rad + 1.6, f.top + 0.75], [f.rad + 0.7, f.top + 0.25], [f.rad + 0.2, f.top - 0.8], [f.rad, f.top - 2.4]]; for (let k = 1; k <= nl - 4; k++) prof.push([f.rad - 0.5 * (k / (nl - 4)) ** 2, f.top - 2.4 + (LAVA_Y - 0.4 - f.top + 2.4) * k / (nl - 4)]);
    let len = 0; const b = n; prof.forEach(([rad, y], k) => { if (k) len += Math.hypot(rad - prof[k - 1][0], y - prof[k - 1][1]); const wk = f.w * (k < 4 ? 0.90 : 1 + 0.12 * k / nl) / 2; for (let i = 0; i <= nx; i++) { const s = i / nx * 2 - 1, bu = (1 - s * s) * f.w * 0.085; pos.push(o.x * (rad - bu) + t.x * wk * s, y, o.z * (rad - bu) + t.z * wk * s); uv.push(s, len); sd.push(f.seed, f.w); aus.push(-o.x, k < 3 ? 0.6 : 0, -o.z); n++; } });
    for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < nx; i++) { const a = b + k * (nx + 1) + i, c = a + nx + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  // Drachenmäuler: ein eigener Strom quillt aus dem Rachen, läuft über den Unterkiefer und stürzt vor dem Vorhang in den See. ZUNGE: Tiefe, Höhe und halbe Breite im Maß des Kopfs (GT_FallMaul)
  const mx = fein ? 10 : 6, ml = fein ? 20 : 10, ZUNGE = [[-0.10, -0.12, 0.24], [0.12, -0.32, 0.25], [0.36, -0.52, 0.25], [0.60, -0.73, 0.25], [0.78, -0.89, 0.25], [0.90, -1.05, 0.26], [0.97, -1.30, 0.28], [0.99, -1.62, 0.30]];
  for (const f of liste) {
    if (f.w <= 4) continue; const { s: ms, rad: mr, y: my } = maul(f), o = polar(f.a, 1), t = polar(f.a + Math.PI / 2, 1), prof = ZUNGE.map(([z, y, h]) => [mr - z * ms, my + y * ms, h * ms, 0.12]), [er, ey, eh] = prof.at(-1);
    for (let k = 1; k <= ml; k++) { const q = k / ml; prof.push([er - 0.4 * q * q, ey + (LAVA_Y - 0.4 - ey) * q, eh * (1 + 0.55 * Math.sqrt(q)), 0.12 + 0.88 * Math.min(1, q * 3)]); }
    let len = 0; const b = n; prof.forEach(([rad, y, h, frei], k) => { if (k) len += Math.hypot(rad - prof[k - 1][0], y - prof[k - 1][1]); for (let i = 0; i <= mx; i++) { const x = i / mx * 2 - 1, bu = (1 - x * x) * h * (k < 5 ? 0.30 : 0.42), hoch = k < 5 ? 0.72 : 0; pos.push(o.x * (rad - bu * (1 - hoch * 0.4)) + t.x * h * x, y + bu * hoch, o.z * (rad - bu * (1 - hoch * 0.4)) + t.z * h * x); uv.push(x, len); sd.push(f.seed + 7, -h * 2.6); aus.push(-o.x * frei * 0.8, 0, -o.z * frei * 0.8); n++; } });
    for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < mx; i++) { const a = b + k * (mx + 1) + i, c = a + mx + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['uv', uv, 2], ['sd', sd, 2], ['aus', aus, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { t: U.t, heat: U.heat, uFeld: U.feld },
    vertexShader: 'attribute vec2 sd; attribute vec3 aus; uniform float t; varying vec2 vU, vS; void main(){ vU = uv; vS = sd; float l = uv.y; float b = sin(l * 0.85 - t * 5.2 + uv.x * 2.6 + sd.x) * 0.5 + sin(l * 1.9 - t * 7.4 - uv.x * 4.0 + sd.x * 2.0) * 0.3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aus * b * (0.05 + 0.014 * min(l, 22.0)) * (1.0 - 0.5 * uv.x * uv.x), 1.0); }',
    fragmentShader: `uniform float t, heat; uniform sampler2D uFeld; varying vec2 vU, vS; ${RAMPE}
      void main(){ float x = vU.x, w = abs(vS.y), strom = step(vS.y, 0.0), l = vU.y, fall = l * 0.052 - t * 0.115; vec2 q = vec2(x * w * 0.05 + vS.x * 0.13, fall); q.x += 0.015 * sin(l * 0.6 - t * 1.4 + vS.x);
        vec3 a = texture2D(uFeld, q * vec2(1.7, 0.30) + vec2(0.0, 0.04 * sin(q.x * 40.0))).rgb, b = texture2D(uFeld, vec2(q.x * 3.1 + 0.3, l * 0.040 - t * 0.19)).rgb, c = texture2D(uFeld, vec2(x * w * 0.16 + vS.x, l * 0.016 - t * 0.075)).rgb;
        float strang = c.g * 0.55 + b.g * 0.25 + b.b * 0.20, rand = abs(x) + (strang - 0.5) * 0.75 + (a.g - 0.5) * 0.25; rand -= 0.45 * exp(-l * 0.55); float al = 1.0 - smoothstep(0.74, 0.98, rand);
        float platte = smoothstep(0.38, 0.70, a.r) * smoothstep(1.0, 10.0, l) * (0.22 + 0.5 * a.b) * smoothstep(0.60, 0.36, strang);
        float hz = 0.36 + strang * 0.75 - abs(x) * 0.22 + 0.22 * exp(-l * 0.25) + strom * (0.13 - 0.10 * x * x) - (1.0 - strom) * step(4.0, w) * 0.24 * exp(-x * x * 7.0) * smoothstep(0.0, 5.0, l); vec3 col = glutfarbe(hz) * (0.98 + 0.14 * heat); col = mix(col, vec3(0.16, 0.022, 0.008), clamp(platte, 0.0, 0.88)); col += vec3(0.6, 0.16, 0.02) * smoothstep(0.55, 0.85, rand) * 0.35;
        if (al < 0.02) discard; gl_FragColor = vec4(col, al); }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3; return m;
}
// Punkte mit eigener Bahn im Shader. art: funken (steigen), asche (sinkt), spritzer (Wurfbahn am Fuß der Fälle)
function punkte(n, farbe, groesse, setze, bahn, normal = false) {
  const s = new Float32Array(n * 4), s2 = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b] = setze(i); s.set(a, i * 4); s2.set(b, i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sa', new THREE.BufferAttribute(s, 4)); g.setAttribute('sb', new THREE.BufferAttribute(s2, 4));
  const m = new THREE.PointsMaterial({ map: GLOW, color: farbe, size: groesse, transparent: true, depthWrite: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false });
  m.onBeforeCompile = (sh) => { sh.uniforms.t = U.t; sh.uniforms.heat = U.heat; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sa, sb; uniform float t, heat; varying float vA;').replace('#include <begin_vertex>', `vec3 transformed; float gr = 1.0; ${bahn}`).replace('gl_PointSize = size;', 'gl_PointSize = size * gr;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <color_fragment>', '#include <color_fragment>\n' + (normal ? 'diffuseColor.a *= clamp(vA, 0.0, 1.0);' : 'diffuseColor.rgb *= max(vA, 0.0);')); };
  m.customProgramCacheKey = () => 'gtp' + bahn.length + bahn.slice(0, 40); const p = new THREE.Points(g, m); p.frustumCulled = false; p.matrixAutoUpdate = false; p.renderOrder = 4; return p;
}

// Kleinzeug auf einem Säulenstumpf: sucht rund um die Mitte die ebenste Stelle nahe der Richtung a (die Säulen sind verschieden hoch)
function saeulen(key, M) {
  const T = [], v = V(0, 0, 0); for (const { geo } of lib['GT_' + key]?.parts || []) { const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count; for (let k = 0; k < n; k++) { v.fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(M); T.push(v.x, v.y, v.z); } }
  const hoch = (x, z) => { let y = -Infinity; for (let k = 0; k < T.length; k += 9) { const ax = T[k], az = T[k + 2], bx = T[k + 3], bz = T[k + 5], cx = T[k + 6], cz = T[k + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-7) continue; const i = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, j = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (i < 0 || j < 0 || i + j > 1) continue; y = Math.max(y, i * T[k + 1] + j * T[k + 4] + (1 - i - j) * T[k + 7]); } return y; };
  return (mx, mz, a, s) => { let best = null, wert = 1.2; for (let i = -5; i <= 5; i++) for (const rad of [0.42, 0.5, 0.58]) { const w = a + i * 0.16, x = mx + Math.sin(w) * rad * s, z = mz + Math.cos(w) * rad * s, h = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(q => hoch(x + q[0], z + q[1])), y = Math.min(...h), q = Math.max(...h) - y + Math.abs(i) * 0.02; if (q < wert) { wert = q; best = [x, y, z]; } } return best; };
}

// ================================================================ Aufbau
// Gänge und Halle sehen sich nur durch die Mündung: was von einer Stelle aus nicht zu sehen sein kann, wird nicht gezeichnet. Raster über Startraum und Gänge
// für sichtfeld() (erzherz.js). verdeckt: für die Zellen der Bausteine · halle(x, z): ist von hier etwas von der Halle zu sehen?
function gangsicht(L) {
  if (!L.gang) return { verdeckt: undefined, halle: () => true };
  const GS = 0.75, X0 = -16.5, Z0 = 73, CW = 50, CH = 104, W = new Uint8Array(CW * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) W[j * CW + i] = L.walk(X0 + (i + 0.5) * GS, Z0 + (j + 0.5) * GS, 0.15) ? 1 : 0;
  const feld = sichtfeld({ GS, X0, Z0, CW, CH, walk: (i, j) => i >= 0 && j >= 0 && i < CW && j < CH && W[j * CW + i] === 1 }, 45), MUND = [-2.2, 0, 78.3, 2.2, 0, 80.2];
  const halle = (x, z) => z < 81 || !feld(x, 0, z, MUND, 0);
  return { halle, verdeckt: (x, y, z, B, b) => B[b + 5] < 82 ? !halle(x, z) : z < 76 ? B[b + 2] > 97.5 : feld(x, y, z, B, b) };
}

export function baueGlutthron(L, scene, Q = 1) {
  FOLIAGE.value = 0; const r = makeRng(L.seed ^ 0x51f3), z_ = makeRng(L.seed ^ 0x6a17), fein = !GT.leicht, reich = Q >= 0.7 || GT.leicht;
  const group = still(new THREE.Group()); group.name = 'glutthron'; scene.add(group); const fogColor = new THREE.Color(0x4a1b10), y0 = L.ledge.y;
  const G = GRENZEN(), sicht = gangsicht(L), nurHalle = (x, y, z) => !sicht.halle(x, z), F = new StaticBatch({ stufen: G.fest, cell: 6, verdeckt: sicht.verdeckt }), A = new StaticBatch({ stufen: G.gross, cell: 20, frei: /^exit$/, verdeckt: nurHalle }), W = new StaticBatch({ stufen: G.wand, cell: 40, verdeckt: nurHalle });
  const KRONE = L.arenaBau && arenaDa(5), BODEN5 = KRONE ? 0.03 : 0, imRang = (x, z, rand) => KRONE && L.arenaBau.teile.some(q => /Rang|Waechter|Pylon|Kralle|Schaedel/.test(q.n) && Math.hypot(q.x - x, q.z - z) < (/Rang|Schaedel/.test(q.n) ? 9 : 4) + rand);   // eigener Baukasten der Arena (arenen.js); fehlt er, steht die bisherige Plattform
  // Schwarze Festung (bauplan5.js, stadt5.js): FEST = Kit geladen. imBau: steht hier schon ein Bau der Kulisse oder eine Festungsinsel?
  const FEST = festungDa() && !!L.festbauten, imBau = (x, z, rand) => FEST && (L.walk(x, z, rand + 2.5) || L.festfern.some(o => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot), a = Math.abs(dx * c - dz * s), b = Math.abs(dx * s + dz * c), [hx, hz] = /Viadukt/.test(o.n) ? [15, 2.4] : /Zitadelle/.test(o.n) ? [29, 12] : [5, 5]; return a < hx + rand && b < hz + rand; }) || L.festbauten.some(o => o.gross && Math.hypot(o.x - x, o.z - z) < 7.5 + rand));
  const halle = still(new THREE.Group()); group.add(halle);   // was nur zur Halle gehört (Kuppel, Lavasee, Fälle, Funken)
  const vermisst = new Set();
  function setze(B, key, x, y, z, yaw = 0, s = 1, zelle = '') { if (!lib['GT_' + key]) { if (!vermisst.has(key)) { vermisst.add(key); console.warn('Glutthron: Baustein fehlt', key); } return; } B.add('GT_' + key, lage(x, y, z, yaw, s), zelle); }
  const steht = [], WIRFT = /^(Schaedel|Urne|Truemmer|Helm|Klinge|Glutpilz|Aschefarn|Lilie|Splitter|Druse|Stalagmit|Schild|Amboss|Altar|Becken|Banner|Fackel|Deckung\d|Ei|Pfosten|Ankunft|Obsidianrose|Lavakaktus|Glutgloeckchen|Drachenbrunnen|Drachennest|Stundenglas)$/;   // was auf dem Boden steht, bekommt unten einen Kontaktschatten
  const fest = (...a) => { setze(F, ...a); if (WIRFT.test(a[0])) steht.push(a); }, gross = (...a) => setze(A, ...a);
  const wr = (a) => WALL_R + 5 * Math.sin(a * 3 + 1) + 3 * Math.sin(a * 7 + 2.2), Y0 = LAVA_Y - 2, DOME = 58;
  const wallAt = (a, y) => { const s = Math.min(0.999, Math.max(0, (y - Y0) / DOME)); return wr(a) * Math.pow(Math.sqrt(1 - s * s), 0.55); }, polar = (a, rad, y = 0) => V(Math.sin(a) * rad, y, Math.cos(a) * rad);

  // ---- Lavafälle rund um die Halle (gleiche Stellen wie bisher)
  const falls = []; for (let i = 0; i < 12; i++) { const a = 0.48 + i * (Math.PI * 2 - 0.96) / 11 + (r() - 0.5) * 0.16; falls.push({ a, w: 5 + r() * 4.5, top: 22 + r() * 13, seed: r() * 40 }); }
  for (let i = 0; i < 10; i++) { const a = 0.3 + i * (Math.PI * 2 - 0.6) / 9 + 0.27 + (r() - 0.5) * 0.12; falls.push({ a, w: 1.4 + r() * 1.4, top: 10 + r() * 9, seed: r() * 40 }); }
  // Kein Fall stürzt auf eine Festungsinsel, das Torhaus oder in einen Bau der Kulisse: Er rückt zur nächsten freien Stelle der Wand
  if (FEST) {
    const frei = [], platz = (f, a) => { const q = polar(a, wallAt(a, f.top) - 1.4), h = f.w * 0.5; return !imBau(q.x, q.z, h + 0.8) && !(q.z > 0 && Math.abs(q.x) < 17 + h) && frei.every(o => { const p = polar(o.a, o.rad); return Math.hypot(p.x - q.x, p.z - q.z) > (o.w + f.w) * 0.62 + 0.8; }); };
    for (const f of falls.splice(0)) for (let k = 0; k < 40; k++) { const a = f.a + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 0.03; if (!platz(f, a)) continue; f.a = a; f.rad = wallAt(a, f.top) - 1.4; frei.push(f); break; }
    falls.push(...frei);
  }
  for (const f of falls) f.rad = wallAt(f.a, f.top) - 1.4;
  const imFall = (x, z, rand) => falls.some(f => { const q = polar(f.a, f.rad); return Math.hypot(q.x - x, q.z - z) < f.w * 0.5 + rand; });

  // ---- Lichtquellen
  const N = L.neu, [D0, D1] = L.dams, torches = [-1, 1].flatMap(k => [N(k * 3.6, 66), [k * (L.HW + 0.5), D1.z1 + 0.4], [k * (L.HW + 0.5), D1.z0 - 0.2], [k * (L.HW + 0.5), D0.z1 + 0.2], ...(KRONE ? [] : [[k * (L.HW + 0.6), D0.z0 + 0.4]])]), gangLights = L.gangLights || [], flames = [], licht = [], WARM = [1.02, 0.64, 0.38];
  const flamme = (x, y, z, rad = 6.5, k = 1) => { flames.push(x, y, z); licht.push({ x, y, z, r: rad, c: WARM.map(c => c * k) }); };
  for (const [x, z] of torches) { const y = L.heightAt(x * 0.8, z); fest('Fackel', x, y, z, Math.atan2(-x, 2)); flamme(x, y + 2.2, z); }
  for (const [x, z, yaw] of gangLights) { fest('Fackel', x, y0, z, yaw, 0.9); flamme(x, y0 + 2.0, z, 7.5, 0.95); }
  for (const p of L.pools) licht.push({ x: p.x, y: 0.2, z: p.z, r: p.r + 4.2, c: [1.0, 0.34, 0.07] });
  for (const f of falls) { const p = polar(f.a, f.rad - 1); licht.push({ x: p.x, y: LAVA_Y + 7, z: p.z, r: 11 + f.w * 2.2, c: f.w > 4 ? [2.1, 0.86, 0.26] : [1.0, 0.38, 0.10] }); }

  // ---- Hallenwand: Säulenwände, darüber die Kuppel
  {
    const nW = 48; for (let i = 0; i < nW; i++) { const a = (i + 0.5) / nW * Math.PI * 2, p = polar(a, wallAt(a, 6) + 0.6); if (p.z > 0 && Math.abs(p.x) < 9.5) continue; setze(W, 'Hallenwand' + (1 + (i * 7 + (i >> 2)) % 3), p.x, 0, p.z, a + Math.PI, V(1.04 + 0.05 * Math.sin(i * 3), 0.9 + 0.2 * z_(), 1)); }
    const SEG = fein ? 96 : 56, ROWS = fein ? 22 : 13, pos = [], idx = [], OFFEN = 0.0586;   // die Flächen beiderseits der Mitte sind genau so breit wie der Gang und bleiben offen
    for (let j = 0; j <= ROWS; j++) { const ph = j / ROWS * Math.PI / 2, y = Y0 + DOME * Math.sin(ph); for (let i = 0; i <= SEG; i++) { const a = i === 1 ? OFFEN : i === SEG - 1 ? Math.PI * 2 - OFFEN : (i % SEG) / SEG * Math.PI * 2, bump = (i < 2 || i > SEG - 2) && y < 22 ? 2.4 : (Math.sin(a * 11 + j * 1.7) * 1.4 + Math.sin(a * 23 - j * 2.3) * 0.9 + (makeRng(i % SEG * 131 + j * 7919)() - 0.5) * 2.2) * (j === ROWS ? 0 : 1), p = polar(a, Math.max(0.01, wallAt(a, y) + bump + 2.2), y); if (p.z > 89.5 && y < 18 && Math.abs(p.x) < 24) p.multiplyScalar(89.5 / p.z).setY(y); pos.push(p.x, p.y, p.z); } }   // nicht bis in die Gänge hinein
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < SEG; i++) { const k = j * (SEG + 1) + i, y = pos[k * 3 + 1]; if ((i === 0 || i === SEG - 1) && y < 9 && y > -1.5) continue; idx.push(k, k + 1, k + SEG + 1, k + 1, k + SEG + 2, k + SEG + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal.array; for (let i = 0; i < N.length; i += 3) if (N[i] * pos[i] + N[i + 1] * (pos[i + 1] - 10) + N[i + 2] * pos[i + 2] > 0) { N[i] *= -1; N[i + 1] *= -1; N[i + 2] *= -1; }
    const m = new THREE.Mesh(g, felsstoff(0xd8ccca, 0.052)); m.material.side = THREE.BackSide; m.material.side = THREE.DoubleSide; m.frustumCulled = false; m.matrixAutoUpdate = false; halle.add(m);
  }
  // Deckenzapfen
  for (let i = 0; i < Math.round(70 * (0.6 + 0.4 * Q)); i++) {
    const a = r() * 6.283, rad = 8 + Math.sqrt(r()) * 60, s = Math.min(0.995, rad / wr(a)), yc = Y0 + DOME * Math.sqrt(Math.max(0, 1 - Math.pow(s, 2 / 0.55))) - 0.6, len = 3 + r() * r() * 11; if (yc - len < 16) continue; const x = Math.sin(a) * rad, z = Math.cos(a) * rad; if (falls.some(f => { const q = polar(f.a, f.rad); return yc - len < f.top + 4 && Math.hypot(q.x - x, q.z - z) < f.w * 0.8 + 1.5; })) continue;
    setze(W, i % 3 ? 'Zapfen1' : 'Zapfen2', x, yc + 1.6, z, r() * 6, V(0.8 + len * 0.13, (len + 2.2) / 6, 0.8 + len * 0.13));
  }
  // Auslässe und Köpfe über den Fällen, Schollen und Felsen an ihrem Fuß
  for (const f of falls) {
    const big = f.w > 4, k = f.w / 2, p = polar(f.a, f.rad + 0.9, f.top + 0.45), q = polar(f.a, f.rad - f.w * 0.28, f.top + 0.53), t = polar(f.a + Math.PI / 2, 1); gross('Falllippe', p.x, p.y, p.z, f.a + Math.PI, V(k, big ? k * 0.8 : 1.2, big ? k * 0.8 : 1.1));
    if (big) gross('FallMaul', q.x, maul(f).y, q.z, f.a + Math.PI, maul(f).s);
    for (const s of [-1, 1]) { const b = polar(f.a, f.rad + 0.6, LAVA_Y - 0.1), o = f.w * 0.5 + (big ? 1.5 : 0.8); gross('Fels' + (1 + ((f.seed * 3 + s) | 0) % 3 || 1), b.x + t.x * o * s, b.y + 0.5, b.z + t.z * o * s, f.seed + s, big ? 1.5 : 0.85); }
  }
  // Mündung des Gangs: Felsnase links, rechts und oben
  for (const [k, x, y, z, s, w] of [['Fels2', -6.0, 2.4, 87, [2.6, 4.2, 4.4], 0.3], ['Fels2', 6.0, 2.4, 87, [2.6, 4.2, 4.4], 2.8], ['Fels3', 0, 10.4, 86.6, [3.7, 2.4, 3.6], 0.1], ['Fels1', -10.5, 0.2, 83.6, [3.0, 3.4, 3.6], 1], ['Fels1', 10.5, 0, 83.6, [3.2, 3.4, 3.6], 4]]) gross(k, x, y, z, w, V(...s));
  if (!FEST) for (const s of [-1, 1]) { gross('Buendel1', s * 9.4, LAVA_Y, 82.4, s, 1.15); gross('Buendel2', s * 14.5, LAVA_Y, 80.5, s * 2, 1.2); }

  // ---- Ränder: Säulenkranz aus 2,2 m breiten Stücken entlang der Außenlinie
  { let acc = 0, vor = null, k = 0; for (const p of L.rim) { if (KRONE && p.z < 31.6 || p.y === 2 && (!FEST || L.festbauten.some(o => o.gross && Math.abs(o.z - p.z) < 4.6 && Math.abs(o.x - p.x) < 3.2))) continue; const d = vor ? Math.hypot(p.x - vor.x, p.z - vor.z) : 9; vor = p; acc = d > 1.2 ? 1.0 : acc + d; if (acc < 1.98) continue; acc = 0; fest('Rand' + (1 + (k * 5 + (k >> 2)) % 4), p.x + p.nx * 0.06, p.y, p.z + p.nz * 0.06, Math.atan2(p.nx, p.nz), V(1, 1, 1));
    // Insel und Startplatz liegen höher, als eine Säulenreihe reicht: eine zweite davor geht bis in die Lava
    if (p.y > 0.6) fest('Rand' + (1 + (k * 7 + 2) % 4), p.x + p.nx * (p.y > 2 ? 0.34 : 0.1), LAVA_Y + 2.9, p.z + p.nz * (p.y > 2 ? 0.34 : 0.1), Math.atan2(p.nx, p.nz), V(1.04, 1, 1)); k++; } }
  // Unterbauten
  const bau = felsstoff(0x8a7e7c, 0.16), koerper = (g) => { const m = new THREE.Mesh(g, bau); m.matrixAutoUpdate = false; halle.add(m); };
  koerper(new THREE.CylinderGeometry(PLAT_R - 0.1, PLAT_R - 0.6, -LAVA_Y + 0.4, 48, 1, true).translate(0, LAVA_Y / 2 - 0.25, 0)); for (const c of [L.island, L.ledge, ...L.festung.inseln]) koerper(new THREE.CylinderGeometry(c.r - 0.1, c.r - 0.5, c.y - LAVA_Y + 0.4, 28, 1, true).translate(c.x, (c.y + LAVA_Y) / 2 - 0.25, c.z));
  for (const d of L.dams) {   // Unterbau folgt dem Gefälle des Wegs
    const S = 14, pos = [], idx = [], b = L.HW - 0.15, u = LAVA_Y - 0.5, za = d.z0 - 0.6, zb = d.z1 + 0.6;
    for (let j = 0; j <= S; j++) { const z = za + (zb - za) * j / S, y = L.pathY(Math.max(d.z0, Math.min(d.z1, z))) - 0.09; pos.push(-b, u, z, -b, y, z, b, y, z, b, u, z); if (j) for (let k = 0; k < 3; k++) { const o = (j - 1) * 4 + k; idx.push(o, o + 4, o + 1, o + 1, o + 4, o + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const e = g.toNonIndexed(); e.computeVertexNormals(); koerper(e);
  }
  // Deckung auf der Plattform, Säuleninseln im See
  if (!KRONE) for (const c of L.cover) { const g = c.r > 1.3, k = g ? 1.5 : 1.15; fest(g ? 'Deckung1' : 'Deckung2', c.x, 0, c.z, c.seed * 0.01, V(c.r / k, c.h / (g ? 3.7 : 3.4), c.r / k)); }
  for (let i = 0; i < 11; i++) { const a = 0.5 + i * 0.55 + r() * 0.3, d = 43 + r() * 20, x = Math.sin(a) * d, z = Math.cos(a) * d; if ((Math.abs(x) < 9 && z > 20) || (z < -20 && Math.abs(x) < 14) || z > 50 && Math.abs(x) < 20 || imFall(x, z, 5) || imRang(x, z, 4) || imBau(x, z, 4)) continue; const s = 0.9 + r() * 0.6; gross('Buendel' + (1 + i % 3), x, LAVA_Y, z, r() * 6, s); if (r() < 0.7 && !imBau(x + 5.5 * s * Math.sin(a * 5), z + 5.5 * s * Math.cos(a * 5), 3)) gross('Buendel3', x + 5.5 * s * Math.sin(a * 5), LAVA_Y, z + 5.5 * s * Math.cos(a * 5), r() * 6, 0.8 + r() * 0.4); }

  // Neue Stücke aus „Lebendige Welten“ (lebensplan.js)
  for (const o of L.leben || []) if (!imBau(o.x, o.z, 0) || L.walk(o.x, o.z)) (o.n === 'Basaltinsel' || Math.hypot(o.x, o.z) < 52 && o.y < 1 ? gross : fest)(o.n, o.x, o.y, o.z, o.rot, o.s);

  // ---- Spawnraum und Gänge: Säulenwände entlang der Außenlinie, Decke aus hängenden Säulen
  if (L.gang) {
    const R = L.room, segs = L.gang.slice(0, -1).map((p, i) => [...p, ...L.gang[i + 1]]), im = (x, z, pad) => L.walk(x, z, pad), w0 = L.CHW + 0.12; let nr = 0;
    const wand = (x, z, nx, nz, h = 1) => { if (z < 80.0 || im(x, z, -0.12)) return; fest('Wand' + ((nr % 7 === 3) ? 3 : 1 + nr % 2), x, y0 - 0.06, z, Math.atan2(nx, nz), V(1.08, h * (0.98 + 0.08 * z_()), 1), 'gang'); nr++; };
    for (const [ax, az, bx, bz] of segs) { const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t = (i + 0.5) / n * l; wand(ax + ux * t - uz * w0 * s, az + uz * t + ux * w0 * s, uz * s, -ux * s); } }
    L.gang.forEach(([x, z], k) => { if (k && k < L.gang.length - 1) for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283 + 0.39; wand(x + Math.sin(w) * w0, z + Math.cos(w) * w0, -Math.sin(w), -Math.cos(w)); } });
    for (const [x, z, ux, uz] of L.gangEcken || []) wand(x + ux * (w0 + 0.42), z + uz * (w0 + 0.42), -ux, -uz);   // schließt die Fuge in der Außenecke
    // Gestein hinter den Säulen: füllt Spalten und den Raum über den Wänden
    { const pos = [], quad = (ax, az, bx, bz, h) => pos.push(ax, y0 - 0.3, az, bx, y0 - 0.3, bz, bx, h, bz, ax, y0 - 0.3, az, bx, h, bz, ax, h, az), o = L.CHW + 1.15;
      for (const [ax, az, bx, bz] of segs) { const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.ceil(l / 0.8); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const f = (t) => [ax + ux * t - uz * o * s, az + uz * t + ux * o * s], a = f(i / n * l), b = f((i + 1) / n * l), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (mz > 83 && !im(mx, mz, 0.3) && !im(...a, 0.12) && !im(...b, 0.12)) quad(...a, ...b, y0 + 9.2); } }
      for (const [x, z] of L.gang.slice(1, -1)) for (let i = 0; i < 16; i++) { const f = (w) => [x + Math.sin(w) * o, z + Math.cos(w) * o], a = f(i / 16 * 6.283), b = f((i + 1) / 16 * 6.283); if (!im((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.3) && !im(...a, 0.12) && !im(...b, 0.12)) quad(...a, ...b, y0 + 9.2); }
      for (let i = 0; i < 40; i++) { const f = (w) => [R.x + Math.sin(w) * (R.r + 1.15), R.z + Math.cos(w) * (R.r + 1.15)], a = f(i / 40 * 6.283), b = f((i + 1) / 40 * 6.283); if (!im((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.3) && !im(...a, 0.12) && !im(...b, 0.12)) quad(...a, ...b, y0 + 9.2); }
      for (const [xa, za, xb, zb] of [[-3.1, 83.5, 3.1, 91], [-16, 91, 19, 151]]) pos.push(xa, y0 + 9.1, za, xb, y0 + 9.1, za, xb, y0 + 9.1, zb, xa, y0 + 9.1, za, xb, y0 + 9.1, zb, xa, y0 + 9.1, zb);   // vorn nur über dem Gang, sonst ragt die Platte in die Halle
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, felsstoff(0x8a7e7c, 0.17)); m.matrixAutoUpdate = false; group.add(m); }
    const nR = 34; for (let i = 0; i < nR; i++) { const w = i / nR * 6.283; wand(R.x + Math.sin(w) * (R.r + 0.12), R.z + Math.cos(w) * (R.r + 0.12), -Math.sin(w), -Math.cos(w), 1.56); }
    for (let z = 80.8; z < 149; z += 1.5) for (let x = -14; x < 17; x += 1.5) { if (!im(x, z, 1.45)) continue; const dr = Math.hypot(x - R.x, z - R.z), hoch = dr < R.r + 1.3 ? 0.95 + 2.3 * Math.sqrt(1 - Math.min(1, dr / R.r)) : 0; fest(z_() < 0.5 ? 'Decke1' : 'Decke2', x, y0 + 5.55 + hoch + z_() * 0.25, z, Math.floor(z_() * 2) * Math.PI, 1.0, 'gang'); }
  }

  // ---- Begehbarer Boden
  {
    const pos = [], glut = [], uv = [], idx = []; let n = 0;
    const heiss = (x, z) => { let k = 0; for (const p of L.pools) k += Math.max(0, 1 - (Math.hypot(x - p.x, z - p.z) - p.r) / 2.0) ** 2 * 0.8; for (const [gx, gz, gk] of L.gangGlut || []) k += Math.max(0, 1 - Math.hypot(x - gx, z - gz) / 3.4) ** 2 * gk; return Math.min(1, k); };
    const vert = (x, y, z, rand) => { pos.push(x, y, z); uv.push(x / 4.8, z / 4.8); glut.push(Math.min(1, heiss(x, z) + rand * 0.24)); return n++; };
    const scheibe = (cx, cz, rad, y, ringe, seg) => { const b = n; vert(cx, y, cz, 0); for (let j = 1; j <= ringe; j++) for (let i = 0; i < seg; i++) { const a = i / seg * 6.283, rr = rad * j / ringe; vert(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, j === ringe ? 1 : j === ringe - 1 ? 0.3 : 0); } for (let i = 0; i < seg; i++) idx.push(b, b + 1 + (i + 1) % seg, b + 1 + i); for (let j = 1; j < ringe; j++) for (let i = 0; i < seg; i++) { const a = b + 1 + (j - 1) * seg + i, c = b + 1 + (j - 1) * seg + (i + 1) % seg; idx.push(a, c, a + seg, c, c + seg, a + seg); } };
    if (!KRONE) scheibe(0, 0, PLAT_R + 0.3, 0, 27, 96); scheibe(L.island.x, L.island.z, L.island.r + 0.3, L.island.y + 0.005, 6, 36); scheibe(L.ledge.x, L.ledge.z, L.ledge.r + 0.3, L.ledge.y + 0.005, 7, 40); for (const i of L.festung.inseln) scheibe(i.x, i.z, i.r + 0.3, i.y + 0.005, 6, 36);
    if (L.gang) { const C = 0.75; for (let z = 79.5; z < 148; z += C) for (let x = -14; x < 17; x += C) { if (!L.walk(x + C / 2, z + C / 2, z > 82 ? 0.75 : 0.2)) continue; const y = y0 + 0.004, a = vert(x, y, z, 0), b = vert(x + C, y, z, 0), c = vert(x, y, z + C, 0), d = vert(x + C, y, z + C, 0); idx.push(a, c, b, b, c, d); } scheibe(L.room.x, L.room.z, L.room.r + 0.3, y0 + 0.008, 7, 44); }
    for (const d of L.dams) { const S = 12, b = n; for (let j = 0; j <= S; j++) { const z = d.z0 - 0.5 + (d.z1 - d.z0 + 1) * j / S, y = L.pathY(Math.max(d.z0, Math.min(d.z1, z))) + 0.012; for (const x of [-L.HW - 0.25, 0, L.HW + 0.25]) vert(x, y, z, x ? 1 : 0); } for (let j = 0; j < S; j++) for (let i = 0; i < 2; i++) { const a = b + j * 3 + i; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const N = new Float32Array(n * 3); for (let i = 1; i < N.length; i += 3) N[i] = 1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('glut', new THREE.Float32BufferAttribute(glut, 1)); g.setIndex(idx);
    const m = stoff(new THREE.MeshLambertMaterial({ map: GT.boden, side: THREE.DoubleSide }), 'fels'), vor = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => { vor.call(m, sh, rr); sh.uniforms.uRel = { value: GT.relief }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glut; varying float vGlut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlut = glut;');
      sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vGW;', 'varying vec3 vGW; varying float vGlut; uniform sampler2D uRel; vec3 gtRel;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n  gtRel = texture2D(uRel, vMapUv).rgb; diffuseColor.rgb *= 0.78 + 0.95 * texture2D(uFels, vMapUv * 0.31).g; diffuseColor.rgb += vec3(0.030, 0.021, 0.019) * smoothstep(0.15, 0.9, gtRel.b);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  { float nah = 1.0 - smoothstep(14.0, 60.0, length(vViewPosition)); vec2 q = (gtRel.xy * 2.0 - 1.0) * nah; normal = normalize((viewMatrix * vec4(q.x * 1.1, 0.75, q.y * 1.1, 0.0)).xyz); }')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { vec3 schein = texture2D(uLicht, vec2((vGW.x - ${KX}.0) / ${KW}.0, (vGW.z - ${KZ}.0) / ${KH}.0)).rgb; schein *= schein; totalEmissiveRadiance += schein * (0.030 + diffuseColor.rgb * 1.5) * (0.96 + 0.04 * sin(uGt * 9.0 + vGW.x * 0.7)); }   // Lichthof der Fackeln und Lavafälle auf dem dunklen Basalt
          { float welle = 0.5 + 0.5 * sin(length(vGW.xz) * 0.55 - uGt * 1.6), flack = texture2D(uFeld, vGW.xz * 0.045 + uGt * 0.008).g, k = clamp(vGlut * 1.25 + smoothstep(0.52, 0.86, flack) * (0.10 + 0.26 * welle) * smoothstep(90.0, 78.0, vGW.z) + (uHeiss - 1.0) * 0.55 * flack, 0.0, 1.4); float gl = smoothstep(0.15, 1.0, gtRel.b) * min(k, 1.15); totalEmissiveRadiance += vec3(0.95, 0.10, 0.012) * gl + vec3(0.75, 0.36, 0.03) * gl * gl * gl + vec3(0.10, 0.22, 0.10) * smoothstep(0.75, 1.1, gl); }`); };
    m.customProgramCacheKey = () => 'gtboden'; const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; group.add(mesh);
    if (!KRONE) for (let i = 0; i < 12; i++) { fest('Ringstueck', 0, 0, 0, i / 12 * 6.283, V(PLAT_R / 24, 1, PLAT_R / 24), 'ring' + i); fest('Ringstueck', 0, 0.002, 0, i / 12 * 6.283, V(0.21, 1, 0.21), 'ring'); }
  }

  // ---- Lavasee, Becken, Blasen
  {
    const ringe = fein ? 26 : 12, seg = fein ? 72 : 40, g = new THREE.CircleGeometry(1, 3), pos = [0, 0, 0], idx = []; g.dispose(); for (let j = 1; j <= ringe; j++) for (let i = 0; i < seg; i++) { const a = i / seg * 6.283, rr = (WALL_R + 14) * j / ringe; pos.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); }
    for (let i = 0; i < seg; i++) idx.push(0, 1 + (i + 1) % seg, 1 + i); for (let j = 1; j < ringe; j++) for (let i = 0; i < seg; i++) { const a = 1 + (j - 1) * seg + i, c = 1 + (j - 1) * seg + (i + 1) % seg; idx.push(a, c, a + seg, c, c + seg, a + seg); }
    const S = new THREE.BufferGeometry(); S.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); S.setAttribute('ufer', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); S.setIndex(idx); const mat = seeStoff(fogColor, fein), see = new THREE.Mesh(S, mat); see.position.y = LAVA_Y; see.matrixAutoUpdate = false; see.updateMatrix(); see.frustumCulled = false; halle.add(see);
    const pp = [], uf = [], py = 0.035 + BODEN5; for (const p of L.pools) { const n = 28; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; pp.push(p.x, py, p.z, p.x + Math.cos(b) * p.r, py, p.z + Math.sin(b) * p.r, p.x + Math.cos(a) * p.r, py, p.z + Math.sin(a) * p.r); uf.push(1, 1, 1); } if (!KRONE) fest('Beckenrand', p.x, 0, p.z, p.r * 3, p.r / 2, 'becken' + p.r); }
    const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); B.setAttribute('ufer', new THREE.Float32BufferAttribute(uf, 1)); const bm = new THREE.Mesh(B, mat); bm.matrixAutoUpdate = false; halle.add(bm);
    const O = []; for (const p of L.pools) for (let i = 0; i < 4; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * p.r * 0.72; O.push([p.x + Math.cos(a) * d, 0.02 + BODEN5, p.z + Math.sin(a) * d, 0.14 + r() * 0.26]); }
    for (let i = 0; i < (fein ? 90 : 40); i++) { const a = r() * 6.283, d = PLAT_R + 3.5 + r() * 28, x = Math.sin(a) * d, z = Math.cos(a) * d; if (L.walk(x, z, 3.2)) continue; O.push([x, LAVA_Y - 0.02, z, 0.35 + r() * 0.85]); } halle.add(blasen(O, r));
  }
  // Risse vom Rand und von den Becken zur Mitte: ein Netz, Glut wandert als Welle hindurch
  if (!KRONE) {
    const pos = [], uv = [], band = (roh, w) => {   // Ecken weich gerundet, benachbarte Stücke teilen sich ihre Kanten: keine Knicke, Lücken oder überstehenden Enden
      let pts = roh; for (let k = 0; k < (fein ? 2 : 1); k++) { const q = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; if (i) q.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25]); if (i < pts.length - 2) q.push([ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]); } q.push(pts[pts.length - 1]); pts = q; }
      const n = pts.length, je = (n - 1) / (roh.length - 1), K = []; let l = 0; for (let i = 0; i < n; i++) { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(n - 1, i + 1)], dx = bx - ax, dz = bz - az, q = Math.hypot(dx, dz) || 1, k = i / je, b = w * Math.min(1, (k + 0.25) / 2.5) * Math.max(0.02, 1 - k / (roh.length - 1) * 0.98); if (i) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const [x, z] = pts[i]; K.push([x - dz / q * b, z + dx / q * b, 1, l], [x + dz / q * b, z - dx / q * b, -1, l]); }
      for (let i = 0; i < n - 1; i++) for (const k of [0, 2, 1, 1, 2, 3]) { const p = K[i * 2 + k]; pos.push(p[0], 0, p[1]); uv.push(p[2], p[3]); } };
    const riss = (x, z, dir, len, w = 0.27) => { const pts = [[x, z]]; let a = dir; for (let s = 0; s < len; s += 0.55) { a += (r() - 0.5) * 1.25; x += Math.sin(a) * 0.55; z += Math.cos(a) * 0.55; if (Math.hypot(x, z) > PLAT_R - 0.6) break; pts.push([x, z]); if (r() < 0.10 && len > 4) riss(x, z, a + (r() < 0.5 ? 0.9 : -0.9), len * 0.4, w * 0.7); } if (pts.length > 2) band(pts, w); };
    for (const p of L.pools) for (let k = 0; k < 3; k++) { const a = Math.atan2(-p.x, -p.z) + (r() - 0.5) * 3.0; riss(p.x + Math.sin(a) * p.r, p.z + Math.cos(a) * p.r, a, 6 + r() * 7); } for (let i = 0; i < 11; i++) { const a = r() * 6.283; riss(Math.sin(a) * (PLAT_R - 0.9), Math.cos(a) * (PLAT_R - 0.9), a + Math.PI + (r() - 0.5), 5 + r() * 8); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, side: THREE.DoubleSide, uniforms: { t: U.t, heat: U.heat, uFeld: U.feld }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      fragmentShader: `uniform float t, heat; uniform sampler2D uFeld; varying vec2 vU; varying vec3 vW; ${RAMPE} void main(){ vec3 m = texture2D(uFeld, vW.xz * 0.31).rgb, f = texture2D(uFeld, vW.xz * 0.12 + vec2(t * 0.03, 0.0)).rgb; float px = fwidth(vU.x), x = abs(vU.x) + (m.g - 0.5) * 0.35, welle = 0.55 + 0.45 * sin(vU.y * 0.9 - t * 1.8); float k = 1.0 - smoothstep(0.06, 0.30, x); vec3 c = glutfarbe(k * (0.5 + 0.30 * welle + 0.25 * f.g) * (0.75 + 0.25 * heat)) * 1.1 + vec3(0.8, 0.14, 0.01) * (1.0 - smoothstep(0.2, 0.95, x)) * 0.30 * welle; float rand = (1.0 - smoothstep(0.30, 0.62, x)); gl_FragColor = vec4(mix(c, c + vec3(0.02), 0.5), max(rand * 0.92, (1.0 - smoothstep(0.35, 1.0, abs(vU.x))) * 0.34) / (1.0 + px * px * 2.0)); }` })); m.position.y = 0.03; m.matrixAutoUpdate = false; m.updateMatrix(); m.renderOrder = 1; halle.add(m);
  }
  halle.add(faelle(falls, polar, fein));
  const krone = KRONE ? baueArena(L, halle, { hoehe: () => 0, verdeckt: nurHalle, grenzen: fein ? [24, 60] : [10, 24, 46, 78], hof: 0, zelle: 15 }) : null; if (krone) { LICHTTON.value.setRGB(1, 1, 1); WELTLICHT.value = 0.25; for (const f of L.arenaBau.feuer) licht.push({ x: f.x, y: f.y + 1, z: f.z, r: f.b > 2 ? 15 : 6, c: WARM.map(c => c * (f.b > 2 ? 0.7 : 0.6)) }); licht.push({ x: 0, y: 7, z: -30, r: 16, c: [1.6, 0.62, 0.16] }); }

  // ---- Leuchten, Funken, Asche, Spritzer
  const leuchten = (P, farbe, size, op, wo = halle) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, color: farbe, size, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; m.matrixAutoUpdate = false; wo.add(m); return m; };
  const gp = []; for (const f of falls) { const b = polar(f.a, f.rad - 0.5, LAVA_Y + 1.2); gp.push(b.x, b.y, b.z); if (f.w > 4) for (const [d, y] of [[0.6, f.top], [-0.3, (f.top + LAVA_Y) / 2]]) { const q = polar(f.a, f.rad + d, y); gp.push(q.x, q.y, q.z); } }
  const glowBig = leuchten(gp, 0xff5a14, 17, 0.3); leuchten(L.pools.flatMap(p => [p.x, 0.5, p.z]), 0xff6a1c, 6, 0.32);
  halle.add(punkte(Math.round(620 * Q), 0xff8a2a, 0.30, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 70; return [[Math.sin(a) * d, Math.cos(a) * d, r(), 0.5 + r()], [r(), r(), r(), r()]]; }, `float k = fract(sa.z + t * 0.035 * sa.w * (0.7 + 0.3 * heat)); transformed = vec3(sa.x + sin(t * 0.7 + sa.z * 40.0) * 1.2 + sin(t * 2.3 + sb.x * 30.0) * 0.25, ${LAVA_Y.toFixed(1)} + k * 30.0, sa.y + cos(t * 0.6 + sa.z * 31.0) * 1.2); gr = 0.55 + sb.y * 0.9; vA = sin(k * 3.14159) * (0.45 + 0.55 * sin(t * (3.0 + sb.z * 3.0) + sa.z * 90.0));`));
  halle.add(punkte(Math.round(260 * Q), 0x3a2c2a, 0.16, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 54; return [[Math.sin(a) * d, Math.cos(a) * d + 8, r(), 0.5 + r()], [r(), r(), r(), r()]]; }, 'float k = fract(sa.z + t * 0.022 * sa.w); transformed = vec3(sa.x + sin(t * 0.5 + sb.x * 40.0) * 1.6, 17.0 - k * 19.0, sa.y + cos(t * 0.43 + sb.y * 31.0) * 1.6); gr = 0.5 + sb.z; vA = sin(k * 3.14159) * (0.5 + 0.4 * sin(t * 2.0 + sb.w * 40.0));', true));
  halle.add(punkte(Math.round((fein ? 420 : 200) * Q), 0xff9a34, 0.55, (i) => { const f = falls[i % falls.length], vorn = f.w > 4 && i % 2, p = polar(f.a, vorn ? f.rad - f.w * 0.72 : f.rad - 0.9), t = polar(f.a + Math.PI / 2, (r() - 0.5) * f.w * (vorn ? 0.36 : 0.95)), o = polar(f.a, 1), v = 1.2 + r() * 2.8; return [[p.x + t.x, p.z + t.z, r(), 0.9 + r() * 0.9], [-o.x * v + (r() - 0.5) * 2, 3.5 + r() * (f.w > 4 ? 6.5 : 3), -o.z * v + (r() - 0.5) * 2, r()]]; }, `float k = fract(sa.z + t / (sa.w * 1.9)), s = k * sa.w * 1.5; transformed = vec3(sa.x + sb.x * s, ${LAVA_Y.toFixed(1)} + sb.y * s - 4.6 * s * s, sa.y + sb.z * s); gr = 0.4 + sb.w * 0.9; vA = (1.0 - k * 0.75) * step(${(LAVA_Y - 0.1).toFixed(1)}, transformed.y);`));

  // ---- Portale
  const portal = (c1, c2, c3) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.t, uFeld: U.feld, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, c3: { value: new THREE.Color(c3) }, on: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, on; uniform vec3 c1, c2, c3; uniform sampler2D uFeld; varying vec2 vU; void main(){ vec2 p = (vU - 0.5) * 2.0; float d = length(p), w = atan(p.y, p.x); vec2 q = vec2(w * 0.4775 + d * 0.9 - t * 0.06, log(d + 0.06) * 0.42 + t * 0.10); float a = texture2D(uFeld, q * vec2(1.0, 1.0)).g, b = texture2D(uFeld, vec2(w * 0.9549 - d * 1.3 + t * 0.09, log(d + 0.05) * 0.8 + t * 0.21)).b, arm = 0.5 + 0.5 * sin(w * 3.0 + log(d + 0.03) * 5.5 + t * 1.6);
      vec3 c = mix(c1 * 0.35, c2, clamp(a * 0.9 + arm * 0.35 - 0.25, 0.0, 1.0)); c += c3 * pow(clamp(b * 0.75 + arm * 0.35, 0.0, 1.0), 4.0) * 0.8 + c3 * exp(-d * 5.0) * 0.8 + c2 * smoothstep(0.62, 0.95, d) * 0.9; float al = smoothstep(1.0, 0.90, d + (a - 0.5) * 0.10) * (0.80 + 0.2 * a) * on; gl_FragColor = vec4(c, al); }` });
  fest('Ankunft', L.arrival.x, y0, L.arrival.z, Math.PI); const ad = new THREE.Mesh(new THREE.CircleGeometry(1, 48), portal(0x2a1260, 0x7a4cf0, 0xe0ccff)); ad.scale.set(1.86, 2.3, 1); ad.position.set(L.arrival.x, y0 + 2.25, L.arrival.z - 0.05); ad.rotation.y = Math.PI; ad.material.uniforms.on.value = 0.72; ad.renderOrder = 5; group.add(ad); licht.push({ x: L.arrival.x, y: y0 + 2.2, z: L.arrival.z - 1.2, r: 6.5, c: [0.55, 0.30, 1.1] });
  const ey = Math.atan2(-L.exit.x, -L.exit.z); setze(A, 'Heimkehr', L.exit.x, 0, L.exit.z, ey, 1, 'exit'); const exit = new THREE.Group(); exit.position.set(L.exit.x, 0, L.exit.z); exit.rotation.y = ey; group.add(exit);
  const heim = portalauftritt(exit, { ort: V(0, 2.2, 0), bodenY: 2.2, r: 1.80, hoch: 1.22, farben: [0x01201c, 0x18a084, 0xb4ffe6], runen: 18, vor: 0.55, leicht: istLeicht() }), heimAuf = aufstieg(exit, { tiefe: 5.6, dauer: 2.8, rucke: 4, breite: 2.3, farbe: 0xff7a30, staub: 0xff8a40, leicht: istLeicht() }); heimAuf.zu();   // Bogen steigt aus dem Fels, dann zündet das Portal (tore.js)
  const exitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x7affd0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.55 })); exitGlow.scale.setScalar(7); exitGlow.position.y = 2.2; exit.add(exitGlow);

  // ---- Einrichtung (Plätze wie bisher)
  const sockel = (key, x, y, z, yaw, s, rad, B = F) => { setze(A, 'Sockel', x, y, z, yaw, V(rad, 1, rad)); setze(B, key, x, y, z, yaw, s); };
  // Dieselben Helfer für Plätze aus der ersten Fassung (umgerechnet mit L.neu; y = null: auf den Boden)
  const alt = (fn) => (key, x, y, z, ...o) => { const [a, b] = N(x, z); fn(key, a, y ?? L.heightAt(a, b), b, ...o); }, festN = alt(fest), grossN = alt(gross), sockelN = alt(sockel), flammeN = (x, y, z, ...o) => { const [a, b] = N(x, z); flamme(a, y, b, ...o); };
  if (L.room) {
    const R = L.room; for (const k of [-1, 1]) { fest('Becken', R.x + k * 4.2, y0, R.z - 2.5, 0, 1.1); fest('Banner', R.x + k * 4.4, y0, R.z + 6.1, Math.atan2(-k * 4.4, -6.1), V(1, 0.9, 1)); flamme(R.x + k * 4.2, y0 + 2.0, R.z - 2.5, 9, 1.1); }
    for (const [n, dx, dz, rot, sc] of [['Schaedel', -5.8, 2.5, 0.6, 1.2], ['Urne', 6.2, 1.8, 0.3, 1.1], ['Truemmer', -6.6, -1.4, 1.2, 0.9], ['Helm', 5.0, -4.3, 2, 1.0], ['Klinge', -4.6, -4.4, 0.8, 1], ['Glutpilz', 7.6, -1.6, 0.4, 0.8], ['Glutpilz', -7.4, 0.6, 2.2, 0.7], ['Aschefarn', -7.2, 3.6, 1, 0.9], ['Aschefarn', 7.3, 3.2, 3, 0.8]]) fest(n, R.x + dx, y0, R.z + dz, rot, sc);
    for (const [x, z, n, rot, sc] of L.gangDeco || []) fest(n, x, y0, z, rot, sc);
    // Einrichtung der Gänge (layout5.js): kipp lehnt ein Stück an die Wand, hoch hängt es an die Decke
    for (const o of L.gangSchmuck || []) { if (o.kipp && lib['GT_' + o.n]) F.add('GT_' + o.n, new THREE.Matrix4().compose(V(o.x, y0 + (o.y || 0) + (o.hoch || 0), o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.kipp, o.rot, 0, 'YXZ')), V(o.s, o.s, o.s))); else fest(o.n, o.x, y0 + (o.hoch || 0), o.z, o.rot, o.s); }
    for (const [x, y, z, r, c] of L.gangLicht || []) licht.push({ x, y, z, r, c });
  }
  for (const [n, x, z, rot, s] of [['Schaedel', -4.5, 63, 0.6, 1.3], ['Schaedel', 2.6, 41.8, 2, 1.2], ['Truemmer', 5.2, 63.9, 0.4, 1], ['Urne', -5.6, 64.8, 0, 1], ['Truemmer', -4.3, 36.8, 2, 1], ['Helm', -4.6, 61, 0.66, 0.97], ['Splitter', -3.7, 62, 0.36, 0.83], ['Klinge', -5.1, 59.9, 0.47, 0.86], ['Lilie', -5.74, 63.74, 0.29, 0.69], ['Splitter', 4.7, 61.5, 0.23, 0.7], ['Schaedel', 4.6, 60.1, 0.62, 0.94], ['Lilie', -2.9, 35.5, 2.11, 0.74], ['Splitter', 3.5, 43, 0.6, 0.75], ['Aschefarn', 5.9, 65.6, 1, 0.8], ['Glutpilz', -6.6, 60.6, 2, 0.7], ['Aschefarn', 5.3, 42.6, 3, 0.75], ...(KRONE ? [] : [['Schaedel', -3, 20.5, 1, 1.4], ['Schaedel', 9, -6, 4, 1], ['Schaedel', -11, 4, 2, 1]])]) festN(n, x, null, z, rot, s);
  if (KRONE) for (const [n, x, z, rot, s] of L.arenaDeko) fest(n, x, BODEN5, z, rot, s);
  const bz = (L.dams[1].z0 + L.dams[1].z1) / 2, by = L.pathY(bz); gross('DammTor', 0, by - 0.11, bz);
  for (const k of [-1, 1]) {
    gross('Sockel', k * 3.48, by - 0.10, bz, k, V(1.12, 1, 1.12)); fest('Kaefig', k * 2.08, by + 5.786, bz, 0, 0.836); licht.push({ x: k * 2.08, y: by + 3.9, z: bz, r: 5, c: [0.42, 0.22, 0.85] });
    sockelN('Banner', k * 4.76, L.ledge.y + 0.21, 55.01, -k * 0.42, 1.12, 0.86); sockelN('Banner', k * 4.12, L.island.y + 0.25, 33.16, -k * 0.33, 0.92, 0.82);
    if (!KRONE) { sockelN('Becken', k * 5.61, 0.66, 24.76, 0, 1.32, 1.72); flammeN(k * 5.61, 2.6, 24.76, 9, 1.1); sockelN('Siegel', k * 11.06, 0.58, -23.76, -k * 0.48, 1.28, 1.75); const [x, z] = N(k * 11.06, -23.76); licht.push({ x, y: 3.5, z, r: 5, c: [0.4, 0.2, 0.8] });
    grossN('Turm', k * 18, LAVA_Y - 0.28, -30, -k * 0.46, 1.54); grossN('Turm', k * 17, LAVA_Y - 0.28, 34, -k * 0.42, 1.23); for (const [tx, tz, hf, hl, rl] of [[18, -30, 20, 17, 14], [17, 34, 15.5, 13, 12]]) { const [x, z] = N(k * tx, tz); flames.push(x, LAVA_Y + hf, z); licht.push({ x, y: hl, z, r: rl, c: WARM }); }
    grossN('Schlot', k * 10.45, LAVA_Y - 0.24, 26, k, 1.91); }
    if (FEST) gross('Rippen', k * 14.2, LAVA_Y - 0.17, 39.5, -k * 0.67, 2.4); else grossN('Rippen', k * 12.7, LAVA_Y - 0.17, 44.8, -k * 0.67, 2.63); festN('Druse', k * 6.58, L.ledge.y - 0.12, 61.54, k, 1.31); festN('Lilie', k * 6.1, L.ledge.y, 59.3, k, 0.72);
    sockelN('Stalagmit', k * 8.15, 0.42, 38.85, k, 1.49, 1.75); festN('Druse', k * 7.58, 0.46, 39.58, k, 0.88); festN('Lilie', k * 5.6, L.island.y, 41.4, k, 0.84); grossN('Rad', k * 26, 20.15, -29, -k * 0.72, 1.48); grossN('Kettenzug', k * 26, 20.15 + 25.5, -29, -k * 0.72, V(1.25, 1.02, 1.25));
    // Kettengeländer an den Dämmen
    for (const d of L.dams) { const n = Math.floor((d.z1 - d.z0 - 1.4) / 1.8), z0 = (d.z0 + d.z1) / 2 - n * 0.9; for (let i = 0; i <= n; i++) { const z = z0 + i * 1.8, y = L.pathY(z), nah = L.dams[1] === d && Math.abs(z - bz) < 1.3; if (KRONE && z < 32.4) continue; if (!nah) fest('Pfosten', k * (L.HW + 0.30), y, z, 0, 1); if (i < n && !(L.dams[1] === d && Math.abs(z + 0.9 - bz) < 1.9)) { const ym = L.pathY(z + 0.9), st = Math.atan2(L.pathY(z + 1.8) - y, 1.8), q = new THREE.Matrix4().compose(V(k * (L.HW + 0.30), ym, z + 0.9), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, st, 'YXZ')), V(1, 1, 1)); if (lib.GT_Gelaender) F.add('GT_Gelaender', q); } } }
    // verkohlte Gärten auf kleinen Inseln im See
    for (const [xa, za, y, s, n] of [[9.6, 52.5, 0.2, 1.7, 1], ...(FEST ? [] : [[13.6, 60.5, 1.0, 2.0, 2]]), [13.2, 30.5, -0.5, 1.6, 2], ...(KRONE ? [] : [[29, 8, -0.6, 2.1, 1], [28.5, -13, -0.4, 1.9, 2]])]) { const [X, z] = N(k * xa, za), w = k * 1.3 + za; gross('Sockel', X, y, z, w, V(s, 1, s)); gross('Glutbaum' + n, X, y - 0.06, z, w, 0.95 + s * 0.12); const oben = saeulen('Sockel', lage(X, y, z, w, V(s, 1, s))); for (const [n, a, sc] of [['Glutpilz', 0.92, 0.9], ['Aschefarn', -0.71, 1]]) { const q = oben(X, z, a, s); if (q) fest(n, q[0], q[1] - 0.03, q[2], w, sc); } }
  }
  if (!KRONE) { grossN('Thronfels', 0, 0.32, -34, 0, 1); grossN('Thron', 0, 0.32, -34, 0, 2.48); for (const k of [-1, 1]) flammeN(k * 6.3, 5.2, -29.2, 9, 1.1); grossN('Rad', 0, 27.8, -34, 0, 2.08); grossN('Kettenzug', 0, 27.8 + 27, -34, 0, V(1.4, 1.1, 1.4)); }
  { const deco = makeRng(L.seed ^ 0xab74); for (let i = 0; i < (fein ? 44 : 24); i++) { const a = deco() * 6.283, d = PLAT_R + 5 + deco() * 28, x = d * Math.sin(a), z = d * Math.cos(a); if ((z > 19 && Math.abs(x) < 12) || z > 50 && Math.abs(x) < 17 || (z < -21 && Math.abs(x) < 14) || imFall(x, z, 3) || imRang(x, z, 0) || imBau(x, z, 1.5)) continue; fest(i % 4 === 0 ? 'Geysir' : 'Scholle', x, LAVA_Y, z, a, 0.76 + deco() * 1.14); } }
  if (!FEST) { const y = 2.8, [ax, az] = N(9.38, 58.74), mit = (fn) => (key, x, h, z, ...o) => fn(key, x + ax - 9.38, h, z + az - 58.74, ...o), sockelG = mit(sockel), festG = mit(fest); sockelG('Altar', 9.38, y, 58.74, -1.23, 1.42, 3.3); festG('Ei', 9.38, y + 1.649, 58.74, -1.23, 1.39); festG('Kelch', 9.16, y + 1.649, 59.42, -0.8, 0.73); festG('Amboss', 8.111, y, 57.22, -0.8, 1.16); festG('Hammer', 8.06, y + 0.99, 57.23, -0.81, 0.69); festG('Schild', 8.23, y, 60.06, -1.28, 0.97); festG('Splitter', 7.23, y, 59.21, 0.21, 0.811); festG('Becken', 10.47, y, 57.32, 0, 0.92); flamme(10.47 + ax - 9.38, y + 1.8, 57.32 + az - 58.74, 7); }
  if (FEST) { for (const q of L.festlicht) licht.push(q); for (const f of L.festfeuer) if (f.b > 1.6) licht.push({ x: f.x, y: f.y + 1, z: f.z, r: 13, c: WARM.map(c => c * 1.1) }); }
  const burg = FEST ? baueStadt5(L, group, { verdeckt: sicht.verdeckt, nurHalle, leicht: !fein }) : null;
  U.licht.value?.dispose(); U.richt.value?.dispose(); [U.licht.value, U.richt.value] = lichtkarte(licht); const flameGlow = leuchten(flames, 0xff9a40, 1.9, 0.75, group);
  F.build(group); W.build(group); const eigen = A.build(group).find(c => c.key === 'exit')?.group;

  // Weiche Kontaktschatten
  {
    const pos = [], idx = [], al = [], schatten = (x, y, z, rx, rz = rx) => { const o = al.length / 4; pos.push(x, y + 0.016, z); al.push(0, 0, 0, 0.72); for (let j = 0; j < 14; j++) { const a = j * Math.PI / 7; pos.push(x + rx * Math.sin(a), y + 0.016, z + rz * Math.cos(a)); al.push(0, 0, 0, 0); idx.push(o, o + j + 1, o + 1 + (j + 1) % 14); } };
    const boden = (x, z) => z > 79 ? y0 + 0.006 : L.heightAt(x, z), mal = (n, x, y, z, yaw, k) => { const B = lib['GT_' + n]?.box; if (!B || Math.abs(y - boden(x, z)) > 0.16) return; const c = Math.cos(yaw), w = Math.sin(yaw), kx = k.x ?? k, kz = k.z ?? k, mx = (B.min.x + B.max.x) / 2 * kx, mz = (B.min.z + B.max.z) / 2 * kz, hx = (B.max.x - B.min.x) / 2 * kx, hz = (B.max.z - B.min.z) / 2 * kz, X = x + mx * c + mz * w, Z = z - mx * w + mz * c, q = /Banner|Fackel|farn|Lilie/.test(n) ? 0.8 : 1.3, m = 0.10; schatten(X, boden(X, Z), Z, q * Math.hypot(hx * c, hz * w) + m, q * Math.hypot(hx * w, hz * c) + m); };
    for (const [n, x, y, z, yaw = 0, k = 1] of steht) mal(n, x, y, z, yaw, k); for (const o of L.gangSchmuck || []) if (o.kipp) mal(o.n, o.x, y0, o.z, o.rot, o.s);
    if (!KRONE) schatten(L.bossChest.x, 0, L.bossChest.z, 1.1); for (const c of L.chests) schatten(c.x, L.heightAt(c.x, c.z), c.z, 1.1);
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(al, 4)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.matrixAutoUpdate = false; m.renderOrder = 2; group.add(m);
  }
  // ---- Licht für Kreaturen und Bausteine
  const hemi = new THREE.HemisphereLight(0x9a90ae, 0xff7c40, 2.5), sun = new THREE.DirectionalLight(0xffcfae, 1.25), core = new THREE.PointLight(0xff5a20, 9, 60, 1.1); sun.position.set(10, 40, 25); core.position.set(0, 9, 0); group.add(hemi, sun, core);

  const wetter = hatHimmel(['dunst']) ? new Wetter(group, { leicht: istLeicht(), karte: false, wind: [0.5, 0.25], sonne: [0, -1, 0] }) : null, LUFT5 = { sonne: [0, -1, 0], glut: 0.16, farbe: [1.0, 0.34, 0.08], schaerfe: 1.3 };
  wetter?.glut({ n: 260, hoehe: 13, tempo: 1.1 }).staub({ n: 260, farbe: [0.40, 0.31, 0.30], hell: 0.3, asche: true, groesse: 0.011, hoehe: 9, dichte: 0.85 }).schwaden({ n: 44, farbe: [0.46, 0.17, 0.09], dichte: 0.44, hoehe: 1.9, breite: 5, B: 56, y: 0.05, licht: 0.4 }).decke({ y: 35, sack: 7, R: 72, farbe: [0.20, 0.10, 0.10], hell: [1.0, 0.36, 0.10], glut: 0.75, dichte: 0.80, mass: 0.0080, zug: [0.010, 0.005], dreht: 0.010 });
  // ---- Laufzeit
  const arenaBau = Array.isArray(L.arenaBau) ? L.arenaBau : L.arenaBau?.teile || [];   // Fontänen, Runenwelle und Augenfeuer beim Stufenwechsel (ausbruch.js); die Augen gehören zum Riesenschädel der Arena
  const ausbruch = lavaausbruch(group, { R: PLAT_R, y: LAVA_Y, leicht: !fein, frei: (x, z) => !L.walk(x, z, 3) && !imFall(x, z, 4) && !imBau(x, z, 2) && !arenaBau.some(o => Math.hypot(o.x - x, o.z - z) < 3.4), augen: arenaDa(5) ? [-1, 1].map(s => ({ x: s * 6.7, y: 12.7, z: -40.2, r: 1.45 })) : [] });
  let heatT = 1, exitOn = 0, exitTarget = 0, emit = 0; const tmp = V(), zeige = (an) => { exit.visible = an; if (eigen) eigen.visible = an; }, heb = () => { if (!eigen) return; eigen.position.set(exit.position.x - L.exit.x, exit.position.y, exit.position.z - L.exit.z); eigen.updateMatrix(); eigen.updateMatrixWorld(true); };
  const world = {
    group, fog: new THREE.Fog(fogColor.getHex(), 38, 205), background: new THREE.Color(0x2a0d07), falls,
    reset() { ausbruch.zu(); heatT = 1; U.heat.value = 1; exitOn = exitTarget = 0; heim.zu(); heimAuf.zu(); zeige(false); },
    dispose() { disposeGroup(group); },
    onObj(ev) { if (ev.k === 'l3portal') { ausbruch.ende(); exitTarget = 1; zeige(true); heimAuf.auf(); heb(); } else if (ev.k === 'l3phase') { heatT = 1 + ev.p * 0.55; if (ev.p > 0) ausbruch.los(ev.p); else ausbruch.ende(); } },
    update(dt, t, camPos, fx) {
      nimmLuft(wetter ? { ...LUFT5, glut: 0.16 + (U.heat.value - 1) * 0.14 } : null, t); wetter?.update(dt, t, camPos);
      FROST.value = 0; RFT.value = t; halle.visible = sicht.halle(camPos.x, camPos.z); U.heat.value += (heatT + ausbruch.puls * 0.7 - U.heat.value) * Math.min(1, dt * (ausbruch.puls > 0 ? 2.4 : 0.8)); ausbruch.update(dt, t);
      if (exitTarget) { if (heimAuf.k < 1 || !heim.an || exitOn < 1) { heimAuf.update(dt, t, fx); heb(); } if (heimAuf.k >= 1) heim.auf(); heim.update(dt, t, fx); } exitOn = Math.min(1, heim.offen); exitGlow.material.opacity = exitOn * (0.26 + Math.sin(t * 3) * 0.06);
      krone?.update(dt, t, camPos); if (burg) { burg.gruppe.visible = halle.visible || camPos.z < 100; burg.update(dt, t, camPos, fx); } glowBig.material.opacity = 0.26 + Math.sin(t * 1.7) * 0.04 + (U.heat.value - 1) * 0.12; flameGlow.material.size = 1.9 + Math.sin(t * 13) * 0.12 + Math.sin(t * 31) * 0.06; core.intensity = 6 + U.heat.value * 3 + Math.sin(t * 2.3) * 1.2;
      if (!fx) return; emit += dt * 14 * Q; let n = Math.floor(emit); emit -= n;
      while (n-- > 0) { const p = L.pools[Math.floor(Math.random() * L.pools.length)]; if (Math.random() < 0.6 && Math.hypot(p.x - camPos.x, p.z - camPos.z) < 28) { const a = Math.random() * 6.283, d = Math.random() * p.r * 0.85; fx.emit(tmp.set(p.x + Math.cos(a) * d, 0.1, p.z + Math.sin(a) * d), 2, Math.random() < 0.5 ? 0xff7a20 : 0xffc050, { speed: 1.1, life: 0.9, gravity: 2.4, spread: 0.6, dir: V(0, 1.4, 0) }); } }
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 9) fx.emit(tmp.set(flames[i * 3], flames[i * 3 + 1] - 0.1, flames[i * 3 + 2]), 1, 0xffa040, { speed: 0.4, life: 0.6, gravity: -2 });
    },
  };
  world.reset(); return world;
}
