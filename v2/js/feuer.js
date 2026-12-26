// Echtes Feuer für alle Flammen im Spiel: Kerzen, Fackeln, Lagerfeuer, Feuerbecken, Kamin und Feuerwände.
// Die Kits brachten einfache Zackenformen mit (Stoffe *_Flamme). feuerFuer(pfx, leicht) nimmt sie heraus und setzt an dieselbe Stelle Flächen, die sich zum
// Betrachter drehen und eine gerechnete Feuerströmung zeigen (assets/feuer/flammen.jpg: 8 x 8 Bilder als Schleife, Rot Fackel, Grün Lagerfeuer,
// Blau Feuerwand; Quelle: stages/23-feuer). Große Feuer bestehen aus mehreren Lagen an verschiedenen Orten (in VR räumlich), dazu fliegen Funken auf.
// Kerzen zeichnet der Shader selbst: Tropfenform, blauer Fuß, Docht und ein kleiner Lichthof.
// Alles läuft über die Bewegungsfelder rf* (rfmove.js), die StaticBatch, Instanzen und gruppe() schon mitnehmen: ein Stoff, je Welt ein Zeichenaufruf.
//   rfPiv Fußpunkt · rfA [Hochachse (Feuerwand: Querachse), Ecke quer] · rfB [Breite, Höhe, Ecke hoch, Versatz zum Betrachter]
//   rfC [Art, Zufall, Tempo, Kraft] · rfD [Takt, Schwingen rad, Schwingen Hz, Maßstab]
// Hängt die Flamme an einem schwingenden Träger (Laterne, Kronleuchter), ist position dessen Aufhängung und normal die Schwingachse; sonst nur der Umriss.
import * as THREE from 'three';
import { lib, weltbilder } from './assets.js';
import { RFT } from './rfmove.js';
import './luft.js';

export const KERZE = 0, FACKEL = 1, LAGER = 2, WAND = 3, FUNKE = 4;
// rwRoh: packbild.js lässt dieses Bild ungepackt. Es trägt in Rot, Grün und Blau drei verschiedene Feuer; ein verdichteter Block kennt nur eine Farbrichtung, die Flammen bekämen Kästchen
let laden = null, LEICHT = false, DA = false; const BILD = { value: null };
export const feuerDa = () => DA;
export function ladeFeuer(leicht) {
  return laden ||= new Promise((ok) => { LEICHT = leicht; new THREE.TextureLoader().load('assets/feuer/flammen.jpg', (t) => { t.image.rwRoh = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.userData.shared = true; weltbilder.add(t); BILD.value = t; DA = true; ok(true); }, undefined, () => { console.warn('Feuerbild fehlt, es bleibt bei den bisherigen Flammen'); ok(false); }); });
}

const VERT = `uniform float uRfT; attribute vec3 rfPiv; attribute vec4 rfA, rfB, rfC, rfD; varying vec2 vU; flat varying vec4 vF; flat varying vec3 vT; varying float vK;
#include <common>
#include <fog_pars_vertex>
void main(){
  #include <begin_vertex>
  float an = dot(abs(transformed - position), vec3(1.0)) > 1e-4 ? 0.0 : 1.0;   // Fernstufen (lodMaterial) ziehen das Netz auf einen Punkt zusammen
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  vec3 P = (M * vec4(rfPiv, 1.0)).xyz;
  if (rfD.y > 0.0) {   // Schwung des Trägers, gleich gerechnet wie in rfmove.js
    vec3 R = (M * vec4(position, 1.0)).xyz, d = P - R, a = normalize(mat3(M) * normal); float hs = rfD.w < 0.0 ? 0.0 : fract(sin(dot(floor(R.xz * 3.1) + floor(R.y * 2.0), vec2(12.9898, 78.233))) * 43758.5453), w = rfD.y * sin(6.2831853 * rfD.z * (uRfT + hs * 17.0 + rfD.x * 3.0));
    P = R + d * cos(w) + cross(a, d) * sin(w) + a * dot(a, d) * (1.0 - cos(w));
  }
  vec3 hoch = normalize(mat3(M) * rfA.xyz), z = cameraPosition - P; float mas = abs(rfD.w) * length(M[1].xyz), weit = length(z); vec3 zn = z / max(weit, 1e-3);
  float ort = rfD.w < 0.0 ? 0.0 : fract(sin(dot(floor(P.xz * 3.1) + floor(P.y * 2.0), vec2(12.9898, 78.233))) * 43758.5453), art = rfC.x, t = (uRfT + rfD.x) * rfC.z / sqrt(max(abs(rfD.w) > 0.0 ? mas : 1.0, 0.2)), zufall = fract(ort + rfC.y);
  float b = rfB.x * mas * an, h = rfB.y * mas * an; vec2 e = vec2(rfA.w, rfB.z); vec3 quer, auf; vK = 0.0;
  if (art > 2.5 && art < 3.5) { quer = hoch; auf = vec3(0.0, 1.0, 0.0); }   // Feuerwand steht fest
  else {
    vec3 q = cross(hoch, zn); float l = length(q); quer = l > 0.02 ? q / l : vec3(1.0, 0.0, 0.0);
    float kipp = dot(hoch, zn); vK = smoothstep(0.2, 0.9, kipp); auf = normalize(hoch - zn * kipp * (art > 3.5 ? 1.0 : 0.62 * smoothstep(0.15, 0.95, abs(kipp)) + 0.15));   // von oben gesehen lehnt sich das Feuer zum Auge
  }
  vec3 W = P + zn * rfB.w * mas; vF = vec4(art, 0.0, zufall, rfC.w); vT = color; vU = vec2(e.x + 0.5, e.y);
  if (art > 3.5) {   // Funken steigen im Wirbel auf und verglühen
    float f = fract(t * 0.42 + zufall * 7.0 + rfC.y * 13.0), w = f * 5.0 + zufall * 40.0 + rfC.y * 17.0; float rauf = h * pow(f, 0.82);
    W += hoch * rauf + vec3(sin(w) + 0.6 * sin(w * 2.3 + 1.0), 0.0, cos(w * 1.1) + 0.6 * cos(w * 1.9)) * (0.05 + 0.14 * f) * h * 0.55;
    float gr = b * smoothstep(0.0, 0.05, f) * (1.0 - 0.55 * f); gr = max(gr, weit * 0.0016 * step(0.0001, b)); W += (quer * e.x + auf * (e.y - 0.5) * 1.25) * gr; vF.y = f; vF.w *= (1.0 - f * f) * (0.65 + 0.35 * sin(t * 23.0 + zufall * 50.0));
  } else if (art < 0.5) {   // Kerze: e.y 0 … 1 reicht von unter dem Docht bis über die Spitze
    float un = sin(t * 7.3 + zufall * 30.0) * 0.5 + sin(t * 11.7 + zufall * 17.0) * 0.3 + sin(t * 2.1 + zufall * 9.0) * 0.6; vF.y = un; W += quer * e.x * b + auf * (e.y - 0.21) * h;
  } else { vF.y = t * 30.0 + zufall * 640.0; if (fract(rfC.y * 7.31 + ort) > 0.5) vU.x = 1.0 - vU.x; W += quer * e.x * b + auf * (e.y - 0.025) * h; }
  vec4 mvPosition = viewMatrix * vec4(W, 1.0); gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = `uniform sampler2D uFeuer; uniform float uRfT; varying vec2 vU; flat varying vec4 vF; flat varying vec3 vT; varying float vK;
#include <common>
#include <fog_pars_fragment>
vec3 bild(float f, vec2 u){ f = mod(f, 64.0); return texture2D(uFeuer, vec2((u.x + mod(f, 8.0)) / 8.0, 1.0 - (floor(f / 8.0) + 1.0 - u.y) / 8.0)).rgb; }
// Glut: je heißer, desto weiter laufen Rot, Gelb und zuletzt Weiß voll
vec3 glut(float x, vec3 ton){ return 1.0 - exp(-x * ton); }
void main(){
  float art = vF.x, D = 0.0; vec3 L = vec3(0.0); vec3 ton = vT;
  if (art < 0.5) {
    vec2 p = vec2((vU.x - 0.5) * 1.9, vU.y * 2.35 - 0.50); float un = vF.y; p.x -= 0.045 * un * smoothstep(0.1, 1.1, p.y) * p.y; float gr = 1.0 + 0.055 * un, y = p.y / gr;
    float s = clamp(y, 0.0, 1.0), breit = 0.205 * pow(sin(3.14159 * pow(s, 0.60)), 0.80) * (1.0 - 0.18 * s) + 0.004, kante = breit - abs(p.x), innen = smoothstep(-0.008, 0.045, kante) * step(0.0, y) * step(y, 1.0);
    float kern = smoothstep(0.0, 1.0, kante / max(breit, 1e-3)), saat = smoothstep(0.10, 0.42, y) * (1.0 - 0.35 * smoothstep(0.75, 1.0, y)); float hell = innen * (0.10 + 0.90 * saat) * (0.45 + 0.75 * kern);
    L = glut(hell * 9.0, ton) * 1.25; L += vec3(0.05, 0.16, 0.75) * innen * smoothstep(0.34, 0.02, y) * (1.1 - 0.6 * kern) * 0.9;   // blauer Fuß
    float docht = smoothstep(0.022, 0.010, abs(p.x + 0.010 * sin(y * 9.0))) * smoothstep(-0.12, -0.10, p.y) * smoothstep(0.20, 0.17, p.y); D = docht * 0.9; L *= 1.0 - docht * 0.85; L += vec3(1.0, 0.30, 0.05) * docht * smoothstep(0.06, 0.17, p.y);
    float r = length((p - vec2(0.0, 0.42)) * vec2(1.0, 0.85)), hof = max(0.0, 1.0 - r / 0.92); L += ton * hof * hof * hof * (0.20 + 0.03 * un); D = max(D, max(innen * 0.99, hof * hof * hof * 0.22)); L *= vF.w;
  } else if (art < 3.5) {
    float f = floor(vF.y), k = vF.y - f; vec2 u = clamp(vU, vec2(0.006), vec2(0.994)); vec3 m = mix(bild(f, u), bild(f + 1.0, u), k); float x = art < 1.5 ? m.r : art < 2.5 ? m.g : m.b; x *= x;
    float bogen = (u.x - 0.5) * 2.4; x *= smoothstep(0.0, 0.05 + 0.22 * vK, u.y - (0.02 + 0.16 * vK) * bogen * bogen);   // Fuß rund auslaufen lassen, vor allem von oben gesehen
    float heiss = x * x * 5.5 + x * 1.7; L = glut(heiss * vF.w, ton) * 1.30; D = (1.0 - exp(-x * 7.0)) * 0.93 * vF.w;
    L += vec3(0.03, 0.08, 0.32) * smoothstep(0.16, 0.0, u.y) * smoothstep(0.10, 0.5, x) * 0.5;
  } else { vec2 p = (vU - 0.5) * 2.0; float r = dot(p, p), x = exp(-r * 7.0) + 0.16 * max(0.0, 1.0 - r); L = glut(x * 5.0, ton) * vF.w * 1.4; }
  if (max(L.r, max(L.g, L.b)) < 0.004 && D < 0.004) discard;
  gl_FragColor = vec4(L, D);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
  { vec4 merk = gl_FragColor; vec3 a, b; gl_FragColor = vec4(0.0);
    {
      #include <fog_fragment>
    }
    a = gl_FragColor.rgb; gl_FragColor = vec4(1.0);
    {
      #include <fog_fragment>
    }
    b = gl_FragColor.rgb; gl_FragColor = merk * pow(clamp(b.g - a.g, 0.0, 1.0), 0.75); }
  #endif
}`;

let STOFF = null;
export function feuerstoff() {
  if (STOFF) return STOFF;
  // Kopien (Fernstufen, Instanzen) teilen sich Zeit und Bild, statt sie zu vervielfältigen
  class Feuerstoff extends THREE.ShaderMaterial { clone() { const m = new Feuerstoff(EIN()); m.uniforms = { ...this.uniforms }; m.name = this.name; m.userData = { ...this.userData }; return m; } }
  const EIN = () => ({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uRfT: RFT, uFeuer: BILD }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, vertexColors: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  STOFF = new Feuerstoff(EIN()); STOFF.uniforms.uRfT = RFT; STOFF.uniforms.uFeuer = BILD; STOFF.name = 'RF_Feuer'; STOFF.userData = { shared: true, feuer: true }; return STOFF;
}

// ---- Netz aus einer Liste von Flächen { x y z, art, b, h, ton [r g b], zufall, tempo, kraft, vor, achse }
const ORANGE = [1.0, 0.235, 0.035], GLUT = [1.0, 0.30, 0.05];
export function feuerNetz(l) {
  const T = l.filter(q => q.traeger); if (T.length) { const g = (k, f) => f(...T.map(q => q[k])); l = [...l, { x: (g('x', Math.min) + g('x', Math.max)) / 2, y: g('y', Math.min), z: (g('z', Math.min) + g('z', Math.max)) / 2, b: 0, h: 0, art: KERZE, umriss: [[g('x', Math.min) - 0.1, g('y', Math.min), g('z', Math.min) - 0.1], [g('x', Math.max) + 0.1, Math.max(...T.map(q => q.y + q.h)), g('z', Math.max) + 0.1]] }]; }   // unsichtbare Fläche: hält den Umriss am Ort der Flammen
  const n = l.length, nor = new Float32Array(n * 12), pos = new Float32Array(n * 12), piv = new Float32Array(n * 12), A = new Float32Array(n * 16), B = new Float32Array(n * 16), C = new Float32Array(n * 16), D = new Float32Array(n * 16), F = new Float32Array(n * 12), I = new Uint16Array(n * 6);
  l.forEach((q, i) => {
    const ax = q.achse || [0, 1, 0], ton = q.ton || ORANGE;
    for (let k = 0; k < 4; k++) {
      const u = k === 1 || k === 2 ? 0.5 : -0.5, v = k > 1 ? 1 : 0, o = i * 4 + k; piv.set([q.x, q.y, q.z], o * 3); A.set([...ax, u], o * 4); B.set([q.b, q.h, v, q.vor || 0], o * 4); C.set([q.art, q.zufall ?? (i * 0.381966) % 1, q.tempo ?? 1, q.kraft ?? 1], o * 4); D.set([0, q.traeger?.osc || 0, q.traeger?.of || 0, 1], o * 4); nor.set(q.traeger?.ax || [0, 1, 0], o * 3); F.set(ton, o * 3);
      const r = q.art === FUNKE ? q.h * 0.3 : q.b / 2, wand = q.art === WAND; pos.set(q.traeger ? q.traeger.piv : q.umriss ? q.umriss[k >> 1] : [q.x + (wand ? ax[0] * u * q.b : u * 2 * r), q.y + (v - (q.art === KERZE ? 0.21 : 0.025)) * q.h, q.z + (wand ? ax[2] * u * q.b : (k & 1 ? 1 : -1) * r)], o * 3);   // nur für den Umriss: der Shader stellt die Flächen auf
    }
    const o = i * 4; I.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6);
  });
  const g = new THREE.BufferGeometry(), a = (k, f, s) => g.setAttribute(k, new THREE.BufferAttribute(f, s)); a('position', pos, 3); a('normal', nor, 3); a('color', F, 3); a('rfPiv', piv, 3); a('rfA', A, 4); a('rfB', B, 4); a('rfC', C, 4); a('rfD', D, 4); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.shared = true; return g;
}
// Ein Feuer als Liste von Flächen. m: { x, y, z, bx, bz, h } Fuß und Maße der Flamme, stufe 0 nah, 1 mittel, 2 fern
let ZAHL = 0;
export function feuer({ x, y, z, bx, bz = bx, h, ton, art = null, funken = null }, stufe = 0) {
  const B = Math.max(bx, bz), k = Math.min(bx, bz), l = [], s = (ZAHL++ * 0.618034) % 1, weit = B / h; ton ||= ORANGE;
  if (art === KERZE || (art === null && h < 0.24 && B < 0.17)) return [{ x, y, z, art: KERZE, b: h * 1.9, h: h * 2.35, ton, zufall: s, tempo: 1, kraft: 1 }];
  const tempo = Math.min(1.7, Math.max(0.62, Math.sqrt(0.75 / h)));
  const flaeche = (dx, dz, mass, a, kraft, i) => { const H = h * mass * (a === FACKEL ? 1.42 : 1.72), nat = a === FACKEL ? 0.5 : 0.545, br = a === FACKEL ? B / 0.40 : Math.max(k, B * 0.72) / 0.52; l.push({ x: x + dx, y, z: z + dz, art: a, b: Math.min(H * nat * 1.45, Math.max(H * nat * 0.8, br * mass)), h: H, ton, zufall: (s + i * 0.271) % 1, tempo: tempo * (1 + 0.08 * (i % 3 - 1)), kraft, vor: 0 }); };
  if (art === FACKEL || (art === null && weit < 0.62 && B < 0.6)) { flaeche(0, 0, 1, FACKEL, 1, 0); if (!stufe && (h > 0.3) && !LEICHT) { flaeche(k * 0.10, -k * 0.12, 0.74, FACKEL, 0.7, 1); } }
  else if (weit > 1.25 && B > k * 1.5) {   // langes Feuer (Kamin): Lagen nebeneinander
    const n = stufe ? 2 : Math.min(LEICHT ? 3 : 5, Math.max(3, Math.round(weit * 3))), quer = bx >= bz; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, mass = 1.12 - 0.36 * Math.abs(u) * 2 - (i % 2 ? 0.08 : 0); flaeche(quer ? u * B * 0.82 : ((i % 2) - 0.5) * k * 0.5, quer ? ((i % 2) - 0.5) * k * 0.5 : u * B * 0.82, mass, LAGER, 0.85, i); }
  } else { const n = stufe > 1 ? 1 : stufe || LEICHT ? 2 : 3; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + s * 6.283, r = n > 1 ? 0.15 + 0.08 * Math.min(1, weit) : 0; flaeche(Math.cos(a) * r * bx, Math.sin(a) * r * bz, i ? 0.86 - 0.08 * i : 1, i === 1 ? FACKEL : LAGER, n > 1 ? 0.8 : 1, i); } }
  const nf = stufe ? 0 : funken ?? (h > 0.3 ? Math.min(14, Math.round(3 + h * 6)) : 0), N = LEICHT ? Math.ceil(nf / 2) : nf;
  for (let i = 0; i < N; i++) { const a = i * 2.4 + s * 9, r = Math.sqrt((i + 0.5) / N) * 0.32; l.push({ x: x + Math.cos(a) * r * bx, y: y + h * 0.12, z: z + Math.sin(a) * r * bz, art: FUNKE, b: Math.min(0.055, 0.010 + 0.015 * h), h: h * 1.5 + 0.25, ton: ton === ORANGE ? GLUT : ton, zufall: (s + i * 0.618034) % 1, tempo: tempo * (0.7 + 0.5 * ((i * 0.37) % 1)), kraft: 1 }); }
  return l;
}
export const feuerMesh = (l) => { const m = new THREE.Mesh(feuerNetz(l), feuerstoff()); m.renderOrder = 2; return m; };

// ---- Flammen eines Bausteins finden: zusammenhängende Körper, dann überlappende Zungen zu einem Feuer zusammenfassen
const lies = (a) => { const n = a.count, F = new Float32Array(n * 3); for (let i = 0; i < n; i++) { F[i * 3] = a.getX(i); F[i * 3 + 1] = a.getY(i); F[i * 3 + 2] = a.getZ(i); } return F; };
function koerper(p) {
  const P = lies(p.geo.attributes.position), C = p.geo.attributes.color ? lies(p.geo.attributes.color) : null, I = p.geo.index?.array, n = P.length / 3, V = new Int32Array(n), je = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 4000) + ',' + Math.round(P[i * 3 + 1] * 4000) + ',' + Math.round(P[i * 3 + 2] * 4000); if (!je.has(k)) je.set(k, i); V[i] = je.get(k); }
  const w = (i) => { while (V[i] !== i) i = V[i] = V[V[i]]; return i; }, m = I ? I.length : n; for (let i = 0; i < m; i += 3) { const a = w(I ? I[i] : i), b = w(I ? I[i + 1] : i + 1), c = w(I ? I[i + 2] : i + 2); V[b] = a; V[w(c)] = a; }
  const K = new Map(); for (let i = 0; i < n; i++) { const r = w(i); let k = K.get(r); if (!k) K.set(r, k = { a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9], c: [0, 0, 0], n: 0 }); for (let q = 0; q < 3; q++) { const x = P[i * 3 + q]; if (x < k.a[q]) k.a[q] = x; if (x > k.b[q]) k.b[q] = x; if (C) k.c[q] += C[i * 3 + q]; } k.n++; }
  return [...K.values()].map(k => ({ ...k, c: k.c.map(x => x / k.n), bew: p.mov?.bew || 'starr', traeger: p.mov?.bew === 'starr' && p.mov.osc ? { piv: p.mov.piv.toArray(), ax: p.mov.ax.toArray(), osc: p.mov.osc, of: p.mov.of } : null }));
}
const breite = (p) => { p.geo.computeBoundingBox(); return p.geo.boundingBox.max.x - p.geo.boundingBox.min.x; };
const nah = (p, q) => { const r = 0.02 + 0.06 * Math.min(p.b[1] - p.a[1], q.b[1] - q.a[1]); for (const k of [0, 2]) if (p.a[k] > q.b[k] + r || q.a[k] > p.b[k] + r) return false; return p.a[1] < q.b[1] && q.a[1] < p.b[1]; };
function zusammen(l) {
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (nah(l[i], l[j])) { const p = l[i], q = l[j], g = (k) => (k.b[0] - k.a[0]) * (k.b[1] - k.a[1]); if (g(q) > g(p)) p.c = q.c; for (let k = 0; k < 3; k++) { p.a[k] = Math.min(p.a[k], q.a[k]); p.b[k] = Math.max(p.b[k], q.b[k]); } l.splice(j, 1); i = -1; break; }
  return l;
}
// Farbton: warme Flammen einheitlich, farbige (blau, grün, violett) behalten ihren Ton
const tonAus = (c) => { const m = Math.max(...c); if (m <= 0 || (c[0] >= c[1] && c[1] >= c[2] * 0.9)) return ORANGE; return c.map(x => Math.max(0.05, x / m)); };
const GROSS = { MO_Kaminfeuer: 1.55 };   // Feuer, die höher schlagen sollen als die alten Zungen
const FLAMME = /_Flamme$/, NIE = /Sonnenkristall|Hoellenportal|Bookcase|Glutpilze|Schmucktanne|Totempfahl|Iglu|Aquarium/;   // dort ist es Kristall, Tränkeinhalt, Pilzhut, Lichterkette oder Auge
const ZUNGEN = /^(MO_Kaminfeuer|DG_Wandfackel|DG_Feuerschale|DG_Oellampe|DG_Glutbecken|DG_Schlangenfackel|EH_Kohleofen)(_|$)/, FROST = /^RK_(Frostfackel|Frostaltar|Riesenschaedel)(_|$)/, FROSTTON = [0.06, 0.42, 1.0];   // Bausteine, deren Zungen aus dem Glut- oder Eisstoff sind
// Tore mit Flammenvorhang: die gemalten Zungen (Umriss höchstens so breit) weichen zwei Lagen Feuerwand
const VORHANG = { DG_Ankunft: { breit: 2.8, x: 0, y: 0.02, z: -0.16, b: 3.3, h: 4.9 } };
// Die Glutfläche hinter dem Vorhang: unten hell, nach oben dunkelrot (vorher eine gleichmäßig orange Platte)
function tiefe(e, T) {
  for (const p of e.parts) { if (T.includes(p) || !/_Glut$/.test((p.still || p.mat).name) || !p.geo.attributes.color) continue; const P = lies(p.geo.attributes.position), C = lies(p.geo.attributes.color), g = koerper(p).filter(q => q.b[0] - q.a[0] > 2 && q.b[1] - q.a[1] > 3); if (!g.length) continue;
    for (let i = 0; i < P.length; i += 3) for (const q of g) if ([0, 1, 2].every(k => P[i + k] >= q.a[k] - 1e-3 && P[i + k] <= q.b[k] + 1e-3)) { const u = Math.max(0, 1 - (P[i + 1] - q.a[1]) / (q.b[1] - q.a[1])), w = 0.10 + 0.62 * u * u; C[i] = 0.95 * w; C[i + 1] = 0.16 * w * w; C[i + 2] = 0.015 * w; }
    p.geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
}
export function setzeFeuer(name, e, stufe) {
  const vh = VORHANG[name.replace(/_(mittel|fern)$/, '')];
  if (NIE.test(name)) return 0; const frost = FROST.test(name), T = e.parts.filter(p => { const n = (p.still || p.mat).name; return !p.feuer && (FLAMME.test(n) || vh && p.mov?.bew === 'schimmern' && breite(p) < vh.breit || p.mov?.bew === 'flackern' && (ZUNGEN.test(name) && /_Glut$/.test(n) || frost && /_Aqua$/.test(n))); }); if (!T.length && !vh) return 0; if (vh) tiefe(e, T);
  const F = [], K = [], bleibt = new Set();
  for (const p of T) { const bew = p.mov?.bew || 'starr', k = koerper(p); if (vh && bew === 'schimmern') continue; if (bew === 'tropfen' || bew === 'schimmern') { bleibt.add(p); continue; } if (!p.mov && k.length < 3 && k.every(q => Math.min(q.b[0] - q.a[0], q.b[2] - q.a[2]) < 0.12 * (q.b[1] - q.a[1]))) { bleibt.add(p); continue; }   // flache, unbewegte Scheibe: erleuchtetes Fenster
    for (const q of k) (bew === 'funken' || bew === 'dampf' || q.b[1] - q.a[1] < 0.045 ? K : F).push(q); }
  if (!F.length && !K.length && !vh) return 0;
  const l = []; if (vh) for (let i = 0; i < (stufe || LEICHT ? 1 : 2); i++) l.push({ x: vh.x, y: vh.y, z: vh.z - i * 0.22, art: WAND, b: vh.b, h: vh.h * (1 - 0.06 * i), achse: [i ? -1 : 1, 0, 0], ton: ORANGE, zufall: 0.13 + i * 0.41, tempo: 0.62 + 0.1 * i, kraft: i ? 0.9 : 0.85 }); for (const q of zusammen(F)) { const bx = q.b[0] - q.a[0], bz = q.b[2] - q.a[2], h = (q.b[1] - q.a[1]) * (GROSS[name.replace(/_(mittel|fern)$/, '')] || 1); if (Math.max(bx, bz) > 3 * h && h < 0.4) continue; l.push(...feuer({ x: (q.a[0] + q.b[0]) / 2, y: q.a[1] - (q.bew === 'starr' && h < 0.24 && bx > 0.7 * h ? 0.07 * h : 0), z: (q.a[2] + q.b[2]) / 2, bx, bz, h, ton: frost ? FROSTTON : tonAus(q.c) }, stufe).map(f => q.traeger ? { ...f, traeger: q.traeger } : f)); }
  // einzelne Funken ohne Flamme (Glutpflanzen, Tore) bleiben als Funken; über Flammen fliegen schon welche
  if (!stufe) for (const q of K) { const x = (q.a[0] + q.b[0]) / 2, y = q.a[1], z = (q.a[2] + q.b[2]) / 2; if (F.some(f => x > f.a[0] - 0.4 && x < f.b[0] + 0.4 && z > f.a[2] - 0.4 && z < f.b[2] + 0.4 && y > f.a[1] - 0.3 && y < f.b[1] + 1.2)) continue; const g = Math.max(q.b[0] - q.a[0], q.b[1] - q.a[1]); for (let i = 0; i < (LEICHT ? 1 : 2); i++) l.push({ x, y, z, art: FUNKE, b: Math.min(0.05, g * 0.9), h: 0.35 + 9 * g, ton: q.c[1] > 0.5 ? [1, 0.55, 0.13] : GLUT, zufall: (ZAHL++ * 0.618034) % 1, tempo: 0.7 + 0.3 * i, kraft: 1 }); }
  const bleib = e.parts.filter(p => !T.includes(p) || bleibt.has(p)); if (l.length) bleib.push({ geo: feuerNetz(l), mat: feuerstoff(), feuer: true }); e.parts.length = 0; e.parts.push(...bleib); return l.length;
}
// Einzelmodell mit eigenen Clips (Grubenlampe): die Flamme bleibt an ihrem Knoten und schwingt mit ihm
export function feuerImModell(szene) {
  if (DA) szene.traverse(o => { if (!o.isMesh || !FLAMME.test(o.material.name)) return; const e = { parts: [{ geo: o.geometry, mat: o.material }] }; if (setzeFeuer('Modell', e, 0)) { const p = e.parts.find(q => q.feuer); o.geometry = p.geo; o.material = p.mat; o.renderOrder = 2; } });
}
// Nach dem Laden eines Kits und seiner Fernstufen (deren Listen zählen die Teile der Reihe nach, darum erst jetzt)
export async function feuerFuer(pfx, leicht) {
  if (!await ladeFeuer(leicht)) return; for (const [n, e] of Object.entries(lib)) if (n.startsWith(pfx + '_') && e.parts && !e.feuer) { e.feuer = true; setzeFeuer(n, e, /_fern$/.test(n) ? 2 : /_mittel$/.test(n) ? 1 : 0); }
}
