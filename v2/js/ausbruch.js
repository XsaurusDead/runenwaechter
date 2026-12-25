// Ebene 5: Die Arena antwortet auf den Drachen. Wechselt er die Stufe, läuft eine Glutwelle durch alle Runen des Bodens (arenen.js, WELLE), rings um die Plattform schießen Lavafontänen aus dem See,
// Glut steigt auf und in den Augen des Riesenschädels brennt Feuer, bis der Kampf vorbei ist. Zwischendurch bricht immer wieder eine einzelne Fontäne aus. Nur Bild und Klang, alles außerhalb der begehbaren Fläche.
import * as THREE from 'three';
import { V, klemm, sm, zz, still, RUNENSCHRIFT } from './tore.js';
import { GLUT } from './ziele.js';
import { schwarm } from './fallen.js';
import { WELLE } from './arenen.js';
import { sfx } from './audio.js';

const PI = Math.PI;
// N Quellen: uF = [x, z, Beginn, Kraft]; huelle: 0 … 1 über das Alter einer Fontäne (Aufschießen mit Überschwung, Halten, Zusammenfallen)
const QUELL = (N) => `uniform vec4 uF[${N}]; uniform float uZ, uY; float huelle(float a) { return a < 0.0 || a > 3.0 ? 0.0 : smoothstep(0.0, 0.34, a) * (1.0 + 0.24 * exp(-a * 3.2) * sin(a * 11.0)) * (1.0 - smoothstep(1.75, 2.9, a)); }`;

export function lavaausbruch(parent, { R = 30, y = -2.6, frei = () => true, augen = [], leicht = false } = {}) {
  // Quellen gleichmäßig um die Plattform, nicht vor dem Damm, nicht im Schädel, nicht auf Inseln
  const alle = Array.from({ length: 48 }, (_, i) => i / 48 * PI * 2 - PI).map(a => ({ a, d: R + 8.6 + 1.3 * Math.sin(a * 7) })).filter(q => Math.abs(q.a) > 0.34 && PI - Math.abs(q.a) > 0.50 && frei(Math.sin(q.a) * q.d, Math.cos(q.a) * q.d)), N = Math.min(leicht ? 8 : 12, alle.length), orte = Array.from({ length: N }, (_, i) => alle[Math.floor((i + 0.5) * alle.length / N)]);
  if (!N) return { los() {}, ende() {}, zu() {}, update() {}, puls: 0 };
  const uF = orte.map(o => new THREE.Vector4(Math.sin(o.a) * o.d, Math.cos(o.a) * o.d, -99, 1)), UZ = { value: 0 }, UY = { value: y }, U = { uF: { value: uF }, uZ: UZ, uY: UY }, G = new THREE.Group(); G.name = 'lavaausbruch'; parent.add(G);
  // ---- Säulen: alle in einem Netz (position = Winkel, Höhe, Quelle)
  const S = leicht ? 14 : 24, H = leicht ? 16 : 30, P = [], I = []; for (let f = 0; f < N; f++) { const o = P.length / 3; for (let i = 0; i <= S; i++) for (let j = 0; j <= H; j++) P.push(i / S * PI * 2, j / H, f); for (let i = 0; i < S; i++) for (let j = 0; j < H; j++) { const a = o + i * (H + 1) + j; I.push(a, a + 1, a + H + 1, a + 1, a + H + 2, a + H + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
  const saeulen = still(new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...GLUT, name: 'Lavasaeule', depthWrite: true, side: THREE.DoubleSide, uniforms: U, vertexShader: `${QUELL(N)} varying vec3 vU; varying float vN, vK; ${RUNENSCHRIFT}
void main() { vec4 F = uF[int(position.z + 0.5)]; float w = position.x, v = position.y, a = uZ - F.z, k = huelle(a) * F.w; vU = vec3(w, v, position.z); vK = k; if (k < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float kr = max(0.0, (v - 0.62) / 0.38), t = uZ + F.x, bu = sin(w * 3.0 + v * 7.0 - t * 8.0) * 0.13 + sin(w * 5.0 - v * 12.0 + t * 11.0) * 0.08 + (n2(vec2(abs(w - 3.1416) * 1.9 + F.z, v * 7.0 - t * 4.5)) - 0.5) * 0.62;
  float r = mix(1.9, 0.75, pow(v, 0.55)) * (1.0 + bu * (0.55 + 0.9 * v)) * (0.6 + 0.4 * k) + 1.5 * exp(-v * k * 13.0) + k * (0.6 * kr + 4.4 * kr * kr) * (1.0 + 0.8 * bu);
  float h = 18.0 * k * (v < 0.62 ? v : 0.62 + 0.38 * (kr * 1.05 - 1.75 * kr * kr * kr)) + 0.35 * bu * v; vec4 q = modelViewMatrix * vec4(F.x + cos(w) * r + 0.5 * v * v * sin(t * 1.7), uY + h, F.y + sin(w) * r, 1.0); vN = abs(dot(normalize(normalMatrix * vec3(cos(w), 0.2, sin(w))), normalize(q.xyz))); gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform float uZ; varying vec3 vU; varying float vN, vK; ${RUNENSCHRIFT} void main() { float w = abs(vU.x - 3.1416), v = vU.y, t = uZ + vU.z * 3.7, n = n2(vec2(w * 2.6 + vU.z, v * 8.0 - t * 5.5)), m = n2(vec2(w * 7.0 - vU.z, v * 21.0 - t * 9.0)), kr = max(0.0, (v - 0.62) / 0.38);
  if (n * 0.65 + m * 0.35 < kr * 0.92 - 0.08) discard; float heiss = 1.05 - 0.55 * v - 0.75 * smoothstep(0.42, 0.78, n) + 0.30 * (m - 0.5) + 0.25 * vN; vec3 c = mix(vec3(0.20, 0.022, 0.008), vec3(0.92, 0.20, 0.02), smoothstep(0.0, 0.45, heiss)); c = mix(c, vec3(1.0, 0.58, 0.10), smoothstep(0.40, 0.80, heiss)); c = mix(c, vec3(1.0, 0.92, 0.58), smoothstep(0.80, 1.25, heiss)); c *= 0.75 + 0.5 * vN; gl_FragColor = vec4(c, 1.0); }` })), 3); G.add(saeulen);
  // ---- Spritzer auf Wurfbahnen, dunkler Rauch darüber, Schein auf dem See
  const quelle = `vec4 F = uF[gl_InstanceID % ${N}]; float a = uZ - F.z;`;
  const spritzer = schwarm(N * (leicht ? 18 : 44), 'Lavaspritzer', U, `${QUELL(N)} varying float vH; vec4 lage() { ${quelle} float L = 3.0, z = a + aS.x * L, al = mod(z, L), b = a - al, w = aS.y * 6.2832 + floor(z / L) * 2.4, v0 = F.w * (12.0 + 8.0 * aS.z), q = F.w * (0.6 + 4.6 * aS.w * aS.w), h = 0.4 + v0 * al - 4.9 * al * al; vH = al; vA = step(0.0, b) * step(b, 1.9) * step(0.0, h) * step(a, 6.0); float s = v0 - 9.8 * al; dehn = 1.0 + 0.10 * abs(s); return vec4(F.x + cos(w) * (0.4 + q * al), uY + h, F.y + sin(w) * (0.4 + q * al), 0.09 + 0.26 * fract(aS.x * 7.3) * (1.0 - 0.2 * al)); }`,
    'varying float vH; void main() { float d = length(vU * (1.0 + 0.25 * sin(atan(vU.y, vU.x) * 3.0 + vS.x * 30.0))); if (d > 1.0) discard; float k = clamp(vH * 0.42 + vS.z * 0.25, 0.0, 1.0), kern = exp(-d * d * 3.0); vec3 c = mix(vec3(1.0, 0.78, 0.30), vec3(0.85, 0.12, 0.01), k) * (0.45 + 1.0 * kern) + vec3(1.0, 0.8, 0.5) * kern * (1.0 - k) * 0.6; float al = vA * smoothstep(1.0, 0.7, d); gl_FragColor = vec4(c * al, al * 0.9); }', 6);
  const rauch = schwarm(N * (leicht ? 4 : 9), 'Lavarauch', U, `${QUELL(N)} varying float vH; vec4 lage() { ${quelle} float L = 4.2, z = a + aS.x * L, al = mod(z, L), b = a - al, k = al / L, w = aS.y * 6.2832; vH = k; vA = step(0.1, b) * step(b, 2.2) * step(a, 7.0) * smoothstep(0.0, 0.12, k) * (1.0 - k) * F.w; return vec4(F.x + cos(w) * (0.6 + 2.4 * k) + 1.6 * k, uY + 3.0 + 12.0 * sqrt(k) * F.w + 4.0 * k, F.y + sin(w) * (0.6 + 2.4 * k), 1.6 + 4.6 * sqrt(k)); }`,
    'varying float vH; void main() { float d = length(vU), n = 0.5 + 0.7 * n2(vU * 2.2 + vS.xy * 19.0) - 0.3 * n2(vU * 6.0 - vS.zw * 13.0), a = vA * 0.62 * smoothstep(1.0, 0.15, d) * n; vec3 c = mix(vec3(0.42, 0.13, 0.04), vec3(0.075, 0.05, 0.05), smoothstep(0.05, 0.45, vH - 0.12 * vU.y)); gl_FragColor = vec4(c * a, a); }', 5);
  const schein = schwarm(N, 'Lavaschein', U, `${QUELL(N)} vec4 lage() { ${quelle} vA = huelle(a) * F.w; return vec4(F.x, uY + 2.4, F.y, 10.0); }`, 'void main() { float d = length(vU); float a = vA * pow(max(0.0, 1.0 - d), 2.2); gl_FragColor = vec4(vec3(1.0, 0.36, 0.07) * a * 0.9, 0.0); }', 7);
  // ---- Glut, die ringsum aus dem See aufsteigt und sich eindreht
  const UG = { uA: { value: 99 }, uY: UY }, glut = schwarm(leicht ? 90 : 240, 'Glutregen', UG, 'uniform float uA, uY; varying float vH; vec4 lage() { float s = aS.x * 2.6, al = uA - s, k = al / (3.2 + 2.4 * aS.z), w = aS.y * 6.2832 + k * (0.5 + 0.9 * aS.w), r = mix(33.0, 12.0 + 20.0 * aS.w, k); vH = k; vA = step(0.0, al) * step(k, 1.0) * smoothstep(0.0, 0.08, k) * (1.0 - k * k); return vec4(sin(w) * r + 0.5 * sin(uA * 3.0 + aS.x * 40.0), uY + 17.0 * k * (0.5 + aS.z) + 0.3 * sin(uA * 5.0 + aS.w * 30.0), cos(w) * r, (0.05 + 0.10 * fract(aS.x * 9.7)) * (1.0 - 0.5 * k)); }', 'varying float vH; void main() { float d = length(vU), a = vA * (exp(-d * d * 7.0) - 0.0009); if (a < 0.003) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.26, 0.04), vH) * a * 1.7, a * 0.2); }', 7);
  G.add(spritzer, rauch, schein, glut); for (const m of [saeulen, spritzer, rauch, schein, glut]) m.frustumCulled = false;
  // ---- Augenfeuer im Schädel: augen [{ x, y, z, r }]
  const UE = { uK: { value: 0 }, uT: { value: 0 } }, feuer = augen.map((o, i) => { const m = schwarm(leicht ? 16 : 34, 'Augenfeuer', UE, `uniform float uK, uT; varying float vH; vec4 lage() { float L = 0.7 + 0.5 * aS.w, k = fract(uT / L + aS.x), w = aS.y * 6.2832 + uT * 0.7; vH = k; vA = uK * smoothstep(0.0, 0.15, k) * (1.0 - k); float r = ${o.r.toFixed(2)}; dehn = 1.3 + 0.8 * k; return vec4(cos(w) * r * 0.55 * (1.0 - 0.6 * k) + 0.25 * r * sin(uT * 4.0 + k * 5.0) * k, r * (-0.35 + 2.3 * k * uK), sin(w) * r * 0.25 + 0.3 * r, r * mix(0.62, 0.16, k)); }`, 'varying float vH; void main() { float d = length(vU), n = n2(vU * 1.8 + vec2(vS.x * 20.0, -vH * 6.0)), a = vA * smoothstep(1.0, 0.0, d) * (0.45 + 0.8 * n); vec3 c = mix(vec3(1.0, 0.86, 0.50), vec3(1.0, 0.24, 0.03), clamp(vH * 1.5 + d * 0.35, 0.0, 1.0)); gl_FragColor = vec4(c * a * 1.25, a * 0.25); }', 7); m.position.set(o.x, o.y, o.z); m.frustumCulled = false; G.add(m); return m; });
  let stufe = 0, seit = 99, wellen = 0, naechste = 0, augenziel = 0, puls = 0; const spiel = (i, wann, kraft) => { uF[i].z = UZ.value + wann; uF[i].w = kraft; };
  const salve = (wann, kraft) => orte.forEach((o, i) => spiel(i, wann + 1.15 * (PI - Math.abs(o.a)) / PI + Math.random() * 0.12, kraft * zz(0.88, 1.12)));   // vom Schädel aus nach beiden Seiten um die Plattform
  return {
    get puls() { return puls; },
    los(s) { if (s <= stufe) return; stufe = s; seit = 0; wellen = s > 1 ? 2 : 1; augenziel = Math.min(1.25, 0.75 + 0.25 * s); salve(0.35, s > 1 ? 1.2 : 1); UG.uA.value = 0; naechste = 8; sfx('grollen'); },
    ende() { stufe = 0; augenziel = 0; },
    zu() { stufe = 0; seit = 99; puls = augenziel = UE.uK.value = 0; UG.uA.value = 99; WELLE.value.set(0, 0, 0); for (const f of uF) f.z = -99; for (const m of [saeulen, spritzer, rauch, schein, glut, ...feuer]) m.visible = false; },
    update(dt, zeit) {
      UZ.value += dt; UG.uA.value += dt; UE.uT.value = zeit; seit += dt; const T = 2.3, w = Math.floor(seit / (T + 0.2)), u = seit - w * (T + 0.2); if (w < wellen && u < T) WELLE.value.set(46 * (u / T) ** 0.85, 1.6 * sm(0, 0.12, u) * (1 - sm(T - 0.7, T, u)), 2.4); else WELLE.value.y = 0;
      puls = seit < 6 ? sm(0, 0.4, seit) * (1 - sm(2.6, 6, seit)) : 0; UE.uK.value += (augenziel - UE.uK.value) * Math.min(1, dt * 2.2); for (const m of feuer) m.visible = UE.uK.value > 0.02;
      if (stufe && (naechste -= dt) < 0) { naechste = zz(6, 11) / stufe; const i = Math.floor(Math.random() * N); if (UZ.value - uF[i].z > 7) spiel(i, 0, zz(0.55, 0.80)); }
      let an = 99; for (const f of uF) { const a = UZ.value - f.z; if (a > -2 && a < 7) an = Math.min(an, Math.max(0, a)); } saeulen.visible = schein.visible = an < 3; spritzer.visible = an < 6; rauch.visible = an < 7; glut.visible = UG.uA.value < 8.5; } };
}
