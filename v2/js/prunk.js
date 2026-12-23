// Prunk-Skins: Alles, was ein kaufbarer Skin außer seinem Modell mitbringt – leuchtender Körper, Bodenkreis, schwebende Teilchen, Laufspur,
// Zauberstoß und Auftritt in der Lichtsäule. Daten je Skin in prunkdaten.js, Bilder in assets/magier/prunk (Teile.webp, Kreise.webp).
// Alles läuft auf der Grafikkarte: Der Prozessor schreibt nur neue Spuren und ein paar Zahlen je Figur. Zwei Zeichenaufrufe je Figur (Kreise
// und Säule, Teilchen). Mitspieler sehen dasselbe ohne eigene Netznachricht: Aussehen, Zauber und Gang sind schon Teil der Haltung.
import * as THREE from 'three';
import { PRUNK, TEILE, KREISE } from './prunkdaten.js';

const jetzt = () => performance.now() / 1000 % 4096, ZEIT = { value: 0 };
const leer = (n) => { const t = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; t.name = n; return t; };
const BILD = { teile: { value: null }, kreise: { value: null } }; let laden = null, LEICHT = false;
// Bilderbogen (Kacheln nebeneinander) als Stapel: jede Kachel wiederholt sich für sich und hat eigene Verkleinerungen
async function stapel(url, b, h, n, rg) {
  const im = await new THREE.ImageLoader().loadAsync(url), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height).data, sp = c.width / b, k = rg ? 2 : 4, A = new Uint8Array(b * h * n * k);
  for (let i = 0; i < n; i++) { const x0 = i % sp * b, y0 = Math.floor(i / sp) * h; for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const q = ((y0 + (rg ? h - 1 - y : y)) * c.width + x0 + x) * 4, z = ((i * h + y) * b + x) * k; for (let e = 0; e < k; e++) A[z + e] = D[q + e]; } }
  c.width = 0; const t = new THREE.DataArrayTexture(A, b, h, n); t.format = rg ? THREE.RGFormat : THREE.RGBAFormat; t.wrapS = rg ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = LEICHT ? 2 : 4; t.userData.shared = true; t.needsUpdate = true; return t;
}
export function ladePrunk(leicht) {
  LEICHT = leicht; BILD.teile.value ||= leer('teile'); BILD.kreise.value ||= leer('kreise');
  return laden ||= Promise.all([stapel('assets/magier/prunk/Teile.webp', 128, 128, TEILE.length, true), stapel('assets/magier/prunk/Kreise.webp', 256, 128, Object.keys(KREISE).length, false)]).then(([a, b]) => { BILD.teile.value = a; BILD.kreise.value = b; return true; }).catch((e) => { console.warn('Bilder der Prunk-Skins fehlen, die Effekte bleiben aus', e); return false; });
}
export const prunkVon = (name, skin) => PRUNK[`${name}_${skin}`] ? `${name}_${skin}` : null;
export const prunkDatei = (key, leicht) => `assets/magier/prunk/${key}${leicht ? '_mobil' : ''}.glb`;

// ================================================================ Körper
// Eigenlicht und Lichtsaum, pulsierende Glut, ein Glanz, der über die Figur wandert, Schillern (Perlmutt) und das Erscheinen im Licht:
// Was noch über der Lichtkante liegt, zieht sich auf ihre Spitze zusammen und wächst mit ihr nach oben.
const koerperU = (d) => ({ uPt: ZEIT, uPa: { value: new THREE.Color(d.f[1]) }, uPk: { value: new THREE.Color(d.f[2]) }, uPs: { value: 0 }, uPf: { value: 9 }, uSch: { value: d.schiller || 0 } });
const koerperShader = (U) => (s) => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPf; varying vec3 vPo;')
    .replace('#include <project_vertex>', `vPo = transformed;\n  if (uPf < 8.0) { float q = smoothstep(uPf + 0.12, uPf - 0.30, transformed.y); transformed.xz *= q; transformed.y = min(transformed.y, uPf + 0.12); }\n#include <project_vertex>`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPt, uPs, uPf, uSch; uniform vec3 uPa, uPk; varying vec3 vPo;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= 1.12 + 0.30 * sin(uPt * 2.3 + vPo.y * 3.5) + 1.7 * uPs;')
    .replace('#include <opaque_fragment>', `{
    vec3 pg = diffuseColor.rgb; float pr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
    outgoingLight += pg * (0.20 + 0.55 * pr) + uPa * pr * (0.22 + 0.9 * uPs);
    float pb = vPo.y * 0.62 + vPo.x * 0.42 - fract(uPt * 0.115) * 5.2 + 1.2; outgoingLight += (pg * 1.1 + uPk * 0.16) * smoothstep(0.15, 0.0, abs(pb)) * 0.75;
    if (uSch > 0.0) { vec3 pi = 0.5 + 0.5 * cos(6.2832 * (pr * 1.25 + vPo.y * 0.42 + vPo.x * 0.22 + uPt * 0.07 + vec3(0.0, 0.33, 0.67))); float ph = dot(outgoingLight, vec3(0.30, 0.55, 0.15)); outgoingLight = mix(outgoingLight, outgoingLight * 0.62 + pi * (0.10 + ph * 0.80), uSch * (0.14 + 0.52 * pr)); }
    if (uPf < 8.0) outgoingLight += (uPa * 0.75 + uPk * 0.22) * smoothstep(uPf - 0.55, uPf, vPo.y);
  }\n#include <opaque_fragment>`);
};
// Stoff eines Prunk-Modells mit eigenen Reglern (jede Figur erscheint und leuchtet für sich, der Shader ist für alle derselbe)
export function prunkStoff(vorlage, key) {
  const d = PRUNK[key], m = new THREE.MeshLambertMaterial({ map: vorlage.map, normalMap: vorlage.normalMap || null, emissiveMap: vorlage.emissiveMap || null, emissive: vorlage.emissiveMap ? 0xffffff : 0, name: 'Runes' });
  if (vorlage.normalScale) m.normalScale.copy(vorlage.normalScale); m.userData.prunk = koerperU(d); m.onBeforeCompile = koerperShader(m.userData.prunk); m.customProgramCacheKey = () => 'prunk'; return m;
}

// ================================================================ Teilchen
// Art der Bewegung: 0 steigt, 1 fällt, 2 kreist · Größe · deckt (1 = fester Stoff, 0 = reines Licht) · eigene Farben [dunkel, hell]
const STOFF = {
  flamme: [0, 0.17, 0.25], funke: [0, 0.075, 0], funkgold: [0, 0.15, 0], stern: [0, 0.095, 0.4], blatt: [1, 0.12, 1, ['#1c7a34', '#c8ff8a']], ahorn: [1, 0.15, 1, ['#b82a0c', '#ffb43a']], bluete: [1, 0.105, 1, ['#ff4a98', '#ffc4dc']], rosenblatt: [1, 0.11, 1, ['#7a0820', '#ff5a78']],
  feder: [1, 0.17, 1, ['#a898e0', '#ffffff']], rabenfeder: [1, 0.19, 1, ['#0a1030', '#6a8cf0'], 'feder'], federglut: [0, 0.18, 0.6, ['#e83204', '#ffe48a'], 'feder'], splitter: [2, 0.14, 0.6], zahnrad: [2, 0.15, 1, ['#8a4a14', '#ffd88a']], blase: [0, 0.10, 0.15], blitz: [2, 0.22, 0], rune: [0, 0.14, 0.1], gift: [0, 0.13, 0.35],
  fledermaus: [2, 0.26, 1, ['#12060f', '#7a1c34', '#ffd0a0']], seele: [0, 0.19, 0.3], schatten: [0, 0.34, 0.75], perle: [0, 0.075, 1, ['#d88ab8', '#ffffff']], flocke: [1, 0.10, 0.3], herz: [0, 0.10, 1, ['#ff2a78', '#ffd8ea']], muenze: [1, 0.10, 1, ['#a86414', '#ffec90']], klee: [1, 0.12, 1, ['#0c8a2c', '#b4ff80']], bonbon: [1, 0.13, 1, ['#ff1f78', '#ffc0da']], spore: [0, 0.11, 0.1],
  wasser: [0, 0.16, 0.2, null, 'blase'], netz: [2, 0.20, 0.3],
};
// Laufspur: Art (0 liegt, 1 steht und züngelt, 2 Wolke) · Größe · Abstand der Abdrücke · Dauer · Streuung seitlich · Farben
const SPUR = {
  flamme: [1, 0.30, 0.15, 1.1, 0.13], blatt: [0, 0.17, 0.13, 3.0, 0.24], kristall: [1, 0.34, 0.27, 2.2, 0.16], uhr: [0, 0.46, 0.50, 2.4, 0], stern: [0, 0.15, 0.10, 2.4, 0.26], blase: [2, 0.13, 0.10, 1.6, 0.20], blitz: [0, 0.42, 0.24, 0.8, 0.12], lava: [0, 0.55, 0.28, 2.8, 0.05], runen: [0, 0.50, 0.52, 2.6, 0], gift: [2, 0.24, 0.13, 1.7, 0.16],
  schatten: [2, 0.52, 0.17, 1.6, 0.10], feder: [0, 0.22, 0.17, 3.0, 0.24], rabenfeder: [0, 0.25, 0.16, 3.0, 0.24], seele: [1, 0.26, 0.24, 1.5, 0.18], wasser: [0, 0.60, 0.30, 1.8, 0.09], flocke: [0, 0.18, 0.12, 2.8, 0.26], pfote: [0, 0.17, 0.27, 3.6, 0.10], rosenblatt: [0, 0.15, 0.12, 3.0, 0.24], netz: [0, 0.58, 0.40, 3.0, 0.06], nordlicht: [1, 0.72, 0.16, 1.8, 0.08],
  bluete: [0, 0.14, 0.10, 3.0, 0.26], ahorn: [0, 0.20, 0.14, 3.0, 0.24], spore: [2, 0.17, 0.11, 2.0, 0.22], regenbogen: [3, 0.46, 0.15, 2.4, 0], sand: [2, 0.46, 0.15, 1.3, 0.12], bonbon: [0, 0.17, 0.18, 3.0, 0.22],
};
const kachel = (n) => Math.max(0, TEILE.indexOf(STOFF[n]?.[4] || (TEILE.includes(n) ? n : 'glanz')));
// Leuchtfarben satter machen: helle Töne würden auf dem Schirm sonst zu Weiß
const satt = (c, l, s = 1.35) => { const f = new THREE.Color(c), h = f.getHSL({}, THREE.SRGBColorSpace); return f.setHSL(h.h, Math.min(1, h.s * s), Math.min(h.l, l), THREE.SRGBColorSpace); };
const farben = (d, n) => { const e = STOFF[n]?.[3]; return e ? [e[0], e[1], e[2] || e[1]].map(c => new THREE.Color(c)) : [satt(d.f[0], 0.50), satt(d.f[1], 0.60), satt(d.f[2], 0.88, 1)]; };
const TV = `attribute vec4 a0, a1, a2; uniform float uPt, uAn, uSelbst, uH; uniform vec4 uTeil, uStoss, uSpur, uOrt[2]; uniform vec3 uWind, uTf[3], uSf[3], uLf[3]; flat varying vec3 S, H, K; varying vec2 vU; flat varying vec3 vL; varying float vA;
vec2 dreh(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
void main(){
  vec2 q = position.xy; vU = uv; vA = 0.0; vL = vec3(0.0); float g = 0.0, w = 0.0; vec3 o = vec3(0.0); bool welt = false, flach = false; S = uTf[0]; H = uTf[1]; K = uTf[2];
  if (a0.x < 0.5) {                                  // schwebt um die Figur
    float art = uTeil.y, dauer = 2.4 + 2.2 * a0.z + art * 0.9, k = fract(uPt / dauer + a0.y), n = floor(uPt / dauer + a0.y), z = fract(sin((a0.w + n * 0.37) * 91.7) * 437.5), a = 6.2832 * (a0.w + z * 0.31), r, y;
    if (art < 0.5) { r = mix(0.78, 0.40 + 0.30 * z, k); y = 0.03 + uH * k * (0.55 + 0.55 * a0.z); a += k * 2.2; g = (0.55 + 0.75 * z) * smoothstep(0.0, 0.16, k) * (1.0 - 0.65 * k); }
    else if (art < 1.5) { r = 0.42 + 0.48 * z; y = uH * (1.08 + 0.1 * z) * (1.0 - k); a += k * 2.6 + sin(k * 9.0 + z * 6.0) * 0.25; r += sin(k * 8.0 + z * 9.0) * 0.07; g = 0.75 + 0.5 * a0.z; w = k * 7.0 * (z - 0.5) + z * 6.28; q.x *= 0.28 + 0.72 * abs(cos(k * 13.0 + z * 6.0)); }
    else { r = 0.66 + 0.26 * a0.z; a = 6.2832 * (a0.w + uPt * (0.05 + 0.06 * a0.y)); y = uH * (0.22 + 0.72 * a0.y) + 0.10 * sin(uPt * 1.3 + a0.w * 19.0); g = 0.75 + 0.55 * a0.z; k = 0.5; if (uTeil.w > 2.0) { q.x *= 0.45 + 0.55 * abs(sin(uPt * (7.0 + 4.0 * a0.z) + a0.w * 30.0)); w = 0.25 * sin(uPt * 1.7 + a0.w * 9.0); y += 0.05 * sin(uPt * 8.0 + a0.w * 30.0); } else w = uTeil.w * uPt * (a0.z - 0.5) * 2.0; }
    float vorn = smoothstep(0.35, 0.85, cos(a)); y *= 1.0 - 0.42 * vorn; if (uSelbst > 0.5) { y *= 0.42; r *= 0.95; }
    o = vec3(sin(a) * r, y, cos(a) * r) - uWind * (0.10 + 0.34 * k) * (0.6 + 0.6 * z); vA = smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.72, k) * uAn; vL = vec3(uTeil.x + (uTeil.w < 0.0 ? floor(a0.z * 4.0) : 0.0), uTeil.z, 0.0); }
  else if (a0.x < 2.5) {                             // springt beim Zaubern vom Stab
    vec4 u = uOrt[int(a0.x + 0.5) - 1]; float alt = (uPt - u.w) / (0.62 + 0.55 * a0.z); S = uSf[0]; H = uSf[1]; K = uSf[2];
    if (alt >= 0.0 && alt < 1.0) { float a = 6.2832 * a0.w, b = a0.y * 1.9 - 0.75; vec3 d = normalize(vec3(cos(a) * cos(b), sin(b) + 0.25, sin(a) * cos(b) * 0.7 + 0.45)); o = u.xyz + d * (1.0 - exp(-3.4 * alt)) * (0.45 + 0.65 * a0.z); o.y -= 0.35 * alt * alt; g = (0.7 + 0.9 * a0.y) * (1.0 - 0.6 * alt) * smoothstep(0.0, 0.08, alt); vA = smoothstep(1.0, 0.55, alt); w = a0.w * 6.28 + alt * 5.0 * (a0.z - 0.5) * uStoss.w; }
    vL = vec3(uStoss.x + (uStoss.w < 0.0 ? floor(a0.z * 4.0) : 0.0), uStoss.z, 0.0); }
  else {                                             // Abdruck am Boden, in Weltmaßen
    float alt = (uPt - a1.w) / uSpur.w, art = uSpur.y; S = uLf[0]; H = uLf[1]; K = uLf[2]; welt = true;
    if (alt >= 0.0 && alt < 1.0) { o = a1.xyz; vA = smoothstep(1.0, 0.5, alt) * uAn; g = 1.0; w = a2.x;
      if (art < 0.5 || art > 2.5) { flach = true; o.y += 0.022 + 0.004 * a0.y; g = art > 2.5 ? 1.0 : 0.35 + 0.65 * smoothstep(0.0, 0.10, alt); }
      else if (art < 1.5) { g = smoothstep(0.0, 0.14, alt) * mix(1.0, 0.45, alt) * (0.75 + 0.5 * a0.z); w = 0.10 * sin(uPt * 7.0 + a0.w * 40.0); q.y += 0.42; o.y += 0.02; }
      else { g = (0.55 + 0.75 * alt) * (0.75 + 0.5 * a0.z); o.y += 0.10 + alt * (0.25 + 0.35 * a0.y); w = a0.w * 6.28; } }
    vL = vec3(uSpur.x, uSpur.z, art > 2.5 ? 1.0 : 0.0); }
  float gr = a0.x < 0.5 ? uGr.x : a0.x < 2.5 ? uGr.y : uGr.z; q *= g * gr;
  vec4 p = welt ? vec4(o, 1.0) : modelMatrix * vec4(o, 1.0);
  if (flach) { q = dreh(q, w); p.xyz += vec3(q.x, 0.0, -q.y); p.y += dot(a2.yz, vec2(q.x, -q.y)); }
  vec4 mv = viewMatrix * p; if (!flach) mv.xy += dreh(q, w); vA *= smoothstep(34.0, 20.0, -mv.z) * smoothstep(0.12, 0.40, -mv.z);
  if (vA < 0.004) mv = vec4(0.0, 0.0, 1.0, 1.0); gl_Position = projectionMatrix * mv; if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`.replace('uniform vec3 uWind', 'uniform vec3 uGr, uWind');
const ENDE = `\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n`;
const TF = `precision highp sampler2DArray; uniform sampler2DArray tTeile; flat varying vec3 S, H, K; varying vec2 vU; flat varying vec3 vL; varying float vA;
void main(){
  vec3 c; float a, deckt = vL.y;
  if (vL.z > 0.5) { a = smoothstep(0.0, 0.10, vU.y) * smoothstep(1.0, 0.90, vU.y) * vA * 0.80; float s = 1.0 - vU.y; c = pow(clamp(vec3(abs(s * 6.0 - 3.0) - 1.0, 2.0 - abs(s * 6.0 - 2.0), 2.0 - abs(s * 6.0 - 4.0)) * vec3(1.0, 1.0, 1.0) + vec3(0.12, 0.06, 0.12), 0.0, 1.0), vec3(1.4)) * 0.85; deckt = 0.85; }
  else { vec2 q = texture(tTeile, vec3(vU, vL.x)).rg; a = q.g * vA; c = deckt > 0.9 ? mix(mix(S, H, smoothstep(0.12, 0.80, q.r)), K, smoothstep(0.80, 1.0, q.r)) : mix(mix(S, H, smoothstep(0.0, 0.55, q.r)), K, smoothstep(0.68, 1.02, q.r)); }
  if (a < 0.006) discard; gl_FragColor = vec4(c * mix(1.30, 1.0, deckt), 1.0);${ENDE}  gl_FragColor = vec4(gl_FragColor.rgb * a, a * deckt);
}`;

// ================================================================ Bodenkreis, Zauberkreis am Stab, Druckwelle und Lichtsäule
const KV = `attribute float art; attribute vec2 polar; varying vec2 vR; uniform float uPt, uAn, uAuf, uSelbst, uMass; uniform vec2 uNeig; uniform vec4 uOrt[2]; varying vec2 vP; flat varying float vArt; varying float vA, vS; flat varying float vK;
void main(){
  vS = 1.0; vP = position.xy; vR = polar; vArt = art; vK = 0.0; vec4 p; vA = uAn; bool boden = false;
  if (art < 0.5) { float e = clamp((uPt - uAuf) / 0.9, 0.0, 1.0); vK = e; p = modelMatrix * vec4(position.x * uMass, 0.024, -position.y * uMass, 1.0); boden = true; }
  else if (art < 1.5) { vec4 u = uOrt[0].w > uOrt[1].w ? uOrt[0] : uOrt[1]; vK = (uPt - u.w) / 0.55; if (vK < 0.0 || vK > 1.0) vA = 0.0; float r = 0.16 + 0.44 * (1.0 - exp(-5.0 * vK)); p = modelMatrix * vec4(u.xyz + vec3(position.xy * r, 0.16 + 0.10 * vK), 1.0); }
  else if (art < 2.5) { vec4 u = uOrt[0].w > uOrt[1].w ? uOrt[0] : uOrt[1]; float a = (uPt - u.w) / 0.70, b = (uPt - uAuf - 0.35) / 1.1; vK = b > 0.0 && b < 1.0 ? b : a; if (vK < 0.0 || vK > 1.0) vA = 0.0; float r = (b > 0.0 && b < 1.0 ? 2.6 : 1.7) * (0.25 + 0.75 * (1.0 - exp(-3.2 * vK))); p = modelMatrix * vec4(position.x * r, 0.030, -position.y * r, 1.0); boden = true; }
  else { vK = (uPt - uAuf) / 1.7; if (vK < 0.0 || vK > 1.0) vA = 0.0; float r = 0.80 * (1.0 - 0.35 * vK) * (art > 3.5 ? 0.62 : 1.0); p = modelMatrix * vec4(sin(position.x * 6.2832) * r, position.y * 3.3, cos(position.x * 6.2832) * r, 1.0); vec3 n = normalize(mat3(modelMatrix) * vec3(sin(position.x * 6.2832), 0.0, cos(position.x * 6.2832))); vec3 b = cameraPosition - p.xyz; b.y = 0.0; vS = abs(dot(n, normalize(b))); }
  if (boden) { vec3 m = modelMatrix[3].xyz; p.y += dot(uNeig, p.xz - m.xz); }
  vec4 mv = viewMatrix * p; vA *= smoothstep(38.0, 24.0, -mv.z); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
const KF = `precision highp sampler2DArray; uniform sampler2DArray tKreise; uniform float uPt, uSelbst; uniform vec4 uKreis; uniform vec3 uKf[3]; varying vec2 vP, vR; flat varying float vArt; varying float vA, vS; flat varying float vK;
vec3 lagen(vec3 tempo){ vec3 u = (vR.x + uPt * tempo) * uKreis.y; float v = clamp(vR.y, 0.004, 0.996); return vec3(texture(tKreise, vec3(u.x, v, uKreis.x)).r, texture(tKreise, vec3(u.y, v, uKreis.x)).g, texture(tKreise, vec3(u.z, v, uKreis.x)).b); }
void main(){
  float r = vR.y, D = 0.0; vec3 L = vec3(0.0);
  if (vArt < 0.5) { vec3 l = lagen(uKreis.z * mix(1.0, 0.4, uSelbst) * vec3(0.022, -0.036, 0.055)); float ein = smoothstep(vK * 1.15, vK * 1.15 - 0.14, r), puls = 0.78 + 0.22 * sin(uPt * 2.1 - r * 5.0), w = smoothstep(0.10, 0.0, abs(fract(uPt * 0.30) * 1.5 - r)); l *= ein * (puls + 0.7 * w);
    L = uKf[0] * l.x * 1.25 + uKf[1] * l.y * 1.15 + mix(uKf[1], uKf[2], 0.35) * l.z * 0.85 + uKf[1] * smoothstep(0.05, 0.0, abs(r - vK * 1.15)) * step(vK, 0.99); D = ein * max(uKreis.w * smoothstep(1.0, 0.45, r), 0.85 * clamp(max(l.x, max(l.y, l.z)), 0.0, 1.0)); float s = mix(1.0, 0.62, uSelbst); L *= s * (uKreis.z < 0.0 ? mix(0.55, 0.36, uSelbst) : 1.0); D *= s; }
  else if (vArt < 1.5) { vec3 l = lagen(vec3(0.5, -0.7, 1.1)); float f = (1.0 - vK) * (1.0 - vK) * smoothstep(0.0, 0.10, vK); L = (uKf[0] * l.x + uKf[1] * l.y + mix(uKf[1], uKf[2], 0.4) * l.z * smoothstep(0.0, 0.5, r)) * 1.35 * f + uKf[1] * exp(-r * 6.0) * 0.45 * f; D = 0.2 * f * max(l.x, l.y); }
  else if (vArt < 2.5) { float b = r - 0.90, w = b > 0.0 ? smoothstep(0.035, 0.0, b) : smoothstep(0.30, 0.0, -b) * smoothstep(0.30, 0.0, -b), f = 1.0 - vK; L = mix(uKf[1], uKf[2], w * w * w * 0.45) * w * f * f * 0.72; D = 0.22 * w * f; }
  else { float u = vP.x * 6.2832, z = vArt - 3.0, y = vP.y, s = 0.5 + 0.5 * sin(u * 9.0 + sin(y * 5.0 - uPt * 6.0) * 0.8 + z * 2.0), t = 0.5 + 0.5 * sin(u * 23.0 - uPt * 3.0), f = smoothstep(0.0, 0.10, vK) * pow(1.0 - vK, 1.6), a = pow(1.0 - y, 1.3) * f * (0.30 + 0.45 * s * s + 0.35 * t * s); a += f * 0.8 * smoothstep(0.05, 0.0, abs(y - fract(vK * 2.2 + z * 0.5))) * (1.0 - y); a *= vS * vS * vS; L = mix(uKf[1], uKf[2], z * 0.45 + 0.08) * a * 0.72; D = a * 0.16; }
  gl_FragColor = vec4(L, 1.0);${ENDE}  gl_FragColor = vec4(gl_FragColor.rgb * vA, clamp(D, 0.0, 1.0) * vA); if (gl_FragColor.a + gl_FragColor.r + gl_FragColor.g + gl_FragColor.b < 0.008) discard;
}`;
const MISCH = { transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };

// Formen: Kreise und Säule sind für alle Figuren gleich, Teilchen haben je Figur eigene Spurplätze
let KREISFORM = null; const RUHE = new Map();
function kreisform() {
  if (KREISFORM) return KREISFORM; const P = [], A = [], R = [], I = [];
  // Scheibe aus Ringen: Winkel und Radius stehen in den Ecken, der Pixel-Shader muss sie nicht ausrechnen
  const scheibe = (a, n = 64, L = [0, 0.10, 0.20, 0.34, 0.52, 0.74, 1]) => { const o = P.length / 3, b = n + 1; for (const r of L) for (let i = 0; i <= n; i++) { const w = i / n * Math.PI * 2; P.push(Math.sin(w) * r, Math.cos(w) * r, 0); R.push(i / n, r); A.push(a); } for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < n; i++) { const q = o + k * b + i; I.push(q, q + b + 1, q + b, q, q + 1, q + b + 1); } };
  scheibe(0); scheibe(2, 40, [0.52, 0.74, 1]); for (const a of [3, 4]) { const n = 24, o = P.length / 3; for (let i = 0; i <= n; i++) for (const y of [0, 1]) { P.push(i / n, y, 0); R.push(i / n, y); A.push(a); } for (let i = 0; i < n; i++) I.push(o + i * 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 3); } scheibe(1, 40);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('art', new THREE.Float32BufferAttribute(A, 1)); g.setAttribute('polar', new THREE.Float32BufferAttribute(R, 2)); g.setIndex(I); g.userData.shared = true; return KREISFORM = g;
}
const zahl = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function teilform(nT, nS, nL) {
  const g = new THREE.InstancedBufferGeometry(), n = nT + 2 * nS + nL, k = nT + '/' + nS + '/' + nL; g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  if (!RUHE.has(k)) { const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([i < nT ? 0 : i < nT + nS ? 1 : i < nT + 2 * nS ? 2 : 3, i < nT ? (i + zahl(i)) / nT : zahl(i), zahl(i + 500), i < nT ? (i * 0.618034) % 1 : zahl(i + 900)], i * 4); RUHE.set(k, A); }
  g.setAttribute('a0', new THREE.InstancedBufferAttribute(RUHE.get(k), 4)); const a1 = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4), a2 = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a1.setUsage(THREE.DynamicDrawUsage); a2.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a1', a1); g.setAttribute('a2', a2); g.instanceCount = n; return g;
}
const GRUND = { schatten: 0.55, galaxie: 0.60, blut: 0.52, netz: 0.55, mond: 0.50, runen: 0.46 }, W1 = new THREE.Vector3(), W2 = new THREE.Vector3(), QI = new THREE.Quaternion();

// Alle Effekte einer Figur. Hängt an ihrer Wurzel (Füße am Boden, Blick nach +z). selbst: die eigene Figur in der Ich-Sicht – kleiner, tiefer, ohne Säule
export class Prunk {
  constructor(key, { selbst = false, mass = 1.12 } = {}) {
    const d = this.daten = PRUNK[key]; this.key = key; this.selbst = selbst; this.root = new THREE.Group(); this.root.name = 'prunk'; const T = STOFF[d.teil], X = STOFF[d.stoss], L = SPUR[d.spur], fl = LEICHT, viel = selbst ? 0.45 : 1;
    this.nT = Math.round((T[0] === 2 ? (fl ? 9 : 16) : fl ? 22 : 54) * (d.teil === 'schatten' ? 0.5 : 1) * viel); this.nS = selbst ? 0 : fl ? 10 : 24; this.nL = fl ? 18 : 34; this.spur = L; this.an = 0; this.ziel = 1; this.i = 0; this.weit = 0; this.seite = 1; this.wind = new THREE.Vector3(); this.neig = new THREE.Vector2(); this.neigT = 0; this.letzte = null; this.licht = 0; this.slot = 0;
    const F = (n) => farben(d, n), dw = (n) => n === 'rune' ? -1 : n === 'fledermaus' ? 5 : STOFF[n]?.[0] === 2 ? 1 : 0; ladePrunk(LEICHT);
    this.uT = { uPt: ZEIT, tTeile: BILD.teile, uAn: { value: 0 }, uSelbst: { value: selbst ? 1 : 0 }, uH: { value: 2.0 }, uTeil: { value: new THREE.Vector4(kachel(d.teil), T[0], T[2], dw(d.teil)) }, uStoss: { value: new THREE.Vector4(kachel(d.stoss), 0, X[2], d.stoss === 'rune' ? -1 : 1) }, uSpur: { value: new THREE.Vector4(TEILE.includes(d.spur) ? TEILE.indexOf(d.spur) : kachel(d.spur), L[0], Math.max(0.6, STOFF[d.spur]?.[2] ?? 0), L[3]) }, uGr: { value: new THREE.Vector3(T[1], X[1] * (d.stoss === 'blitz' ? 0.5 : d.stoss === 'schatten' ? 0.7 : 1.0), L[1]) },
      uOrt: { value: [new THREE.Vector4(0, 1, 0, -99), new THREE.Vector4(0, 1, 0, -99)] }, uWind: { value: this.wind }, uTf: { value: F(d.teil) }, uSf: { value: F(d.stoss) }, uLf: { value: F(d.spur) } };
    this.uK = { uPt: ZEIT, tKreise: BILD.kreise, uAn: this.uT.uAn, uSelbst: this.uT.uSelbst, uAuf: { value: -99 }, uMass: { value: mass }, uNeig: { value: this.neig }, uOrt: this.uT.uOrt, uKreis: { value: new THREE.Vector4(Object.keys(KREISE).indexOf(d.boden), KREISE[d.boden], d.boden === 'galaxie' ? -1.6 : 1, GRUND[d.boden] ?? 0.40) }, uKf: { value: d.boden === 'schatten' || d.boden === 'blut' ? farben(d, '') : [satt(d.f[1], 0.60), satt(d.f[3], 0.60), satt(d.f[2], 0.86, 1)] } };
    this.kreise = new THREE.Mesh(kreisform(), new THREE.ShaderMaterial({ ...MISCH, name: 'Prunkkreise', uniforms: this.uK, vertexShader: KV, fragmentShader: KF })); this.teile = new THREE.Mesh(teilform(this.nT, this.nS, this.nL), new THREE.ShaderMaterial({ ...MISCH, name: 'Prunkteile', uniforms: this.uT, vertexShader: TV, fragmentShader: TF }));
    this.kreise.renderOrder = 3; this.teile.renderOrder = 5; for (const m of [this.kreise, this.teile]) { m.frustumCulled = false; m.raycast = () => {}; this.root.add(m); }
    ZEIT.value = jetzt();
  }
  // Erscheinen in der Lichtsäule: Kreis zeichnet sich, Figur wächst aus dem Boden ins Licht
  auftritt() { this.uK.uAuf.value = this.auf = jetzt(); this.ziel = 1; }
  // Zauberstoß: ort = Spitze des Stabs in Weltmaßen
  stoss(ort) { this.licht = 1; if (!ort) return; this.slot ^= 1; this.root.worldToLocal(W1.copy(ort)); this.uT.uOrt.value[this.slot].set(W1.x, W1.y, W1.z, jetzt()); }
  // boden(x, z): Bodenhöhe an dieser Stelle oder null; stoff: Material des Körpers; amBoden: keine Spuren im Sprung
  update(dt, { boden = null, stoff = null, amBoden = true, lebt = true } = {}) {
    const t = ZEIT.value = jetzt(), d = this.daten, L = this.spur; this.an += ((lebt ? this.ziel : 0) - this.an) * Math.min(1, dt * 4); this.uT.uAn.value = this.an; this.root.visible = this.an > 0.01; this.licht = Math.max(0, this.licht - dt * 1.9);
    if (stoff?.userData.prunk) { const U = stoff.userData.prunk, e = this.auf === undefined ? 9 : t - this.auf; U.uPs.value = this.licht * this.licht; U.uPf.value = e >= 0 && e < 1.15 ? -0.15 + 3.4 * Math.pow(e / 1.15, 1.25) : 9; }
    const o = this.root.getWorldPosition(W1); this.root.getWorldQuaternion(QI).invert();
    if (this.letzte && o.distanceToSquared(this.letzte) > 9) this.letzte = null;      // versetzt oder neu aufgetaucht: keine Spur quer durch die Welt
    if (!this.letzte) { this.letzte = o.clone(); this.abdruck = o.clone(); this.wind.set(0, 0, 0); this.neigT = 0; return; }
    W2.copy(o).sub(this.letzte).divideScalar(Math.max(dt, 1e-3)); W2.y = 0; if (W2.length() > 6) W2.setLength(6); this.wind.lerp(W2.applyQuaternion(QI), Math.min(1, dt * 5)); this.letzte.copy(o);
    if ((this.neigT -= dt) <= 0) { this.neigT = 0.12; const h = (x, z) => { const y = boden?.(o.x + x, o.z + z); return y == null || Math.abs(y - o.y) > 0.62 ? 0 : y - o.y; }, r = 0.7; this.neigZ = boden ? [THREE.MathUtils.clamp((h(r, 0) - h(-r, 0)) / (2 * r), -0.8, 0.8), THREE.MathUtils.clamp((h(0, r) - h(0, -r)) / (2 * r), -0.8, 0.8)] : [0, 0]; }
    const k = Math.min(1, dt * 9); this.neig.x += (this.neigZ[0] - this.neig.x) * k; this.neig.y += (this.neigZ[1] - this.neig.y) * k;
    const dx = o.x - this.abdruck.x, dz = o.z - this.abdruck.z, s = Math.hypot(dx, dz); if (!lebt || !amBoden) { if (s > 0.5) this.abdruck.copy(o); return; }
    if (s < L[2]) return; const a1 = this.teile.geometry.attributes.a1, a2 = this.teile.geometry.attributes.a2, n = Math.min(6, Math.floor(s / L[2])), yaw = Math.atan2(dx, dz), c0 = this.nT + 2 * this.nS;
    for (let j = 1; j <= n; j++) {
      const f = j / n, i = c0 + this.i, z = Math.random() - 0.5; this.i = (this.i + 1) % this.nL; this.seite = -this.seite; const q = d.spur === 'pfote' ? this.seite * L[4] : z * 2 * L[4], x = this.abdruck.x + dx * f + Math.cos(yaw) * q, w = this.abdruck.z + dz * f - Math.sin(yaw) * q, y = boden?.(x, w), h = y == null || Math.abs(y - o.y) > 0.8 ? this.abdruck.y + (o.y - this.abdruck.y) * f : y;
      a1.setXYZW(i, x, h, w, t - (1 - f) * dt); a2.setXYZW(i, L[0] === 3 ? yaw + Math.PI / 2 : d.spur === 'pfote' ? yaw + Math.PI : Math.random() * 6.28, this.neig.x, this.neig.y, 0); a1.addUpdateRange(i * 4, 4); a2.addUpdateRange(i * 4, 4);
    }
    a1.needsUpdate = a2.needsUpdate = true; this.abdruck.copy(o);
  }
  dispose() { this.root.removeFromParent(); this.kreise.material.dispose(); this.teile.material.dispose(); this.teile.geometry.dispose(); }
}

// Zum Vorwärmen: ein winziger Körper mit allen Bildarten und je ein Satz Effekte. So sind die Shader übersetzt, bevor der erste Skin erscheint
let MUSTER = null;
export function prunkMuster() {
  if (MUSTER) return MUSTER;
  const g = new THREE.BoxGeometry(0.01, 0.01, 0.01), n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); const w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
  const px = (c, farbe) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }, B = [px([128, 128, 128, 255], true), px([128, 128, 255, 255]), px([0, 0, 0, 255], true)], key = Object.keys(PRUNK)[0], m = prunkStoff({ map: B[0], normalMap: LEICHT ? null : B[1], emissiveMap: B[2] }, key);
  const o = new THREE.SkinnedMesh(g, m), b = new THREE.Bone(); o.add(b); o.bind(new THREE.Skeleton([b])); const G = new THREE.Group(), P = new Prunk(key); P.an = 1; P.uT.uAn.value = 1; G.name = 'prunkmuster'; G.add(o, P.root); G.scale.setScalar(0.01); G.position.y = -4; return MUSTER = G;
}
