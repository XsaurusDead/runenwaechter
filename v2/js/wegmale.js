// Wegmale auf der Weltenkarte: die Aufgaben, die das Tor zum Boss öffnen (Frostschloss: drei Frostsiegel zum Aufladen, Wüste: drei Sonnensteine, Schlund: der Glutritter).
// Jedes Mal ist eine leuchtende Säule mit schwebendem Kristall auf einer dunklen Scheibe, damit es auch im hellen Schnee auffällt. Der Ring auf der Scheibe
// füllt sich mit dem Ladestand, ein Haken heißt erledigt. Der Zustand steht am Ort selbst (st 0 offen, 1 lädt, 2 erledigt; p = Ladestand 0 … 1).
import * as THREE from 'three';

const ARTEN = { siegel: { name: 'Frostsiegel', f: [0.04, 0.62, 1.0] }, sonne: { name: 'Sonnenstein', f: [1.0, 0.40, 0.03] }, wache: { name: 'Vharok', f: [1.0, 0.16, 0.05] } };
export function wegmale(L) { const l = L?.seals || L?.relics || L?.wachen; return l?.length ? { ...ARTEN[L.seals ? 'siegel' : L.relics ? 'sonne' : 'wache'], liste: l, offen: l.filter(q => q.st !== 2).length } : null; }
export function malEreignis(l, ev) { const q = l?.[ev.i]; if (!q || q.st === 2) return; q.st = ev.st; q.p = ev.st === 2 ? 1 : ev.p || 0; }
export function maleNeu(l) { for (const q of l || []) { q.st = 0; q.p = 0; } }
// nächstes offenes Mal: dorthin zeigt der weiße Stein auf dem Kartenring, solange das Tor noch zu ist
export function naechstesMal(M, x, z) { let b = null, d = 1e9; for (const q of M?.liste || []) if (q.st !== 2) { const o = q.karte && !q.karte.drin(x, z) ? q.karte : q, e = Math.hypot(o.x - x, o.z - z) - (q.st === 1 ? 1e4 : 0); if (e < d) { d = e; b = o; } } return b; }   // karte: Stelle auf der Karte, wenn das Mal unter der Erde liegt (Eingang der Eisgrotten)

function form() {
  const P = [], N = [], U = [], A = [], v = (p, n, u, a) => { P.push(...p); N.push(...n); U.push(...u); A.push(a); }, T = Math.PI * 2;
  for (let i = 0; i < 28; i++) { const a = i / 28 * T, b = (i + 1) / 28 * T; v([0, 0, 0], [0, 1, 0], [0, 0], 0); v([Math.cos(b), 0, Math.sin(b)], [0, 1, 0], [Math.cos(b), Math.sin(b)], 0); v([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [Math.cos(a), Math.sin(a)], 0); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * T, b = (i + 1) / 12 * T, q = (w, y) => v([Math.cos(w) * 0.30, y, Math.sin(w) * 0.30], [Math.cos(w), 0, Math.sin(w)], [w / T, y], 1); q(a, 0); q(b, 1); q(b, 0); q(a, 0); q(a, 1); q(b, 1); }
  const E = [[0, 1.45, 0], [0, -1, 0]]; for (let i = 0; i < 6; i++) { const a = i / 6 * T, b = (i + 1) / 6 * T, x = [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], y = [Math.cos(b) * 0.62, 0, Math.sin(b) * 0.62]; for (const [s, e] of E.entries()) { const t = s ? [e, x, y] : [e, y, x], n = new THREE.Vector3(...t[1]).sub(new THREE.Vector3(...t[0])).cross(new THREE.Vector3(...t[2]).sub(new THREE.Vector3(...t[0]))).normalize(); for (const q of t) v(q, n.toArray(), [0, 0], 2); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('art', new THREE.Float32BufferAttribute(A, 1)); return g;
}
const VERT = `attribute float art; attribute vec4 aO, aS; attribute vec2 aH; varying vec2 vU; varying vec3 vN, vE; varying float vA; varying vec4 vS; uniform float uT;
void main() { vU = uv; vA = art; vS = aS; vec3 p = position, n = normal; float zu = step(1.5, aS.x), lade = step(0.5, aS.x) * (1.0 - zu);
  if (art > 1.5) { float w = uT * (1.1 + lade * 3.0) + aS.z, c = cos(w), s = sin(w); p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz; p = p * (0.86 + 0.10 * sin(uT * 3.0 + aS.z)) * (1.0 - zu); p.y += 3.1 + 0.22 * sin(uT * 1.8 + aS.z); }
  else if (art > 0.5) p.y *= mix(4.6, 1.5, zu);
  vec4 e = modelViewMatrix * vec4(aO.xyz + p * aO.w * (art < 0.5 ? aH.x : 1.0) + vec3(0.0, art < 0.5 ? 0.0 : aH.y, 0.0), 1.0); vN = normalMatrix * n; vE = -e.xyz; gl_Position = projectionMatrix * e; }`;
// vormultipliziert: a deckt ab, das Leuchten kommt oben drauf
const FRAG = `varying vec2 vU; varying vec3 vN, vE; varying float vA; varying vec4 vS; uniform float uT; uniform vec3 uC;
float strich(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
void main() { float zu = step(1.5, vS.x), lade = step(0.5, vS.x) * (1.0 - zu), offen = 1.0 - zu, puls = 0.5 + 0.5 * sin(uT * (3.0 + lade * 5.0) + vS.z); vec3 c = mix(uC, vec3(0.62, 0.90, 0.80), zu), f; float a;
  if (vA < 0.5) { float r = length(vU), w = fract(atan(vU.x, -vU.y) / 6.2831853 + 1.0), ring = smoothstep(0.70, 0.75, r) * smoothstep(0.99, 0.94, r), voll = max(zu, step(w, vS.y));
    a = smoothstep(1.0, 0.95, r) * 0.86; f = vec3(0.010, 0.022, 0.060) * a + c * ring * mix(0.30 + 0.25 * puls, 1.5, voll); float o = fract(uT * 0.55 + vS.z); f += c * offen * smoothstep(0.10, 0.0, abs(r - o * 0.66)) * (1.0 - o) * 0.8;
    float h = min(strich(vU, vec2(-0.34, 0.02), vec2(-0.08, 0.28)), strich(vU, vec2(-0.08, 0.28), vec2(0.36, -0.28))); f += zu * vec3(0.75, 1.0, 0.88) * smoothstep(0.11, 0.06, h) * 1.2; }
  else if (vA < 1.5) { float k = abs(dot(normalize(vN), normalize(vE))), y = 1.0 - vU.y; f = c * k * y * mix(0.9 + 0.5 * puls, 0.35, zu); a = k * y * 0.55 * offen; f += c * a * 0.5; }
  else { vec3 n = normalize(vN); float l = 0.55 + 0.45 * n.y, g = pow(max(0.0, dot(n, normalize(normalize(vE) + vec3(0.2, 0.7, 0.3)))), 18.0); a = 1.0; f = c * (0.55 + 0.75 * l + 0.25 * puls) + vec3(g * 0.9); }
  gl_FragColor = vec4(f * vS.w, a * vS.w); }`;
let FORM = null;
export class Malsatz {
  constructor(M, U = null, order = 2046) {
    this.M = M; const q = FORM ||= form(), g = this.geo = new THREE.InstancedBufferGeometry(); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); const n = M.liste.length, at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.O = at('aO'); this.S = at('aS'); this.H = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aH', this.H); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    this.T = U?.uT || { value: 0 }; this.eigen = !U; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Weltenkarte Wegmale', uniforms: { uT: this.T, uC: { value: new THREE.Color(...M.f) } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.name = 'Wegmale'; this.mesh.renderOrder = order; this.mesh.frustumCulled = false; this.mesh.raycast = () => {};
  }
  // ort(x, z) = Punkt auf der Karte (y oben), gr = Halbmesser der Säulenscheibe, k(i) = Aufspringen 0 … 1, s = Kartenmaßstab (um eine Pyramide liegt der Ring außen herum, die Säule steht über der Spitze)
  stelle(ort, gr, k, t, s = 0) { if (this.eigen) this.T.value = t % 3600; this.M.liste.forEach((q, i) => { const p = ort(q.karte?.x ?? q.x, q.karte?.z ?? q.z), e = Math.max(0.001, k(i)); this.O.setXYZW(i, p.x, p.y + 0.004, p.z, gr * e * (q.st === 2 ? 0.8 : 1)); this.S.setXYZW(i, q.st || 0, q.p || 0, i * 2.1, Math.min(1, e)); const y = q.um; this.H.setXY(i, y ? Math.max(1, y.r * s / gr) : 1, y ? y.h * s * e : 0); }); this.O.needsUpdate = this.S.needsUpdate = this.H.needsUpdate = true; }
  weg() { this.mesh.removeFromParent(); this.geo.dispose(); this.mesh.material.dispose(); }
}
