// Bergmannsstadt der Ebene 3: Schale der großen Höhle (Wände, Kuppel, Sohle) und alles, was sich in der Stadt bewegt – Wasserrad, Seilscheibe, Mühlbach,
// Schmiedefeuer, Lichtschacht, Erzkübel an der Seilbahn. Wo was steht, sagt bauplan3.js; beides zusammen setzt world3.js in die Welt.
import * as THREE from 'three';
import { lib, StaticBatch, instantiate } from './assets.js';
import { bautenDa, lichtstimmung } from './bauten.js';
import { grubenlicht, bruch } from './erzherz.js';
import { feuer, feuerMesh, feuerDa } from './feuer.js';
import { PROFIL } from './bauplan3.js';
import { SAALPROFIL } from './saele3.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const stadtDa = () => bautenDa('b3') && bautenDa('b3d') && bautenDa('b3e');

// ---------------------------------------------------------------- Höhle
// Große, ruhige Formen: Buchten und Rippen von mehreren Metern. Die feine Bruchkante legt felsschale() darüber
const form = (x, y, z) => Math.sin(x * 0.43 + 1.7 + Math.sin(z * 0.31) * 1.3) * 0.5 + Math.sin(z * 0.52 - y * 0.37 + 0.6) * 0.36 + Math.sin(x * 0.21 - z * 0.27 + y * 0.6) * 0.36;
// vert(i, j, ebene): Eckpunkt des Stollenrasters aus world3.js, dort schließt der Kragen hinter dem Königstor an
export function hoehlenschale(L, schale, vert, tuer) {
  const H = L.hoehle, { GS } = L, LOCH = 3.4, STUFEN = PROFIL.length - 1, in_ = (x, z) => schale.bucket(L.cx(x), L.cz(z));
  // Umriss ab der Ostseite des Tors im Uhrzeigersinn (von oben: Ost, Süd, West), gleiche Schritte
  const a0 = -Math.atan2(H.B, LOCH), roh = []; for (let i = 0; i <= 2400; i++) roh.push(H.rand(a0 + (Math.PI - 2 * a0) * i / 2400));
  const lang = [0]; for (let i = 1; i < roh.length; i++) lang.push(lang[i - 1] + Math.hypot(roh[i][0] - roh[i - 1][0], roh[i][1] - roh[i - 1][1]));
  const K = Math.round(lang.at(-1) / 2.35), P = []; for (let k = 0, i = 0; k <= K; k++) { const s = lang.at(-1) * k / K; while (i < roh.length - 1 && lang[i] < s) i++; P.push(roh[i]); }
  P[0] = [H.gx + LOCH, H.zN]; P[K] = [H.gx - LOCH, H.zN];
  const wohnung = (L.bauten || []).filter(b => /Fels[AB]$|Steg|Stollen|Kanzel|Druse/.test(b.n)).map(b => ({ x: b.x, y: b.y || 0, z: b.z, R: /Druse/.test(b.n) ? 2.2 : 4.2 })), glatt = [L.muehlbach && { x: L.muehlbach.strahlen[0].bahn[0][0], z: L.muehlbach.strahlen[0].bahn[0][2] }].filter(Boolean);
  const ruhig = (x, z) => { const u = Math.abs(x - H.gx), t = Math.min(1, Math.hypot(x - tuer.x, z - tuer.z) / 5); return Math.min(t < 0.5 ? 0 : (t - 0.5) * 2, z < H.zN + 6 && u < 9.5 ? Math.max(0.18, (u - 7.5) / 2) : 1); };
  const ring = Array.from({ length: STUFEN + 1 }, (_, m) => P.map(([x0, z0], k) => {
    const [s0, y] = PROFIL[m], t = H.amTor(x0, z0), s = y < H.torhoch ? s0 + (1 - s0) * t : s0; let x = H.x + (x0 - H.x) * s, z = H.z + (z0 - H.z) * s, h = y;
    const f = form(x, y, z), r = ruhig(x, z), l = Math.hypot(x - H.x, z - H.z) || 1, ux = (x - H.x) / l, uz = (z - H.z) / l;
    if (m === 0) { const d = Math.max(-0.35, f * 0.4) * r; x += ux * d; z += uz * d; } else { const wand = Math.max(0, 1 - m / 6), d = Math.max(-0.45, f * 0.75) * r * (0.35 + 0.65 * wand); x += ux * d; z += uz * d; h += f * (m < 4 ? 0.25 : m === STUFEN ? 0 : 0.55) * r; }
    if ((k === 0 || k === K) && y < H.torhoch) { x = x0; z = z0; h = y; }
    return { x, y: h, z, ao: m === 0 ? 0.6 : m === 1 ? 0.9 : m < 5 ? 1 : 0.95 - (m - 5) * 0.05 }; }));
  // Vorsprünge, Rinnen und Bänke im Fels: kantiges Rauschen in zwei Größen, dazu waagerechte Schichten. In den Rinnen wird es dunkler
  const Q = [0, 0, 0]; schale.form((x, y, z, T) => {
    let r = ruhig(x, z); for (const b of wohnung) { const d = Math.hypot(b.x - x, b.z - z, b.y ? b.y - y : 0); if (d < b.R + 2.3) r *= Math.max(0.12, Math.min(1, (d - b.R) / 2.3)); } for (const b of glatt) { const d = Math.hypot(b.x - x, b.z - z); if (d < 3) r *= Math.max(0.1, (d - 1) / 2); }
    Q[0] = Q[1] = Q[2] = 0; bruch(x, y * 0.62, z, 4.6, Q, 1); const a = Q[0]; bruch(x + 31, y * 0.9, z - 17, 1.9, Q, 0.55); const b = Q[0] - a, sch = Math.abs(((y * 0.62 + a * 0.9 + 9) % 1) - 0.5) * 2;
    const kuppel = Math.max(0, Math.min(1, (y - 8.5) / 5)), fuss = Math.min(1, 0.35 + y / 3), d = (a * 1.55 + b * 1.1 + (sch - 0.5) * 0.42) * r * fuss, l = Math.hypot(H.x - x, H.z - z) || 1, k = d * (1 - 0.8 * kuppel) * Math.min(1, l / 6);
    T[0] = (H.x - x) / l * k; T[2] = (H.z - z) / l * k; T[1] = -d * 0.75 * kuppel * Math.min(1, l / 5) + (sch - 0.5) * 0.2 * r * fuss;
    return Math.max(0.42, Math.min(1.12, 0.86 + d * 0.34 + (sch - 0.5) * 0.16)); });
  for (let m = 0; m < STUFEN; m++) for (let k = 0; k < K; k++) { const a = ring[m][k], b = ring[m][k + 1], c = ring[m + 1][k + 1], d = ring[m + 1][k]; schale.quad(in_((a.x + c.x) / 2, (a.z + c.z) / 2).rock, a, b, c, d, m < 6 ? 1 : 0); }
  // über dem Tor: das Feld zwischen den beiden Enden des Umrisses, unten offen für den Durchgang
  for (let m = 2; m < STUFEN; m++) { const a = ring[m][K], b = ring[m][0], c = ring[m + 1][0], d = ring[m + 1][K]; schale.quad(in_(H.gx, H.zN + 0.5).rock, a, b, c, d, m < 6 ? 1 : 0); }
  // Schacht nach oben in der Mitte der Kuppel: ein kurzer Kamin, durch den das Tageslicht fällt
  { const R = ring[STUFEN], m = 12, un = Array.from({ length: m }, (_, i) => R[Math.round(i * K / m) % K]), lage = (s, dy, ao) => un.map(p => ({ x: H.x + (p.x - H.x) * s, y: p.y + dy, z: H.z + (p.z - H.z) * s, ao })), a = lage(1.08, -0.12, 0.9), o = lage(0.9, 2.7, 1), b = in_(H.x, H.z).rock; for (let i = 0; i < m; i++) schale.quad(b, a[i], a[(i + 1) % m], o[(i + 1) % m], o[i], 1); }
  schale.form(null);
  // Kragen: vom Stollenprofil bis an den Rand des Lochs. Von der Stadt aus gesehen, links beginnend, einmal um den Durchgang
  { const j = Math.round((H.zN - L.Z0) / GS), i0 = L.cx(H.gx) - 1, i1 = i0 + 3, top = PROFIL[2][1], in1 = [], au = [], hoehe = (x, y) => ({ x, y, z: H.zN, ao: 0.6 });
    for (let q = 0; q <= 4; q++) { in1.push(vert(i0, j, q)); au.push(hoehe(H.gx - LOCH, top * q / 4)); }
    for (let i = i0 + 1; i < i1; i++) { in1.push(vert(i, j, 4)); au.push(hoehe(H.gx - LOCH + 2 * LOCH * (i - i0) / 3, top)); }
    for (let q = 4; q >= 0; q--) { in1.push(vert(i1, j, q)); au.push(hoehe(H.gx + LOCH, top * q / 4)); }
    const b = in_(H.gx, H.zN + 0.5).rock; for (let q = 0; q + 1 < in1.length; q++) schale.quad(b, au[q], in1[q], in1[q + 1], au[q + 1], 1); }
  // Sohle: Felder von 2,4 m, unter den Wänden hindurch, dunkler am Rand
  { const W = 2.4, n = Math.ceil((H.A + 1.6) / W), eck = (i, j) => { const x = H.gx + i * W, z = H.zN + j * W, r = H.rho(x, z); return { x, y: 0, z, ao: j === 0 ? 0.8 : 1 - 0.42 * Math.max(0, Math.min(1, (r - 0.86) / 0.14)), r }; };
    for (let j = 0; j * W < 2 * H.B + 1.2; j++) for (let i = -n; i < n; i++) { const a = eck(i, j), b = eck(i, j + 1), c = eck(i + 1, j + 1), d = eck(i + 1, j); if (Math.min(a.r, b.r, c.r, d.r) > 1.06) continue; schale.quad(in_((a.x + c.x) / 2, (a.z + c.z) / 2).floor, a, b, c, d, 2); } }
  // Sitzplätze der Glühwürmchen: Punkte auf dem fertigen Fels der Kuppel, in Nestern
  const eimer = new Set(), sitz = []; for (const R of ring.slice(3)) for (const p of R) eimer.add(in_(p.x, p.z).rock); let h = 1; const wurf = () => ((h = Math.imul(h ^ h >>> 15, 2246822519) + 1013904223 | 0) >>> 8) / 16777216;
  for (const b of eimer) for (let i = 0; i < b.pos.length; i += 3) { const x = b.pos[i], y = b.pos[i + 1], z = b.pos[i + 2]; if (y < 9 || y > 17 || z < H.zN) continue; Q[0] = 0; bruch(x, y, z, 3.4, Q, 1); if (wurf() < Math.max(0, Q[0] - 0.02) * 0.5) sitz.push([x, y - 0.06, z, wurf()]); }
  return sitz;
}

// ---------------------------------------------------------------- Wasser am Pochwerk: Strahl aus der Rinne aufs Rad und der Ablauf
export const wasserstoff = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, ton: { value: new THREE.Color(0.45, 0.86, 0.95) }, hell: { value: 1 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float t, hell; uniform vec3 ton; varying vec2 vU; float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + 1.0), f.x), f.y); }
    void main(){ float s = ns(vec2(vU.x * 14.0, vU.y * 2.4 + t * 3.4)) * 0.6 + ns(vec2(vU.x * 31.0, vU.y * 5.0 + t * 5.2)) * 0.4, r = smoothstep(0.0, 0.16, vU.x) * smoothstep(1.0, 0.84, vU.x);
      float a = r * (0.30 + 0.60 * smoothstep(0.35, 0.8, s)); gl_FragColor = vec4(ton * hell * (0.55 + 1.0 * smoothstep(0.5, 0.95, s)), a); }` });

// Hunderte winzige Lichter an der Kuppel, die langsam auf- und abglimmen. sitz: [x, y, z, Phase]
export function gluehwuermchen(g, sitz, zahl, heiss) {
  if (!sitz?.length) return null; const N = Math.min(zahl, sitz.length), st = sitz.length / N, p = new Float32Array(N * 3), q = new Float32Array(N); for (let i = 0; i < N; i++) { const s = sitz[Math.floor(i * st)]; p.set(s.slice(0, 3), i * 3); q[i] = s[3]; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('ph', new THREE.BufferAttribute(q, 1)); const wuerm = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 1 }, a: { value: new THREE.Color(...(heiss ? [1.0, 0.36, 0.08] : [0.16, 0.95, 0.86])) }, b: { value: new THREE.Color(...(heiss ? [1.0, 0.72, 0.3] : [0.4, 0.66, 1.0])) } },
      vertexShader: 'attribute float ph; uniform float t, h; varying float v; varying float w; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float s = 0.5 + 0.5 * sin(t * (0.35 + ph * 0.5) + ph * 40.0 + position.x * 0.5); v = 0.25 + 0.75 * s * s; w = fract(ph * 7.0); gl_PointSize = clamp((0.05 + 0.07 * fract(ph * 13.0)) * projectionMatrix[1][1] * h / max(0.5, -m.z), 1.6, 26.0); }',
      fragmentShader: 'uniform vec3 a, b; varying float v; varying float w; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float k = pow(1.0 - d, 2.2) + 0.9 * smoothstep(0.34, 0.0, d); gl_FragColor = vec4(mix(a, b, w * 0.7) * k * v, 1.0); }' }));
    wuerm.onBeforeRender = (r, sc, c) => { wuerm.material.uniforms.h.value = r.getRenderTarget()?.height || (r.xr.isPresenting ? 1600 : r.domElement.height); }; wuerm.frustumCulled = false; wuerm.name = 'gluehwuermchen'; wuerm.renderOrder = 3; g.add(wuerm); return wuerm;
}

// ---------------------------------------------------------------- Große Hallen am Rand des Irrgartens (saele3.js): dieselbe Bauart, die Öffnung liegt in Richtung der Strecke
export function saalschale(L, schale, vert, S) {
  const { GS, X0, Z0 } = L, LOCH = 3.9, STUFEN = SAALPROFIL.length - 1, in_ = (x, z) => schale.bucket(L.cx(x), L.cz(z)), welt = (u, v, y, ao) => { const [x, z] = S.W(u, v); return { x, y, z, ao }; };
  const a0 = -Math.atan2(S.B, LOCH), roh = []; for (let i = 0; i <= 1600; i++) roh.push(S.randL(a0 + (Math.PI - 2 * a0) * i / 1600));
  const lang = [0]; for (let i = 1; i < roh.length; i++) lang.push(lang[i - 1] + Math.hypot(roh[i][0] - roh[i - 1][0], roh[i][1] - roh[i - 1][1]));
  const K = Math.round(lang.at(-1) / 2.35), P = []; for (let k = 0, i = 0; k <= K; k++) { const s = lang.at(-1) * k / K; while (i < roh.length - 1 && lang[i] < s) i++; P.push(roh[i]); } P[0] = [LOCH, 0]; P[K] = [-LOCH, 0];
  const amTor = (u, v) => v < S.B ? Math.max(0, Math.min(1, (LOCH + 2.4 - Math.abs(u)) / 2.4)) : 0, torhoch = 7.6;   // über der Öffnung steht der Fels senkrecht
  const fest = (L.saalbauten || []).filter(b => b.saal === S.nr && /WE3_(Koenig|Ofen|Ader)|Fels[AB]$|Steg|Stollen|Kanzel|Druse|ader_Wand|Zahnradwand|Quellkopf/.test(b.n)).map(b => ({ x: b.x, y: b.y || 0, z: b.z, R: /Druse/.test(b.n) ? 2.2 : 4.4 }));
  const ruhigL = (u, v) => v < 5 && Math.abs(u) < LOCH + 3 ? Math.max(0.12, (Math.abs(u) - LOCH) / 3) : 1;
  const ring = Array.from({ length: STUFEN + 1 }, (_, m) => P.map(([u0, v0], k) => {
    const [s0, y] = SAALPROFIL[m], t = amTor(u0, v0), s = y < torhoch ? s0 + (1 - s0) * t : s0; let u = u0 * s, v = S.B + (v0 - S.B) * s, h = y; const [x, z] = S.W(u, v), f = form(x, y, z), r = ruhigL(u, v), l = Math.hypot(u, v - S.B) || 1, ux = u / l, uv = (v - S.B) / l;
    if (m === 0) { const d = Math.max(-0.3, f * 0.35) * r; u += ux * d; v += uv * d; } else { const wand = Math.max(0, 1 - m / 6), d = Math.max(-0.4, Math.min(0.55, f * 0.7)) * r * (0.35 + 0.65 * wand); u += ux * d; v += uv * d; h += f * (m < 4 ? 0.25 : m === STUFEN ? 0 : 0.5) * r; }
    if ((k === 0 || k === K) && y < torhoch) { u = u0; v = v0; h = y; }
    return welt(u, v, h, m === 0 ? 0.6 : m === 1 ? 0.9 : m < 5 ? 1 : 0.95 - (m - 5) * 0.05); }));
  const Q = [0, 0, 0]; schale.form((x, y, z, T) => {
    const [u, v] = S.zu(x, z); let r = ruhigL(u, v); for (const b of fest) { const d = Math.hypot(b.x - x, b.z - z, b.y ? b.y - y : 0); if (d < b.R + 2.3) r *= Math.max(0.12, Math.min(1, (d - b.R) / 2.3)); }
    Q[0] = Q[1] = Q[2] = 0; bruch(x, y * 0.62, z, 4.6, Q, 1); const a = Q[0]; bruch(x + 31, y * 0.9, z - 17, 1.9, Q, 0.55); const b = Q[0] - a, sch = Math.abs(((y * 0.62 + a * 0.9 + 9) % 1) - 0.5) * 2;
    const kuppel = Math.max(0, Math.min(1, (y - 7.6) / 4.4)), fuss = Math.min(1, 0.35 + y / 3), d = (a * 1.5 + b * 1.1 + (sch - 0.5) * 0.42) * r * fuss, l = Math.hypot(S.x - x, S.z - z) || 1, k = d * (1 - 0.8 * kuppel) * Math.min(1, l / 6);
    T[0] = (S.x - x) / l * k; T[2] = (S.z - z) / l * k; T[1] = -d * 0.75 * kuppel * Math.min(1, l / 5) + (sch - 0.5) * 0.2 * r * fuss;
    return Math.max(0.42, Math.min(1.12, 0.86 + d * 0.34 + (sch - 0.5) * 0.16)); });
  for (let m = 0; m < STUFEN; m++) for (let k = 0; k < K; k++) { const a = ring[m][k], b = ring[m][k + 1], c = ring[m + 1][k + 1], d = ring[m + 1][k]; schale.quad(in_((a.x + c.x) / 2, (a.z + c.z) / 2).rock, a, b, c, d, m < 6 ? 1 : 0); }
  // über der Öffnung, oben die Kappe der Kuppel
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, ao: a.ao + (b.ao - a.ao) * t }), tor = in_(...S.W(0, 0.6)).rock;
  for (let m = 2; m < STUFEN; m++) for (let q = 0; q < 3; q++) schale.quad(tor, mix(ring[m][K], ring[m][0], q / 3), mix(ring[m][K], ring[m][0], (q + 1) / 3), mix(ring[m + 1][K], ring[m + 1][0], (q + 1) / 3), mix(ring[m + 1][K], ring[m + 1][0], q / 3), m < 6 ? 1 : 0);
  { const R = ring[STUFEN], n = 8, M = { x: S.x, y: SAALPROFIL[STUFEN][1] + 0.05, z: S.z, ao: 0.7 }, b = in_(S.x, S.z).rock, un = Array.from({ length: n }, (_, i) => R[Math.round(i * K / n) % K]); for (let i = 0; i < n; i += 2) schale.quad(b, un[i], un[i + 1], un[(i + 2) % n], M, 0);
    const W = ring[STUFEN - 1], hin = Array.from({ length: n }, (_, i) => { const p = W[Math.round(i * K / n) % K]; return { x: p.x, y: p.y + 0.16, z: p.z, ao: 0.6 }; }), H = { x: S.x, y: M.y + 0.2, z: S.z, ao: 0.6 }; for (let i = 0; i < n; i += 2) schale.quad(b, hin[i], hin[i + 1], hin[(i + 2) % n], H, 0); }   // zweite Kappe dahinter: der Rand der ersten trifft die Kuppel nicht genau
  schale.form(null);
  // Kragen vom Profil der Strecke bis an den Rand der Öffnung
  { const ip = Math.round((S.px - X0) / GS), j0 = Math.round((S.pz - 2.5 * GS - Z0) / GS), eck = (k, q) => vert(ip, S.dx < 0 ? j0 + k : j0 + 5 - k, q), top = SAALPROFIL[2][1], in1 = [], au = [];
    for (let q = 0; q <= 4; q++) { in1.push(eck(0, q)); au.push(welt(-LOCH, 0, top * q / 4, 0.6)); } for (let k = 1; k < 5; k++) { in1.push(eck(k, 4)); au.push(welt(-LOCH + 2 * LOCH * k / 5, 0, top, 0.6)); } for (let q = 4; q >= 0; q--) { in1.push(eck(5, q)); au.push(welt(LOCH, 0, top * q / 4, 0.6)); }
    for (let q = 0; q + 1 < in1.length; q++) schale.quad(tor, au[q], in1[q], in1[q + 1], au[q + 1], 1); }
  // Fels dicht hinter dem Torrand: Die Ecken zwischen Kragen, Öffnung und Hallenwand lassen sonst Schlitze ins Leere. Nur dort, wo auf beiden Seiten massiver Fels ist
  for (let y = 0; y < 9.4; y += 1.9) for (let u = -8.75; u < 8.7; u += 1.75) { const m = u + 0.875; if (Math.abs(m) < 3.4 && y < 5.6) continue; const frei = [-1.4, -0.7, -0.3].some(v => [u, m, u + 1.75].some(q => L.walkAt(...S.W(q, v)))); if (frei && y < 5.6) continue;
    schale.quad(tor, welt(u, -0.32, y - 0.2, 0.55), welt(u + 1.75, -0.32, y - 0.2, 0.55), welt(u + 1.75, -0.32, y + 1.7, 0.55), welt(u, -0.32, y + 1.7, 0.55), 1); }
  { const W = 2.4, n = Math.ceil((S.A + 1.4) / W), eck = (i, j) => { const r = S.rhoL(i * W, j * W), p = welt(i * W, j * W, 0, j === 0 ? 0.8 : 1 - 0.42 * Math.max(0, Math.min(1, (r - 0.86) / 0.14))); p.r = r; return p; };
    for (let j = 0; j * W < 2 * S.B + 1.2; j++) for (let i = -n; i < n; i++) { const a = eck(i, j), b = eck(i, j + 1), c = eck(i + 1, j + 1), d = eck(i + 1, j); if (Math.min(a.r, b.r, c.r, d.r) > 1.06) continue; schale.quad(in_((a.x + c.x) / 2, (a.z + c.z) / 2).floor, a, b, c, d, 2); } }
  const eimer = new Set(), sitz = []; for (const R of ring.slice(3)) for (const p of R) eimer.add(in_(p.x, p.z).rock); let h = 7 + S.nr; const wurf = () => ((h = Math.imul(h ^ h >>> 15, 2246822519) + 1013904223 | 0) >>> 8) / 16777216;
  for (const b of eimer) for (let i = 0; i < b.pos.length; i += 3) { const x = b.pos[i], y = b.pos[i + 1], z = b.pos[i + 2]; if (y < 7.5 || y > 15 || S.rho(x, z) > 1.05) continue; Q[0] = 0; bruch(x, y, z, 3.4, Q, 1); if (wurf() < Math.max(0, Q[0] - 0.02) * 0.4) sitz.push([x, y - 0.06, z, wurf()]); }
  return sitz;
}
// Tropfsteine und Drusen der Hallen an den wirklich gebauten Fels rücken: Strahl gegen die Dreiecke der Gebiete ringsum
export function aufsetzen(L, shell) {
  const B = [...shell.values()].map(b => ({ x: b.cx, z: b.cz, p: b.rock.pos }));
  const strahl = (x, y, z, dx, dy, dz, max) => { let best = max; for (const b of B) { if (Math.abs(b.x - x) > 14 || Math.abs(b.z - z) > 14) continue; const p = b.p;
      for (let i = 0; i < p.length; i += 9) { const ax = p[i] - x, ay = p[i + 1] - y, az = p[i + 2] - z; if (Math.abs(ax) > max + 2 || Math.abs(az) > max + 2 || Math.abs(ay) > max + 2) continue; const e1x = p[i + 3] - p[i], e1y = p[i + 4] - p[i + 1], e1z = p[i + 5] - p[i + 2], e2x = p[i + 6] - p[i], e2y = p[i + 7] - p[i + 1], e2z = p[i + 8] - p[i + 2];
        const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-7) continue; const u = -(ax * hx + ay * hy + az * hz) / det; if (u < -0.001 || u > 1.001) continue;
        const qx = -(ay * e1z - az * e1y), qy = -(az * e1x - ax * e1z), qz = -(ax * e1y - ay * e1x), v = (dx * qx + dy * qy + dz * qz) / det; if (v < -0.001 || u + v > 1.001) continue; const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > 0.01 && t < best) best = t; } } return best < max ? best : null; };
  const an = (x, z) => { const f = L.imSaal[Math.floor((x - L.X0) / L.GS) + Math.floor((z - L.Z0) / L.GS) * L.CW]; return f > 0 && f < 255; }; let weg = 0;
  L.props = L.props.filter(p => { if (!p.top || !an(p.x, p.z)) return true; const t = strahl(p.x, p.y - 4, p.z, 0, 1, 0, 8); if (t == null) { weg++; return false; } p.y = p.y - 4 + t + 0.12; return true; });
  for (const o of L.saalbauten) if (o.n === 'B3_Druse') { const dx = -Math.sin(o.rot), dz = -Math.cos(o.rot), t = strahl(o.x - dx * 4, o.y, o.z - dz * 4, dx, 0, dz, 9); if (t != null) { o.x += dx * (t - 4 + 0.15); o.z += dz * (t - 4 + 0.15); } else weg++; }
  return weg;
}
export function baueSaele(L, group, { verdeckt, leicht, sitze }) {
  const g = new THREE.Group(); g.name = 'saele'; group.add(g); const M = (o) => new THREE.Matrix4().compose(V(o.x, o.y || 0, o.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), o.rot), V(o.sx || 1, o.sy || 1, o.sz || 1));
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('WE3_')) for (const p of e.parts) grubenlicht(p.mat, 0.3);
  const bau = new StaticBatch({ stufen: leicht ? [8, 20, 38, 66] : [18, 46, 90], verdeckt }); L.saalbauten.forEach((o, i) => { if (lib[o.n]) bau.add(o.n, M(o), 'h' + i); else console.warn('Baustein fehlt:', o.n); }); bau.build(g);
  const je = L.saele.map((S) => { const q = new THREE.Group(); g.add(q); const teile = L.saalteile.filter(o => o.saal === S.nr).map(o => { const a = new THREE.Group(), m = instantiate(o.n); a.position.set(o.x, o.y, o.z); a.rotation.y = o.rot; a.add(m); q.add(a); return { m, v: o.v, takt: o.takt }; });
    const F = L.saalfeuer.filter(f => f.saal === S.nr); if (feuerDa() && F.length) q.add(feuerMesh(F.flatMap(f => feuer({ x: f.x, y: f.y, z: f.z, bx: f.b, h: f.h, funken: f.funken }))));
    return { S, q, teile, wuerm: gluehwuermchen(q, sitze[S.nr], leicht ? 260 : 600, L.variant === 'lava' || S.thema === 'schmiede') }; });
  return { gruppe: g, update(dt, t, cam) { for (const o of je) { const [u, v] = o.S.zu(cam.x, cam.z); o.q.visible = v > -30 && Math.abs(u) < 20 && v < 40; if (!o.q.visible) continue; for (const r of o.teile) r.m.rotation.z = (r.m.rotation.z + dt * r.v * (r.takt ? Math.max(0, Math.sin(t * r.takt)) * 1.6 : 1)) % 6.2832; if (o.wuerm) o.wuerm.material.uniforms.t.value = t; } } };
}

// ---------------------------------------------------------------- Aufbau
// Licht der Fenster und Runen je Stimmung der Mine
const SCHEIN = { standard: { warm: 0.85, kalt: 0.8, flackern: 0.6 }, lava: { warm: 0.95, kalt: 0.55, flackern: 0.8 }, zerfall: { warm: 0.42, kalt: 0.5, flackern: 1.6 }, nebel: { warm: 0.9, kalt: 1.0, flackern: 0.7 } };
export function baueStadt(L, group, { verdeckt, leicht, sitz }) {
  if (!stadtDa() || !L.bauten?.length) return null;
  lichtstimmung(SCHEIN[L.variant] || SCHEIN.standard);
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('B3_')) for (const p of e.parts) grubenlicht(p.mat, 0.22);
  const g = new THREE.Group(); g.name = 'stadt'; group.add(g);
  const bau = new StaticBatch({ stufen: leicht ? [8, 21, 40, 70] : [18, 48, 95], verdeckt }), M = (o) => new THREE.Matrix4().compose(V(o.x, o.y || 0, o.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), o.rot), V(o.sx || 1, o.sy || 1, o.sz || 1));
  L.bauten.forEach((o, i) => { if (lib[o.n]) bau.add(o.n, M(o), 's' + i); else console.warn('Baustein fehlt:', o.n); }); bau.build(g);
  // drehende Teile: Achse in Blickrichtung des Bausteins
  const raeder = []; for (const q of L.stadtteile || []) { if (!lib[q.n]) continue; const a = new THREE.Group(), m = instantiate(q.n); a.position.set(q.x, q.y, q.z); a.rotation.y = q.rot; a.add(m); g.add(a); raeder.push({ m, v: q.v, x: q.x, z: q.z, takt: q.takt }); }
  // Feuer: Schalen am Königstor, Esse der Schmiede
  let flammen = null; if (feuerDa() && L.stadtfeuer?.length) { flammen = feuerMesh(L.stadtfeuer.flatMap(f => feuer({ x: f.x, y: f.y, z: f.z, bx: f.b, h: f.h, funken: f.funken }))); flammen.name = 'stadtfeuer'; g.add(flammen); }
  // Mühlbach
  let bach = null; if (L.muehlbach) { const Q = L.muehlbach, stoff = wasserstoff(); stoff.uniforms.hell.value = L.variant === 'zerfall' ? 0.5 : 0.75; if (L.variant === 'lava') stoff.uniforms.ton.value.setRGB(0.62, 0.72, 0.74);
    const geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = []; for (const { bahn, breit } of Q.strahlen) { const o = pos.length / 3; bahn.forEach(([x, y, z], i) => { for (const s of [-1, 1]) { pos.push(x + Q.quer[0] * s * breit / 2, y, z + Q.quer[1] * s * breit / 2); uv.push(s < 0 ? 0 : 1, 1 - i / (bahn.length - 1)); } if (i) { const b = o + i * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } }); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); bach = new THREE.Mesh(geo, stoff); bach.name = 'muehlbach'; bach.renderOrder = 2; g.add(bach); }
  // Seilbahn: Erzkübel fahren an einem Seil zwischen Förderturm und Speicher hin und her
  const kuebel = []; let seil = null; if (L.seilbahn && lib.EH_BucketWooden_1) { const { a, b } = L.seilbahn, haengt = (t) => V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * L.seilbahn.durch * t * (1 - t), a[2] + (b[2] - a[2]) * t), N = 22, pt = []; for (let i = 0; i <= N; i++) pt.push(haengt(i / N));
    seil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), N, 0.028, 5), grubenlicht(new THREE.MeshLambertMaterial({ name: 'Seil', color: 0x4a4038 }), 0.1)); seil.name = 'seilbahn'; g.add(seil);
    for (let i = 0; i < 3; i++) { const k = new THREE.Group(), m = instantiate('EH_BucketWooden_1'); m.scale.setScalar(1.5); m.position.y = -1.15; const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5).translate(0, -0.35, 0), seil.material); k.add(m, stab); g.add(k); kuebel.push({ k, ph: i / 3, haengt }); } }
  // Glühwürmchen an der Kuppel: Hunderte winzige Lichter, die langsam auf- und abglimmen
  const wuerm = gluehwuermchen(g, sitz, leicht ? 420 : 900, L.variant === 'lava');
  let spritz = 0, funken = 0; const tmp = V();
  return { gruppe: g, update(dt, t, cam, fx) {
    const d = Math.hypot(cam.x - L.hoehle.x, cam.z - L.hoehle.z); g.visible = d < 62; if (!g.visible) return;
    for (const r of raeder) r.m.rotation.z = (r.m.rotation.z + dt * r.v * (r.takt ? Math.max(0, Math.sin(t * r.takt)) * 1.6 : 1)) % 6.2832;
    if (wuerm) wuerm.material.uniforms.t.value = t;
    if (bach) bach.material.uniforms.t.value = t;
    for (const q of kuebel) { const s = (t * 0.028 + q.ph) % 1, u = s < 0.5 ? s * 2 : 2 - s * 2, w = u * u * (3 - 2 * u); q.k.position.copy(q.haengt(0.06 + 0.88 * w)); q.k.rotation.z = Math.sin(t * 1.3 + q.ph * 9) * 0.05; q.k.rotation.x = Math.sin(t * 1.7 + q.ph * 5) * 0.05; }
    if (!fx) return; const nah = (q, r) => Math.hypot(q.x - cam.x, q.z - cam.z) < r;
    if (L.muehlbach && nah(L.muehlbach.gischt, 22)) { spritz += dt * (leicht ? 12 : 26); const q = L.muehlbach.gischt; while (spritz > 1) { spritz--; fx.emit(tmp.set(q.x + (Math.random() - 0.5) * 1.1, q.y + Math.random() * 0.3, q.z + (Math.random() - 0.5) * 1.1), 1, Math.random() < 0.5 ? 0xbfeef6 : 0x7ed2e2, { speed: 1.1, life: 0.55, gravity: 4.5 }); } }
    for (const f of L.stadtfeuer || []) if (f.esse && nah(f, 20)) { funken += dt * 9; while (funken > 1) { funken--; fx.emit(tmp.set(f.x + (Math.random() - 0.5) * 0.9, f.y + 0.25, f.z + (Math.random() - 0.5) * 0.5), 1, Math.random() < 0.5 ? 0xffa030 : 0xff5a14, { speed: 0.7, life: 1.3, gravity: -1.5 }); } }
  } };
}
