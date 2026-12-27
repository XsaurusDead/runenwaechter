// Zauberwerk: zeichnet alle Zauber der Spieler (Wirken, Flug, Fläche, Strahl, Einschlag). Ändert keine Spielwerte.
// Die Zauber selbst stehen in zauberkunst.js; hier liegt das Handwerk dafür. Alles teilt sich wenige Zeichenaufrufe:
//  • Sätze: Modelle aus dem Kit zauberwerk.glb, jedes Bild neu belegt, mit Auflösen (glühender Rand), Aufleuchten und Biegen (Flügel, Schwimmen)
//  • Hüllen: Flammen, Strahlen, Atem, Hiebe, Wirbel, Kugeln, Lichtsäulen, Glanzlichter (je Form ein Aufruf, bewegt im Shader)
//  • Bänder: Schweife, Spiralen und Blitze, immer zur Kamera gedreht · Wogen: Ringwellen und Flammenwände, die dem Gelände folgen
//  • Siegel: Zauberkreise aus den Runen des Spiels (drei gegenläufige Lagen), frei im Raum und als Bodenbild
//  • Funken und Schwaden: fliegen ganz auf der Grafikkarte (Flocken, Blätter, Federn, Blasen, Glut, Rauch)
// Auf der Quest (leicht) gibt es weniger Teile und gröbere Netze. Fehlt das Kit, bleiben die alten Effekte (rune-player.js).
import * as THREE from 'three';
import { lib } from './assets.js';
import { ladeHD } from './hd.js';
import { musterbild, fluss } from './bosswerk.js';

export const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), VORN = V(0, 0, -1);
export const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), wurf = (a, b) => a + Math.random() * (b - a), weich = (a, b, x) => { const q = klemm((x - a) / (b - a)); return q * q * (3 - 2 * q); };
export const rueck = (x) => { x = klemm(x) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; };   // schwingt leicht über
// ---- Farbwelten: [hell, tief, Kern, Rauch]. Die ersten 16 sind zugleich die Felder der Siegeltafel.
const WELT = {
  feuer: [0xff8a1e, 0xc81e02, 0xfff0a8, 0x3a2420], eis: [0x7ad4ff, 0x1a5cc8, 0xf2fdff, 0xc4e2f0], sturm: [0x7cb4ff, 0x3040d0, 0xffffff, 0x8292b4], natur: [0x7ee84a, 0x1a7626, 0xf4ffb8, 0x62743e],
  schatten: [0xa45cff, 0x340a78, 0xf0d4ff, 0x20122e], arkan: [0xd27aff, 0x5a24d8, 0xffeeff, 0x6a4a8a], wasser: [0x4ad2ea, 0x0a4ea8, 0xeaffff, 0xb0dce4], sonne: [0xffc83a, 0xe06c08, 0xfffbdc, 0xcaa668],
  mond: [0x9a8cff, 0x3a24c0, 0xf4f0ff, 0x4e467c], gift: [0xa6f02c, 0x2c6a0c, 0xf0ffa8, 0x466620], stein: [0xeab860, 0x7c4a18, 0xfff0c4, 0x8a7860], zeit: [0xffcc6a, 0x8436d8, 0xfff6dc, 0x8a6ab0],
  auge: [0xe85ac4, 0x560c74, 0xffe0f6, 0x2a1030], stern: [0xffb85a, 0x8a3ef0, 0xfff8d0, 0x7a68a8], drache: [0xff6e14, 0xa80e00, 0xffe890, 0x2e1a18], schmiede: [0xff9c30, 0xb03c08, 0xfff2b8, 0x4a3a34],
  bluete: [0xff8cc0, 0xd42e74, 0xfff0f8, 0xe0a0c0], gold: [0xffd05a, 0xa86a10, 0xfffbdc, 0xb89858], rabe: [0x4c3288, 0x0e0718, 0xc49cff, 0x181022], schnee: [0xa6d0f0, 0x4684cc, 0xeef7ff, 0x86a6c2],
  erde: [0xc6a270, 0x644c34, 0xf0dcb0, 0x7a6448], rauch: [0x5e504a, 0x1e1614, 0xff9a40, 0x2a2220], laub: [0x86cc3a, 0x2a6a1c, 0xe8ffa0, 0x5a7038], wind: [0xc6e0ff, 0x6c94d4, 0xffffff, 0xa4b8d4],
  mythos: [0xb00509, 0x2c0002, 0xff5a2c, 0x120203], blut: [0x9c0418, 0x240004, 0xff4a40, 0x1a0305], leere: [0x3a0408, 0x000000, 0xff5230, 0x080003], firn: [0x7fb0d8, 0x2c5c98, 0xd8ecfa, 0x5b7d9e], wetter: [0x5c7898, 0x243448, 0xb8d4f0, 0x4a5a6c], gott: [0xf0b048, 0x6e3c08, 0xfff0c4, 0x8c7446],   // gott: göttliche Zauber, weißes Gold; mythische Zauber: dunkles Rot, Blut und das Nichts (Siegel brauchen dazu ein eigenes Tafelfeld)
};
export const TH = Object.fromEntries(Object.keys(WELT).map((n, i) => [n, i])), FARBE = Object.fromEntries(Object.entries(WELT).map(([n, f]) => [n, f[0]]));
export const BILD = { weich: 0, funke: 1, stern: 2, flocke: 3, blatt: 4, bluete: 5, flamme: 6, glut: 7, tropfen: 8, blase: 9, feder: 10, rune: 11, wirbel: 12, blitz: 13, splitter: 14, rune2: 15 };
const farben = (i) => Object.values(WELT).map(f => new THREE.Color(f[i])), NW = Object.keys(WELT).length;
let LEICHT = false, DA = false; const ZEIT = { value: 0 }, BILDER = { siegel: { value: null }, funken: { value: null }, muster: { value: null } };
export const leicht = () => LEICHT, zauberDa = () => DA;
const tafel = (n) => new Promise((ok) => new THREE.TextureLoader().load('assets/zauberwerk_' + n + '.webp', (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.userData.shared = true; ok(t); }, undefined, () => ok(null)));
let laden = null;
export function ladeZauberwerk(loadKit, l) {
  LEICHT = l; return laden ||= (async () => { const [a, b, k] = await Promise.all([tafel('siegel'), tafel('funken'), ladeHD(loadKit, 'zauberwerk', 'ZW', l), ...[2, 3].map(n => loadKit(`assets/zauberwerk${n}${l ? '_mobil' : ''}.glb`).catch(e => console.warn('Zusatzkit der Zauber fehlt', n, e)))]); if (!a || !b || !k) { console.warn('Zauberwerk fehlt, es bleibt bei den alten Zaubereffekten'); return false; } BILDER.siegel.value = a; BILDER.funken.value = b; BILDER.muster.value = musterbild(l); return DA = true; })();
}

// ================================================================ Gemeinsames aller Shader
const uni = () => ({ t: ZEIT, muster: BILDER.muster, siegel: BILDER.siegel, funken: BILDER.funken, FH: { value: farben(0) }, FS: { value: farben(1) }, FK: { value: farben(2) }, FR: { value: farben(3) } });
const VK = `uniform float t; uniform vec3 FH[${NW}], FS[${NW}], FK[${NW}], FR[${NW}]; flat varying vec3 H, S, K, R;\n#define FARBEN(x) { int th = int((x) + 0.5); H = FH[th]; S = FS[th]; K = FK[th]; R = FR[th]; }\n`;
const FKOPF = 'uniform float t; uniform sampler2D muster, siegel, funken; flat varying vec3 H, S, K, R;\nvec3 glut(float x){ return x < 0.5 ? mix(S, H, x * 2.0) : mix(H, K, x * 2.0 - 1.0); }\n';
// Glanz weich begrenzen (Farbton bleibt), damit übereinander liegende Lagen nicht ins Weiße laufen
const ENDE = '\n  { vec3 q = gl_FragColor.rgb; gl_FragColor.rgb = q / (1.0 + 0.45 * max(q.r, max(q.g, q.b))); }\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n  gl_FragColor.a = max(gl_FragColor.a, 0.78 * max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));\n}';
// Farbe ist schon mit der Deckung malgenommen: im selben Bild abdunkeln (Deckung) und leuchten (Farbe)
const stoff = (vertexShader, fragmentShader, extra = {}) => { const m = new THREE.ShaderMaterial({ uniforms: uni(), vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...extra }); m.userData.shared = true; return m; };
const NICHTS = ' if (gl_FragColor.a < 0.004 && dot(gl_FragColor.rgb, vec3(1.0)) < 0.012) discard;';
// Nichts blendet den Zaubernden: was dichter als 1,5 m vor der Kamera leuchtet, wird durchsichtiger; Bänder werden dort höchstens so breit wie ein Fünftel ihres Abstands
const NAH = ' gl_FragColor *= mix(0.22, 1.0, smoothstep(0.25, 1.5, 1.0 / gl_FragCoord.w));';
const dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

// ================================================================ Hüllen: i0 = (Alter 0..1, Farbwelt, Zufall, Stärke), i1 frei je Form
const HV = (extra = '', ende = '') => VK + `attribute vec4 i0, i1; varying vec2 vU; varying vec4 vI, vJ; varying float vF; varying vec3 vL; uniform sampler2D muster;
  void main(){ vU = uv; vI = i0; vJ = i1; FARBEN(i0.y) vec3 P = position, Nn = normal; vL = P; ${extra} vec4 w = instanceMatrix * vec4(P, 1.0); vec3 n = normalize(mat3(instanceMatrix) * Nn); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; ${ende} }`;
const HF = (inhalt) => FKOPF + `varying vec2 vU; varying vec4 vI, vJ; varying float vF; varying vec3 vL;\nvoid main(){ float k = vI.x, z = vI.z, kr = vI.w; vec3 L = vec3(0.0); float D = 0.0;\n${inhalt}\n  gl_FragColor = vec4(L, clamp(D, 0.0, 1.0));${NAH}${NICHTS}` + ENDE;
function schalen(bau, L) { const P = [], N = [], U = [], I = []; L.forEach((s, k) => { const g = bau(s), o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) U.push(u[i] + k * 2, u[i + 1]); for (const i of g.index.array) I.push(i + o); g.dispose(); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
const q2 = (a, b) => LEICHT ? b : a;
const FORM = {
  // Flammenzunge: steht auf dem Fuß, Höhe 1, dickste Stelle Radius ~0.4; i1.x = Neigung nach oben ausfransen
  flamme: () => [schalen((s) => { const g = new THREE.CylinderGeometry(1, 1, 1, q2(18, 10), q2(14, 7), true).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = 0.42 * s * Math.pow(Math.sin(Math.PI * Math.pow(0.06 + y * 0.94, 0.62)), 0.9); p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); p.setY(i, y * (0.8 + 0.2 * s)); } g.computeVertexNormals(); return g; }, [1, 0.55]), q2(70, 26),
    HV('float y = P.y, wt = t * 6.0 + i0.z * 40.0; P.x += (sin(y * 6.0 - wt) * 0.13 + sin(y * 11.0 - wt * 1.7) * 0.05) * y; P.z += (cos(y * 5.0 - wt * 0.9) * 0.13 + sin(y * 9.0 - wt * 1.4) * 0.05) * y; vL = P;'), HF(`float kern = step(1.5, vU.x), y = vU.y; vec4 a = texture2D(muster, vec2(vU.x * 1.0 + z, y * 0.55 - t * 1.05 + z * 3.0)), b = texture2D(muster, vec2(vU.x * 2.0 - z, y * 1.1 - t * 1.9)); float n = a.g * 0.62 + b.g * 0.48, al = smoothstep(y * 0.95 - 0.10, y * 0.95 + 0.10, n * 1.15 + 0.10) * smoothstep(0.0, 0.10, y) * kr, x = clamp(n * 1.25 - y * 0.72 + kern * 0.34, 0.0, 1.0);
      L = glut(x) * al * (0.62 + 0.55 * x) * mix(0.75, 1.0, vF); D = al * mix(0.42, 0.62, kern);`)],
  // Strahl entlang +z, Radius 1, Länge 1; innere Schale = Kern; i1.x = Länge in Metern, i1.y = Windungen
  strahl: () => [schalen((s) => new THREE.CylinderGeometry(s, s, 1, q2(18, 10), q2(18, 8), true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), [1, 0.44]), q2(20, 14),
    HV('float bw = sin(P.z * i1.x * 2.2 - t * 14.0) * 0.12 + 1.0; P.xy *= bw;'), HF(`float kern = step(1.5, vU.x), l = vL.z, m = l * vJ.x, u = fract(vU.x); vec4 a = texture2D(muster, vec2(u + m * 0.14 * vJ.y, m * 0.22 - t * 2.0 + z)), b = texture2D(muster, vec2(u * 2.0 - m * 0.10 * vJ.y, m * 0.40 - t * 3.4)); float r = smoothstep(0.0, 0.02, l) * smoothstep(1.0, 0.94, l), kan = pow(clamp(vF, 0.0, 1.0), 1.3);
      if (kern > 0.5) { float fas = smoothstep(0.30, 0.80, b.g * 0.7 + a.g * 0.4); L = mix(H, K, 0.35 + 0.65 * fas) * (0.6 + 0.8 * fas) * r * kr * kan; D = (0.35 + 0.35 * fas) * r * kr * kan; } else { float w = smoothstep(0.34, 0.80, a.g * 0.6 + b.g * 0.5) * kan; L = (H * (0.18 + 1.0 * w + b.b * 0.7) + S * 0.35) * r * kr * kan; D = (0.14 + 0.36 * w) * r * kr * kan; }`)],
  // Atem: Kegel entlang +z, Länge 1, Öffnung 1 bei z = 1 (Breite über die Matrix)
  atem: () => [schalen((s) => new THREE.CylinderGeometry(s, 0.05 * s, 1, q2(26, 14), q2(18, 9), true).rotateX(Math.PI / 2).translate(0, 0, 0.5), q2([1, 0.72, 0.42], [1, 0.55])), 6,
    HV('float ww = smoothstep(0.0, 1.0, P.z); P.x += sin(P.z * 7.0 - t * 9.0) * 0.06 * ww; P.y += cos(P.z * 6.0 - t * 8.0) * 0.06 * ww;'), HF(`float sch = floor(vU.x / 2.0), l = vL.z; vec4 a = texture2D(muster, vec2(vU.x * 1.0 + sch * 0.31, l * 0.75 - t * 1.25 + z)), b = texture2D(muster, vec2(vU.x * 2.0 + 0.2, l * 1.5 - t * 2.2)); float n = a.g * 0.7 + b.g * 0.45, r = smoothstep(0.0, 0.06, l) * smoothstep(1.0, 0.55, l + (a.a - 0.5) * 0.45), al = smoothstep(0.42 + 0.20 * l, 0.72 + 0.22 * l, n) * r * kr * (0.4 + 0.6 * vF), x = clamp(n * 1.35 - 0.15 - l * 0.55 + sch * 0.14, 0.0, 1.0);
      L = glut(x) * al * (0.7 + 0.5 * x) + H * b.b * b.b * 0.5 * r * kr; D = al * vJ.x;`)],
  // Hieb: Sichelbogen in der xz-Ebene um den Ursprung, Mitte bei +z; i1.x = Laufrichtung, i1.y = Klingenbreite
  hieb: () => { const g = new THREE.RingGeometry(0.30, 1, q2(64, 26), q2(8, 3), -1.48, 2.96).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); u.setXY(i, Math.atan2(x, z) / 2.96 + 0.5, (r - 0.3) / 0.7); p.setY(i, Math.sin((r - 0.3) / 0.7 * 3.1) * 0.06); } return [g, q2(10, 7),
    HV(), HF(`float u = vJ.x > 0.0 ? vU.x : 1.0 - vU.x, v = vU.y, kopf = k * 1.8, x = kopf - u, sch = smoothstep(0.0, 0.10, x) * exp(-x * 2.6) * smoothstep(0.0, 0.18, u) * smoothstep(1.0, 0.84, u); vec4 a = texture2D(muster, vec2(u * 0.35 - t * 0.4, v * 2.1 + z)), b = texture2D(muster, vec2(u * 0.7 - t * 0.9, v * 5.5 + z)); float form = sin(clamp(u, 0.0, 1.0) * 3.1416), klinge = smoothstep(1.0 - form * vJ.y - 0.04, 1.0, v) * smoothstep(1.0, 0.965, v), str = smoothstep(0.36, 0.86, a.g * 0.5 + b.g * 0.55 + v * 0.16), sch2 = smoothstep(0.80, 0.94, v) * smoothstep(1.0, 0.975, v);
      L = (glut(str * 0.7) * str * 0.9 + K * (sch2 * 1.6 + str * exp(-x * 8.0) * 0.6)) * sch * klinge * kr; D = (0.55 * str + 0.25) * sch * klinge * kr;`)]; },
  // Wirbel: unten eng, oben weit, Höhe 1
  trichter: () => [schalen((s) => { const g = new THREE.CylinderGeometry(1, 1, 1, q2(32, 16), q2(16, 8), true).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = (0.26 + 0.74 * Math.pow(y, 0.8) + 0.10 * Math.sin(y * 16)) * s; p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); } return g; }, q2([1, 0.74, 0.46], [1, 0.6])), q2(10, 6),
    HV('float y = P.y; P.x += sin(y * 4.2 - t * 5.0 + i0.z * 9.0) * 0.14 * y; P.z += cos(y * 3.7 - t * 4.4 + i0.z * 7.0) * 0.14 * y;'), HF(`float sch = floor(vU.x / 2.0), u = vU.x - sch * 2.0, y = vU.y; vec4 a = texture2D(muster, vec2(u * 1.0 + y * 0.9 + t * (1.1 + sch * 0.5) + z, y * 0.55 - t * 0.35)), b = texture2D(muster, vec2(u * 3.0 + y * 1.7 + t * (1.9 + sch * 0.4), y * 1.1 - t * 0.5 + z));
      float n = a.g * 0.65 + b.g * 0.5, r = smoothstep(0.0, 0.10, y) * smoothstep(1.0, 0.72, y), al = smoothstep(0.42 - 0.10 * sch, 0.80, n) * r * kr * mix(0.55, 1.0, 1.0 - vF * 0.5); L = (mix(R, H, vJ.x) * (0.55 + 0.6 * n) + K * smoothstep(0.70, 0.95, n) * 0.55) * al; D = al * mix(0.85, 0.35, vJ.x);`)],
  // Kugel: i1.x = 0 Feuerball (zerreißt mit dem Alter), 1 Stoßwelle (nur Rand), 2 Kern (steht, brodelt), 3 Blase
  kugel: () => [new THREE.SphereGeometry(1, q2(40, 20), q2(24, 13)), q2(34, 18),
    HV('vec3 q = P; float br = i1.x < 0.5 ? 0.10 : i1.x > 1.5 && i1.x < 2.5 ? 0.06 : 0.0; P *= 1.0 + br * sin(q.x * 5.0 + i0.z * 20.0 + t * 2.0) * sin(q.y * 4.0 + t * 3.0) + br * 0.6 * sin(q.z * 9.0 - t * 4.0);'), HF(`vec4 a = texture2D(muster, vU * vec2(2.0, 1.0) + vec2(z, -k * 0.35 - (vJ.x > 1.5 ? t * 0.22 : 0.0))), b = texture2D(muster, vU * vec2(4.0, 2.0) + vec2(-k * 0.3 + (vJ.x > 1.5 ? t * 0.30 : 0.0), z)); float n = a.g * 0.65 + b.g * 0.45, rim = 1.0 - vF;
      if (vJ.x > 2.5) { float s = pow(rim, 2.2), gl = smoothstep(0.86, 0.95, dot(normalize(vL), normalize(vec3(-0.5, 0.7, 0.4)))); L = (mix(S, H, 0.6) * s * (0.6 + 0.6 * n) + K * (gl * 0.55 + pow(rim, 6.0) * 0.5)) * kr; D = (0.06 + 0.45 * s) * kr; }
      else if (vJ.x > 1.5) { float ad = smoothstep(0.38, 0.70, n), s = pow(rim, 2.0); L = (glut(ad) * (0.55 + 0.75 * ad) + H * s * 0.9) * kr; D = (0.62 + 0.3 * s) * kr; }
      else if (vJ.x > 0.5) { float s = 0.6 * pow(rim, 2.2) * smoothstep(0.97, 0.80, rim) * smoothstep(0.30 + k * 0.25, 0.75 + k * 0.2, n) * pow(1.0 - k, 1.5) * kr; L = mix(H, K, 0.25) * s * 0.85; D = s * 0.3; }
      else { float weg = smoothstep(k * 1.25 - 0.20, k * 1.25 + 0.04, n), heiss = clamp(1.30 - k * 1.9 + (n - 0.5) * 1.3, 0.0, 1.0), x = clamp(heiss * 0.75 + smoothstep(0.42, 0.72, n) * heiss * 0.4, 0.0, 1.0), aus = smoothstep(1.0, 0.7, k); vec3 C = mix(R * 0.55, glut(x), smoothstep(0.05, 0.35, heiss)); L = C * weg * kr * (0.65 + 0.5 * x) * aus; D = weg * kr * 0.82 * aus; }`)],
  // Lichtsäule: Radius 1, Höhe 1
  saeule: () => [schalen((s) => new THREE.CylinderGeometry(s, s, 1, q2(28, 14), 4, true).translate(0, 0.5, 0), [1, 0.62]), q2(16, 8),
    HV(), HF(`float y = vL.y; vec4 a = texture2D(muster, vec2(vU.x * 1.0, y * 0.4 - t * 0.9 + z)), b = texture2D(muster, vec2(vU.x * 3.0, y * 0.22 - t * 1.5)); float str = smoothstep(0.35, 0.9, b.g * 0.7 + a.g * 0.4), auf = smoothstep(0.0, 0.16, k) * smoothstep(1.0, 0.6, k), r = pow(1.0 - y, 1.3) * auf * kr; r *= 0.02 + 0.98 * pow(vF, 1.5); L = (H * (0.12 + str * str * 0.95) + K * b.b * 0.5) * r; D = (0.06 + 0.20 * str) * r;`)],
  // Glanzlicht, immer zur Kamera: i1.x = 0 weicher Schein mit Strahlen, 1 Sternblitz, 2 Ring; i1.y = Drehung
  glanz: () => [new THREE.PlaneGeometry(2, 2), q2(60, 30),
    HV('', 'vec4 mi = viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float gr = length(instanceMatrix[0].xyz), ci = cos(i1.y), si = sin(i1.y); mi.xy += mat2(ci, si, -si, ci) * position.xy * gr; mi.z += min(gr * 0.35, 0.4); gl_Position = projectionMatrix * mi; vU = position.xy;'), HF(`float r = length(vU), w = atan(vU.y, vU.x); float s = pow(max(0.0, 1.0 - r), 2.0);
      if (vJ.x > 1.5) { float q = smoothstep(0.0, 0.10, r - k * 0.86) * smoothstep(0.16, 0.06, r - k * 0.86); L = mix(H, K, 0.4) * q * (1.0 - k) * kr; D = q * 0.3 * (1.0 - k) * kr; }
      else if (vJ.x > 0.5) { vec4 f = texture2D(funken, vec2(vU.x * 0.5 + 0.5, 0.5 - vU.y * 0.5) * 0.25 * 0.98 + vec2(0.5, 0.0)); f.r = max(0.0, 1.0 - abs(vU.x) * 16.0 * (0.4 + abs(vU.y))) * max(0.0, 1.0 - abs(vU.y)) + max(0.0, 1.0 - abs(vU.y) * 16.0 * (0.4 + abs(vU.x))) * max(0.0, 1.0 - abs(vU.x)); L = (K * (f.r + pow(max(0.0, 1.0 - r * 2.2), 2.0)) + H * s * 0.5) * kr; D = (f.r * 0.4 + s * 0.12) * kr; }
      else { vec4 a = texture2D(muster, vec2(w / 6.28318 * 2.0 + z + t * 0.02, 0.3 + z)), b = texture2D(muster, vec2(w / 6.28318 * 3.0 - z - t * 0.03, 0.7)); float str = smoothstep(0.42, 0.80, a.g * 0.6 + b.g * 0.5); s = pow(max(0.0, 1.0 - r), 2.8); L = (mix(H, K, s) * s * 0.62 + H * str * pow(max(0.0, 1.0 - r), 1.8) * 0.34) * kr; D = s * 0.16 * kr; }`)],
  // Das Nichts: tiefschwarze Kugel, die alles dahinter verdeckt (Schwarzes Loch)
  nichts: () => [new THREE.SphereGeometry(1, q2(40, 24), q2(24, 14)), 3, HV(''), HF('L = H * pow(1.0 - vF, 5.0) * 0.6; D = 1.0;')],
  // Schildkugel: i1.x = 0 Eiswaben, 1 Zeitlinse, 2 Nachtschleier, 3 Runenhaut; i1.y = Einschlag 0..1
  schild: () => [new THREE.SphereGeometry(1, q2(48, 26), q2(32, 18)), 6,
    HV('P *= 1.0 + 0.012 * sin(P.y * 9.0 + t * 2.0) * step(1.5, i1.x);'), HF(`vec3 n = normalize(vL); float w = atan(n.x, n.z), y = asin(clamp(n.y, -1.0, 1.0)), rim = 1.0 - vF, auf = smoothstep(-1.62, -1.40, y - 3.2 * (1.0 - min(1.0, k * 1.0)) ); vec4 a = texture2D(muster, vec2(w / 6.28318 * 3.0, y * 0.5) + vec2(z, t * 0.03)), b = texture2D(muster, vec2(w / 6.28318 * 5.0, y * 0.9 - t * 0.05));
      if (vJ.x < 0.5) { vec2 q = vec2(w * 3.82, y * 4.4); vec2 g = vec2(1.0, 1.732), h1 = mod(q, g) - g * 0.5, h2 = mod(q - g * 0.5, g) - g * 0.5; vec2 h = dot(h1, h1) < dot(h2, h2) ? h1 : h2; float d = max(abs(h.x), dot(abs(h), vec2(0.5, 0.866))), linie = smoothstep(0.42, 0.49, d); float fl = smoothstep(0.5, 0.9, sin(t * 1.7 + dot(floor(q / g), vec2(3.1, 5.7)) * 2.0) * 0.5 + a.g * 0.6); L = (H * (linie * 0.75 + pow(rim, 2.4) * 0.8 + fl * 0.22) + K * (linie * pow(rim, 1.5) * 0.8 + a.r * 0.15)) * kr; D = (linie * 0.4 + pow(rim, 2.0) * 0.4 + fl * 0.1 + 0.04) * kr; }
      else if (vJ.x < 1.5) { float r1 = smoothstep(0.030, 0.0, abs(fract(y * 3.2 - t * 0.10) - 0.5) - 0.0) , me = smoothstep(0.985, 1.0, cos(w * 12.0)) , ti = smoothstep(0.90, 1.0, cos(w * 60.0)) * smoothstep(0.10, 0.06, abs(y - 0.34)); float wel = 0.5 + 0.5 * sin((y * 9.0 - t * 1.4) + a.g * 3.0); L = (H * (r1 * 0.35 + me * 0.45 + ti * 0.8 + pow(rim, 2.6) * 0.9 + wel * wel * 0.10) + S * (0.10 + pow(rim, 1.6) * 0.45)) * kr; D = (r1 * 0.15 + me * 0.22 + ti * 0.3 + pow(rim, 2.0) * 0.45 + 0.05) * kr; }
      else if (vJ.x < 2.5) { float n1 = a.g * 0.6 + b.g * 0.5, s = smoothstep(0.42, 0.75, n1 + rim * 0.25), st = smoothstep(0.93, 1.0, texture2D(muster, vec2(w * 1.9, y * 2.3)).a) * (0.6 + 0.4 * sin(t * 5.0 + w * 9.0)) * smoothstep(0.35, 0.7, kr); L = (S * s * 0.55 + H * pow(rim, 2.2) * 0.8 + K * st * 0.9) * kr; D = (s * 0.55 + 0.10 + pow(rim, 2.0) * 0.4) * kr; }
      else { float ad = a.r * 0.8 + b.b * 0.5; L = (H * (ad * 0.7 * (0.5 + 0.5 * sin(t * 2.0 + y * 4.0)) + pow(rim, 2.6) * 0.6)) * kr; D = (ad * 0.25 + pow(rim, 2.2) * 0.3) * kr; } L *= auf; D *= auf;`)],
};
class Huelle {
  constructor(name) {
    const [g, max, v, f] = FORM[name](); this.max = max; this.n = 0; for (const k of ['i0', 'i1']) g.setAttribute(k, dyn(max, 4)); g.userData.shared = true;
    const m = this.netz = new THREE.InstancedMesh(g, stoff(v, f), max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = name === 'schild' ? 5 : name === 'glanz' ? 9 : name === 'nichts' ? 1 : 6; m.material.depthWrite = name === 'nichts'; m.visible = false; m.count = 0; m.name = 'zw_' + name;
  }
  setze(mat, k, th, seed, kraft, a, b) { if (this.n >= this.max || kraft <= 0.002) return; const i = this.n++, g = this.netz.geometry.attributes; this.netz.setMatrixAt(i, mat); g.i0.setXYZW(i, k, th, seed, kraft); g.i1.setXYZW(i, a, b, 0, 0); }
  fertig() { const m = this.netz, g = m.geometry.attributes; m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = g.i0.needsUpdate = g.i1.needsUpdate = true; this.n = 0; }
}

// ================================================================ Siegel frei im Raum: Viereck in der xy-Ebene; i0 = (Aufbau 0..1, Farbwelt, Tafelfeld, Stärke), i1 = (Drehung, Lagen, -, -)
const SIEGEL = `vec2 dre(vec2 p, float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c) * p; }
  float lage(vec2 p, float feld, float a, int k){ feld = floor(feld + 0.5); p = dre(p, a) * 0.965; if (max(abs(p.x), abs(p.y)) > 0.995) return 0.0; vec2 q = (vec2(p.x, p.y) * 0.5 + 0.5 + vec2(mod(feld, 4.0), 3.0 - floor(feld / 4.0 + 0.01))) * 0.25; vec3 c = texture2D(siegel, q).rgb; return k == 0 ? c.r : k == 1 ? c.g : c.b; }
  void kreisbild(vec2 p, float feld, float auf, float dreh, float th, out vec3 L, out float D){
    float r = length(p), w = atan(p.x, p.y) / 6.28318 + 0.5, e1 = smoothstep(0.0, 0.06, auf * 1.5 - w), e2 = smoothstep(0.0, 0.10, auf * 1.7 - 0.35 - abs(w * 2.0 - 1.0)), e3 = smoothstep(0.45, 0.85, auf + (0.35 - r) * 0.5);
    float A = lage(p, feld, dreh * 0.35, 0) * e1, B = lage(p, feld, -dreh * 0.62, 1) * e2, C = lage(p, feld, 0.0, 2) * e3, kopf = exp(-abs(auf * 1.5 - w) * 40.0) * smoothstep(0.62, 0.72, r) * smoothstep(0.95, 0.88, r) * step(auf, 0.72) * smoothstep(0.02, 0.14, auf);
    vec4 m = texture2D(muster, p * 0.35 + vec2(t * 0.05, -t * 0.03)); float pu = 0.78 + 0.35 * m.g + 0.12 * sin(t * 4.0 - r * 9.0);
    L = (H * (A * 1.05 + B * 0.85) + mix(H, K, 0.65) * C * 1.05 + K * kopf + S * smoothstep(0.98, 0.15, r) * e3 * 0.16) * pu; D = max(max(A, B), C) * 0.42 + smoothstep(0.98, 0.80, r) * e3 * 0.12; }\n`;
class Siegel {
  constructor() {
    this.max = q2(24, 14); this.n = 0; const g = new THREE.PlaneGeometry(2, 2); g.setAttribute('i0', dyn(this.max, 4)); g.setAttribute('i1', dyn(this.max, 4)); g.userData.shared = true;
    const m = this.netz = new THREE.InstancedMesh(g, stoff(VK + 'attribute vec4 i0, i1; varying vec2 vU; varying vec4 vI, vJ; void main(){ vU = position.xy; vI = i0; vJ = i1; FARBEN(i0.y) gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }', FKOPF + SIEGEL + 'varying vec2 vU; varying vec4 vI, vJ; void main(){ vec3 L; float D; if (length(vU) > 1.0) discard; kreisbild(vU, vI.z, vI.x, vJ.x, 0.0, L, D); gl_FragColor = vec4(L * vI.w, D * vI.w);' + NICHTS + ENDE), this.max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.count = 0; m.name = 'zw_siegel';
  }
  setze(mat, auf, th, feld, kraft, dreh) { if (this.n >= this.max || kraft <= 0.003) return; const i = this.n++, g = this.netz.geometry.attributes; this.netz.setMatrixAt(i, mat); g.i0.setXYZW(i, auf, th, feld, kraft); g.i1.setXYZW(i, dreh, 0, 0, 0); }
  fertig() { const m = this.netz, g = m.geometry.attributes; m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = g.i0.needsUpdate = g.i1.needsUpdate = true; this.n = 0; }
}

// ================================================================ Bodenbilder: folgen dem Gelände, jedes hat einen festen Platz im selben Netz
// art: 0 Siegel, 1 Reif, 2 Brandfleck, 3 glühende Risse, 4 Wasser, 5 Dunkel, 6 Wuchs, 7 Lichtschein, 8 Gift
class Boden {
  constructor() {
    this.nu = q2(9, 5); this.nv = q2(44, 28); this.platz = q2(40, 22); const e = (this.nu + 1) * (this.nv + 1), I = []; this.ecken = e;
    for (let s = 0; s < this.platz; s++) for (let i = 0; i < this.nu; i++) for (let j = 0; j < this.nv; j++) { const a = s * e + i * (this.nv + 1) + j, b = a + this.nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const B = this.puffer = new THREE.InterleavedBuffer(new Float32Array(e * this.platz * 13), 13); B.setUsage(THREE.DynamicDrawUsage); const g = new THREE.BufferGeometry(); g.setIndex(I); [['position', 3, 0], ['uu', 2, 3], ['a', 4, 5], ['b', 4, 9]].forEach(([n, k, o]) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, k, o))); g.userData.shared = true;
    this.bis = new Float64Array(this.platz).fill(-1); this.je = this.nu * this.nv * 6;
    this.netz = new THREE.Mesh(g, stoff(VK + `attribute vec2 uu; attribute vec4 a, b; varying vec2 vU, vP; varying vec4 vA, vB; void main(){ vU = uu; vP = position.xz; vA = a; vB = b; FARBEN(a.y) gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      vec3 zk = cameraPosition - position; vec4 q = projectionMatrix * viewMatrix * vec4(position + zk * min(0.35, 0.10 / max(zk.y, 0.3)), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`, FKOPF + SIEGEL + `
      varying vec2 vU, vP; varying vec4 vA, vB;   // a = (Art, Farbwelt, Beginn, Dauer), b = (Stärke, Tafelfeld, Radius, Zufall)
      void main(){
        int art = int(vA.x + 0.5); float T = t - vA.z, d = max(vA.w, 0.01), k = clamp(T / d, 0.0, 1.0), r = length(vU), RR = vB.z, zf = vB.w, ein = smoothstep(0.0, 0.10, T), aus = smoothstep(0.0, min(0.6, d * 0.4), d - T), kr = vB.x; if (r > 1.0 || T < -0.002) discard;
        vec4 m = texture2D(muster, vP * 0.23 + zf), n = texture2D(muster, vP * 0.51 + vec2(t * 0.02, -t * 0.03) + zf * 3.0); vec3 L = vec3(0.0); float D = 0.0;
        if (art == 0) { kreisbild(vU, vB.y, min(1.0, T / min(0.45, d * 0.5)), t * 1.1 + zf * 6.0, 0.0, L, D); L *= aus; D = (D + smoothstep(1.0, 0.6, r) * 0.14) * aus; }
        else if (art == 1) { float w = smoothstep(0.0, 1.0, T / 0.35), rand = w * 1.08 + (n.g - 0.5) * 0.34 - r, f = smoothstep(0.0, 0.10, rand) * smoothstep(1.0, 0.86, r + (m.g - 0.5) * 0.22), kri = m.r * 0.75 + n.r * 0.6 + m.b * 0.6; L = (mix(S * 0.55, vec3(0.80, 0.93, 1.0), clamp(0.40 + 0.75 * kri + (n.g - 0.5) * 0.8, 0.0, 1.0)) * 0.72 + K * smoothstep(0.10, 0.0, rand) * f * (1.0 - w * 0.7) * 0.8 + K * smoothstep(0.86, 0.98, n.a) * 0.4) * f * aus; { float dk = 0.40 + 0.38 * clamp(kri, 0.0, 1.0); L *= dk; D = f * aus * dk; } }
        else if (art == 2) { float f = smoothstep(1.0, 0.45, r + (m.g - 0.5) * 0.7), gl = max(0.0, 1.0 - k * 1.5), ad = smoothstep(0.25, 0.8, m.r * 0.8 + n.r * 0.5); L = (glut(clamp(ad * gl * 1.2 + (0.35 - r) * gl, 0.0, 1.0)) * (ad * gl * 1.2 + gl * gl * 0.35 * (1.0 - r))) * f * ein * aus; D = f * 0.72 * ein * aus; }
        else if (art == 3) { float f = smoothstep(1.0, 0.70, r + (m.g - 0.5) * 0.35) * smoothstep(0.0, 0.18, T * 5.0 - r), gl = pow(1.0 - k, 1.3), ri = max(m.r, n.b * 0.5); L = glut(clamp(ri * (0.5 + gl), 0.0, 1.0)) * ri * gl * 1.35 * f; D = f * (ri * 0.7 + 0.14) * aus; }
        else if (art == 4) { vec2 q = vP * 0.30; float c = texture2D(muster, q + vec2(t * 0.07, t * 0.05)).g + texture2D(muster, q * 1.7 - vec2(t * 0.06, t * 0.09)).g; float lin1 = smoothstep(0.10, 0.0, abs(c - 1.0)), w = smoothstep(0.0, 1.0, T / 0.4), f = smoothstep(0.0, 0.08, w * 1.05 + (n.g - 0.5) * 0.12 - r) * smoothstep(1.0, 0.92, r), ring = smoothstep(0.75, 1.0, sin(r * RR * 5.0 - t * 5.0)) * (1.0 - r); L = (mix(S, H, 0.35 + 0.4 * c * 0.5) * 0.55 + K * lin1 * 0.55 + H * ring * 0.5 + K * smoothstep(0.86, 0.96, r) * 0.6) * f * aus * 0.72; D = f * aus * 0.50; }
        else if (art == 5) { float w = r + (n.g - 0.5) * 0.34, f = smoothstep(1.0, 0.55, w) * smoothstep(0.0, 0.3, T), ad = smoothstep(0.45, 0.9, m.b + n.b * 0.6), ar = 0.5 + 0.5 * sin(atan(vU.y, vU.x) * 5.0 + r * 9.0 - t * 2.2); L = (H * ad * 0.55 + S * ar * n.g * 0.6 + H * smoothstep(0.10, 0.0, abs(w - 0.86)) * 0.5) * f * aus; D = f * 0.78 * aus; }
        else if (art == 6) { float w = smoothstep(0.0, 1.0, T / 0.5), f = smoothstep(0.0, 0.14, w * 1.1 + (n.g - 0.5) * 0.4 - r) * smoothstep(1.0, 0.80, r + (m.g - 0.5) * 0.3), ad = smoothstep(0.35, 0.9, m.b * 0.8 + n.b * 0.5); L = (mix(S * 0.55, H * 0.75, n.g) * 0.55 + K * ad * 0.45 * (0.7 + 0.3 * sin(t * 2.0 + r * 8.0))) * f * aus; D = f * aus * (0.45 + 0.3 * n.g); }
        else if (art == 7) { float a = atan(vU.y, vU.x), s = pow(max(0.0, 1.0 - r), 1.4), str = texture2D(muster, vec2(a / 6.28318 * 2.0 + t * 0.015, zf)).g; L = (H * s * 0.65 + mix(H, K, 0.4) * smoothstep(0.45, 0.75, str) * s * 0.45) * ein * aus; D = s * 0.16 * ein * aus; }
        else { float f = smoothstep(1.0, 0.72, r + (n.g - 0.5) * 0.3) * smoothstep(0.0, 0.4, T), bl = smoothstep(0.70, 0.78, n.a) * smoothstep(0.90, 0.80, n.a); L = (mix(S * 0.5, H * 0.7, smoothstep(0.35, 0.75, n.g)) * 0.7 + K * bl * 0.5) * f * aus; D = f * 0.66 * aus; }
        gl_FragColor = vec4(L * kr, clamp(D * kr, 0.0, 0.92));` + NICHTS + ENDE, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 3; this.netz.name = 'zw_boden'; this.netz.visible = false; g.setDrawRange(0, 0);
  }
  lege(H, { x, z, y = null, r = 1, art = 0, th = 0, d = 1, kraft = 1, feld = th, seed = Math.random(), dreh = 0 }) {
    const jetzt = ZEIT.value; let s = 0, alt = 1e18; for (let i = 0; i < this.platz; i++) { if (this.bis[i] < jetzt) { s = i; break; } if (this.bis[i] < alt) { alt = this.bis[i]; s = i; } }
    const D = this.puffer.array, nu = this.nu, nv = this.nv; let k = s * this.ecken * 13; const m0 = H(x, z);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, w = j / nv * TAU, px = Math.sin(w) * u, pz = Math.cos(w) * u, X = x + px * r, Z = z + pz * r, h = i ? H(X, Z) : m0; D[k] = X; D[k + 1] = (Math.abs(h - m0) > 1.4 ? m0 : h) + 0.05; D[k + 2] = Z; const c = Math.cos(dreh), si = Math.sin(dreh); D[k + 3] = px * c - pz * si; D[k + 4] = -(px * si + pz * c); D[k + 5] = art; D[k + 6] = th; D[k + 7] = jetzt; D[k + 8] = d; D[k + 9] = kraft; D[k + 10] = feld; D[k + 11] = r; D[k + 12] = seed; k += 13; }
    this.puffer.addUpdateRange(s * this.ecken * 13, this.ecken * 13); this.puffer.needsUpdate = true; this.bis[s] = jetzt + d; return s;
  }
  // Ein Bodenbild früher enden lassen (z. B. wenn die Falle auslöst)
  ende(s, rest = 0.4) { if (s < 0 || this.bis[s] < ZEIT.value + rest) return; const D = this.puffer.array, a = s * this.ecken * 13, t0 = D[a + 7], d = ZEIT.value + rest - t0; for (let i = 0; i < this.ecken; i++) D[a + i * 13 + 8] = d; this.puffer.addUpdateRange(a, this.ecken * 13); this.puffer.needsUpdate = true; this.bis[s] = ZEIT.value + rest; }
  update() { let n = 0; for (let i = 0; i < this.platz; i++) if (this.bis[i] >= ZEIT.value) n = i + 1; else if (this.bis[i] >= 0) this.leer(i); this.netz.visible = n > 0; this.netz.geometry.setDrawRange(0, n * this.je); }
  leer(i) { this.bis[i] = -1; const a = i * this.ecken * 13; this.puffer.array.fill(0, a, a + this.ecken * 13); this.puffer.addUpdateRange(a, this.ecken * 13); this.puffer.needsUpdate = true; }
  clear() { for (let i = 0; i < this.platz; i++) if (this.bis[i] >= 0) this.leer(i); this.update(); }
}

// ================================================================ Bänder: Schweife, Spiralen, Blitze, gezeichnete Runen. art: 0 Energie, 1 Blitz, 2 Wasser, 3 Rauch, 4 Runenstrich, 5 Seide
class Baender {
  constructor() {
    this.max = q2(5200, 2000); this.n = 0; this.i = 0; const B = this.puffer = new THREE.InterleavedBuffer(new Float32Array(this.max * 13), 13); B.setUsage(THREE.DynamicDrawUsage); const g = new THREE.BufferGeometry(); [['position', 3, 0], ['tan', 3, 3], ['a', 4, 6], ['b', 3, 10]].forEach(([n, k, o]) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, k, o)));
    this.idx = new THREE.BufferAttribute(new Uint16Array(this.max * 3), 1); this.idx.setUsage(THREE.DynamicDrawUsage); g.setIndex(this.idx); g.userData.shared = true;
    this.netz = new THREE.Mesh(g, stoff(VK + `attribute vec3 tan; attribute vec4 a; attribute vec3 b; varying vec4 vA; varying vec3 vB; void main(){ vA = a; vB = b; FARBEN(b.x) vec3 s = cross(tan, cameraPosition - position); float l = length(s); vec3 P = position + (l > 1e-5 ? s / l : vec3(0.0)) * a.x * min(a.y, 0.20 * length(cameraPosition - position)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`, FKOPF + `
      varying vec4 vA; varying vec3 vB;   // a = (Seite, Breite, Lage 0 Kopf … 1 Ende, Meter), b = (Farbwelt, Art, Stärke)
      void main(){ float s = vA.x, q = 1.0 - abs(s), u = vA.z, m = vA.w, kr = vB.z; int art = int(vB.y + 0.5); vec3 L = vec3(0.0); float D = 0.0; vec4 a = texture2D(muster, vec2(m * 0.5 - t * 1.3, s * 0.22 + 0.5)), b = texture2D(muster, vec2(m * 1.1 - t * 2.1, s * 0.4)); float n = a.g * 0.6 + b.g * 0.5;
        if (art == 0) { float al = smoothstep(u * 0.95 - 0.10, u * 0.95 + 0.25, n * 0.75 + q * 0.65) * smoothstep(0.0, 0.35, q) * (1.0 - u); float x = clamp(q * 1.1 - u * 0.8 + (n - 0.5) * 0.6, 0.0, 1.0); L = glut(x) * al * (0.7 + 0.6 * x); D = al * 0.42; }
        else if (art == 1) { float ke = smoothstep(0.62, 0.86, q), ho = pow(q, 2.0); L = K * ke * 1.8 + H * ho * 0.75 + S * q * 0.25; D = ke * 0.7 + ho * 0.18; }
        else if (art == 2) { float st = smoothstep(0.52, 0.72, n), al = smoothstep(0.0, 0.22, q) * (1.0 - u * u) * smoothstep(u - 0.2, u + 0.15, n + 0.25); L = (mix(S, H, 0.30 + 0.5 * q) * 0.8 + K * (st * 0.7 + smoothstep(0.25, 0.05, q) * 0.45)) * al; D = al * 0.72; }
        else if (art == 3) { float al = smoothstep(0.25 + u * 0.35, 0.75, n * 0.75 + q * 0.35) * smoothstep(0.0, 0.45, q) * (1.0 - u); L = (R * 0.8 + S * 0.45 * n + H * smoothstep(0.75, 0.95, n) * 0.6) * al; D = al * 0.78; }
        else if (art == 4) { float ke = smoothstep(0.55, 0.80, q), ho = pow(q, 1.6); L = mix(H, K, 0.55) * ke * 1.25 + H * ho * 0.6; D = ke * 0.65 + ho * 0.2; }
        else { float fa = 0.5 + 0.5 * sin(s * 9.0 + m * 3.0 - t * 3.0), al = smoothstep(0.0, 0.12, q) * smoothstep(1.0, 0.55, u) * (0.55 + 0.45 * n); L = (mix(S, H, fa) * 0.75 + K * smoothstep(0.14, 0.03, q) * 0.5) * al; D = al * 0.55; }
        gl_FragColor = vec4(L * kr, clamp(D * kr, 0.0, 1.0));` + NAH + NICHTS + ENDE)); this.netz.frustumCulled = false; this.netz.renderOrder = 6; this.netz.visible = false; this.netz.name = 'zw_band';
  }
  // P: Vektoren vom Kopf zum Ende; breite: Zahl oder fn(u); kraft: Zahl oder fn(u)
  setze(P, breite, th, art = 0, kraft = 1, m0 = 0) {
    const n = P.length; if (n < 2 || this.n + n * 2 > this.max) return; const D = this.puffer.array, I = this.idx.array; let k = this.n * 13, m = m0;
    for (let i = 0; i < n; i++) { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z, u = i / (n - 1), w = typeof breite === 'number' ? breite : breite(u), kr = typeof kraft === 'number' ? kraft : kraft(u); if (i) m += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y, p.z - P[i - 1].z);
      for (let s = -1; s < 2; s += 2) { D[k] = p.x; D[k + 1] = p.y; D[k + 2] = p.z; D[k + 3] = tx; D[k + 4] = ty; D[k + 5] = tz; D[k + 6] = s; D[k + 7] = w; D[k + 8] = u; D[k + 9] = m; D[k + 10] = th; D[k + 11] = art; D[k + 12] = kr; k += 13; }
      if (i < n - 1) { const v = this.n + i * 2; I[this.i++] = v; I[this.i++] = v + 1; I[this.i++] = v + 2; I[this.i++] = v + 2; I[this.i++] = v + 1; I[this.i++] = v + 3; } }
    this.n += n * 2;
  }
  fertig() { const m = this.netz; m.visible = this.i > 0; if (this.i) { this.puffer.clearUpdateRanges(); this.puffer.addUpdateRange(0, this.n * 13); this.puffer.needsUpdate = true; this.idx.clearUpdateRanges(); this.idx.addUpdateRange(0, this.i); this.idx.needsUpdate = true; } m.geometry.setDrawRange(0, this.i); this.n = this.i = 0; }
}

// ================================================================ Wogen: Ringwellen und Wände auf dem Gelände. art: 0 Wasser, 1 Flammenvorhang, 2 Frosthauch, 3 Licht, 4 Schatten, 5 Lava
const PROFIL = { welle: [[0.80, 0], [0.62, 0.22], [0.36, 0.52], [0.05, 0.82], [-0.26, 0.98], [-0.38, 0.88], [-0.34, 0.62], [-0.62, 0.30], [-1.25, 0]], vorhang: [[0.10, 0], [0.05, 0.14], [0.0, 0.28], [-0.03, 0.42], [-0.04, 0.56], [-0.02, 0.70], [0.02, 0.82], [0.06, 0.92], [0.10, 1.0]] };
class Wogen {
  constructor() {
    this.n = q2(160, 108); this.m = 9; this.platz = q2(8, 5); const e = (this.n + 1) * this.m, I = []; this.ecken = e; for (let s = 0; s < this.platz; s++) for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m - 1; j++) { const a = s * e + i * this.m + j, b = a + this.m; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const B = this.puffer = new THREE.InterleavedBuffer(new Float32Array(e * this.platz * 12), 12); B.setUsage(THREE.DynamicDrawUsage); const g = new THREE.BufferGeometry(); g.setIndex(I); [['position', 3, 0], ['a', 4, 3], ['b', 2, 7], ['nn', 3, 9]].forEach(([n, k, o]) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, k, o))); g.userData.shared = true; this.je = this.n * (this.m - 1) * 6; this.belegt = 0;
    this.netz = new THREE.Mesh(g, stoff(VK + `attribute vec4 a; attribute vec2 b; attribute vec3 nn; varying vec4 vA; varying vec2 vB; varying vec3 vW, vN; void main(){ vA = a; vB = b; vW = position; vN = nn; FARBEN(a.z) gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, FKOPF + `
      varying vec4 vA; varying vec2 vB; varying vec3 vW, vN;   // a = (Meter, Höhe 0..1, Farbwelt, Stärke), b = (Art, Zufall)
      void main(){ float s = vA.x, h = vA.y, w = vA.w; int art = int(vB.x + 0.5); vec3 L = vec3(0.0); float D = 0.0; vec3 E = cameraPosition - vW, N = normalize(vN + 1e-5); float weg = length(E); E /= weg; if (dot(N, E) < 0.0) N = -N;
        if (art == 0) { vec4 m = texture2D(muster, vec2(s * 0.20, h * 0.35 - t * 0.7)), n = texture2D(muster, vec2(s * 0.52 + 0.3, h * 0.8 - t * 1.3)); float sch = smoothstep(0.42, 0.62, h) * smoothstep(1.05, 0.70, h + (n.g - 0.5) * 0.5), fr = pow(1.0 - abs(dot(N, E)), 2.0), st = smoothstep(0.55, 0.75, m.g * 0.55 + n.g * 0.5), sau = smoothstep(0.0, 0.10, h) * smoothstep(1.0, 0.72, h); float gl = pow(max(0.0, dot(reflect(-E, N), normalize(vec3(0.35, 0.8, 0.45)))), 24.0); L = mix(S * 0.55, H * 0.62, clamp(0.10 + 0.45 * h + 0.35 * fr, 0.0, 1.0)) * (0.50 + 0.35 * abs(N.y)) + K * (sch * smoothstep(0.30, 0.75, n.g) * 0.42 + st * 0.16 + gl * 0.45); D = sau * (0.72 + 0.28 * sch) * w; L *= D; }
        else if (art == 5) { vec4 m = texture2D(muster, vec2(s * 0.17 + vB.y, h * 0.55 - t * 0.55)), n = texture2D(muster, vec2(s * 0.43 - vB.y, h * 1.1 - t * 0.95)); float f = m.g * 0.62 + n.g * 0.48, kamm = smoothstep(0.50, 0.72, h) * smoothstep(1.04, 0.74, h + (n.g - 0.5) * 0.4), ader = smoothstep(0.10, 0.0, abs(f - 0.52)), sau = smoothstep(0.0, 0.08, h) * smoothstep(1.0, 0.76, h + (n.g - 0.5) * 0.25), x = clamp(0.16 + 0.42 * smoothstep(0.42, 0.70, f) + 0.55 * ader + 0.42 * kamm * (0.4 + n.g), 0.0, 0.80); D = sau * w * 0.95; L = glut(x) * mix(0.16, 1.0, clamp(smoothstep(0.40, 0.60, f) + ader + kamm * 0.8, 0.0, 1.0)) * (0.62 + 0.38 * abs(dot(N, E)) + 0.25 * kamm) * D; }
        else if (art == 1) { vec4 a = texture2D(muster, vec2(s * 0.24 + vB.y, h * 0.42 - t * 0.85)), b = texture2D(muster, vec2(s * 0.55 - vB.y, h * 0.85 - t * 1.6)); float n = a.g * 0.62 + b.g * 0.50, al = smoothstep(h * 0.98 - 0.10, h * 0.98 + 0.08, n * 1.12 + 0.06) * smoothstep(0.0, 0.05, h) * w, x = clamp(n * 1.35 - h * 0.85 + 0.05, 0.0, 1.0); L = glut(x) * al * (0.65 + 0.6 * x); D = al * 0.58; }
        else if (art == 2) { vec4 a = texture2D(muster, vec2(s * 0.18, h * 0.5 - t * 0.5)), b = texture2D(muster, vec2(s * 0.44, h - t * 0.9)); float n = a.g * 0.6 + b.g * 0.5, al = smoothstep(h * 0.7 + 0.10, h * 0.7 + 0.45, n + 0.12) * smoothstep(0.0, 0.10, h) * smoothstep(1.0, 0.6, h) * w; L = (mix(S * 0.7, mix(H, K, 0.5), smoothstep(0.30, 0.85, n)) * 0.46 + K * b.r * 0.22) * al; D = al * 0.70; }
        else if (art == 3) { vec4 a = texture2D(muster, vec2(s * 0.30, t * 0.10)), b = texture2D(muster, vec2(s * 0.75, h * 0.2 - t * 0.6)); float st = smoothstep(0.40, 0.80, a.g * 0.6 + b.g * 0.5), al = pow(1.0 - h, 1.6) * smoothstep(0.0, 0.06, h) * w; L = (mix(H, K, 0.45) * (0.35 + 0.9 * st)) * al; D = al * 0.30; }
        else { vec4 a = texture2D(muster, vec2(s * 0.22, h * 0.4 - t * 0.55)), b = texture2D(muster, vec2(s * 0.5, h * 0.9 - t * 1.0)); float n = a.g * 0.62 + b.g * 0.5, al = smoothstep(h * 0.9, h * 0.9 + 0.22, n + 0.08) * smoothstep(0.0, 0.06, h) * w; L = (R * 0.6 + S * n * 0.8 + H * smoothstep(0.62, 0.85, n) * 0.8) * al; D = al * 0.80; }
        { float nah = 0.12 + 0.88 * smoothstep(0.4, 2.6, weg); L *= nah; D *= nah; }   // dicht vor den Augen durchsichtig
        gl_FragColor = vec4(L, clamp(D, 0.0, 1.0));` + NICHTS + ENDE)); this.netz.frustumCulled = false; this.netz.renderOrder = 4; this.netz.visible = false; this.netz.name = 'zw_woge';
  }
  // an(i 0..1) -> [x, z, nx, nz, meter, kraft]
  setze(H, an, profil, hoch, tief, th, art, seed = 0) {
    if (this.belegt >= this.platz) return; const D = this.puffer.array, P = PROFIL[profil], T = ZEIT.value, W = profil === 'vorhang', n = this.n, F = fluss(an, n, W ? [1.7, 4.3, 2.1] : [2.3, 5.1, 0]); let k = this.belegt++ * this.ecken * 12; tief *= Math.min(1, F.r / (1.3 * tief));
    for (let i = 0; i <= n; i++) { const [x, z, nx, nz, m, w] = an(i / n), y = H(x, z), [f0, f1, f2] = F.w(i), hh = hoch * (W ? 0.72 + 0.30 * Math.sin(f0 + T * 5 + seed) + 0.16 * Math.sin(f1 - T * 8) : 0.90 + 0.08 * Math.sin(f0 + T * 9) + 0.04 * Math.sin(f1 - T * 13)) * (0.25 + 0.75 * Math.min(1, w)), wb = W ? 0.22 * Math.sin(f2 - T * 4 + seed) : 0;
      for (let j = 0; j < this.m; j++) { const [q, h] = P[j], A = P[Math.max(0, j - 1)], Z = P[Math.min(this.m - 1, j + 1)], dh = (Z[1] - A[1]) * hh, dq = (Z[0] - A[0]) * tief + wb * (Z[1] - A[1]);
        D[k] = x + nx * (q * tief + wb * h); D[k + 1] = y + 0.02 + h * hh; D[k + 2] = z + nz * (q * tief + wb * h); D[k + 3] = m; D[k + 4] = j / (this.m - 1); D[k + 5] = th; D[k + 6] = w; D[k + 7] = art; D[k + 8] = seed; D[k + 9] = nx * dh; D[k + 10] = -dq; D[k + 11] = nz * dh; k += 12; } }
  }
  ring(H, x, z, r, hoch, tief, th, art, kraft, profil = 'welle', seed = 0) { if (r < 0.05) return; this.setze(H, (i) => { const a = i * TAU, s = Math.sin(a), c = Math.cos(a); return [x + s * r, z + c * r, s, c, a * Math.max(1, Math.round(r)), kraft]; }, profil, hoch, tief, th, art, seed); }
  fertig() { const n = this.belegt; this.netz.visible = n > 0; if (n) { this.puffer.clearUpdateRanges(); this.puffer.addUpdateRange(0, n * this.ecken * 12); this.puffer.needsUpdate = true; this.netz.geometry.setDrawRange(0, n * this.je); } this.belegt = 0; }
}

// Geländehöhe für Ringe, Wogen und Bodenbilder: Hunderte Ecken je Bild, da wäre die volle Geländeformel zu teuer. Ein Raster von einem halben Meter merkt sich die Ecken (die ältesten werden überschrieben);
// wo es steil oder stufig ist, gilt weiter die Formel
function hoehenRaster(H) {
  const K = new Int32Array(65536), V = new Float32Array(65536), ecke = (i, j) => { const k = (i + 8192) * 16384 + j + 8193, o = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 65535; if (K[o] === k) return V[o]; K[o] = k; return V[o] = H(i / 2, j / 2); };
  return (x, z) => { const u = x * 2, v = z * 2, i = Math.floor(u), j = Math.floor(v), a = ecke(i, j), b = ecke(i + 1, j), c = ecke(i, j + 1), d = ecke(i + 1, j + 1); if (!(Math.max(a, b, c, d) - Math.min(a, b, c, d) < 0.45)) return H(x, z); const p = u - i, q = v - j; return (a + (b - a) * p) * (1 - q) + (c + (d - c) * p) * q; };
}

// ================================================================ Funken und Schwaden: Bahn, Größe, Drehung und Verblassen rechnet die Grafikkarte
const FLUGV = `attribute vec4 p0, v0, a0, b0, c0; varying vec2 vU; varying vec4 vX; varying float vB;
  void main(){ float T = t - p0.w, le = v0.w, k = T / le; vU = vec2(0.0); vX = vec4(0.0); vB = 1.0; FARBEN(b0.y) if (T < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float zg = max(a0.w, 0.02), e = exp(-zg * T), g = a0.z; vec3 P = p0.xyz + v0.xyz * (1.0 - e) / zg, W = v0.xyz * e; P.y -= g * (T / zg - (1.0 - e) / (zg * zg)); W.y -= g * (1.0 - e) / zg; float sd = b0.z * 7.0; vec3 wo = vec3(sin(T * 3.1 + sd), 0.35 * sin(T * 4.3 + sd * 2.0), cos(T * 2.7 + sd * 1.3)); P += wo * c0.z * min(1.0, T * 1.5); if (P.y < c0.w) { P.y = c0.w; }
    vec4 q = viewMatrix * vec4(P, 1.0); float gr = mix(a0.x, a0.y, sqrt(k)), dr = b0.z + b0.w * T; vec2 u = position.xy; vU = u; vec2 o;
    if (c0.y > 0.0) { vec3 vv = mat3(viewMatrix) * W; float l = length(vv.xy); vec2 d = l > 1e-4 ? vv.xy / l : vec2(0.0, 1.0); o = vec2(d.y, -d.x) * u.x * gr + d * u.y * gr * (1.0 + c0.y * l); } else o = mat2(cos(dr), sin(dr), -sin(dr), cos(dr)) * u * gr;
    KIPP q.xy += o; vX = vec4(k, b0.x, c0.x, b0.z); BODEN gl_Position = projectionMatrix * q; }`;
class Flug {
  constructor(max, frag, vert, ordnung, name) {
    this.max = max; this.z = 0; this.bis = 0; const g = new THREE.InstancedBufferGeometry(), e = new THREE.PlaneGeometry(2, 2); g.setIndex(e.index); g.setAttribute('position', e.attributes.position); g.instanceCount = max; const B = this.puffer = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 20), 20); B.setUsage(THREE.DynamicDrawUsage); ['p0', 'v0', 'a0', 'b0', 'c0'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, 4, i * 4))); B.array.fill(-99); g.userData.shared = true;
    this.netz = new THREE.Mesh(g, stoff(VK + vert, FKOPF + frag)); this.netz.frustumCulled = false; this.netz.renderOrder = ordnung; this.netz.name = name; this.netz.visible = false; this.von = -1; this.neuN = 0;
  }
  neu(x, y, z, vx, vy, vz, le, s0, s1, gv, zug, art, th, rot, spin, kraft, zieh, wob, boden, vor = 0) {
    const i = this.z, o = i * 20, D = this.puffer.array, t = ZEIT.value + vor; this.z = (i + 1) % this.max; if (this.von < 0) this.von = i; this.neuN++;
    D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = t; D[o + 4] = vx; D[o + 5] = vy; D[o + 6] = vz; D[o + 7] = le; D[o + 8] = s0; D[o + 9] = s1; D[o + 10] = gv; D[o + 11] = zug; D[o + 12] = art; D[o + 13] = th; D[o + 14] = rot; D[o + 15] = spin; D[o + 16] = kraft; D[o + 17] = zieh; D[o + 18] = wob; D[o + 19] = boden; this.bis = Math.max(this.bis, t + le);
  }
  update() { this.netz.visible = this.bis > ZEIT.value; if (this.neuN) { const n = Math.min(this.neuN, this.max), a = this.von; if (n >= this.max) this.puffer.addUpdateRange(0, this.max * 20); else if (a + n <= this.max) this.puffer.addUpdateRange(a * 20, n * 20); else { this.puffer.addUpdateRange(a * 20, (this.max - a) * 20); this.puffer.addUpdateRange(0, (a + n - this.max) * 20); } this.puffer.needsUpdate = true; } this.von = -1; this.neuN = 0; }
  clear() { this.puffer.array.fill(-99); this.puffer.addUpdateRange(0, this.max * 20); this.puffer.needsUpdate = true; this.bis = 0; }
}
const funkenflug = () => new Flug(q2(3600, 1100), `varying vec2 vU; varying vec4 vX; varying float vB; void main(){ float k = vX.x, art = floor(vX.y + 0.5); vec2 q = (vec2(vU.x, vU.y) * 0.492 + 0.5 + vec2(mod(art, 4.0), 3.0 - floor(art / 4.0 + 0.01))) * 0.25; vec2 c = texture2D(funken, q).rg; float fest = (art > 3.5 && art < 5.5) || (art > 9.5 && art < 10.5) || (art > 13.5 && art < 14.5) ? 1.0 : (art > 2.5 && art < 3.5) || (art > 6.5 && art < 9.5) ? 0.6 : 0.22;
    float al = smoothstep(0.0, 0.08, k) * (1.0 - k * k * k), fl = fest > 0.9 ? 1.0 : 0.82 + 0.28 * sin(t * 23.0 + vX.w * 40.0); float x = c.r; vec3 C = fest > 0.9 ? mix(S, H, x) * (0.62 + 0.42 * x) : art > 5.5 && art < 7.5 ? glut(clamp(x * 1.15 - k * 0.75 + 0.1, 0.0, 1.0)) * 1.1 : mix(H, K, x) * (0.55 + 0.85 * x);
    gl_FragColor = vec4(C * c.g * fl, c.g * fest) * al * vX.z;` + NICHTS + ENDE, FLUGV.replace('KIPP', 'if (b0.x > 3.5 && b0.x < 5.5 || b0.x > 9.5 && b0.x < 10.5 || b0.x > 13.5 && b0.x < 14.5) { float ki = cos(T * (2.0 + abs(b0.w)) + sd); vec2 qq = mat2(cos(dr), sin(dr), -sin(dr), cos(dr)) * vec2(u.x * (0.25 + 0.75 * abs(ki)), u.y); if (c0.y <= 0.0) o = qq * gr; }').replace('BODEN', ''), 8, 'zw_funken');
const schwadenflug = () => new Flug(q2(260, 84), `varying vec2 vU; varying vec4 vX; varying float vB; void main(){ float k = vX.x, r = length(vU); vec4 a = texture2D(muster, vU * 0.19 + vX.w), b = texture2D(muster, vU * 0.43 - vX.w + k * 0.12); float n = a.g * 0.65 + b.g * 0.45, al = smoothstep(1.0, 0.25, r + (0.5 - n) * 0.9) * smoothstep(k * 0.75 - 0.15, k * 0.75 + 0.35, n) * smoothstep(1.0, 0.68, r) * vB * smoothstep(0.0, 0.12, k) * (1.0 - k * k) * min(vX.z, 1.0); float hl = 0.70 + 0.36 * n, lt = max(0.0, vX.y);
    vec3 C = mix(R * hl, glut(clamp(n * 1.3 - 0.25 - k * 0.5, 0.0, 1.0)), clamp(lt * (1.0 - k * 0.75), 0.0, 1.0)); gl_FragColor = vec4(C * al, al * mix(1.0, 0.45, lt));` + NICHTS + ENDE, FLUGV.replace('KIPP', '').replace('BODEN', 'vB = smoothstep(0.0, 1.0, (dot(vec3(viewMatrix[1]), q.xyz) + cameraPosition.y - c0.w) / (0.25 + gr * 0.45)) * smoothstep(0.35, 1.7, -q.z);').replace('if (P.y < c0.w) { P.y = c0.w; }', ''), 7, 'zw_schwaden');

// ================================================================ Sätze: Modelle des Kits. iz = (Auflösung 0 weg … 1 ganz, Glut, Biegung, Farbwelt)
const ZV = `attribute vec4 iz; varying vec4 vZ; varying vec3 vO; uniform float uT;`, BIEG = {
  Fluegel: 'float bx = abs(transformed.x); float ba = iz.z * bx * bx * 1.1; transformed.y += ba; transformed.x -= sign(transformed.x) * abs(ba) * 0.35;',   // Flügel entlang ±x: schlägt und biegt sich durch
  Schlange: 'float bz = transformed.z; float bw = sin(bz * 5.2 + uT * 13.0 + iz.z * 6.0) * 0.07 * smoothstep(-0.35, 0.75, bz); transformed.x += bw; ',   // schwimmt: Kopf bei -z, Schwanz schlägt
  Ranke: 'float by = transformed.y; transformed.x += sin(by * 3.0 + uT * 2.2 + iz.z * 9.0) * 0.07 * by; transformed.z += cos(by * 2.4 + uT * 1.9 + iz.z * 7.0) * 0.07 * by;',
}, biegart = (n) => /Fluegel/.test(n) ? 'Fluegel' : /^(Koi|Delfin|Flutschlange|Seele)/.test(n) ? 'Schlange' : /^(Ranke|Blume|Farn)/.test(n) ? 'Ranke' : '';
const STOFFE = new Map(), GRUND = { value: 0.12 };
function satzstoff(m, name) {
  const b = biegart(name), key = m.uuid + b; if (STOFFE.has(key)) return STOFFE.get(key); let q; const geist = /Geist/.test(m.name), leucht = /Leucht/.test(m.name);
  if (geist) q = stoff(VK + `attribute vec4 iz; varying vec4 vZ; varying vec3 vO, vN, vE; varying float vH; ${m.vertexColors ? '' : 'attribute vec3 color;'} void main(){ float uT = t; vZ = iz; vO = position; vH = dot(color.rgb, vec3(0.333)); FARBEN(iz.w) vec3 transformed = position; ${BIEG[b] || ''} vec4 w = instanceMatrix * vec4(transformed, 1.0); vN = normalize(mat3(instanceMatrix) * normal); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, FKOPF + `varying vec4 vZ; varying vec3 vO, vN, vE; varying float vH;
      void main(){ vec3 n = normalize(vN), e = normalize(vE); if (dot(n, e) < 0.0) n = -n; float f = 1.0 - abs(dot(n, e)), r = pow(f, 2.0); vec4 a = texture2D(muster, vO.xy * 0.8 + vec2(vO.z * 0.6, -t * 0.25)), b = texture2D(muster, vO.zy * 1.5 + vec2(vO.x, -t * 0.42)); float rn = texture2D(muster, vO.xy * 1.3 + vO.z * 0.9).g * 0.75 + texture2D(muster, vO.zy * 2.6).g * 0.25, au = vZ.x * 1.20 - 0.10; if (vZ.x < 0.999 && rn > au) discard; float sa = vZ.x < 0.999 ? smoothstep(0.14, 0.0, au - rn) : 0.0, nn = a.g * 0.6 + b.g * 0.5, li = 0.55 + 0.45 * dot(n, normalize(vec3(0.3, 0.85, 0.4)));
        vec3 C = glut(clamp(vH * 0.62 * li + r * 0.55 + (nn - 0.5) * 0.45, 0.0, 1.0)); float D = 0.50 + 0.42 * vH * li + 0.30 * r; gl_FragColor = vec4((C * (0.55 + 0.75 * r + 0.35 * smoothstep(0.62, 0.85, nn)) + K * sa * 1.4) * vZ.y, clamp(D, 0.0, 0.96) * min(1.0, vZ.y));` + NICHTS + ENDE, { depthWrite: true, side: THREE.DoubleSide, vertexColors: m.vertexColors });
  else {
    q = m.clone(); q.userData = { shared: true }; q.emissive?.set(0); if (/Leaves|Grass|Laub|Gras/.test(m.name)) { q.alphaTest = 0; } q.side = THREE.DoubleSide;
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT: ZEIT, zMuster: BILDER.muster, uGrund: GRUND, ZH: { value: farben(0) }, ZK: { value: farben(2) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + ZV).replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = iz; vO = position; ' + (BIEG[b] || ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vZ; varying vec3 vO; uniform float uT, uGrund; uniform sampler2D zMuster; uniform vec3 ZH[${NW}], ZK[${NW}];`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  float zSaum = 0.0; if (vZ.x < 0.999) { float rn = texture2D(zMuster, vO.xy * 1.3 + vO.z * 0.9).g * 0.75 + texture2D(zMuster, vO.zy * 2.6).g * 0.25, au = vZ.x * 1.20 - 0.10; if (rn > au) discard; zSaum = smoothstep(0.13, 0.0, au - rn); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { int zt = int(vZ.w + 0.5); vec3 e = diffuseColor.rgb; ' + (leucht ? 'float l = dot(e, vec3(0.3, 0.6, 0.1)); totalEmissiveRadiance += e * (0.45 + 1.1 * l) * vZ.y * (0.88 + 0.22 * sin(uT * 3.1 + dot(vO, vec3(5.1, 3.3, 4.7))));' : 'totalEmissiveRadiance += e * uGrund + ZH[zt] * max(0.0, vZ.y - 1.0) * 0.5;') + ' totalEmissiveRadiance += mix(ZH[zt], ZK[zt], zSaum) * zSaum * 2.2; }');
    }; q.customProgramCacheKey = () => 'zw' + (leucht ? 'l' : 'a') + b;
  }
  q.userData.shared = true; STOFFE.set(key, q); return q;
}
class Satz {
  constructor(name, max) {
    this.max = max; this.n = 0; const e = lib['ZW_' + name]; this.iz = dyn(max, 4);
    this.netze = !e ? [] : e.parts.map(p => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.geo.attributes)) g.setAttribute(k, a); g.setIndex(p.geo.index); g.setAttribute('iz', this.iz); g.userData.shared = true; const o = p.still || p.mat, geist = /Geist/.test(o.name), m = new THREE.InstancedMesh(g, satzstoff(o, name), max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.count = 0; m.castShadow = !LEICHT && !geist && !/Leucht/.test(o.name); m.renderOrder = geist ? 4 : 0; m.name = 'zw_' + name; return m; });
  }
  setze(mat, auf, glut, bieg, th) { if (this.n >= this.max || auf <= 0.01 || !this.netze.length) return; for (const m of this.netze) m.setMatrixAt(this.n, mat); this.iz.setXYZW(this.n, auf, glut, bieg, th); this.n++; }
  fertig() { for (const m of this.netze) { m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = true; } if (this.n) this.iz.needsUpdate = true; this.n = 0; }
}

// ================================================================ Das Werk: bleibt über alle Runs bestehen, jede Ansicht hängt es in ihre Szene
let WERK = null; const KUNST = {}, VORRAT = {};
export const kunst = (id, teile) => { KUNST[id] = teile; };
// Weitere Bilder über vorhandene Phasen legen (zauberkunst3.js): an, bild und aus laufen nach den alten, fehlende Phasen entstehen neu
const beide = (a, b) => a && b ? (...L) => { a(...L); b(...L); } : a || b;
export const dazu = (id, teile) => { const K = KUNST[id] ||= {}; for (const [part, n] of Object.entries(teile)) { const v = K[part]; K[part] = v ? { ...v, ...(n.d && !v.d ? { d: n.d } : 0), an: beide(v.an, n.an), bild: beide(v.bild, n.bild), aus: beide(v.aus, n.aus) } : n; } };
export const klangVon = (id, part) => KUNST[id]?.[part]?.ton;
export const vorrat = (name, pc, quest) => { VORRAT[name] = [pc, quest]; };
export const kannZauber = (id, part) => part ? !!KUNST[id]?.[part] : !!KUNST[id];
export const zauberwerk = (view) => { if (!DA) return null; WERK ||= new Werk(); if (view && WERK.view !== view) WERK.an(view); return WERK; };
const M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), S1 = V(), E1 = new THREE.Euler();
class Werk {
  constructor() {
    this.gruppe = new THREE.Group(); this.gruppe.name = 'zauberwerk'; this.h = {}; for (const k of Object.keys(FORM)) this.h[k] = new Huelle(k); this.siegel = new Siegel(); this.boden_ = new Boden(); this.baender = new Baender(); this.wogen = new Wogen(); this.funken = funkenflug(); this.schwaden = schwadenflug(); this.s = {};
    for (const [n, [a, b]] of Object.entries(VORRAT)) this.s[n] = new Satz(n, LEICHT ? b : a);
    this.gruppe.add(...Object.values(this.h).map(h => h.netz), this.siegel.netz, this.boden_.netz, this.baender.netz, this.wogen.netz, this.funken.netz, this.schwaden.netz, ...Object.values(this.s).flatMap(s => s.netze)); this.laeuft = []; this.stuecke = []; this.treffer = []; this.TH = TH; this.BILD = BILD; this.view = null;
  }
  an(view) { this.view = view; this.L = view.L; this.H = hoehenRaster(view.L.heightAt); this.laeuft = []; this.stuecke = []; this.treffer = []; ZEIT.value = 0; this.boden_.clear(); this.funken.clear(); this.schwaden.clear(); GRUND.value = view.ctx.ebene === 3 ? 0.36 : 0.13; view.scene.add(this.gruppe); }
  ab() { this.laeuft = []; this.stuecke = []; this.boden_.clear(); this.funken.clear(); this.schwaden.clear(); this.schluss(); this.gruppe.removeFromParent(); this.view = null; }
  kann(id, part) { return !!KUNST[id]?.[part]; }
  get t() { return ZEIT.value; }
  // Eine Phase eines Zaubers starten. f verhält sich nach außen wie ein Effekt aus rune-player.js (root, left, age, stop, follow, end)
  spiele(player, id, part, o = {}) {
    const K = KUNST[id][part], root = new THREE.Object3D(), loop = o.loop ?? ['area', 'beam', 'flight'].includes(part), f = { id, part, root, age: 0, loop, dauer: o.dauer ?? (K.d || 1), left: o.life ?? (loop && o.dauer == null && !K.einmal ? Infinity : o.dauer != null && loop ? Infinity : K.d || 1), follow: o.follow, end: o.end, grow: [], zw: true, eigen: !!o.local, w: this, p: V(), q: new THREE.Quaternion(), g: V(1, 1, 1), sd: Math.random(), z: {}, neu: true, fest: !!K.d };
    if (o.life != null) f.dauer = o.life; (o.parent || player.scene).add(root); root.name = 'zw_' + id + '_' + part; const at = o.at && (o.at.isVector3 ? o.at : Array.isArray(o.at) ? V(...o.at) : V(o.at.x, o.at.y, o.at.z)); if (at) root.position.copy(at);
    if (o.scale != null) Array.isArray(o.scale) ? root.scale.fromArray(o.scale) : root.scale.setScalar(o.scale); f.stop = () => player.stop(f); f.aim = (v) => player.aim(f, v); if (o.dir) player.aim(f, o.dir); if (o.to) player.segment(f, at, o.to); if (o.yaw != null) root.rotation.y = o.yaw;
    if (part === 'impact') this.treffer.push([root.position.x, root.position.z, this.t]);
    f.bild = (dt) => { if (!root.visible) return; root.updateWorldMatrix(true, false); root.matrixWorld.decompose(f.p, f.q, f.g); f.k = klemm(f.age / f.dauer); if (f.neu) { f.neu = false; K.an?.(this, f); } K.bild?.(this, f, dt); };
    f.ab = () => { if (!f.neu && this.view) K.aus?.(this, f); }; player.live.add(f); return f;
  }
  beginn(dt) { ZEIT.value += dt; this.dt = dt; const jetzt = ZEIT.value; if (this.treffer.length) this.treffer = this.treffer.filter(x => jetzt - x[2] < 0.5); }
  schluss() {
    const dt = this.dt || 0, alt = this.laeuft; this.laeuft = [];   // was ein Lauf neu anmeldet, kommt ab dem nächsten Bild dran
    for (const l of alt) { l.t += dt; if (l.t < 0) { this.laeuft.push(l); continue; } if (l.t < l.d) { l.fn?.(dt, l.t, l.t / l.d); this.laeuft.push(l); } else l.ende?.(); }
    this.truemmer(dt); for (const h of Object.values(this.h)) h.fertig(); for (const s of Object.values(this.s)) s.fertig(); this.siegel.fertig(); this.baender.fertig(); this.wogen.fertig(); this.boden_.update(); this.funken.update(); this.schwaden.update();
  }
  // ---- Hilfen für die Zauber
  n(x) { return LEICHT ? Math.max(1, Math.round(x * 0.42)) : x; }
  y(x, z) { return this.H(x, z); }
  lauf(d, fn, { vor = 0, ende = null } = {}) { this.laeuft.push({ t: -vor, d, fn, ende }); }
  nach(t, fn) { this.laeuft.push({ t: -t, d: 0, ende: fn }); }
  mat(p, q, s) { if (typeof q === 'number') q = Q3.setFromAxisAngle(UP, q); return M1.compose(p, q || Q3.identity(), typeof s === 'number' ? S1.setScalar(s) : s); }
  // Modell zeigen (dieses eine Bild): p Ort, q Drehung (Quaternion oder Gierwinkel), s Größe (Zahl oder Vektor)
  m(name, p, q, s, auf = 1, glut = 1, bieg = 0, th = 0) { this.s[name]?.setze(this.mat(p, q, s), auf, glut, bieg, th); }
  huelle(form, p, q, s, th, { k = 0, kraft = 1, sd = 0, a = 0, b = 0 } = {}) { this.h[form].setze(this.mat(p, q, s), k, th, sd, kraft, a, b); }
  glanz(p, gr, th, kraft = 1, art = 0, dreh = 0, k = 0, sd = 0) { this.h.glanz.setze(this.mat(p, null, gr), k, th, sd, kraft, art, dreh); }
  kreis(p, q, r, th, auf, kraft = 1, feld = th, dreh = this.t * 1.4) { this.siegel.setze(this.mat(p, q, r), auf, th, feld, kraft, dreh); }
  band(P, breite, th, art = 0, kraft = 1, m0 = 0) { this.baender.setze(P, breite, th, art, kraft, m0); }
  boden(o) { return this.boden_.lege(this.H, o); }
  ring(x, z, r, hoch, tief, th, art, kraft, profil, seed) { this.wogen.ring(this.H, x, z, r, hoch, tief, th, art, kraft, profil, seed); }
  // Funken: n Stück ab p; art = Bild, v = Tempo, dir + kegel = Richtung und Streuung (kegel 1 = Kugel), r = Streuung des Ortes, zieh = Streckung mit dem Tempo, wob = Taumeln
  funk(p, n, { th = 0, art = 1, v = 2, dir = null, kegel = 1, r = 0, leben = 0.7, gr = 0.05, gr1 = 0.4, g = 0, zug = 1.5, kraft = 1, zieh = 0, wob = 0, dreh = 3, boden = -1e4, streu = 0.5, vor = 0, flach = 1 } = {}) {
    n = LEICHT ? Math.floor(n * 0.42 + Math.random()) : Math.floor(n + Math.random()); for (let i = 0; i < n; i++) { let a = Math.random() * TAU, y = Math.random() * 2 - 1, h = Math.sqrt(1 - y * y), x = Math.cos(a) * h, z = Math.sin(a) * h; const q = r * Math.cbrt(Math.random()), px = p.x + x * q, py = p.y + y * q * flach, pz = p.z + z * q, w = v * (1 - streu + streu * Math.random() * 1.6); if (dir) { x = dir.x + x * kegel; y = dir.y + y * kegel; z = dir.z + z * kegel; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; }
      const s = gr * wurf(0.65, 1.35); this.funken.neu(px, py, pz, x * w, y * w * (dir ? 1 : flach), z * w, leben * wurf(0.6, 1.25), s, s * gr1, g, zug, art, th, Math.random() * TAU, wurf(-dreh, dreh), kraft, zieh, wob * wurf(0.4, 1.4), boden, vor ? vor * Math.random() : 0); }
  }
  // Rauch, Dunst, Staub: licht 0 = matt in der Rauchfarbe, 1 = glühend
  dunst(p, n, { th = 0, v = 0.6, dir = null, kegel = 1, r = 0.2, leben = 1.2, gr = 0.4, gr1 = 2.4, g = -0.3, zug = 1.6, kraft = 0.6, licht = 0, boden = null, vor = 0 } = {}) {
    n = LEICHT ? Math.floor(n * 0.4 + Math.random()) : Math.floor(n + Math.random()); for (let i = 0; i < n; i++) { let a = Math.random() * TAU, y = Math.random() * 2 - 1, h = Math.sqrt(1 - y * y), x = Math.cos(a) * h, z = Math.sin(a) * h; const q = r * Math.sqrt(Math.random()), px = p.x + x * q, py = p.y + Math.abs(y) * q * 0.6, pz = p.z + z * q, w = v * wurf(0.5, 1.4); if (dir) { x = dir.x + x * kegel; y = dir.y + y * kegel; z = dir.z + z * kegel; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; } const s = gr * wurf(0.7, 1.3); this.schwaden.neu(px, py, pz, x * w, y * w, z * w, leben * wurf(0.7, 1.25), s, s * gr1, g, zug, licht, th, Math.random() * TAU, wurf(-0.6, 0.6), kraft, 0, 0, boden ?? this.H(px, pz), vor * Math.random()); }
  }
  // Trümmer: springen vom Boden ab, lösen sich dann glühend auf
  bruch(name, p, n, { kraft = 5, gr = 0.2, weit = 0.3, hoch = 1, th = 0, glut = 1, dir = null, leben = 1.2 } = {}) { n = this.n(n); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * weit, v = kraft * wurf(0.35, 1); this.stuecke.push({ name, p: V(p.x + Math.cos(a) * r, p.y + 0.08, p.z + Math.sin(a) * r), vx: Math.cos(a) * v * 0.62 + (dir?.x || 0) * v, vy: v * wurf(0.75, 1.25) * hoch, vz: Math.sin(a) * v * 0.62 + (dir?.z || 0) * v, ax: V(wurf(-1, 1), wurf(-1, 1), wurf(-1, 1)).normalize(), w: wurf(5, 14), r: Math.random() * TAU, s: gr * wurf(0.45, 1.3), t: 0, l: leben * wurf(0.75, 1.3), th, glut }); } if (this.stuecke.length > (LEICHT ? 60 : 160)) this.stuecke.splice(0, this.stuecke.length - (LEICHT ? 60 : 160)); }
  truemmer(dt) { if (!this.stuecke.length) return; this.stuecke = this.stuecke.filter(b => (b.t += dt) < b.l); for (const b of this.stuecke) { b.vy -= 13 * dt; b.p.x += b.vx * dt; b.p.y += b.vy * dt; b.p.z += b.vz * dt; const y = this.H(b.p.x, b.p.z) + b.s * 0.35; if (b.p.y < y && b.vy < 0) { b.p.y = y; b.vy *= -0.32; b.vx *= 0.55; b.vz *= 0.55; b.w *= 0.5; } b.r += b.w * dt; const k = b.t / b.l; this.m(b.name, b.p, Q2.setFromAxisAngle(b.ax, b.r), b.s, 1 - weich(0.55, 1, k), b.glut * (1.3 - k), 0, b.th); } }
  // Blitz von a nach b: gezackt, jedes Bild neu, mit Ästen
  blitz(a, b, breite, th, { zack = 0.16, kraft = 1, aeste = 2, n = 0 } = {}) {
    const d = V().subVectors(b, a), l = d.length(); if (l < 0.02) return; n ||= Math.min(q2(16, 9), 4 + Math.round(l * 1.8)); const P = [a.clone()], x = V().crossVectors(d, Math.abs(d.y) > l * 0.9 ? V(1, 0, 0) : UP).normalize(), y = V().crossVectors(d, x).normalize(), z0 = Math.min(zack * l * 0.55, zack * 1.8); let ax = 0, ay = 0;
    for (let i = 1; i < n; i++) { const u = i / n, h = Math.sin(u * Math.PI); ax = ax * 0.4 + wurf(-1, 1); ay = ay * 0.4 + wurf(-1, 1); P.push(a.clone().addScaledVector(d, u + wurf(-0.25, 0.25) / n).addScaledVector(x, ax * z0 * h).addScaledVector(y, ay * z0 * h)); } P.push(b.clone()); this.band(P, breite, th, 1, kraft);
    for (let q = 0; q < aeste; q++) { const i = 1 + Math.floor(Math.random() * (n - 1)), o = P[i], w = l * wurf(0.12, 0.3), r = V(wurf(-1, 1), wurf(-1, 1), wurf(-1, 1)).normalize().addScaledVector(d, 0.7 / l).normalize(), A = [o]; for (let j = 1; j < 5; j++) A.push(o.clone().addScaledVector(r, w * j / 4).add(V(wurf(-1, 1), wurf(-1, 1), wurf(-1, 1)).multiplyScalar(w * 0.13))); this.band(A, (u) => breite * 0.6 * (1 - u), th, 1, kraft * 0.8); }
  }
  // Schweif eines Geschosses: merkt sich den Weg
  spur(f, name, p, laenge = 14, abstand = 0.05) { const L = f.z[name] ||= []; if (!L.length || L[0].distanceTo(p) > abstand) { L.unshift(p.clone()); if (L.length > laenge) L.pop(); } return L.length > 1 ? [p.clone(), ...L] : null; }
  fern(p) { const c = this.view.ctx.camera.getWorldPosition(S1); return Math.hypot(c.x - p.x, c.z - p.z); }
  beben(p, r, k) { const d = this.fern(p); if (d < r + 8) this.view.ctx.shake(k * klemm(1.2 - d / (r + 8), 0.2, 1)); }
  licht(p, th, l = 0.2) { this.view.ctx.flash?.(p, typeof th === 'number' ? Object.values(WELT)[th][0] : th, l); }
  // Muster aller Shader zum Vorwärmen (warm.js)
  proben() { return [this.gruppe]; }
}
export const Q = { a: Q1, b: Q2, e: (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(E1.set(x, y, z, o)), achse: (a, w) => new THREE.Quaternion().setFromAxisAngle(a, w), von: (a, b) => new THREE.Quaternion().setFromUnitVectors(a, b), mal: (...L) => { const q = new THREE.Quaternion(); for (const x of L) q.multiply(x); return q; } };
