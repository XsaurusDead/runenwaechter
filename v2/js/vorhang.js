// Stoffe und Rampe der fünf Museumsbühnen: Samtvorhang (zwei Hälften), geraffte Schabracke mit Fransen und Quasten, Bühnenrampe mit Muschel-Rampenlichtern.
// Alles gerechnet, kein Bild nötig; jede Form ist ein Netz für alle Bühnen. Das Licht steht fest im Raum: oben der Saal, unten die Rampenlichter.
import * as THREE from 'three';
import { BUEHNE } from './schlossplan.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const H = BUEHNE.h - 0.08, ABSTAND = 0.70, MUSCHELN = 7;   // Höhe des Vorhangs; Rampenlichter: Abstand und Zahl

// Farbe und Licht, gemeinsam für alle drei. n, v im Raum der Bühne; q: Ort auf der Bühne
const LICHT = `uniform float t; varying vec3 vN, vS, vQ; varying vec2 vU;
  float zufall(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
  float rau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(zufall(i), zufall(i + vec2(1, 0)), f.x), mix(zufall(i + vec2(0, 1)), zufall(i + vec2(1, 1)), f.x), f.y); }
  float unter(float x, float a) { float w = fwidth(x) * 0.75 + 1e-5; return 1.0 - smoothstep(a - w, a + w, x); }                 // weiche Kante statt Treppen
  float band(float x, float a, float b) { return unter(x, b) * (1.0 - unter(x, a)); }
  float faden(float x) { return sin(x) * (1.0 - smoothstep(0.9, 2.6, fwidth(x))); }                                            // Fäden laufen in der Ferne aus, statt zu flimmern
  float stern(vec2 p, float R) { p = abs(p); if (p.y > p.x) p = p.yx; const vec2 k = vec2(-0.38268, 0.92388); p -= 2.0 * max(dot(k, p), 0.0) * k; vec2 e = vec2(0.50 * 0.92388 - 1.0, 0.50 * 0.38268); return dot(p - vec2(R, 0.0), normalize(vec2(e.y, -e.x))); }   // Abstand zum achtzackigen Stern, wie im Boden des Saals
  const vec3 OBEN = vec3(0.19, 0.72, 0.667);
  float rampe() { float f = 0.93 + 0.07 * sin(t * 7.3 + floor(vQ.x / ${ABSTAND.toFixed(2)} + 0.5) * 2.4) * sin(t * 4.1 + vQ.x); return f * exp(-max(0.0, vQ.y) * 1.15) * (0.62 + 0.38 * cos(vQ.x * ${(2 * PI / ABSTAND).toFixed(4)})); }
  vec3 samtlicht(vec3 farbe, vec3 n, vec3 v, float tief, float glanz) { float nv = abs(dot(n, v)), o = max(0.0, dot(n, OBEN)), u = max(0.0, dot(n, vec3(0.0, -0.42, 0.907)));
    vec3 hell = mix(farbe, vec3(dot(farbe, vec3(0.34))), 0.30); return (farbe * (0.16 + 0.86 * o) + hell * (0.20 + 0.9 * glanz) * pow(1.0 - nv, 2.4) + farbe * vec3(2.6, 1.75, 1.0) * u * rampe()) * tief; }
  vec3 goldlicht(vec3 n, vec3 v, float tief) { float o = max(0.0, dot(n, OBEN)), g = pow(max(0.0, dot(n, normalize(OBEN + v))), 26.0), u = max(0.0, dot(n, vec3(0.0, -0.42, 0.907)));
    return (vec3(0.60, 0.325, 0.062) * (0.16 + 0.80 * o + 0.8 * u * rampe()) + vec3(1.0, 0.76, 0.34) * (0.60 * g + 0.14 * pow(1.0 - abs(dot(n, v)), 3.0))) * tief; }`;
const ENDE = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
const stoff = (name, leicht, u, vertexShader, fragmentShader) => new THREE.ShaderMaterial({ name, side: THREE.DoubleSide, fog: false, defines: leicht ? { LEICHT: 1 } : {}, uniforms: u, vertexShader, fragmentShader });

// ================================================================ Vorhang: zwei Hälften, die Falten werden beim Aufziehen tiefer, der Saum schwingt nach
export const VORHANG = (samt, zeit, leicht) => stoff('Vorhang', leicht, { uK: { value: 0 }, uV: { value: 0 }, t: zeit, samt: { value: new THREE.Color(samt) } },
  `uniform float uK, uV, t; attribute float seite; varying vec3 vN, vS, vQ; varying vec2 vU; varying float vF; float falte;
    vec3 tuch(float u, float v) { float k = clamp(uK - (1.0 - v) * 0.10 * sin(uK * 3.1416), 0.0, 1.0), k2 = k * k * (3.0 - 2.0 * k), B = ${(BUEHNE.b / 2).toFixed(2)};
      float w = mix(B + 0.36, 0.70, k2), a = mix(0.060, 0.12, k2) * (0.55 + 0.45 * smoothstep(0.0, 0.25, 1.0 - v)), ph = u * 43.982 + sin(u * 9.0) * 0.5 + 0.55 * sin(v * 2.6 + u * 5.0) * (1.0 - v);
      falte = sin(ph); float z = a * (falte + 0.20 * sin(ph * 2.0 + 1.0) + 0.10 * sin(ph * 3.0 + v * 4.0 + u * 20.0)) + (1.0 - v) * (0.018 * sin(t * 0.9 + u * 5.0) + uV * 0.10 * sin(t * 5.0 + u * 4.0));
      return vec3(seite * (B + 0.33 - u * w + k2 * 0.18 * sin(v * 3.1416) * u), 0.014 + v * ${H.toFixed(2)}, mix(-0.05, z - 0.24, smoothstep(0.0, mix(0.045, 0.16, k2), u))); }
    void main() { vec2 e = vec2(0.0015, 0.004); vec3 a = tuch(uv.x + e.x, uv.y), b = tuch(uv.x, uv.y + e.y), p = tuch(uv.x, uv.y); vF = falte; vN = normalize(cross(b - p, a - p)) * seite; vU = uv; vQ = p;
      vec4 q = modelViewMatrix * vec4(p, 1.0); vS = transpose(mat3(modelViewMatrix)) * -q.xyz; gl_Position = projectionMatrix * q; }`,
  `uniform vec3 samt; varying float vF; ${LICHT}
    void main() { vec3 n = normalize(vN), v = normalize(vS); if (!gl_FrontFacing) n = -n; vec2 m = vec2(vU.x * 3.36, vU.y * ${H.toFixed(2)}); float tief = mix(0.34, 1.0, smoothstep(-1.05, 0.35, vF)) * mix(1.0, 0.62, smoothstep(0.45, 1.0, vU.y));
      // Damast: Gitter aus geschweiften Rauten, in jeder ein Stern im Ring, Ton in Ton; der Flor steht dort anders und fängt mehr Licht
      vec2 c = vec2(m.x / 0.48, m.y / 0.64), z = (c - floor(c + 0.5)) * vec2(0.48, 0.64), y = (fract(c) - 0.5) * vec2(0.48, 0.64); z = dot(z, z) < dot(y, y) ? z : y; float g = abs(cos(c.x * 6.2832) + cos(c.y * 6.2832)), s = stern(z, 0.072), r = length(z);
      float muster = max(unter(g, 0.075), max(unter(abs(g - 0.25), 0.022), max(unter(s, 0.0), unter(abs(r - 0.092), 0.005))));
      vec3 f = samt * 1.12;
      #ifndef LEICHT
        f *= 0.90 + 0.13 * rau(m * vec2(7.0, 3.0)) + 0.07 * rau(m * vec2(90.0, 24.0)) + 0.045 * faden(m.x * 2400.0) * faden(m.y * 2400.0);
      #endif
      vec3 farbe = samtlicht(f * mix(1.0, 1.42, muster), n, v, tief, muster);
      // Saum: Kordeln, dazwischen eine gestickte Ranke mit Sternen; ganz unten Fransen; innen eine doppelte Goldkante
      float h = m.y, x = mod(m.x, 0.24) - 0.12, ranke = max(unter(stern(vec2(x, h - 0.365), 0.046), 0.0), max(unter(abs(h - 0.365 - 0.052 * sin(m.x * 26.18)), 0.0055), unter(length(vec2(abs(x) - 0.12, h - 0.365)), 0.014)));
      float gold = max(max(band(h, 0.215, 0.262), band(h, 0.470, 0.498)), max(band(h, 0.522, 0.531), ranke)); float innen = (1.0 - vU.x) * 3.36; gold = max(gold, max(band(innen, -1.0, 0.040) , band(innen, 0.060, 0.070)));
      float kordel = band(h, 0.215, 0.262) + band(h, 0.470, 0.498); vec3 gn = normalize(n + vec3(0.0, 0.35 * faden(m.x * 330.0 + h * 260.0) * kordel, 0.0));
      float franse = unter(h, 0.200), faeden = 0.70 + 0.30 * faden(m.x * 520.0) + 0.10 * faden(m.x * 1370.0); gold = max(gold, franse);
      farbe = mix(farbe * (1.0 - 0.45 * band(h, 0.185, 0.235) * (1.0 - gold)), goldlicht(gn, v, mix(0.45, 1.0, tief)) * mix(1.0, faeden * mix(0.62, 1.0, h / 0.2), franse), gold); gl_FragColor = vec4(farbe, 1.0);${ENDE}
    }`);
let TUCH = null; export function tuch(leicht) {
  if (TUCH) return TUCH; const NX = leicht ? 84 : 210, NY = leicht ? 12 : 26, P = [], U = [], S = [], I = [];
  for (const s of [-1, 1]) { const o = P.length / 3; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { P.push(s * i / NX * 2.6, j / NY * 5.2, 0); U.push(i / NX, j / NY); S.push(s); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = o + j * (NX + 1) + i, b = a + NX + 1; if (s < 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); } }   // beide Hälften mit der Vorderseite zum Saal
  TUCH = new THREE.BufferGeometry(); TUCH.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); TUCH.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); TUCH.setAttribute('seite', new THREE.Float32BufferAttribute(S, 1)); TUCH.setIndex(I); TUCH.boundingSphere = new THREE.Sphere(V(0, 2.6, 0), 4); return TUCH;
}

// ================================================================ Netzbau: Flächen aus einer Formel und fertige Körper in ein gemeinsames Netz
class Netz {
  P = []; N = []; U = []; A = []; I = [];
  // f(u, v) -> [x, y, z]; art, haenge(y): wie weit das Teil frei hängt
  flaeche(f, nx, ny, art, haenge = () => 0) { const e = 1e-3, a = V(), b = V(), o = this.P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, p = f(u, v), r = f(Math.min(1, u + e), v), l = f(Math.max(0, u - e), v), q = f(u, v + e), k = f(u, v - e); a.set(r[0] - l[0], r[1] - l[1], r[2] - l[2]); b.set(k[0] - q[0], k[1] - q[1], k[2] - q[2]).cross(a).normalize().multiplyScalar(-1); this.P.push(...p); this.N.push(b.x, b.y, b.z); this.U.push(p[0], v); this.A.push(art, haenge(p[1])); if (i < nx && j < ny) { const w = o + j * (nx + 1) + i; this.I.push(w, w + nx + 1, w + 1, w + 1, w + nx + 1, w + nx + 2); } } }
  koerper(g, m, art, haenge = () => 0) { g.applyMatrix4(m); const o = this.P.length / 3, q = g.attributes; for (let i = 0; i < q.position.count; i++) { const y = q.position.getY(i); this.P.push(q.position.getX(i), y, q.position.getZ(i)); this.N.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i)); this.U.push(q.uv.getX(i) * 0.4, 0.5); this.A.push(art, haenge(y)); } for (const i of g.index.array) this.I.push(o + i); g.dispose(); }
  fertig() { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.P, 3)); g.setAttribute('normal', new F(this.N, 3)); g.setAttribute('uv', new F(this.U, 2)); g.setAttribute('aArt', new F(this.A, 2)); g.setIndex(this.I); return g; }
}
const dreh = (k, n) => new THREE.LatheGeometry(k.map(([r, y]) => new THREE.Vector2(r, y)), n), lage = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

// ================================================================ Schabracke: fünf geraffte Bögen aus dem Samt der Bühne, an den Säulen je ein gefältelter Schal, Goldborte, Fransen, Rosetten und Quasten
// aArt: 0 Samt, 1 Gold, 2 Fransen
export const SCHABRACKE = (samt, zeit, uV, leicht) => stoff('Schabracke', leicht, { t: zeit, uV, samt: { value: new THREE.Color(samt) } },
  `uniform float t, uV; attribute vec2 aArt; varying vec3 vN, vS, vQ; varying vec2 vU; varying float vA;
    void main() { vec3 p = position; float h = aArt.y, w = 1.0 + 3.0 * uV; p.z += h * w * (0.030 * sin(t * 0.9 + p.x * 1.7) + 0.012 * sin(t * 2.3 + p.x * 5.0)); p.x += h * w * 0.026 * sin(t * 0.7 + floor(p.x * 1.9) * 2.1); vU = uv; vA = aArt.x; vN = normal; vQ = p; vec4 q = modelViewMatrix * vec4(p, 1.0); vS = transpose(mat3(modelViewMatrix)) * -q.xyz; gl_Position = projectionMatrix * q; }`,
  `uniform vec3 samt; varying float vA; ${LICHT}
    void main() { vec3 n = normalize(vN), v = normalize(vS); if (!gl_FrontFacing) n = -n; float gold = vA > 0.5 ? 1.0 : max(band(vU.y, 0.895, 0.930), band(vU.y, 0.962, 2.0)); vec3 f = samt * 1.35;
      #ifndef LEICHT
        f *= 0.92 + 0.12 * rau(vQ.xy * vec2(16.0, 40.0)) + 0.06 * rau(vQ.xy * 130.0);
      #endif
      vec3 gn = vA < 0.5 ? normalize(n + vec3(0.30 * faden(vU.x * 330.0 + vU.y * 190.0), 0.0, 0.0)) : n; float faeden = vA > 1.5 ? 0.66 + 0.34 * faden(vU.x * 520.0) : 1.0;
      gl_FragColor = vec4(mix(samtlicht(f, n, v, 1.0, 0.45), goldlicht(gn, v, 1.0) * faeden, gold), 1.0);${ENDE}
    }`);
let SCHAB = null; export function schabracke(leicht) {
  if (SCHAB) return SCHAB; const G = new Netz(), NX = leicht ? 14 : 30, NY = leicht ? 10 : 22, oben = 4.42 /* das Gesims davor endet bei 4,22 */, B = 5.30, n = 5, w = B / n, haengt = (y) => Math.max(0, oben - 0.25 - y);
  const bogen = (i) => (u, v) => { const s = Math.sin(PI * klemm(u, 0, 1)), k = Math.pow(s, 0.8), tief = 0.36 + 0.46 * k; return [-B / 2 + (i + u) * w, oben + 0.2 - v * (tief + 0.2), -0.07 + (i % 2) * 0.022 + k * (0.13 * Math.sin(PI * Math.min(1, v * 0.62 + 0.12)) + 0.026 * Math.sin(v * 6.2832 * 4.2 + u * 0.8) + 0.008 * Math.sin(v * 6.2832 * 9.1))]; };
  const franse = (f, l) => (u, v) => { const r = f(u, 1); return [r[0], r[1] - v * l, r[2] - 0.004 + 0.006 * Math.sin(u * 60)]; };
  for (let i = 0; i < n; i++) { const f = bogen(i); G.flaeche(f, NX, NY, 0, haengt); G.flaeche(franse(f, 0.085), NX, 1, 2, haengt); }
  for (const s of [-1, 1]) { const f = (u, v) => { const l = 0.80 + 1.10 * Math.pow(klemm(u, 0, 1), 1.2) + 0.05 * Math.sin(u * 6.2832 * 4), x = s * (B / 2 - 0.58 + 0.53 * u); return [x, oben + 0.02 - v * l, 0.03 + 0.045 * Math.sin(u * 6.2832 * 4) * (0.35 + 0.65 * v)]; }; G.flaeche(f, leicht ? 24 : 56, leicht ? 4 : 8, 0, haengt); G.flaeche(franse(f, 0.085), leicht ? 24 : 56, 1, 2, haengt); }
  const R = leicht ? 9 : 20, KOPF = [[0.0001, 0.30], [0.008, 0.29], [0.008, 0.075], [0.022, 0.07], [0.040, 0.045], [0.044, 0.018], [0.034, -0.012], [0.020, -0.024], [0.030, -0.034], [0.030, -0.046]], ROCK = [[0.026, -0.044], [0.046, -0.075], [0.056, -0.13], [0.060, -0.20], [0.052, -0.202], [0.0001, -0.19]];
  for (let i = 0; i <= n; i++) { const x = -B / 2 + i * w, rand = i === 0 || i === n, X = rand ? x - Math.sign(x) * 0.52 : x, m = lage(X, oben - 0.60, 0.075); G.koerper(dreh(KOPF, R), m, 1, haengt); G.koerper(dreh(ROCK, R), m, 2, haengt);
    const bl = leicht ? 6 : 10; for (let k = 0; k < bl; k++) { const a = k / bl * 2 * PI; G.koerper(new THREE.SphereGeometry(0.030, leicht ? 6 : 10, leicht ? 4 : 7).scale(1.25, 0.62, 0.42), new THREE.Matrix4().makeRotationZ(a).premultiply(lage(X + Math.cos(a) * 0.048, oben - 0.30 + Math.sin(a) * 0.048, 0.080)), 1); } G.koerper(new THREE.SphereGeometry(0.030, leicht ? 8 : 14, leicht ? 6 : 10).scale(1, 1, 0.7), lage(X, oben - 0.30, 0.092), 1); }
  return SCHAB = G.fertig();
}

// ================================================================ Rampe: Schwelle aus dunklem Holz, auf der der Vorhang steht, davor sieben Rampenlichter in Messingmuscheln
// aArt: 0 Holz, 1 Messing, 2 Flamme (zweiter Wert: Höhe in der Flamme)
export const RAMPE = (zeit, leicht) => stoff('Rampe', leicht, { t: zeit },
  `uniform float t; attribute vec2 aArt; varying vec3 vN, vS, vQ; varying vec2 vU, vA;
    void main() { vec3 p = position; if (aArt.x > 1.5) { float i = floor(p.x / ${ABSTAND.toFixed(2)} + 0.5); p.x += aArt.y * aArt.y * 0.012 * sin(t * 6.1 + i * 2.4); p.y += aArt.y * 0.012 * sin(t * 9.7 + i * 1.7); } vU = uv; vA = aArt; vN = normal; vQ = p; vec4 q = modelViewMatrix * vec4(p, 1.0); vS = transpose(mat3(modelViewMatrix)) * -q.xyz; gl_Position = projectionMatrix * q; }`,
  `varying vec2 vA; ${LICHT}
    void main() { vec3 n = normalize(vN), v = normalize(vS); if (!gl_FrontFacing) n = -n; vec3 c;
      if (vA.x > 1.5) c = mix(vec3(1.0, 0.36, 0.06), vec3(1.0, 0.86, 0.46), pow(abs(dot(n, v)), 1.4)) * mix(2.6, 1.5, vA.y);
      else { float x = (fract(vQ.x / ${ABSTAND.toFixed(2)} + 0.5) - 0.5) * ${ABSTAND.toFixed(2)}, y = vQ.y - 0.135, z = vQ.z - 0.030; vec3 l = -vec3(x, y, z); float d2 = dot(l, l), nah = max(0.0, dot(n, normalize(l))) * 0.010 / (d2 + 0.004);   // jede Flamme leuchtet ihre Muschel und das Holz darum aus
        if (vA.x > 0.5) c = goldlicht(n, v, 0.72) + vec3(1.0, 0.50, 0.12) * nah * 0.34;
        else { float ma = rau(vec2(vQ.x * 3.0, vQ.z * 60.0 + vQ.y * 60.0)), fein = rau(vec2(vQ.x * 14.0, vQ.z * 260.0 + vQ.y * 260.0)), fuge = band(abs(fract(vQ.z / 0.085) - 0.5), 0.475, 1.0) * step(vQ.z, -0.05); vec3 h = mix(vec3(0.050, 0.018, 0.007), vec3(0.170, 0.068, 0.024), 0.25 + 0.55 * ma + 0.20 * fein) * (1.0 - 0.7 * fuge);
          c = h * (0.30 + 0.85 * max(0.0, dot(n, OBEN))) + vec3(0.9, 0.75, 0.5) * 0.10 * pow(max(0.0, dot(n, normalize(OBEN + v))), 30.0) + h * vec3(3.4, 2.2, 1.1) * nah; } }
      gl_FragColor = vec4(c, 1.0);${ENDE}
    }`);
let RAMP = null; export function rampe(leicht) {
  if (RAMP) return RAMP; const G = new Netz(), B = 2.62, R = 0.118;
  // Schwelle: vorn ein gerundetes Profil, dahinter Dielen, auf denen der Saum aufliegt
  const zug = (K, art) => { for (let i = 0; i + 1 < K.length; i++) G.flaeche((u, v) => { const [z0, y0] = K[i], [z1, y1] = K[i + 1]; return [-B + 2 * B * u, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v]; }, leicht ? 1 : 4, 1, art); };
  const rund = leicht ? 3 : 8, bogen = Array.from({ length: rund + 1 }, (_, i) => { const a = i / rund * PI / 2; return [0.125 + 0.035 * Math.sin(a), 0.027 + 0.035 * Math.cos(a)]; });
  zug([[-0.42, 0.012], [-0.055, 0.012], [-0.055, 0.052], [-0.045, 0.062], ...bogen, [0.160, 0.0]], 0); zug([[0.161, 0.024], [0.167, 0.021], [0.167, 0.012], [0.161, 0.009]], 1);
  const nu = leicht ? 18 : 54, nr = leicht ? 5 : 14, FUSS = [[0.0001, 0.0], [0.036, 0.0], [0.038, 0.006], [0.026, 0.012], [0.013, 0.018], [0.011, 0.030], [0.018, 0.036], [0.0001, 0.040]], FL = [[0.0001, 0.0], [0.010, 0.006], [0.0165, 0.018], [0.0150, 0.034], [0.0080, 0.054], [0.0001, 0.078]];
  for (let i = 0; i < MUSCHELN; i++) { const X = (i - (MUSCHELN - 1) / 2) * ABSTAND;
    // Muschel: elf Rippen, gewellter Rand, zum Saal gewölbt; ihre Höhlung wirft das Licht auf den Vorhang
    G.flaeche((u, v) => { const a = (u - 0.5) * 2.75, rip = Math.cos((u - 0.5) * 2 * PI * 5.5), r = R * (0.10 + 0.90 * v) * (1 + 0.045 * rip * v), s = 0.35 + 0.65 * Math.cos(a * 0.62); return [X + Math.sin(a) * r, 0.092 + Math.cos(a) * r * 1.06 * s + 0.010 * v, 0.052 + 0.058 * Math.cos(v * 1.45) + 0.0085 * rip * v - 0.010 * v * v]; }, nu, nr, 1);
    G.koerper(dreh(FUSS, leicht ? 8 : 22), lage(X, 0.062, 0.070), 1); G.koerper(new THREE.SphereGeometry(0.017, leicht ? 8 : 16, leicht ? 6 : 10), lage(X, 0.104, 0.108), 1);
    G.koerper(dreh([[0.0001, 0.0], [0.014, 0.0], [0.014, 0.034], [0.0001, 0.036]], leicht ? 6 : 14), lage(X, 0.062, 0.022), 1); G.koerper(dreh(FL, leicht ? 6 : 14), lage(X, 0.100, 0.022), 2, (y) => (y - 0.100) / 0.078); }
  return RAMP = G.fertig();
}
