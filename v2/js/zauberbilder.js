// Zauberbilder: jedes Gemälde im Magierschloss ist ein Fenster in eine kleine, lebendige Welt (Kits zauberbilder.glb und schlossbilder.glb, je auch als _mobil; die zweiten baut tools/bilder).
// Ein Bild = ein Netz = ein Zeichenaufruf, Rahmen eingeschlossen. Die Welt liegt mit echter Tiefe hinter der Wand:
//  - Ausschnitt: Der Shader verwirft alles, dessen Sehstrahl nicht durch die Rahmenöffnung geht (vier Ebenen durch Auge und Rahmenkante, linear in der Lage).
//  - Tiefe: Die ganze Welt wird in die zwei Zentimeter zwischen Bildebene und Wand gedrückt. Bildlage und Stereo bleiben dabei echt, nur der Tiefenwert ändert sich.
//    Ebenen bleiben im Tiefenpuffer Ebenen, darum genügt die Rechnung je Ecke (kein gl_FragDepth, kein Stencil).
// Bewegung: starre Teile mit Eltern (Bewegungsliste als Daten im Kit, gerechnet in stelle()), alles Weiche (Wasser, Fahnen, Rauch, Laub, Funkeln) im Shader.
// Fehlt das Kit, bleibt es bei den gemalten Bildern von früher.
import * as THREE from 'three';
import { lader } from './lader.js';

const TAU = Math.PI * 2, MAXT = 34, ZB = { an: false, szenen: {}, pinsel: null };
// welches Bild zu welchem Aufruf gehört: Art, dann Fassung (seed)
const WAHL = { schloss: { '*': 'Schloss' }, wiese: { 3: 'Muehle', '*': 'See' }, portrait: { 4: 'Magier', 5: 'Zauberin', '*': 'Alchemist' }, mine: { '*': 'Mine' }, lava: { 4: 'Vulkan', '*': 'Drachenhort' }, sterne: { '*': 'Sternkarte' } };
export const zauberName = (kind, seed) => { if (ZB.szenen[kind]) return kind; const n = WAHL[kind]?.[seed] || WAHL[kind]?.['*']; return n && ZB.szenen[n] ? n : null; };

export async function ladeZauberbilder(leicht, einzeln = null) {
  if (ZB.an) return;
  try {
    for (const u of einzeln ? einzeln.map(n => 'probe/' + n + '.glb') : ['zauberbilder', 'schlossbilder'].map(n => 'assets/' + n + (leicht ? '_mobil' : '') + '.glb')) (await lader.loadAsync(u)).scene.traverse(o => { if (o.isMesh && o.userData.teile) ZB.szenen[o.name.replace('ZB_', '')] = { geo: o.geometry, ...o.userData }; });
    ZB.pinsel = pinselstrich(); ZB.an = true; ZB.weit = leicht ? 6.5 : 13;   // ab hier genügt die schlichte Fassung
  } catch (e) { console.warn('Zauberbilder fehlen, die alten Gemälde bleiben hängen', e); }
}

// ---- Pinselstriche: kurze, leicht gebogene Striche mit Borstenspur. r = hell und dunkel, g = Farbauftrag (Glanzlichter), b = Leinwand
function pinselstrich() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(128,110,128)'; g.fillRect(0, 0, N, N);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const x = r() * N, y = r() * N, l = 14 + r() * 26, b = 4 + r() * 7, a = -0.5 + Math.sin(x / N * TAU) * 0.35 + Math.cos(y / N * TAU) * 0.35 + (r() - 0.5) * 0.7, h = 70 + r() * 116, n = 5;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -40 || x + dx > N + 40 || y + dy < -40 || y + dy > N + 40) continue;
      g.save(); g.translate(x + dx, y + dy); g.rotate(a); for (let k = 0; k < n; k++) { const q = (k + 0.5) / n - 0.5, hh = h + Math.sin(k * 2.4 + i) * 20; g.strokeStyle = `rgba(${hh | 0},${(60 + (k % 2) * 130 + (i % 5) * 12) | 0},128,0.72)`; g.lineWidth = b / n * 1.25; g.lineCap = 'round'; g.beginPath(); g.moveTo(-l / 2 + Math.abs(q) * 5, q * b); g.quadraticCurveTo(0, q * b - 2.5, l / 2 - Math.abs(q) * 8, q * b); g.stroke(); } g.restore(); }
  }
  const d = g.getImageData(0, 0, N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.data[(y * N + x) * 4 + 2] = 128 + 60 * Math.sin(x * TAU / 4) * (y % 4 < 2 ? 1 : -1) + (r() - 0.5) * 50; g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 2; return t;
}

const VERT = `
attribute vec4 _zbf; attribute vec4 _zbt;
uniform vec4 uTeil[${MAXT * 3}]; uniform vec4 uBild; uniform mat4 uZurueck; uniform float uT, uS;
varying vec4 vF; varying vec3 vN, vP, vK; varying vec2 vU; varying float vArt, vL, vZier;
float h11(float x) { return fract(sin(x * 127.1) * 43758.5453); }
void main() {
  vec3 p = position * 4.0, n = normal; int k = int(_zbt.x + 0.5) * 3, art = int(_zbt.y + 0.5); float a = _zbt.z / 255.0, b = _zbt.w / 255.0; vL = 1.0; vArt = _zbt.y; vZier = b; vF = vec4(_zbf.rgb * _zbf.rgb, _zbf.a);
  if (art == 1) vL = 1.0 + b * (0.5 * sin(uT * (7.0 + a * 5.0) + a * 40.0) * sin(uT * 3.1 + a * 17.0) + 0.25 * sin(uT * 17.0 + a * 90.0));
  else if (art == 3) { float w = sin(uT * 4.2 - a * 9.0 + b * 30.0), u = a * a * 0.6 + a * 0.4; p.z += w * 0.030 * u; p.y += cos(uT * 3.1 - a * 7.0 + b * 30.0) * 0.012 * u; n.x -= cos(uT * 4.2 - a * 9.0 + b * 30.0) * 0.6 * u; }
  else if (art == 4) { float f = fract(uT * 0.085 + a), hoch = b * 1.2; p = p * (0.35 + 1.5 * f) * smoothstep(0.0, 0.1, f) * smoothstep(1.0, 0.72, f) + vec3(sin(uT * 0.7 + a * 20.0) * 0.05 * f + 0.22 * f * f * hoch, f * hoch, cos(uT * 0.5 + a * 31.0) * 0.04 * f); vF.rgb *= 1.0 + 0.25 * f; vL = f; }
  else if (art == 5) { float f = fract(uT * (0.22 + 0.2 * h11(a)) + a * 7.0), w = h11(a * 3.7) * 6.283, v = 0.10 + 0.16 * h11(a * 9.1); p = p * (1.0 - f) * smoothstep(0.0, 0.05, f) + vec3(cos(w) * v * f, b * (2.4 * f - 2.2 * f * f), sin(w) * v * f); vL = 1.2 - 0.5 * f; }
  else if (art == 6) { float z = sin(uT * 0.21 + a * 51.0) + 0.4 * sin(uT * 0.13 + a * 23.0); vL = 0.10 + 0.95 * smoothstep(-0.25, 0.05, z) * (0.9 + 0.1 * sin(uT * 9.0 + a * 70.0)); }
  else if (art == 7) { float w = sin(uT * 1.1 + a * 6.0 + p.x * 2.5) * 0.7 + sin(uT * 2.7 + a * 11.0) * 0.3; p.x += w * b * 0.05; p.z += sin(uT * 0.9 + a * 9.0) * b * 0.03; p.y += sin(uT * 5.0 + p.x * 90.0 + p.z * 70.0) * b * 0.0045; }
  else if (art == 8) { float f = uS - b * 8.0, on = smoothstep(a, a + 0.03, f * 1.25) * (1.0 - smoothstep(0.86, 0.98, f)); on *= step(0.0, f) * step(f, 1.0); vL = (a > 0.84 ? 0.85 : 0.42) + 1.3 * on + 1.6 * smoothstep(0.05, 0.0, abs(f * 1.25 - a)) * step(0.0, f) * step(f, 1.0); }
  else if (art == 9) { float z = 0.55 + 0.45 * sin(uT * (1.2 + a * 3.0) + a * 60.0); vL = 0.45 + z * 0.9; }
  else if (art == 11) vL = 0.72 + 0.28 * sin(uT * 1.7 + a * 6.0);
  else if (art == 12) { float f = fract(uT * 0.055 + a), an = step(0.35, fract(a * 13.7 + floor(uT * 0.055 + a) * 0.37)); p = p * an * sin(f * 3.14159) * (0.7 + 0.5 * sin(uT * 4.0 + a * 50.0)) + vec3((h11(a) - 0.5) * uBild.x * 1.7 + sin(uT * 0.6 + a * 30.0) * 0.05, (h11(a * 5.3) - 0.62) * uBild.y * 1.7 + f * 0.34, 0.02 + f * (0.10 + 0.16 * h11(a * 2.9))); }
  vec4 q = vec4(p, 1.0); p = vec3(dot(uTeil[k], q), dot(uTeil[k + 1], q), dot(uTeil[k + 2], q)); n = vec3(dot(uTeil[k].xyz, n), dot(uTeil[k + 1].xyz, n), dot(uTeil[k + 2].xyz, n));
  vN = n; vP = p; vU = vec2(position.x + position.z * 0.25, position.y + position.z * 0.55) * 4.0;
  vec4 c = projectionMatrix * (modelViewMatrix * vec4(p, 1.0)); vec3 e = (uZurueck * vec4(cameraPosition, 1.0)).xyz; vK = vec3(0.0, 0.0, 1.0);
  if (art < 10 || art == 13 || art > 14) {
    if (e.z < 0.01) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
    float dz = e.z - p.z; vK = vec3(p.xy * e.z - e.xy * p.z, dz);
    // auf dem Sehstrahl von der Bildebene (s = 1) bis zur Rückwand (s = 1 + Tiefe / Abstand): die ganze Welt endet 1,4 cm hinter dem Bild. Linear in p, darum aus jeder Blickrichtung richtig, auch wenn Ecken hinter der Kamera liegen
    float kk = 0.7 * 0.02 / (e.z + 0.02) * (e.z + uBild.z) / uBild.z; c.z -= projectionMatrix[3][2] * (1.0 - kk) * p.z / e.z;
  }
  gl_Position = c;
}`;
const FRAG = `
uniform sampler2D uPinsel; uniform vec4 uBild, uNebel; uniform vec3 uSonne, uLicht, uSchatten, uHimmel; uniform mat4 uZurueck; uniform float uT, uRand, uHimmelArt, uNah;
varying vec4 vF; varying vec3 vN, vP, vK; varying vec2 vU; varying float vArt, vL, vZier;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  int art = int(vArt + 0.5); bool welt = art < 10 || art == 13 || art > 14; vec2 kante = abs(vK.xy) / max(vK.z, 1e-5);
  if (welt && (kante.x > uBild.x || kante.y > uBild.y)) discard;
  vec3 c = vF.rgb, e = normalize((uZurueck * vec4(cameraPosition, 1.0)).xyz - vP), n = normalize(vN); vec3 b = texture2D(uPinsel, vU * (welt ? 2.6 : 5.0)).rgb;
  if (art == 4 && dot(n, e) < 0.12 + 0.55 * vL * vL + 0.7 * (b.r - 0.40)) discard;   // Rauch franst in Pinselstrichen aus
  if (welt) {
    if (art == 13) {
      vec2 u = vP.xy / max(0.2, 1.6 - vP.z * 0.2); c *= 0.86 + 0.28 * b.r;
      if (uHimmelArt < 0.5) { float w = vn(vec2(u.x * 3.0 - uT * 0.03, u.y * 7.0)) * 0.65 + vn(vec2(u.x * 8.0 - uT * 0.05, u.y * 15.0 + 3.0)) * 0.35; c = mix(c, vec3(1.0, 0.97, 0.92), smoothstep(0.5, 0.86, w + (b.r - 0.5) * 0.25) * 0.55 * smoothstep(-0.25, 0.25, vP.y)); }
      else if (uHimmelArt < 1.5) { float w = vn(vec2(u.x * 2.2 - uT * 0.025, u.y * 5.0 + uT * 0.01)); c += uHimmel * 0.16 * smoothstep(0.45, 0.9, w + (b.r - 0.5) * 0.3); vec2 g = vU * 13.0; float s = h21(floor(g)); c += vec3(0.95, 0.97, 1.0) * step(0.80, s) * smoothstep(0.05 + 0.11 * fract(s * 37.0), 0.0, length(fract(g) - 0.5 - 0.3 * vec2(fract(s * 91.0) - 0.5, fract(s * 53.0) - 0.5))) * (0.62 + 0.38 * sin(uT * (1.0 + s * 3.0) + s * 90.0)) * smoothstep(-0.2, 0.3, vP.y); }
      else if (uHimmelArt < 2.5) { float w = vn(vec2(u.x * 3.0 + uT * 0.05, u.y * 5.0 - uT * 0.12)) * 0.6 + vn(vec2(u.x * 7.0, u.y * 11.0 - uT * 0.2)) * 0.4; c *= 0.55 + 1.15 * w; }
    } else if (art == 1 || art == 4 || art == 5 || art == 6 || art == 8 || art == 9) {
      c *= (art == 4 ? 0.62 + 0.5 * smoothstep(-0.5, 0.9, dot(n, uSonne)) : vL) * (0.88 + 0.24 * b.r); if (art == 6 || art == 1) c += c * c * 0.25;
    } else {
      float glanz = vF.a;
      if (art == 2) {   // Wasser und Lava: Wellen laufen in der Fließrichtung (Farbe trägt die Tiefe)
        vec2 u = vP.xz * vec2(16.0, 9.0) + vec2(0.0, vP.y * 14.0); float w1 = vn(u + vec2(uT * 0.25, -uT * 0.9)), w2 = vn(u * 2.3 + vec2(-uT * 0.4, -uT * 1.3)), w = w1 * 0.6 + w2 * 0.4;
        if (glanz > 0.9) { c = mix(c * 0.25, c * 1.5 + vec3(0.25, 0.12, 0.02), smoothstep(0.3, 0.72, w)); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          return; }
        if (vZier > 0.5) {   // stiller See: flache Querwellen, der Himmel spiegelt sich, feine Lichtstriche
          vec2 s1 = vec2(vP.x * 6.0 + sin(vP.z * 21.0) * 0.5, vP.z * 46.0); w1 = vn(s1 + vec2(uT * 0.22, uT * 0.55)); w2 = vn(s1 * vec2(2.4, 2.1) + vec2(-uT * 0.4, uT * 0.9)); w = w1 * 0.6 + w2 * 0.4;
          float fr = pow(1.0 - clamp(e.y, 0.0, 1.0), 3.0); c = mix(c, uHimmel * 1.05, 0.12 + 0.38 * fr) * (0.80 + 0.40 * w); c += uLicht * smoothstep(0.70, 0.90, w) * (0.10 + 0.30 * dot(vF.rgb, vec3(0.4))); n = normalize(n + vec3(w1 - 0.5, 0.0, w2 - 0.5) * 0.18); }
        else { n = normalize(n + vec3(w1 - 0.5, 0.0, w2 - 0.5) * 0.45); c = mix(c, uHimmel * 1.4, 0.20 + 0.35 * pow(1.0 - max(0.0, dot(n, e)), 3.0)); c += uLicht * smoothstep(0.66, 0.86, w) * 0.28; }
      }
      if (art > 14) {   // Mauerwerk, Schindeln, Bretter: Fugen und Töne aus der Lage, auch auf der leichten Fassung
        vec2 u = art == 17 ? vec2(vP.y * 9.0, (vP.x + vP.z * 0.7) * 70.0) : art == 16 ? vec2((vP.x + vP.z * 0.3) * 62.0, vP.y * 58.0) : vec2((abs(n.x) > 0.75 ? vP.z : vP.x + vP.z * 0.25) * 27.0, vP.y * 50.0);
        float re = floor(u.y); u.x += 0.5 * mod(re, 2.0) + (art == 17 ? h21(vec2(re, 3.0)) : 0.0); vec2 id = vec2(floor(u.x), re), f = fract(u); float to = h21(id), weite = smoothstep(9.0, 2.0, length(fwidth(u)) * 9.0); vec2 rd = min(f, 1.0 - f);
        if (art == 16) { float k = f.y - 0.22 * (1.0 - 4.0 * (f.x - 0.5) * (f.x - 0.5)); c *= mix(1.0, (0.70 + 0.5 * to) * (0.55 + 0.6 * smoothstep(-0.05, 0.28, k)) * (0.72 + 0.28 * smoothstep(0.0, 0.10, rd.x)), weite); }
        else { float fu = smoothstep(0.02, 0.13, rd.y) * smoothstep(0.01, 0.07, rd.x); c *= mix(1.0, (0.76 + 0.42 * to) * (0.50 + 0.55 * fu), weite); n = normalize(n + vec3(0.0, (f.y > 0.5 ? 0.35 : -0.35) * (1.0 - smoothstep(0.02, 0.24, rd.y)), 0.0) * weite); }
      }
      float d = dot(n, uSonne), l = smoothstep(-0.45, 0.95, d + (b.r - 0.5) * 0.55); c *= (0.80 + 0.40 * b.r);
      vec3 li = mix(uSchatten, uLicht, l) + uHimmel * 0.32 * (0.5 + 0.5 * n.y); vec3 h = normalize(uSonne + e); float sp = pow(max(0.0, dot(n, h)), mix(12.0, 90.0, glanz));
      c = c * li + uLicht * sp * glanz * glanz * 1.1 * (0.5 + b.g) + uLicht * uRand * pow(1.0 - max(0.0, dot(n, e)), 3.0) * (0.35 + 0.65 * l) * 0.55; c *= 1.0 + smoothstep(0.62, 0.95, b.g) * 0.10;
    }
    if (art != 13) c = mix(c, uNebel.rgb, uNebel.a * smoothstep(0.35, 1.0, -vP.z / uBild.z) * (art == 1 || art == 6 || art == 9 ? 0.35 : 1.0));
    vec2 r = smoothstep(vec2(0.72), vec2(1.0), kante / uBild.xy); c *= 1.0 - 0.42 * max(r.x, r.y) * max(r.x, r.y) - 0.16 * r.x * r.y; c *= 0.98 + 0.04 * b.b;   // Schatten des Rahmens, Firnis
    c *= uNah;
  } else {
    // Rahmen: Blattgold mit gedachter Umgebung (warmes Licht von oben, Kaminschein von unten), dazu wanderndes Kerzenlicht
    if (art == 10 && vZier > 0.5) {   // leichte Fassung: Perlstab, Eierstab und Blattkante als Relief im Shader
      vec2 d2 = abs(vP.xy) - uBild.xy; bool quer = d2.y > d2.x; float x = max(d2.x, d2.y), a = quer ? vP.x : vP.y, L = quer ? uBild.x * 2.0 : uBild.y * 2.0, sx = quer ? sign(vP.y) : sign(vP.x), da = 0.0, dx = 0.0, ho = 0.5;
      float n1 = floor(L / 0.017 + 0.5), n2 = floor(L / 0.052 + 0.5), n3 = floor(L / 0.026 + 0.5);
      if (x < 0.017) { float q = (fract(a / L * n1) - 0.5) * 2.0; da = -q * 1.1; ho = 0.95 - 0.8 * abs(q); }
      else if (x > 0.047 && x < 0.087) { float q = (fract(a / L * n2 + 0.5 * (1.0 - mod(n2, 2.0))) - 0.5) * 2.0, y = (x - 0.068) / 0.0175, rr = q * q / 0.3844 + y * y; if (rr < 1.0) { da = -q * 1.5; dx = -y * 0.9; ho = 1.0 - 0.5 * rr; } else { ho = 0.12 + 0.6 * smoothstep(0.75, 1.0, abs(q)); da = sign(q) * smoothstep(0.7, 0.95, abs(q)) * 0.7; } }
      else if (x > 0.092) { float q = fract(a / L * n3 + (x - 0.1) * 14.0); da = cos(q * 3.14159) * -0.9; ho = 0.25 + 0.7 * sin(q * 3.14159); }
      n = normalize(n + (quer ? vec3(-da, -dx * sx, 0.0) : vec3(-dx * sx, -da, 0.0)) * -0.9); c = mix(vec3(0.147, 0.050, 0.007), mix(vec3(0.694, 0.371, 0.053), vec3(0.905, 0.624, 0.175), smoothstep(0.65, 1.0, ho)), smoothstep(0.0, 0.7, ho));
    }
    vec3 rf = reflect(-e, n); float hell = 0.5 + 0.5 * rf.y, sp = pow(max(0.0, dot(n, normalize(vec3(0.25 + 0.1 * sin(uT * 0.7), 0.75, 0.75)))), 26.0), li = 0.55 + 0.55 * max(0.0, dot(n, normalize(vec3(0.2, 0.7, 0.75))));
    if (art == 10) { vec3 um = mix(vec3(0.30, 0.13, 0.05), vec3(1.05, 0.86, 0.60), smoothstep(0.1, 0.95, hell + 0.12 * sin(rf.x * 9.0 + rf.z * 5.0))) + vec3(0.7, 0.5, 0.3) * smoothstep(0.86, 0.99, sin(rf.x * 4.0 + 0.6) * 0.5 + hell * 0.55); c = c * (li * 0.42 + um * 0.95) * (0.88 + 0.24 * b.r) + vec3(1.0, 0.82, 0.5) * sp * 0.5; }
    else if (art == 14) c = c * (li * 0.95 + 0.12 * hell) * (0.85 + 0.3 * b.r) + (c * 2.2 + vec3(0.012, 0.010, 0.008)) * sp * vF.a;   // Lack glänzt in seiner eigenen Farbe, sonst wird die untere Kehle grau
    else if (art == 11) { float fr = pow(1.0 - max(0.0, dot(n, e)), 2.0); c = c * vL * (0.65 + 0.7 * hell) + c * fr * 0.9 + vec3(1.0) * pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.7, 0.8)))), 40.0) * 0.7; }
    else c *= 1.25;
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// ---- Teile stellen: Bewegungsliste -> o[0..6] = x y z rx ry rz s (gleiche Rechnung wie stellung() in kern.py)
const o = new Float64Array(7), hilf = new THREE.Vector3(), eul = new THREE.Euler(), mat = new THREE.Matrix4();
function stellung(liste, t) {
  o.fill(0); o[6] = 1;
  for (let i = 0; i < liste.length; i++) { const e = liste[i];
    if (e[0] === 's') o[e[1]] += e[2] * Math.sin(TAU * (e[3] * t + e[4]));
    else if (e[0] === 'd') o[3 + e[1]] += e[2] * t % TAU;
    else if (e[0] === 'o') { const a = TAU * (e[4] * t + e[5]), s = Math.sign(e[4]); o[0] += Math.cos(a) * e[1]; o[1] += Math.sin(a * 2 + 1) * e[2]; o[2] += Math.sin(a) * e[3]; o[4] += Math.atan2(-Math.sin(a) * e[1] * s, Math.cos(a) * e[3] * s); o[5] += e[6]; }
    else if (e[0] === 'k') { const K = e[4]; let f = (t / e[1] + e[2]) % 1; if (f < 0) f += 1; f *= e[1]; let j = K.length - 1; while (j > 0 && K[j][0] > f) j--; const A = K[j], B = K[Math.min(j + 1, K.length - 1)]; let w = A === B ? 0 : Math.min(1, Math.max(0, (f - A[0]) / Math.max(1e-6, B[0] - A[0]))); if (e[3]) w = w * w * (3 - 2 * w); for (let c = 0; c < 6; c++) o[c] += A[c + 1] * (1 - w) + B[c + 1] * w; o[6] *= A[7] * (1 - w) + B[7] * w; }
  }
}
const klemm = (x, a, b) => Math.min(b, Math.max(a, x)), weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); };

// ---- Bildnisse: atmen und wiegen sich nach den Daten, dazu Blick, Kopf, Blinzeln und Gruß aus dem Code
function bildnis(sz, idx) {
  let kx = 0, ky = 0, ax = 0, ay = 0, blinz = 1, naechst = 2, gruss = 99, ruhe = 0, nah = false, starr = 0;
  const N = (n) => idx[n] ?? -1, KOPF = N('Kopf'), AUGL = N('AugeL'), AUGR = N('AugeR'), DL = N('LidL'), DR = N('LidR'), UL = N('UnterlidL'), UR = N('UnterlidR'), ARM = N('Arm'), HAND = N('Hand'), BL = N('BraueL'), BR = N('BraueR'), MUND = N('Mund');
  return {
    zeit(dt, t, auge) {   // auge: Lage des Spielers vor dem Bild
      const weit = Math.hypot(auge.x, auge.y, auge.z), sieht = weit < 9; const zx = sieht ? klemm(Math.atan2(auge.x, auge.z + 0.35), -1.0, 1.0) : Math.sin(t * 0.31) * 0.5, zy = sieht ? klemm(-Math.atan2(auge.y - 0.12, Math.hypot(auge.x, auge.z + 0.35)), -0.5, 0.45) : Math.sin(t * 0.23) * 0.08;
      starr -= dt; const ab = Math.sin(t * 0.17) > 0.86 ? 0.35 : 0;   // schaut ab und zu kurz weg
      ax += (zx + ab - ax) * Math.min(1, dt * 9); ay += (zy - ay) * Math.min(1, dt * 9); kx += ((zx + ab) * 0.62 - kx) * Math.min(1, dt * 2.6); ky += (zy * 0.6 - ky) * Math.min(1, dt * 2.6);
      naechst -= dt; if (naechst < 0) { blinz = 0; naechst = 1.6 + Math.random() * 4; if (Math.random() < 0.2) naechst = 0.28; } blinz = Math.min(1, blinz + dt * 5.5);
      if (weit < 3.2) { if (!nah && ruhe <= 0) { gruss = 0; ruhe = 14; } nah = true; } else if (weit > 4) nah = false; ruhe -= dt; if (nah && ruhe < -8) { gruss = 0; ruhe = 14; } gruss += dt;
    },
    teil(i, t) {   // verändert o[] für einzelne Teile
      const lid = Math.sin(blinz * Math.PI), g = gruss < 4.2 ? weich(gruss / 0.7) * weich((4.2 - gruss) / 0.8) : 0, zwinker = g && gruss > 1.1 && gruss < 1.75 ? Math.sin((gruss - 1.1) / 0.65 * Math.PI) : 0;
      if (i === KOPF) { o[4] += kx; o[3] += ky; o[5] += Math.sin(t * 0.43) * 0.025 + g * 0.07; o[3] += g * 0.10 * Math.sin(gruss * 3.2) * (gruss < 2 ? 1 : 0.2); }
      else if (i === AUGL || i === AUGR) { o[4] += klemm(ax - kx, -0.5, 0.5); o[3] += klemm(ay - ky, -0.35, 0.35); }
      else if (i === DL) o[3] += Math.max(lid, zwinker) * 1.12 + ay * 0.25; else if (i === DR) o[3] += lid * 1.12 + ay * 0.25; else if (i === UL) o[3] -= Math.max(lid, zwinker) * 0.32 + g * 0.10; else if (i === UR) o[3] -= lid * 0.32 + g * 0.10;
      else if (i === BL || i === BR) o[1] += g * 0.006 + Math.max(0, Math.sin(t * 0.29)) * 0.003 - (i === BL ? zwinker * 0.008 : 0);
      else if (i === MUND) { o[6] *= 1 + g * 0.10; o[1] += g * 0.002; }
      else if (i === ARM) { const A = sz.licht.gruss || [-1.2, 0, 0]; o[3] += A[0] * g; o[4] += A[1] * g; o[5] += A[2] * g; }
      else if (i === HAND) o[5] += g * Math.sin(gruss * 8.5) * 0.38 * weich((gruss - 0.5) / 0.4);
    },
  };
}
// ---- Drache im Hort: schläft; kommt jemand näher, hebt sich das Lid und das Auge folgt
function schlaefer(sz, idx) {
  let auf = 0, ax = 0, ay = 0, wach = 0; const LID = idx.Lid ?? -1, AUGE = idx.Auge ?? -1;
  return { zeit(dt, t, a) { const weit = a.length(); if (weit < 3.4) wach = 5; else wach -= dt; const z = wach > 0 || Math.sin(t * 0.21) > 0.93 ? 1 : 0; auf += (z - auf) * Math.min(1, dt * (z ? 1.6 : 0.8)); ax += (klemm(Math.atan2(a.x, a.z + 0.5), -0.6, 0.6) - ax) * Math.min(1, dt * 3); ay += (klemm(-Math.atan2(a.y, a.z + 0.5), -0.4, 0.4) - ay) * Math.min(1, dt * 3); },
    teil(i, t) { if (i === LID) o[3] -= auf * 1.25 - (Math.sin(t * 0.9) > 0.985 ? 0.7 * auf : 0); else if (i === AUGE) { o[4] += ax; o[3] += ay; } } };
}

// ---- Verwaltung aller Bilder eines Schlosses
export function zauberbilder(group) {
  const L = []; let nr = 0;
  return group.userData.zauberbilder = {
    liste: L,
    // hängt ein Bild auf; false: Kit fehlt oder kennt das Motiv nicht. (x, y, z) = Bildmitte, ry = Blickrichtung
    haenge(kind, seed, w, h, x, y, z, ry) {
      const name = zauberName(kind, seed); if (!name) return false; const sz = ZB.szenen[name], li = sz.licht, C = (a) => new THREE.Vector3(...a), n = sz.teile.length;
      const U = { uTeil: { value: new Float32Array(MAXT * 12) }, uBild: { value: new THREE.Vector4(sz.w / 2, sz.h / 2, sz.tiefe, 0) }, uZurueck: { value: new THREE.Matrix4() }, uT: { value: 0 }, uS: { value: 0 }, uPinsel: { value: ZB.pinsel }, uNebel: { value: new THREE.Vector4(...li.nebel, li.dunst) }, uSonne: { value: C(li.sonne).normalize() }, uLicht: { value: C(li.licht) }, uSchatten: { value: C(li.schatten) }, uHimmel: { value: C(li.himmel) }, uRand: { value: li.rand }, uHimmelArt: { value: li.art || 0 }, uNah: { value: li.hell || 1 } };
      for (let i = 0; i < MAXT; i++) { U.uTeil.value[i * 12] = U.uTeil.value[i * 12 + 5] = U.uTeil.value[i * 12 + 10] = 1; }
      const geo = new THREE.BufferGeometry(); geo.setIndex(sz.geo.index); for (const k in sz.geo.attributes) geo.setAttribute(k, sz.geo.attributes[k]); geo.setDrawRange(0, sz.nah); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), Math.hypot(sz.w / 2 + 0.2, sz.h / 2 + 0.25)); geo.boundingBox = new THREE.Box3(new THREE.Vector3(-sz.w / 2 - 0.15, -sz.h / 2 - 0.15, -0.03), new THREE.Vector3(sz.w / 2 + 0.15, sz.h / 2 + 0.15, 0.12));
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ fog: false, uniforms: U, vertexShader: VERT, fragmentShader: FRAG })); m.name = 'Zauberbild ' + name; m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(w / sz.w, h / sz.h, 1); m.raycast = () => {}; group.add(m); m.updateWorldMatrix(true, false); U.uZurueck.value.copy(m.matrixWorld).invert(); m.matrixAutoUpdate = false;
      const idx = {}; sz.teile.forEach((e, i) => { idx[e.n] = i; }); const M = sz.teile.map(() => new THREE.Matrix4()), art = idx.Kopf != null && idx.LidL != null ? bildnis(sz, idx) : idx.Lid != null ? schlaefer(sz, idx) : null;
      L.push({ name, m, U, sz, M, n, art, takt: (nr++ * 7.3) % 40, fern: false, zuletzt: 0, gesehen: 4, stern: idx.Stern0 != null, kasten: new THREE.Box3().setFromObject(m) }); const b = L[L.length - 1]; b.kasten = Float32Array.of(...b.kasten.min.toArray(), ...b.kasten.max.toArray()); m.onBeforeRender = () => { b.gesehen = 4; }; return true;
    },
    // verdeckt(x, y, z, Kasten): Sichtprüfung des Schlosses; sie sagt, ob ein Bild im Nebenraum hinter einer Wand hängt
    update(dt, t, auge, verdeckt = null) {
      for (let i = 0; i < L.length; i++) { const b = L[i], m = b.m; hilf.copy(auge).applyMatrix4(b.U.uZurueck.value); const weit = hilf.length();
        const fern = weit > ZB.weit + (b.fern ? -0.5 : 0.5); if (fern !== b.fern) { b.fern = fern; const g = m.geometry; fern ? g.setDrawRange(b.sz.nah, Infinity) : g.setDrawRange(0, b.sz.nah); }
        m.visible = hilf.z >= 0.02 && !(verdeckt && verdeckt(auge.x, auge.y, auge.z, b.kasten)); if (!m.visible) continue; b.zuletzt += dt; if (weit > 9 && b.zuletzt < 0.05) continue; const d = Math.min(0.1, b.zuletzt); b.zuletzt = 0;
        if (b.gesehen <= 0) continue; b.gesehen--;   // zuletzt nicht gezeichnet (hinter dem Rücken): dort steht die Zeit still
        this.stelle(b, d, t, hilf); }
    },
    stelle(b, dt, t, auge) {
      const s = t + b.takt, X = b.sz.teile, A = b.U.uTeil.value; b.U.uT.value = s % 3600; b.U.uS.value = s / 7 % 6; b.art?.zeit(dt, s, auge);
      for (let i = 0; i < b.n; i++) { const e = X[i], M = b.M[i]; stellung(e.b, s); if (b.art) b.art.teil(i, s);
        eul.set(o[3], o[4], o[5], 'ZYX'); mat.makeRotationFromEuler(eul); const E = mat.elements, k = o[6]; for (let c = 0; c < 11; c++) E[c] *= k; const p = e.p; E[12] = p[0] + o[0] - (E[0] * p[0] + E[4] * p[1] + E[8] * p[2]); E[13] = p[1] + o[1] - (E[1] * p[0] + E[5] * p[1] + E[9] * p[2]); E[14] = p[2] + o[2] - (E[2] * p[0] + E[6] * p[1] + E[10] * p[2]);
        if (e.e > 0) M.multiplyMatrices(b.M[e.e], mat); else M.copy(mat); const Q = M.elements, z = i * 12; A[z] = Q[0]; A[z + 1] = Q[4]; A[z + 2] = Q[8]; A[z + 3] = Q[12]; A[z + 4] = Q[1]; A[z + 5] = Q[5]; A[z + 6] = Q[9]; A[z + 7] = Q[13]; A[z + 8] = Q[2]; A[z + 9] = Q[6]; A[z + 10] = Q[10]; A[z + 11] = Q[14]; }
    },
    dispose() { for (const b of L) { b.m.geometry.dispose(); b.m.material.dispose(); b.m.removeFromParent(); } L.length = 0; },
  };
}
