// Sternenwerk: plastische Bedienflächen aus Gold, Email und Edelstein (Kits sternenwerk.glb und sternenwerk_mobil.glb).
// Die Zeichenfläche (Canvas) bleibt, wie sie ist: Schrift, Farben, Zeichen. Dieses Modul stellt sie in Raum:
//  - Himmelsscheibe hinter Glas mit Sternen in drei Tiefen, davor die Schrift, rundherum der Rahmen mit Astrolabium, Monden und Steinen.
//  - Jeder gezeichnete Knopf (control.js meldet ihn an) wird ein Körper mit Goldrand: Die Stirnseite trägt seinen Ausschnitt der Zeichnung, er hebt sich beim Zeigen
//    und sinkt beim Drücken. Das rechnet der Shader, die Zeichnung muss dafür nicht neu gemalt werden (spart auf der Brille bei jedem Zeigen mehrere Bilder zu 1,7 Mio. Punkten).
//  - Runensiegel, Zierpunkte und Balken werden Goldringe, geschliffene Steine und Glasröhren.
// Ein Stück = ein Netz = ein Zeichenaufruf; Gleiches je Tafel in einem Aufruf (Instanzen). Glanz kommt aus einer gedachten Werkstatt mit Fenstern und Kerzen (kleine Würfeltextur),
// nicht aus den Lichtern der Ebene: Eine Tafel ist überall gleich gut zu lesen. Fehlt das Kit, bleibt alles bei den flachen Tafeln.
import * as THREE from 'three';
import { lader } from './lader.js';
import { NAH, ladeNahbild } from './nahbild.js';

const TAU = Math.PI * 2, MAXT = 40, SW = { an: false, leicht: false, st: {}, um: null, himmel: null, uhr: { value: 0 } };
export const werkDa = () => SW.an, werkStueck = (n) => SW.st[n];

export async function ladeSternenwerk(leicht) {
  if (SW.an) return;
  try {
    const g = await lader.loadAsync('assets/sternenwerk' + (leicht ? '_mobil' : '') + '.glb'); SW.leicht = !!leicht; if (leicht) await ladeNahbild(true);
    g.scene.traverse(o => { if (o.isMesh && o.userData.mass) { const geo = o.geometry; SW.st[o.name.replace('SW_', '')] = { geo, ...o.userData }; } });
    SW.um = umgebung(); SW.himmel = himmel(leicht ? 256 : 512); SW.an = !!SW.st.Rahmen;
  } catch (e) { console.warn('Sternenwerk fehlt, die Tafeln bleiben flach', e); }
}
// einmal je Bild: Uhr stellen und alle sichtbaren Tafeln bewegen
const TAFELN = [], ort = new THREE.Vector3();
export function werkTakt(dt, t, auge) {
  SW.uhr.value = t % 3600;
  for (let i = 0; i < TAFELN.length; i++) { const w = TAFELN[i], m = w.panel.mesh; if (!m.visible || !m.parent?.visible) { w.weg_ = true; continue; } ort.setFromMatrixPosition(m.matrixWorld); w.update(dt, w.vorn ? 1 : ort.distanceTo(auge)); w.weg_ = false; }
}

// ---- gedachte Umgebung: dunkle Sternwarte mit großem Fenster oben, kühlem Streifen links, Kaminschein rechts unten und ein paar Kerzen. Wert in sRGB, im Shader quadriert.
function umgebung() {
  const N = 64, dirs = [(u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v], (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]];
  const st = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, KERZEN = [[0.75, 0.25, 0.6], [-0.7, 0.05, 0.7], [0.2, -0.35, 0.9], [-0.35, 0.5, 0.8], [0.9, -0.1, 0.1], [-0.95, 0.3, 0.05]];
  const farbe = (d) => {
    const l = Math.hypot(...d), x = d[0] / l, y = d[1] / l, z = d[2] / l, h = y * 0.5 + 0.5; let r = 0.10 + 0.26 * h, g = 0.10 + 0.27 * h, b = 0.17 + 0.36 * h;
    const boden = st(-y, 0.05, 0.8); r += 0.26 * boden; g += 0.13 * boden; b += 0.02 * boden;
    const fx = x / Math.max(0.2, y), fz = (z - 0.25) / Math.max(0.2, y), f = y > 0.15 ? st(0.85, 0.62, Math.abs(fx) * 0.62) * st(1.0, 0.70, Math.abs(fz)) : 0, sprosse = 1 - 0.75 * st(0.07, 0.03, Math.abs(fx)) - 0.5 * st(0.06, 0.02, Math.abs(fz)); r += f * sprosse * 0.98; g += f * sprosse * 0.93; b += f * sprosse * 0.82;
    const li = st(0.16, 0.05, Math.abs(x + 0.82)) * st(-0.5, -0.2, y) * st(0.75, 0.4, y); r += li * 0.42; g += li * 0.62; b += li * 0.80;
    const re = st(0.30, 0.0, Math.hypot(x - 0.62, y + 0.42, (z - 0.65) * 0.6)); r += re * 0.95; g += re * 0.55; b += re * 0.20;
    for (const k of KERZEN) { const q = Math.hypot(...k), w = (x * k[0] + y * k[1] + z * k[2]) / q, c = st(w, 0.975, 0.995); r += c * 0.9; g += c * 0.76; b += c * 0.48; }
    return [r, g, b];
  };
  const bilder = dirs.map(f => { const a = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = farbe(f((i + 0.5) / N * 2 - 1, (j + 0.5) / N * 2 - 1)), k = (j * N + i) * 4; for (let q = 0; q < 3; q++) a[k + q] = Math.min(255, c[q] * 255); a[k + 3] = 255; } const t = new THREE.DataTexture(a, N, N); t.needsUpdate = true; return t; });
  const t = new THREE.CubeTexture(bilder); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// ---- Sternenkachel: r = feine Sterne, g = helle Sterne mit Strahlen, b = Nebel, a = Linien der Sternbilder
function himmel(N) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), aus = new Uint8Array(N * N * 4); let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, k = N / 512;
  const malen = (fn, kanal) => { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.save(); g.translate(dx, dy); g.scale(k, k); fn(); g.restore(); } const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) aus[i * 4 + kanal] = d[i * 4]; };
  const punkte = (n, f) => Array.from({ length: n }, () => f()), fein = punkte(260, () => [r() * 512, r() * 512, 0.5 + r() * 0.9, 0.25 + r() * 0.75]), hell = punkte(26, () => [r() * 512, r() * 512, 1.6 + r() * 2.2, 0.55 + r() * 0.45]);
  malen(() => { for (const [x, y, d, h] of fein) { g.fillStyle = `rgba(255,255,255,${h})`; g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill(); } }, 0);
  malen(() => { for (const [x, y, d, h] of hell) { const a = g.createRadialGradient(x, y, 0, x, y, d * 5); a.addColorStop(0, `rgba(255,255,255,${h})`); a.addColorStop(0.18, `rgba(255,255,255,${h * 0.35})`); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(x - d * 5, y - d * 5, d * 10, d * 10); g.fillStyle = `rgba(255,255,255,${h * 0.7})`; for (const [w, l] of [[0, 7], [Math.PI / 2, 7], [Math.PI / 4, 3.4], [-Math.PI / 4, 3.4]]) { g.save(); g.translate(x, y); g.rotate(w); g.beginPath(); g.moveTo(-d * l, 0); g.quadraticCurveTo(0, d * 0.35, d * l, 0); g.quadraticCurveTo(0, -d * 0.35, -d * l, 0); g.fill(); g.restore(); } } }, 1);
  const wolken = punkte(46, () => [r() * 512, r() * 512, 50 + r() * 110, 0.05 + r() * 0.13]); malen(() => { for (const [x, y, d, h] of wolken) { const a = g.createRadialGradient(x, y, 0, x, y, d); a.addColorStop(0, `rgba(255,255,255,${h})`); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(x - d, y - d, d * 2, d * 2); } }, 2);
  const bild = [[[60, 90], [110, 70], [150, 110], [205, 98], [240, 140], [205, 98], [190, 50]], [[330, 60], [372, 96], [420, 80], [452, 128], [410, 160], [372, 96]], [[90, 300], [130, 340], [120, 396], [176, 420], [214, 372], [176, 330], [130, 340]], [[320, 300], [360, 270], [414, 292], [440, 344], [404, 392], [350, 380], [320, 300]], [[250, 230], [280, 250], [300, 215]]];
  malen(() => { g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 1.1; for (const b of bild) { g.beginPath(); b.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); for (const p of b) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, TAU); g.fill(); } } }, 3);
  const t = new THREE.DataTexture(aus, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- Shader. Arten je Ecke wie in Quelle/schmiede.py
const VERT = `
attribute vec4 _zbf; attribute vec4 _zbt;
#ifdef PLATTE
attribute vec4 aR, aZ, aF;      // aR: x y Breite Höhe · aZ: Grundhöhe, Zeigen, Drücken, Zustand · aF: Farbe des Steins, Art
#else
uniform vec4 uTeil[${MAXT * 3}];
#endif
uniform float uM, uT, uVorn, uWelt, uAuf, uTief; uniform vec4 uBild;
varying vec4 vF; varying vec3 vN, vE, vP; varying vec4 vX; varying float vArt; varying vec4 vI;
float h11(float x) { return fract(sin(x * 127.1) * 43758.5453); }
void main() {
  vec3 p = position * uM, n = normal; int art = int(_zbt.y + 0.5); float a = _zbt.z / 255.0, b = _zbt.w / 255.0; vF = vec4(_zbf.rgb * _zbf.rgb, _zbf.a); vArt = _zbt.y; vX = vec4(a, b, 0.0, 0.0); vI = vec4(0.0);
#ifdef KARTE
  vec2 sz = art == 4 ? normal.xy * 1.41421 * b * 0.128 : vec2(0.0); p.xy -= sz;   // q des Lichtscheins: Halbmesser / 0.128
#endif
#ifdef PLATTE
  vI = vec4(aF.rgb, aZ.w);
  #if PLATTE == 1        // Knopf und Zeile: Anker auf Breite und Höhe ziehen
    vec2 an = vec2(a, b) * 2.0 - 1.0; if (abs(an.x) < 0.1) an.x = 0.0; if (abs(an.y) < 0.1) an.y = 0.0; float k = clamp(aR.w / 0.066, 0.42, 1.25), flach = aF.w > 0.5 ? (aF.w > 1.5 ? 0.62 : 0.34) : 1.0;
    if (art == 11 && aF.w > 0.5 || art == 10 && an.y == 0.0 && aF.w > 0.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
    if (art == 11 || an.y == 0.0) p.xy *= 1.0 + 0.16 * aZ.y;
    p = vec3(aR.xy + an * aR.zw * 0.5 * (1.0 + 0.010 * aZ.y - 0.012 * aZ.z) + p.xy * k * (flach < 0.5 ? 0.46 : flach < 0.9 ? 0.9 : 0.80), p.z * k * flach + aZ.x + k * (0.0060 * aZ.y - 0.0052 * aZ.z)); vX = vec4((p.xy - aR.xy) / aR.zw, aZ.y, aZ.z);
  #elif PLATTE == 2      // Siegel und Stein: Mitte und Radius
    float w = a > 0.5 ? uT * 0.16 * (1.0 + 5.0 * aZ.y) + aR.x * 40.0 : 0.0, cw = cos(w), sw = sin(w); p.xy = mat2(cw, sw, -sw, cw) * p.xy; n.xy = mat2(cw, sw, -sw, cw) * n.xy; p = vec3(aR.xy, aZ.x) + p * aR.z; vX.zw = aZ.yz;
    #ifdef KARTE
    sz *= aR.z; if (art == 4) vF.rgb = aF.rgb * vF.rgb;
    #endif
  #else                  // Glasröhre: Länge über Anker
    float an = a * 2.0 - 1.0, r = aR.w * 0.5; p = vec3(aR.x + an * (aR.z * 0.5) + p.x * r, aR.y + p.y * r, aZ.x + p.z * r * 0.75); vX = vec4((p.x - aR.x) / aR.z + 0.5, position.y * uM, aZ.y, aR.z / aR.w);
  #endif
#else
  int k = int(_zbt.x + 0.5) * 3; if (uBild.z > 0.5 && art == 10 && k == 0 && p.z < -0.0108 && length(p.xy) < 0.25) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }   // alter Stern der Rückseite: zeichnet jetzt rueckseite()
  if (art == 12) { float f = fract(uT * (0.05 + 0.05 * h11(a * 3.1)) + a * 7.0), u = h11(a) * 2.0 - 1.0, s = h11(a * 5.7) > 0.5 ? 1.0 : -1.0; bool q = h11(a * 9.3) > 0.42; vec2 c = q ? vec2(u * uBild.x * 1.06, s * uBild.y * 1.05) : vec2(s * uBild.x * 1.05, u * uBild.y * 1.06);
    p = p * sin(f * 3.14159) * (0.8 + 0.6 * sin(uT * 5.0 + a * 60.0)) * uAuf + vec3(c + vec2(sin(uT * 0.7 + a * 30.0) * 0.012, f * 0.09), 0.02 + f * 0.05 * (0.4 + h11(a * 2.9))); }
  vec4 q = vec4(p, 1.0); p = vec3(dot(uTeil[k], q), dot(uTeil[k + 1], q), dot(uTeil[k + 2], q)); if (art != 4) n = vec3(dot(uTeil[k].xyz, n), dot(uTeil[k + 1].xyz, n), dot(uTeil[k + 2].xyz, n));
#endif
  vP = p; vec4 w4 = modelMatrix * vec4(p, 1.0); vec3 e = cameraPosition - w4.xyz; mat3 m3 = mat3(modelMatrix);
  #ifdef KARTE
  if (art == 4) { w4 += vec4((sz.x * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) + sz.y * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])) * length(m3[0]), 0.0); e = cameraPosition - w4.xyz; }   // Lichtschein dreht sich zum Auge
  #endif
  #if defined(PLATTE) && !defined(KARTE)
  if (dot(e, m3[2]) < 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }   // von hinten verdeckt die Rückplatte die Knöpfe; ihre Zargen stünden sonst durch
  #endif
  if (uWelt > 0.5) { vN = normalize(m3 * n); vE = e; } else { vN = n; vE = e * m3; }
  if (art == 4) vN = normal * 1.41421;
  gl_Position = projectionMatrix * viewMatrix * w4; if (uVorn > 0.5) gl_Position.z = gl_Position.w * (0.02 * (gl_Position.z / gl_Position.w + 1.0) - 1.0 + uTief);
}`;
// Vor alles andere: Die Tiefe der Tafel wird in die vordersten zwei Hundertstel gedrückt. Unter sich bleibt die Reihenfolge echt, Wände und Büsche verdecken nichts.
export const VORN = 'gl_Position.z = gl_Position.w * (0.02 * (gl_Position.z / gl_Position.w + 1.0) - 1.0);';

const FRAG = `
uniform samplerCube uUm; uniform sampler2D uHimmel, uBlatt, uNah; uniform float uT, uAuf, uHell, uWach, uPuls; uniform vec4 uBild, uStand; uniform vec3 uTon, uStein, uFA, uFB, uFC; uniform vec4 uNeig;
varying vec4 vF; varying vec3 vN, vE, vP; varying vec4 vX; varying float vArt; varying vec4 vI;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 um(vec3 r, float rau) { vec3 c = textureCube(uUm, r, rau).rgb; return c * c; }
// Flüssigkeit in einer Glasröhre: x quer (−1…1), y längs (0…1), f Füllung, c Farbe, l Länge zu Breite
vec3 saft(float x, float y, float f, vec3 c, float l, vec3 n, vec3 e, float kipp, float unruh) {
  float w = f + (kipp * x + unruh * (0.55 * sin(x * 2.4 + uT * 5.0) + 0.22 * sin(x * 4.6 - uT * 7.3))) / l + 0.10 * (1.0 - sqrt(max(0.0, 1.0 - x * x))) / l, d = (w - y) * l, rand = fwidth(d) + 1e-4;
  float voll = smoothstep(-rand, rand, d) * step(0.002, f), mitte = sqrt(max(0.0, 1.0 - x * x));
  vec2 u = vec2(x * 1.6 + sin(y * l * 0.7 + uT * 0.6) * 0.3, y * l * 0.55 - uT * 0.32); vec4 h = texture2D(uHimmel, u * 0.22 + 0.13), h2 = texture2D(uHimmel, u * vec2(0.31, 0.19) - vec2(0.07, uT * 0.02));
  float schlier = smoothstep(0.10, 0.62, h.b + h2.b * 0.8), blase = 0.0; for (int i = 0; i < 2; i++) { float s = 2.2 + float(i) * 1.7; vec2 g = vec2(x * s * 0.8 + float(i) * 0.37, y * l * s * 0.8 - uT * (0.7 + 0.35 * float(i))), z = floor(g), q = fract(g) - 0.5; float r = h21(z + float(i) * 9.0); q -= vec2(r - 0.5, h21(z.yx + 3.0) - 0.5) * 0.5 + vec2(0.08 * sin(uT * 3.0 + r * 40.0), 0.0); float o = length(q), g0 = 0.05 + 0.13 * r; blase += step(0.62, r) * (smoothstep(g0, g0 - 0.03, o) * 0.35 + smoothstep(0.03, 0.0, abs(o - g0 + 0.02)) * 0.8); }
  vec3 s = c * (0.20 + 0.75 * mitte + 0.9 * schlier * mitte) + c * c * 0.9 * mitte + mix(c, vec3(1.0), 0.45) * blase * mitte; s += mix(c, vec3(1.0), 0.6) * smoothstep(0.16, 0.0, d) * 0.9 * mitte;   // heller Spiegel an der Oberfläche
  vec3 leer = vec3(0.010, 0.016, 0.034) + c * 0.045 * mitte; vec3 g = mix(leer, s, voll); vec3 r = reflect(-e, n); float fr = pow(1.0 - max(0.0, dot(n, e)), 3.0);
  return g + um(r, 0.4) * (0.05 + 0.55 * fr) + vec3(1.0) * (smoothstep(0.10, 0.0, abs(x + 0.52)) * 0.20 + smoothstep(0.05, 0.0, abs(x - 0.66)) * 0.10);
}
#ifndef PLATTE
// Rückseite einer Tafel: nachtblauer Lack mit goldener Sternkarte. Strahlenstern, Gradring, Mondbahn, Eckbögen und Rautenband sind gerechnet, also aus jeder Nähe scharf; ein Licht läuft um den Gradring.
float strich(float d, float w, float x) { return smoothstep(w + x, w - x, abs(d)) * min(1.0, w / x + 0.25); }
vec3 rueckseite(vec2 p, vec3 e) {
  float x = max(fwidth(p.x), fwidth(p.y)) * 0.7 + 1e-5, m = 0.0, r = length(p), w = atan(p.x, p.y) / 6.2831853; vec2 au = uBild.xy + 0.046, q = au - abs(p), ku = vec2(0.0); float ra = min(q.x, q.y);
  // Leiste am Rand, zwei Linien, dazwischen Rauten und Perlen
  float le = smoothstep(0.0135 + x, 0.0135 - x, ra); ku += (q.x < q.y ? vec2(sign(p.x), 0.0) : vec2(0.0, sign(p.y))) * (ra - 0.007) / 0.0065 * -0.8 * le; m = max(le, max(strich(ra - 0.0200, 0.0011, x), strich(ra - 0.0480, 0.0011, x)));
  float lg = q.x < q.y ? p.y : p.x, hl = (q.x < q.y ? uBild.y : uBild.x) - 0.002, n = floor(hl / 0.026), s = lg / hl * n, f = abs(fract(s) - 0.5) * 2.0 * 0.5 * hl / n, g = abs(fract(s + 0.5) - 0.5) * hl / n; bool ecke = max(q.x, q.y) < 0.062;
  float ro = smoothstep(x, -x, f * 0.75 + abs(ra - 0.034) - 0.0085); if (!ecke) { m = max(m, max(ro * (1.0 - smoothstep(x, -x, f * 0.75 + abs(ra - 0.034) - 0.0042)), smoothstep(0.0021 + x, 0.0021 - x, length(vec2(g, ra - 0.034))))); }
  // Ecken: Stern im Band, dahinter drei Bögen mit Strahlen
  vec2 eb = q - 0.034; float el = length(eb), ew = abs(fract(atan(eb.y, eb.x) / 6.2831853 * 4.0 + 0.5) - 0.5) * 2.0; if (ecke) m = max(m, smoothstep(x, -x, el - mix(0.0125, 0.0035, pow(ew, 0.55))));
  vec2 ei = q - 0.048; float ea = length(ei); if (ei.x > 0.0 && ei.y > 0.0 && ea < 0.112) { float sw = atan(ei.y, ei.x) / 1.5707963 * 9.0, sq = fract(sw) - 0.5, lang = mod(floor(sw), 2.0) < 0.5 ? 0.108 : 0.088, br = 0.42 * (1.0 - smoothstep(0.064, lang, ea)) * step(ea, lang); float st = step(0.064, ea) * smoothstep(x, -x, (abs(sq) - br) * ea * 0.1745);
    m = max(m, max(max(strich(ea - 0.052, 0.0014, x), strich(ea - 0.060, 0.0007, x)), max(st, smoothstep(0.0022 + x, 0.0022 - x, length(vec2((abs(fract(sw) - 0.5) - 0.5) * ea * 0.1745, ea - 0.074)))))); m = max(m, smoothstep(x, -x, ea - 0.030 + 0.011 * abs(sin(sw * 3.1415927)))); vec2 qu = vec2(-ei.y, ei.x) / max(ea, 1e-3) * sign(p) * -1.0; ku += qu * clamp(sq * ea * 0.17 / x, -1.0, 1.0) * 0.75 * st; }
  // Strahlenstern: jede Zacke hat eine helle und eine dunkle Flanke
  if (r < 0.215) { float z = w * 16.0, i = floor(z + 0.5), d = abs(z - i) * 2.0, lang = mod(i, 4.0) < 0.5 ? 0.200 : mod(i, 2.0) < 0.5 ? 0.165 : 0.118, gr = 0.050, rad = lang * gr / mix(gr, lang, d); float st = smoothstep(x * 0.8, -x * 0.8, (r - rad) * 0.35); m = max(m, st); float a0 = (i + clamp((z - i) * r * 0.39 / x, -1.0, 1.0) * min(1.0, (0.5 - abs(z - i)) * r * 0.39 / x + 0.15) * 3.3) / 16.0 * 6.2831853; ku += vec2(sin(a0), cos(a0)) * 0.55 * st; }
  // Ringe, Gradteilung, Mondbahn mit acht Monden
  float g1 = strich(r - 0.2350, 0.0050, x); ku += p / max(r, 1e-3) * (r - 0.2350) / 0.0050 * 0.7 * g1; m = max(m, max(g1, max(strich(r - 0.2520, 0.0008, x), max(strich(r - 0.2800, 0.0012, x), strich(r - 0.3360, 0.0008, x) * step(0.022, abs(fract(w * 8.0 + 0.5) - 0.5) * 6.2831853 * 0.336 / 8.0)))));
  float t1 = abs(fract(w * 72.0 + 0.5) - 0.5) / 72.0 * 6.2831853 * r, t2 = abs(fract(w * 12.0 + 0.5) - 0.5) / 12.0 * 6.2831853 * r; if (r > 0.2520 && r < 0.2800) m = max(m, max(strich(t1, 0.0006, x) * step(0.2690, r), strich(t2, 0.0013, x)));
  float mi = floor(w * 8.0 + 0.5), ma = mi / 8.0 * 6.2831853, ph = mi / 4.0; vec2 mp = p - vec2(sin(ma), cos(ma)) * 0.336; float md = length(mp), ms = sqrt(max(0.0, 0.0150 * 0.0150 - mp.y * mp.y)); if (md < 0.024) { float voll = smoothstep(0.0150 + x, 0.0150 - x, md), an = abs(ph) < 0.01 ? 1.0 : abs(ph) > 0.99 ? 0.0 : smoothstep(-x, x, sign(ph) * mp.x + ms * (1.0 - 2.0 * abs(ph))); m = max(m * step(0.0165, md), max(voll * an, strich(md - 0.0150, 0.0010, x))); ku += mp / 0.015 * 0.7 * voll * an; }
  // Lack: Tiefe zur Mitte, Sternenstaub und zarte Sternbilder aus der Himmelstafel
  vec4 h = texture2D(uHimmel, p * 1.15 + 0.21); float fk = 0.6 + 0.4 * sin(uT * 1.6 + (p.x + p.y * 1.7) * 55.0); vec3 lack = mix(vec3(0.012, 0.030, 0.082), vec3(0.004, 0.010, 0.030), smoothstep(0.05, 0.52, r)); lack += vec3(0.02, 0.07, 0.13) * h.b * h.b * 0.35 + vec3(1.0, 0.84, 0.52) * (h.r * h.r * 0.30 + h.g * h.g * 0.55 * fk) + vec3(0.75, 0.55, 0.25) * h.a * 0.14;
  vec3 no = normalize(vec3(ku, -1.0)), nl = vec3(0.0, 0.0, -1.0), rf = reflect(-e, no), rl = reflect(-e, nl); vec3 sp = vec3(0.92, 0.56, 0.135), u = um(rf, 1.4), am = um(no, 4.5), gw = vec3(0.3, 0.55, 0.15); u = mix(vec3(dot(u, gw)), u, 0.35); am = mix(vec3(dot(am, gw)), am, 0.25); vec3 go = sp * (am * 1.15 + 0.05) + sp * u * 1.5 + vec3(1.0, 0.86, 0.55) * u * u * 0.5;
  lack = lack * (0.8 + 1.4 * um(nl, 4.5)) + um(rl, 1.4) * (0.045 + 0.95 * pow(1.0 - max(0.0, dot(nl, e)), 5.0)) * 0.8;
  float la = fract(w - uT * 0.05), lauf = exp(-la * 16.0) + exp(-(1.0 - la) * 180.0); go += vec3(0.25, 0.85, 1.0) * lauf * 1.3 * smoothstep(0.225, 0.235, r) * smoothstep(0.290, 0.280, r); lack += vec3(0.03, 0.18, 0.26) * lauf * smoothstep(0.236, 0.250, r) * smoothstep(0.284, 0.272, r);
  return mix(lack * (1.0 - 0.35 * smoothstep(0.020, 0.0, abs(ra - 0.014)) * (1.0 - le)), go, clamp(m, 0.0, 1.0));
}
#endif
void main() {
  int art = int(vArt + 0.5); vec3 e = normalize(vE), n = normalize(vN), c = vF.rgb; float g = vF.a, al = 1.0;
#ifdef SCHEIN
  float l = length(vN.xy), s = exp(-l * l * 4.5) - 0.011; vec2 st = abs(vN.xy); s += 0.55 * exp(-min(st.x, st.y) * 34.0) * max(0.0, 1.0 - l) * max(0.0, 1.0 - l); gl_FragColor = vec4(c * max(0.0, s) * (0.75 + 0.25 * sin(uT * 2.1 + vX.x * 9.0)) * uHell * uAuf * uPuls, 1.0);
#else
  #ifdef NARBUNG
  if (art == 15) { vec3 nk = texture2D(uNah, vP.xy * 9.0 + vP.z * 5.0).rgb, qx = normalize(cross(vec3(0.02, 1.0, 0.03), n)); c *= 0.35 + 1.235 * nk.b; n = normalize(n + (qx * (nk.r - 0.5) + cross(n, qx) * (nk.g - 0.5)) * 1.5); }   // Narbung des Buchleders
  #endif
  float ne = max(0.0, dot(n, e)); vec3 r = reflect(-e, n);
  if (art == 10 || art == 0) {
    #ifndef PLATTE
    if (vX.y > 0.75) {   // Perlstab, Kordel und Blattkante der Leiste (gleiche Rechnung wie relief() in schmiede.py)
      vec2 d2 = abs(vP.xy) - uBild.xy; bool quer = d2.y > d2.x; float x = max(d2.x, d2.y), a = quer ? vP.x : vP.y, L = quer ? uBild.x * 2.0 : uBild.y * 2.0, sx = quer ? sign(vP.y) : sign(vP.x), da = 0.0, dx = 0.0, ho = 0.6;
      float weich = smoothstep(0.75, 0.15, max(fwidth(vP.x) + fwidth(vP.y), 0.0) / 0.0066); float n1 = floor(L / 0.0066 + 0.5), n2 = floor(L / 0.0128 + 0.5), n3 = floor(L / 0.0105 + 0.5);
      if (x < 0.0075) { float q = (fract(a / L * n1) - 0.5) * 2.0, y = (x - 0.0038) / 0.0036, rr = q * q + y * y; da = q * 1.25; dx = y * 0.8; ho = rr < 1.0 ? 1.0 - 0.45 * rr : 0.06; if (rr > 1.0) { da = 0.0; dx = 0.0; } }
      else if (x > 0.0215 && x < 0.0335) { float q = fract(a / L * n2 + (x - 0.0275) * 62.0 * sx * (quer ? 1.0 : -1.0)); da = -cos(q * 3.14159) * 0.95; dx = -da * 0.8; ho = 0.15 + 0.85 * sin(q * 3.14159); }
      else if (x > 0.0350) { float q = (fract(a / L * n3) - 0.5) * 2.0; da = q * 0.9 - sign(q) * smoothstep(0.22, 0.0, abs(q)) * 0.9; ho = 0.85 - 0.6 * abs(q) - 0.5 * smoothstep(0.18, 0.0, abs(q)); }
      n = normalize(n + (quer ? vec3(da, dx * sx, 0.0) : vec3(dx * sx, da, 0.0)) * 0.9 * weich); ho = mix(0.62, ho, weich); r = reflect(-e, n); ne = max(0.0, dot(n, e)); c = mix(vec3(0.130, 0.050, 0.010), mix(vec3(0.760, 0.456, 0.107), vec3(1.0, 0.768, 0.352), smoothstep(0.7, 1.0, ho)), smoothstep(0.0, 0.7, ho));
    }
    #endif
    vec3 spek = art == 10 ? c : mix(vec3(0.55, 0.62, 0.74), vec3(0.95), g) * (0.25 + 0.75 * c); vec3 u = um(r, 3.2 - 2.6 * g); float fr = pow(1.0 - ne, 4.0);
    float hu = dot(u, vec3(0.3, 0.55, 0.15)); u *= 0.35 + 1.5 * smoothstep(0.0, 0.42, hu); c = spek * (u * 1.9 + 0.075) + mix(spek, vec3(1.0), 0.62) * u * u * 0.85 + mix(spek, vec3(1.0), 0.5) * fr * u * 0.55; c += spek * vec3(1.0, 0.86, 0.6) * pow(max(0.0, dot(n, normalize(vec3(0.25 + 0.35 * sin(uT * 0.55), 0.62, 0.75)))), 60.0) * 0.8;
    c /= 1.0 + smoothstep(0.55, 0.92, 1.0 - abs(vN.z)) * 1.7 * max(0.0, max(c.r, c.g) - 0.30);   // Innenwände der Rahmen: von der Seite gesehen spiegeln sie das Licht als weißen Streifen, das dämpft diese Zeile
    #ifdef PLATTE
    #if PLATTE == 1
    float zu = vI.a; float he = dot(c, vec3(0.35, 0.5, 0.15)); c = zu > 1.5 ? c * 1.15 : zu > 0.8 ? c * vec3(0.76, 0.78, 0.84) : zu > 0.5 ? mix(vec3(he), c, 0.55) * vec3(0.40, 0.42, 0.46) : he * (zu > -0.5 ? vec3(0.30, 0.41, 0.58) : vec3(0.16, 0.22, 0.32));
    float hot = vX.z; c = mix(c, c * vec3(0.75, 1.35, 1.35) + vec3(0.02, 0.10, 0.10), hot * 0.75); c += vec3(0.35, 0.95, 0.90) * hot * smoothstep(0.86, 1.0, sin(uT * 3.2 - (vX.x + vX.y * 0.35) * 5.0)) * 0.55; if (zu > 1.5) c += vec3(1.0, 0.72, 0.32) * smoothstep(0.965, 1.0, sin(uT * 1.1 - (vX.x - vX.y * 0.3) * 3.0)) * 0.6;
    if (vI.r + vI.g + vI.b > 0.001 && zu < -1.5) c = c * 0.5 + vI.rgb * 0.55;
    #endif
    #endif
  } else if (art == 14 || art == 3 || art == 15) {
    vec3 u = um(r, art == 15 ? 4.5 : 0.8), f = um(n, 4.5); float fr = 0.045 + 0.95 * pow(1.0 - ne, 5.0); if (art == 14) c *= uTon; vec3 k = c;
    #ifndef PLATTE
    if (vX.y > 0.9 && art == 14) {   // Emailkehle: feiner Goldstaub, dazu läuft ein Licht um die Tafel
      float s = h21(floor(vP.xy * 520.0)); k += vec3(0.9, 0.75, 0.4) * step(0.965, s) * (0.25 + 0.35 * sin(uT * (1.0 + s * 2.0) + s * 900.0)) * 0.35; float la = fract(vX.x - uT * 0.045), lb = fract(vX.x + 0.5 - uT * 0.045), sp = exp(-la * 26.0) + exp(-lb * 26.0) + exp(-(1.0 - la) * 240.0) + exp(-(1.0 - lb) * 240.0); k += vec3(0.20, 0.95, 1.0) * sp * (0.35 + 0.65 * uWach) * 0.8 * uAuf; }
    #endif
    if (art == 3) k = c * mix(uTon * uTon * vec3(0.9, 0.95, 1.0) + 0.02, vec3(1.0), smoothstep(0.45, 0.95, c.g) * 0.55) * (1.5 + 0.5 * f.g) + c * smoothstep(0.93, 1.0, sin(vX.x * 7.0 - uT * 1.7 + vX.y * 3.0)) * 0.8;
    #ifndef PLATTE
    if (art == 14 && uBild.z > 0.5 && n.z < -0.9 && abs(vP.z + 0.0102) < 0.0004) { gl_FragColor = vec4(min(rueckseite(vP.xy, e) * uHell, vec3(4.0)), 1.0);
      #include <colorspace_fragment>
      return; }
    #endif
    c = k * (0.55 + 1.6 * f) + (art == 15 ? u * 0.05 * g : u * fr * 1.5 * (0.3 + 0.7 * g) + vec3(1.0) * pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.7, 0.8)))), 70.0) * 0.35);
  } else if (art == 11) {
    #ifdef PLATTE
    c *= vI.rgb; float an = vI.a;
    #else
    float an = 1.0; if (vX.y > 0.5) c *= uStein;
    #ifdef KARTE
    if (vX.y > 0.2 && vX.y < 0.4) { float r = uStand.x * 60.0 - vX.x * 60.0 + 0.5; an = clamp(r, 0.0, 1.0); c = mix(vec3(0.10, 0.13, 0.20), uFA * (1.0 + 0.8 * uStand.y * (0.5 + 0.5 * sin(uT * 7.0))), an); an = 0.35 + 0.65 * an; }   // Nebel-Timer: Stein für Stein
    #endif
    #endif
    vec3 t = refract(-e, n, 0.62); vec3 innen = um(normalize(t + vec3(0.0, 0.0, 0.55) * sin(uT * 0.4 + vX.x * 9.0) * 0.25), 1.2) + 0.35 * um(reflect(t, vec3(0.0, 0.0, 1.0)), 2.0); float fr = 0.06 + 0.94 * pow(1.0 - ne, 4.0), bl = pow(max(0.0, sin(dot(n, vec3(11.0, 17.0, 5.0)) * 3.0 + dot(e, vec3(23.0, 19.0, 7.0)) + uT * 0.9)), 14.0);
    c = (c * (0.22 + 1.9 * innen) + c * c * 0.5) * an + um(r, 0.0) * fr * 1.1 + mix(c, vec3(1.0), 0.65) * bl * 0.8 * an + c * (0.25 + 0.2 * sin(uT * 1.7 + vX.x * 6.28)) * an;
    #ifdef PLATTE
    #if PLATTE == 1
    c += vI.rgb * vX.z * 0.7;
    #endif
    #endif
  } else if (art == 9) {
    #ifdef PLATTE
    vec2 u = vP.xy / (uBild.xy * 2.0) + 0.5; vec4 b = texture2D(uBlatt, u); vec3 grund = vec3(0.020, 0.052, 0.105); c = mix(grund, b.rgb, b.a);
    float hot = vX.z, lauf = smoothstep(0.90, 1.0, sin((vX.x * 1.2 + vX.y * 0.25) * 3.0 - uT * 2.2)); c += c * hot * 0.22 + vec3(0.03, 0.20, 0.20) * hot * (0.35 + 0.65 * smoothstep(0.1, 0.5, max(abs(vX.x), abs(vX.y)))) + vec3(0.10, 0.30, 0.30) * hot * lauf; c *= 1.0 - 0.30 * vX.w; c += um(r, 1.5) * 0.030;
    if (vI.a < -1.5) c = c * 0.35 + vI.rgb * (0.75 + 0.35 * vX.y + 0.10 * sin(uT * 2.0 + vP.x * 30.0));
    #endif
  } else if (art == 2) {
    #ifdef PLATTE
    c = saft(vX.y, vX.x, vX.z, vI.rgb, vX.w * 0.5, n, e, 0.0, 0.10);
    #else
    float q = floor(vX.y * 255.0 / 64.0 + 0.5); if (q > 2.5) {   // liegender Balken; was eben verloren ging, glüht kurz nach
      c = saft(n.y, vX.x, uStand.x, uFA * uPuls, uStand.w, n, e, 0.0, 0.05 + uNeig.y); float gm = sqrt(max(0.0, 1.0 - n.y * n.y)); c += vec3(1.0, 0.70, 0.36) * step(uStand.x, vX.x) * smoothstep(uStand.y, uStand.y - 0.004, vX.x) * (0.25 + 0.75 * gm) * 0.75;
    } else {
    vec3 fa = q < 0.5 ? uFA : q < 1.5 ? uFB : uFC; float f = q < 0.5 ? uStand.x : q < 1.5 ? uStand.y : uStand.z; c = saft(n.x * 1.0, vX.x, f, fa * (q < 0.5 ? uPuls : 1.0), uStand.w, n, e, uNeig.x, 0.05 + uNeig.y); }
    #endif
  } else if (art == 13) {   // Himmelsscheibe: drei Tiefen hinter dem Glas, Mond- und Nebellicht, zarte Sternbilder
    vec2 v = -e.xy / max(0.25, e.z), u = vP.xy; vec4 a = texture2D(uHimmel, (u + v * 0.05) * 1.35 + vec2(uT * 0.0012, 0.0)); c = mix(vec3(0.0055, 0.0125, 0.0300), vec3(0.0120, 0.0360, 0.0640), smoothstep(-uBild.y, uBild.y, u.y));
    vec4 b = texture2D(uHimmel, (u + v * 0.16) * 0.8 + vec2(0.31, 0.12 - uT * 0.0008)); float fk = 0.55 + 0.45 * sin(uT * 1.3 + (u.x + u.y * 1.7) * 60.0);
    c += vec3(0.02, 0.13, 0.17) * a.b * a.b * 0.13 + vec3(0.11, 0.04, 0.22) * b.b * b.b * 0.17 + vec3(0.65, 0.85, 1.0) * a.r * a.r * 0.16 + vec3(1.0, 0.88, 0.62) * b.g * b.g * 0.26 * fk + vec3(0.35, 0.75, 0.80) * a.a * 0.045;
    #ifndef LEICHT
    vec4 w = texture2D(uHimmel, (u + v * 0.34) * 0.55 + vec2(0.7, uT * 0.0006)); c += vec3(0.7, 0.8, 1.0) * w.r * w.r * 0.10 + vec3(0.45, 0.90, 1.0) * w.g * w.g * 0.16 + vec3(0.02, 0.06, 0.14) * w.b * w.b * 0.12;
    #endif
    vec2 k = abs(u) / uBild.xy; float ra = max(k.x, k.y); c *= 1.0 - 0.55 * smoothstep(0.90, 1.0, ra); c += um(r, 2.5) * (0.003 + 0.05 * pow(1.0 - ne, 4.0)); c += (h21(gl_FragCoord.xy) - 0.5) * 0.0025;
  } else if (art == 1) { c *= (1.1 + 0.25 * sin(uT * 2.3 + vX.x * 20.0)) * (0.55 + 0.45 * uAuf) + 0.35 * pow(1.0 - ne, 2.0); }
  else if (art == 8) { float f = fract(uT * 0.22 - vX.x); c = c * (0.35 + 1.6 * exp(-f * 9.0)); }
  else if (art == 12) c *= 1.6;
  gl_FragColor = vec4(min(c * uHell, vec3(4.0)), al);
#endif
  #include <colorspace_fragment>
}`;

const FARBE = (h) => new THREE.Color(h);
export const gemein = (bild) => ({ uM: { value: 1 }, uT: SW.uhr, uVorn: { value: 0 }, uWelt: { value: 0 }, uAuf: { value: 1 }, uTief: { value: 0 }, uBild: { value: bild || new THREE.Vector4(0.5, 0.375, 0, 0) }, uUm: { value: SW.um }, uHimmel: { value: SW.himmel }, uBlatt: { value: null }, uHell: { value: 1 }, uWach: { value: 1 }, uPuls: { value: 1 }, uStand: { value: new THREE.Vector4(1, 1, 1, 6) }, uTon: { value: new THREE.Vector3(1, 1, 1) }, uStein: { value: new THREE.Vector3(0.75, 0.95, 1) }, uFA: { value: FARBE(0xff3a52) }, uFB: { value: FARBE(0xffb638) }, uFC: { value: FARBE(0x3aa8ff) }, uNeig: { value: new THREE.Vector4() } });
function stoff(U, def = {}, schein = false) {
  const d = { ...def }; if (SW.leicht) { d.LEICHT = 1; if (NAH.value && d.KARTE) { d.NARBUNG = 1; U.uNah = NAH; } } if (schein) d.SCHEIN = 1; const vorn = !!U.uVorn.value;
  return new THREE.ShaderMaterial({ name: 'Sternenwerk', uniforms: U, defines: d, vertexShader: VERT, fragmentShader: FRAG, fog: false, toneMapped: false, transparent: schein || vorn, depthWrite: !schein, blending: schein ? THREE.AdditiveBlending : vorn ? THREE.NoBlending : THREE.NormalBlending });
}

// ---- Bewegungsliste -> o[0..6] = x y z rx ry rz s (wie stellung() in kern.py)
const o = new Float64Array(7), eul = new THREE.Euler(), mat = new THREE.Matrix4();
function stellung(L, t) {
  o.fill(0); o[6] = 1;
  for (let i = 0; i < L.length; i++) { const e = L[i]; if (e[0] === 's') o[e[1]] += e[2] * Math.sin(TAU * (e[3] * t + e[4])); else if (e[0] === 'd') o[3 + e[1]] += e[2] * t % TAU; }
}
// Ein Stück aus dem Kit als Netz mit eigenen Teilen. teil(i, name, t): Haken, der o[] vor dem Setzen verändert
export class WerkStueck {
  constructor(name, { vorn = false, welt = false, order = 0, schein = true, U = null, teil = null, karte = false } = {}) {
    const s = SW.st[name], b = new THREE.Vector4((s.w || 1) / 2, (s.h || 0.75) / 2, name === 'Rahmen' ? 1 : 0, 0); this.s = s;   // z = 1: Tafel mit gezeichneter Rückseite
    this.teil = teil; this.n = s.teile.length;
    this.U = { ...gemein(b), ...(U || {}), uTeil: { value: new Float32Array(MAXT * 12) } }; this.U.uM = { value: s.mass }; this.U.uVorn = { value: vorn ? 1 : 0 }; this.U.uWelt = { value: welt ? 1 : 0 }; for (let i = 0; i < MAXT; i++) { const A = this.U.uTeil.value; A[i * 12] = A[i * 12 + 5] = A[i * 12 + 10] = 1; }
    this.M = s.teile.map(() => new THREE.Matrix4()); this.idx = {}; s.teile.forEach((e, i) => { this.idx[e.n] = i; });
    const geo = this.geo = teilGeo(s, 0, s.nah); this.mesh = new THREE.Mesh(geo, stoff(this.U, karte ? { KARTE: 1 } : {})); this.mesh.name = 'Sternenwerk ' + name; this.mesh.raycast = () => {}; this.mesh.renderOrder = order; this.fern = false;
    if (schein && s.schein) { this.schein = new THREE.Mesh(teilGeo(s, s.nah, s.schein), stoff(this.U, karte ? { KARTE: 1 } : {}, true)); this.schein.raycast = () => {}; this.schein.renderOrder = order + 0.5; this.mesh.add(this.schein); }
    this.stelle(0);
  }
  setzeFern(f) { if (f === this.fern || !this.s.fern) return; this.fern = f; this.geo.setDrawRange(f ? this.s.nah + this.s.schein : 0, f ? this.s.fern : this.s.nah); if (this.schein) this.schein.visible = !f; }
  stelle(t) {
    const X = this.s.teile, A = this.U.uTeil.value;
    for (let i = 0; i < this.n; i++) { const e = X[i], M = this.M[i]; if (!e.b.length && !this.teil && e.e <= 0) { continue; } stellung(e.b, t); this.teil?.(i, e.n, t, o);
      eul.set(o[3], o[4], o[5], 'ZYX'); mat.makeRotationFromEuler(eul); const E = mat.elements, k = o[6]; for (let c = 0; c < 11; c++) E[c] *= k; const p = e.p; E[12] = p[0] + o[0] - (E[0] * p[0] + E[4] * p[1] + E[8] * p[2]); E[13] = p[1] + o[1] - (E[1] * p[0] + E[5] * p[1] + E[9] * p[2]); E[14] = p[2] + o[2] - (E[2] * p[0] + E[6] * p[1] + E[10] * p[2]);
      if (e.e > 0) M.multiplyMatrices(this.M[e.e], mat); else M.copy(mat); const Q = M.elements, z = i * 12; A[z] = Q[0]; A[z + 1] = Q[4]; A[z + 2] = Q[8]; A[z + 3] = Q[12]; A[z + 4] = Q[1]; A[z + 5] = Q[5]; A[z + 6] = Q[9]; A[z + 7] = Q[13]; A[z + 8] = Q[2]; A[z + 9] = Q[6]; A[z + 10] = Q[10]; A[z + 11] = Q[14]; }
  }
  // Die Daten gehören dem Kit und allen Stücken gemeinsam: vor dem Wegräumen loslassen, sonst löscht three sie auf der Grafikkarte
  weg() { for (const g of [this.geo, this.schein?.geometry]) if (g) { g.setIndex(null); for (const k in g.attributes) g.deleteAttribute(k); }
    this.geo.dispose(); this.mesh.material.dispose(); this.schein?.geometry.dispose(); this.schein?.material.dispose(); this.mesh.removeFromParent(); }
}
function teilGeo(s, ab, n) { const g = new THREE.BufferGeometry(); g.setIndex(s.geo.index); for (const k in s.geo.attributes) g.setAttribute(k, s.geo.attributes[k]); g.setDrawRange(ab, n); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), s.mass * 1.45); g.boundingBox = new THREE.Box3(new THREE.Vector3(-s.mass, -s.mass, -0.1), new THREE.Vector3(s.mass, s.mass, 0.2)); return g; }

// ---- Vielfach gesetzte Bausteine einer Tafel: Knöpfe, Siegel, Steine, Röhren
export class Satz {
  constructor(name, art, max, U, vorn, order, karte = false) {
    const s = SW.st[name], g = this.geo = new THREE.InstancedBufferGeometry(); g.setIndex(s.geo.index); for (const k in s.geo.attributes) g.setAttribute(k, s.geo.attributes[k]); g.setDrawRange(0, s.nah); this.max = max; this.n = 0;
    const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.R = at('aR'); this.Z = at('aZ'); this.F = at('aF'); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.7);
    const u = { ...U, uM: { value: s.mass } }; this.mesh = new THREE.Mesh(g, stoff(u, karte ? { PLATTE: art, KARTE: 1 } : { PLATTE: art })); this.mesh.raycast = () => {}; this.mesh.renderOrder = order; this.mesh.visible = false;
    if (karte && s.schein) { const q = new THREE.InstancedBufferGeometry(); q.setIndex(s.geo.index); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setDrawRange(s.nah, s.schein); q.instanceCount = 0; q.boundingSphere = g.boundingSphere; this.sgeo = q; const m = this.schein = new THREE.Mesh(q, stoff(u, { PLATTE: art, KARTE: 1 }, true)); m.raycast = () => {}; m.renderOrder = order + 0.5; this.mesh.add(m); }
  }
  setze(i, r, z, f) { this.R.array.set(r, i * 4); this.Z.array.set(z, i * 4); this.F.array.set(f, i * 4); }
  fertig(n) { this.n = n; this.geo.instanceCount = n; if (this.sgeo) this.sgeo.instanceCount = n; this.mesh.visible = n > 0; for (const a of [this.R, this.Z, this.F]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  hoehen() { this.Z.clearUpdateRanges(); this.Z.addUpdateRange(0, this.n * 4); this.Z.needsUpdate = true; }
  weg() { this.geo.dispose(); this.mesh.material.dispose(); }
}
const farbe = new THREE.Color(), feder = (x, v, z, k, d, dt) => { v += (z - x) * k * dt; v *= Math.exp(-d * dt); return [x + v * dt, v]; };
const rgb = (c, f = 1) => { try { farbe.set(String(c).slice(0, 7)); } catch (e) { farbe.set('#ffffff'); } return [farbe.r * f, farbe.g * f, farbe.b * f]; };

// Tafel: hängt sich an eine Zeichenfläche (CanvasPanel) und macht sie plastisch. b = Bedienung mit hover/pressed (Board, Menu3D) oder null
export class Tafelwerk {
  constructor(panel, { vorn = false, order = 0, bedienung = null, weltB = 1, rahmen = true } = {}) {
    this.panel = panel; this.b = bedienung; this.wb = weltB; this.h0 = panel.h / panel.w; const mesh = panel.mesh, m = mesh.material; this.G = new THREE.Group(); this.G.scale.setScalar(weltB); mesh.add(this.G);
    this.R = new WerkStueck('Rahmen', { vorn, order: order + 0.1 }); const U = this.U = { ...this.R.U }; U.uBlatt.value = panel.tex; this.G.add(this.R.mesh); this.vorn = vorn;
    this.G.scale.y *= this.h0 / 0.75; this.ky = this.h0 / 0.75;   // andere Seitenverhältnisse: leicht gestreckt
    this.K = new Satz('Knopf', 1, 80, U, vorn, order + 0.2); this.S = new Satz('Siegel', 2, 24, U, vorn, order + 0.3); this.E = new Satz('Edelstein', 2, 90, U, vorn, order + 0.3); this.O = new Satz('Roehre', 3, 12, U, vorn, order + 0.3); for (const s of [this.K, this.S, this.E, this.O]) this.G.add(s.mesh);
    // Schrift: liegt als durchsichtige Schicht auf dem Glas
    m.transparent = true; m.alphaTest = 0; m.depthWrite = false; m.depthTest = true; mesh.renderOrder = order + 0.4; if (vorn) vorneText(m); m.needsUpdate = true;
    this.liste = []; this.Q = []; this.X = []; this.B = []; this.P = []; this.auf = 0; this.aufV = 0; this.zu = false; this.t = Math.random() * 50; this.wach = 1; this.ruhig = false; this.warte = 0; TAFELN.push(this);
  }
  // ---- Mitschrift einer Zeichnung (control.js und atelier.js melden hier ihre Teile an)
  beginne() { this.P = []; this.Q = []; this.X = []; this.B = []; }
  feld(x, y) { for (let i = this.P.length - 1; i >= 0; i--) { const p = this.P[i]; if (x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h) return i; } return -1; }
  knopf(x, y, w, h, art, zustand, farbe, id) { this.P.push({ x, y, w, h, art, zustand, farbe, id }); }
  siegel(x, y, r, c) { if (r > 9) this.Q.push({ x, y, r, c, p: this.feld(x, y) }); }
  stein(x, y, r, c, an) { this.X.push({ x, y, r, c, an, p: this.feld(x, y) }); }
  roehre(x, y, w, h, v, c) { this.B.push({ x, y, w, h, v, c, p: this.feld(x + w / 2, y + h / 2) }); }
  beende() {
    const W = this.panel.w, H = this.panel.h, s = 1 / W, hk = 0.75 / H, X = (x) => x * s - 0.5, Y = (y) => 0.375 - y * hk, alt = this.liste; this.liste = this.P.slice(0, this.K.max).map((p, i) => { const v = alt[i], gleich = v && v.x === p.x && v.y === p.y && v.w === p.w; return { ...p, hot: gleich ? v.hot : 0, hv: gleich ? v.hv : 0, dn: gleich ? v.dn : 0, dv: gleich ? v.dv : 0, da: gleich ? v.da : (alt.length ? 0.55 : 0), z: 0 }; });
    this.liste.forEach((p, i) => { this.K.setze(i, [X(p.x + p.w / 2), Y(p.y + p.h / 2), p.w * s, p.h * hk], [0, 0, 0, p.zustand], [...rgb(p.farbe), p.art]); }); this.K.fertig(this.liste.length);
    this.Q.length = Math.min(this.Q.length, this.S.max); this.Q.forEach((q, i) => this.S.setze(i, [X(q.x), Y(q.y), q.r * s, 0], [0, 0, 0, 1], [...rgb(q.c), 0])); this.S.fertig(this.Q.length);
    this.X.length = Math.min(this.X.length, this.E.max); this.X.forEach((q, i) => this.E.setze(i, [X(q.x), Y(q.y), q.r * s, 0], [0, 0, 0, q.an ? 1 : 0.25], [...rgb(q.c, q.an ? 1 : 0.5), 0])); this.E.fertig(this.X.length);
    this.B.length = Math.min(this.B.length, this.O.max); this.B.forEach((q, i) => this.O.setze(i, [X(q.x + q.w / 2), Y(q.y + q.h / 2), q.w * s, q.h * hk], [0, q.v, 0, 1], [...rgb(q.c), 0])); this.O.fertig(this.B.length); this.ruhig = false;
  }
  // auf: 0 geschlossen … 1 offen. wach: jemand steht davor (Knöpfe heben sich, Ringe laufen schneller)
  update(dt, weit = 1) {
    const b = this.b; this.t += dt * (0.35 + 0.65 * this.wach); const fern = weit > (SW.leicht ? 3.6 : 7) + (this.R.fern ? -0.3 : 0.3); this.R.setzeFern(fern);
    if (!fern || !this.einmal) { this.einmal = true; this.R.stelle(this.t); }
    const wz = weit < 3.4 ? 1 : 0; this.wach += (wz - this.wach) * Math.min(1, dt * 2.5); this.U.uWach.value = this.wach; for (const s of [this.S, this.E, this.O]) s.mesh.visible = s.n > 0 && !fern; this.K.mesh.visible = this.K.n > 0 && !fern;
    if (this.zu && this.warte > 0) this.warte -= dt; else [this.auf, this.aufV] = feder(this.auf, this.aufV, this.zu ? -0.1 : 1, this.zu ? 260 : 190, 17, Math.min(dt, 0.03)); if (this.zu && this.auf < 0.05) { this.panel.mesh.visible = false; return; } const a = Math.max(0.001, this.auf); this.U.uAuf.value = Math.min(1.3, a); this.panel.mesh.material.opacity = Math.min(1, Math.max(0, this.zu ? (a - 0.86) * 7 : (a - 0.55) * 2.6));
    this.G.scale.set(this.wb * (0.15 + 0.85 * a), this.wb * this.ky * Math.min(1.02, 0.02 + 1.6 * Math.max(0, a - 0.35)), this.wb);
    if (fern) return; let rege = false; const Z = this.K.Z.array;
    this.liste.forEach((p, i) => {
      const zh = b && p.id >= 0 && b.hover === p.id ? 1 : 0, zd = b && p.id >= 0 && b.pressed === p.id && b.pressTime != null ? 1 : 0, zeit = Math.min(dt, 0.03); [p.hot, p.hv] = feder(p.hot, p.hv, zh, 420, 24, zeit); [p.dn, p.dv] = feder(p.dn, p.dv, zd, 1100, 34, zeit); p.da = Math.min(1, p.da + dt * 4.5 * Math.max(0, Math.min(1, (this.auf * 30 - i * 0.6 - 10) / 6)));
      const x = p.da - 1, da = 1 + 2.7 * x * x * x + 1.7 * x * x, hub = (0.35 + 0.65 * this.wach); p.z = -0.0085 * (1 - da) - 0.0030 * (1 - hub); if (Math.abs(p.z - Z[i * 4]) + Math.abs(p.hot - Z[i * 4 + 1]) + Math.abs(p.dn - Z[i * 4 + 2]) > 1e-4) rege = true; Z[i * 4] = p.z; Z[i * 4 + 1] = p.hot; Z[i * 4 + 2] = p.dn; });
    if (!rege && this.ruhig) return; this.ruhig = !rege; if (this.liste.length) this.K.hoehen();
    const oben = (i) => { const p = this.liste[i]; if (!p) return 0.0005; const k = Math.min(1.25, Math.max(0.42, p.h / this.panel.h * 0.75 / 0.066)); return p.z + k * (0.0074 * (p.art > 0.5 ? (p.art > 1.5 ? 0.62 : 0.34) : 1) + 0.0060 * p.hot - 0.0052 * p.dn); };
    this.Q.forEach((q, i) => { this.S.Z.array[i * 4] = oben(q.p); this.S.Z.array[i * 4 + 1] = this.liste[q.p]?.hot || 0; }); this.X.forEach((q, i) => { this.E.Z.array[i * 4] = oben(q.p); }); this.B.forEach((q, i) => { this.O.Z.array[i * 4] = oben(q.p) + q.h / this.panel.h * 0.75 * 0.12; }); for (const s of [this.S, this.E, this.O]) if (s.n) s.hoehen();
  }
  oeffne() { this.auf = 0; this.aufV = 0; this.zu = false; this.warte = 0; for (const p of this.liste) p.da = 0; }
  schliesse(warte = 0) { this.zu = true; this.warte = warte; }
}
// Schrift einer Tafel, die vor allem anderen steht: gleiche gedrückte Tiefe wie die Körper
export function vorneText(m) { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VORN); }; m.customProgramCacheKey = () => 'vorn'; }
