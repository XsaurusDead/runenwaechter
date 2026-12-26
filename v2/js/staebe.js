// Zauberstäbe (assets/zauberstaebe): je Stab ein Modell mit Skelett und vier Bewegungen (Idle, Zeichnen, Ladung, Wirken). Alle teilen sich ein
// Farb- und ein Reliefbild. Geladen wird nur der angelegte Stab; bis er da ist oder wenn er fehlt, bleibt das bisherige Modell aus dem Kit.
// Zustand: 0 Ruhe · 1 Rune wird gezeichnet · 2 eingerastet. wirken() löst den Ausschlag, die Lichtwelle und den Funkenstoß an der Spitze aus.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { instantiate, lib, loadKit } from './assets.js';
import { lader } from './lader.js';

let LEICHT = false; export const stabLeicht = (l) => { LEICHT = l; }, istLeicht = () => LEICHT;
const ORT = 'assets/zauberstaebe/', bilder = new THREE.TextureLoader(), modelle = new Map();
export const ZEIT = { value: 0 };   // Uhr aller Leuchtstoffe (auch für beute.js und haende.js)
let stoffe = null, funkenbild = null;
const bild = (n, farbe) => bilder.loadAsync(ORT + n + (LEICHT ? '_mobil' : '') + '.webp').then(t => { t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = LEICHT ? 4 : 8; t.userData.shared = true; return t; });
export const ladeStoffe = () => stoffe ||= Promise.all([bild('Farbe', true), bild('Relief', false).catch(e => { if (LEICHT) return null; throw e; })]).catch(e => { stoffe = null; throw e; });
export const ladeFunken = () => funkenbild ||= bilder.loadAsync('assets/zauberwerk_funken.webp').then(t => { t.colorSpace = THREE.NoColorSpace; t.userData.shared = true; return t; }).catch(() => null);
const ladeModell = (n) => { if (!modelle.has(n)) modelle.set(n, lader.loadAsync(`${ORT}${n}${LEICHT ? '_mobil' : ''}.glb`).catch(e => { modelle.delete(n); throw e; })); return modelle.get(n); };

// Kachelbares Rauschen für Flammen, Wasser- und Lichtbänder
let RAUSCH = null;
export function rauschen() {
  if (RAUSCH) return RAUSCH; const N = 64, d = new Uint8Array(N * N * 4), g = (s, f) => { const r = []; let q = s; for (let i = 0; i < f * f; i++) { q = (q * 16807) % 2147483647; r.push(q / 2147483647); } return (x, y) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), k = (m, n) => r[(m % f) + (n % f) * f]; return (k(i, j) * (1 - a) + k(i + 1, j) * a) * (1 - b) + (k(i, j + 1) * (1 - a) + k(i + 1, j + 1) * a) * b; }; };
  const L = [[4, 8, 16], [8, 16, 32]].map((q, c) => q.map((f, i) => g(17 + c * 91 + i * 7, f)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = L.map(q => q.reduce((s, f, i) => s + f(x / N, y / N) * [.55, .3, .15][i], 0)); d.set([w[0] * 255, w[1] * 255, 0, 255], (y * N + x) * 4); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.shared = true; return RAUSCH = t;
}

// Umgebung für den Glanz: Himmel, Horizontstreifen und zwei Lichter, damit Gold und Steine blitzen, wenn sich der Stab bewegt
const UMWELT = `float umwelt(vec3 r){ float h = 0.10 + smoothstep(-0.30, 0.06, r.y) * 0.30 + smoothstep(0.30, 0.95, r.y) * 0.30; h += smoothstep(0.10, 0.20, r.y) * smoothstep(0.58, 0.34, r.y) * 0.95; h -= smoothstep(0.03, -0.05, r.y) * smoothstep(-0.34, -0.12, r.y) * 0.22; h += 0.22 * smoothstep(0.55, 0.75, sin(atan(r.z, r.x) * 3.0)) * smoothstep(-0.1, 0.2, r.y) * smoothstep(0.8, 0.4, r.y);
  return max(0.03, h) + 2.6 * pow(max(0.0, dot(r, vec3(0.50, 0.62, 0.604))), 54.0) + 1.4 * pow(max(0.0, dot(r, vec3(-0.75, 0.35, -0.561))), 26.0); }\n`;
// Fläche und Leuchtendes in einem Netz. Deckung der Eckfarbe: 1 … 0.5 = matt … Metall, 0.25 = leuchtet
export function flaeche(map, normalMap, u) {
  const m = new THREE.MeshLambertMaterial({ map, normalMap, vertexColors: true, name: 'Stab', side: THREE.DoubleSide });   // beidseitig: durch Öffnungen sieht man die dunkle Innenseite, nicht hindurch
  if (normalMap) m.normalScale.set(0.9, -0.9);   // glTF-Bild: Grün zeigt nach oben, v nach unten
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHoch;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHoch = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vHoch; uniform float zeit, uLade, uStoss, uMisch, uWelle; uniform vec3 uFarbe, uGrund;\n${UMWELT}`).replace('#include <opaque_fragment>', `
      { float a = vColor.a, leu = step(a, 0.36), gla = (1.0 - leu) * clamp((1.0 - a) * 2.0, 0.0, 1.0); vec3 V = normalize(vViewPosition), alb = diffuseColor.rgb, R = inverseTransformDirection(reflect(-V, normal), viewMatrix); float nv = clamp(dot(normal, V), 0.0, 1.0), fr = pow(1.0 - nv, 3.0), env = umwelt(R);
        float licht = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.30, 0.45, 0.25)) / max(0.04, dot(alb, vec3(0.30, 0.45, 0.25))), 0.10, 1.5);
        vec3 zf = mix(uGrund, uFarbe, uMisch); float nah = smoothstep(0.5, 2.35, vHoch), glut = nah * nah * (0.06 + 0.40 * uLade + 1.2 * uStoss);
        float met = smoothstep(0.55, 0.95, gla); vec3 spi = mix(vec3(env * (0.05 + 0.5 * fr)) * gla * 1.6, alb * env * 1.45 + vec3(0.42, 0.40, 0.36) * max(0.0, env - 1.05) * 0.55, met) * (0.16 + 0.84 * licht);
        vec3 fl = outgoingLight * (1.0 - 0.45 * met) + alb * 0.10 + spi + (alb + 0.12 * gla) * zf * glut * (0.5 + 0.8 * fr);
        // Energie läuft vom Griff zur Spitze
        float w1 = pow(0.5 + 0.5 * sin(vHoch * 4.6 - zeit * (2.4 + 9.0 * uLade)), 5.0), front = smoothstep(uWelle - 0.75, uWelle, vHoch) * smoothstep(uWelle + 0.18, uWelle, vHoch);
        float e = 0.62 + 0.12 * sin(zeit * 1.7 + vHoch * 2.0) + w1 * (0.16 + 0.70 * uLade) + front * 1.3 + 0.34 * uLade + 1.4 * uStoss; float lu = dot(alb, vec3(0.30, 0.45, 0.25));
        alb = max(vec3(0.0), mix(vec3(lu), alb, 1.0 + 0.45 * leu)); vec3 kern = mix(alb, zf * (0.10 + 1.15 * lu) + lu * lu * 0.22, uMisch * 0.72); float nah4 = nah * nah * nah * nah; vec3 le = kern * (e + env * env * 0.30) + vec3(0.17) * max(0.0, env - 1.5) * (1.0 - 0.5 * uLade) + zf * (0.10 * nah4 + fr * (0.34 + 0.4 * uLade) + (uLade * 0.42 + uStoss * 0.8) * nah4 * (0.35 + 0.65 * nv));
        outgoingLight = mix(fl, le, leu) * (gl_FrontFacing ? 1.0 : mix(mix(0.66, 0.36, gla), 0.6, leu)); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'stab'; return m;
}
// Durchsichtiges Licht: uv.x = 2 * Art + Laufweg, uv.y = quer; Arten: 0 Flamme, 1 Band, 2 Blitz, 3 Scheibe, 4 Faden
export function licht(u) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, name: 'Stablicht' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { rausch: { value: rauschen() } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLU; varying float vHoch, vNr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLU = uv; vHoch = position.y; vNr = fract(normal.x * 7.31 + normal.y * 3.17 + 11.0);').replace('#include <common>', '#include <common>\n#ifndef USE_UV\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLU; varying float vHoch, vNr; uniform float zeit, uLade, uStoss, uMisch; uniform vec3 uFarbe, uGrund; uniform sampler2D rausch;').replace('#include <opaque_fragment>', `
      float art = floor(vLU.x * 0.5 + 0.0001), l = vLU.x - art * 2.0, q = vLU.y, mi = 1.0 - abs(q * 2.0 - 1.0), t = zeit, A = 0.0, H = 0.0; float kr = 0.42 + 0.75 * uLade + 1.3 * uStoss;
      if (art < 0.5) { vec4 a = texture2D(rausch, vec2(q * 0.6 + vNr, l * 0.55 - t * 0.85)), b = texture2D(rausch, vec2(q * 1.3 - vNr, l * 1.1 - t * 1.5)); float n = a.r * 0.65 + b.g * 0.5, k = smoothstep(l * 0.80 - 0.02, l * 0.80 + 0.22, n * 1.1 - 0.10 + mi * 0.12); A = k * smoothstep(0.0, 0.55, mi) * smoothstep(0.0, 0.08, l); H = A * smoothstep(0.70, 0.05, l) * mi * 0.55; A *= 0.72; }
      else if (art < 1.5) { vec4 a = texture2D(rausch, vec2(l * 1.6 - t * 0.55, q * 0.5 + vNr)), b = texture2D(rausch, vec2(l * 3.1 - t * 1.1, q * 1.0 - vNr)); float n = a.r * 0.6 + b.g * 0.5; A = (0.20 + 1.1 * smoothstep(0.42, 0.80, n)) * smoothstep(0.0, 0.45, mi) * smoothstep(0.0, 0.12, l) * smoothstep(1.0, 0.88, l); H = A * smoothstep(0.62, 0.9, n); }
      else if (art < 2.5) { float z = floor(t * 14.0 + vNr * 13.0), an = step(0.62 - 0.45 * uLade - 0.4 * uStoss, fract(sin(z * 12.9898 + vNr * 78.233) * 43758.5453)); A = an * (pow(mi, 1.6) * 0.45 + pow(mi, 9.0) * 1.6) * (0.7 + 0.3 * sin(t * 90.0 + l * 20.0)); H = an * pow(mi, 7.0); }
      else if (art < 3.5) { float s = pow(max(0.0, 1.0 - q), 2.0), a = texture2D(rausch, vec2(l * 2.0 + t * 0.03, 0.3)).r; A = s * (0.55 + 0.9 * smoothstep(0.35, 0.8, a)); H = pow(max(0.0, 1.0 - q), 6.0); }
      else { float p = fract(l * 1.0 - t * 0.35 - vNr); A = pow(mi, 1.4) * (0.35 + 1.4 * smoothstep(0.80, 1.0, p)); H = pow(mi, 3.0) * smoothstep(0.88, 1.0, p); }
      vec3 zf = mix(uGrund, uFarbe, uMisch), gf = mix(diffuseColor.rgb, zf, uMisch * 0.75); outgoingLight = (gf * A + (gf * 0.65 + 0.35) * H * 0.8) * kr; diffuseColor.a = 1.0;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'stablicht'; return m;
}

// ================================================================ Funken an der Spitze: laufen in der Welt weiter, wenn der Stab weggezogen wird
// bild: Feld der Funkentafel; f: Farben; g: Fall; w: Wirbeln; n: Funken je Sekunde in Ruhe, beim Zeichnen, geladen; stoss: Funken beim Wirken
const TH = (bild, f, x = {}) => ({ bild, f, g: 0, w: 0.4, gr: 0.0075, l: 1.1, v: 0.10, n: [5, 26, 40], stoss: 34, ...x });
export const THEMEN = {
  Lehrling: TH([2, 0], ['#b48cff', '#ffe0a0']), Wurzelholz: TH([4, 0], ['#3cb850', '#c8ff6a'], { g: -0.10, w: 1.4, gr: 0.012, l: 1.8 }), Elfenbein: TH([2, 0], ['#9ae4ff', '#fff4d8'], { l: 1.5 }), Knochen: TH([7, 0], ['#ff5a3a', '#ffb090'], { g: 0.12 }),
  Drachenhorn: TH([7, 6], ['#ff9a30', '#ff4a10'], { g: 0.35, gr: 0.010 }), Gold: TH([2, 2], ['#fff0b0', '#ffd050'], { gr: 0.013 }), Urholz: TH([4, 0], ['#86c832', '#d8ff6a'], { g: -0.10, w: 1.4, l: 1.9 }), Sternenholz: TH([2, 0], ['#d8e8ff', '#8ab0ff'], { l: 1.9, gr: 0.013 }),
  Falkenfeder: TH([10, 0], ['#d89a58', '#ffe8b0'], { g: -0.14, w: 1.6, gr: 0.016, l: 1.9, n: [2.5, 14, 22] }), Eisbruch: TH([3, 14], ['#d8fbff', '#7ad8ff'], { g: -0.12, w: 0.9, gr: 0.013, l: 1.8 }), Feuerschwinge: TH([6, 7], ['#ffb040', '#ff4a10'], { g: 0.42, gr: 0.015, l: 0.9, n: [9, 40, 60] }),
  Donnerkeil: TH([13, 1], ['#fff6a0', '#a8e0ff'], { v: 0.35, gr: 0.016, l: 0.34, n: [6, 34, 60] }), Jadekobra: TH([8, 0], ['#a8ff4a', '#e8ff8a'], { g: -0.35, gr: 0.010, l: 1.1 }), Nachtwache: TH([0, 12], ['#c86aff', '#6a3aff'], { g: 0.10, w: 1.6, gr: 0.017, l: 1.6 }), Mondweber: TH([2, 0], ['#a8e4ff', '#ffffff'], { l: 1.9, gr: 0.012 }),
  Kirschklang: TH([5, 5], ['#ff9abc', '#ff6a98'], { g: -0.16, w: 1.8, gr: 0.013, l: 2.2 }), Rosenhain: TH([5, 0], ['#ff4a78', '#ffb0c4'], { g: -0.16, w: 1.6, gr: 0.015, l: 2.1 }), Flutkrone: TH([9, 8], ['#8affee', '#3ac8ff'], { g: 0.14, w: 1.0, gr: 0.011, l: 1.6 }), Sonnenwerk: TH([2, 1], ['#ffe08a', '#ff9a20'], { g: 0.05, gr: 0.013 }),
};
const MAX = () => LEICHT ? 90 : 220;
export class Funkenflug {   // auch für besenbild.js
  constructor(tafel, max = MAX()) {
    const n = this.max = max, g = this.geo = new THREE.BufferGeometry(); this.i = 0; this.a = {}; for (const [k, z] of [['position', 3], ['bahn', 4], ['leben', 4], ['farbe', 3]]) g.setAttribute(k, this.a[k] = new THREE.BufferAttribute(new Float32Array(n * z), z).setUsage(THREE.DynamicDrawUsage)); this.a.leben.array.fill(-99);
    const m = new THREE.ShaderMaterial({ uniforms: { zeit: ZEIT, tafel: { value: tafel }, px: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 bahn, leben; attribute vec3 farbe; uniform float zeit, px; varying vec3 vF; varying float vK, vA, vB; varying vec2 vD;
      void main(){ float k = (zeit - leben.x) / leben.y; vK = k; vF = farbe; vB = floor(leben.w); if (k < 0.0 || k >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); gl_PointSize = 0.0; return; } float s = fract(leben.w) * 100.0, t = k * leben.y; vec3 P = position + bahn.xyz * (1.0 - exp(-t * 2.6)) / 2.6; P.y += bahn.w * t * (0.35 + t * 0.5); float w = min(1.0, t) * 0.035; P += vec3(sin(t * 3.1 + s), sin(t * 2.3 + s * 1.7) * 0.6, cos(t * 2.7 + s * 2.3)) * w * step(0.0, leben.z);
        vA = smoothstep(0.0, 0.10, k) * smoothstep(1.0, 0.55, k); float dr = s + t * 2.2 * sign(sin(s * 5.0)); if (vB == 6.0 || vB == 8.0) dr = 0.0; vD = vec2(cos(dr), sin(dr)); vec4 v = viewMatrix * vec4(P, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = min(140.0, abs(leben.z) * px * projectionMatrix[1][1] / max(0.05, -v.z) * (0.55 + 0.45 * smoothstep(0.0, 0.2, k))); }`,
    fragmentShader: `uniform sampler2D tafel; varying vec3 vF; varying float vK, vA, vB; varying vec2 vD; void main(){ vec2 p = gl_PointCoord - 0.5; p = vec2(p.x * vD.x - p.y * vD.y, p.x * vD.y + p.y * vD.x); if (max(abs(p.x), abs(p.y)) > 0.495) discard; vec2 c = texture2D(tafel, (vec2(p.x, -p.y) + 0.5 + vec2(mod(vB, 4.0), 3.0 - floor(vB / 4.0 + 0.01))) * 0.25).rg; float fest = vB == 4.0 || vB == 5.0 || vB == 10.0 || vB == 14.0 ? 1.0 : 0.0; vec3 L = mix(vF * (c.g * 0.80 + c.r * 0.55) + vec3(0.30) * c.r * c.r, vF * (c.g * 0.45 + c.r * 0.35), fest); gl_FragColor = vec4(L * vA, fest * 0.92 * smoothstep(0.25, 0.6, c.g) * vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
    this.netz = new THREE.Points(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = 7; this.netz.name = 'stabfunken'; this.netz.onBeforeRender = (r, s, c) => { m.uniforms.px.value = r.getRenderTarget()?.height / 2 || r.domElement.height / 2; }; this.zuletzt = -99;
  }
  neu(p, v, gr, l, g, bild, f) { const i = this.i; this.i = (i + 1) % this.max; const a = this.a; a.position.setXYZ(i, p.x, p.y, p.z); a.bahn.setXYZW(i, v.x, v.y, v.z, g); a.leben.setXYZW(i, ZEIT.value, l, gr, bild + Math.random() * 0.98); a.farbe.setXYZ(i, f.r, f.g, f.b); for (const k in a) a[k].needsUpdate = true; this.zuletzt = ZEIT.value + l; }
  dispose() { this.geo.dispose(); this.netz.material.dispose(); this.netz.removeFromParent(); }
}

// ================================================================ Ein Stab
const CLIPS = ['Idle', 'Zeichnen', 'Ladung', 'Wirken'], P1 = new THREE.Vector3(), V1 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), C1 = new THREE.Color(), C2 = new THREE.Color(), WEISS = new THREE.Color(1, 1, 1);
export const SPITZE = new THREE.Vector3(0, 0, -0.318);
// Leuchtfarben sind fürs Auge gedacht; auf Kristall und Gold wirken sie kräftiger, wenn sie etwas satter und dunkler sind
export const satt = (c, f) => { c.set(f); const h = c.getHSL({}); return c.setHSL(h.h, Math.min(1, h.s * 1.1 + (h.s > 0.08 ? 0.08 : 0)), h.l * 0.80); };
export class Zauberstab extends THREE.Group {
  // name: „Stab_Rosenhain“; funken: Szene, in der die Funken fliegen (ohne: keine, z. B. in der Auslage)
  constructor(name, farbe, { funken = null, kit = null } = {}) {
    super(); this.kurz = name.replace('Stab_', ''); this.grund = new THREE.Color(farbe); this.l = 0; this.stoss = 0; this.welle = 9; this.misch = 0; this.fertig = false; this.szene = funken; this.rest = 0;
    this.u = { zeit: ZEIT, uLade: { value: 0 }, uStoss: { value: 0 }, uMisch: { value: 0 }, uWelle: { value: 9 }, uFarbe: { value: satt(new THREE.Color(), farbe) }, uGrund: { value: satt(new THREE.Color(), farbe) } };
    if (lib[name]) this.add(this.alt = instantiate(name));
    this.bereit = this.lade().catch(async e => { console.warn('Zauberstab fehlt, es bleibt beim bisherigen Modell:', name, e?.message || e); if (!this.alt && kit) try { if (!lib[name]) await loadKit(kit); if (!this.weg) this.add(this.alt = instantiate(name)); } catch (f) { console.warn('Auch das bisherige Modell fehlt:', name, f?.message || f); } return false; });
  }
  async lade() {
    const [g, [map, rel]] = await Promise.all([ladeModell(this.kurz), ladeStoffe()]); if (this.weg) return false; const s = this.modell = SkeletonUtils.clone(g.scene), F = this.f1 = flaeche(map, rel, this.u), L = this.f2 = licht(this.u);
    s.traverse(o => { if (o.isMesh) { const li = /Licht/.test(o.material.name); o.material = li ? L : F; o.frustumCulled = false; if (li) o.renderOrder = 6; } });
    this.mixer = new THREE.AnimationMixer(s); this.akt = {}; for (const c of g.animations) { const a = this.akt[c.name] = this.mixer.clipAction(c); if (c.name === 'Wirken') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.enabled = true; a.setEffectiveWeight(c.name === 'Idle' ? 1 : 0); if (c.name !== 'Wirken') a.play(); }
    this.dreher = []; s.traverse(o => { if (o.isBone && o.userData.dreh) { const d = o.userData.dreh; this.dreher.push({ o, ax: new THREE.Vector3(d[0], d[1], d[2]), u: d.slice(3), w: Math.random(), q: o.quaternion.clone() }); } });
    if (this.alt) { this.remove(this.alt); this.alt = null; } this.add(s); this.fertig = true; if (this.szene) { const t = await ladeFunken(); if (t && !this.weg) { this.flug = new Funkenflug(t); this.szene.add(this.flug.netz); } } return true;
  }
  // zustand 0 Ruhe, 1 Zeichnen, 2 eingerastet; farbe = Zauberfarbe, solange eingerastet
  update(dt, t, zustand = 0, farbe = null) {
    dt = Math.min(dt, 0.1); ZEIT.value = t; const u = this.u, ziel = zustand === 2 ? 1 : zustand === 1 ? 0.5 : 0; this.l += (ziel - this.l) * (1 - Math.exp(-dt * (zustand ? 9 : 5))); this.stoss *= Math.exp(-dt * 5.5); this.welle += dt * 7; if (farbe != null) satt(u.uFarbe.value, farbe);
    const mz = zustand === 2 || this.stoss > 0.05 ? 1 : 0; this.misch += (mz - this.misch) * (1 - Math.exp(-dt * (mz ? 12 : 3))); u.uLade.value = this.l; u.uStoss.value = this.stoss; u.uMisch.value = this.misch; u.uWelle.value = this.welle;
    if (zustand && !this.vorher) this.welle = -0.8; this.vorher = zustand;
    if (!this.fertig) return; const A = this.akt, wi = A.Wirken, laeuft = wi?.isRunning(), k = laeuft ? 1 - THREE.MathUtils.smoothstep(wi.time / wi.getClip().duration, 0.72, 1) : 0, lz = THREE.MathUtils.clamp(this.l * 2 - 1, 0, 1), z = THREE.MathUtils.clamp(this.l * 2, 0, 1) - lz;
    if (wi) wi.setEffectiveWeight(k); A.Ladung?.setEffectiveWeight(lz * (1 - k)); A.Zeichnen?.setEffectiveWeight(z * (1 - k)); A.Idle?.setEffectiveWeight(Math.max(0, 1 - z - lz) * (1 - k));
    for (const d of this.dreher) d.o.quaternion.copy(d.q); this.mixer.update(dt);
    for (const d of this.dreher) { d.q.copy(d.o.quaternion); const [a, b, c, e] = d.u, v = (a + (b - a) * Math.min(1, this.l * 2)) + ((c ?? b) - b) * lz + ((e ?? c ?? b) - a) * this.stoss * 0.6; d.w = (d.w + v * dt) % 1; d.o.quaternion.multiply(Q1.setFromAxisAngle(d.ax, d.w * Math.PI * 2)); }
    if (this.flug) this.funken(dt, zustand);
  }
  funken(dt, zustand) {
    const T = THEMEN[this.kurz] || THEMEN.Lehrling; this.flug.netz.visible = ZEIT.value < this.flug.zuletzt; if (!this.sichtbar()) return; this.rest += dt * T.n[zustand] * (LEICHT ? 0.55 : 1); if (this.rest < 1) return; this.updateWorldMatrix(true, false);
    while (this.rest >= 1) { this.rest--; this.funke(T, zustand ? 1 : 0.8, T.v * (zustand ? 1.3 : 0.7)); }
  }
  sichtbar() { for (let o = this; o; o = o.parent) if (!o.visible) return false; return true; }
  funke(T, gr, v, stoss = false) {
    const r = Math.random; V1.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); P1.copy(SPITZE); P1.z += stoss ? 0 : r() * 0.07; P1.addScaledVector(V1, 0.012 + r() * 0.022); this.localToWorld(P1); if (stoss) { V1.z -= 0.9; V1.normalize(); } V1.transformDirection(this.matrixWorld).multiplyScalar(v * (0.5 + r()));
    const i = r() < 0.62 ? 0 : 1; C1.set(T.f[i % T.f.length]).lerp(this.u.uFarbe.value, this.misch * 0.6); this.flug.neu(P1, V1, T.gr * gr * (0.45 + 0.75 * r()) * (T.bild[i % T.bild.length] === 0 ? 0.45 : 1) * (T.w > 0.3 ? 1 : -1), T.l * (0.6 + 0.7 * r()), T.g * (0.7 + 0.6 * r()), T.bild[i % T.bild.length], C1);
  }
  wirken(farbe) {
    if (farbe != null) satt(this.u.uFarbe.value, farbe); this.stoss = 1; this.misch = 1; this.welle = 0.4; const a = this.akt?.Wirken; if (a) { a.reset(); a.setEffectiveWeight(1); a.play(); }
    if (this.flug && this.sichtbar()) { this.updateWorldMatrix(true, false); const T = THEMEN[this.kurz] || THEMEN.Lehrling; for (let i = 0; i < T.stoss * (LEICHT ? 0.5 : 1); i++) this.funke(T, 1.35, 1.3, true); }
  }
  dispose() { this.weg = true; this.removeFromParent(); this.f1?.dispose(); this.f2?.dispose(); this.mixer?.stopAllAction(); this.modell?.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.flug?.dispose(); }
}

// ================================================================ Anhänger am Griff: zwei Pendel hintereinander (Band und Figur), dazu das Eigenleben der Figur
const UNTEN = new THREE.Vector3(0, -1, 0), D1 = new THREE.Vector3(), D2 = new THREE.Vector3(), A1 = new THREE.Vector3(), QW = new THREE.Quaternion(), L1 = 0.0235, L2 = 0.024;
export class Anhaenger extends THREE.Group {
  // def: Eintrag aus CHARMS (id, color, glow); alt: Ersatzfigur, falls die Datei fehlt
  constructor(def, { alt = null } = {}) {
    super(); this.name_ = 'A_' + def.id; const f = def.glow ?? def.color ?? 0xffffff; this.p1 = new THREE.Vector3(); this.p2 = new THREE.Vector3(); this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.a0 = new THREE.Vector3(); this.rest = 0; this.ruht = true; this.arm = new THREE.Group(); this.add(this.arm);
    this.u = { zeit: ZEIT, uLade: { value: 0 }, uStoss: { value: 0 }, uMisch: { value: 0 }, uWelle: { value: 9 }, uFarbe: { value: satt(new THREE.Color(), f) }, uGrund: { value: satt(new THREE.Color(), f) } };
    if (alt) this.arm.add(this.alt = alt);
    this.bereit = this.lade().catch(e => { console.warn('Anhänger fehlt, es bleibt bei der bisherigen Figur:', def.id, e?.message || e); return false; });
  }
  async lade() {
    const [g, [map, rel]] = await Promise.all([ladeModell(this.name_), ladeStoffe()]); if (this.weg) return false; const s = this.modell = SkeletonUtils.clone(g.scene), F = this.f1 = flaeche(map, rel, this.u), L = this.f2 = licht(this.u);
    s.traverse(o => { if (o.isMesh) { const li = /Licht/.test(o.material.name); o.material = li ? L : F; o.frustumCulled = false; if (li) o.renderOrder = 6; } if (o.isBone && o.name === 'Figur') this.figur = o; });
    this.mixer = new THREE.AnimationMixer(s); for (const c of g.animations) { const a = this.mixer.clipAction(c); a.play(); a.time = Math.random() * c.duration; }
    this.dreher = []; s.traverse(o => { if (o.isBone && o.userData.dreh) { const d = o.userData.dreh; this.dreher.push({ o, ax: new THREE.Vector3(d[0], d[1], d[2]), u: d.slice(3), w: Math.random(), q: o.quaternion.clone() }); } });
    s.rotation.x = Math.PI / 2; if (this.alt) { this.arm.remove(this.alt); this.alt = null; } this.arm.add(s); return this.fertig = true;
  }
  update(dt, lade = 0, misch = 0, stoss = 0) {
    dt = Math.min(dt, 0.1); this.updateWorldMatrix(true, false); const m = Math.cbrt(Math.abs(this.matrixWorld.determinant())) || 1, l1 = L1 * m, l2 = L2 * m, p1 = this.p1, p2 = this.p2; A1.setFromMatrixPosition(this.matrixWorld); this.matrixWorld.decompose(D1, QW, D2); QW.invert();
    // Sprung (Teleport, neue Ebene): Pendel neu aufhängen
    if (this.ruht || A1.distanceTo(this.a0) > 0.6) { p1.copy(A1).y -= l1; p2.copy(p1).y -= l2; this.v1.set(0, 0, 0); this.v2.set(0, 0, 0); this.a0.copy(A1); this.ruht = false; }
    const n = Math.min(8, Math.max(1, Math.round(dt * 120))), h = dt / n; D2.copy(A1).sub(this.a0).divideScalar(n); A1.copy(this.a0);
    for (let i = 0; i < n; i++) {
      A1.add(D2); const k = Math.exp(-2.6 * h);
      for (const [p, v, o, l] of [[p1, this.v1, A1, l1], [p2, this.v2, p1, l2]]) { v.y -= 5.5 * h; v.multiplyScalar(k); D1.copy(p); p.addScaledVector(v, h).sub(o); const w = p.length(); if (w > 1e-6) p.multiplyScalar(l / w); else p.set(0, -l, 0); p.add(o); v.copy(p).sub(D1).divideScalar(h); const s = v.length(); if (s > 2.5) v.multiplyScalar(2.5 / s); }
    }
    this.a0.setFromMatrixPosition(this.matrixWorld);
    D1.copy(p1).sub(this.a0).normalize().applyQuaternion(QW); this.arm.quaternion.setFromUnitVectors(UNTEN, D1);
    this.u.uLade.value = lade * 0.8; this.u.uMisch.value = misch * 0.45; this.u.uStoss.value = stoss * 0.6; if (!this.fertig) return;
    for (const d of this.dreher) d.o.quaternion.copy(d.q); this.mixer.update(dt);
    for (const d of this.dreher) { d.q.copy(d.o.quaternion); const [a, b, c] = d.u; d.w = (d.w + (a + (b - a) * Math.min(1, lade * 2) + ((c ?? b) - b) * Math.max(0, lade * 2 - 1)) * dt) % 1; d.o.quaternion.multiply(Q1.setFromAxisAngle(d.ax, d.w * Math.PI * 2)); }
    if (this.figur) { D2.copy(p2).sub(p1).normalize().applyQuaternion(QW).applyQuaternion(Q1.copy(this.arm.quaternion).invert()); this.figur.quaternion.setFromUnitVectors(UNTEN, D2); }
  }
  dispose() { this.weg = true; this.removeFromParent(); this.f1?.dispose(); this.f2?.dispose(); this.mixer?.stopAllAction(); this.modell?.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
}
