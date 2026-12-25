// Runenkodex: das Zauberbuch am linken Griff (VR) und in der Hand der Mitspieler. Lederband, Schließen, Instrument und Fassungen kommen aus dem Kit
// sternenwerk.glb (Quelle: buch.py), das Pergament aus buchseite.webp. Drei Kapitel, gewählt durch Antippen eines Lesezeichens mit der Zauberstabspitze:
//   1 Zauber und Zustand: sechs Fassungen mit schwebenden Runen (ein Funke läuft die Rune in Zeichenrichtung ab; lädt ein Zauber nach, wird sie dunkel, der Ring füllt sich und die Sekunden stehen groß darüber),
//     rechts drei Glasröhren, Phiolen und Münze
//   2 Abenteuer: Die Landschaft der Ebene klappt aus den Seiten auf (dieselben Daten wie die Holo-Karte), daneben Ziel, Zeit und Orte
//   3 Zauberkunde: Wirkung, Kosten und Seltenheit der sechs Zauber
// Maße in Metern, Buch in xy, Seiten schauen nach +z. Texte werden nur neu gezeichnet, wenn sich etwas ändert.
import * as THREE from 'three';
import { gemein, Satz, WerkStueck, werkDa, werkStueck } from './sternenwerk.js';
import { kleineWelt } from './holomap.js';

const SB = 0.152, SH = 0.198, XG = 0.011, ZG = -0.012, TAU = Math.PI * 2, KAPITEL = 3, REITER = [0.060, 0, -0.060];
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); }, schwung = (x) => { x = klemm(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const seiteZ = (x) => -0.0016 - 0.0090 * Math.exp(-Math.abs(x) / 0.0105) - 0.0008 * (x / SB) ** 2;   // gleiche Rechnung in buch.py
const feder = (f, z, k, d, dt) => { f.v += (z - f.x) * k * dt; f.v *= Math.exp(-d * dt); f.x += f.v * dt; };
export const kodexDa = () => werkDa() && ['Buch', 'Buchwerk', 'Medaillon'].every(n => werkStueck(n));

// ---------------------------------------------------------------- Seiten: ein Netz für liegende und blätternde Seiten; der Shader biegt sie
let PAPIER = null, LEER = null, SEITE = null, ZIFFERN = null;
function papier() {
  if (PAPIER) return PAPIER; PAPIER = new THREE.TextureLoader().load(new URL('../assets/buchseite.webp', import.meta.url).href, undefined, undefined, () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 64; c.height = 4; g.fillStyle = '#ecdfc4'; g.fillRect(0, 0, 32, 4); g.fillStyle = '#000'; g.fillRect(32, 0, 32, 4); PAPIER.image = c; PAPIER.needsUpdate = true; }); PAPIER.anisotropy = 4;   // fehlt das Bild: schlichtes Pergament, damit der Text lesbar bleibt
  LEER = new THREE.DataTexture(new Uint8Array(4), 1, 1); LEER.needsUpdate = true; return PAPIER;
}
function seitenNetz() {
  if (SEITE) return SEITE; const n = 26, P = [], I = []; for (let i = 0; i <= n; i++) { const s = Math.pow(i / n, 1.35); P.push(s, 0, 0, s, 1, 0); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } }
  SEITE = new THREE.BufferGeometry(); SEITE.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); SEITE.setIndex(I); SEITE.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); return SEITE;
}
const SEITENSTOFF = (U, viele) => new THREE.ShaderMaterial({ name: 'Buchseite', uniforms: U, side: THREE.DoubleSide, fog: false, toneMapped: false, defines: viele ? { VIELE: 1 } : {},
  vertexShader: `
#ifdef VIELE
attribute vec2 aP;
#endif
uniform vec2 uP; uniform vec2 uFalz; varying vec2 vU; varying vec3 vN, vE;
void main() { float s = position.x, d = s * ${SB.toFixed(3)};
#ifdef VIELE
  float phi = aP.x, b = aP.y;
#else
  float phi = uP.x, b = uP.y;
#endif
  if (abs(b) < 0.004) b = 0.004; float t0 = phi - b * 0.35, t1 = t0 + b * s, r = ${SB.toFixed(3)} / b, w = abs(cos(phi)), dom = 0.0090 * (1.0 - exp(-d / 0.0105)) - 0.0008 * s * s;
  vec3 p = vec3(r * (sin(t1) - sin(t0)) + uFalz.x, (position.y - 0.5) * ${SH.toFixed(3)}, -r * (cos(t1) - cos(t0)) + dom * w + uFalz.y);
  float sl = (0.857 * exp(-d / 0.0105) - 0.0105 * s) * w; vec3 n = normalize(vec3(-sin(t1) - sl * sign(cos(phi)), 0.0, cos(t1) + 0.0001)); if (phi > 1.5708) n.x = -sin(t1) - sl;
  vU = vec2(s, position.y); vec4 q = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * n; vE = cameraPosition - q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  fragmentShader: `
uniform sampler2D uPapier, uVorn, uHinten; uniform samplerCube uUm; uniform float uT, uZeigV, uZeigH, uHell; varying vec2 vU; varying vec3 vN, vE;
vec3 um(vec3 r, float rau) { vec3 c = textureCube(uUm, r, rau).rgb; return c * c; }
void main() { float s = clamp(vU.x, 0.004, 0.996); bool vorn = gl_FrontFacing; vec3 c = texture2D(uPapier, vec2(s * 0.5, vU.y)).rgb, m = texture2D(uPapier, vec2(0.5 + s * 0.5, vU.y)).rgb; c *= c;
  vec3 n = normalize(vN), e = normalize(vE); if (dot(n, e) < 0.0) n = -n; n = normalize(n + vec3(m.g - 0.5, m.g - 0.5, 0.0) * 0.10); vec3 f = min(um(n, 4.5), vec3(0.50)); float falz = mix(0.42, 1.0, smoothstep(0.0, 0.11, vU.x));
  c *= (0.66 + 1.05 * f) * (0.88 + 0.24 * m.g);
  vec4 t = vorn ? texture2D(uVorn, vec2(vU.x, vU.y)) : texture2D(uHinten, vec2(1.0 - vU.x, vU.y)); float z = vorn ? uZeigV : uZeigH, o = 1.0 - vU.y + 0.05 * sin(vU.x * 9.0) + 0.03 * sin(vU.x * 31.0 + 2.0), da = smoothstep(z, z - 0.05, o), gl = exp(-abs(o - z + 0.02) * 26.0) * step(z, 1.25);
  c = mix(c, t.rgb * (0.70 + 0.9 * f), t.a * da); vec3 r = reflect(-e, n), u = um(r, 0.9), gold = vec3(0.86, 0.52, 0.13) * (u * 1.8 + 0.22) + vec3(1.0, 0.86, 0.5) * u * u * 0.7; gold += vec3(1.0, 0.80, 0.42) * smoothstep(0.965, 1.0, sin(vU.x * 5.0 + vU.y * 7.0 - uT * 1.1)) * 0.75;
  c = mix(c, gold, smoothstep(0.25, 0.75, m.r)); c = c * falz + (vec3(0.10, 0.75, 0.95) * t.a * 2.2 + vec3(0.9, 0.6, 0.2) * 0.10) * gl; gl_FragColor = vec4(min(c * uHell, vec3(4.0)), 1.0);
  #include <colorspace_fragment>
}` });

// ---------------------------------------------------------------- Runen, Abklingringe: ein Netz für alle sechs Plätze
function runenNetz(farben) {
  const P = [], N = [], A = [], I = []; const G = 0.0205, ro = 0.00150, m = 8;
  const rohr = (pts, zu, i, r, art, uv) => { const n = pts.length, L = [0]; for (let k = 1; k < n; k++) L.push(L[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); const v0 = P.length / 3;
    for (let k = 0; k < n; k++) { const a = pts[k ? k - 1 : zu ? n - 2 : 0], b = pts[k < n - 1 ? k + 1 : zu ? 1 : n - 1], c = pts[k], t1 = [c[0] - a[0], c[1] - a[1]], t2 = [b[0] - c[0], b[1] - c[1]], l1 = Math.hypot(...t1) || 1, l2 = Math.hypot(...t2) || 1; let tx = t1[0] / l1 + t2[0] / l2, ty = t1[1] / l1 + t2[1] / l2; if (l1 === 1 && !t1[0] && !t1[1]) { tx = t2[0]; ty = t2[1]; } if (l2 === 1 && !t2[0] && !t2[1]) { tx = t1[0]; ty = t1[1]; } let l = Math.hypot(tx, ty); if (l < 0.35) { tx = -t1[1]; ty = t1[0]; l = Math.hypot(tx, ty) || 1; } tx /= l; ty /= l; const nx = -ty, ny = tx, k1 = Math.min(1.9, 1 / Math.max(0.35, Math.abs((t1[0] || t2[0]) / (t1[0] || t1[1] ? l1 : l2) * tx + (t1[1] || t2[1]) / (t1[0] || t1[1] ? l1 : l2) * ty)));
      for (let j = 0; j <= m; j++) { const w = j / m * TAU, co = Math.cos(w), si = Math.sin(w); P.push(c[0] + nx * co * r * k1, c[1] + ny * co * r * k1, si * r); N.push(nx * co, ny * co, si); A.push(i, uv ? uv[k] : L[k] / L[n - 1], art, 0); } }
    for (let k = 0; k < n - 1; k++) for (let j = 0; j < m; j++) { const a = v0 + k * (m + 1) + j; I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); } };
  const kugel = (x, y, r, i, u, art) => { const g = new THREE.SphereGeometry(r, 10, 7), p = g.attributes.position, n = g.attributes.normal, v0 = P.length / 3; for (let k = 0; k < p.count; k++) { P.push(p.getX(k) + x, p.getY(k) + y, p.getZ(k)); N.push(n.getX(k), n.getY(k), n.getZ(k)); A.push(i, u, art, 0); } for (const k of g.index.array) I.push(v0 + k); g.dispose(); };
  farben.forEach((r, i) => { const ring = []; for (let k = 0; k <= 56; k++) { const w = Math.PI / 2 - k / 56 * TAU; ring.push([Math.cos(w) * 0.0152, Math.sin(w) * 0.0152]); } rohr(ring, true, i, 0.00075, 1);
    if (!r?.pts?.length) return; const q = (r.closed ? [...r.pts, r.pts[0]] : r.pts).map(([x, y]) => [(x - 0.5) * G, (y - 0.5) * G]); rohr(q, r.closed, i, ro, 0); if (!r.closed) { kugel(q[q.length - 1][0], q[q.length - 1][1], ro, i, 1, 0); kugel(q[0][0], q[0][1], ro * (r.line == null ? 1.75 : 1), i, 0, r.line == null ? 2 : 0); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); return g;
}
const RUNENSTOFF = (U) => new THREE.ShaderMaterial({ name: 'Buchrunen', uniforms: U, fog: false, toneMapped: false,
  vertexShader: `attribute vec4 aA; uniform vec4 uOrt[6], uStat[6]; uniform vec3 uFarbe[6]; uniform float uT; varying vec3 vN, vE, vF; varying vec4 vA, vS;
void main() { int i = int(aA.x + 0.5); vec4 o = uOrt[i]; vS = uStat[i]; vF = uFarbe[i]; vA = aA; vec3 p = position; float ru = aA.z == 1.0 ? 0.0 : 1.0; if (ru > 0.5) { float w = 0.16 * sin(uT * 0.9 + aA.x * 1.3), c = cos(w), s = sin(w); p.xz = mat2(c, s, -s, c) * p.xz; p *= 1.0 + 0.30 * vS.w; }
  p = p * o.w + vec3(o.xyz) + vec3(0.0, 0.0, ru * (0.0088 + 0.0012 * sin(uT * 1.7 + aA.x)) * o.w + (1.0 - ru) * 0.0030 * o.w); vec4 q = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * normal; vE = cameraPosition - q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  fragmentShader: `uniform float uT; varying vec3 vN, vE, vF; varying vec4 vA, vS;
void main() { float ne = max(0.0, dot(normalize(vN), normalize(vE))); vec3 c; float da = vS.y;
  if (vA.z == 1.0) { float an = step(vA.y, 1.0 - vS.x); c = mix(vec3(0.016, 0.020, 0.040) + 0.03 * ne, vF * (0.45 + 0.75 * ne) + 0.20 * ne * ne, an) + vF * step(0.001, vS.x) * exp(-abs(vA.y - 1.0 + vS.x) * 60.0) * 1.6 + vec3(1.0) * vS.w * 0.8; }
  else { if (vA.y > vS.z) discard; float l = fract(uT * 0.30 + vA.x * 0.17) * 1.7 - 0.2, fu = exp(-pow((vA.y - l) * 8.0, 2.0)) + exp(-abs(vA.y - vS.z) * 30.0) * step(vS.z, 0.999) * 2.0; c = mix(vF, vec3(1.0), 0.10) * (0.70 + 1.10 * ne) + vec3(0.9) * pow(ne, 7.0) * 0.45; if (vA.z == 2.0) c = vec3(1.0) * (0.75 + 0.35 * sin(uT * 4.0)); c += (vF * 0.9 + vec3(0.75)) * fu * da + vec3(1.0) * vS.w; float g = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(g) * vec3(0.30, 0.34, 0.45), c, da); }
  gl_FragColor = vec4(min(c, vec3(4.0)), 1.0);
  #include <colorspace_fragment>
}` });

// ---------------------------------------------------------------- Ziffern (kein Hochladen von Bildern, wenn sich Werte ändern) und Feenstaub
function ziffernBild() {
  if (ZIFFERN) return ZIFFERN; const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.font = '700 54px "Alegreya Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; for (let i = 0; i < 10; i++) g.fillText(String(i), i * 40 + 20, 34); ZIFFERN = new THREE.CanvasTexture(c); ZIFFERN.anisotropy = 4; return ZIFFERN;
}
class Ziffern {
  constructor(max) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.8, 0, 0.5, -0.8, 0, 0.5, 0.8, 0, -0.5, 0.8, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.O = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.F = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('aO', this.O); g.setAttribute('aF', this.F); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Buchziffern', uniforms: { uB: { value: ziffernBild() } }, transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'attribute vec4 aO, aF; varying vec2 vU; varying vec3 vF; void main() { vU = vec2((aF.w + 0.5 + position.x * 0.98) * 0.078125, position.y / 1.6 + 0.5); vF = aF.rgb; gl_Position = projectionMatrix * modelViewMatrix * vec4(aO.xyz + position * aO.w, 1.0); }', fragmentShader: 'uniform sampler2D uB; varying vec2 vU; varying vec3 vF; void main() { float a = texture2D(uB, vU).a; if (a < 0.02) discard; gl_FragColor = vec4(vF, a);\n#include <colorspace_fragment>\n}' })); this.m.renderOrder = 3; this.sig = '';
  }
  setze(liste) { const s = liste.map(l => l.w + '|' + l.f + '|' + l.x + '|' + l.y).join(); if (s === this.sig) return; this.sig = s; let n = 0; for (const { x, y, z, w, h, f } of liste) { const t = String(w), b = h * 0.62; for (let i = 0; i < t.length; i++, n++) { this.O.setXYZW(n, x + (i - (t.length - 1) / 2) * b, y, z, h); const c = new THREE.Color(f); this.F.setXYZW(n, c.r, c.g, c.b, +t[i]); } } this.g.instanceCount = n; this.O.needsUpdate = this.F.needsUpdate = true; }
}
function feenstaub(n) {
  const O = [], g = new THREE.InstancedBufferGeometry(); for (let i = 0; i < n; i++) { const a = Math.sin(i * 91.7) * 43758.5, r = a - Math.floor(a), b = Math.sin(i * 37.1) * 9631.7; O.push((r - 0.5) * 0.27, (b - Math.floor(b) - 0.5) * 0.18, i / n, 0.0012 + 0.0016 * r); }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(O), 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); const U = { uT: { value: 0 }, uA: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Buchfunken', uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, vertexShader: 'attribute vec4 aO; uniform float uT, uA; varying vec2 vU; varying vec3 vF; void main() { float f = fract(uT * 0.16 + aO.z * 7.0), k = min(1.0, uA), st = max(0.0, uA - 1.0); vec3 p = vec3(aO.x * (0.25 + 0.75 * min(1.0, f * 2.0 + 0.2)) + 0.012 * sin(uT * 0.9 + aO.z * 40.0), aO.y + 0.010 * sin(uT * 0.7 + aO.z * 70.0), 0.002 + f * (0.055 + 0.09 * st)); vU = position.xy; float an = sin(f * 3.1416) * k * (0.65 + 0.35 * sin(uT * 6.0 + aO.z * 90.0)); vF = mix(vec3(1.0, 0.70, 0.28), vec3(0.35, 0.90, 1.0), step(0.55, fract(aO.z * 13.0))) * an; vec4 q = modelViewMatrix * vec4(p, 1.0); q.xy += position.xy * aO.w * (1.0 + 1.5 * st) * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 vU; varying vec3 vF; void main() { float l = length(vU); gl_FragColor = vec4(vF * (exp(-l * l * 5.0) + 0.6 * exp(-min(abs(vU.x), abs(vU.y)) * 22.0) * max(0.0, 1.0 - l)) * step(l, 1.0), 1.0); }' })); m.renderOrder = 4; m.frustumCulled = false; m.userData.U = U; return m;
}

// ---------------------------------------------------------------- Aufklapp-Papier unter der Landschaft: ein Balg aus Pergament mit Goldkante, folgt der Neigung
const POPK = 0.157, POPR = POPK * 0.42, POPY = -0.020;
function faltwerk() {
  const n = 96, m = 3, P = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { P.push(i / n * TAU, j / m, i % 2); if (i < n && j < m) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); const U = { uW: { value: new THREE.Vector4() }, uUm: gemein().uUm };
  const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Buchfaltwerk', uniforms: U, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: `uniform vec4 uW; varying vec3 vO, vL; void main() { float a = position.x, v = position.y, R = ${POPR.toFixed(5)}, s = sin(uW.x), c = cos(uW.x), fa = 1.0 - 0.115 * position.z * (0.55 + 0.45 * sin(v * 3.1416)); vec2 k = vec2(cos(a), sin(a)) * R * 0.99 * fa; vec3 u = vec3(k.x * 1.03, k.y * mix(1.0, c, 0.75) * 1.03 + uW.y, -0.0008), o = vec3(k.x, k.y * c + uW.y, uW.z - k.y * s - 0.0015), p = mix(u, o, v); p.xy -= vec2(k.x, k.y * c) * 0.10 * sin(v * 3.1416); vO = vec3(v, position.z, a); vec4 q = modelMatrix * vec4(p, 1.0); vL = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `uniform samplerCube uUm; varying vec3 vO, vL; void main() { vec3 n = normalize(cross(dFdx(vL), dFdy(vL))), e = normalize(cameraPosition - vL); if (dot(n, e) < 0.0) n = -n; vec3 f = textureCube(uUm, n, 4.5).rgb, u = textureCube(uUm, reflect(-e, n), 1.0).rgb; f = min(f * f, vec3(0.7)); u *= u; vec3 c = vec3(0.70, 0.52, 0.33) * (0.45 + 1.4 * f) * (0.62 + 0.38 * smoothstep(0.0, 0.5, vO.x)) * mix(1.0, 0.62, vO.y);
  float g = max(smoothstep(0.05, 0.02, abs(vO.x - 0.90)), max(smoothstep(0.05, 0.02, abs(vO.x - 0.10)), smoothstep(0.90, 0.97, 1.0 - vO.y))); c = mix(c, vec3(0.86, 0.52, 0.13) * (u * 1.8 + 0.25), g); gl_FragColor = vec4(min(c, vec3(4.0)), 1.0);\n#include <colorspace_fragment>\n}` })); q.frustumCulled = false; q.raycast = () => {}; q.userData.U = U; return q;
}

// ---------------------------------------------------------------- Texte: Einheit Millimeter, Ursprung oben links auf der Seite (152 × 198)
const TINTE = '#38210f', MATT = '#7a5228', WEIN = '#7d1b30', BLAU = '#1a4a86', TITEL = 'Cinzel, Georgia, serif', LESE = '"Alegreya Sans", system-ui, sans-serif';
class Blatt {
  constructor(k) { const c = this.c = document.createElement('canvas'); c.width = Math.round(152 * k); c.height = Math.round(198 * k); this.k = k; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.sig = null; }
  male(sig, fn) { if (sig === this.sig) return; this.sig = sig; const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.scale(this.k, this.k); g.textBaseline = 'alphabetic'; g.lineCap = g.lineJoin = 'round'; fn(this); this.t.needsUpdate = true; }
  txt(t, x, y, h, { f = TINTE, s = LESE, d = 500, a = 'left', max = 128 } = {}) { const g = this.g; g.font = `${d} ${h}px ${s}`; const b = g.measureText(t).width; if (b > max) g.font = `${d} ${h * max / b}px ${s}`; g.textAlign = a; g.fillStyle = f; g.fillText(t, x, y); return Math.min(b, max); }
  titel(t, y = 20.5) { const b = this.txt(t, 76, y, 8.6, { f: WEIN, s: TITEL, d: 700, a: 'center', max: 88 }), g = this.g; g.strokeStyle = g.fillStyle = '#a8762e'; for (const v of [-1, 1]) { const x = 76 + v * (b / 2 + 4.5); g.lineWidth = 0.4; g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + v * 9, y - 3); g.stroke(); g.beginPath(); g.moveTo(x - v * 1.6, y - 3); g.lineTo(x, y - 4.2); g.lineTo(x + v * 1.6, y - 3); g.lineTo(x, y - 1.8); g.fill(); } }
  absatz(t, x, y, h, breit, zeilen, zh, o = {}) { const g = this.g; g.font = `${o.d || 500} ${h}px ${o.s || LESE}`; const W = t.split(' '), Z = ['']; for (const w of W) { const l = Z[Z.length - 1], n = l ? l + ' ' + w : w; if (g.measureText(n).width <= breit || !l) Z[Z.length - 1] = n; else Z.push(w); } if (Z.length > zeilen) { Z.length = zeilen; Z[zeilen - 1] += ' …'; } Z.forEach((z, i) => this.txt(z, x, y + i * zh, h, { ...o, max: breit })); return Z.length; }
  zeile(l, r, x0, x1, y, h = 6.3) { const g = this.g, b = this.txt(String(r), x1, y, h * 1.06, { d: 700, a: 'right', max: (x1 - x0) * 0.5 }); this.txt(l, x0, y, h, { f: MATT, max: x1 - x0 - b - 3 }); g.strokeStyle = 'rgba(122,82,40,0.32)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(x0, y + 1.9); g.lineTo(x1, y + 1.9); g.stroke(); }
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0'), dunkel = (c) => { const q = new THREE.Color(c).convertLinearToSRGB(), l = 0.3 * q.r + 0.59 * q.g + 0.11 * q.b, k = l > 0.42 ? 0.42 / l : 1; return `rgb(${[q.r, q.g, q.b].map(v => Math.round(v * k * 255)).join()})`; };

// Plätze der sechs Zauber: Kapitel 1 zwei Spalten auf der linken Seite, Kapitel 3 je drei Zeilen links und rechts
const PLATZ = { 0: [0, 1, 2, 3, 4, 5].map(i => [-0.076 + (i % 2 ? 0.0325 : -0.0325), 0.0550 - Math.floor(i / 2) * 0.0490, 0.74]), 2: [0, 1, 2, 3, 4, 5].map(i => [i < 3 ? -0.121 : 0.031, 0.052 - (i % 3) * 0.053, 0.86]) };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Vector3(), HOCH = new THREE.Vector3();

export class Kodex {
  constructor({ fremd = false, leicht = false } = {}) {
    this.fremd = fremd; this.leicht = leicht; this.root = new THREE.Group(); this.root.name = 'Runenkodex'; const I = this.innen = new THREE.Group(); this.root.add(I); this.p = 0; this.t = Math.random() * 30; this.kap = 0; this.ziel = 0; this.f = -1; this.zeit = 0; this.dreh = [0, 0]; this.nah = -1; this.reiter = [0, 0, 0]; this.pegel = [0, 1, 2].map(() => ({ x: 0, v: 0 })); this.kipp = { x: 0, v: 0 }; this.unruhe = 0; this.alt = new THREE.Vector3(); this.wohin = new THREE.Vector3(); this.herz = 0; this.stoss = 0; this.hp = null; this.trank = [0, 0, 0, 0, 0, 0]; this.band = { x: 0, v: 0 }; this.funke = 0; this.deckel = { x: 0, v: 0 };
    this.W = new WerkStueck('Buch', { welt: true, karte: true, teil: (i, n, t, o) => this.teilBuch(n, o) }); this.Bw = new WerkStueck('Buchwerk', { welt: true, karte: true, teil: (i, n, t, o) => this.teilWerk(n, o) }); I.add(this.W.mesh, this.Bw.mesh); const s = werkStueck('Buchwerk'); this.Bw.U.uStand.value.w = (s.o - s.u) / (s.r * 2); this.Bw.mesh.position.set(0.076, -0.006, seiteZ(0.076) + 0.0004); this.Bw.mesh.visible = false;
    const gem = gemein(); gem.uWelt.value = 1; this.Me = new Satz('Medaillon', 2, 6, gem, false, 0, true); I.add(this.Me.mesh); this.Me.mesh.frustumCulled = false; if (this.Me.schein) this.Me.schein.frustumCulled = false;
    // Seiten: links und rechts liegend, eine blätternde mit Text, sieben leere für das Aufschlagen
    const P = papier(), stoff = (viele) => SEITENSTOFF({ uP: { value: new THREE.Vector2() }, uFalz: { value: new THREE.Vector2(0, -0.0106) }, uPapier: { value: P }, uVorn: { value: LEER }, uHinten: { value: LEER }, uUm: gem.uUm, uT: gem.uT, uZeigV: { value: 2 }, uZeigH: { value: 2 }, uHell: { value: 1 } }, viele), netz = (m) => { const q = new THREE.Mesh(seitenNetz(), m); q.frustumCulled = false; q.raycast = () => {}; return q; };
    this.L = netz(stoff()); this.L.material.uniforms.uP.value.x = Math.PI; this.R = netz(stoff()); this.B = netz(stoff()); this.B.visible = false; this.gL = new THREE.Group(); this.gL.matrixAutoUpdate = false; this.gL.add(this.L); I.add(this.gL, this.R, this.B);
    const F = new THREE.InstancedBufferGeometry(); F.setIndex(seitenNetz().index); F.setAttribute('position', seitenNetz().attributes.position); this.aP = new THREE.InstancedBufferAttribute(new Float32Array(14), 2).setUsage(THREE.DynamicDrawUsage); F.setAttribute('aP', this.aP); F.instanceCount = 7; F.boundingSphere = seitenNetz().boundingSphere; this.F = new THREE.Mesh(F, stoff(true)); this.F.frustumCulled = false; this.F.raycast = () => {}; this.F.visible = false; I.add(this.F); this.fan = [0, 0, 0, 0, 0, 0, 0];
    this.RU = { uOrt: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uStat: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 1, 1, 0)) }, uFarbe: { value: Array.from({ length: 6 }, () => new THREE.Vector3(1, 1, 1)) }, uT: gem.uT }; this.Ru = new THREE.Mesh(runenNetz([0, 0, 0, 0, 0, 0]), RUNENSTOFF(this.RU)); this.Ru.frustumCulled = false; this.Ru.raycast = () => {}; this.Ru.visible = false; I.add(this.Ru);
    this.Z = new Ziffern(20); this.Z.m.raycast = () => {}; this.Bw.mesh.add(this.Z.m); this.Zc = new Ziffern(36); this.Zc.m.raycast = () => {}; this.Zc.m.frustumCulled = false; I.add(this.Zc.m); this.St = feenstaub(leicht ? 16 : 34); this.St.raycast = () => {}; I.add(this.St);
    this.T = [[null, null], [null, null], [null, null]]; this.liste = []; this.cdMax = [1, 1, 1, 1, 1, 1]; this.cdAlt = [0, 0, 0, 0, 0, 0]; this.blitz = [0, 0, 0, 0, 0, 0]; this.info = null; this.welt = null; this.weltL = null; this.sig = ''; this.stelle();
    if (!fremd) { this.falt = faltwerk(); this.falt.visible = false; I.add(this.falt); }   // schon jetzt, damit es hinter der Schwarzblende mit vorgewärmt wird
  }
  get progress() { return this.p; }
  blatt(k, s) { return this.T[k][s] || (this.T[k][s] = new Blatt(this.leicht ? 3.4 : 4.2)); }

  // ---- bewegte Teile
  teilBuch(n, o) {
    const a = this.zu_ ?? 1, w = a * Math.PI / 2;   // zu_: 1 zugeklappt … 0 aufgeschlagen
    if (n === 'Ruecken' || n === 'DeckelL') o[4] += w; else if (n === 'Band0') { o[0] += 0.014 * a; o[2] += 0.005 * a; } else if (n === 'Schliesse1' || n === 'Schliesse2') o[4] += (n === 'Schliesse1' ? this.kl1 : this.kl2) || 0;
    else if (n === 'Kranz') o[5] += (this.wirbel || 0) * 1.5; else if (n === 'Mondring') o[5] -= this.wirbel || 0; else if (n[0] === 'R') { const i = +n[6] - 1; o[0] += -0.010 * a + 0.0050 * this.reiter[i]; o[2] += 0.0008 * this.reiter[i]; o[6] *= 1 + 0.10 * this.reiter[i]; } else if (n[0] === 'B') { o[5] += this.band.x * (0.35 + 0.2 * +n[4]); o[3] += this.bandV || 0; }
  }
  teilWerk(n, o) {
    if (n === 'Herz') o[6] *= 1 + 0.20 * this.herz + 0.25 * this.stoss; else if (/^(Heil|Mana)/.test(n)) o[6] *= Math.max(0.001, this.trank[(n[0] === 'M' ? 3 : 0) + +n[4] - 1]); else if (n === 'Muenze') { const s = this.muenzSprung || 0; o[2] += 0.012 * Math.sin(s * Math.PI); o[4] += s * 9; }
  }
  stelle() { this.W.stelle(this.t); if (this.Bw.mesh.visible) this.Bw.stelle(this.t); this.gL.matrix.copy(this.W.M[this.W.idx.DeckelL]); }

  // ---- Inhalt
  setSpells(entries, spells, runes, mehr = null) {
    this.spells = spells; const sig = entries.map(e => e ? e.id + ':' + (e.rarity || 0) : '-').join('|'); entries.forEach((e, i) => { const cd = e ? mehr?.cd?.(e) || 0 : 0; if (cd > this.cdAlt[i] + 0.02) this.cdMax[i] = cd; if (cd <= 0 && this.cdAlt[i] > 0) this.blitz[i] = 1; this.cdAlt[i] = cd; }); if (sig === this.sig) return; this.sig = sig; this.mehr = mehr;
    this.liste = entries.map(e => e && spells[e.id] ? { ...e, sp: spells[e.id] } : null); while (this.liste.length < 6) this.liste.push(null); const alt = this.Ru.geometry; this.Ru.geometry = runenNetz(this.liste.map(e => e ? runes[e.sp.rune] : null)); alt.dispose(); this.liste.forEach((e, i) => { const c = new THREE.Color(e ? e.sp.color : 0x39455c); this.RU.uFarbe.value[i].set(c.r, c.g, c.b); }); this.texte(true);
  }
  cdSig() { return this.fremd ? '' : this.liste.map(e => e ? this.mehr?.werte?.(e)?.cd : '').join(); }
  setInfo(info) { this.info = info; }
  texte(zauber = false) {
    const L = this.liste, k0 = this.kap, k1 = this.ziel, braucht = (k) => k0 === k || k1 === k;
    if (braucht(0) || zauber) { this.blatt(0, 0).male('z' + this.sig + this.cdSig(), (b) => { b.titel('Zauber'); L.forEach((e, i) => { const x = 43.5 + (i % 2) * 65, y = 44 + Math.floor(i / 2) * 49; if (!e) { b.txt('Frei', x, y + 25, 6, { f: MATT, s: TITEL, a: 'center' }); return; } b.txt(e.sp.name, x, y + 24.2, 6.6, { f: dunkel(e.sp.color), s: TITEL, d: 700, a: 'center', max: 58 }); const cd = this.mehr?.werte?.(e)?.cd; b.txt(e.sp.mana + ' Mana' + (cd ? ` · ${cd} s` : ''), x, y + 30, 5.6, { f: BLAU, d: 700, a: 'center' }); }); }); this.blatt(0, 1).male('s', (b) => { b.titel('Zustand'); b.txt('Heiltränke', 41, 179.5, 5.2, { f: WEIN, d: 700, a: 'center' }); b.txt('Manatränke', 111, 179.5, 5.2, { f: BLAU, d: 700, a: 'center' }); }); }
    if (this.fremd) return;
    if (braucht(2)) for (const s of [0, 1]) this.blatt(2, s).male('k' + s + this.sig, (b) => { b.titel(s ? 'Wirkung' : 'Zauberkunde'); for (let i = 0; i < 3; i++) { const e = L[s * 3 + i], y = 47 + i * 53; if (!e) { b.txt('Freier Platz', 55, y, 6.6, { f: MATT, s: TITEL, d: 700 }); b.absatz('Schriftrollen freigeschalteter Zauber liegen in Truhen.', 55, y + 8, 5.3, 84, 2, 6.2, { f: MATT }); continue; } const q = this.mehr?.werte?.(e) || {}; b.txt(e.sp.name, 55, y - 9.5, 7.8, { f: dunkel(e.sp.color), s: TITEL, d: 700, max: 84 }); b.txt([q.element, q.selten].filter(Boolean).join(' · '), 55, y - 2.6, 5.6, { f: MATT, max: 84 }); const z = b.absatz(e.sp.desc || '', 55, y + 5, 6.2, 84, 2, 6.6); b.txt(`${e.sp.mana} Mana` + (q.cd ? ` · lädt ${q.cd} s` : ''), 55, y + 5.6 + z * 6.8, 6.0, { f: BLAU, d: 700, max: 84 }); if (q.wirkung) b.txt(q.wirkung, 55, y + 12.6 + z * 6.8, 6.0, { f: WEIN, d: 700, max: 84 }); if (i < 2) { const g = b.g; g.strokeStyle = 'rgba(122,82,40,0.4)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(24, y + 28); g.lineTo(128, y + 28); g.stroke(); } } });
    const F = this.info, weit = (l) => Math.min(16, 112 / Math.max(1, l.length)); if (braucht(1) && F) { const welt = !!F.L;
      this.blatt(1, 0).male(JSON.stringify([F.titel, F.unter, F.ziel, F.links, welt]), (b) => { b.titel(F.titel); if (F.unter) b.txt(F.unter, 76, 29, 6.2, { f: MATT, a: 'center' }); if (F.ziel) b.absatz(F.ziel, 76, 38.5, 6.2, 122, 3, 7.0, { a: 'center' }); (F.links || []).forEach(([l, r], i) => b.zeile(l, r, 14, welt ? 69 : 138, welt ? 68 + i * 11 : 66 + i * weit(F.links), welt ? 6.3 : 7.2)); });
      this.blatt(1, 1).male(JSON.stringify([F.titel2, F.unter2, F.rechts, welt]), (b) => { b.titel(F.titel2); if (F.unter2) b.absatz(F.unter2, 76, 30, 5.8, 122, 3, 6.6, { f: MATT, a: 'center' }); (F.rechts || []).forEach(([l, r], i) => b.zeile(l, r, welt ? 83 : 14, 138, welt ? 68 + i * 11 : (F.unter2 ? 66 : 48) + i * weit(F.rechts), welt ? 6.3 : 7.2)); }); }
  }

  // ---- Lesezeichen: Spitze des Zauberstabs (Weltpunkt) tippt einen Reiter an. Gibt 'nah' oder 'blatt' zurück, wenn sich etwas tut
  beruehre(spitze) {
    const alt = this.nah; this.nah = -1; if (this.p < 0.95 || this.fremd || !spitze) return null; let best = 0.034; const s = this.root.getWorldScale(_q).x; for (let i = 0; i < KAPITEL; i++) { const d = this.W.mesh.localToWorld(_v.set(SB + 0.010, REITER[i], -0.002)).distanceTo(spitze) / s; if (d < best) { best = d; this.nah = i; } }
    if (this.nah >= 0 && best < 0.024 && this.nah !== this.ziel && this.f < 0) { this.waehle(this.nah); return 'blatt'; } return this.nah >= 0 && this.nah !== alt ? 'nah' : null;
  }
  waehle(k) { if (k === this.ziel || this.f >= 0) return false; this.ziel = k; this.zeit = Math.min(this.zeit, 1.0); this.texte(); return true; }

  // stats: hp maxHp stamina maxStamina mana maxMana potions manaPotions coins
  update(dt, offen, s) {
    dt = Math.min(dt, 0.05); this.t += dt; const vor = this.p, p = this.p = klemm(this.p + (offen ? dt / 1.15 : -dt / 0.75)); if (!offen && this.f >= 0) this.f = Math.min(1, this.f + dt * 3);
    const T = this.t, soll = sm(0.12, 0.64, p), dk = this.deckel; if (Math.abs(soll - dk.x) > 0.7) { dk.x = soll; dk.v = 0; } feder(dk, soll, 260, 16, dt);   // Der Einband hat Gewicht: Er läuft beim Aufschlagen etwas über, klappt zu und prallt einmal leicht zurück
    if (dk.x < 0 || (!p && dk.x < 0.002)) { dk.v = dk.v < -0.5 ? -dk.v * 0.22 : 0; dk.x = Math.max(0, dk.x); } const auf = Math.min(1.03, dk.x); this.zu_ = 1 - auf; this.innen.position.x = -0.086 * (1 - auf); const ks = (x) => 1.95 * schwung(x); this.kl1 = ks((p - 0.0) / 0.20); this.kl2 = ks((p - 0.05) / 0.20); this.wirbel = Math.sin(Math.min(1, p * 2) * Math.PI) * 0.9 + p * 2; if (vor === 0 && p > 0) { this.funke = 1; this.texte(true); } if (offen && p < 1) this.funke = Math.max(this.funke, sm(0.1, 0.4, p)); this.funke = Math.max(0, this.funke - dt * 0.7);
    // Handbewegung: Flüssigkeit schwappt, Bändchen schwingt nach
    const E = this.innen.matrixWorld.elements; _v.set(E[0], E[1], E[2]).normalize(); _w.set(E[12], E[13], E[14]); if (!this.alt.lengthSq()) this.alt.copy(_w); const v = HOCH.copy(_w).sub(this.alt).divideScalar(Math.max(dt, 0.004)); this.alt.copy(_w); if (v.lengthSq() > 25) v.setScalar(0); const quer = v.dot(_v), tempo = Math.min(4, v.length()); feder(this.kipp, klemm(-_v.y * 1.2 - quer * 0.35, -1, 1), 55, 3.2, dt); feder(this.band, klemm(-_v.y * 0.7 - quer * 0.8, -0.9, 0.9), 40, 2.6, dt); this.unruhe += (Math.min(0.34, tempo * 0.09) - this.unruhe) * Math.min(1, dt * 2.4);
    for (let i = 0; i < 3; i++) this.reiter[i] += (((i === this.ziel ? 0.8 : 0) + (i === this.nah ? 0.6 : 0)) * auf - this.reiter[i]) * Math.min(1, dt * 10);
    // Seiten beim Auf- und Zuschlagen: sieben Blätter fallen nacheinander, jedes anders gebogen von seiner Geschwindigkeit
    const ri = offen ? 1 : -1; let fliegt = false; for (let i = 0; i < 7; i++) { const w = klemm(Math.min(auf, sm(0.20 + i * 0.055, 0.62 + i * 0.058 + (i % 3) * 0.012, p))) * Math.PI, dv = (w - this.fan[i]) / Math.max(dt, 0.004); this.fan[i] = w; const b = klemm(-dv * (0.10 + 0.022 * ((i * 3) % 4)), -1.45, 1.45), da = w > 0.004 && w < Math.PI - 0.004; if (da) fliegt = true; this.aP.setXY(i, da ? w : ri > 0 ? 0 : Math.PI, da ? b * Math.sin(w) : 0); if (!da) this.aP.setX(i, w < 1 ? -0.012 : Math.PI + 0.012); }
    this.F.visible = fliegt; this.aP.needsUpdate = fliegt; { const luft = (0.030 + 0.022 * Math.sin(T * 1.25) + 0.012 * Math.sin(T * 2.9 + 1)) * auf + klemm(this.unruhe * 0.32, 0, 0.11); this.R.material.uniforms.uP.value.y = luft + klemm(this.band.v * 0.012, 0, 0.07); this.L.material.uniforms.uP.value.y = -(0.8 * luft + klemm(-this.band.v * 0.012, 0, 0.07)); }   // offene Seiten atmen, bei Handbewegungen heben sich ihre Ränder
    const fx = XG * (1 - auf) * 0.6; this.F.material.uniforms.uFalz.value.set(fx, -0.0106 + 0.008 * (1 - auf)); this.L.visible = this.R.visible = p > 0.10;
    // Kapitel: Aufbauten einklappen, blättern, neue aufklappen
    const bereit = p > 0.80 && this.f < 0 && this.kap === this.ziel; if (bereit) this.zeit = Math.min(30, this.zeit + dt); else this.zeit = Math.max(0, Math.min(this.zeit, 1.1) - dt * 4.5);
    if (this.f < 0 && this.kap !== this.ziel && this.zeit <= 0) { this.f = 0; this.fAlt = this.kap > this.ziel ? Math.PI : 0; this.schrift = 0; } const U = this.B.material.uniforms, UL = this.L.material.uniforms, UR = this.R.material.uniforms, tx = (k, s) => this.T[k][s]?.t || LEER, ka = this.kap, kz = this.ziel, vorw = kz > ka;
    if (this.f >= 0) { this.f = Math.min(1, this.f + dt / 0.86); const w0 = 0.35 * sm(0.04, 0.94, this.f) + 0.65 * sm(0.16, 0.90, this.f), ecke = Math.sin(Math.PI * klemm(this.f / 0.42)) ** 2 * 0.95, w = (vorw ? w0 : 1 - w0) * Math.PI, dv = (w - this.fAlt) / Math.max(dt, 0.004); this.fAlt = w; this.schrift = 1.35 * sm(0.45, 1, this.f) * 0.35; this.B.visible = true; U.uP.value.set(w, klemm(-dv * 0.15, -1.35, 1.35) * Math.sin(w) + (vorw ? 1 : -1) * ecke); const z = this.schrift;   // erst hebt sich die Ecke, dann folgt das Blatt und biegt sich im Flug
      UL.uHinten.value = tx(vorw ? ka : kz, 0); UL.uZeigH.value = vorw ? 2 : z; UR.uVorn.value = tx(vorw ? kz : ka, 1); UR.uZeigV.value = vorw ? z : 2; U.uVorn.value = tx(vorw ? ka : kz, 1); U.uZeigV.value = vorw ? 2 : z; U.uHinten.value = tx(vorw ? kz : ka, 0); U.uZeigH.value = vorw ? z : 2; if (this.f >= 1) { this.f = -1; this.kap = kz; this.B.visible = false; } }
    if (this.f < 0) { if (p > 0.8) this.schrift = Math.min(2, (this.schrift ?? 0) + dt * 1.5); if (p < 0.3) this.schrift = 0; UL.uHinten.value = tx(this.kap, 0); UR.uVorn.value = tx(this.kap, 1); UL.uZeigH.value = UR.uZeigV.value = this.schrift; }
    const z = this.zeit, zauber = this.kap !== 1 && z > 0, werk = this.kap === 0 && z > 0;
    // Fassungen und Runen
    this.Me.mesh.visible = this.Ru.visible = zauber; this.Zc.m.visible = false; if (zauber) { const zahl = []; for (let i = 0; i < 6; i++) { const [x, y, g] = PLATZ[this.kap][i], e = this.liste[i], w = Math.max(0.001, schwung((z - i * 0.055) / 0.34)), cd = this.cdAlt[i], zz = seiteZ(x) + 0.0003, o = this.RU.uOrt.value[i], st = this.RU.uStat.value[i], c = this.RU.uFarbe.value[i], an = e ? 1 : 0.35, mana = e && s ? (s.mana >= e.sp.mana ? 1 : 0.12) : 1; this.blitz[i] = Math.max(0, this.blitz[i] - dt * 2.2); this.Me.setze(i, [x, y, g * w, 0], [zz, (cd > 0 ? 0.6 : 0) + this.blitz[i], 0, 1], [c.x * an, c.y * an, c.z * an, 0]); o.set(x, y, zz, g * w); if (e && cd > 0.05 && z > 0.5 + i * 0.055) for (const [dx, dy, dz, f] of [[0.0009, -0.0009, 0.0125, 0x05070f], [-0.0007, 0.0007, 0.0125, 0x05070f], [0, 0, 0.0135, 0xfff0c0]]) zahl.push({ x: x + dx * g, y: y + dy * g, z: zz + dz * g, w: Math.ceil(cd), h: 0.0215 * g, f });
      st.set(e ? klemm(cd / this.cdMax[i]) : 1, mana * (cd > 0 ? 0.10 : 1), klemm((z - 0.25 - i * 0.07) / 0.45), this.blitz[i]); } this.Me.fertig(6); this.Me.mesh.visible = true; this.Zc.setze(zahl); this.Zc.m.visible = zahl.length > 0; }
    // Instrument
    const B = this.Bw, wk = werk ? schwung((z - 0.05) / 0.42) : 0; B.mesh.visible = wk > 0.01; if (s) { const w = [s.hp / Math.max(1, s.maxHp || 100), s.stamina / Math.max(1, s.maxStamina || 100), s.mana / Math.max(1, s.maxMana || 100)]; if (this.hp != null && s.hp < this.hp - 0.5) this.stoss = 1; this.hp = s.hp; this.stoss = Math.max(0, this.stoss - dt * 2.6); this.pegel.forEach((f, i) => { const v0 = f.x; feder(f, klemm(w[i] || 0) * (werk ? sm(0.2, 0.7, z) : 0), 60, 11, dt); this.unruhe = Math.min(0.5, this.unruhe + Math.abs(f.x - v0) * 1.6); }); const low = w[0] < 0.3 && s.hp > 0, h = (T * (low ? 1.9 : 0.85)) % 1; this.herz = (Math.exp(-(((h - 0.10) / 0.055) ** 2)) + 0.6 * Math.exp(-(((h - 0.30) / 0.065) ** 2))) * (low ? 1 : 0.35);
      if (B.mesh.visible) { B.mesh.scale.set(0.93 * (0.55 + 0.45 * wk), 0.93 * (0.55 + 0.45 * wk), Math.max(0.02, wk) * 0.93); const q = B.U; q.uStand.value.set(klemm(this.pegel[0].x), klemm(this.pegel[1].x), klemm(this.pegel[2].x), q.uStand.value.w); q.uNeig.value.set(this.kipp.x, this.unruhe, 0, 0); q.uPuls.value = 1 + (low ? 0.9 * this.herz : 0) + 1.2 * this.stoss; for (let i = 0; i < 6; i++) { const da = i < 3 ? (s.potions ?? 0) > i : (s.manaPotions ?? 0) > i - 3; this.trank[i] += ((da && z > 0.3 + (i % 3) * 0.08 ? 1 : 0) - this.trank[i]) * Math.min(1, dt * 9); } const mz = Math.round(s.coins ?? 0); if (this.muenzen != null && mz > this.muenzen) this.muenzSprung = 1; this.muenzen = mz; this.muenzSprung = Math.max(0, (this.muenzSprung || 0) - dt * 1.4);
        const D = werkStueck('Buchwerk'), y = D.u - 0.0141, zahl = (i, w_, f) => ({ x: D.x[i], y, z: 0.0046, w: Math.max(0, Math.round(w_)), h: 0.0088, f }); this.Z.setze([zahl(0, s.hp, low ? 0xff6a78 : 0xffe6e0), zahl(1, s.stamina, 0xffeec0), zahl(2, s.mana, 0xd6ecff), ...(s.coins != null ? [{ x: 0, y: -0.0785, z: 0.0010, w: mz, h: 0.0088, f: 0x38210f }] : [])]); } }
    // Aufklapp-Landschaft
    const L = this.kap === 1 && !this.fremd ? this.info?.L : null; if (L && this.weltL !== L) { this.weltWeg(); this.weltL = L; this.welt = kleineWelt(L, this.leicht); if (this.welt) { const g = this.welt.group; this.innen.add(g); g.scale.setScalar(POPK); } } if (this.welt) { this.welt.group.visible = this.kap === 1 && z > 0 && !!L; const g = this.welt.group, da = g.visible; this.falt.visible = da; if (da) { const st = schwung((z - 0.12) / 0.75), w = 0.62 * st + 0.012 * Math.sin(T * 1.1) * st, r = POPR; g.rotation.x = Math.PI / 2 - w; g.position.set(0, POPY - r * (1 - Math.cos(w)) * 0.4, 0.004 * Math.min(1, st) + r * Math.sin(w)); this.falt.userData.U.uW.value.set(w, g.position.y, g.position.z, klemm(z * 4)); this.welt.update(T, z * 1.05, this.info); } } else if (this.falt) this.falt.visible = false;
    this.St.visible = p > 0.05; const us = this.St.userData.U; us.uT.value = T; us.uA.value = sm(0.05, 0.4, p) * 0.75 + this.funke * 1.1 + (this.f >= 0 ? 0.6 * Math.sin(this.f * Math.PI) : 0); this.stelle();
  }
  weltWeg() { if (this.welt) { this.welt.weg(); this.welt = null; } this.weltL = null; }
  vergiss() { this.weltWeg(); this.info = null; }   // vor dem Wegräumen einer Ebene
}
