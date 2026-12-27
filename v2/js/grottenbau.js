// Eisgrotten der Ebene 2, sichtbar gemacht: Stücke des Höhlenkits als eigene Netze, Ringe aus Eis um zu große Hallentore, Tageslicht in den Eingängen,
// Gelände mit echten Löchern über den Toren. Wer hinabsteigt, lässt Sonne, Nebel und Schnee hinter sich (k = 0 draußen … 1 tief unten); ganz unten
// wird draußen nichts mehr gezeichnet, von draußen nichts von unten. Daten: grotte2.js
import * as THREE from 'three';
import { lib, StaticBatch } from './assets.js';
import { mtxS } from './ice2.js';
import { LUFT } from './luft.js';
import { fugen, manschette } from './grotte2.js';

// Profil der Tore (dieselbe Kurve wie im Kit): innen 4,7 m breit, 4,0 m hoch
export const bogen = (n, w, h, y0 = 0) => Array.from({ length: n + 1 }, (_, i) => { const p = Math.PI * (1 - i / n), c = Math.cos(p), s = Math.sin(p); return [Math.sign(c) * Math.abs(c) ** 0.78 * w / 2, Math.max(0, s) ** 0.78 * h + y0]; });

// Gelände mit Löchern: Rund um jeden Eingang ersetzt ein feines Netz die groben Dreiecke; über Tor und Rampe bleibt es offen
export function grottenGelaende(G, geo, HM, O, size, seg, mat, group, kacheln, verdeckt) {
  const N = seg + 1, m = size / seg, I = geo.index.array, weg = new Set(), fein = 4, P = [], U = [], J = [];
  for (const e of G.eingaenge) {
    const [cx, cz] = e.toW(0, -4), i0 = Math.floor((cx + size / 2) / m) - Math.ceil(9 / m), j0 = Math.floor((cz + size / 2) / m) - Math.ceil(9 / m), n = Math.ceil(9 / m) * 2 + 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) weg.add((j0 + j) * seg + i0 + i);
    const b0 = P.length / 3, K = n * fein, hoehe = (i, j) => { const x = (i0 + i / fein) * m - size / 2, z = (j0 + j / fein) * m - size / 2; return i === 0 || j === 0 || i === K || j === K ? HM(x, z) : O(x, z); };
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const x = (i0 + i / fein) * m - size / 2, z = (j0 + j / fein) * m - size / 2; P.push(x, hoehe(i, j), z); U.push(x / size + 0.5, 0.5 - z / size); }
    const offen = (x, z, y) => { const [a, b] = e.toL(x, z); if (b > -0.6 || b < -16 || Math.abs(a) > 3.0) return false; const f = G.boden(...e.toW(0, Math.min(b, -0.2))) ?? G.y0; return y < f + 4.9 && y > f - 1.5; };
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = b0 + j * (K + 1) + i, b = a + 1, c = a + K + 1, d = c + 1; for (const t of [[a, c, b], [c, d, b]]) { let x = 0, y = 0, z = 0; for (const v of t) { x += P[v * 3] / 3; y += P[v * 3 + 1] / 3; z += P[v * 3 + 2] / 3; } if (!offen(x, z, y)) J.push(...t); } }
  }
  const rest = []; for (let t = 0; t < I.length; t += 3) { if (!weg.has(zelle(I[t], I[t + 1], I[t + 2], N, seg))) rest.push(I[t], I[t + 1], I[t + 2]); }
  geo.setIndex(rest); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(J); g.computeVertexNormals();
  // Rand der feinen Stücke: Normalen des groben Netzes übernehmen, sonst sieht man die Naht
  return () => kacheln(group, g, mat, 24, verdeckt);
}
const zelle = (a, b, c, N, seg) => Math.min(Math.floor(a / N), Math.floor(b / N), Math.floor(c / N)) * seg + Math.min(a % N, b % N, c % N);

export class Grotte {
  constructor(L, group, { leicht, mood, glanz }) {
    const G = this.G = L.grotte; this.k = 0; this.group = new THREE.Group(); this.group.name = 'grotte'; group.add(this.group); this.mood = mood; this.nurAussen = []; this.nah = false; this.L = L;
    const bau = new StaticBatch({ stufen: leicht ? [9, 24, 48, 90] : [18, 44, 80], stumm: true, verdeckt: () => !this.nah });
    // Gänge, Kammern und Hallen bleiben lange fein: Ihre groben Fassungen haben neben den Toren Schlitze, durch die man ins Leere sieht
    const huelle = new StaticBatch({ stufen: leicht ? [36, 52, 70, 90] : [44, 60, 80], stumm: true, verdeckt: () => !this.nah });
    // Felsbogen und die ersten Meter des Ganges stehen immer: Von weitem klaffte sonst ein leeres Loch im Hang
    const tor = new StaticBatch({ stufen: leicht ? [14, 36, 60, 110] : [30, 70, 120], stumm: true, verdeckt: () => !this.nah && this.zu }), vorn = (s) => G.eingaenge.some(e => Math.hypot(s.x - e.x, s.z - e.z) < 21);
    for (const s of G.statics) if (lib[s.n]) { const k = s.s || 1; (vorn(s) ? tor : /^RK_Hoehlen(gang|rampe|kurve|kammer|halle|ende)$/.test(s.n) ? huelle : bau).add(s.n, mtxS(s.x, s.y, s.z, s.rot, k * (s.sx || 1), k * (s.sy || 1), k * (s.sz || 1)), 'g' + Math.floor(s.x / 24) + ',' + Math.floor(s.z / 24)); }
    huelle.build(this.group); bau.build(this.group); tor.build(this.group);
    // Ringe zwischen großer Halle und schmalem Gang
    const eis = lib.RK_Hoehlengang?.parts.find(p => /Eis/i.test(p.mat.name) && p.geo.attributes.color)?.mat || new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x7cc4ec, side: THREE.DoubleSide });
    const P = [], C = [], U = [], I = [], NO = []; for (const q of G.ringe) {
      const [X, Z] = G.toW(q.x, q.z), w = G.rot + q.w, c = Math.cos(w), s = Math.sin(w), n = 28, A = bogen(n, 4.62, 3.96), B = bogen(n, 4.7 * q.s + 0.7, 4.0 * q.s + 0.4), b0 = P.length / 3; for (let k = 0; k <= 3; k++) for (let i = 0; i <= n; i++) { const t = k / 3, x = A[i][0] + (B[i][0] - A[i][0]) * t, y = A[i][1] + (B[i][1] - A[i][1]) * t, tief = -0.05 - 0.55 * Math.sin(t * Math.PI) * (0.7 + 0.3 * Math.sin(i * 1.7 + k)); P.push(X + x * c + tief * s, G.y0 + q.y + y, Z - x * s + tief * c); NO.push(-s, 0, -c); U.push(x * 0.3, y * 0.3); const h = 0.35 + 0.5 * t * (0.7 + 0.3 * Math.sin(i * 2.3)); C.push(0.10 + 0.5 * h, 0.36 + 0.5 * h, 0.66 + 0.32 * h); }
      for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = b0 + k * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; I.push(a, d, b, b, d, e, a, b, d, b, e, d); } }
    // Manschetten hinter jeder Fuge zwischen zwei Bausteinen: kein Schlitz ins Leere
    for (const f of fugen(G.teile)) for (const R of manschette(f, bogen(28, 4.62, 3.96))) { const n = R[0].length, b0 = P.length / 3, m = R.length;
      for (const r of R) r.forEach(([x, y, z], i) => { const [a, b] = G.toW(x, z), [ma, mb] = G.toW(f.x, f.z), dx = ma - a, dy = f.y + 1.9 - y, dz = mb - b, l = Math.hypot(dx, dy, dz) || 1; P.push(a, G.y0 + y, b); NO.push(dx / l, dy / l, dz / l); U.push(i * 0.12, (x + z) * 0.3); C.push(0.27, 0.53, 0.77); });
      for (let k = 0; k + 1 < m; k++) for (let i = 0; i + 1 < n; i++) { const a = b0 + k * n + i, b = a + 1, d = a + n, e = d + 1; I.push(a, d, b, b, d, e, a, b, d, b, e, d); } }
    if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = this.ringe = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: eis.map || null, emissive: 0x0c2c4c })); m.name = 'Eisringe'; this.group.add(m); }
    // Tageslicht in den Toren: von unten gesehen leuchtet der Ausgang, erst oben sieht man wieder hinaus
    this.tag = { k: { value: 0 }, c: { value: new THREE.Color(mood.M.fog[0]).lerp(new THREE.Color(0xffffff), mood.M.night || mood.M.eclipse ? 0.12 : 0.35) } };
    const TB = bogen(24, 4.75, 4.05), tg = new THREE.ShapeGeometry(new THREE.Shape(TB.map(q => new THREE.Vector2(...q)))), tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: this.tag, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 vP; void main(){ float d = length((vP - vec2(0.0, 1.9)) * vec2(0.42, 0.46)); gl_FragColor = vec4(c * mix(1.0, 0.55, smoothstep(0.2, 1.05, d)), k);\n#include <colorspace_fragment>\n}' });
    this.tueren = G.eingaenge.map(e => { const m = new THREE.Mesh(tg, tm), [x, z] = e.toW(0, -2.7); m.position.set(x, G.y0, z); m.rotation.y = G.rot; m.renderOrder = 3; m.visible = false; group.add(m); return m; });
    // Stimmung draußen merken
    const F = glanz.fog; this.fog = F; this.basis = { c: F.color.clone(), n: F.near, f: F.far }; this.aus = { c: F.color.clone(), n: F.near, f: F.far }; this.unten = { c: new THREE.Color(0x0a2a52), n: 9, f: 74 };
    this.licht = { sonne: mood.sun.intensity, hemi: mood.hemi.intensity, oben: mood.hemi.color.clone(), unten: mood.hemi.groundColor.clone(), hoehleO: new THREE.Color(0x8cc4f4), hoehleU: new THREE.Color(0x3a5c90) }; this.alt = -1;
  }
  // für die Netze draußen: ganz unten braucht sie niemand
  get zu() { return this.k > 0.985; }
  update(dt, t, cam) {
    const G = this.G; let ab = 1e9; for (const e of G.eingaenge) ab = Math.min(ab, Math.hypot(cam.x - e.x, cam.z - e.z)); const drin = cam.y < G.y0 + 6 && G.abstand(cam.x, cam.z) < 1.5, k = drin ? G.tiefe(cam.x, cam.z) : 0;
    this.nah = drin || ab < 34; if (this.ringe) this.ringe.visible = drin; for (const m of this.tueren) m.visible = k > 0.3; this.tag.k.value = Math.min(1, Math.max(0, (k - 0.3) / 0.6));
    if (k > 0) for (const i of [3, 10, 19, 23]) LUFT[i] *= 1 - k;   // Sonnenglut, Bodennebel (füllt sonst jede Tiefe) und Wolkenschatten gehören nach draußen
    if (k === this.alt) return; this.alt = this.k = k; const zu = this.zu; for (const m of this.nurAussen) if (zu) { if (m.visible) { m.visible = false; m.userData.grotteAus = true; } } else if (m.userData.grotteAus) { m.visible = true; m.userData.grotteAus = false; }
    const Q = this.licht, { sun, hemi } = this.mood; sun.intensity = Q.sonne * (1 - k); hemi.intensity = Q.hemi + (1.25 - Q.hemi) * k; hemi.color.copy(Q.oben).lerp(Q.hoehleO, k); hemi.groundColor.copy(Q.unten).lerp(Q.hoehleU, k);
    const B = this.basis, A = this.aus, U = this.unten; B.c.copy(A.c).lerp(U.c, k); B.n = A.n + (U.n - A.n) * k; B.f = A.f + (U.f - A.f) * k; if (!B.fremd) { this.fog.color.copy(B.c); this.fog.near = B.n; this.fog.far = B.f; }
  }
}
