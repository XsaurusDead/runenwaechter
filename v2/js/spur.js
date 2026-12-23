// Leuchtspur der Runen: ein Band aus drei Strängen, das der Stabspitze folgt, in neun Ausführungen. Rastet eine Rune ein, zieht sie sich
// zu einem Siegel an der Stabspitze zusammen; beim Wirken fliegt es voraus und zerspringt, eine misslungene Rune zerfällt zu Staub.
import * as THREE from 'three';
import { rauschen } from './staebe.js';

let LEICHT = false; export const spurLeicht = (l) => { LEICHT = l; };
// f: Haupt-, Neben- und Glanzfarbe; b: halbe Breite von Kern, Strang 1, Strang 2 (m); h: Abstand der Stränge vom Kern, Windungen je Meter, Umdrehungen je Sekunde
// p: Funken je Sekunde, Bilder der Funkentafel, Größe, Leben, Fall, Tempo
const T = (nr, f, b, h, p) => ({ nr, f: f.map(c => new THREE.Color(c)), b, h, p });
export const STILE = {
  standard: T(0, ['#b8d0ff', '#4a74ff', '#ffffff'], [0.0060, 0.0024, 0.0024], [0.0105, 13, 0.4], [10, [2, 0], 0.010, 1.0, -0.05, 0.05]),
  glut: T(1, ['#ff9a18', '#ff2a04', '#ffd870'], [0.0062, 0.026, 0.030], [0, 0, 0], [34, [7, 6, 0], 0.010, 1.0, 0.36, 0.10]),
  gold: T(2, ['#ffb820', '#ffd860', '#fff2b8'], [0.0070, 0.0036, 0.030], [0.0110, 16, 0.25], [24, [2, 1], 0.010, 1.1, -0.30, 0.05]),
  sternenstaub: T(3, ['#7a96ff', '#8a30ff', '#f0f0ff'], [0.0026, 0.036, 0.028], [0.006, 5, 0.12], [30, [2, 0, 2], 0.013, 1.9, 0.02, 0.05]),
  komet: T(4, ['#4ab8ff', '#1050ff', '#e0f8ff'], [0.0095, 0.030, 0.0022], [0.0140, 7, 0.6], [26, [0, 2, 1], 0.012, 1.0, -0.04, 0.10]),
  funken: T(5, ['#ffd040', '#ff8010', '#fff4c0'], [0.0030, 0.036, 0.036], [0, 0, 0], [60, [1, 2], 0.010, 0.45, -0.9, 0.55]),
  blitz: T(6, ['#6aa8ff', '#3040ff', '#f0f8ff'], [0.0075, 0.0060, 0.0060], [0.013, 0, 0], [16, [13, 1], 0.018, 0.25, 0, 0.20]),
  silber: T(7, ['#c0cce8', '#5a6cb8', '#ffffff'], [0.0044, 0.0044, 0.0044], [0.0060, 22, 0.12], [9, [2, 9], 0.009, 1.6, 0.05, 0.04]),
  rune: T(8, ['#b070ff', '#5010ff', '#f4e4ff'], [0.0036, 0.0190, 0.0020], [0.0110, 11, -0.3], [8, [11, 15, 12], 0.018, 1.8, 0.07, 0.04]),
};
// Acht Runen als Bildstreifen (für die Runenspur und den Siegelkreis)
let zeichen = null;
function runenbild() {
  if (zeichen) return zeichen; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 64; g.lineCap = g.lineJoin = 'round';
  const R = [[[0, 0], [0.3, 0], [0.12, 0.35], [0.15, 0.75], [0.5, 1], [0.85, 0.75], [0.88, 0.35], [0.7, 0], [1, 0]], [[0.5, 1], [0.85, 0.5], [0.5, 0], [0.15, 0.5], [0.5, 1]], [[1, 1], [0, 1], [0.5, 0.5], [0, 0], [1, 0]], [[0, 1], [1, 1], [0, 0], [1, 0], [0, 1]], [[0.75, 1], [0.15, 0.45], [0.85, 0.55], [0.25, 0]], [[0, 0], [0, 1], [1, 0], [1, 1]], [[0.5, 0], [0.5, 1], [0.15, 0.6], [0.5, 1], [0.85, 0.6]], [[0, 0], [0.25, 1], [0.5, 0.35], [0.75, 1], [1, 0]]];
  for (const [w, s] of [[9, 'rgba(120,0,0,1)'], [4.5, 'rgba(255,0,0,1)']]) R.forEach((p, i) => { g.strokeStyle = s; g.lineWidth = w; g.filter = w > 6 ? 'blur(3px)' : 'none'; g.beginPath(); p.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](i * 64 + 18 + x * 28, 50 - y * 36)); g.stroke(); });
  zeichen = new THREE.CanvasTexture(c); zeichen.wrapS = THREE.RepeatWrapping; zeichen.colorSpace = THREE.NoColorSpace; zeichen.userData.shared = true; return zeichen;
}
const MISCH = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false };
const VERTEX = `attribute vec4 bahn; attribute vec2 extra; uniform float zeit, uEnde, uMass, uVoll, uKopf; uniform vec3 uEbene, uHoch, uB, uH; uniform int uStil; varying vec4 vS; varying vec2 vT;
float z1(float x){ return fract(sin(x * 91.345) * 47453.545); }
float zack(float s, float n){ float i = floor(s), f = s - i; return mix(z1(i + n), z1(i + 1.0 + n), f) * 2.0 - 1.0; }
void main(){
  float st = floor(extra.x * 0.5 + 0.01), q = extra.x - st * 2.0 < 0.5 ? -1.0 : 1.0, s = bahn.w, al = max(0.0, zeit - extra.y), auf = 1.0 - exp(-al * 4.5), rest = uEnde - s; vec3 T = normalize(bahn.xyz + vec3(1e-6)), B = cross(T, uEbene); B = length(B) > 0.02 ? normalize(B) : normalize(cross(T, vec3(0.31, 0.2, 0.93))); vec3 N = cross(B, T), P = position; float b = st < 0.5 ? uB.x : st < 1.5 ? uB.y : uB.z, tief = 0.0;
  float spitz = smoothstep(-0.001, 0.022, s) * mix(1.0, smoothstep(-0.001, 0.016, rest), 0.75); vec3 Tb = T;
  if (uH.x > 0.0 && (st > 0.5 || uStil == 7)) { float w = (s * uH.y + zeit * uH.z) * 6.28318 + (uStil == 7 ? st * 2.0944 : st * 3.14159), r = uH.x * (uStil == 7 ? 1.0 : auf) * spitz; vec3 o = B * cos(w) + N * sin(w); tief = sin(w); if (uStil != 6 && !(uStil == 2 && st > 1.5) && !(uStil == 4 && st < 1.5) && !(uStil == 8 && st < 1.5)) { P += o * r; Tb = normalize(T + (N * cos(w) - B * sin(w)) * r * uH.y * 6.28318); } }
  if (uStil == 6) { float k = floor(zeit * 18.0), f = st < 0.5 ? 90.0 : 62.0, a = (st < 0.5 ? 0.0045 : uH.x) * smoothstep(0.0, 0.03, s) * smoothstep(0.0, 0.03, rest); P += (B * zack(s * f, k * 7.0 + st * 31.0) + N * zack(s * f, k * 5.0 + st * 17.0 + 3.0)) * a; }
  if (uStil == 4) b *= st < 1.5 ? mix(0.30, 1.0, smoothstep(0.34, 0.0, rest)) : 1.0;
  if (uStil == 8 && st > 0.5 && st < 1.5) P += uEbene * 0.004;
  vec4 v; float bl = q * 0.5 + 0.5;
  if (uStil == 1 && st > 0.5 && st < 1.5) { float n = zack(s * 34.0 - zeit * 3.0, 2.0), h = (0.052 + 0.020 * n) * auf * spitz; P += uHoch * h * bl + (B * sin(s * 60.0 - zeit * 7.0) + N * cos(s * 47.0 - zeit * 6.0)) * 0.006 * bl * bl; v = modelViewMatrix * vec4(P, 1.0); }
  else { v = modelViewMatrix * vec4(P, 1.0); vec3 tv = mat3(modelViewMatrix) * Tb, w = cross(tv, v.xyz); float l = length(w); w = l > 1e-6 ? w / l : vec3(1.0, 0.0, 0.0); v.xyz += w * q * b * mix(0.25, 1.0, spitz) * uMass * (1.0 + 0.5 * uKopf * exp(-rest * 40.0)); }
  vS = vec4(s, q, st, al); vT = vec2(tief, rest); gl_Position = projectionMatrix * v;
}`;
const FRAGMENT = `uniform float zeit, uEnde, uMisch, uWeg, uWelle, uKraft; uniform vec3 uF1, uF2, uF3, uZauber; uniform int uStil; uniform sampler2D rausch, runen; varying vec4 vS; varying vec2 vT;
float z1(float x){ return fract(sin(x * 91.345) * 47453.545); } float z2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Sternchen in Zellen: g = Zellen, r = Größe
float sterne(vec2 p, vec2 zelle, float r, float t){ vec2 g = p / zelle, id = floor(g), f = (fract(g) - 0.5) * zelle; float a = z2(id), b = z2(id + 7.7); f -= (vec2(a, b) - 0.5) * zelle * 0.55; float fun = pow(0.5 + 0.5 * sin(t * (2.5 + 5.0 * a) + b * 40.0), 6.0) * step(0.35, z2(id + 3.1)); vec2 e = abs(f) / r; return fun * (exp(-dot(e, e) * 9.0) * 1.5 + max(0.0, 1.0 - e.x * 0.75) * exp(-e.y * 11.0) + max(0.0, 1.0 - e.y * 0.75) * exp(-e.x * 11.0)); }
void main(){
  float s = vS.x, q = vS.y, st = vS.z, al = vS.w, m = max(0.0, 1.0 - abs(q)), t = zeit, A = 0.0, H = 0.0, D = 0.30, jung = exp(-al * 2.4); vec3 C = uF1; int k = int(st + 0.5);
  if (uStil == 0) { if (k == 0) { A = pow(m, 1.2) * 0.75; H = pow(m, 3.5) * (0.65 + 0.6 * jung) + pow(m, 2.0) * smoothstep(0.80, 1.0, fract(s * 3.0 - t * 0.8)); } else { C = uF2; A = pow(m, 0.8) * (0.55 + 0.35 * vT.x); H = pow(m, 2.0) * smoothstep(0.75, 1.0, fract(s * 4.0 - t * 1.3 + st * 0.5)); } }
  else if (uStil == 1) { if (k == 0) { float n = texture2D(rausch, vec2(s * 5.0 - t * 0.12, q * 0.2 + t * 0.10)).r; C = mix(uF2, uF1, smoothstep(0.30, 0.70, n + m * 0.35)); A = pow(m, 0.7) * (0.7 + 0.8 * n); H = pow(m, 2.6) * (smoothstep(0.50, 0.85, n) * 0.6 + jung * 0.6); A *= 0.85; D = 0.6; }
    else if (k == 1) { float l = q * 0.5 + 0.5, n = texture2D(rausch, vec2(s * 4.2, l * 0.42 - t * 0.80)).r * 0.65 + texture2D(rausch, vec2(s * 9.0 + 0.4, l * 0.95 - t * 1.45)).g * 0.5, f = smoothstep(l * 0.86 - 0.03, l * 0.86 + 0.22, n * 1.08 - 0.10); C = mix(uF1, uF2, smoothstep(0.05, 0.75, l)); A = f * (0.95 - l * 0.45); H = f * smoothstep(0.40, 0.0, l) * 0.25; D = 0.25; } else { C = uF2; A = m * m * 0.22; D = 0.0; } }
  else if (uStil == 2) { if (k == 2) { C = uF2; float g = sterne(vec2(s, q * 0.030 + t * 0.010), vec2(0.015, 0.013), 0.0062, t); A = g * (0.4 + 0.6 * m); H = g * 0.7; D = 0.1; } else { float n = texture2D(rausch, vec2(s * 2.0, q * 0.08)).r, l = sin(q * 1.35 + 0.5) , g = pow(max(0.0, cos(q * 1.5 - 0.55 + n * 0.6 + 0.35 * sin(s * 46.0 - t * 1.6))), 9.0); C = mix(vec3(0.50, 0.17, 0.01), uF1, 0.45 + 0.55 * cos(q * 1.4)); A = smoothstep(0.0, 0.22, m) * (0.72 + 0.35 * l); H = g * 0.85 * smoothstep(0.0, 0.3, m) + pow(m, 2.0) * jung * 0.5; D = 0.95; } }
  else if (uStil == 3) { if (k == 0) { A = m * 0.9; H = m * m * (0.7 + 0.5 * jung); } else { float n = texture2D(rausch, vec2(s * 1.8 + st * 0.37 - t * 0.02, q * 0.22 + t * 0.025 * (st - 1.5))).r, o = texture2D(rausch, vec2(s * 4.1 - st * 0.2, q * 0.5 - t * 0.03)).g; C = mix(uF2, uF1, smoothstep(0.35, 0.70, o)); A = pow(m, 1.4) * smoothstep(0.30, 0.85, n * 0.7 + o * 0.45) * 0.75; float g = sterne(vec2(s + st * 0.13, q * 0.034), vec2(0.020, 0.021), 0.0098, t); H = 1.2 * g * smoothstep(0.0, 0.25, m); A += g * 0.4; D = 0.18; } }
  else if (uStil == 4) { float r = vT.y; if (k == 0) { A = pow(m, 1.0) * 0.8; H = pow(m, 2.2) * (0.35 + 1.0 * exp(-r * 9.0) + 0.7 * smoothstep(0.82, 1.0, fract(s * 2.2 + t * 0.9))); } else if (k == 1) { float n = texture2D(rausch, vec2(s * 0.9 + t * 0.55, q * 0.85)).r * 0.6 + texture2D(rausch, vec2(s * 1.9 + t * 0.95, q * 1.7)).g * 0.5; C = mix(uF2, uF1, n); A = pow(m, 1.3) * smoothstep(0.32, 0.80, n) * (0.55 + 1.2 * exp(-r * 6.0)); H = pow(m, 4.0) * exp(-r * 12.0) * 0.8; D = 0.12; } else { C = uF1; A = m * 0.55; H = m * smoothstep(0.85, 1.0, fract(s * 4.0 + t * 1.4)); } }
  else if (uStil == 5) { if (k == 0) { A = m; H = m * m * (0.4 + 0.8 * jung + 0.4 * z1(floor(s * 260.0) + floor(t * 24.0))); } else { float zl = 0.0095 + 0.004 * st, i = floor(s / zl), z = floor(t * 3.2 + z1(i + st * 40.0) * 9.0), ph = fract(t * 3.2 + z1(i + st * 40.0) * 9.0), r1 = z2(vec2(i, z + st * 9.0)), r2 = z2(vec2(i + 5.0, z)), seite = r1 < 0.5 ? -1.0 : 1.0, l = q * seite, x = (fract(s / zl) - 0.5) - l * (r2 - 0.5) * 1.6, w = ph * (0.6 + 0.4 * r2); A = smoothstep(0.16 * (1.1 - l), 0.0, abs(x)) * step(0.0, l) * smoothstep(w - 0.42, w, l) * smoothstep(w + 0.03, w - 0.01, l) * (1.0 - ph) * 2.2 * (0.35 + 0.65 * jung + 0.25); H = A * 0.35 * (1.0 - l); C = mix(uF1, uF2, l * 0.8); D = 0.1; } }
  else if (uStil == 6) { float z = floor(t * 18.0), an = k == 0 ? 0.8 + 0.4 * z1(z) : step(0.45, z1(floor(s / 0.07) + z * 3.0 + st * 11.0)); A = an * (pow(m, 2.2) * 0.7 + pow(m, 9.0)); H = an * pow(m, 5.0) * (k == 0 ? 1.2 : 0.8); C = k == 0 ? uF1 : mix(uF1, uF2, 0.55); }
  else if (uStil == 7) { float n = texture2D(rausch, vec2(s * 1.5 + st * 0.3, q * 0.07)).r, li = 0.55 + 0.45 * vT.x, g = pow(max(0.0, cos(q * 1.5 - 0.35 + n * 0.7)), 8.0); C = mix(uF2 * 0.22, uF1, clamp(0.02 + 0.85 * cos(q * 1.45 - 0.25) * li, 0.0, 1.0)); A = smoothstep(0.0, 0.25, m) * 0.80; H = (g * 0.75 * li + smoothstep(0.88, 1.0, fract(s * 1.6 - t * 0.35)) * m * 0.9) * smoothstep(0.0, 0.3, m); D = 0.95; }
  else { if (k == 0) { A = pow(m, 1.0) * 0.8; H = pow(m, 3.0) * (0.5 + 0.7 * jung); } else if (k == 1) { float u = s / 0.036, i = floor(u), f = fract(u) - 0.5, ph = sin(t * 2.4 - i * 0.9); vec2 g = vec2((i + 0.5 + clamp(f * 1.02, -0.5, 0.5)) / 8.0, 0.5 + q * 0.5); float r = texture2D(runen, g).r; r *= smoothstep(0.02, 0.25, al - 0.05); A = (r * r * 0.55 + smoothstep(0.45, 0.75, r) * 0.7) * (0.7 + 0.35 * ph); H = smoothstep(0.62, 1.0, r) * (0.45 + 0.45 * ph + jung); C = mix(uF2, uF1, 0.6 + 0.4 * ph); D = 0.5; } else { C = uF2; A = m * 0.8; H = m * m * smoothstep(0.8, 1.0, fract(s * 4.0 - t)); } }
  // Eingerastet: Welle in der Zauberfarbe; vergangen: das Band zerfällt entlang des Rauschens und glüht an den Rändern nach
  float w = exp(-pow((s - uWelle) / 0.05, 2.0)) * (k == 0 ? 1.0 : 0.25); C = mix(C, uZauber * (0.55 + 0.6 * dot(C, vec3(0.333))), uMisch * 0.85); H += w * m * 1.2; A += w * m * 0.5;
  if (uWeg > 0.0) { float n = texture2D(rausch, vec2(s * 3.3, q * 0.35 + st * 0.3)).r * 0.75 + z2(floor(vec2(s * 420.0, q * 6.0))) * 0.25, g = uWeg * 1.25 - 0.12, d = smoothstep(g, g + 0.10, n); float r = smoothstep(0.12, 0.0, abs(n - g - 0.05)); H = H * d * (1.0 - uWeg) + r * A * 0.25; A = A * d + r * A * 0.9; }
  vec3 L = (C * A + mix(mix(C, uF3, 0.85), mix(uZauber, vec3(1.0), 0.6), uMisch) * H) * uKraft; gl_FragColor = vec4(L, clamp((A * D + H * 0.5) * uKraft, 0.0, 0.95));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Siegelkreis um die eingerastete Rune
const KREIS = `uniform float zeit, uAuf, uWeg; uniform vec3 uZauber; uniform sampler2D runen; varying vec2 vU;
void main(){ vec2 p = vU * 2.0 - 1.0; float r = length(p), w = atan(p.y, p.x), t = zeit; if (r > 1.0) discard; float a = 0.0, h = 0.0, f = fwidth(r) + 0.004;
  #define RING(R, B) smoothstep(B + f, B, abs(r - (R)))
  a += RING(0.93, 0.010) + 0.7 * RING(0.70, 0.006); h += 0.6 * RING(0.93, 0.003);
  a += RING(0.98, 0.006) * step(0.35, fract(w * 0.95493 + t * 0.10)); a += RING(0.655, 0.006) * step(0.5, fract(w * 1.90986 - t * 0.22));
  float k = (w + t * 0.35) * 1.90986, i = floor(k), x = fract(k) - 0.5; vec2 g = vec2((mod(i, 8.0) + 0.5 + clamp(x * 1.55, -0.5, 0.5)) / 8.0, 0.5 + (r - 0.815) * 4.8); if (abs(r - 0.815) < 0.104) { float z = texture2D(runen, g).r, an = 0.65 + 0.35 * sin(t * 5.0 + i * 1.7); a += smoothstep(0.1, 0.6, z) * an; h += smoothstep(0.6, 1.0, z) * 0.7 * an; }
  float e = w * 0.95493 - t * 0.12, d = abs(fract(e) - 0.5) * 2.0; a += smoothstep(0.10, 0.0, d + abs(r - 0.70) * 1.6 - 0.02) * 0.9;
  a += exp(-r * 3.2) * 0.16 + smoothstep(0.65, 0.95, r) * smoothstep(1.0, 0.95, r) * 0.10; float auf = smoothstep(0.0, 0.25, uAuf * 1.25 - fract(w / 6.28318 + 0.75)); a *= auf; h *= auf;
  float weg = 1.0 - uWeg; gl_FragColor = vec4((uZauber * a * 1.1 + mix(uZauber, vec3(1.0), 0.7) * h) * weg, 0.12 * min(1.0, a) * weg);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), E = new THREE.Vector3(), F = new THREE.Color();
export class Leuchtspur {
  // flug: () => Funkenflug des Stabs (oder null); ohne Tiefe (PC) liegt die Zeichnung immer vorn
  constructor({ max = LEICHT ? 420 : 900, flug = null, schritt = LEICHT ? 0.009 : 0.005, mitKreis = true } = {}) {
    this.max = max; this.flug = flug; this.schritt = schritt; this.n = 0; this.zustand = 'aus'; this.t = 0; this.rest = 0; const v = max * 6, g = this.geo = new THREE.BufferGeometry(), dyn = (n) => new THREE.BufferAttribute(new Float32Array(v * n), n).setUsage(THREE.DynamicDrawUsage); this.p = dyn(3); this.b = dyn(4); this.x = dyn(2);
    g.setAttribute('position', this.p); g.setAttribute('bahn', this.b); g.setAttribute('extra', this.x); for (let i = 0; i < v; i++) this.x.array[i * 2] = i % 6; const I = new (v > 65535 ? Uint32Array : Uint16Array)((max - 1) * 18); let k = 0; for (let i = 0; i < max - 1; i++) for (const s of [1, 2, 0]) { const a = i * 6 + s * 2; I.set([a, a + 1, a + 6, a + 1, a + 7, a + 6], k); k += 6; } g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
    this.u = { zeit: { value: 0 }, uEnde: { value: 0 }, uMass: { value: 1 }, uVoll: { value: 0 }, uKopf: { value: 0 }, uEbene: { value: new THREE.Vector3(0, 0, 1) }, uHoch: { value: new THREE.Vector3(0, 1, 0) }, uB: { value: new THREE.Vector3() }, uH: { value: new THREE.Vector3() }, uStil: { value: 0 }, uMisch: { value: 0 }, uWeg: { value: 0 }, uWelle: { value: -9 }, uKraft: { value: 1 }, uF1: { value: new THREE.Color() }, uF2: { value: new THREE.Color() }, uF3: { value: new THREE.Color() }, uZauber: { value: new THREE.Color() }, uAuf: { value: 0 }, rausch: { value: rauschen() }, runen: { value: runenbild() } };
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...MISCH, uniforms: this.u, vertexShader: VERTEX, fragmentShader: FRAGMENT })); this.netz.frustumCulled = false; this.netz.renderOrder = 8; this.netz.visible = false; this.netz.matrixAutoUpdate = false; this.netz.name = 'leuchtspur';
    if (mitKreis) { this.kreis = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...MISCH, uniforms: this.u, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: KREIS })); this.kreis.frustumCulled = false; this.kreis.renderOrder = 8; this.kreis.visible = false; this.kreis.matrixAutoUpdate = false; }
    this.P = []; this.mitte = new THREE.Vector3(); this.ort = new THREE.Vector3(); this.lage = new THREE.Quaternion(); this.dreh0 = new THREE.Quaternion();
  }
  get aktiv() { return this.zustand !== 'aus'; }
  an(eltern) { eltern.add(this.netz); if (this.kreis) eltern.add(this.kreis); return this; }
  // id: Leuchtspur aus dem Profil; R, U: rechts und oben der Zeichenebene; hoch: Weltoben (alles im Raum von eltern); tief: Tiefenprüfung
  beginne(id, eltern, R, U, hoch, tief = true) {
    if (this.netz.parent !== eltern) this.an(eltern); const s = this.stil = STILE[id] || STILE.standard, u = this.u; this.n = 0; this.P.length = 0; this.ende = 0; this.geo.setDrawRange(0, 0); this.zustand = 'zeichnen'; this.t = 0; this.rest = 0; this.netz.visible = true; if (this.kreis) this.kreis.visible = false;
    u.uEbene.value.crossVectors(R, U).normalize(); u.uHoch.value.copy(hoch); u.uStil.value = s.nr; u.uB.value.fromArray(s.b); u.uH.value.fromArray(s.h); u.uF1.value.copy(s.f[0]); u.uF2.value.copy(s.f[1]); u.uF3.value.copy(s.f[2]); u.uMisch.value = 0; u.uWeg.value = 0; u.uWelle.value = -9; u.uKraft.value = 1; u.uMass.value = 1; u.uKopf.value = 1; u.uEnde.value = 0; u.uAuf.value = 0;
    this.netz.matrix.identity(); this.R = R.clone(); this.U = U.clone(); for (const m of [this.netz.material, this.kreis?.material]) if (m) m.depthTest = tief; this.siegelT = 0; this.k0 = 0;
  }
  setze(i, p, d, s) { const a = this.p.array, b = this.b.array, x = this.x.array, z = this.u.zeit.value; for (let k = i * 6; k < i * 6 + 6; k++) { a[k * 3] = p.x; a[k * 3 + 1] = p.y; a[k * 3 + 2] = p.z; b[k * 4] = d.x; b[k * 4 + 1] = d.y; b[k * 4 + 2] = d.z; b[k * 4 + 3] = s; x[k * 2 + 1] = z; } }
  // Neuer Punkt der Zeichnung: das Stück davor wird jetzt, da die Fortsetzung bekannt ist, als weiche Kurve festgeschrieben
  punkt(p) {
    if (this.zustand !== 'zeichnen') return; const P = this.P; P.push(p.clone()); const n = P.length, von = this.n;
    if (n === 1) { this.setze(0, p, this.R, 0); this.n = 1; } else if (n > 2) this.stueck(P[Math.max(0, n - 4)], P[n - 3], P[n - 2], P[n - 1]);
    this.kopf(p, von);
  }
  stueck(a, b, c, d) {
    const l = b.distanceTo(c); if (l < 1e-6) return; const m = Math.max(1, Math.ceil(l / this.schritt)); for (let i = 1; i <= m && this.n < this.max - 1; i++) { const t = i / m, t2 = t * t, t3 = t2 * t, w = [-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2], v = [-1.5 * t2 + 2 * t - 0.5, 4.5 * t2 - 5 * t, -4.5 * t2 + 4 * t + 0.5, 1.5 * t2 - t];
      A.set(0, 0, 0); B.set(0, 0, 0); [a, b, c, d].forEach((q, k) => { A.addScaledVector(q, w[k]); B.addScaledVector(q, v[k]); }); this.ende += l / m; this.setze(this.n++, A, B, this.ende); }
  }
  glatt(von, bis) { const a = this.p.array, b = this.b.array; for (let i = Math.max(0, von); i <= bis; i++) { const l = Math.max(0, i - 3), r = Math.min(bis, i + 3); B.set(a[r * 18] - a[l * 18], a[r * 18 + 1] - a[l * 18 + 1], a[r * 18 + 2] - a[l * 18 + 2]); if (B.lengthSq() < 1e-9) continue; for (let k = i * 6; k < i * 6 + 6; k++) { b[k * 4] = B.x; b[k * 4 + 1] = B.y; b[k * 4 + 2] = B.z; } } }
  // Das Bandende hängt an der Stabspitze, auch zwischen zwei aufgenommenen Punkten
  kopf(p, von = this.n) {
    if (this.zustand !== 'zeichnen' || !this.P.length || this.n >= this.max - 1) return;   // volles Band bleibt stehen
    const l = this.P[Math.max(0, this.P.length - 2)]; B.copy(p).sub(l); if (B.lengthSq() < 1e-10) B.copy(this.R); let a = this.n; const z = this.P.length > 1 ? l.distanceTo(p) : 0; this.setze(a, p, B, this.ende + z); this.zahl = a + 1; this.u.uEnde.value = this.ende + z; this.geo.setDrawRange(0, Math.max(0, this.zahl - 1) * 18);
    von = Math.max(0, Math.min(von, a) - 3); this.glatt(von, a); const s = von * 6, e = (a + 1) * 6 - s; for (const [q, w] of [[this.p, 3], [this.b, 4], [this.x, 2]]) { q.addUpdateRange(s * w, e * w); q.needsUpdate = true; }
  }
  mass() { const P = this.P, m = this.mitte.set(0, 0, 0); if (!P.length) return; const k = new THREE.Box2(), v = new THREE.Vector2(); let z = 0; for (const p of P) { k.expandByPoint(v.set(p.dot(this.R), p.dot(this.U))); z += p.dot(this.u.uEbene.value); } k.getCenter(v); m.addScaledVector(this.R, v.x).addScaledVector(this.U, v.y).addScaledVector(this.u.uEbene.value, z / P.length); k.getSize(v); this.radius = Math.max(0.03, Math.hypot(v.x, v.y) / 2); this.dreh0.setFromRotationMatrix(M1.makeBasis(this.R, this.U, this.u.uEbene.value)); }
  // Rune erkannt: zum Siegel zusammenziehen
  raste(farbe) { if (this.zustand !== 'zeichnen') return; this.mass(); this.zustand = 'siegel'; this.t = 0; this.u.uKopf.value = 0; this.zauberfarbe(farbe); this.u.uWelle.value = 0; if (this.kreis) this.kreis.visible = true; }
  zauberfarbe(f) { const c = this.u.uZauber.value.set(f), h = c.getHSL({}); c.setHSL(h.h, Math.min(1, h.s * 1.15), Math.min(0.62, h.l)); }
  wirke(farbe) { if (this.zustand === 'zeichnen') { this.mass(); this.zauberfarbe(farbe); this.u.uKopf.value = 0; this.k0 = 0; } else if (this.zustand !== 'siegel') return; else this.k0 = this.siegelT; this.zustand = 'wirken'; this.t = 0; this.schauer(LEICHT ? 14 : 30, 1.2); }
  verpuffe() { if (this.zustand === 'aus' || this.zustand === 'wirken') return; if (this.zustand === 'zeichnen') { this.mass(); this.siegelT = 0; } this.zustand = 'verpufft'; this.t = 0; this.u.uKopf.value = 0; this.schauer(LEICHT ? 10 : 22, 0.4); }
  aus() { this.zustand = 'aus'; this.netz.visible = false; if (this.kreis) this.kreis.visible = false; }
  schauer(n, v) { const f = this.flug?.(); if (f) for (let i = 0; i < n; i++) this.funke(f, v); }
  funke(f, v = 0, kopf = false) {
    const p = this.stil.p, P = this.P; if (!P.length) return; const r = Math.random; A.copy(P[kopf ? P.length - 1 : Math.floor(r() * P.length)]).applyMatrix4(this.netz.matrix).applyMatrix4(this.netz.parent.matrixWorld); B.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); A.addScaledVector(B, 0.008); B.multiplyScalar((p[5] + v) * (0.4 + r())); F.copy(r() < 0.6 ? this.stil.f[0] : this.stil.f[1]).lerp(this.u.uZauber.value, this.u.uMisch.value * 0.8);
    const b = p[1][Math.floor(r() * p[1].length)]; f.neu(A, B, p[2] * (0.45 + 0.8 * r()) * (b === 0 ? 0.45 : 1), p[3] * (0.6 + 0.7 * r()), p[4] * (0.6 + 0.7 * r()), b, F); if (f.netz) f.netz.visible = true;
  }
  // spitze, richtung: Stabspitze und Zielrichtung in der Welt
  update(dt, zeit, spitze = null, richtung = null) {
    const u = this.u; u.zeit.value = zeit; if (this.zustand === 'aus') return; this.t += dt; const t = this.t, el = this.netz.parent, z = this.zustand, L = (a, b, k) => a + (b - a) * k;
    if (z === 'zeichnen') { const f = this.flug?.(); if (f && this.P.length > 1) { this.rest += dt * this.stil.p[0] * (LEICHT ? 0.5 : 1); while (this.rest > 1) { this.rest--; this.funke(f, 0, Math.random() < 0.6); } } return; }
    if (z === 'verpufft') { const k = t / 0.7; if (k >= 1) return this.aus(); u.uWeg.value = k; this.netz.matrix.premultiply(M1.makeTranslation(D.copy(u.uHoch.value).multiplyScalar(-dt * t * 0.35))); if (this.kreis?.visible) { u.uAuf.value = Math.max(0, u.uAuf.value - dt * 5); this.kreis.matrix.premultiply(M1); if (u.uAuf.value <= 0) this.kreis.visible = false; } return; }
    // Siegel: Ziel ist ein Punkt kurz vor der Stabspitze, quer zur Zielrichtung
    if (!spitze || !el) return; el.updateWorldMatrix(true, false); M1.copy(el.matrixWorld).invert(); A.copy(richtung); let g, k, vor = 0.055, weg = 0;
    if (z === 'siegel') { this.siegelT = Math.min(1, t / 0.42); k = this.siegelT; const e = k * k * (3 - 2 * k); u.uMisch.value = e; u.uWelle.value = L(-0.1, u.uEnde.value + 0.4, Math.min(1, t / 0.45)); u.uAuf.value = THREE.MathUtils.clamp((t - 0.18) / 0.35, 0, 1); g = L(1, 0.056 / this.radius, e) * (1 + 0.05 * Math.sin(t * 5) * e); k = e; if (t > 0.45) { const f = this.flug?.(); if (f) { this.rest += dt * 12; while (this.rest > 1) { this.rest--; this.funke(f); } } } u.uWeg.value = 0; }
    else { const q = t / 0.42; if (q >= 1) return this.aus(); const e = 1 - (1 - q) ** 3; k = Math.max(this.k0 * this.k0 * (3 - 2 * this.k0), Math.min(1, q * 2.2)); vor = 0.055 + e * 0.95; g = L(1, 0.056 / this.radius, Math.max(this.k0, Math.min(1, q * 2.5))) * (1 + e * 1.9); u.uMisch.value = 1; weg = q; u.uWeg.value = Math.max(0, q * 1.25 - 0.25); u.uKraft.value = 1 + 1.2 * Math.exp(-q * 6); if (this.kreis) { this.kreis.visible = true; u.uAuf.value = Math.max(u.uAuf.value, Math.min(1, q * 5)); } }
    D.copy(spitze).addScaledVector(richtung, vor).applyMatrix4(M1); this.ort.lerpVectors(this.mitte, D, k);
    // Lage: Runenebene quer zur Zielrichtung, oben bleibt oben
    E.copy(richtung).transformDirection(M1).negate(); A.copy(u.uHoch.value).cross(E); if (A.lengthSq() < 1e-4) A.copy(this.R); A.normalize(); B.crossVectors(E, A); Q.setFromRotationMatrix(M2.makeBasis(A, B, E)); this.lage.copy(this.dreh0).slerp(Q, k); if (z === 'siegel') this.lage.multiply(Q.setFromAxisAngle(Z, Math.sin(t * 1.7) * 0.10 * k));
    u.uMass.value = L(1, 0.42, k) * (1 + weg * 1.6); M1.makeRotationFromQuaternion(this.lage).multiply(M2.makeRotationFromQuaternion(Q.copy(this.dreh0).invert())); this.netz.matrix.makeTranslation(this.ort).multiply(M2.makeScale(g, g, g)).multiply(M1).multiply(M2.makeTranslation(D.copy(this.mitte).negate()));
    if (this.kreis) { const r = this.radius * g * 3.3; this.kreis.matrix.compose(this.ort, this.lage, D.set(r, r, r)); }
  }
  dispose() { this.netz.removeFromParent(); this.kreis?.removeFromParent(); this.geo.dispose(); this.netz.material.dispose(); this.kreis?.geometry.dispose(); this.kreis?.material.dispose(); }
}
