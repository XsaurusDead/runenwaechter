// Skilltree: Hologramm über dem linken Controller (Y, im Browser Tab). 97 Medaillons in sechs Zweigen auf einer flachen Schale, Verbindungen mit fließendem Licht, eine Tafel mit der Beschreibung.
// Gezeigt wird mit dem Stab, gelernt mit dem rechten Abzug. Alles zusammen sind sechs Zeichenaufrufe; die Lage der Punkte steht fest, nur ihr Stand wandert in kleine Puffer.
import * as THREE from 'three';
import * as art from '../../sternensiegel/atelier.js';
import { CanvasPanel } from './ui.js';
import { ZWEIGE, KNOTEN, KANTEN, NACH_ID, RADIUS, RING, erreichbar, kannLernen, ausgegeben, stand } from './faehigkeiten.js';
import { ZEICHEN, SPALTEN, ZEILEN, maleZeichen, zeichenbogen } from './faehigkeitszeichen.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), N = KNOTEN.length, Z = ZWEIGE.length, RAND = RADIUS + 1.1, MASS = 0.043;   // MASS: Meter je Ringabstand
const GROESSE = { klein: 0.33, gross: 0.42, krone: 0.52, bruecke: 0.36 }, ECKEN = { klein: 0, gross: 8, krone: 6, bruecke: 4 };
const hex = (c) => '#' + new THREE.Color(c).getHexString();
// immer vor der Welt, aber untereinander und zum Stab richtig verdeckt (wie die Weltenkarte)
const vor = (r) => { r.getContext().depthRange(0, 0.02); }, nach = (r) => { r.getContext().depthRange(0, 1); };
// Lage beim Auffalten: alles kommt gedreht aus der Mitte, innen zuerst
const FALTEN = `uniform float uAuf, uT; const float RR = ${RADIUS.toFixed(3)};
float reife(float r) { float k = clamp(uAuf * 2.1 - r / RR * 1.1, 0.0, 1.0); return k; }
float feder(float k) { float q = k - 1.0; return 1.0 + 2.2 * q * q * q + 1.2 * q * q; }
vec3 schale(vec2 p, float z) { float r = length(p), k = feder(reife(r)), w = (1.0 - k) * 1.7, c = cos(w), s = sin(w); p = mat2(c, s, -s, c) * p * max(k, 0.0); return vec3(p, z + dot(p, p) * 0.019 + (1.0 - k) * 1.4); }`;
const schaleZ = (r) => r * r * 0.019;

// ---- Grundbild: Nachthimmel mit einem Sektor je Zweig, Goldringen, Zweignamen; unten zwei Streifen für die drehenden Runenbänder
function grundbild() {
  const n = 1536, c = document.createElement('canvas'); c.width = n; c.height = n + 128; const g = c.getContext('2d'), m = n / 2, u = m / RAND, tau = Math.PI * 2;
  let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = g.createRadialGradient(m, m, 0, m, m, m); f.addColorStop(0, 'rgba(26,44,84,0.96)'); f.addColorStop(0.55, 'rgba(9,18,42,0.94)'); f.addColorStop(0.93, 'rgba(4,8,22,0.92)'); f.addColorStop(1, 'rgba(4,8,22,0)'); g.fillStyle = f; g.fillRect(0, 0, n, n);
  g.save(); g.beginPath(); g.arc(m, m, m * 0.985, 0, tau); g.clip();
  ZWEIGE.forEach((zw, i) => { const a = i * tau / Z - Math.PI / 2, x = m + Math.cos(a) * m * 0.62, y = m + Math.sin(a) * m * 0.62, q = g.createRadialGradient(x, y, 0, x, y, m * 0.56), h = hex(zw.farbe); q.addColorStop(0, h + '4a'); q.addColorStop(0.5, h + '1c'); q.addColorStop(1, h + '00'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
  for (let i = 0; i < 520; i++) { const a = z() * tau, r = Math.sqrt(z()) * m, k = z(); g.globalAlpha = 0.12 + 0.5 * k * k; g.fillStyle = k > 0.8 ? '#ffe6b0' : '#bcd8ff'; g.beginPath(); g.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, 0.7 + 1.7 * k * k * k, 0, tau); g.fill(); } g.globalAlpha = 1;
  // große Zeichen der Zweige, ganz zart
  ZWEIGE.forEach((zw, i) => { const a = i * tau / Z - Math.PI / 2; g.globalAlpha = 0.075; maleZeichen(g, zw.zeichen, m + Math.cos(a) * u * 4.4, m + Math.sin(a) * u * 4.4, u * 3.5, hex(zw.farbe)); g.globalAlpha = 1; });
  // Trennstrahlen zwischen den Zweigen
  for (let i = 0; i < Z; i++) { const a = (i + 0.5) * tau / Z - Math.PI / 2, q = g.createLinearGradient(m, m, m + Math.cos(a) * m, m + Math.sin(a) * m); q.addColorStop(0.1, 'rgba(240,205,140,0)'); q.addColorStop(0.5, 'rgba(240,205,140,0.26)'); q.addColorStop(1, 'rgba(240,205,140,0)'); g.strokeStyle = q; g.lineWidth = 2; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); g.stroke(); }
  // Ringe durch die Knotenreihen, mit Teilstrichen
  for (let r = 1; r <= 6; r++) { const q = RING(r) * u; g.strokeStyle = `rgba(150,190,235,${r % 2 ? 0.13 : 0.2})`; g.lineWidth = r % 2 ? 1.2 : 1.8; g.beginPath(); g.arc(m, m, q, 0, tau); g.stroke(); for (let i = 0; i < 60; i++) { const a = i / 60 * tau, l = i % 5 ? 4 : 9; g.beginPath(); g.moveTo(m + Math.cos(a) * (q - l), m + Math.sin(a) * (q - l)); g.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); g.stroke(); } }
  // Rand: Goldreif, Namen der Zweige im Bogen
  const gold = g.createLinearGradient(0, 0, n, n); for (const [t, q] of [[0, '#a0743c'], [0.3, '#ffe9a8'], [0.5, '#a87840'], [0.72, '#ffe6a0'], [1, '#9a7038']]) gold.addColorStop(t, q);
  g.strokeStyle = gold; g.lineWidth = 5; g.beginPath(); g.arc(m, m, m * 0.972, 0, tau); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(m, m, m * 0.957, 0, tau); g.stroke();
  g.font = `700 ${u * 0.46}px ${art.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  ZWEIGE.forEach((zw, i) => { const t = [...zw.name.toUpperCase()], a0 = i * tau / Z - Math.PI / 2, unten = Math.sin(a0) > 0.2, R = (RADIUS + 0.65) * u; let w = t.map(q => g.measureText(q).width + u * 0.05), l = w.reduce((a, b) => a + b, 0), x = -l / 2; g.save(); g.strokeStyle = 'rgba(6,12,30,0.96)'; g.lineWidth = u * 0.66; g.lineCap = 'round'; g.beginPath(); g.arc(m, m, R, a0 - l / 2 / R, a0 + l / 2 / R); g.stroke(); g.restore(); for (let k = 0; k < t.length; k++) { const a = a0 + (unten ? -1 : 1) * (x + w[k] / 2) / R; x += w[k]; g.save(); g.translate(m + Math.cos(a) * R, m + Math.sin(a) * R); g.rotate(a + (unten ? -Math.PI / 2 : Math.PI / 2)); g.shadowColor = hex(zw.farbe); g.shadowBlur = 14; g.fillStyle = '#fff3d6'; g.fillText(t[k], 0, 0); g.shadowBlur = 0; g.fillText(t[k], 0, 0); g.restore(); } });
  g.restore();
  // Streifen: Runenband und Zahnband
  g.save(); g.translate(0, n); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 24; i++) { const x = (i + 0.5) * 64, a = [[0, -20, 0, 20], [-10, -14, 10, 6], [10, -14, -10, 6], [0, -20, 12, -8], [0, 2, 12, 14], [-12, 16, 12, 16], [-12, -18, 12, -18]]; for (const [x0, y0, x1, y1] of a) if (z() > 0.48) { g.beginPath(); g.moveTo(x + x0, 32 + y0); g.lineTo(x + x1, 32 + y1); g.stroke(); } }
  for (let i = 0; i < 48; i++) { const x = (i + 0.5) * 32, h = i % 4 ? 12 : 26; g.fillRect(x - 2, 96 - h, 4, h * 2); if (!(i % 4)) { g.beginPath(); g.arc(x + 16, 96, 5, 0, tau); g.fill(); } } g.restore();
  return c;
}

// Farben sind als Bildschirmwerte gemischt: Bilder bleiben roh, erst am Ende geht es zurück in den linearen Raum
const textur = (c, mip = true) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t; };

// Scheibe und zwei drehende Bänder in einem Netz. aB: 0 Scheibe, 1 Runenband, 2 Zahnband
function scheibe() {
  const P = [], U = [], B = [], I = [], seg = 96, ring = 5;
  for (let j = 0; j <= ring; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, r = RAND * Math.sqrt(j / ring); P.push(Math.cos(a) * r, Math.sin(a) * r, 0); U.push(0.5 + Math.cos(a) * r / RAND * 0.5, 1 - (0.5 - Math.sin(a) * r / RAND * 0.5) * 1536 / 1664); B.push(0); }
  const flach = (n0, z) => { for (let j = 0; j < z; j++) for (let i = 0; i < seg; i++) { const a = n0 + j * (seg + 1) + i, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }; flach(0, ring);
  for (const [r0, r1, b, v0, v1] of [[RAND * 1.0, RAND * 1.075, 1, 128, 64], [RAND * 1.085, RAND * 1.125, 2, 64, 0]]) { const n0 = P.length / 3; for (const [r, v] of [[r0, v1], [r1, v0]]) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; P.push(Math.cos(a) * r, Math.sin(a) * r, 0); U.push(i / seg, v / 1664); B.push(b); } flach(n0, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); return g;
}

// Medaillon: Rückseite, Fase, Reif, Kehle, gewölbter Stein. aR: Abstand vom Mittelpunkt 0..1
function medaillon(seg = 24) {
  const q = [[1.0, -0.22], [1.0, 0.0], [0.95, 0.09], [0.79, 0.11], [0.74, 0.03], [0.66, 0.075], [0.4, 0.14], [0, 0.165]], P = [], R = [], NN = [], I = [];
  q.forEach(([r, z], j) => { const a = q[Math.max(0, j - 1)], b = q[Math.min(q.length - 1, j + 1)], nx = b[1] - a[1], nz = a[0] - b[0], l = Math.hypot(nx, nz) || 1; for (let i = 0; i <= seg; i++) { const w = i / seg * Math.PI * 2; P.push(Math.cos(w) * r, Math.sin(w) * r, z); R.push(r); NN.push(Math.cos(w) * nx / l, Math.sin(w) * nx / l, nz / l); } });
  for (let j = 0; j < q.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); return g;
}
const inst = (g, name, a, k, dyn) => { const q = new THREE.InstancedBufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), k); if (dyn) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, q); return q; };

export class Skilltree {
  // spiel: { baum(), frei(), xp(), lerne(knoten), rig, vr() }
  constructor(scene, spiel) { this.scene = scene; this.s = spiel; this.open = false; this.auf = 0; this.hover = -1; this.da = false; this.zeit = 0; this.blitz = new Float32Array(N + 1); this.schwebe = new Float32Array(N + 1); this.kante = new Float32Array(KANTEN.length); this.hit = null; }

  baue() {
    if (this.da) return; this.da = true;
    const G = this.G = new THREE.Group(); G.name = 'Skilltree'; G.visible = false; this.scene.add(G);
    const U = this.U = { uAuf: { value: 0 }, uT: { value: 0 }, uWelle: { value: new THREE.Vector4(0, 0, 99, 0) }, uFarbe: { value: new THREE.Color(0xffffff) }, uZeig: { value: new THREE.Vector3(99, 99, 0) } };
    this.bogen = zeichenbogen(128); { const c = document.createElement('canvas'); c.width = this.bogen.width; c.height = this.bogen.height + 128; c.getContext('2d').drawImage(this.bogen, 0, 0); this.bogen = c; } this.zellY = ZEILEN;   // letzte Reihe: Stufe in der Mitte
    this.tZeichen = textur(this.bogen); this.tGrund = textur(grundbild());
    const netz = (geo, mat, o) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 2150 + o; m.frustumCulled = false; m.raycast = () => {}; m.onBeforeRender = vor; m.onAfterRender = nach; G.add(m); return m; };
    // 1 Scheibe
    netz(scheibe(), new THREE.ShaderMaterial({ name: 'Skilltree Himmel', uniforms: { ...U, map: { value: this.tGrund } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
      vertexShader: `attribute float aB; varying vec2 vU, vP; varying float vB; ${FALTEN} void main() { vU = uv; vB = aB; vec2 p = position.xy; float w = aB < 0.5 ? 0.0 : aB < 1.5 ? uT * 0.05 : -uT * 0.08, c = cos(w), s = sin(w); p = mat2(c, s, -s, c) * p; vP = p; float k = smoothstep(0.0, 0.75, uAuf); vec3 q = vec3(p * k, dot(p, p) * 0.019 * k - 0.30 + (aB > 0.5 ? 0.12 : 0.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
      fragmentShader: `uniform sampler2D map; uniform float uT, uAuf; uniform vec4 uWelle; uniform vec3 uFarbe, uZeig; varying vec2 vU, vP; varying float vB;
void main() { vec4 t = texture2D(map, vU); float d = distance(vP, uWelle.xy), z = uWelle.z, w = exp(-pow((d - z * 7.0) / 0.34, 2.0)) * smoothstep(1.3, 0.0, z);
  if (vB > 0.5) { vec3 c = mix(vec3(1.0, 0.78, 0.40), vec3(0.45, 0.85, 1.0), vB - 1.0); gl_FragColor = vec4(c * (0.75 + 0.35 * sin(vP.x * 1.3 + uT)) + uFarbe * w, t.a * 0.85 * uAuf); }
  else { float r = length(vP) / ${RAND.toFixed(3)}; vec3 c = t.rgb; float funkel = step(0.42, t.b) * (0.25 * sin(uT * 2.2 + vP.x * 9.0 + vP.y * 13.0)); c *= 1.0 + funkel; float puls = exp(-pow((r - fract(uT * 0.16) * 1.25) / 0.035, 2.0)) * 0.10 * (1.0 - r); c += vec3(0.4, 0.7, 1.0) * puls + uFarbe * w * 0.9; c += vec3(0.35, 0.55, 0.9) * 0.22 * exp(-dot(vP - uZeig.xy, vP - uZeig.xy) * 1.6) * uZeig.z; gl_FragColor = vec4(c, t.a * uAuf); }
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));
  #include <colorspace_fragment>
}` }), 0);
    // 2 Verbindungen
    { const seg = 12, P = [], A = [], C = [], I = [], c1 = new THREE.Color(), c2 = new THREE.Color(); this.kS = new Float32Array(KANTEN.length * (seg + 1) * 2);
      KANTEN.forEach(([a, b], e) => { const ax = a?.x || 0, ay = a?.y || 0, dx = b.x - ax, dy = b.y - ay, l = Math.hypot(dx, dy), ra = Math.hypot(ax, ay), rb = Math.hypot(b.x, b.y), bieg = a ? (ax * b.y - ay * b.x > 0 ? 1 : -1) * Math.min(0.22, 0.10 * l) * (Math.abs(ra - rb) < 0.5 ? 2 : 1) : 0; c1.set(ZWEIGE[(a || b).zweig].farbe); c2.set(ZWEIGE[b.zweig].farbe); const n0 = P.length / 3;
        for (let i = 0; i <= seg; i++) { const t = i / seg, q = 4 * t * (1 - t) * bieg, x = ax + dx * t - dy / l * q, y = ay + dy * t + dx / l * q, sx = dx / l - dy / l * 4 * (1 - 2 * t) * bieg / l, sy = dy / l + dx / l * 4 * (1 - 2 * t) * bieg / l, m = Math.hypot(sx, sy); for (const v of [-1, 1]) { P.push(x - sy / m * v * 0.17, y + sx / m * v * 0.17, 0); A.push(t * l, v, ra + (rb - ra) * t); C.push(c1.r + (c2.r - c1.r) * t, c1.g + (c2.g - c1.g) * t, c1.b + (c2.b - c1.b) * t); } if (i < seg) { const k = n0 + i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aS', this.kA = new THREE.BufferAttribute(this.kS, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); this.kSeg = seg;
      netz(g, new THREE.ShaderMaterial({ name: 'Skilltree Wege', uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
        vertexShader: `attribute vec3 aL, aC; attribute float aS; varying vec3 vL, vC; varying float vS; ${FALTEN} void main() { vL = aL; vC = aC; vS = aS; vec3 q = schale(position.xy, -0.10); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
        fragmentShader: `uniform float uT, uAuf; uniform vec4 uWelle; varying vec3 vL, vC; varying float vS; void main() { float v = abs(vL.y), kern = smoothstep(0.30, 0.06, v), hof = exp(-v * v * 5.5) * (1.0 - v), an = smoothstep(1.0, 2.0, vS), bereit = clamp(vS, 0.0, 1.0);
  float strich = smoothstep(0.42, 0.5, abs(fract(vL.x * 4.0 - uT * 0.35) - 0.5)), fluss = pow(0.5 + 0.5 * sin(vL.z * 5.2 - uT * 3.4), 6.0); vec3 aus = (vec3(0.34, 0.46, 0.68) + vC * 0.25) * kern * 0.55, frei = vC * (kern * (0.25 + 0.75 * strich) * 0.75 + hof * 0.10), voll = mix(vC, vec3(1.0), 0.35 * kern) * (kern * (0.75 + 0.9 * fluss) + hof * (0.42 + 0.55 * fluss));
  vec3 c = mix(mix(aus, frei, bereit), voll, an); gl_FragColor = vec4(c * smoothstep(0.5, 1.0, uAuf), 1.0);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));
  #include <colorspace_fragment>
}` }), 1); }
    // Knoten: feste Daten; die Mitte ist der letzte
    const ort = [], zeig = [], far = []; for (const k of KNOTEN) { ort.push(k.x, k.y, GROESSE[k.art], ECKEN[k.art]); zeig.push(ZEICHEN.indexOf(k.zeichen), k.max, k.zweig, k.art === 'krone' ? 2 : k.art === 'klein' ? 0 : 1); const c = new THREE.Color(ZWEIGE[k.zweig].farbe); far.push(c.r, c.g, c.b); }
    ort.push(0, 0, 0.62, 0); zeig.push(SPALTEN * this.zellY, 0, 9, 3); far.push(1, 0.72, 0.28); this.stand_ = new Float32Array((N + 1) * 4); const FUNKEN = 44;
    // 3 Schein und Funken hinter den Medaillons
    { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = ort.slice(), f = far.slice(), z = zeig.slice(); for (let i = 0; i < FUNKEN; i++) { o.push(0, 0, 0.10 + 0.10 * ((i * 0.37) % 1), -1 - i); f.push(1, 0.9, 0.6); z.push(0, 0, 0, 0); } const st = this.standH = new Float32Array((N + 1 + FUNKEN) * 4); inst(g, 'aO', o, 4); inst(g, 'aC', f, 3); inst(g, 'aZ', z, 4); this.hA = inst(g, 'aS', st, 4, true); g.instanceCount = N + 1 + FUNKEN;
      this.hof = netz(g, new THREE.ShaderMaterial({ name: 'Skilltree Schein', uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
        vertexShader: `attribute vec4 aO, aZ, aS; attribute vec3 aC; uniform vec4 uWelle; uniform vec3 uFarbe; varying vec2 vU; varying vec3 vC; varying vec4 vS; varying float vA; ${FALTEN}
void main() { vU = position.xy; vC = aC; vS = aS; vA = aZ.w; vec2 p = aO.xy; float s = aO.z * (2.5 + aS.z * 0.6 + aS.w * 2.2), z = -0.05;
  if (aO.w < -0.5) { float i = -aO.w, t = uWelle.z, a = i * 2.39996, w = 0.8 + 1.9 * fract(i * 0.618), k = 1.0 - exp(-t * 3.2); p = uWelle.xy + vec2(cos(a), sin(a)) * w * k; z = 0.3 + k * 1.2 * fract(i * 0.37) - t * 0.5; s = aO.z * smoothstep(1.4, 0.2, t) * step(0.001, t); vC = mix(uFarbe, vec3(1.0, 0.95, 0.8), fract(i * 0.71)); vS = vec4(1.0, 0.0, 0.0, 0.0); vA = -1.0; }
  vec3 q = schale(p, z); q.xy += position.xy * s * clamp(uAuf * 2.0 - 0.8, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
        fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vC; varying vec4 vS; varying float vA; void main() { float r = length(vU); if (r > 1.0) discard; float w = atan(vU.y, vU.x), h = 1.0 - r, hof = h * h; if (vA < -0.5) { gl_FragColor = vec4(vC * (hof * h * 2.2 + smoothstep(0.25, 0.0, r)), 1.0); }
  else { float an = step(0.001, vS.x), puls = 0.5 + 0.5 * sin(uT * 3.0), k = an * (0.55 + 0.35 * vS.x) + (1.0 - an) * vS.y * (0.20 + 0.28 * puls) + vS.z * 0.55 + vS.w * 1.6; float strahl = vA > 1.5 ? pow(0.5 + 0.5 * cos(w * 6.0 + uT * 0.5), 5.0) * smoothstep(1.0, 0.35, r) * (0.25 + 0.75 * an) : vA > 0.5 ? pow(0.5 + 0.5 * cos(w * 4.0 - uT * 0.35), 9.0) * smoothstep(0.95, 0.35, r) * 0.6 * an : 0.0; gl_FragColor = vec4(vC * (hof * k * 1.25 + strahl * (0.25 + 0.6 * an) * (0.4 + k)), 1.0); }
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));
  #include <colorspace_fragment>
}` }), 2); }
    // 4 Medaillons
    { const g = medaillon(); inst(g, 'aO', ort, 4); inst(g, 'aC', far, 3); inst(g, 'aZ', zeig, 4); this.mA = inst(g, 'aS', this.stand_, 4, true); g.instanceCount = N + 1;
      netz(g, new THREE.ShaderMaterial({ name: 'Skilltree Medaillon', uniforms: { ...U, map: { value: this.tZeichen } }, transparent: true, depthWrite: true, fog: false, toneMapped: false,
        vertexShader: `attribute float aR; attribute vec4 aO, aZ, aS; attribute vec3 aC; varying vec3 vN, vV, vC; varying vec4 vS, vZ; varying vec3 vQ; ${FALTEN}
void main() { vec3 p = position; float w = atan(p.y, p.x), n = aO.w; if (n > 0.5) { float t = 6.2831853 / n, a = mod(w + (n < 5.0 ? t * 0.5 : 0.0) , t) - t * 0.5; p.xy *= mix(1.0, cos(t * 0.5) / cos(a) * (n < 5.0 ? 1.30 : 1.07), smoothstep(0.3, 0.8, aR)); }
  vQ = vec3(position.xy, aR); vC = aC; vS = aS; vZ = aZ; float s = aO.z * (1.0 + 0.20 * aS.z + 0.35 * aS.w), auf = clamp(uAuf * 2.0 - 0.7, 0.0, 1.0); vec3 q = schale(aO.xy, 0.10 + 0.22 * aS.z + 0.035 * sin(uT * 1.3 + aO.x * 2.0 + aO.y)); q += p * vec3(s, s, s * 1.15) * auf; vec4 m = modelViewMatrix * vec4(q, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `uniform sampler2D map; uniform float uT, uAuf; varying vec3 vN, vV, vC; varying vec4 vS, vZ; varying vec3 vQ;
void main() { vec3 n = normalize(vN), v = normalize(vV), l = normalize(vec3(-0.45, 0.75, 0.6)), h = normalize(l + v); float r = vQ.z, d = max(0.0, dot(n, l)), sp = pow(max(0.0, dot(n, h)), 38.0), fr = pow(1.0 - max(0.0, dot(n, v)), 3.0), an = step(0.001, vS.x), be = vS.y, mitte = step(2.5, vZ.w);
  float lebt = max(max(an, be * 0.8), mitte), w = atan(vQ.x, vQ.y) / 6.2831853; if (w < 0.0) w += 1.0; vec3 c;
  if (r > 0.735) { vec3 metall = mix(vec3(0.32, 0.38, 0.52), vZ.w > 1.5 ? vec3(1.0, 0.76, 0.36) : vZ.w > 0.5 ? vec3(0.95, 0.72, 0.40) : vec3(0.74, 0.62, 0.46), 0.25 + 0.75 * lebt); c = metall * (0.22 + 0.85 * d) + metall * sp * 1.5 + vec3(0.30, 0.42, 0.7) * fr * 0.5;
    float band = smoothstep(0.79, 0.81, r) * smoothstep(0.955, 0.935, r), voll, fuge = 1.0; if (vZ.y > 0.5) { float s = w * vZ.y, f = fract(s); voll = step(floor(s) + 0.5, vS.x * vZ.y); fuge = vZ.y > 1.5 ? smoothstep(0.0, 0.03 * vZ.y, min(f, 1.0 - f)) : 1.0; } else voll = step(w, vS.x); vec3 rinne = vec3(0.02, 0.03, 0.07), licht = mix(vC, vec3(1.0), 0.28) * (1.05 + 0.25 * sin(uT * 2.0 + w * 12.0)); c = mix(c, mix(rinne, licht, voll), band * fuge); }
  else { vec3 tief = vC * 0.10 + vec3(0.02, 0.03, 0.07), stein = mix(tief, vC * (0.30 + 0.32 * (1.0 - r)), an); stein = mix(stein, vec3(0.05, 0.08, 0.17), mitte); c = stein * (0.55 + 0.7 * d) + (vec3(0.5) + vC * 0.5) * sp * (0.35 + 0.6 * lebt) + vC * fr * (0.25 + 0.4 * lebt) * (1.0 - mitte * 0.7); c += vC * (vS.z * 0.16 + 0.06);
    vec2 u = vQ.xy * 0.5 / 0.70 + 0.5; float zl = vZ.x, sx = mod(zl, ${SPALTEN}.0), sy = floor(zl / ${SPALTEN}.0 + 0.001); if (mitte > 0.5) { u = vQ.xy * 0.5 / 0.735 + 0.5; }
    vec2 k = clamp(u, 0.01, 0.99); float maske = texture2D(map, vec2((sx + k.x) / ${SPALTEN}.0, 1.0 - (sy + 1.0 - k.y) / ${ZEILEN + 1}.0)).a * step(max(abs(u.x - 0.5), abs(u.y - 0.5)), 0.5); vec3 zf = mix(mix(mix(vec3(0.58, 0.66, 0.80), vC, 0.30), mix(vC, vec3(1.0), 0.35), be), mix(vec3(1.0, 0.985, 0.94), vec3(1.0, 0.86, 0.52), mitte), max(an, mitte)); zf += vS.z * 0.25; c = mix(c, zf, maske * mix(0.80, 1.0, lebt)); }
  c += (vec3(1.0, 0.95, 0.85) * 0.9 + vC) * vS.w * 0.55; gl_FragColor = vec4(c, clamp(uAuf * 3.0 - 1.2, 0.0, 1.0));
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));
  #include <colorspace_fragment>
}` }), 3); }
    // 5 Tafel mit Beschreibung
    this.tafel = new CanvasPanel(1024, 330, 10.4, { onTop: true }); const t = this.tafel.mesh; t.material.depthTest = true; t.renderOrder = 2154; t.raycast = () => {}; t.onBeforeRender = vor; t.onAfterRender = nach; G.add(t); G.scale.setScalar(MASS);
    this.aktuell(true); this.schild();
  }

  // ---- Stand der Punkte in die Puffer
  aktuell(sofort) {
    if (!this.da) return; const b = this.s.baum(), frei = this.s.frei(), S = this.stand_, st = stand(this.s.xp());
    KNOTEN.forEach((k, i) => { S[i * 4] = (b[k.id] || 0) / k.max; S[i * 4 + 1] = kannLernen(b, k, frei) ? 1 : erreichbar(b, k) ? 0.35 : 0; }); S[N * 4] = st.hat / st.braucht; S[N * 4 + 1] = 1;
    this.kZiel = KANTEN.map(([a, k]) => (!a || b[a.id]) ? b[k.id] ? 2 : 1 : 0); if (sofort) { this.kZiel.forEach((z, i) => { this.kante[i] = z; }); this.kDirty = true; }
    if (this.mitteStufe !== st.stufe + '|' + frei) { this.mitteStufe = st.stufe + '|' + frei; const g = this.bogen.getContext('2d'), y = this.zellY * 128; g.clearRect(0, y, 128, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${st.stufe > 9 ? 62 : 74}px ${art.serif}`; g.fillText(st.stufe, 64, y + 58); g.font = `700 19px ${art.body}`; g.fillText('STUFE', 64, y + 105); this.tZeichen.needsUpdate = true; }
  }
  // Tafel: Beschreibung des gezeigten Knotens oder Überblick
  schild() {
    if (!this.da) return; const b = this.s.baum(), frei = this.s.frei(), k = KNOTEN[this.hover], st = stand(this.s.xp()), vr = this.s.vr(), sig = `${this.hover}|${frei}|${this.s.xp()}|${k ? b[k.id] || 0 : ''}|${vr}`; if (sig === this.sig) return; this.sig = sig;
    this.tafel.draw((g, W, H) => {
      const f = k ? hex(ZWEIGE[k.zweig].farbe) : '#ffd98a'; art.plate(g, 5, 5, W - 10, H - 10, 34, 'rgba(7,13,32,0.93)', '#b98f55', 4); art.plate(g, 15, 15, W - 30, H - 30, 27, '', f + '88', 2);
      { const q = g.createRadialGradient(120, H / 2, 0, 120, H / 2, 330); q.addColorStop(0, f + '40'); q.addColorStop(1, f + '00'); g.save(); art.plate(g, 15, 15, W - 30, H - 30, 27, q); g.restore(); }
      if (!k) {
        maleZeichen(g, 'stern', 105, H / 2 - 4, 118, '#ffe2a0'); art.label(g, `Stufe ${st.stufe}`, 210, 66, 50, '#ffe5ae', 'left', 420, true, true); art.label(g, frei === 1 ? '1 Punkt frei' : `${frei} Punkte frei`, W - 48, 66, 34, frei ? '#8dffb0' : '#aebfd2', 'right', 330);
        g.fillStyle = '#050b1c'; g.beginPath(); g.roundRect(210, 112, W - 258, 30, 15); g.fill(); g.strokeStyle = '#8f7043'; g.lineWidth = 2; g.stroke(); const w = (W - 264) * Math.min(1, st.hat / st.braucht); if (w > 8) { const q = g.createLinearGradient(210, 0, W, 0); q.addColorStop(0, '#c9822a'); q.addColorStop(1, '#ffe9a0'); g.fillStyle = q; g.beginPath(); g.roundRect(213, 115, w, 24, 12); g.fill(); }
        art.label(g, `${st.hat} von ${st.braucht} Erfahrung bis Stufe ${st.stufe + 1}`, 210, 178, 27, '#d6e5f1', 'left', W - 258, false);
        art.label(g, this.s.imRun() ? vr ? 'Mit dem Stab zeigen, mit dem rechten Abzug lernen' : 'Mit der Maus zeigen, mit einem Klick lernen' : 'Im Abenteuer bekommst du für jede Stufe einen Punkt', 210, 224, 27, '#ffe2a0', 'left', W - 258, false); art.label(g, 'Die Erfahrung teilt sich die Gruppe, den Baum baut jeder selbst', 210, 268, 27, '#aebfd2', 'left', W - 258, false); return;
      }
      const n = b[k.id] || 0, voll = n >= k.max, da = erreichbar(b, k);
      g.save(); g.fillStyle = f + '30'; g.strokeStyle = f; g.lineWidth = 4; g.beginPath(); g.arc(108, H / 2, 74, 0, 7); g.fill(); g.stroke(); g.restore(); maleZeichen(g, k.zeichen, 108, H / 2, 96, '#fff6e0');
      art.label(g, k.name, 212, 64, 48, '#ffe5ae', 'left', W - 470, true, true); art.label(g, { gross: 'Kernfähigkeit', krone: 'Meisterschaft', bruecke: `${ZWEIGE[k.zweig].name} und ${ZWEIGE[(k.zweig + 1) % Z].name}` }[k.art] || ZWEIGE[k.zweig].name, W - 46, 48, 25, f, 'right', 250);
      for (let i = 0; i < k.max; i++) { const x = W - 56 - (k.max - 1 - i) * 32, y = 88; g.fillStyle = i < n ? f : '#0b1530'; g.strokeStyle = i < n ? '#fff3d6' : '#6f86a4'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 11, y); g.lineTo(x, y + 12); g.lineTo(x - 11, y); g.closePath(); g.fill(); g.stroke(); }
      if (n) { art.label(g, 'Jetzt', 212, 134, 25, '#9fb4c9', 'left', 90); art.label(g, k.sagt(n), 300, 134, 31, '#ffffff', 'left', W - 345, false); }
      if (!voll) { const y = n ? 184 : 150; if (n) art.label(g, 'Danach', 212, y, 25, '#9fb4c9', 'left', 90); art.label(g, k.sagt(n + 1), n ? 300 : 212, y, n ? 31 : 33, '#9dffba', 'left', W - (n ? 345 : 257), false); }
      const t = voll ? ['Voll ausgebaut', '#ffd98a'] : !da ? [`Lerne zuerst: ${k.nach.map(v => NACH_ID[v].name).slice(0, 2).join(' oder ')}${k.nach.length > 2 ? ' …' : ''}`, '#ffab8a'] : frei > 0 ? [vr ? 'Rechter Abzug: lernen (1 Punkt)' : 'Klick: lernen (1 Punkt)', '#8dffb0'] : [this.s.imRun() ? 'Kein Punkt frei, sammle mehr Erfahrung' : 'Punkte bekommst du im Abenteuer', '#aebfd2'];
      art.rule(g, 212, 226, W - 262); art.label(g, t[0], 212, 268, 30, t[1], 'left', W - 262);
    });
  }

  zeige() { this.baue(); if (this.open) return; this.open = true; this.G.visible = true; this.neu = true; this.hover = -1; this.sig = ''; this.aktuell(true); this.schild(); sfx('portalfunke'); }
  verberge(sofort) { this.open = false; this.hover = -1; this.hit = null; if (sofort && this.da) { this.auf = 0; this.G.visible = false; } }

  // Strahl auf die Schale: Punkt in Baumkoordinaten oder null
  treffe(o, d) {
    if (!this.open || this.auf < 0.6) return null; const G = this.G; G.updateMatrixWorld(); const inv = INV.copy(G.matrixWorld).invert(), a = O.copy(o).applyMatrix4(inv), b = D.copy(d).transformDirection(inv); if (b.z > -0.05) return null; let z = 0.2, p = null; for (let i = 0; i < 4; i++) { const t = (z - a.z) / b.z; if (t < TIEF) return null; p = { x: a.x + b.x * t, y: a.y + b.y * t }; z = 0.2 + schaleZ(Math.min(RAND, Math.hypot(p.x, p.y))); } return Math.hypot(p.x, p.y) < RAND ? { ...p, z } : null;
  }
  zeig(o, d) {
    const p = this.hit = this.treffe(o, d); let best = -1, bd = 9; if (p) KNOTEN.forEach((k, i) => { const q = Math.hypot(k.x - p.x, k.y - p.y) - GROESSE[k.art]; if (q < 0.16 && q < bd) { bd = q; best = i; } });
    if (best !== this.hover) { this.hover = best; this.schild(); if (best >= 0) { this.s.rig.pulse('right', 0.15, 18); sfx('click'); } } if (!p) return null; return this.G.localToWorld(V(p.x, p.y, p.z + 0.02));
  }
  // Abzug: true, wenn der Baum ihn verbraucht (nur solange man auf ihn zeigt)
  klick() {
    if (!this.open || !this.hit) return false; const k = KNOTEN[this.hover]; if (!k) return true; const frei = this.s.frei(), b = this.s.baum();
    if (!kannLernen(b, k, frei) || !this.s.lerne(k)) { sfx('locked'); this.s.rig.pulse('right', 0.3, 60); return true; }
    this.blitz[k.nr] = 1; this.U.uWelle.value.set(k.x, k.y, 0.001, 0); this.U.uFarbe.value.set(ZWEIGE[k.zweig].farbe); const kn = b[k.id] >= k.max; sfx(k.art === 'krone' ? 'sonnenwach' : 'runenschlag'); this.s.rig.pulse('right', kn ? 1 : 0.7, k.art === 'krone' ? 260 : 110); this.s.rig.pulse('left', 0.6, 140); this.aktuell(); this.sig = ''; this.schild(); return true;
  }

  // ziel: { p, q } Lage der Mitte des Baums (Welt)
  update(dt, ziel) {
    if (!this.da || !this.G.visible) return; const G = this.G; this.zeit += dt; this.auf = Math.max(0, Math.min(1, this.auf + (this.open ? dt / 0.85 : -dt / 0.28))); if (!this.open && this.auf <= 0) { G.visible = false; return; }
    if (ziel) { if (this.neu) { G.position.copy(ziel.p); G.quaternion.copy(ziel.q); this.neu = false; } else { const d = G.position.distanceTo(ziel.p), k = 1 - Math.exp(-dt * (d > 0.9 ? 30 : 2.2 + 26 * Math.min(0.3, Math.max(0, d - 0.025)))); G.position.lerp(ziel.p, k); G.quaternion.slerp(ziel.q, 1 - Math.exp(-dt * 5)); } }
    const U = this.U, S = this.stand_, e = (a, b, k) => a + (b - a) * Math.min(1, dt * k); U.uAuf.value = this.auf; U.uT.value = this.zeit; if (U.uWelle.value.z < 5) U.uWelle.value.z += dt; const h = this.hit; U.uZeig.value.set(h?.x ?? U.uZeig.value.x, h?.y ?? U.uZeig.value.y, e(U.uZeig.value.z, h ? 1 : 0, 10));
    for (let i = 0; i <= N; i++) { this.schwebe[i] = e(this.schwebe[i], i === this.hover ? 1 : 0, 14); this.blitz[i] = Math.max(0, this.blitz[i] - dt * 1.9); S[i * 4 + 2] = this.schwebe[i]; S[i * 4 + 3] = this.blitz[i] * this.blitz[i]; } this.mA.needsUpdate = true; this.standH.set(S); this.hA.needsUpdate = true;
    let neu = this.kDirty; KANTEN.forEach((q, i) => { const z = this.kZiel[i], a = this.kante[i]; if (Math.abs(z - a) > 0.004) { this.kante[i] = e(a, z, 3.5); neu = true; } }); if (neu) { this.kDirty = false; const n = (this.kSeg + 1) * 2; for (let i = 0; i < this.kante.length; i++) this.kS.fill(this.kante[i], i * n, i * n + n); this.kA.needsUpdate = true; }
    const t = this.tafel.mesh, a = Math.max(0, Math.min(1, this.auf * 3 - 2)); t.position.set(0, -RAND - 1.45, 1.7); t.rotation.x = -0.30; t.scale.set(1, Math.max(0.01, a), 1); t.material.opacity = a; t.visible = a > 0.01;
  }
}
const INV = new THREE.Matrix4(), O = V(), D = V(), TIEF = -0.65 / MASS;   // der Stab darf durch den Baum stechen: dann zählt die Stelle, an der er ihn durchstößt
export const BAUMMASS = { radius: RAND * MASS, unten: (RAND + 3.1) * MASS };
