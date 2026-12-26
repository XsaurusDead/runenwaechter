// Bosswerk: zeichnet alle Angriffe des Kampfsystems (bosskampf.js, Ereignisse { t: 'fx', k: 'bw', a, s, … }). Ändert keine Spielwerte.
//  • Bodenzeichen: jeder Flächenangriff kündigt sich als leuchtendes Muster an, das sich bis zum Einschlag füllt (alle in einem Zeichenaufruf)
//  • Modelle aus dem Kit bosswerk.glb (Wurzeln, Eis, Erz, Sandstein, Obsidian …): je Modell ein Vorrat, der jedes Bild neu belegt wird
//  • Hüllen: Trichter, Strahlen, Atem, Hiebe, Druckwellen, Lichtsäulen (je Form ein Aufruf, bewegt im Shader), dazu Kämme für Wellen und Wände
//  • Schwaden: Staub, Rauch, Schneegestöber als weiche Wolken
// Auf der Quest (leicht) gibt es weniger Teile und gröbere Netze. Fehlt das Kit, bleiben Zeichen, Hüllen und Schwaden.
import * as THREE from 'three';
import { lib, instantiate } from './assets.js';
import { ladeHD } from './hd.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), wurf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const weich = (a, b, x) => { const q = klemm((x - a) / (b - a)); return q * q * (3 - 2 * q); }, rueck = (x) => { x = klemm(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const THEMEN = ['natur', 'eis', 'erz', 'sand', 'glut'];
const ART = {
  natur: { hell: 0x92e64a, tief: 0x2c7a1e, rand: 0xff6a1e, staub: 0x6e563a, stachel: ['N_Wurzel1', 'N_Wurzel2'], brocken: 'N_Brocken', fall: ['N_Eichel', 1.25], zange: ['N_Ranke', 2.3], ton: 'bwwurzel' },
  eis: { hell: 0x74d6ff, tief: 0x1450a8, rand: 0xff4a30, staub: 0x9cc6e0, stachel: ['E_Stachel1', 'E_Stachel2'], brocken: 'E_Brocken', fall: ['E_Zapfen', 1.5], zange: ['E_Kralle', 2.5], ton: 'bweis' },
  erz: { hell: 0x6affe6, tief: 0x146a78, rand: 0xff6a24, staub: 0x746a60, stachel: ['Z_Stachel1', 'Z_Stachel2'], brocken: 'Z_Brocken', fall: ['Z_Fels', 1.25], zange: ['Z_Hand', 1.9], ton: 'bwfels' },
  sand: { hell: 0xffca50, tief: 0x7a3c10, rand: 0xff2c10, staub: 0xb48a5c, stachel: ['S_Stachel1', 'S_Stachel2'], brocken: 'S_Brocken', fall: ['S_Block', 1.1], zange: ['S_Stachel2', 2.0], ton: 'bwfels' },
  glut: { hell: 0xffb03a, tief: 0xc02a08, rand: 0xfff0c0, staub: 0x3a2c2c, stachel: ['G_Stachel1', 'G_Stachel2'], brocken: 'G_Brocken', fall: ['G_Meteor', 1.4], zange: ['G_Stachel2', 2.0], ton: 'bwfels' },
};
THEMEN.forEach((n, i) => { ART[n].nr = i; ART[n].name = n; ART[n].hellC = new THREE.Color(ART[n].hell); ART[n].tiefC = new THREE.Color(ART[n].tief); });
// Welche Modelle eine Ebene braucht: [Name, höchstens gleichzeitig (PC), höchstens gleichzeitig (Quest)]
const grund = (A) => [...A.stachel.map(n => [n, 90, 34]), [A.fall[0], 14, 8]];
const VORRAT = { 1: [...grund(ART.natur), ['N_Ranke', 60, 28], ['N_Pilz', 14, 8], ['N_Furche', 8, 5], ['N_Dornpfeil', 44, 34], ['N_Brocken', 14, 10]], 2: [...grund(ART.eis), ['E_Kralle', 60, 28]], 3: [...grund(ART.erz), ['Z_Hand', 60, 24], ['Z_Lore', 5, 4], ['Z_Netz', 8, 5], ['Z_Netzball', 6, 4], ['Z_Splitter', 40, 30], ...ART.glut.stachel.map(n => [n, 40, 16])],
  4: [...grund(ART.sand), ['S_Obelisk', 14, 9], ['S_Sonne', 2, 1], ['S_Faust', 6, 4]], 5: [...grund(ART.glut), ['G_Sichel', 10, 8], ['G_Kugel', 40, 34], ['G_Speer', 10, 10], ['G_Platte1', 30, 24], ['G_Platte2', 16, 13], ['G_Geist', 5, 4], ['G_GeistL', 5, 4], ['G_GeistR', 5, 4], ['G_Sonne', 1, 1]] };
const STUECKE = { 1: ['N_Brocken'], 2: ['E_Brocken'], 3: ['Z_Brocken', 'G_Brocken'], 4: ['S_Brocken'], 5: ['G_Brocken'] };

let LEICHT = false, MUSTER = null; const ZEIT = { value: 0 };
export const musterbild = (leicht) => MUSTER ||= muster(leicht ? 256 : 512);   // Rauschbild, das auch das Zauberwerk nutzt
export async function ladeBosswerk(loadKit, leicht) { LEICHT = leicht; MUSTER ||= muster(leicht ? 256 : 512); return ladeHD(loadKit, 'bosswerk', 'BW', leicht); }

// ================================================================ Muster für alle Shader: R Risse, G Wolken, B Adern, A Körnung (nahtlos)
function muster(N) {
  let s = 48271; const z = () => (s = s * 16807 % 2147483647) / 2147483647, D = new Uint8Array(N * N * 4);
  const zellen = (k) => { const P = Array.from({ length: k * k * 2 }, z); return (x, y) => { x *= k; y *= k; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = (((j + v) % k + k) % k * k + ((i + u) % k + k) % k) * 2, dx = i + u + P[q] - x, dy = j + v + P[q + 1] - y, e = Math.hypot(dx, dy); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return b - a; }; };
  const rausch = () => { const G = [4, 8, 16, 32, 64].map(k => [k, Array.from({ length: k * k }, z)]); return (x, y) => { let r = 0, w = 0.5; for (const [k, g] of G) { const X = x * k, Y = y * k, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), i1 = (i + 1) % k, j1 = (j + 1) % k; r += w * ((g[j * k + i] * (1 - u) + g[j * k + i1] * u) * (1 - v) + (g[j1 * k + i] * (1 - u) + g[j1 * k + i1] * u) * v); w *= 0.5; } return r / 0.97; }; };
  const A = zellen(6), B = zellen(15), n1 = rausch(), n2 = rausch(), n3 = rausch();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, a = n1(x, y), b = n2(x, y), wx = (x + (a - 0.5) * 0.07 + 1) % 1, wy = (y + (b - 0.5) * 0.07 + 1) % 1, o = (j * N + i) * 4;
    D[o] = 255 * Math.max(1 - weich(0.0, 0.085, A(wx, wy)), 0.55 * (1 - weich(0.0, 0.07, B(wx, wy)))); D[o + 1] = 255 * klemm((a - 0.5) * 2.0 + 0.5); D[o + 2] = 255 * Math.pow(1 - Math.abs(2 * n3(x, y) - 1), 7); D[o + 3] = 255 * klemm((b - 0.5) * 2.0 + 0.5);
  }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.userData.shared = true; return t;
}
const farben = (k) => THEMEN.map(n => new THREE.Color(ART[n][k]));
const grundU = () => ({ t: ZEIT, muster: { value: MUSTER }, hell: { value: farben('hell') }, tief: { value: farben('tief') }, rand: { value: farben('rand') }, staub: { value: farben('staub') } });
const KOPF = 'uniform float t; uniform sampler2D muster; uniform vec3 hell[5], tief[5], rand[5], staub[5];\n';
// Glanz weich begrenzen (Farbton bleibt), damit übereinander liegende Lagen nicht ins Weiße laufen
const ENDE = '\n  { vec3 q = gl_FragColor.rgb; gl_FragColor.rgb = q / (1.0 + 0.6 * max(q.r, max(q.g, q.b))); }\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}';
// Farbe schon mit der Deckung malgenommen: so lässt sich im selben Bild abdunkeln (Deckung) und leuchten (Farbe)
const stoff = (vertexShader, fragmentShader, extra = {}) => { const m = new THREE.ShaderMaterial({ uniforms: grundU(), vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...extra }); m.userData.shared = true; return m; };

// ================================================================ Bodenzeichen: ein Netz mit festen Plätzen, jedes Zeichen folgt dem Gelände
// art: 0 Kreis/Ring, 1 Kegel, 2 Bahn, 3 bleibende Zone, 4 Risse ohne Ankündigung, 5 Beschwörung, 6 Wende, 7 sichere Gasse
class Zeichen {
  constructor() {
    this.nu = LEICHT ? 5 : 8; this.nv = LEICHT ? 30 : 44; this.platz = LEICHT ? 44 : 60; const e = (this.nu + 1) * (this.nv + 1), I = []; this.ecken = e;
    for (let s = 0; s < this.platz; s++) for (let i = 0; i < this.nu; i++) for (let j = 0; j < this.nv; j++) { const a = s * e + i * (this.nv + 1) + j, b = a + this.nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const B = this.puffer = new THREE.InterleavedBuffer(new Float32Array(e * this.platz * 15), 15); B.setUsage(THREE.DynamicDrawUsage); const g = new THREE.BufferGeometry(); g.setIndex(I); [['position', 3, 0], ['a', 4, 3], ['b', 4, 7], ['c', 4, 11]].forEach(([n, k, o]) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, k, o))); g.userData.shared = true;
    this.bis = new Float64Array(this.platz).fill(-1); this.je = this.nu * this.nv * 6;
    this.netz = new THREE.Mesh(g, stoff(`attribute vec4 a, b, c; varying vec4 vA, vB, vC; varying vec2 vP; void main(){ vA = a; vB = b; vC = c; vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      // Tiefe wie 16 cm über dem Boden: Teppiche, Platten und Mosaike verdecken die Gefahrenfläche nicht
      vec3 zk = cameraPosition - position; vec4 q = projectionMatrix * viewMatrix * vec4(position + zk * min(0.35, 0.16 / max(zk.y, 0.3)), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`, KOPF + `
      varying vec4 vA, vB, vC; varying vec2 vP;
      float strich(float x, float m, float w){ return smoothstep(w, w * 0.45, abs(x - m)); }
      void main(){
        int art = int(vA.z + 0.5), th = int(vA.w + 0.5); float T = t - vB.x + 0.003, d = max(vB.y, 0.001), R = vC.x, e, f = vA.x;
        if (art == 2 || art == 7) e = min(min(vA.x, 1.0 - vA.x) * R, (1.0 - abs(vA.y)) * vC.y * 0.5); else if (art == 1) e = min((1.0 - vA.x) * R, (1.0 - abs(vA.y)) * vC.z * vA.x * R);
        else { e = (1.0 - vA.x) * R; if (vC.y > 0.0) { e = min(e, (vA.x - vC.y) * R); f = (vA.x - vC.y) / (1.0 - vC.y); } }
        float nach = T - d - ((art == 2 && vC.z > 0.0) ? vA.x * R / vC.z : 0.0), p = clamp(T / d, 0.0, 1.0), ein = smoothstep(0.0, 0.16, T);
        vec4 m = texture2D(muster, vP * 0.21 + vB.w); vec4 n = texture2D(muster, vP * 0.47 + vec2(t * 0.035, -t * 0.05) + vB.w * 3.1);
        float ang = art == 2 || art == 7 ? 0.0 : atan(vA.y, 1.0), q;
        q = th == 0 ? m.b * 0.75 + n.b * 0.35 : th == 1 ? m.r * 0.55 + n.b * 0.45 + smoothstep(0.62, 0.9, n.a) * 0.25 : th == 2 ? m.r * 0.85 + smoothstep(0.66, 0.92, n.a) * 0.4 : th == 3 ? smoothstep(0.35, 0.95, 0.5 + 0.5 * sin((n.g * 2.4 + m.a * 1.2 + vA.x * R * 1.6) * 6.283)) * 0.55 + m.b * 0.25 : m.r * (0.55 + 0.8 * n.g) + n.b * 0.18;
        vec3 H = hell[th], S = tief[th], A = rand[th], L = vec3(0.0); float D = 0.0;
        if (art == 3) {
          float leb = smoothstep(0.0, 0.35, T) * smoothstep(0.0, 0.7, d + vB.z - T), w = smoothstep(0.0, 0.55 + 0.35 * m.g, e + (n.g - 0.5) * 0.7); vec4 k = texture2D(muster, vP * 0.33 - vec2(t * 0.06, t * 0.03) + m.gb * 0.12);
          L = (S * (0.22 + 0.4 * k.g) + H * (q * q * 0.75 + k.b * k.b * 0.6)) * w + A * (strich(e, 0.10, 0.09) * 0.6 + exp(-e * 4.0) * 0.14); D = w * (0.34 + 0.30 * (1.0 - q)) + strich(e, 0.10, 0.12) * 0.3; L *= leb; D *= leb;
        } else if (art == 5 || art == 6) {
          float r = vA.x * R, w = vA.y * 3.14159, dr = t * (art == 6 ? 1.6 : 1.1), aus = smoothstep(0.0, 0.35, d + 0.35 - T);
          float ringe = strich(e, 0.08, 0.06) + strich(vA.x, 0.78, 0.02) + strich(vA.x, 0.42, 0.018), zahn = smoothstep(0.35, 0.65, sin(w * 12.0 + dr * 2.0)) * smoothstep(0.80, 0.83, vA.x) * smoothstep(0.95, 0.92, vA.x), stern = smoothstep(0.045, 0.02, abs(abs(fract((w + dr) / 6.28318 * 6.0) - 0.5) - vA.x * 0.35 + 0.05)) * smoothstep(0.76, 0.72, vA.x) * step(0.42, vA.x);
          float spir = pow(0.5 + 0.5 * sin(w * 5.0 + r * 1.5 + t * 7.0), 3.0) * (art == 6 ? 1.0 : 0.35) * (0.4 + n.g);
          L = (H * (ringe * 0.75 + zahn * 0.42 * (0.5 + n.g) + stern * 0.6) + mix(S, H, 0.4) * spir * p * 0.55 + H * exp(-abs(vA.x - (1.0 - p)) * 18.0) * 0.5) * ein * aus; D = (0.28 + 0.22 * p) * ein * aus; if (T > d) { float b = exp(-(T - d) * 7.0); L += H * b * 0.35; }
        } else if (art == 7) {
          float z = fract(vA.x * R * 0.32 - abs(vA.y) * 0.42 - t * 0.75), pf = smoothstep(0.0, 0.10, z) * smoothstep(0.42, 0.30, z), aus = smoothstep(0.0, 0.4, vB.z - T); vec3 F = vec3(0.45, 1.0, 0.78);
          L = F * (strich(e, 0.07, 0.06) * 0.8 + pf * 0.40 * smoothstep(1.0, 0.55, abs(vA.y)) + 0.05) * ein * aus; D = 0.16 * ein * aus;
        } else {
          float fertig = smoothstep(p + 0.012, p - 0.02, f), front = exp(-abs(f - p) * R * 3.2) * step(0.02, p), eile = smoothstep(0.62, 1.0, p), puls = 0.5 + 0.5 * sin(T * (14.0 + 16.0 * eile)), vor = nach < 0.0 ? 1.0 : 0.0;
          if (art == 4) vor = 0.0;
          float saum = strich(e, 0.075, 0.075), innen = strich(e, 0.24, 0.030) * smoothstep(0.35, 0.5, fract((art == 2 ? vA.x * R * 0.55 : vA.y * max(3.0, floor(R * 2.6))) + t * 0.55));
          float zack = 0.0; if (art == 2) { float z = fract(vA.x * R * 0.36 - abs(vA.y) * 0.55 - t * 1.5); zack = smoothstep(0.0, 0.10, z) * smoothstep(0.50, 0.34, z) * smoothstep(1.0, 0.7, abs(vA.y)); }
          L = (A * (saum * (1.0 + 0.7 * eile * puls) + innen * 0.7 + exp(-e * 3.6) * (0.16 + 0.26 * eile) + front * 0.75 + zack * (0.20 + 0.35 * eile)) + H * q * q * (0.08 + fertig * 0.62) + S * fertig * 0.22 + A * fertig * eile * puls * 0.14) * ein * vor; D = (0.30 + (0.18 + 0.22 * (1.0 - q)) * fertig + saum * 0.3) * ein * vor;
          if (nach >= 0.0 || art == 4) { float k = max(nach, 0.0), b = exp(-k * 8.5), g = max(0.0, 1.0 - k / max(vB.z, 0.01)), kante = smoothstep(0.0, 0.5, e + (n.g - 0.5) * 0.8);
            if (vB.z > 0.0) { float riss = max(m.r, m.b * 0.6); L += (mix(H, vec3(1.0), b * 0.18) * b * (0.10 + 0.62 * q * q) + H * riss * g * g * 0.8) * kante; D += (b * 0.35 + riss * g * 0.75 + 0.22 * g) * kante; } else { L += H * b * 0.3 * kante; } }
        }
        if (th == 3) D *= 1.35; gl_FragColor = vec4(L * vC.w, clamp(D, 0.0, 0.9) * vC.w); if (gl_FragColor.a < 0.004 && dot(gl_FragColor.rgb, vec3(1.0)) < 0.012) discard;` + ENDE, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 2; this.netz.name = 'bwZeichen'; g.setDrawRange(0, 0);
  }
  // Ein Zeichen anlegen (oder mit platz: ein bestehendes neu legen, z. B. den Kegel eines Bosses, der sich dreht)
  lege(H, o, platz = -1) {
    const jetzt = ZEIT.value; let s = platz; if (s < 0) { s = 0; let alt = 1e18; for (let i = 0; i < this.platz; i++) { if (this.bis[i] < jetzt) { s = i; break; } if (this.bis[i] < alt) { alt = this.bis[i]; s = i; } } o.t0 = jetzt; o.seed = Math.random(); }
    const { art, x, z, r = 1, innen = 0, g = 0, h = 1, l = 1, b = 1, d = 0, leben = 0, v = 0, nr = 0, kraft = 1, weg = null } = o, D = this.puffer.array, nu = this.nu, nv = this.nv, sx = Math.sin(g), sz = Math.cos(g), lang = art === 2 || art === 7; let k = s * this.ecken * 15;   // weg(m) -> [x, z, nx, nz]: Bahn entlang einer Kurve statt geradeaus
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      let px, pz, u, w; if (lang) { u = j / nv; w = i / nu * 2 - 1; const a = u * l, c = w * b / 2; if (weg) { const [qx, qz, nx, nz] = weg(a); px = qx + nx * c; pz = qz + nz * c; } else { px = x + sx * a + sz * c; pz = z + sz * a - sx * c; } } else { u = innen + (1 - innen) * i / nu; w = j / nv * 2 - 1; const a = art === 1 ? g + w * h : w * Math.PI; px = x + Math.sin(a) * u * r; pz = z + Math.cos(a) * u * r; }
      D[k] = px; D[k + 1] = H(px, pz) + 0.045; D[k + 2] = pz; D[k + 3] = u; D[k + 4] = w; D[k + 5] = art; D[k + 6] = nr; D[k + 7] = o.t0; D[k + 8] = d; D[k + 9] = leben; D[k + 10] = o.seed; D[k + 11] = lang ? l : r; D[k + 12] = lang ? b : innen; D[k + 13] = art === 1 ? h : v; D[k + 14] = kraft; k += 15;
    }
    this.puffer.addUpdateRange(s * this.ecken * 15, this.ecken * 15); this.puffer.needsUpdate = true; this.bis[s] = o.t0 + (art === 7 ? leben : d + leben + 0.45 + (v ? l / v : 0)); return s;
  }
  update() { let n = 0; for (let i = 0; i < this.platz; i++) if (this.bis[i] >= ZEIT.value) n = i + 1; else if (this.bis[i] >= 0) this.leer(i); this.netz.visible = n > 0; this.netz.geometry.setDrawRange(0, n * this.je); }
  leer(i) { this.bis[i] = -1; const a = i * this.ecken * 15; this.puffer.array.fill(0, a, a + this.ecken * 15); this.puffer.addUpdateRange(a, this.ecken * 15); this.puffer.needsUpdate = true; }
  clear() { for (let i = 0; i < this.platz; i++) if (this.bis[i] >= 0) this.leer(i); this.update(); }
}

// ================================================================ Kämme: Bodenwellen (Ringe) und rollende Wände, ein Netz für alle
const PROFIL = { ring: [[0.62, 0], [0.34, 0.20], [0.10, 0.44], [-0.10, 0.50], [-0.40, 0.26], [-0.95, 0.07], [-1.7, 0]], wand: [[1.25, 0], [0.85, 0.55], [0.42, 1.35], [0.02, 1.78], [-0.42, 1.30], [-1.1, 0.42], [-2.1, 0]] };
// Wellenbewegung längs einer Linie: Winkel für drei Schwingungen je Ecke. Nie feiner, als das Netz sie zeigen kann (sonst Zacken), und bei Ringen nahtlos geschlossen. r = Halbmesser des Rings
export function fluss(an, n, takte) {
  const A = an(0), Z = an(1), M = Math.abs(Z[4] - A[4]), H = an(0.5), zu = Math.hypot(Z[0] - A[0], Z[1] - A[1]) < 1e-3 && Math.hypot(H[0] - A[0], H[1] - A[1]) > 0.01;
  const f = takte.map(o => { const g = Math.min(o * M, n * 0.72); return (zu ? Math.round(g / TAU) * TAU : g) / n; });
  return { r: zu ? Math.hypot(H[0] - A[0], H[1] - A[1]) / 2 : 1e9, w: (i) => [f[0] * i, f[1] * i, f[2] * i] };
}
class Kaemme {
  constructor() {
    this.n = LEICHT ? 88 : 160; this.m = 7; this.platz = 6; const e = (this.n + 1) * this.m, I = []; this.ecken = e; for (let s = 0; s < this.platz; s++) for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m - 1; j++) { const a = s * e + i * this.m + j, b = a + this.m; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const B = this.puffer = new THREE.InterleavedBuffer(new Float32Array(e * this.platz * 12), 12); B.setUsage(THREE.DynamicDrawUsage); const g = new THREE.BufferGeometry(); g.setIndex(I); [['position', 3, 0], ['a', 4, 3], ['q', 2, 7], ['nn', 3, 9]].forEach(([n, k, o]) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(B, k, o))); g.userData.shared = true; this.je = this.n * (this.m - 1) * 6; this.belegt = 0;
    this.netz = new THREE.Mesh(g, stoff(`attribute vec4 a; attribute vec2 q; attribute vec3 nn; varying vec4 vA; varying vec2 vQ; varying vec3 vW, vN; void main(){ vA = a; vQ = q; vW = position; vN = nn; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, KOPF + `
      varying vec4 vA; varying vec2 vQ; varying vec3 vW, vN;
      void main(){
        int th = int(vA.z + 0.5); float s = vA.x, h = vA.y, w = vA.w; vec4 m = texture2D(muster, vec2(s * 0.16, h * 0.45 - t * 0.55)), n = texture2D(muster, vec2(s * 0.41 + 0.3, h * 0.9 - t * 1.15));
        vec3 N = normalize(vN + 1e-5); float licht = 0.62 + 0.38 * abs(N.y) + (m.g - 0.5) * 0.5, gi = smoothstep(0.30, 0.46, h) * smoothstep(0.62, 0.47, h), saum = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.62, h);
        vec3 K = th == 1 ? mix(tief[1] * 1.2, vec3(0.80, 0.94, 1.0), smoothstep(0.25, 0.8, m.g * 0.55 + n.g * 0.35 + gi * 0.5)) : th == 3 ? mix(staub[3] * 0.62, staub[3] * 1.35, m.g * 0.6 + n.g * 0.5) : th == 4 ? mix(vec3(0.10, 0.05, 0.05), hell[4] * 1.5, smoothstep(0.35, 0.9, n.r * 0.7 + m.b)) : th == 0 ? mix(tief[0] * 0.55, mix(staub[0], tief[0], 0.45) * 1.5, smoothstep(0.3, 0.75, m.g * 0.55 + n.g * 0.45)) : mix(staub[th] * 0.55, staub[th] * 1.15, m.g * 0.5 + n.g * 0.5);
        vec3 L = K * licht + hell[th] * (gi * gi * 0.42 * (0.4 + n.g) + n.b * 0.35 * vQ.x + smoothstep(0.30, 0.1, h) * 0.12); float D = saum * (0.84 + 0.16 * gi) * smoothstep(0.08, 0.34, saum + (n.g - 0.45) * 0.7) * w * vQ.y * (0.12 + 0.88 * smoothstep(0.35, 1.9, distance(vW, cameraPosition)));   // dicht vor den Augen durchsichtig
        gl_FragColor = vec4(L * D, D); if (D < 0.01) discard;` + ENDE));
    this.netz.frustumCulled = false; this.netz.renderOrder = 3; this.netz.name = 'bwKamm';
  }
  neu() { this.belegt = 0; }
  // an(i 0..1) -> [x, z, nx, nz, meter, kraft]: Punkt auf der Linie, Laufrichtung, Länge entlang (für das Muster), Stärke (0 = Lücke)
  setze(H, an, profil, hoch, nr, sicht) {
    if (this.belegt >= this.platz) return; const D = this.puffer.array, P = PROFIL[profil], n = this.n, T = ZEIT.value, F = fluss(an, n, [2.3, 5.1, 0]), br = Math.min(1, F.r / 1.75); let k = this.belegt++ * this.ecken * 12;
    for (let i = 0; i <= n; i++) { const [x, z, nx, nz, m, w] = an(i / n), y = H(x, z), [f0, f1] = F.w(i), hh = hoch * w * (0.88 + 0.12 * Math.sin(f0 + T * 9) + 0.07 * Math.sin(f1 - T * 13));
      for (let j = 0; j < this.m; j++) { const [q, h] = P[j], A = P[Math.max(0, j - 1)], Z = P[Math.min(this.m - 1, j + 1)], dh = (Z[1] - A[1]) * hh; D[k] = x + nx * q * br; D[k + 1] = y + 0.03 + h * hh; D[k + 2] = z + nz * q * br; D[k + 3] = m; D[k + 4] = j / (this.m - 1); D[k + 5] = nr; D[k + 6] = w; D[k + 7] = profil === 'wand' ? 1 : 0; D[k + 8] = sicht; D[k + 9] = nx * dh; D[k + 10] = (A[0] - Z[0]) * br; D[k + 11] = nz * dh; k += 12; } }
  }
  fertig() { const n = this.belegt; this.netz.visible = n > 0; if (!n) return; this.puffer.addUpdateRange(0, n * this.ecken * 12); this.puffer.needsUpdate = true; this.netz.geometry.setDrawRange(0, n * this.je); }
}

// ================================================================ Hüllen: je Form ein Netz mit vielen Lagen; i0 = (Alter 0..1, Thema, Zufall, Stärke), i1 frei
const HV = (extra = '') => `attribute vec4 i0, i1; uniform float t; varying vec2 vU; varying vec4 vI, vJ; varying float vF; varying float vK; varying vec3 vL;
  void main(){ vU = uv; vI = i0; vJ = i1; vec3 P = position; vL = P; ${extra} vec4 w = instanceMatrix * vec4(P, 1.0); vK = distance(w.xyz, cameraPosition); vec3 n = normalize(mat3(instanceMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`;
const HF = (inhalt) => KOPF + `varying vec2 vU; varying vec4 vI, vJ; varying float vF, vK; varying vec3 vL;\nvoid main(){ int th = int(vI.y + 0.5); float k = vI.x, z = vI.z, kr = vI.w; vec3 H = hell[th], S = tief[th], St = staub[th], L = vec3(0.0); float D = 0.0;\n${inhalt}\n  { float nah = 0.10 + 0.90 * smoothstep(0.4, 2.7, vK); L *= nah; D *= nah; }\n  gl_FragColor = vec4(L, clamp(D, 0.0, 1.0)); if (D < 0.004 && dot(L, vec3(1.0)) < 0.012) discard;` + ENDE;
function schalen(bau, L) { const P = [], N = [], U = [], I = []; for (const [k, s] of L.map((s, k) => [k, s])) { const g = bau(s), o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) U.push(u[i] + k * 2, u[i + 1]); for (const i of g.index.array) I.push(i + o); g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
const FORM = {
  // Wirbel: Höhe 0..1, Radius unten eng, oben weit
  trichter: () => { const f = LEICHT ? 16 : 32, h = LEICHT ? 8 : 16; return [schalen((s) => { const g = new THREE.CylinderGeometry(1, 1, 1, f, h, true).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = (0.26 + 0.74 * Math.pow(y, 0.8) + 0.10 * Math.sin(y * 16)) * s; p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); } return g; }, LEICHT ? [1, 0.6] : [1, 0.74, 0.46]), LEICHT ? 8 : 12,
    HV('float y = P.y; P.x += sin(y * 4.2 - t * 5.0 + i0.z * 9.0) * 0.16 * y; P.z += cos(y * 3.7 - t * 4.4 + i0.z * 7.0) * 0.16 * y;'), HF(`float sch = floor(vU.x / 2.0), u = vU.x - sch * 2.0, y = vU.y; vec4 a = texture2D(muster, vec2(u * 1.0 + y * 0.9 + t * (1.1 + sch * 0.5) + z, y * 0.55 - t * 0.35)), b = texture2D(muster, vec2(u * 3.0 + y * 1.7 + t * (1.9 + sch * 0.4), y * 1.1 - t * 0.5 + z));
      float str = a.g * 0.65 + b.g * 0.5, r = smoothstep(0.0, 0.10, y) * smoothstep(1.0, 0.72, y), al = smoothstep(0.42 - 0.10 * sch, 0.86, str) * r * kr * mix(0.55, 1.0, 1.0 - vF * 0.5); L = (mix(St * 0.8, St * 1.25, str) * (0.55 + 0.45 * y) + H * (b.b * b.b * 0.45 + smoothstep(0.72, 0.95, str) * 0.18)) * al; D = al * 0.86;`)]; },
  // Strahl: entlang +z, Radius 1, Länge 1; innere Schale = Kern
  strahl: () => [schalen((s) => new THREE.CylinderGeometry(s, s * 0.82, 1, LEICHT ? 10 : 18, LEICHT ? 6 : 14, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), [1, 0.42]), LEICHT ? 6 : 8,
    HV(), HF(`float kern = step(1.5, vU.x), l = 1.0 - vU.y, m = l * vJ.x; vec4 a = texture2D(muster, vec2(vU.x * 1.0 + m * 0.06, m * 0.16 - t * 1.5 + z)), b = texture2D(muster, vec2(vU.x * 2.0 - m * 0.10, m * 0.30 - t * 2.6)); float r = smoothstep(0.0, 0.03, l) * smoothstep(1.0, 0.86, l), rand2 = pow(clamp(vF, 0.0, 1.0), 1.4);
      if (kern > 0.5) { float fas = smoothstep(0.30, 0.80, b.g * 0.7 + a.g * 0.4); L = mix(H, vec3(1.0), 0.15 + 0.55 * fas) * (0.35 + 0.65 * fas + b.b * 0.5) * r * kr * rand2; D = (0.30 + 0.30 * fas) * r * kr * rand2; } else { float w = smoothstep(0.30, 0.85, a.g * 0.6 + b.g * 0.5) * rand2; L = (H * (0.30 + 1.1 * w + b.b * 0.6) + S * 0.3) * r * kr * rand2; D = (0.18 + 0.30 * w) * r * kr * rand2; }`)],
  // Atem: Kegel entlang +z, Öffnung 1 bei z = 1
  atem: () => [schalen((s) => new THREE.CylinderGeometry(s, 0.05 * s, 1, LEICHT ? 14 : 26, LEICHT ? 8 : 16, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), LEICHT ? [1, 0.55] : [1, 0.7, 0.4]), 6,
    HV('float ww = smoothstep(0.0, 1.0, P.z); P.x += sin(P.z * 7.0 - t * 9.0) * 0.05 * ww; P.y += cos(P.z * 6.0 - t * 8.0) * 0.05 * ww;'), HF(`float sch = floor(vU.x / 2.0), l = vL.z; vec4 a = texture2D(muster, vec2(vU.x * 1.0 + sch * 0.31, l * 0.75 - t * 1.15 + z)), b = texture2D(muster, vec2(vU.x * 2.0 + 0.2, l * 1.5 - t * 2.0)); float str = a.g * 0.7 + b.g * 0.45, r = smoothstep(0.0, 0.07, l) * smoothstep(1.0, 0.55, l + (a.a - 0.5) * 0.4), al = smoothstep(0.46 + 0.20 * l, 0.98, str) * r * kr * (0.45 + 0.55 * vF);
      L = (mix(S, H, clamp(str * 1.5 - 0.45 - l * 0.35, 0.0, 1.0)) * (0.35 + 0.6 * str) + mix(H, vec3(1.0), 0.35) * (b.b * b.b * 0.6 + exp(-l * 7.0) * 0.45)) * al; D = al * (th == 4 ? 0.35 : 0.58);`)],
  // Hieb: Sichelbogen um den Schlagenden, von -85° bis 85°, u = Winkel, v = innen -> außen
  hieb: () => { const g = new THREE.RingGeometry(0.30, 1, LEICHT ? 24 : 56, LEICHT ? 3 : 8, -1.48, 2.96).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); u.setXY(i, Math.atan2(x, z) / 2.96 + 0.5, (r - 0.3) / 0.7); p.setY(i, Math.sin((r - 0.3) / 0.7 * 3.1) * 0.05); } return [g, LEICHT ? 5 : 8,
    HV(), HF(`float u = vJ.x > 0.0 ? vU.x : 1.0 - vU.x, v = vU.y, kopf = k * 1.7, x = kopf - u, sch = smoothstep(0.0, 0.16, x) * exp(-x * 2.4) * smoothstep(0.0, 0.22, u) * smoothstep(1.0, 0.80, u); vec4 a = texture2D(muster, vec2(u * 0.35 - t * 0.4, v * 2.1 + z)), b = texture2D(muster, vec2(u * 0.7 - t * 0.9, v * 5.5 + z)); float klinge = smoothstep(0.05, 0.95, v) * smoothstep(1.0, 0.95, v), str = smoothstep(0.38, 0.88, a.g * 0.5 + b.g * 0.55 + v * 0.16);
      L = (mix(S, H, str) * str * 0.95 + mix(H, vec3(1.0), 0.55) * (smoothstep(0.84, 0.95, v) * smoothstep(1.0, 0.96, v) * 1.5 + str * exp(-x * 7.0) * 0.45)) * sch * klinge * kr; D = (0.42 * str + 0.06) * sch * klinge * kr;`)]; },
  // Druckwelle und Feuerball: Kugel; i1.x = 0 Feuerball (zerreißt), 1 Stoßwelle (nur Rand)
  kuppel: () => [new THREE.SphereGeometry(1, LEICHT ? 26 : 40, LEICHT ? 14 : 24), LEICHT ? 8 : 14,
    HV('vec3 q = P; P *= 1.0 + 0.10 * sin(q.x * 5.0 + i0.z * 20.0) * sin(q.y * 4.0 + t * 3.0) * (1.0 - i1.x);'), HF(`vec4 a = texture2D(muster, vU * vec2(2.0, 1.0) + vec2(z, -k * 0.35)), b = texture2D(muster, vU * vec2(4.0, 2.0) + vec2(-k * 0.3, z)); float n = a.g * 0.65 + b.g * 0.45;
      if (vJ.x > 0.5) { float rim = pow(1.0 - vF, 3.2) * (0.35 + 0.75 * n) * (1.0 - k) * kr; L = mix(H, vec3(1.0), 0.18) * rim * 0.75; D = rim * 0.30; }
      else { float weg = mix(1.0, smoothstep(k * 1.25 - 0.22, k * 1.25 + 0.06, n), smoothstep(0.14, 0.34, k)), heiss = clamp(1.25 - k * 1.9 + (n - 0.5) * 1.3, 0.0, 1.0), rau = smoothstep(0.35, 0.8, k); float ader = smoothstep(0.42, 0.72, n) * heiss; vec3 K = mix(mix(St * 0.42, S, heiss * 0.8), mix(H, vec3(1.0, 0.96, 0.85), 0.35 * ader), ader); L = K * weg * kr * (0.45 + 0.65 * ader) * mix(1.0, 0.55, rau); { float g = clamp(1.08 - k * 1.5 + (n - 0.5) * 1.5 - pow(1.0 - vF, 1.5) * 0.75, 0.0, 1.0); if (th == 4) { K = mix(vec3(0.10, 0.035, 0.025), vec3(0.95, 0.16, 0.02), smoothstep(0.12, 0.48, g)); K = mix(K, vec3(1.0, 0.52, 0.08), smoothstep(0.42, 0.72, g)); K = mix(K, vec3(1.0, 0.86, 0.48), smoothstep(0.74, 1.0, g)); L = K * weg * kr * (0.55 + 0.95 * g); }
        else if (th == 3) { K = mix(vec3(0.34, 0.15, 0.05), vec3(0.95, 0.42, 0.06), smoothstep(0.20, 0.55, g)); K = mix(K, vec3(1.0, 0.72, 0.20), smoothstep(0.50, 0.82, g)); K = mix(K, vec3(1.0, 0.93, 0.66), smoothstep(0.86, 1.0, g) * 0.85); L = K * weg * kr * (0.60 + 0.70 * g); } } D = weg * kr * mix(0.75, 0.85, rau) * smoothstep(1.0, 0.7, k); L *= smoothstep(1.0, 0.7, k); }`)],
  // Lichtsäule: Radius 1, Höhe 1
  saeule: () => [schalen((s) => new THREE.CylinderGeometry(s, s, 1, LEICHT ? 14 : 28, 4, true).translate(0, 0.5, 0), [1, 0.62]), LEICHT ? 8 : 12,
    HV(), HF(`float y = vL.y; vec4 a = texture2D(muster, vec2(vU.x * 1.0, y * 0.4 - t * 0.9 + z)), b = texture2D(muster, vec2(vU.x * 3.0, y * 0.22 - t * 1.5)); float str = smoothstep(0.35, 0.9, b.g * 0.7 + a.g * 0.4), auf = smoothstep(0.0, 0.18, k) * smoothstep(1.0, 0.6, k), r = pow(1.0 - y, 1.3) * auf * kr; r *= 0.10 + 0.90 * pow(1.0 - vF, 1.4); L = (H * (0.06 + str * str * 0.75) + mix(H, vec3(1.0), 0.3) * b.b * 0.35) * r; D = (0.06 + 0.16 * str) * r;`)],
  // Scheibe am Boden, die mitwandert (Fuß der Wirbel, Sturmspur)
  scheibe: () => [new THREE.RingGeometry(0.02, 1, LEICHT ? 24 : 44, 3).rotateX(-Math.PI / 2), LEICHT ? 10 : 14,
    HV(), HF(`float r = length(vL.xz), w = atan(vL.x, vL.z); vec4 a = texture2D(muster, vec2(w / 6.283 * 2.0 + r * 0.8 + t * 0.9, r * 0.7 - t * 0.2 + z)); float saum = smoothstep(0.06, 0.03, abs(r - 0.93)), f = smoothstep(1.0, 0.8, r); if (vJ.x > 0.5) { float ff = smoothstep(1.0, 0.35, r) * smoothstep(0.08, 0.45, r); L = mix(S, H, a.g * a.g) * smoothstep(0.42, 0.88, a.g) * ff * 0.7 * kr; D = 0.22 * ff * kr; } else { L = (rand[th] * (saum + 0.10 * f) + mix(S, H, a.g) * smoothstep(0.45, 0.85, a.g) * f * 0.8) * kr; D = (0.30 * f + 0.25 * saum) * kr; }`), { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }],
};
class Huelle {
  constructor(name) { const [g, max, v, f, extra] = FORM[name](); this.max = max; this.n = 0; for (const k of ['i0', 'i1']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.userData.shared = true;
    const m = this.netz = new THREE.InstancedMesh(g, stoff(v, f, extra), max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = name === 'scheibe' ? 2 : 6; m.visible = false; m.count = 0; m.name = 'bw_' + name; }
  setze(mat, k, nr, seed, kraft, a = 0, b = 0) { if (this.n >= this.max) return; const i = this.n++, g = this.netz.geometry.attributes; this.netz.setMatrixAt(i, mat); g.i0.setXYZW(i, k, nr, seed, kraft); g.i1.setXYZW(i, a, b, 0, 0); }
  fertig() { const m = this.netz; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = m.geometry.attributes.i0.needsUpdate = m.geometry.attributes.i1.needsUpdate = true; } this.n = 0; }
}

// ================================================================ Schwaden: weiche Wolken, zur Kamera gedreht
class Schwaden {
  constructor() {
    this.max = LEICHT ? 40 : 150; this.W = []; const g = new THREE.PlaneGeometry(2, 2); for (const [k, s] of [['i0', 4], ['i1', 4], ['i2', 4], ['i3', 1]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.userData.shared = true;
    const m = this.netz = new THREE.InstancedMesh(g, stoff(`attribute vec4 i0, i1, i2; attribute float i3; varying vec2 vU; varying vec4 vF; varying vec4 vX; varying float vB, vN; void main(){ vU = position.xy; vF = i1; vX = i2; float c = cos(i2.x), s = sin(i2.x); vec4 q = viewMatrix * vec4(i0.xyz, 1.0); q.xy += mat2(c, s, -s, c) * position.xy * i0.w; vB = (dot(vec3(viewMatrix[1]), q.xyz) + cameraPosition.y - i3) / (0.25 + i0.w * 0.45); vN = smoothstep(0.35, 1.9, -q.z); gl_Position = projectionMatrix * q; }`, KOPF + `
      varying vec2 vU; varying vec4 vF; varying vec4 vX; varying float vB, vN; void main(){ float r = length(vU); vec4 a = texture2D(muster, vU * 0.19 + vX.y), b = texture2D(muster, vU * 0.43 - vX.y + vX.z * 0.12); float n = a.g * 0.65 + b.g * 0.45, al = smoothstep(1.0, 0.25, r + (0.5 - n) * 0.9) * smoothstep(vX.z * 0.75 - 0.15, vX.z * 0.75 + 0.35, n) * vF.a * smoothstep(1.0, 0.68, r) * smoothstep(0.0, 1.0, vB) * vN; vec2 l = mat2(cos(vX.x), -sin(vX.x), sin(vX.x), cos(vX.x)) * vU; float hl = 0.72 + 0.34 * n + 0.22 * l.y;
        gl_FragColor = vec4(vF.rgb * hl * al, al * vX.w); if (al < 0.006) discard;` + ENDE), this.max); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.count = 0; m.name = 'bwSchwaden';
  }
  // dichte 1 = deckender Staub, 0 = leuchtender Dunst
  neu(p, o) { if (this.W.length >= this.max) this.W.shift(); this.W.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0.4, vz: 0, s: 0.6, w: 1.1, t: 0, l: 1.2, a: 0.5, d: 1, boden: -1e4, zug: 1.6, r: Math.random() * TAU, dr: wurf(-0.5, 0.5), sd: Math.random(), c: ART.erz.hellC, ...o }); }
  update(dt) {
    const g = this.netz.geometry.attributes; this.W = this.W.filter(w => (w.t += dt) < w.l); let i = 0; const viel = Math.min(1, Math.pow((LEICHT ? 14 : 42) / Math.max(1, this.W.length), 0.7));   // viele Schwaden zugleich: jeder dünner, damit niemand blind kämpft
    for (const w of this.W) { const k = w.t / w.l, b = Math.max(0, 1 - w.zug * dt); w.vx *= b; w.vz *= b; w.vy = w.vy * b; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; w.r += w.dr * dt; g.i0.setXYZW(i, w.x, w.y, w.z, w.s + w.w * Math.sqrt(k)); g.i1.setXYZW(i, w.c.r, w.c.g, w.c.b, w.a * viel * weich(0, 0.12, k) * (1 - k * k)); g.i2.setXYZW(i, w.r, w.sd, k, w.d); g.i3.setX(i, w.boden); i++; }
    const m = this.netz; m.count = i; m.visible = i > 0; if (i) g.i0.needsUpdate = g.i1.needsUpdate = g.i2.needsUpdate = g.i3.needsUpdate = true;
  }
}

// ================================================================ Vorräte: Modelle des Kits, jedes Bild neu belegt
const STOFFE = new Map(), GLUT = { value: 0.75 }, GRUND = { value: 0.12 };   // GRUND: Eigenhelligkeit der übrigen Stoffe (in der dunklen Mine höher)
// Augenschutz: Dornen, Brocken und Geschosse lösen sich unter einem Meter vor der Kamera gekörnt auf, statt in der Brille das Bild zu füllen
const AUGE = '\n  if (length(vViewPosition) < 0.42 + 0.55 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;';
function modellstoff(m) {
  if (STOFFE.has(m)) return STOFFE.get(m); const q = m.clone(); q.userData = { shared: true };
  if (/Leucht/.test(m.name)) { q.emissive.set(0); q.onBeforeCompile = (s) => { s.uniforms.uGlut = GLUT; s.uniforms.uT = ZEIT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBw = (instanceMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlut, uT; varying vec3 vBw;').replace('#include <emissivemap_fragment>', AUGE + '\n#include <emissivemap_fragment>\n  { vec3 e = diffuseColor.rgb; float l = dot(e, vec3(0.3, 0.6, 0.1)); totalEmissiveRadiance += e * (0.35 + l) * uGlut * (0.85 + 0.25 * sin(uT * 3.1 + dot(vBw, vec3(2.1, 1.3, 1.7)))); }'); }; q.customProgramCacheKey = () => 'bwleucht2'; }
  else { q.emissive.set(0); q.onBeforeCompile = (s) => { s.uniforms.uGrund = GRUND; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGrund;').replace('#include <emissivemap_fragment>', AUGE + '\n#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uGrund;'); }; q.customProgramCacheKey = () => 'bwgrund2'; }
  if (/Leaves|Grass|Laub|Gras/.test(m.name)) { q.alphaTest = 0; q.side = THREE.DoubleSide; }
  STOFFE.set(m, q); return q;
}
const grobesNetz = (g) => { if (g.userData.bwGrob) return g.userData.bwGrob; const I = g.userData.weit || g.userData.fern?.[1]; if (!I || !I.length) return g; const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, a); n.setIndex(new THREE.BufferAttribute(Uint16Array.from(I), 1)); n.userData.shared = true; return g.userData.bwGrob = n; };
class Vorrat {
  constructor(name, max, grob = false) {
    this.max = max; this.n = 0; const e = lib['BW_' + name] || lib[name];   // sonst ein Modell der Ebene unter seinem vollen Namen
    this.netze = !e ? [] : e.parts.map(p => { const m = new THREE.InstancedMesh(grob ? grobesNetz(p.geo) : p.geo, modellstoff(p.still || p.mat), max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.count = 0; m.castShadow = !LEICHT && !grob; m.name = 'bw_' + name; return m; });
  }
  setze(mat) { if (this.n >= this.max || !this.netze.length) return; for (const m of this.netze) m.setMatrixAt(this.n, mat); this.n++; }
  fertig() { for (const m of this.netze) { m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = true; } this.n = 0; }
}

// ================================================================ Das Werk: bleibt über alle Runs bestehen, jede Ansicht hängt es in ihre Szene
let WERK = null; const ZUSATZ = [];   // Zusatzwerke (bossbild.js): an, bild, ab
export const zusatzwerk = (z) => ZUSATZ.push(z);
export const bosswerk = (view) => { WERK ||= new Bosswerk(); WERK.an(view); return WERK; };
const M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P1 = V(), S1 = V(), N1 = V(), E1 = new THREE.Euler();
class Bosswerk {
  constructor() { MUSTER ||= muster(LEICHT ? 256 : 512); this.gruppe = new THREE.Group(); this.gruppe.name = 'bosswerk'; this.zeichen = new Zeichen(); this.kaemme = new Kaemme(); this.schwaden = new Schwaden(); this.h = {}; for (const k of Object.keys(FORM)) this.h[k] = new Huelle(k); this.v = {}; this.st = {}; this.gruppe.add(this.zeichen.netz, this.kaemme.netz, this.schwaden.netz, ...Object.values(this.h).map(h => h.netz)); this.leeren(); }
  leeren() { this.hell(); GLUT.value = 0.75; this.schalen = new Map(); this.laeuft = []; this.dinge = []; this.stuecke = []; this.stoss = 0; this.laut = {}; this.schwaden.W = []; }
  an(view) {
    this.view = view; this.L = view.L; this.H = view.L.heightAt; this.leeren(); this.zeichen.clear(); ZEIT.value = 0; const id = view.ctx.ebene || 0; GRUND.value = id === 3 ? 0.42 : 0.12;
    for (const [n, a, b] of VORRAT[id] || []) if (!this.v[n]) { this.v[n] = new Vorrat(n, LEICHT ? b : a); this.v[n].netze.length && this.gruppe.add(...this.v[n].netze); }
    for (const n of STUECKE[id] || []) if (!this.st[n]) { this.st[n] = new Vorrat(n, LEICHT ? 34 : 110, true); this.st[n].netze.length && this.gruppe.add(...this.st[n].netze); }
    for (const z of ZUSATZ) z.an(this); view.scene.add(this.gruppe);
  }
  ab() { for (const z of ZUSATZ) z.ab(this); this.leeren(); this.zeichen.clear(); this.schwaden.update(0); for (const h of Object.values(this.h)) { h.n = 0; h.fertig(); } for (const h of [...Object.values(this.v), ...Object.values(this.st)]) { h.n = 0; h.fertig(); } this.kaemme.neu(); this.kaemme.fertig(); this.gruppe.removeFromParent(); }
  // ---- Hilfen
  get muster() { return musterbild(LEICHT); }
  y(x, z) { return this.H(x, z); }
  fern(x, z) { const c = this.view.ctx.camera.getWorldPosition(P1); return Math.hypot(c.x - x, c.z - z); }
  ton(n, x, z, weit = 26) { if ((this.laut[n] || 0) > ZEIT.value || x != null && this.fern(x, z) > weit) return; this.laut[n] = ZEIT.value + 0.09; sfx(n); }
  beben(x, z, r, k) { const d = this.fern(x, z); if (d > r + 7 || this.stoss > ZEIT.value) return; this.stoss = ZEIT.value + 0.14; this.view.ctx.shake(k * klemm(1.25 - d / (r + 7), 0.25, 1)); }
  blitz(x, y, z, c, l = 0.18) { if (this.fern(x, z) < 30) this.view.ctx.flash?.(V(x, y, z), c, l); }
  nach(t, fn, id) { this.laeuft.push({ t: -t, d: 0, id, ende: fn }); }
  lauf(d, fn, { vor = 0, ende = null, id = null } = {}) { this.laeuft.push({ t: -vor, d, fn, ende, id }); }
  boden(o) { return this.zeichen.lege(this.H, { ...o, nr: ART[o.s].nr }); }
  matrix(x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx, nx = 0, nz = 0, roll = 0) { Q1.setFromAxisAngle(UP, yaw); if (nx || nz) { N1.set(nx, 1, nz).normalize(); Q2.setFromUnitVectors(UP, N1); Q1.premultiply(Q2); } if (roll) Q1.multiply(Q2.setFromAxisAngle(N1.set(0, 0, 1), roll)); return M1.compose(P1.set(x, y, z), Q1, S1.set(sx, sy, sz)); }
  // Modell, das aus dem Boden schießt, kurz steht und wieder versinkt. h = Größe, t0 = Verzögerung, halt = Standzeit
  dorn(name, x, z, h, { t0 = 0, halt = 0.8, yaw = Math.random() * TAU, nx = 0, nz = 0, auf = 0.13, ab = 0.35, breit = 1, dy = -0.04 } = {}) { this.dinge.push({ name, x, y: this.y(x, z) + dy, z, h, yaw, nx, nz, t: -t0, auf, halt, ab, breit }); }
  // Trümmer: springen vom Boden ab und liegen kurz
  brocken(s, x, y, z, n, { kraft = 5, gr = 0.22, weit = 0.4, hoch = 1 } = {}) {
    const name = ART[s].brocken; if (!this.st[name]?.netze.length) return; const fern = this.fern(x, z); n = Math.round(n * (LEICHT ? 0.35 : 1) * (fern > 24 ? 0.4 : 1));
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * weit, v = kraft * wurf(0.35, 1); this.stuecke.push({ name, x: x + Math.cos(a) * r, y: y + 0.1, z: z + Math.sin(a) * r, vx: Math.cos(a) * v * 0.62, vy: v * wurf(0.75, 1.25) * hoch, vz: Math.sin(a) * v * 0.62, ax: wurf(-1, 1), ay: wurf(-1, 1), az: wurf(-1, 1), w: wurf(4, 13), r: Math.random() * TAU, s: gr * wurf(0.45, 1.3), t: 0, l: wurf(0.9, 1.7) }); }
  }
  staub(s, x, y, z, n, r, { a = 0.55, gr = 0.7, l = 1.3, auf = 0.6, c = null, d = 0.9, raus = 1 } = {}) { const C = c ? new THREE.Color(c) : ART[s].staubC || (ART[s].staubC = new THREE.Color(ART[s].staub)); n = Math.max(1, Math.round(n * (LEICHT ? 0.4 : 1))); for (let i = 0; i < n; i++) { const w = i / n * TAU + Math.random(), q = Math.sqrt(Math.random()) * r; this.schwaden.neu({ x: x + Math.cos(w) * q, y: y + wurf(0.1, 0.5), z: z + Math.sin(w) * q }, { boden: y - 0.05, vx: Math.cos(w) * (1 + r) * raus, vz: Math.sin(w) * (1 + r) * raus, vy: auf * wurf(0.5, 1.4), s: gr * 0.6, w: gr * wurf(0.8, 1.5), l: l * wurf(0.7, 1.2), a, d, c: C }); } }
  funken(s, x, y, z, n, o = {}) { const fx = this.view.ctx.fx, A = ART[s]; if (LEICHT) n = Math.ceil(n * 0.5); const p = V(x, y, z); fx.fine.emit(p, n, A.hell, { speed: 4.5, life: 0.7, gravity: 7, dir: UP, spread: 0.8, ...o }); fx.emit(p, Math.ceil(n * 0.3), s === 'eis' ? 0xffffff : A.rand, { speed: 3, life: 0.55, gravity: 5, dir: UP, spread: 0.7, ...o }); }
  stoss1(s, x, y, z, r, l = 0.45, kraft = 1, feuer = false, yq = 0.7) { const nr = ART[s].nr, sd = Math.random(); this.lauf(l, (dt, t) => { const k = t / l, q = r * (feuer ? 0.45 + 0.55 * Math.pow(k, 0.45) : 0.15 + 0.85 * Math.pow(k, 0.55)); this.h.kuppel.setze(this.matrix(x, y, z, sd * 6, q, q * yq, q), k, nr, sd, kraft, feuer ? 0 : 1); }); }
  // Verfinsterung: Belichtung und alle Lichter der Szene auf den Anteil k, ohne k zurück auf den alten Stand
  hell(k = null) { if (k != null || this.lampen) this.view?.ctx.hell?.(k == null ? 1 : k < 1 ? 0.25 + 0.75 * k : Math.min(k, 1.5)); if (k == null) { for (const [l, i] of this.lampen || []) l.intensity = i; this.lampen = null; return; } if (!this.lampen) { this.lampen = []; this.view.scene.traverse(o => { if (o.isLight) this.lampen.push([o, o.intensity]); }); } for (const [l, i] of this.lampen) l.intensity = i * k; }
  licht(s, x, z, r, h, l, kraft = 1) { const y = this.y(x, z), nr = ART[s].nr, sd = Math.random(); this.lauf(l, (dt, t) => this.h.saeule.setze(this.matrix(x, y, z, t, r, h, r), t / l, nr, sd, kraft)); }
  // Gleichmäßig verteilte Punkte in Kreis oder Ring
  fuelle(x, z, r, innen, n, fn) { for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.35) / n), R = innen + (r - innen) * q * 0.88, a = i * 2.39996 + x * 3; fn(x + Math.cos(a) * R, z + Math.sin(a) * R, q, Math.cos(a), Math.sin(a), i); } }
  // Allgemeiner Einschlag: Trümmer, Staub, Funken, Ton, Beben
  wucht(s, x, z, r, k = 1, ton = true) {
    const y = this.y(x, z); this.brocken(s, x, y, z, 5 + r * 3 * k, { kraft: 4 + r * 0.8, gr: 0.14 + r * 0.025, weit: r * 0.6 }); this.staub(s, x, y, z, 4 + r * 1.6, r * 0.6, { a: s === 'eis' ? 0.30 : 0.5, gr: 0.6 + r * 0.16 }); this.funken(s, x, y + 0.3, z, Math.round(10 + r * 8 * k), { speed: 3 + r, jitter: r });
    if (ton) { this.ton(ART[s].ton, x, z); this.beben(x, z, r, 0.16 + 0.05 * r * k); }
  }
  stacheln(s, x, z, r, innen, halt = 0.85, hoch = 1) { const A = ART[s], f = Math.PI * (r * r - innen * innen), n = Math.round(klemm(f * (LEICHT ? 0.42 : 0.85), 3, LEICHT ? 9 : 18)); this.fuelle(x, z, r, innen, n, (px, pz, q, cx, cz, i) => this.dorn(A.stachel[i % 2], px, pz, (innen ? 1.3 : 2.15 - q * 0.95) * hoch * wurf(0.85, 1.15), { t0: q * 0.07, halt: halt + wurf(0, 0.2), nx: cx * q * 0.38, nz: cz * q * 0.38, breit: 1.05 })); }
  // ---- Ereignis vom Spielleiter
  event(ev) { const f = TUN[ev.a]; if (!f) return; const s = ART[ev.s] ? ev.s : 'erz'; f(this, ev, s, ev.id != null ? this.view.enemies.get(ev.id) : null); }
  maul(v, vor = 1, hoch = null) { if (v.bwMaul === undefined) { v.bwMaul = null; v.root.traverse(o => { if (!v.bwMaul && o.isBone && /kiefer|jaw|maul|head|kopf/i.test(o.name)) v.bwMaul = o; }); } const g = v.root.rotation.y, sx = Math.sin(g), sz = Math.cos(g); if (v.bwMaul && hoch == null) { v.bwMaul.updateWorldMatrix(true, false); const e = v.bwMaul.matrixWorld.elements; return V(e[12] + sx * vor * 0.6, e[13] + 0.1, e[14] + sz * vor * 0.6); } return V(v.root.position.x + sx * vor, v.root.position.y + (hoch ?? v.def.hc), v.root.position.z + sz * vor); }

  // ---- Je Bild
  update(dt) {
    ZEIT.value += dt; const T = this.view.enemies; this.kaemme.neu();
    const alt = this.laeuft; this.laeuft = []; for (const l of alt) { if (l.id != null) { const v = T.get(l.id); if (!v || v.dead || v.st === 5) { l.ab?.(); continue; } } l.t += dt; if (l.t < 0) { this.laeuft.push(l); continue; } if (l.fn && l.t < l.d) { l.fn(dt, l.t); this.laeuft.push(l); } else l.ende?.(); }
    // Dornen
    this.dinge = this.dinge.filter(d => { d.t += dt; if (d.t < 0) return true; const a = d.t / d.auf, e = (d.t - d.auf - d.halt) / d.ab; if (e >= 1) return false; const w = a < 1 ? rueck(a) : 1, z = e > 0 ? e * e : 0, zit = a >= 1 && e < 0 ? 0 : a < 1 ? Math.sin(d.t * 90) * 0.02 : 0, b = d.h * d.breit * (0.62 + 0.38 * Math.min(1, a)) * (1 - z * 0.35); this.v[d.name]?.setze(this.matrix(d.x + zit, d.y - z * d.h * 1.05, d.z, d.yaw, b, d.h * Math.max(0.02, w), b, d.nx, d.nz)); return true; });
    // Trümmer
    this.stuecke = this.stuecke.filter(p => { p.t += dt; if (p.t > p.l) return false; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const b = this.H(p.x, p.z) + p.s * 0.35; if (p.y < b) { p.y = b; p.vy = p.vy < -2 ? -p.vy * 0.32 : 0; p.vx *= 0.55; p.vz *= 0.55; p.w *= 0.4; } p.r += p.w * dt; const k = p.s * weich(0, 0.3, p.l - p.t); Q1.setFromAxisAngle(N1.set(p.ax, p.ay, p.az).normalize(), p.r); this.st[p.name].setze(M1.compose(P1.set(p.x, p.y, p.z), Q1, S1.set(k, k, k))); return true; });
    for (const v of T.values()) if (v.def.phasen && !v.dead && v.st !== 5) this.zorn(v, dt);
    for (const z of ZUSATZ) z.bild(this, dt); this.zeichen.update(); this.kaemme.fertig(); this.schwaden.update(dt); for (const h of Object.values(this.h)) h.fertig(); for (const h of Object.values(this.v)) h.fertig(); for (const h of Object.values(this.st)) h.fertig();
  }
  // Ab halbem Leben: Splitter kreisen um den Boss, sein Körper glimmt, unter ihm brennt ein Kreis
  zorn(v, dt) {
    const s = v.def.thema; if (!ART[s]) return; const zwei = v.hp <= 50 && v.st !== 8; v.zorn = klemm((v.zorn || 0) + (zwei ? dt * 0.8 : -dt * 2)); if (!v.zorn) { v.glimm = null; return; }
    const A = ART[s], p = v.root.position, t = ZEIT.value, R = v.def.radius + 0.75, n = LEICHT ? 4 : 9, k = v.zorn, P = this.st[A.brocken]; (v.glimm ||= new THREE.Color()).copy(A.hellC).multiplyScalar((v.def.glimm ?? 0.05) * k * (0.8 + 0.4 * Math.sin(t * 3.3)));
    if (!v.root.visible) return; if (P) for (let i = 0; i < n; i++) { const a = i * TAU / n + t * (i % 2 ? 0.9 : -0.7), r = R + 0.25 * Math.sin(t * 1.3 + i * 2), y = p.y + v.def.hc * (0.35 + 0.95 * ((i * 0.37) % 1)) + 0.18 * Math.sin(t * 2 + i), q = (0.13 + 0.05 * (i % 3)) * k * (v.bossW ? 1.35 : 1); E1.set(t + i, t * 1.3 + i, 0); P.setze(M1.compose(P1.set(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r), Q1.setFromEuler(E1), S1.set(q, q, q))); }
    this.h.scheibe.setze(this.matrix(p.x, this.y(p.x, p.z) + 0.06, p.z, 0, R * 1.5, 1, R * 1.5), 0, A.nr, 0.3, 0.8 * k, 1);
    if (Math.random() < dt * (LEICHT ? 7 : 16)) { const a = Math.random() * TAU; this.view.ctx.fx.fine.emit(V(p.x + Math.cos(a) * R * 0.8, p.y + Math.random() * v.def.hc * 1.6, p.z + Math.sin(a) * R * 0.8), 2, A.hell, { speed: 0.5, life: 1.1, gravity: -1.4 }); }
    if (Math.random() < dt * 3) { const x = p.x + wurf(-R, R), z = p.z + wurf(-R, R), y = this.y(x, z); this.schwaden.neu({ x, y: y + 0.35, z }, { boden: y, s: 0.35, w: 0.9, l: 1.8, a: 0.17 * k, d: 0.35, c: A.hellC, vy: 0.8 }); }
  }
  // ---- Geschosse der Minibosse: Modell, Größe, Bewegung (pfeil = Spitze voraus mit Drall, sonst Taumeln), Thema und Schweif. Alle gleichen
  // liegen in einem Vorrat (ein Aufruf je Stoff, auch wenn 28 Dornen fliegen)
  minigeschoss(kind) {
    const M = MINIGESCHOSS[kind], P = this.v[M.n]; if (!P?.netze.length) return null; const g = new THREE.Group(), A = ART[M.s], nr = A.nr, sd = Math.random(), ax = wurf(4, 9), az = wurf(-3, 3), dreh = new THREE.Quaternion(); let q = 0, t = 0;
    g.userData.bw = (v, dt) => { t += dt; const p = g.position, l = Math.hypot(v.vx, v.vy, v.vz), gr = M.gr * weich(-0.05, 0.12, t);
      if (M.pfeil) { if (l > 0.1) dreh.setFromUnitVectors(N1.set(0, 0, 1), S1.set(v.vx / l, v.vy / l, v.vz / l)); Q1.copy(dreh).multiply(Q2.setFromAxisAngle(N1.set(0, 0, 1), t * M.pfeil)); } else { E1.set(t * ax, sd * 6, t * az); Q1.setFromEuler(E1); }
      P.setze(M1.compose(P1.copy(p), Q1, S1.set(gr, gr, gr)));
      if (M.glanz) { const k = M.glanz * (1 + 0.08 * Math.sin(t * 23)); this.h.kuppel.setze(this.matrix(p.x, p.y, p.z, t * 4, k), 0.14, nr, sd + t * 0.1, 0.75, 1); }
      if (M.schweif && l > 0.1) { Q1.setFromUnitVectors(N1.set(0, 0, 1), S1.set(-v.vx / l, -v.vy / l, -v.vz / l)); const b = M.schweif * 0.42; this.h.atem.setze(M1.compose(P1.copy(p), Q1, S1.set(b, b, M.schweif * 2.4)), 0, nr, sd, 0.85); }
      if ((q += dt) < 0.035) return; q = 0; if (M.funken) this.view.ctx.fx.fine.emit(V(p.x, p.y, p.z), LEICHT ? 1 : M.funken, Math.random() < 0.35 ? A.rand : A.hell, { speed: 0.7, life: 0.45, gravity: M.s === 'glut' ? -1.5 : 2, jitter: M.gr * 0.4 }); if (M.staub && Math.random() < 0.7) this.schwaden.neu(p, { s: 0.14 * M.staub, w: 0.45 * M.staub, l: 0.7, a: 0.35, d: 0.8, c: M.s === 'glut' ? SCHWARZ : A.staubC || (A.staubC = new THREE.Color(A.staub)), vy: 0.2 }); };
    return g;
  }
  // ---- Geschosse: Wurfhacke und Sprengfass
  geschoss(kind) {
    if (MINIGESCHOSS[kind]) return this.minigeschoss(kind);
    const n = { bwhacke: 'BW_Z_Hacke', bwfass: 'BW_Z_Fass' }[kind]; if (!n || !lib[n]) return null; const g = new THREE.Group(), m = instantiate(n, { still: true }), halt = new THREE.Group(); m.traverse(o => { if (o.isMesh) o.material = modellstoff2(o.material); }); halt.add(m); g.add(halt); let z = 0;
    if (kind === 'bwhacke') { m.rotation.x = Math.PI / 2; m.scale.setScalar(0.95); } else m.scale.setScalar(0.85);
    g.userData.bw = (v, dt) => { if (kind === 'bwhacke') { halt.rotation.y += dt * 19; const h = g.position; for (const q of [0, Math.PI]) this.h.hieb.setze(this.matrix(h.x, h.y - 0.02, h.z, halt.rotation.y + q, 0.95), 0.5, 2, q, 0.8, 1); if ((z += dt) > 0.05) { z = 0; const a = halt.rotation.y, p = g.position; for (const q of [0, Math.PI]) this.view.ctx.fx.fine.emit(V(p.x + Math.sin(a + q + 1.2) * 0.7, p.y, p.z + Math.cos(a + q + 1.2) * 0.7), 2, 0x8affea, { speed: 0.3, life: 0.35 }); } } else { halt.rotation.x += dt * 7; halt.rotation.z += dt * 2; const p = g.position; this.view.ctx.fx.fine.emit(V(p.x, p.y + 0.5, p.z), 2, Math.random() < 0.5 ? 0xffc040 : 0xff7a20, { speed: 1.4, life: 0.4 }); if ((z += dt) > 0.09) { z = 0; this.schwaden.neu(p, { s: 0.15, w: 0.4, l: 0.7, a: 0.4, d: 0.8, c: SCHWARZ, vy: 0.5 }); } } };
    return g;
  }
}
const MINIGESCHOSS = {
  bweichel: { n: 'N_Eichel', gr: 0.9, s: 'natur', pfeil: 3, funken: 2, staub: 0.6 },
  mberde: { n: 'N_Brocken', gr: 0.75, s: 'natur', staub: 1.2 }, mbdorn: { n: 'N_Dornpfeil', gr: 1.25, s: 'natur', pfeil: 6, funken: 2, schweif: 0.8 },
  mbnetz: { n: 'Z_Netzball', gr: 1, s: 'erz', pfeil: 5, funken: 2 }, mbsplitter: { n: 'Z_Splitter', gr: 1.05, s: 'erz', pfeil: 9, funken: 2, schweif: 0.6 },
  mbfaust: { n: 'S_Faust', gr: 1.15, s: 'sand', pfeil: 3, staub: 1.5, funken: 3, schweif: 1.1 }, mbkugel: { n: 'G_Kugel', gr: 1, s: 'glut', pfeil: 4, staub: 0.9, funken: 4, schweif: 0.9, glanz: 0.55 },
};
const SCHWARZ = new THREE.Color(0x2a2220), EINZEL = new Map();
const FREI = new WeakMap();
// Feste Teile eines feindlichen Geschosses bekommen den Augenschutz (Kopie des Stoffs, sonst träfe es auch die Felsen der Landschaft)
export function augenfrei(g) { g.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || m.transparent || !(m.isMeshLambertMaterial || m.isMeshStandardMaterial)) return; let q = FREI.get(m); if (!q) { q = m.clone(); q.userData = { ...m.userData, shared: true }; const alt = m.onBeforeCompile, k = m.customProgramCacheKey(); q.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', AUGE + '\n#include <emissivemap_fragment>'); }; q.customProgramCacheKey = () => 'bwFrei' + k; FREI.set(m, q); } o.material = q; }); return g; }
// Wie modellstoff, aber für einzelne Netze (ohne Lagen): Leuchten als Eigenfarbe
// Geschosse leuchten leicht aus eigener Farbe, damit man sie auch in der dunklen Mine rechtzeitig sieht
function modellstoff2(m) { if (EINZEL.has(m)) return EINZEL.get(m); const q = m.clone(), l = /Leucht/.test(m.name); q.userData = { shared: true }; q.emissive.set(l ? 0x9adfd8 : 0xffffff); q.emissiveIntensity = l ? 0.7 : 0.55; q.emissiveMap = m.map; q.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', AUGE + '\n#include <emissivemap_fragment>'); }; q.customProgramCacheKey = () => 'bwEinzel'; EINZEL.set(m, q); return q; }

// Stoff, der k-fach in seiner eigenen Farbe leuchtet (Bild mal Eckfarben), für einzelne Netze: Geschosse der Minibosse, Lagerschmuck in der Mine
const HELL = new Map();
export function eigenhell(m, k, puls = false) { const n = m.uuid + k + puls; if (HELL.has(n)) return HELL.get(n); const q = m.clone(); q.userData = { shared: true }; q.emissive?.set(0); q.onBeforeCompile = (s) => { s.uniforms.uEigen = { value: k }; s.uniforms.uT = ZEIT; if (puls) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBw = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uEigen, uT;' + (puls ? ' varying vec3 vBw;' : '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uEigen' + (puls ? ' * (0.75 + 0.4 * sin(uT * 2.3 + dot(vBw, vec3(0.9, 1.6, 0.7))))' : '') + ';'); }; q.customProgramCacheKey = () => 'bwEigen' + puls; HELL.set(n, q); return q; }

// ================================================================ Einschläge der Kreise
const WUCHT = {
  stachel(B, x, z, r, i, s) { B.stacheln(s, x, z, r, i); B.wucht(s, x, z, r); },
  schlag(B, x, z, r, i, s) {
    const y = B.y(x, z); if (i > 0) { const n = Math.round(klemm(TAU * (r + i) / 2 / 1.25, 6, LEICHT ? 14 : 34)), A = ART[s]; for (let k = 0; k < n; k++) { const a = k * TAU / n + wurf(-0.08, 0.08), R = wurf(i + 0.5, r - 0.4); B.dorn(A.stachel[k % 2], x + Math.cos(a) * R, z + Math.sin(a) * R, wurf(0.9, 1.5), { t0: wurf(0, 0.05), halt: 0.45, nx: Math.cos(a) * 0.35, nz: Math.sin(a) * 0.35 }); } }
    else { B.stoss1(s, x, y + 0.2, z, r * 1.25, 0.42, 1.2, false, 0.55); B.fuelle(x, z, r, r * 0.55, LEICHT ? 5 : 11, (px, pz, q, cx, cz, k) => B.dorn(ART[s].stachel[k % 2], px, pz, wurf(0.55, 0.95), { t0: q * 0.06, halt: 0.5, nx: cx * 0.75, nz: cz * 0.75 })); }
    B.wucht(s, x, z, r, 1.3); B.blitz(x, y + 1, z, ART[s].hell, 0.12); B.ton('slam', x, z);
  },
  ausbruch(B, x, z, r, i, s) { B.licht(s, x, z, r * 0.7, 5, 0.6, 1.2); B.stoss1(s, x, B.y(x, z) + 0.2, z, r * 1.2, 0.45, 1); B.wucht(s, x, z, r, 1.6); B.staub(s, x, B.y(x, z) + 0.5, z, 10, r * 0.5, { auf: 3.5, gr: 1 }); },
  kaefig(B, x, z, r, i, s) { const [m, h] = ART[s].zange, R = (r + i) / 2, n = Math.round(klemm(TAU * R / 1.35, 7, LEICHT ? 9 : 14)); for (let k = 0; k < n; k++) { const a = k * TAU / n, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; B.dorn(m, px, pz, h * wurf(0.92, 1.1), { t0: k % 2 * 0.05, halt: 0.95, yaw: a + Math.PI, auf: 0.17, ab: 0.4 }); if (k % 3 === 0) B.brocken(s, px, B.y(px, pz), pz, 4, { kraft: 4, gr: 0.16 }); } B.staub(s, x, B.y(x, z), z, 9, r, { gr: 0.8 }); B.funken(s, x, B.y(x, z) + 0.3, z, 30, { jitter: r * 1.6 }); B.ton(ART[s].ton, x, z); B.beben(x, z, r, 0.25); },
  hand(B, x, z, r, i, s) { WUCHT.kaefig(B, x, z, r, i, s); B.stoss1(s, x, B.y(x, z) + 0.1, z, r * 1.1, 0.5, 0.7, false, 0.4); },
  explosion(B, x, z, r, i, s) { const y = B.y(x, z); B.stoss1(s, x, y + 0.5, z, r * 0.95, 0.75, 1, true, 0.85); B.stoss1(s, x, y + 0.3, z, r * 1.35, 0.35, 1.3); B.wucht(s, x, z, r, 1.5, false); B.staub(s, x, y + 0.8, z, 9, r * 0.5, { c: 0x4e3c38, auf: 2.4, gr: 1.0, l: 1.25, a: 0.42 }); B.view.ctx.fx.big.emit(V(x, y + 0.5, z), LEICHT ? 8 : 18, 0xff8a2a, { speed: 4, life: 0.6, gravity: -2 }); B.ton('explode', x, z, 40); B.beben(x, z, r, 0.45); B.blitz(x, y + 1, z, 0xffa040, 0.25); },
  obelisk(B, x, z, r, i, s) { B.dorn('S_Obelisk', x, z, 1.6, { halt: 2.1, auf: 0.24, ab: 0.5, yaw: wurf(0, 1.5) }); B.wucht(s, x, z, r, 1.2); const y = B.y(x, z); B.lauf(1.55, (dt, t) => { if (Math.random() < dt * 22) { const a = Math.random() * TAU; B.view.ctx.fx.fine.emit(V(x + Math.cos(a) * 1.5, y + 3.4 + wurf(-1, 1), z + Math.sin(a) * 1.5), 2, 0xffe080, { speed: 2.4, dir: V(-Math.cos(a), 0, -Math.sin(a)), spread: 0.1, life: 0.5, drag: 0 }); } }, { vor: 0.2 }); },
  sonnenring(B, x, z, r, i, s) { const y = B.y(x, z); B.stoss1(s, x, y + 0.4, z, r * 1.05, 0.5, 1.5, false, 0.35); B.licht(s, x, z, 0.8, 6, 0.55, 1.6); B.funken(s, x, y + 0.5, z, 50, { speed: 7, gravity: 2, dir: null, spread: 1 }); B.staub(s, x, y, z, 8, r * 0.7, { c: 0xffd070, d: 0.25, a: 0.35 }); B.blitz(x, y + 2, z, 0xffd060, 0.2); B.ton('fireball', x, z); B.beben(x, z, r, 0.25); },
};

// ================================================================ Ereignisse (Felder: siehe bosskampf.js)
const TUN = {
  kreis(B, ev, s) { const { x, z, r, d, w } = ev, i = ev.i || 0; if (d > 0.05) { B.boden({ art: 0, x, z, r, innen: i / r, d, leben: w === 'nichts' ? 0 : 1.5, s }); B.ton('slamWarn', x, z, 24); } else B.boden({ art: 4, x, z, r, innen: i / r, d: 0, leben: 1.5, s }); if (WUCHT[w]) B.nach(d, () => WUCHT[w](B, x, z, r, i, s), ev.id); },
  linie(B, ev, s) {
    const { x, z, g, l, b, d, v } = ev, sx = Math.sin(g), sz = Math.cos(g), A = ART[s], n = Math.round(l / (LEICHT ? 1.7 : 1.05)); B.boden({ art: 2, x, z, g, l, b, d, v, leben: 1.3, s }); B.ton('slamWarn', x, z);
    for (let i = 0; i < n; i++) B.nach(d + i * l / n / v, () => { const q = (i + 0.5) * l / n, o = (i % 2 ? 1 : -1) * b * 0.22 + wurf(-0.12, 0.12), px = x + sx * q + sz * o, pz = z + sz * q - sx * o; B.dorn(A.stachel[i % 2], px, pz, wurf(1.35, 1.95) * (0.8 + 0.2 * b / 2), { halt: 0.75, nx: sx * 0.35 + sz * o * 0.3, nz: sz * 0.35 - sx * o * 0.3 }); if (!LEICHT && b > 1.9) B.dorn(A.stachel[(i + 1) % 2], x + sx * q - sz * o * 1.7, z + sz * q + sx * o * 1.7, wurf(0.7, 1.1), { halt: 0.65, nx: sx * 0.3 - sz * 0.4 * Math.sign(o), nz: sz * 0.3 + sx * 0.4 * Math.sign(o) }); if (i % 2 === 0) { const y = B.y(px, pz); B.brocken(s, px, y, pz, 3, { kraft: 4.2, gr: 0.15 }); B.staub(s, px, y, pz, 2, 0.5, { gr: 0.7 }); B.funken(s, px, y + 0.3, pz, 10); B.beben(px, pz, 1.5, 0.12); } if (i % 3 === 0) B.ton(A.ton, px, pz); }, ev.id);
  },
  kegel(B, ev, s, v) {
    const { x, z, g, r, h, d, w } = ev, l = ev.l || 0, o = { art: 1, x, z, g, r, h, d, leben: l || (w === 'nichts' ? 0.25 : 1.4), s, nr: ART[s].nr }, p = B.zeichen.lege(B.H, o);
    if (w === 'nichts') { B.ton('slamWarn', x, z, 24); return; }   // nur die Ansage: ein Hieb, keine Stacheln
    if (w !== 'fauch') { B.nach(d, () => { const n = Math.round(klemm(r * r * h * (LEICHT ? 0.35 : 0.8), 4, LEICHT ? 12 : 26)); for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.6) / n), a = g + ((i * 0.618) % 1 * 2 - 1) * h * 0.88, px = x + Math.sin(a) * q * r * 0.94, pz = z + Math.cos(a) * q * r * 0.94; B.dorn(ART[s].stachel[i % 2], px, pz, wurf(1, 1.7), { t0: q * 0.16, nx: Math.sin(a) * 0.3, nz: Math.cos(a) * 0.3 }); } B.wucht(s, x + Math.sin(g) * r * 0.55, z + Math.cos(g) * r * 0.55, r * 0.5, 1.3); }, ev.id); return; }
    // Atem: folgt der Drehung des Kopfes
    const nr = ART[s].nr, sd = Math.random(); let z2 = 0, g0 = g; B.lauf(l + 0.3, (dt, t) => { if (!v?.root) return; const gg = v.root.rotation.y, m = B.maul(v, 1), y = B.y(m.x, m.z), kr = weich(0, 0.2, t) * weich(0, 0.3, l + 0.3 - t), neig = Math.atan2(m.y - y - 0.9, r), q = Math.tan(Math.min(h, 1.1)) * r; if (Math.abs(gg - g0) > 0.02) { g0 = gg; o.g = gg; o.x = v.root.position.x; o.z = v.root.position.z; B.zeichen.lege(B.H, o, p); }
      E1.set(neig, gg, 0, 'YXZ'); B.h.atem.setze(M1.compose(m, Q1.setFromEuler(E1), S1.set(q, Math.min(1.7, q * 0.55), r)), t / l, nr, sd, kr); if (t > l) return;
      if ((z2 += dt) > (LEICHT ? 0.09 : 0.035)) { z2 = 0; const a = gg + wurf(-h, h) * 0.8, sp = r * wurf(0.8, 1.15); B.schwaden.neu(m, { vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: wurf(-1.4, 0.2) - neig * 2, zug: 0.7, s: 0.25, w: 1.7, l: 1.05, a: s === 'eis' ? 0.2 : 0.32, boden: y, d: 0.85, c: ART[s].tiefC.clone().lerp(ART[s].hellC, Math.random() * (s === 'eis' ? 0.75 : 0.45)) }); B.view.ctx.fx.fine.emit(m, LEICHT ? 2 : 5, ART[s].hell, { speed: r * 0.8, dir: V(Math.sin(a), -neig * 0.5, Math.cos(a)), spread: 0.22, life: 0.8, drag: 0.6 }); } }, { vor: d, id: ev.id });
    B.nach(d, () => B.ton('bwatem'), ev.id);
  },
  welle(B, ev, s) {
    const { x, z, r, v, d } = ev, lu = ev.lu || [], lw = ev.lw || 0.3, A = ART[s], n = LEICHT ? 14 : 40, a0 = Math.random() * TAU, off = (a) => lu.some(g => Math.abs(((a - g + Math.PI) % TAU + TAU) % TAU - Math.PI) < lw), L = r / v; if (d > 0.1) B.boden({ art: 0, x, z, r: 1.4, d, s });
    B.nach(d, () => { B.wucht(s, x, z, 1.4, 1); B.ton('bwwoge', x, z, 30); }, ev.id); let q = 0;
    B.lauf(L, (dt, t) => { const R = 0.6 + v * t, ein = weich(0, 0.12, t) * weich(0, 0.22, L - t); B.kaemme.setze(B.H, (i) => { const a = i * TAU, sx = Math.sin(a), sz = Math.cos(a); return [x + sx * R, z + sz * R, sx, sz, a * Math.max(2, Math.round(R)) , off(a) ? 0 : 1]; }, 'ring', ein * 1.05, A.nr, ein);
      for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; if (off(a)) continue; const sx = Math.sin(a), sz = Math.cos(a), px = x + sx * R, pz = z + sz * R, h = (0.52 + 0.20 * Math.sin(i * 7.3 + t * 11)) * ein * (0.7 + 0.3 * Math.min(1, R / 5)); B.v[A.stachel[i % 2]]?.setze(B.matrix(px, B.y(px, pz) - 0.04, pz, a + i, h * 1.25, h * 1.35, h * 1.25, sx * 0.75, sz * 0.75)); }
      if ((q += dt) > 0.05) { q = 0; for (let i = 0; i < (LEICHT ? 1 : 3); i++) { const a = Math.random() * TAU; if (off(a)) continue; const px = x + Math.sin(a) * (R - 0.4), pz = z + Math.cos(a) * (R - 0.4); B.staub(s, px, B.y(px, pz), pz, 1, 0.2, { gr: 0.55, l: 0.8, a: 0.4 }); B.funken(s, px, B.y(px, pz) + 0.4, pz, 3, { speed: 2 }); } } }, { vor: d, id: ev.id });
  },
  strahl(B, ev, s, bv) {
    const { x, z, n, v, g, l, b, d, zeit: dauer } = ev, A = ART[s], y0 = B.y(x, z), sd = Math.random(), hoch = 0.95, frei = B.L.walkAt; let q = 0;
    B.lauf(d + dauer + 0.3, (dt, t) => {
      const an = t > d, tt = Math.max(0, t - d), kr = an ? weich(0, 0.15, tt) * weich(0, 0.3, dauer + 0.3 - tt) : 0.16 + 0.2 * weich(0, d, t) * (0.6 + 0.4 * Math.sin(t * 30)), w = an ? b * 0.95 * (1 + 0.06 * Math.sin(t * 40)) : 0.06 + 0.08 * t / d, a0 = g + v * Math.min(tt, dauer);
      for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, sx = Math.sin(a), sz = Math.cos(a); let len = l; if (frei) for (let k = 1; k < l; k += 0.5) if (!frei(x + sx * k, z + sz * k)) { len = k; break; } B.h.strahl.setze(B.matrix(x + sx * 0.5, y0 + hoch, z + sz * 0.5, a, w, w, len), 0, A.nr, sd + i * 0.3, kr, len);
        if (an && t < d + dauer) { const ex = x + sx * len * 0.99, ez = z + sz * len * 0.99; if (Math.random() < dt * 26) { B.view.ctx.fx.fine.emit(V(ex, y0 + hoch, ez), 5, A.hell, { speed: 3.4, life: 0.4, gravity: 3 }); const k = wurf(1, len); B.view.ctx.fx.fine.emit(V(x + sx * k, y0 + 0.1, z + sz * k), 3, A.hell, { speed: 1.4, life: 0.6, gravity: -1.5 }); } if (Math.random() < dt * 5) B.staub(s, ex, y0 + 0.6, ez, 1, 0.2, { a: 0.3, gr: 0.6, c: A.hell, d: 0.2 }); } }
      const qh = bv?.root ? bv.root.position.y + bv.def.hc * 2.1 + 0.5 : y0 + 4; if (s === 'sand') { const k = weich(0, d * 0.7, t) * weich(0, 0.3, d + dauer + 0.3 - t); B.v.S_Sonne?.setze(B.matrix(x, qh, z, a0, 1.5 * k)); B.h.kuppel.setze(B.matrix(x, qh, z, t * 0.8, 0.95 * k * (1 + 0.04 * Math.sin(t * 9))), 0.10 + 0.05 * Math.sin(t * 5), A.nr, sd + t * 0.06, k, 0); B.h.kuppel.setze(B.matrix(x, qh, z, -t, 1.5 * k * (1 + 0.05 * Math.sin(t * 6))), 0.25, A.nr, sd, 0.8 * k, 1); if (Math.random() < dt * 30) B.view.ctx.fx.fine.emit(V(x + wurf(-1, 1), qh + wurf(-1, 1), z + wurf(-1, 1)), 2, 0xffe080, { speed: 1.2, life: 0.6 }); }
      B.h.scheibe.setze(B.matrix(x, y0 + 0.07, z, t, 1.6, 1, 1.6), 0, A.nr, sd, kr * 0.7); if (an && (q += dt) > 0.42 && t < d + dauer) { q = 0; B.ton('bwstrahl', x, z, 30); }
    }, { id: ev.id });
    B.ton('meteorCall', x, z, 30); B.nach(d, () => { B.blitz(x, y0 + 1.5, z, A.hell, 0.3); B.stoss1(s, x, y0 + 0.9, z, 3, 0.4, 1.2); }, ev.id);
  },
  wirbel(B, ev, s) {
    const { x, z, r, d, l } = ev, A = ART[s], sd = Math.random(), sp = ev.va != null, n = LEICHT ? 3 : 7; let q = 0; B.ton('bwwind', x, z, 30);
    B.lauf(d + l + 0.4, (dt, t) => { const T = klemm(t - d, 0, l), R = (ev.r0 || 0) + (ev.vr || 0) * T, a = (ev.a0 || 0) + (ev.va || 0) * T, wx = sp ? x + Math.cos(a) * R : x + ev.vx * T, wz = sp ? z + Math.sin(a) * R : z + ev.vz * T, y = B.y(wx, wz), k = weich(0, d, t) * weich(0, 0.4, d + l + 0.4 - t), h = r * 2.1 * k;
      B.h.trichter.setze(B.matrix(wx, y - 0.05, wz, 0, r * (0.45 + 0.55 * k), h, r * (0.45 + 0.55 * k)), 0, A.nr, sd, k); B.h.scheibe.setze(B.matrix(wx, y + 0.07, wz, 0, r, 1, r), 0, A.nr, sd, t < d ? 0.45 + 0.3 * Math.sin(t * 20) : k * 0.9);
      const P = B.st[A.brocken]; if (P) for (let i = 0; i < n; i++) { const hh = (i * 0.37 + t * 0.55) % 1, w = t * 7.5 + i * 2.1, rr = r * (0.3 + 0.75 * hh); E1.set(w, w * 0.7, 0); const g = (0.10 + 0.07 * (i % 3)) * k; P.setze(M1.compose(P1.set(wx + Math.cos(w) * rr, y + hh * h * 0.95, wz + Math.sin(w) * rr), Q1.setFromEuler(E1), S1.set(g, g, g))); }
      if ((q += dt) > (LEICHT ? 0.2 : 0.08) && t > d * 0.5) { q = 0; const w = Math.random() * TAU; B.staub(s, wx + Math.cos(w) * r * 0.7, y, wz + Math.sin(w) * r * 0.7, 1, 0.2, { gr: 0.65, l: 0.9, a: 0.35 }); B.view.ctx.fx.fine.emit(V(wx + Math.cos(w) * r * 0.8, y + wurf(0.2, h), wz + Math.sin(w) * r * 0.8), 2, A.hell, { speed: 2.6, dir: V(-Math.sin(w), 0.3, Math.cos(w)), spread: 0.2, life: 0.5 }); } }, { id: ev.id });
  },
  wand(B, ev, s) {
    const { x, z, g, b, l, v, d } = ev, lu = ev.lu || [], lw = ev.lw, A = ART[s], sx = Math.sin(g), sz = Math.cos(g), hoch = s === 'sand' ? 1.25 : 1.1, n = Math.round(b * 2 / (LEICHT ? 1.9 : 0.95)), da = (q) => { let k = weich(b, b - 0.6, Math.abs(q)); for (const m of lu) k = Math.min(k, weich(lw - 0.1, lw + 0.5, Math.abs(q - m))); return k; }; B.ton('meteorCall', x, z, 60); let zz = 0;
    for (const m of lu) B.boden({ art: 7, x: x + sz * m, z: z - sx * m, g, l, b: lw * 2, d: 0, leben: d + l / v, s, v: 0 });
    B.boden({ art: 2, x: x - sz * b, z: z + sx * b, g: g + Math.PI / 2, l: b * 2, b: 1.6, d, s });
    B.lauf(l / v, (dt, t) => { const q = v * t, ein = weich(0, 0.4, t) * weich(0, 0.35, l / v - t), ort = (p, k = 0) => [x + sx * (q + k) + sz * p, z + sz * (q + k) - sx * p]; B.kaemme.setze(B.H, (i) => { const p = (i * 2 - 1) * b, [px, pz] = ort(p); return [px, pz, sx, sz, p, da(p)]; }, 'wand', hoch * ein, A.nr, 1);
      for (let i = 0; i < n; i++) { const p = ((i + 0.5) / n * 2 - 1) * b, k = da(p); if (k < 0.5) continue; const vor = 0.35 * Math.sin(i * 5.7), [px, pz] = ort(p, vor), h = (1.55 + 0.45 * Math.sin(i * 3.1 + t * 7)) * ein * hoch; B.v[A.stachel[i % 2]]?.setze(B.matrix(px, B.y(px, pz) - 0.1 - 0.12 * Math.sin(t * 13 + i), pz, i * 1.9, h * 0.95, h, h * 0.95, sx * 0.38, sz * 0.38)); }
      if ((zz += dt) > 0.05) { zz = 0; for (let i = 0; i < (LEICHT ? 1 : 3); i++) { const p = wurf(-b, b); if (da(p) < 0.5) continue; const [px, pz] = ort(p, 0.7), y = B.y(px, pz); B.staub(s, px, y, pz, 1, 0.3, { gr: 1.1, a: 0.5, auf: 1.2 }); B.funken(s, px, y + 1, pz, 4); if (Math.random() < 0.4) B.brocken(s, px, y + 0.5, pz, 2, { kraft: 4.5, gr: 0.18 }); } const [cx, cz] = ort(0); if (B.fern(cx, cz) < 9) B.beben(cx, cz, 4, 0.1); } }, { vor: d, id: ev.id });
    B.nach(d, () => B.ton('bwwoge', x, z, 60), ev.id);
  },
  bahn(B, ev, s) { B.boden({ art: 2, x: ev.x, z: ev.z, g: ev.g, l: ev.l, b: ev.b, d: ev.d, v: 14, leben: 1.2, s }); B.ton('slamWarn', ev.x, ev.z); },
  zug(B, ev, s) {
    const { x, z, g, l, v, d } = ev, sx = Math.sin(g), sz = Math.cos(g), A = ART[s]; let q = 0; B.nach(Math.max(0, d - 0.55), () => B.ton('bwlore', x, z, 40), ev.id);
    B.lauf(l / v + 0.25, (dt, t) => { const w = v * t, px = x + sx * w, pz = z + sz * w, y = B.y(px, pz), k = weich(0, 0.16, t) * weich(0, 0.25, l / v + 0.25 - t); B.v.Z_Lore?.setze(B.matrix(px, y + 0.02 + 0.03 * Math.sin(t * 47), pz, g, 1.65 * k, 1.65 * k, 1.65 * k, 0, 0, 0.03 * Math.sin(t * 31)));
      B.h.atem.setze(M1.compose(P1.set(px + sx * 1.2, y + 1.1, pz + sz * 1.2), Q1.setFromAxisAngle(UP, g + Math.PI), S1.set(1.4 * k, 1.2 * k, 5)), 0, A.nr, 0.4, 0.8 * k);
      if ((q += dt) > 0.03) { q = 0; for (const o of [-0.85, 0.85]) B.view.ctx.fx.fine.emit(V(px + sz * o, y + 0.1, pz - sx * o), LEICHT ? 2 : 5, Math.random() < 0.5 ? 0xffc040 : 0x8affea, { speed: 3.5, dir: V(-sx, 0.5, -sz), spread: 0.35, life: 0.4, gravity: 6 }); if (Math.random() < 0.6) B.staub(s, px, y, pz, 1, 0.6, { gr: 0.8, a: 0.4 }); B.beben(px, pz, 2, 0.12); } }, { vor: d, id: ev.id, ende: () => { const px = x + sx * l, pz = z + sz * l; B.stoss1(s, px, B.y(px, pz) + 1, pz, 2.4, 0.4, 1); B.wucht(s, px, pz, 1.6, 1.4); } });
  },
  // Furche und Erdauswurf hinter dem Keiler
  furche(B, ev, s) { const { x, z, g } = ev, y = B.y(x, z), e = 0.6, nx = (B.y(x - e, z) - B.y(x + e, z)) / (2 * e), nz = (B.y(x, z - e) - B.y(x, z + e)) / (2 * e); B.dorn('N_Furche', x, z, wurf(0.85, 1.1), { yaw: g + wurf(-0.15, 0.15), auf: 0.12, halt: 7, ab: 1.2, nx, nz, dy: -0.02 }); B.brocken(s, x, y, z, 6, { kraft: 5, gr: 0.17, weit: 0.6 }); B.staub(s, x, y, z, 3, 0.7, { gr: 0.9 }); },
  // ---- Endboss (Ebene 5)
  // Speerbann: fünf Speere fliegen vom Schwanz des Drachen in den Ring, zittern im Boden, Glutseile ziehen den Stern, am Ende zerspringen sie
  speere(B, ev, s, v) {
    const { x, z, g, r, d, l } = ev, A = ART[s], P = [0, 1, 2, 3, 4].map(i => { const a = g + i * TAU / 5; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; }), y0 = B.y(x, z); let von = null; v?.root.traverse(o => { if (o.name === 'Tail8') von = o.getWorldPosition(V()); }); von ||= V(x, y0 + 8, z); B.ton('bwhieb', von.x, von.z, 40);
    P.forEach(([px, pz], i) => {
      const y = B.y(px, pz), t0 = i * 0.03, hoch = 4.5 + i % 3, nx = Math.sin(i * 2.3 + g) * 0.17, nz = Math.cos(i * 2.3 + g) * 0.17, sd = Math.random(); let fest = false, q = 0; const ort = (k) => V(von.x + (px - von.x) * k, von.y + (y - 0.4 - von.y) * k + Math.sin(k * Math.PI) * hoch, von.z + (pz - von.z) * k);
      B.lauf(d + l + 0.45, (dt, t) => {
        if (t < d) { const k = klemm((t - t0) / (d - t0)), p = ort(k), n = ort(Math.min(1.02, k + 0.03)), rx = n.x - p.x, ry = n.y - p.y, rz = n.z - p.z, len = Math.hypot(rx, ry, rz) || 1, gr = 1.2 * weich(0, 0.2, k); Q1.setFromUnitVectors(UP, S1.set(-rx / len, -ry / len, -rz / len)).multiply(Q2.setFromAxisAngle(UP, t * 9)); B.v.G_Speer?.setze(M1.compose(P1.copy(p), Q1, S1.set(gr, gr, gr)));
          Q1.setFromUnitVectors(N1.set(0, 0, 1), S1.set(-rx / len, -ry / len, -rz / len)); B.h.atem.setze(M1.compose(P1.set(p.x - rx / len, p.y - ry / len, p.z - rz / len), Q1, S1.set(0.35, 0.35, 5)), 0, A.nr, sd, 0.9); if ((q += dt) > 0.03) { q = 0; B.view.ctx.fx.fine.emit(p, LEICHT ? 2 : 4, A.hell, { speed: 0.8, life: 0.5, gravity: -1 }); } return; }
        if (!fest) { fest = true; B.wucht(s, px, pz, 1.1, 1, i === 0); B.ton('bwfels', px, pz, 30); B.stoss1(s, px, y + 0.2, pz, 1.8, 0.35, 1); B.dorn('G_Stachel1', px, pz, 0.6, { halt: l - 0.1, nx: 0.6, nz: 0.2 }); }
        const tt = t - d, k = klemm(tt / l), zit = Math.sin(tt * 55 + i) * (Math.exp(-tt * 7) * 0.09 + 0.012 * k), e = Math.max(0, (tt - l) / 0.45); if (e > 0) return;
        B.v.G_Speer?.setze(B.matrix(px, y - 0.38, pz, sd * 6 + i, 1.2, 1.2, 1.2, nx + zit, nz)); B.h.scheibe.setze(B.matrix(px, y + 0.07, pz, t, 0.8 + 0.5 * k, 1, 0.8 + 0.5 * k), 0, A.nr, sd, 0.5 + 0.6 * k);
      }, { id: ev.id });
      B.nach(d + l, () => { B.brocken(s, px, y + 1, pz, 12, { kraft: 6, gr: 0.17 }); B.funken(s, px, y + 1.4, pz, 34, { speed: 6 }); B.licht(s, px, pz, 0.7, 5, 0.5, 1.4); }, ev.id);
    });
    const sd = Math.random(); B.lauf(l, (dt, t) => { const k = t / l; for (let i = 0; i < 5; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 2) % 5], len = Math.hypot(bx - ax, bz - az) * weich(0, 0.35, k), w = 0.05 + 0.13 * k * k + 0.02 * Math.sin(t * 50 + i); B.h.strahl.setze(B.matrix(ax, y0 + 1.05, az, Math.atan2(bx - ax, bz - az), w, w, len), 0, A.nr, sd + i * 0.2, 0.35 + 0.65 * k, len); if (Math.random() < dt * 14) { const q = Math.random(); B.view.ctx.fx.fine.emit(V(ax + (bx - ax) * q, y0 + 1, az + (bz - az) * q), 2, A.hell, { speed: 0.6, life: 0.6, gravity: 1.5 }); } } }, { vor: d, id: ev.id });
    B.nach(d + l, () => { B.ton('explode', x, z, 50); B.beben(x, z, r, 0.4); B.blitz(x, y0 + 1.5, z, A.hell, 0.2); }, ev.id);
  },
  // Obsidianpanzer: Schuppen fliegen heran und schließen sich zur Kuppel, sie bebt und glüht; 'riss' lockert sie, 'bruch' und 'platzt' sprengen sie weg
  panzer(B, ev, s, v) {
    const A = ART[s]; if (ev.w !== 'zu') {
      const q = B.schalen.get(ev.id); if (!q || q.weg) return; const { x, y, z } = q; if (ev.w === 'riss') { q.riss = ev.n; q.stoss = 1; B.brocken(s, x, y + 2, z, 10, { kraft: 7, gr: 0.2, weit: 3.6 }); B.funken(s, x, y + 2.5, z, 40, { speed: 7, jitter: 5 }); B.ton('bwfels', x, z, 40); return; }
      q.weg = ev.w; q.tw = 0; GLUT.value = 1.8; const voll = ev.w === 'platzt'; B.stoss1(s, x, y + 1.6, z, voll ? 9.5 : 6, 0.6, voll ? 1.6 : 0.9, voll); B.stoss1(s, x, y + 1, z, voll ? 12 : 7, 0.45, 1.5); B.brocken(s, x, y + 1.5, z, voll ? 34 : 22, { kraft: voll ? 11 : 6, gr: 0.24, weit: 3 }); B.staub(s, x, y + 0.5, z, 14, 4, { gr: 1.2 }); B.funken(s, x, y + 2, z, voll ? 90 : 50, { speed: voll ? 11 : 6, gravity: 4 }); B.ton('explode', x, z, 60); B.beben(x, z, 9, voll ? 0.8 : 0.4); B.blitz(x, y + 2, z, A.hell, voll ? 0.4 : 0.2); if (voll) B.boden({ art: 4, x, z, r: 7, d: 0, leben: 2.4, s }); return;
    }
    const AUGE = V(), { g, d, l } = ev, sx = Math.sin(g), sz = Math.cos(g), x = ev.x - sx * 0.5, z = ev.z - sz * 0.5, y = B.y(x, z), R = 4.7, HO = 4.1, q = { x, y, z, riss: 0, stoss: 0, weg: null, tw: 0 }, T = []; B.schalen.set(ev.id, q); let nr = 0;
    for (const [h, m, o] of LEICHT ? [[0.13, 11, 0], [0.45, 10, 0.5], [0.77, 7, 0.2], [1.08, 4, 0.6], [1.4, 2, 0.1]] : [[0.12, 13, 0], [0.42, 12, 0.5], [0.72, 10, 0.2], [1.02, 6, 0.6], [1.36, 3, 0.1]]) for (let j = 0; j < m; j++) { const a = (j + o) * TAU / m; T.push({ n: nr++ % 3 ? 'G_Platte1' : 'G_Platte2', a, h, t0: 0.28 * h + wurf(0, 0.22), w: wurf(-3, 3), v: wurf(7, 13), hoch: wurf(2, 7), dr: wurf(3, 9), ax: wurf(-1, 1), az: wurf(-1, 1), sd: Math.random() * 9 }); }
    const gr = LEICHT ? 2.65 : 2.35, X = V(), Y = V(), Z = V(), M2 = new THREE.Matrix4(); let ff = 0; B.ton('meteorCall', x, z, 40);
    B.lauf(d + l + 1.9, (dt, t) => { B.view.ctx.camera.getWorldPosition(AUGE);   // Scherben fliegen niemandem ins Gesicht
      if (!q.weg && (t > d + l + 0.4 || !v?.root || v.dead || v.st === 5)) TUN.panzer(B, { ...ev, w: 'bruch' }, s, v); if (q.weg) q.tw += dt; q.stoss = Math.max(0, q.stoss - dt * 3); const f = klemm((t - d) / l), eng = q.weg ? 0 : 0.012 + 0.03 * f * f + 0.05 * q.stoss, tw = q.tw;
      for (const p of T) { const k = klemm((t - p.t0) / 0.42); if (k <= 0) continue; const e = rueck(k), auf = 1 + 0.05 * q.riss + 0.04 * Math.sin(t * 2.3) * f, a = p.a + (1 - k) * p.w * 0.6, ch = Math.cos(p.h), sh = Math.sin(p.h), rr = (1 + (1 - e) * 0.9) * auf + Math.sin(t * 47 + p.sd) * eng, nx = Math.sin(a) * ch, nz = Math.cos(a) * ch;
        let px = x + nx * R * rr, py = y + sh * HO * rr * (0.25 + 0.75 * k), pz = z + nz * R * rr, m = gr * (0.4 + 0.6 * k); Y.set(nx, sh * 1.1, nz).normalize(); X.set(Math.cos(a), 0, -Math.sin(a)); Z.crossVectors(X, Y); Q1.setFromRotationMatrix(M2.makeBasis(X, Y, Z)); if (k < 1) Q1.multiply(Q2.setFromAxisAngle(N1.set(p.ax, 0.4, p.az).normalize(), (1 - k) * p.w));
        if (q.weg) { const vv = p.v * (q.weg === 'platzt' ? 1.25 : 0.6), b = B.y(px, pz) + 0.15; px += nx * vv * tw; pz += nz * vv * tw; py += (sh * vv * 0.7 + p.hoch) * tw - 8.5 * tw * tw; if (py < b) py = b; m *= 1 - weich(0.9, 1.6, tw); m *= weich(1.2, 3.6, AUGE.distanceTo(P1.set(px, py, pz))); if (m < 0.03) continue; Q1.premultiply(Q2.setFromAxisAngle(N1.set(p.ax, p.ay || 0.2, p.az).normalize(), p.dr * Math.min(tw, 1.1))); }
        B.v[p.n]?.setze(M1.compose(P1.set(px, py, pz), Q1, S1.set(m, m * 0.85, m))); }
      if (q.weg) return; const zu = weich(d * 0.4, d, t), pu = 0.75 + 0.25 * Math.sin(t * (4 + 10 * f)); B.h.kuppel.setze(B.matrix(x, y + 0.2, z, t * 0.4, R * 0.95, HO * 0.95, R * 0.95), 0.12 + 0.05 * Math.sin(t * 3), A.nr, 0.3 + t * 0.03, zu * (0.35 + 0.75 * f * f) * pu, 0); B.h.kuppel.setze(B.matrix(x, y, z, -t, R * 1.16, HO * 1.16, R * 1.16), 0.2, A.nr, 0.7, zu * (0.25 + 0.9 * f) * pu, 1); B.h.scheibe.setze(B.matrix(x, y + 0.07, z, t, R * 1.45, 1, R * 1.45), 0, A.nr, 0.5, zu * (0.35 + 0.65 * f), 1); GLUT.value = 0.75 + (2.6 * f * f + 1.2 * q.stoss) * pu;
      if ((ff += dt) > (LEICHT ? 0.09 : 0.04)) { ff = 0; const a = Math.random() * TAU, h = Math.random() * 1.3; B.view.ctx.fx.fine.emit(V(x + Math.sin(a) * Math.cos(h) * R, y + Math.sin(h) * HO, z + Math.cos(a) * Math.cos(h) * R), LEICHT ? 2 : 4, A.hell, { speed: 1.5, life: 0.8, gravity: -1.5 }); if (Math.random() < 0.3) B.staub(s, x + Math.sin(a) * R * 1.05, y, z + Math.cos(a) * R * 1.05, 1, 0.4, { gr: 0.7, a: 0.35 }); if (f > 0.6) B.beben(x, z, 9, 0.05 + 0.1 * (f - 0.6)); }
    }, { ende: () => { B.schalen.delete(ev.id); GLUT.value = 0.75; } });
  },
  // Feuergeist: löst sich aus dem Phönix, kreist zum Anfang seiner Bahn, rast mit angelegten Schwingen hindurch und zieht am Ende hoch
  geist(B, ev, s) {
    const { x, z, g, l, v, d, von } = ev, sx = Math.sin(g), sz = Math.cos(g), A = ART[s], T = l / v, y0 = B.y(x, z), a0 = V(...von), a1 = a0.clone().add(V(-sx * 2 + sz * 3, 4, -sz * 2 - sx * 3)), a2 = V(x - sx * 7, y0 + 4.6, z - sz * 7), a3 = V(x, y0 + 1.15, z), alt = V().copy(a0), D = V(sx, 0, sz), P = V(), QK = new THREE.Quaternion(), sd = Math.random(); let q = 0, roll = 0, yaw0 = g; B.ton('fireball', a0.x, a0.z, 40); B.nach(d - 0.15, () => B.ton('bwatem', x, z, 40));
    B.lauf(d + T + 0.45, (dt, t) => {
      if (t < d) { const k = weich(0, 1, t / d) * 0.35 + 0.65 * Math.pow(t / d, 1.4), i = 1 - k; P.copy(a0).multiplyScalar(i * i * i).addScaledVector(a1, 3 * i * i * k).addScaledVector(a2, 3 * i * k * k).addScaledVector(a3, k * k * k); } else { const tt = t - d, w = v * tt, e = Math.max(0, tt - T), px = x + sx * w, pz = z + sz * w; P.set(px, Math.max(B.y(Math.min(1, l / w) * (px - x) + x, Math.min(1, l / w) * (pz - z) + z), y0 - 1) + 1.15 + e * e * 19, pz); }
      N1.copy(P).sub(alt); if (N1.lengthSq() > 1e-5) D.lerp(N1.normalize(), Math.min(1, dt * 16)).normalize(); alt.copy(P); const yw = Math.atan2(D.x, D.z), dy = Math.atan2(Math.sin(yw - yaw0), Math.cos(yw - yaw0)); yaw0 = yw; roll += (klemm(-dy / Math.max(dt, 1e-3) * 0.25, -1.1, 1.1) - roll) * Math.min(1, dt * 8);
      const an = t > d && t < d + T, gr = 1.45 * weich(0, 0.25, t) * (ev.u ? 1 : 1 - weich(d + T + 0.15, d + T + 0.45, t)), fl = an ? 0.10 + 0.10 * Math.sin(t * 40) : 0.25 + 0.75 * Math.sin(t * 15), ho = 0.06 * Math.sin(t * 15 + 1); E1.set(-Math.asin(klemm(D.y, -1, 1)), yw, roll, 'YXZ'); QK.setFromEuler(E1); B.v.G_Geist?.setze(M1.compose(P1.set(P.x, P.y - ho, P.z), QK, S1.set(gr, gr, gr)));
      for (const sg of [1, -1]) { E1.set(an ? 0.12 : 0.1 * Math.cos(t * 15), sg * (an ? 0.5 : 0.08), sg * fl, 'YXZ'); Q1.copy(QK).multiply(Q2.setFromEuler(E1)); S1.set(sg * 0.13, 0.13, 0.28).multiplyScalar(gr).applyQuaternion(QK); B.v[sg > 0 ? 'G_GeistL' : 'G_GeistR']?.setze(M1.compose(P1.set(P.x + S1.x, P.y - ho + S1.y, P.z + S1.z), Q1, S1.set(gr, gr, gr))); }
      Q1.setFromUnitVectors(N1.set(0, 0, 1), S1.copy(D).negate()); B.h.atem.setze(M1.compose(P1.copy(P), Q1, S1.set(gr * 0.75, gr * 0.5, an ? 6.5 : 3.2)), 0, A.nr, sd, an ? 1 : 0.6); if (an) B.h.scheibe.setze(B.matrix(P.x, P.y - 1.08, P.z, 0, 1.6, 1, 1.6), 0, A.nr, sd, 0.6);
      if ((q += dt) > (LEICHT ? 0.05 : 0.025)) { q = 0; B.view.ctx.fx.fine.emit(P, LEICHT ? 2 : 5, Math.random() < 0.4 ? A.rand : A.hell, { speed: 1.4, life: 0.7, gravity: -1.5, jitter: 1.2 }); if (an) { B.view.ctx.fx.big.emit(V(P.x, P.y - 0.7, P.z), 1, Math.random() < 0.5 ? 0xff8a20 : 0xffc040, { speed: 0.8, life: 0.5, gravity: -2.5 }); if (!LEICHT && Math.random() < 0.4) B.schwaden.neu({ x: P.x - sx * 2, y: P.y, z: P.z - sz * 2 }, { c: SCHWARZ, a: 0.25, s: 0.3, w: 0.9, vy: 0.8, l: 0.9 }); } }
    }, { ende: () => { if (!ev.u) B.funken(s, P.x, P.y, P.z, 40, { speed: 4, dir: null, spread: 1, gravity: 1 }); } });
  },
  // Sonnenfinsternis: die Halle verdunkelt sich, über der Mitte wächst eine schwarze Sonne; hinter jeder Säule liegt eine sichere Gasse
  finster(B, ev, s, v) {
    const { x, z, d, r } = ev, A = ART[s], y = B.y(x, z), C = B.L.cover || [], sd = Math.random(), gassen = C.map(c => { const q = Math.hypot(c.x - x, c.z - z); return { a: Math.atan2(c.x - x, c.z - z), q, b: c.r * 0.85, h: Math.asin(klemm(c.r * 0.85 / q)) }; }); B.ton('bwwende', x, z, 60); B.ton('meteorCall', x, z, 60);
    for (const c of gassen) B.boden({ art: 7, x: x + Math.sin(c.a) * (c.q + 0.9), z: z + Math.cos(c.a) * (c.q + 0.9), g: c.a, l: Math.max(1.5, r - c.q - 0.9), b: c.b * 2, d: 0, leben: d + 0.25, s, v: 0 }); B.boden({ art: 0, x, z, r: 6, d, leben: 1.5, s });
    const hoch = (t) => (v?.root ? Math.min(v.root.position.y + 7, y + 14) : y + 11.5); let q = 0, h0 = y + 11.5;
    B.lauf(d + 0.18, (dt, t) => { const k = weich(0, 1, t / d), zu = klemm((t - d) / 0.18), gr = (0.25 + 2.75 * k) * (1 - 0.72 * zu) * (1 + 0.025 * Math.sin(t * 21) * k), h = h0 = hoch(t) - zu * 6; B.hell(1 - 0.85 * weich(0, 0.55, t / d)); GLUT.value = 0.75 + 2.6 * k;
      E1.set(t * 0.35, t * 0.9, 0.4); B.v.G_Sonne?.setze(M1.compose(P1.set(x, h, z), Q1.setFromEuler(E1), S1.set(gr, gr, gr))); B.h.kuppel.setze(B.matrix(x, h, z, t * 0.6, gr * 1.5), 0.2, A.nr, sd, 1.1 * k, 1); B.h.kuppel.setze(B.matrix(x, h, z, -t * 0.4, gr * 1.95), 0.35, A.nr, sd + 0.4, 0.8 * k, 1);
      for (let i = 0; i < (LEICHT ? 3 : 5); i++) { const a = t * 0.5 + i * TAU / (LEICHT ? 3 : 5), n = 0.35 + 0.2 * Math.sin(t * 2 + i * 2), len = gr * 2.6 * k; E1.set(n, a, 0, 'YXZ'); B.h.atem.setze(M1.compose(P1.set(x, h, z), Q1.setFromEuler(E1), S1.set(gr * 0.8, gr * 0.5, len)), 0, A.nr, sd + i * 0.17, 0.6 * k); }
      if ((q += dt) > 0.03) { q = 0; for (let i = 0; i < (LEICHT ? 2 : 5); i++) { const a = Math.random() * TAU, R = wurf(4, 13), hh = wurf(-7, 4), n = Math.hypot(R, hh); B.view.ctx.fx.fine.emit(V(x + Math.cos(a) * R, h + hh, z + Math.sin(a) * R), 2, A.hell, { speed: n * 1.25, dir: V(-Math.cos(a) * R / n, -hh / n, -Math.sin(a) * R / n), spread: 0.04, life: 0.75, drag: 0, gravity: 0 }); } if (Math.random() < 0.2) B.beben(x, z, 24, 0.05 + 0.12 * k); }
    }, { id: ev.id });
    B.nach(d + 0.18, () => { const A2 = 0.9; GLUT.value = 0.75; B.hell(2.2); B.stoss1(s, x, h0, z, r * 0.8, 0.7, 0.7, true); B.stoss1(s, x, y + 1.5, z, r * 1.25, 0.6, 1.8); B.stoss1(s, x, y + 1, z, r * 0.6, 0.6, 0.7, true, 0.3); B.licht(s, x, z, 3.5, 16, 0.9, 1.6); B.wucht(s, x, z, 5, 1.6, false); B.funken(s, x, h0, z, LEICHT ? 60 : 140, { speed: 15, dir: null, spread: 1, life: 1.2, gravity: 5 }); B.ton('explode', x, z, 90); B.beben(x, z, 26, 0.9); B.blitz(x, y + 3, z, A.hell, 0.55);
      // die Glutwoge läuft über den Boden, hinter jeder Säule bleibt sie aus
      const im = (a, R) => gassen.some(c => R > c.q && Math.abs(Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a))) < Math.max(0.03, Math.atan2(c.b, R))); let w = 0; B.lauf(A2, (dt, t) => { const R = 1 + (r - 1) * (1 - Math.pow(1 - t / A2, 1.7)), ein = weich(0, 0.05, t) * weich(0, 0.3, A2 - t); B.hell(1 + 1.2 * (1 - t / A2)); B.kaemme.setze(B.H, (i) => { const a = i * TAU, qx = Math.sin(a), qz = Math.cos(a); return [x + qx * R, z + qz * R, qx, qz, a * Math.round(R), im(a, R) ? 0 : 1]; }, 'wand', 1.5 * ein, A.nr, ein);
        if ((w += dt) > 0.04) { w = 0; for (let i = 0; i < (LEICHT ? 3 : 8); i++) { const a = Math.random() * TAU; if (im(a, R)) continue; const px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; B.view.ctx.fx.big.emit(V(px, B.y(px, pz) + 0.5, pz), 2, Math.random() < 0.5 ? 0xff8a20 : 0xffc040, { speed: 1.5, life: 0.6, gravity: -2 }); } } }, { ende: () => B.hell() });
    });
    B.nach(d + 1.6, () => { B.hell(); GLUT.value = 0.75; });   // falls der Phönix vorher fällt
  },
  // Benommen: Lichter und Splitter kreisen um den Kopf
  benommen(B, ev, s, v) { const l = ev.l; B.lauf(l, (dt, t) => { if (!v?.root) return; const m = B.maul(v, 0.2), k = weich(0, 0.2, t) * weich(0, 0.4, l - t), P = B.st[ART[s].brocken]; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 4.5, px = m.x + Math.cos(a) * 0.95, pz = m.z + Math.sin(a) * 0.95, py = m.y + 1.0 + 0.12 * Math.sin(t * 6 + i * 2); if (i % 2 && P) { E1.set(a, a * 2, 0); const q = 0.16 * k; P.setze(M1.compose(P1.set(px, py, pz), Q1.setFromEuler(E1), S1.set(q, q, q))); } else if (Math.random() < dt * 40) B.view.ctx.fx.emit(V(px, py, pz), 1, 0xffe27a, { speed: 0.15, life: 0.35, gravity: 0 }); } B.h.scheibe.setze(B.matrix(m.x, m.y + 0.95, m.z, t * 3, 1.15, 1, 1.15), 0, ART[s].nr, 0.4, 0.8 * k, 1); }, { id: ev.id }); if (v && v.actions.Hit) { B.view.play(v, 'Hit', 0.08, true); v.holdT = 0.7; } B.ton('slam', ev.x, ev.z); },
  // Flammensichel: rast flach über den Boden und zieht Feuer hinter sich her
  sichel(B, ev, s) {
    const { x, z, g, l, b, v } = ev, sx = Math.sin(g), sz = Math.cos(g), A = ART[s], y0 = B.y(x, z), T = l / v, sd = Math.random(); let q = 0, yy = y0; B.ton('fireball', x, z, 30);
    B.lauf(T, (dt, t) => { const w = v * t, px = x + sx * w, pz = z + sz * w, k = weich(0, 0.1, t) * weich(0, 0.18, T - t); yy += (Math.max(B.y(px, pz), y0 - 1.2) - yy) * Math.min(1, dt * 14); B.v.G_Sichel?.setze(B.matrix(px, yy - 0.18, pz, g, b / 1.5 * (0.6 + 0.4 * k), k, 1)); B.h.hieb.setze(B.matrix(px - sx * b * 0.55, yy + 0.42, pz - sz * b * 0.55, g, b * 1.25), 0.45, A.nr, sd, k, 1); B.h.scheibe.setze(B.matrix(px, yy + 0.06, pz, 0, b * 1.1, 1, b * 0.7), 0, A.nr, sd, k * 0.7);
      if ((q += dt) > 0.03) { q = 0; for (let i = 0; i < (LEICHT ? 2 : 5); i++) { const o = wurf(-b, b), ex = px + sz * o - sx * Math.abs(o) * 0.5, ez = pz - sx * o - sz * Math.abs(o) * 0.5; B.view.ctx.fx.big.emit(V(ex, yy + 0.25, ez), 1, Math.random() < 0.5 ? 0xff8a20 : 0xffc040, { speed: 0.6, life: 0.45, gravity: -2.5 }); } B.funken(s, px, yy + 0.2, pz, 4, { jitter: b, speed: 2 }); if (Math.random() < 0.5) B.schwaden.neu({ x: px - sx, y: yy + 0.5, z: pz - sz }, { c: SCHWARZ, a: 0.3, s: 0.3, w: 0.8, vy: 0.9, l: 0.9 }); } }, { ende: () => { const px = x + sx * l, pz = z + sz * l; B.stoss1(s, px, yy + 0.4, pz, b * 1.2, 0.35, 0.9, true); } });
  },
  zone(B, ev, s) {
    const { x, z, r, l, d } = ev, y = B.y(x, z); if (ev.w === 'netz') { B.boden({ art: 3, x, z, r, d, leben: l, s, kraft: 0.45 }); B.dorn('Z_Netz', x, z, r, { t0: d, auf: 0.16, halt: l - 0.9, ab: 0.7, dy: 0.03 }); B.staub(s, x, y, z, 4, r * 0.5, { c: 0xe8fff8, a: 0.3, gr: 0.6 }); B.funken(s, x, y + 0.2, z, 16, { jitter: r }); B.ton('bwhieb', x, z); return; }
    B.boden({ art: 3, x, z, r, d, leben: l, s }); if (s === 'natur') B.fuelle(x, z, r * 0.8, 0, LEICHT ? 2 : 4, (px, pz) => B.dorn('N_Pilz', px, pz, wurf(0.6, 1.05), { t0: d + wurf(0, 0.3), auf: 0.35, halt: l - 0.7, ab: 0.5 })); if (s === 'eis') B.fuelle(x, z, r * 0.85, 0, LEICHT ? 2 : 4, (px, pz, q, cx, cz, i) => B.dorn(ART.eis.stachel[i % 2], px, pz, wurf(0.3, 0.55), { t0: d + wurf(0, 0.2), halt: l - 0.7, ab: 0.5 }));
    let q = 0; B.lauf(l, (dt) => { if ((q += dt) < (LEICHT ? 0.22 : 0.09)) return; q = 0; const a = Math.random() * TAU, R = Math.sqrt(Math.random()) * r, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (s === 'glut') { B.view.ctx.fx.big.emit(V(px, y + 0.2, pz), 2, Math.random() < 0.5 ? 0xff7a18 : 0xff3a08, { speed: 0.5, life: 0.6, gravity: -3 }); B.view.ctx.fx.fine.emit(V(px, y + 0.3, pz), 2, 0xffd060, { speed: 1, life: 0.7, gravity: -2.5 }); if (Math.random() < 0.3) B.schwaden.neu({ x: px, y: y + 0.7, z: pz }, { c: SCHWARZ, a: 0.35, vy: 1.2, s: 0.3, w: 0.8 }); }
      else { B.schwaden.neu({ x: px, y: y + 0.25, z: pz }, { c: Math.random() < 0.5 ? ART[s].hellC : ART[s].tiefC, a: s === 'natur' ? 0.34 : 0.24, d: 0.45, s: 0.4, w: 0.9, vy: 0.45, l: 1.5 }); B.view.ctx.fx.fine.emit(V(px, y + 0.2, pz), 2, ART[s].hell, { speed: 0.4, life: 1.1, gravity: -0.9 }); } }, { vor: d });
  },
  regen(B, ev, s) {
    const { x, z, r, d } = ev, A = ART[s], [m, gr] = A.fall, y = B.y(x, z), dach = B.L.ceilAt ? Math.min(11, B.L.ceilAt(x, z) - y - 0.3) : 13, T = Math.min(0.62, d * 0.6), yaw = Math.random() * TAU, dr = wurf(-2, 2); B.boden({ art: 0, x, z, r, d, leben: 1.4, s });
    B.lauf(T, (dt, t) => { const k = t / T, h = dach * (1 - k * k); B.v[m]?.setze(B.matrix(x, y + h + gr * 0.55, z, yaw + dr * t, gr * Math.min(1, k * 6), gr * Math.min(1, k * 6), gr * Math.min(1, k * 6))); if (Math.random() < dt * 60) { B.view.ctx.fx.fine.emit(V(x + wurf(-0.4, 0.4), y + h + gr, z + wurf(-0.4, 0.4)), 2, A.hell, { speed: 0.5, life: 0.5 }); if (Math.random() < 0.5) B.staub(s, x, y + h + gr, z, 1, 0.2, { gr: 0.5, a: 0.3, l: 0.6 }); } }, { vor: d - T, id: ev.id });
    B.nach(d, () => { if (s === 'glut') return WUCHT.explosion(B, x, z, r, 0, s); B.stoss1(s, x, y + 0.2, z, r * 1.15, 0.35, 0.9, false, 0.5); B.fuelle(x, z, r * 0.85, 0, LEICHT ? 3 : 6, (px, pz, q, cx, cz, i) => B.dorn(A.stachel[i % 2], px, pz, wurf(0.6, 1.1), { halt: 0.5, nx: cx * 0.6, nz: cz * 0.6 })); B.wucht(s, x, z, r, 1.2); }, ev.id);
  },
  hieb(B, ev, s, v) { const { x, y, z, g, r, o } = ev, sd = Math.random(), nr = ART[s].nr; B.lauf(0.34, (dt, t) => { const p = v?.root ? v.root.position : ev; for (let i = 0; i < (LEICHT ? 1 : 2); i++) { E1.set(0.10 + i * 0.12, g, (o || 1) * (0.16 - i * 0.24), 'YXZ'); const q = r * (1.04 - i * 0.13); B.h.hieb.setze(M1.compose(P1.set(p.x, y - i * 0.28, p.z), Q1.setFromEuler(E1), S1.set(q, q, q)), t / 0.34, nr, sd + i * 0.4, 1.15 - i * 0.4, o || 1); } });
    for (let i = 0; i < 7; i++) B.nach(i * 0.02, () => { const a = g + (o || 1) * (i / 6 - 0.5) * 2.4, px = x + Math.sin(a) * r * 0.9, pz = z + Math.cos(a) * r * 0.9; B.view.ctx.fx.fine.emit(V(px, y, pz), LEICHT ? 2 : 5, ART[s].hell, { speed: 3, dir: V(Math.cos(a) * (o || 1), 0.1, -Math.sin(a) * (o || 1)), spread: 0.4, life: 0.4 }); if (i % 2) B.staub(s, px, B.y(px, pz), pz, 1, 0.2, { gr: 0.5, a: 0.35, l: 0.8 }); }); B.ton('bwhieb', x, z); B.beben(x + Math.sin(g) * r * 0.6, z + Math.cos(g) * r * 0.6, 1.5, 0.1); },
  ruf(B, ev, s) { const { x, z, r } = ev; B.boden({ art: 5, x, z, r: r * 1.15, d: 0.85, s }); B.licht(s, x, z, r * 0.7, 3.4, 1.3); B.funken(s, x, B.y(x, z) + 0.1, z, 26, { gravity: -2, speed: 1.6, jitter: r }); B.staub(s, x, B.y(x, z), z, 5, r * 0.6, {}); B.ton('spawn', x, z); },
  wende(B, ev, s, v) {
    const { x, z, d, r } = ev, A = ART[s], y = B.y(x, z); B.boden({ art: 6, x, z, r, d, s }); B.ton('bwwende', x, z, 60); let q = 0;
    B.lauf(d, (dt, t) => { const k = t / d; if (Math.random() < dt * 90) { const a = Math.random() * TAU, R = r * wurf(0.7, 1.2), h = wurf(0.2, 4); B.view.ctx.fx.fine.emit(V(x + Math.cos(a) * R, y + h, z + Math.sin(a) * R), 3, A.hell, { speed: R * 1.2, dir: V(-Math.cos(a), (2.4 - h) * 0.15, -Math.sin(a)), spread: 0.08, life: 0.75, drag: 0 }); }
      const P = B.st[A.brocken]; if (P) for (let i = 0; i < (LEICHT ? 7 : 18); i++) { const a = i * 2.4 + t * (2 + 4 * k), R = r * (1 - 0.72 * k) * (0.7 + 0.3 * Math.sin(i * 3)), h = (0.3 + (i * 0.37 % 1) * 3.6) * k, g = (0.14 + 0.06 * (i % 4)) * weich(0, 0.25, k); E1.set(a, a * 0.8, i); P.setze(M1.compose(P1.set(x + Math.cos(a) * R, y + h, z + Math.sin(a) * R), Q1.setFromEuler(E1), S1.set(g, g, g))); }
      if ((q += dt) > 0.3) { q = 0; B.beben(x, z, r + 4, 0.08 + 0.16 * k); B.staub(s, x, y, z, 3, r * 0.6, { gr: 0.7 }); } }, { id: ev.id });
    B.licht(s, x, z, 2.3, 9, d + 0.5, 0.9);
    B.nach(d, () => { B.stoss1(s, x, y + 1.2, z, r * 1.5, 0.7, 1.7); B.stoss1(s, x, y + 1, z, r * 0.7, 0.6, 1, true); B.licht(s, x, z, 3.2, 13, 0.9, 1.3); const n = LEICHT ? 12 : 26; for (let i = 0; i < n; i++) { const a = i * TAU / n, R = r * (0.62 + 0.3 * (i % 3) / 2); B.dorn(A.stachel[i % 2], x + Math.cos(a) * R, z + Math.sin(a) * R, wurf(1.4, 2.4), { t0: (i % 3) * 0.06, halt: 1.1, nx: Math.cos(a) * 0.5, nz: Math.sin(a) * 0.5 }); } B.brocken(s, x, y, z, 34, { kraft: 9, gr: 0.24, weit: 1.6 }); B.staub(s, x, y, z, 18, r * 0.7, { gr: 1.2, l: 1.9 }); B.funken(s, x, y + 1.2, z, 90, { speed: 9, gravity: 4 }); B.boden({ art: 4, x, z, r, d: 0, leben: 3, s }); B.ton('explode', x, z, 60); B.beben(x, z, r + 8, 0.8); B.blitz(x, y + 2, z, A.hell, 0.45); }, ev.id);
  },
  dreh(B, ev, s, v) { const { l, r } = ev, nr = ART[s].nr, sd = Math.random(); let q = 0; B.lauf(l, (dt, t) => { if (!v?.root) return; const p = v.root.position, k = weich(0, 0.2, t) * weich(0, 0.25, l - t); for (let i = 0; i < 2; i++) { E1.set(0.07, -t * 12 + i * Math.PI, 0.08, 'YXZ'); B.h.hieb.setze(M1.compose(P1.set(p.x, p.y + 1.5 - i * 0.35, p.z), Q1.setFromEuler(E1), S1.set(r, r, r)), 0.52, nr, sd + i * 0.3, k, -1); } B.h.scheibe.setze(B.matrix(p.x, B.y(p.x, p.z) + 0.07, p.z, 0, r, 1, r), 0, nr, sd, k * 0.8); if ((q += dt) > 0.07) { q = 0; const a = Math.random() * TAU, px = p.x + Math.cos(a) * r * 0.8, pz = p.z + Math.sin(a) * r * 0.8; B.staub(s, px, B.y(px, pz), pz, 1, 0.3, { gr: 0.8, a: 0.4 }); B.brocken(s, px, B.y(px, pz), pz, 1, { kraft: 4, gr: 0.14 }); B.funken(s, px, p.y + 1.2, pz, 3); B.ton('bwhieb', p.x, p.z); } }, { id: ev.id }); },
  sturm(B, ev, s, v) { const { l, b } = ev, nr = ART[s].nr, sd = Math.random(); let q = 0, weg = 0; B.ton('bwwind'); B.lauf(l, (dt, t) => { if (!v?.root) return; const p = v.root.position, g = v.root.rotation.y, sx = Math.sin(g), sz = Math.cos(g), k = weich(0, 0.1, t) * weich(0, 0.12, l - t); B.h.atem.setze(M1.compose(P1.set(p.x + sx * (b + 0.9), p.y + v.def.hc * 0.55, p.z + sz * (b + 0.9)), Q1.setFromAxisAngle(UP, g + Math.PI), S1.set(b * 1.25, v.def.hc * 0.8, 6.5)), 0, nr, sd, k); if ((q += dt) > 0.045) { q = 0; B.staub(s, p.x - sx, B.y(p.x, p.z), p.z - sz, 2, b * 0.7, { gr: 0.95, a: 0.5 }); B.brocken(s, p.x, B.y(p.x, p.z), p.z, 1.2, { kraft: 4, gr: 0.16, weit: b }); B.funken(s, p.x, B.y(p.x, p.z) + 0.2, p.z, 5, { jitter: b }); weg++; if (weg % 3 === 0) B.dorn(ART[s].stachel[weg % 2], p.x - sx * 0.6 + sz * (weg % 2 ? 1 : -1) * b * 0.8, p.z - sz * 0.6 - sx * (weg % 2 ? 1 : -1) * b * 0.8, wurf(0.5, 0.9), { halt: 0.5, nx: sz * (weg % 2 ? 0.6 : -0.6), nz: -sx * (weg % 2 ? 0.6 : -0.6) }); B.beben(p.x, p.z, 2.5, 0.14); } }, { id: ev.id, ende: () => { if (v?.root) B.wucht(s, v.root.position.x, v.root.position.z, 2, 1.2); } }); },
  ruhm(B, ev, s, v) { if (!v?.root) return; for (let i = 0; i < 4; i++) B.nach(0.35 + i * 0.16, () => { const m = B.maul(v, 0.8); B.stoss1(s, m.x, m.y, m.z, 5 + i, 0.6, 0.75, false, 0.9); }, ev.id); B.ton('ambush'); B.nach(0.4, () => B.beben(v.root.position.x, v.root.position.z, 14, 0.35), ev.id); },
  fauchen(B, ev, s, v) { const d = ev.d || 1; B.lauf(d, (dt, t) => { if (!v?.root || Math.random() > dt * 80) return; const m = B.maul(v, 1.2), a = Math.random() * TAU, b = wurf(-1, 1), R = 2.4 * (1 - 0.5 * t / d), o = V(Math.cos(a) * R, b * R * 0.7, Math.sin(a) * R); B.view.ctx.fx.fine.emit(m.clone().add(o), 2, ART[s].hell, { speed: R * 2.2, dir: o.normalize().negate(), spread: 0.06, life: 0.45, drag: 0 }); if (Math.random() < 0.3) B.schwaden.neu(m, { c: ART[s].hellC, d: 0.1, a: 0.3, s: 0.2, w: 0.5, l: 0.4, vy: 0 }); }, { id: ev.id }); B.ton('meteorCall'); },
  schwirr(B, ev, s, v) { const l = ev.l || 2, nr = ART[s].nr; let q = 0; B.ton('bwwind'); B.lauf(l, (dt, t) => { if (!v?.root) return; const p = v.root.position, y = B.y(p.x, p.z), k = weich(0, 0.4, t) * weich(0, 0.2, l - t); B.h.scheibe.setze(B.matrix(p.x, y + 0.07, p.z, 0, 3.4, 1, 3.4), 0, nr, 0.2, k * 0.6); if ((q += dt) > 0.05) { q = 0; const a = Math.random() * TAU; B.staub(s, p.x + Math.cos(a) * 1.8, y, p.z + Math.sin(a) * 1.8, 1, 0.3, { gr: 1.1, raus: 3, a: 0.45 }); } }, { id: ev.id }); },
};
export const bwArten = () => Object.keys(TUN);
// Weitere Bilder anmelden (bossbild.js) und die Werkzeuge dafür
// Modelle der Ebenen, die ein Boss (auch einer anderen Ebene) als Effekt benutzt: auslagern.js lässt sie geladen
export const bossmodelle = () => new Set(Object.values(VORRAT).flat().map(q => q[0]).filter(n => !lib['BW_' + n]));
export const neueBilder = (o) => Object.assign(TUN, o), neueWucht = (o) => Object.assign(WUCHT, o), wuchtVon = (w) => WUCHT[w], neueModelle = (id, L) => { for (const m of L) { const a = VORRAT[id].find(q => q[0] === m[0]); if (a) { a[1] = Math.max(a[1], m[1]); a[2] = Math.max(a[2], m[2]); } else VORRAT[id].push(m); } };
export const themen = ART, uhrzeit = ZEIT, bodenstoff = (v, f, u, extra) => { const m = stoff(v, KOPF + f + ENDE, extra); Object.assign(m.uniforms, u); return m; }, bwLeicht = () => LEICHT;
