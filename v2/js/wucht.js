// Schwere Einschläge ('thud': Felsbrocken, Fallen, Drache) und das Gebrüll ('roar'). Der Boden gibt nach (Krater, Risse, je Ebene anders), Brocken fliegen auf ihrer Wurfbahn, springen zweimal auf und bleiben
// liegen, Krumen spritzen hoch und eine Staubwelle rollt nach außen. Alles rechnet die Grafikkarte aus Beginn und Ort, und alles bekommt das Licht der Ebene. Angemeldet in level1.js: wuchtAnmelden(registerFx), angelegt in main.js: wuchtVorlegen(view)
import * as THREE from 'three';
import { RUNENSCHRIFT } from './tore.js';
import { GLUT } from './ziele.js';
import { RFT } from './rfmove.js';
import { istLeicht } from './himmel.js';
import { sfx } from './audio.js';

const G = 9.8, PI = Math.PI, PLAETZE = 6, C = (...a) => new THREE.Color(...a);
// art: 0 Erde, 1 Schnee, 2 Fels, 3 Sand, 4 Basalt mit Glut in den Rissen
export const BODEN = {
  0: { art: 2, grund: C(0.20, 0.19, 0.19), riss: C(0.02, 0.02, 0.022), fels: C(0.34, 0.33, 0.32), staub: C(0.50, 0.47, 0.43), krume: C(0.30, 0.28, 0.26) },
  1: { art: 0, grund: C(0.17, 0.095, 0.045), riss: C(0.030, 0.016, 0.008), fels: C(0.24, 0.20, 0.155), staub: C(0.46, 0.36, 0.24), krume: C(0.15, 0.085, 0.04), zweit: C(0.13, 0.24, 0.04) },
  2: { art: 1, grund: C(0.50, 0.63, 0.80), riss: C(0.10, 0.20, 0.34), fels: C(0.62, 0.76, 0.90), staub: C(0.88, 0.93, 1.0), krume: C(0.90, 0.95, 1.0), zweit: C(0.60, 0.80, 0.95) },
  3: { licht: [0.35, 0.95], art: 2, grund: C(0.12, 0.105, 0.095), riss: C(0.010, 0.009, 0.009), fels: C(0.20, 0.185, 0.17), staub: C(0.34, 0.30, 0.26), krume: C(0.12, 0.11, 0.10), zweit: C(0.30, 0.25, 0.18) },
  4: { art: 3, grund: C(0.44, 0.29, 0.14), riss: C(0.20, 0.12, 0.055), fels: C(0.58, 0.42, 0.24), staub: C(0.80, 0.62, 0.38), krume: C(0.62, 0.44, 0.23), zweit: C(0.74, 0.56, 0.32) },
  5: { art: 4, grund: C(0.045, 0.035, 0.04), riss: C(0.012, 0.008, 0.008), fels: C(0.085, 0.07, 0.075), staub: C(0.22, 0.15, 0.13), krume: C(0.10, 0.06, 0.05), zweit: C(1.0, 0.34, 0.06) },
};
const STEIN = { art: 2, grund: C(0.17, 0.155, 0.14), riss: C(0.016, 0.014, 0.013), fels: C(0.40, 0.36, 0.31) };   // Pflaster der Boss-Arenen
export const zufall = (n) => { const s = new Float32Array(n * 4); let z = 11; for (let i = 0; i < n * 4; i++) { z = (z * 16807) % 2147483647; s[i] = z / 2147483647; } return s; };
const teile = (g) => { g.userData.shared = true; return g; };
let QUAD = null, BROCKEN = null, HAUT = null;
// Beleuchtetes Material mit eigenem Ort und eigener Farbe. ort: setzt in GLSL transformed und objectNormal; farbe: rechnet diffuseColor (und glut)
export function stoff(name, U, { kopf, normale, ort, bild = null, farbe, glut = '', hart = false }) {
  const m = hart ? new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }) : new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }); m.name = name;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${kopf}`).replace('#include <beginnormal_vertex>', normale).replace('#include <begin_vertex>', ort); if (bild) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', bild);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RUNENSCHRIFT} vec3 glutfarbe;\n${kopf.replace(/attribute [^;]*;/g, '').replace(/vec4 lage\(\)[\s\S]*$/, '')}`).replace('#include <map_fragment>', `glutfarbe = vec3(0.0); ${farbe}`).replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += glutfarbe + diffuseColor.rgb * uE; ${glut}`);
  };
  m.customProgramCacheKey = () => 'wucht_' + name; return m;
}
const UNI = 'uniform float uT, uS, uR, uK, uArt, uE; uniform vec3 uGrund, uRiss, uFels, uStaub, uKrume, uZweit; varying vec2 vU; varying vec4 vS; varying float vA;';
// Bild zur Kamera gedreht: Mitte aus transformed, halbe Größe in l.w
const TAFEL = 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); mvPosition.xy += position.xy * l.w * vec2(1.0 / sqrt(dehn), dehn); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;';
// Brocken: Tempo, Flugzeiten und Weg stehen auch in JS (landung), damit jeder auf seiner eigenen Bodenhöhe zu liegen kommt
const wurf = (s, R) => { const k = Math.sqrt(R), v0 = k * (1.9 + 3.0 * s[2]), vh = k * (0.7 + 1.9 * s[1]), t1 = 2 * v0 / G, r0 = R * 0.28 * s[3]; return r0 + vh * t1 * (1 + 0.34 * 0.5 + 0.12 * 0.2); };

class Platz {
  constructor(parent, leicht, d) {
    this.d = d; const U = this.U = { uT: RFT, uS: { value: -99 }, uR: { value: 1 }, uK: { value: 1 }, uArt: { value: d.art }, uE: { value: 0 }, uGrund: { value: d.grund }, uRiss: { value: d.riss }, uFels: { value: d.fels }, uStaub: { value: d.staub }, uKrume: { value: d.krume }, uZweit: { value: d.zweit || d.krume } };
    const g = this.gruppe = new THREE.Group(); g.name = 'einschlag'; g.visible = false; parent.add(g); this.bis = -99;
    // ---- Boden: rundes Netz, das sich dem Gelände anschmiegt
    const S = this.S = leicht ? 28 : 48, H = this.H = leicht ? 5 : 8; HAUT ??= {}; const idx = []; for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); }
    const bg = this.haut = new THREE.BufferGeometry(); this.ort = new Float32Array(S * (H + 1) * 3); bg.setAttribute('position', new THREE.BufferAttribute(this.ort, 3)); bg.setIndex(idx); bg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
    const boden = this.boden = new THREE.Mesh(bg, stoff('Einschlagboden', U, { kopf: UNI, normale: 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);', ort: 'vec3 transformed = position; vU = position.xz / uR; vS = vec4(0.0); vA = 1.0;', farbe: `
      { float a = uT - uS, d = length(vU), w = atan(vU.y, vU.x), wellig = n2(vU * 2.6 + uS) * 0.6 + n2(vU * 7.0 - uS) * 0.4, wuchs = smoothstep(0.0, 0.16, a), rand = 0.62 + 0.42 * wellig;
        float w2 = w + (n2(vU * 3.4 + uS * 1.7) - 0.5) * 0.62 * smoothstep(0.05, 0.5, d) + (n2(vU * 11.0 - uS) - 0.5) * 0.16, z = w2 / 6.28318 * 9.0, zelle = mod(floor(z), 9.0), lang = (0.55 + 0.75 * h2(vec2(zelle, floor(uS) + 1.0))) * (uArt < 0.5 ? 0.72 : 1.0) * wuchs, ab = abs(fract(z) - 0.5) * d * 0.70, breit = 0.060 * max(0.0, 1.0 - d / lang) + 0.004;
        float riss = smoothstep(breit, breit * 0.35, ab) * step(d, lang), feld = d - 0.34 - 0.22 * h2(vec2(zelle, 5.0 + floor(uS))) - 0.13 * (n2(vU * 5.0 + uS) - 0.5) - 0.10 * (fract(z) - 0.5) * (h2(vec2(zelle, 8.0)) - 0.5), quer = smoothstep(0.020, 0.005, abs(feld)) * step(0.45, h2(vec2(zelle, floor(uS) + 3.0))) * step(0.36, wuchs); riss = max(riss, quer);
        float krater = smoothstep(rand * 0.62, rand * 0.10, d), wall = smoothstep(0.16, 0.0, abs(d - rand * 0.60)), seite = dot(normalize(vU + 1e-4), vec2(0.62, 0.78)); vec3 c = uGrund * (0.72 + 0.6 * wellig); float alpha = 0.0;
        if (uArt < 0.5) { c *= 1.0 + 0.55 * wall * seite - 0.35 * krater; alpha = smoothstep(rand, rand - 0.22, d) * (0.62 + 0.38 * n2(vU * 11.0)); c = mix(c, uRiss, riss); alpha = max(alpha, riss * 0.95); }
        else if (uArt < 1.5) { c = mix(uGrund, vec3(0.93, 0.96, 1.0), 0.45 + 0.45 * wall * (0.5 - 0.5 * seite)) - krater * vec3(0.42, 0.30, 0.17) * (0.65 + 0.5 * seite) - wall * max(seite, 0.0) * vec3(0.30, 0.22, 0.13); alpha = smoothstep(rand + 0.05, rand - 0.15, d) * 0.95; c = mix(c, uRiss, riss * 0.55 * smoothstep(0.0, 0.4, 1.0 - d)); alpha = max(alpha, riss * 0.5); }
        else if (uArt < 2.5) { alpha = 0.55 * krater * (0.5 + 0.7 * wellig); c = mix(c * 0.8, uRiss, riss); alpha = max(alpha, riss * 0.96); }
        else if (uArt < 3.5) { float ring = sin(d * 24.0 - 2.0 * wellig) * smoothstep(1.0, 0.35, d) * 0.5; c = uGrund * (1.0 + 0.5 * wall * -seite + 0.28 * ring * seite - 0.40 * krater * (0.6 + 0.6 * seite)); alpha = smoothstep(rand + 0.1, rand - 0.25, d) * 0.85; }
        else { alpha = 0.6 * krater; c = mix(c, uRiss, riss); alpha = max(alpha, riss); float heiss = exp(-a * 0.55) * (0.75 + 0.35 * sin(uT * 7.0 + d * 9.0)), hof = smoothstep(breit * 5.0 + 0.05, 0.0, ab) * step(d, lang * 1.05); glutfarbe = (mix(vec3(1.0, 0.16, 0.01), vec3(1.0, 0.50, 0.09), smoothstep(0.35, 1.0, riss * heiss)) * riss * 1.35 + vec3(0.9, 0.17, 0.02) * hof * 0.55) * heiss * smoothstep(1.02, 0.6, d); alpha = max(alpha, 0.75 * hof * heiss); }
        alpha *= smoothstep(1.0, 0.86, d) * uK * (1.0 - smoothstep(4.6, 6.4, a)); if (alpha < 0.004) discard; diffuseColor = vec4(c, alpha); glutfarbe *= uK * (1.0 - smoothstep(4.6, 6.4, a)); }` })); boden.material.polygonOffset = true; boden.material.polygonOffsetFactor = -3; boden.material.polygonOffsetUnits = -3; boden.renderOrder = 2;
    // ---- Brocken
    const N = this.N = leicht ? 14 : 30; if (!BROCKEN) { const q = new THREE.IcosahedronGeometry(1, leicht ? 1 : 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.80 + 0.17 * Math.sin(x * 2.7 + 1) * Math.cos(z * 3.1) + 0.11 * Math.sin(y * 5.3 + x * 4.1), kante = Math.min(1, 0.78 / Math.max(Math.abs(x + 0.3 * y), Math.abs(z - 0.2 * x), 0.5)); p.setXYZ(i, x * f * kante, y * f * 0.74, z * f * kante * 0.9); } q.computeVertexNormals(); BROCKEN = teile(q); }
    const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', BROCKEN.attributes.position); fg.setAttribute('normal', BROCKEN.attributes.normal); this.sa = zufall(N); fg.setAttribute('aS', new THREE.InstancedBufferAttribute(this.sa, 4)); this.hoehe = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); fg.setAttribute('aB', this.hoehe); fg.instanceCount = N; fg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 11);
    const FLUG = `attribute vec4 aS; attribute float aB; mat3 dreh(vec3 u, float w) { float c = cos(w), s = sin(w), k = 1.0 - c; return mat3(c + u.x * u.x * k, u.y * u.x * k + u.z * s, u.z * u.x * k - u.y * s, u.x * u.y * k - u.z * s, c + u.y * u.y * k, u.z * u.y * k + u.x * s, u.x * u.z * k + u.y * s, u.y * u.z * k - u.x * s, c + u.z * u.z * k); }`;
    this.fels = new THREE.Mesh(fg, stoff('Einschlagbrocken', U, { hart: true, kopf: `${FLUG} ${UNI}`, normale: `float al = uT - uS, wk = sqrt(uR), v0 = wk * (1.9 + 3.0 * aS.z), vh = wk * (0.7 + 1.9 * aS.y), t1 = 2.0 * v0 / 9.8, t2 = t1 * 1.34, t3 = t1 * 1.46, tt = min(al, t3); vec3 achse = normalize(vec3(aS.y - 0.5, 0.35 * aS.w, aS.z - 0.5) + 1e-3); mat3 D = dreh(achse, (4.0 + 9.0 * aS.w) * (min(al, t1) + 0.6 * (clamp(al, t1, t2) - t1) + 0.3 * (clamp(al, t2, t3) - t2)) + aS.x * 6.0); vec3 objectNormal = D * normal;`,
      ort: `float gr = (0.036 + 0.095 * aS.w * aS.w) * (0.55 + 0.45 * uR) * uK, b = al - t1, c2 = al - t2, y = al < t1 ? v0 * al - 4.9 * al * al : al < t2 ? 0.34 * v0 * b / 2.0 * 2.0 - 4.9 * b * b : al < t3 ? 0.12 * v0 * c2 - 4.9 * c2 * c2 : 0.0, w = aS.x * 6.28318, d = uR * 0.28 * aS.w + vh * (min(tt, t1) + 0.5 * (clamp(tt, t1, t2) - t1) + 0.2 * (clamp(tt, t2, t3) - t2)), weg = smoothstep(3.6 + 1.6 * aS.y, 5.0 + 1.6 * aS.y, al);
        vec3 transformed = D * position * gr * step(0.0, al) + vec3(cos(w) * d, max(y, 0.0) + aB * min(1.0, al / t1) + gr * 0.35 - weg * gr * 1.9, sin(w) * d); vU = position.xz; vS = aS; vA = 1.0;`, farbe: `{ float n = n2(vU * 3.0 + vS.xy * 9.0); vec3 c = mix(uFels, uZweit, uArt > 3.5 ? 0.0 : step(0.72, vS.z) * 0.55) * (0.62 + 0.62 * n + 0.18 * vS.y); if (uArt > 3.5) glutfarbe = vec3(1.0, 0.15, 0.01) * exp(-(uT - uS) * (0.9 + vS.z)) * smoothstep(0.40, 0.80, n) * 0.85; diffuseColor = vec4(c, 1.0); }` }));
    // ---- Krumen (kleine Stücke, viele) und Staub, beide als Tafeln
    QUAD ??= teile(new THREE.PlaneGeometry(2, 2)); const tafeln = (n) => { const q = new THREE.InstancedBufferGeometry(); q.index = QUAD.index; q.setAttribute('position', QUAD.attributes.position); q.setAttribute('aS', new THREE.InstancedBufferAttribute(zufall(n), 4)); q.instanceCount = n; q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 14); return q; }, OBEN = 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);', KOPF = 'attribute vec4 aS; float dehn = 1.0;';
    this.krumen = new THREE.Mesh(tafeln(leicht ? 40 : 110), stoff('Einschlagkrumen', U, { kopf: `${KOPF} ${UNI} vec4 lage() { float a = uT - uS, k = sqrt(uR), w = aS.x * 6.28318, v0 = k * (1.4 + 2.9 * aS.y), vh = k * (0.4 + 2.3 * aS.z * aS.z), y = 0.05 + v0 * a - 4.9 * a * a, s = v0 - 9.8 * a; vA = step(0.0, a) * step(0.0, y) * uK; dehn = 1.0 + 0.10 * abs(s); return vec4(cos(w) * (uR * 0.45 * aS.w + vh * a), y, sin(w) * (uR * 0.45 * aS.w + vh * a), (0.012 + 0.028 * fract(aS.w * 7.7)) * (0.7 + 0.3 * uR)); }`, normale: OBEN, ort: 'vU = position.xy; vS = aS; vA = 1.0; vec4 l = lage(); vec3 transformed = l.xyz;', bild: TAFEL,
      farbe: '{ float d = length(vU * (1.0 + 0.35 * sin(atan(vU.y, vU.x) * 3.0 + vS.x * 40.0))); if (d > 1.0) discard; float z = step(0.55, fract(vS.y * 5.3)); vec3 c = mix(uKrume, uZweit, z) * (0.75 + 0.5 * vS.w); if (uArt > 3.5) { glutfarbe = z * vec3(1.0, 0.23, 0.02) * 0.9; c *= 1.0 - 0.8 * z; } diffuseColor = vec4(c, vA * smoothstep(1.0, 0.75, d)); }' }));
    this.staub = new THREE.Mesh(tafeln(leicht ? 16 : 34), stoff('Einschlagstaub', U, { kopf: `${KOPF} ${UNI} vec4 lage() { float a = uT - uS - 0.05 * aS.w, k = clamp(a / (1.5 + 1.1 * aS.z), 0.0, 1.0), w = aS.x * 6.28318, saeule = step(0.74, aS.y), r = saeule > 0.5 ? uR * 0.35 * aS.w + 0.5 * k : uR * (0.35 + (0.85 + 0.55 * aS.w) * (1.0 - exp(-4.2 * a))); vA = step(0.0, a) * smoothstep(0.0, 0.07, k) * pow(1.0 - k, 1.6); return vec4(cos(w) * r + 0.35 * k, 0.12 + (saeule > 0.5 ? uR * (0.3 + 0.9 * aS.z) * sqrt(k) : 0.22 * sqrt(uR) * (1.0 + aS.z) * sqrt(k)), sin(w) * r, (0.16 + 0.50 * sqrt(k) * (0.6 + 0.6 * aS.w)) * (0.55 + 0.42 * uR)); }`, normale: OBEN, ort: 'vU = position.xy; vS = aS; vA = 1.0; vec4 l = lage(); vec3 transformed = l.xyz;', bild: TAFEL,
      farbe: '{ float d = length(vU), t = uT * 0.35, n = 0.30 + 0.75 * n2(vU * 2.1 + vS.xy * 19.0 + t) + 0.40 * n2(vU * 5.2 - vS.zw * 13.0 - t) - 0.22, a = vA * uK * smoothstep(1.0, 0.12, d) * n * 1.1 * smoothstep(-0.80, 0.10, vU.y); if (a < 0.003) discard; diffuseColor = vec4(uStaub * (0.86 + 0.22 * vU.y + 0.12 * n), a); }' })); this.krumen.renderOrder = 4; this.staub.renderOrder = 5;
    g.add(boden, this.fels, this.krumen, this.staub); for (const m of g.children) { m.castShadow = m.receiveShadow = false; m.onBeforeRender = () => { if (RFT.value > this.bis) this.gruppe.visible = false; }; }
  }
  los(x, z, R, kraft, H, was = {}) {
    const st = was.stein && this.d.art < 4 ? STEIN : this.d; this.U.uArt.value = st.art; this.U.uGrund.value = st.grund; this.U.uRiss.value = st.riss; this.U.uFels.value = st.fels; this.U.uE.value = (this.d.licht || [0, 0])[was.stein ? 1 : 0];   // Eigenlicht: die Mine ist dunkel, ihre Arena beleuchtet sich selbst
    const y = H(x, z), S = this.S, n = this.H, U = this.U; this.gruppe.position.set(x, y, z); U.uS.value = RFT.value; U.uR.value = R; U.uK.value = kraft; this.bis = RFT.value + 6.9; this.gruppe.visible = true; this.boden.visible = this.fels.visible = !was.nurStaub; this.krumen.visible = !was.nurStaub;
    if (was.nurStaub) return; for (let j = 0; j <= n; j++) for (let i = 0; i < S; i++) { const a = i / S * PI * 2, d = j / n * R, o = (j * S + i) * 3, px = Math.cos(a) * d, pz = Math.sin(a) * d; this.ort[o] = px; this.ort[o + 1] = H(x + px, z + pz) - y + 0.025; this.ort[o + 2] = pz; } this.haut.attributes.position.needsUpdate = true;
    for (let i = 0; i < this.N; i++) { const s = this.sa.subarray(i * 4, i * 4 + 4), d = wurf(s, R), w = s[0] * PI * 2; this.hoehe.array[i] = Math.max(-0.8, Math.min(0.8, H(x + Math.cos(w) * d, z + Math.sin(w) * d) - y)); } this.hoehe.needsUpdate = true;
  }
}
// ---- Druckwellen des Gebrülls: drei Schalen, die mit Schlieren nach außen laufen
function schallwellen(parent, leicht) {
  const g = new THREE.InstancedBufferGeometry(), k = new THREE.SphereGeometry(1, leicht ? 26 : 44, leicht ? 16 : 28); g.index = k.index; g.setAttribute('position', k.attributes.position); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2]), 1)); g.instanceCount = 3; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 18);
  const U = { uT: RFT, uS: { value: -99 }, uC: { value: new THREE.Vector3(1.0, 0.62, 0.34) } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...GLUT, name: 'Schallwelle', uniforms: U, vertexShader: `attribute float aI; uniform float uT, uS; varying float vN, vK, vI; varying vec3 vP; void main() { float a = uT - uS - aI * 0.17; vI = aI; vK = clamp(a / 0.62, 0.0, 1.0); vP = position; float r = 0.6 + 15.0 * (1.0 - pow(1.0 - vK, 2.2)); vec4 q = modelViewMatrix * vec4(position * r, 1.0); vN = abs(dot(normalize(normalMatrix * position), normalize(q.xyz))); gl_Position = a <= 0.0 || vK >= 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * q; }`,
    fragmentShader: `uniform float uT; uniform vec3 uC; varying float vN, vK, vI; varying vec3 vP; ${RUNENSCHRIFT} void main() { vec3 p = vP * 2.3 + vI * 7.0; float riss = n2(p.xy + p.z * 1.7) * 0.6 + n2(p.zy * 2.7 - p.x * 2.1) * 0.4, fein = n2(vec2(atan(vP.z, vP.x) * 2.0 + vI, vP.y * 34.0)), rand = 1.0 - vN, bogen = smoothstep(0.62, 0.90, rand) * smoothstep(1.0, 0.93, rand), a = bogen * smoothstep(0.50, 0.72, riss) * (0.35 + 0.9 * fein) * pow(1.0 - vK, 1.4) * smoothstep(0.0, 0.12, vK); gl_FragColor = vec4(uC * a * 1.1, a * 0.15); }` })); m.name = 'schallwellen'; m.visible = false; m.renderOrder = 6; let bis = -99; m.onBeforeRender = () => { if (RFT.value > bis) m.visible = false; }; parent.add(m);
  return (x, y, z) => { m.position.set(x, y, z); U.uS.value = RFT.value; bis = RFT.value + 1.1; m.visible = true; };
}

const LAGER = new WeakMap();
export function lager(view) {
  const W = view.world; let l = LAGER.get(W); if (l) return l; const leicht = istLeicht(), eltern = W.group || view.scene, d = BODEN[view.ctx.ebene] || BODEN[0]; l = { plaetze: Array.from({ length: PLAETZE }, () => new Platz(eltern, leicht, d)), i: 0, ruf: schallwellen(eltern, leicht) }; LAGER.set(W, l); return l;
}
// Beim Betreten der Ebene anlegen, damit der Vorwärmer (warm.js) alles übersetzt und der erste Einschlag nicht ruckelt
export const wuchtVorlegen = (view) => { lager(view); };
export function einschlag(view, x, z, r, was) {
  const l = lager(view); let p = l.plaetze.find(q => RFT.value > q.bis || RFT.value < q.U.uS.value); if (!p) { if (was?.nurFrei) return; p = l.plaetze[l.i]; l.i = (l.i + 1) % PLAETZE; } const A = view.L.arenaBau; p.los(x, z, Math.min(6.5, Math.max(0.55, r)), was?.kraft ?? 1, view.L.heightAt, { ...was, stein: !!A && A.x != null && Math.hypot(x - A.x, z - A.z) < (A.R || A.r || 20) });
}
export function wuchtAnmelden(registerFx) {
  registerFx('thud', (view, ev) => { const R = (ev.r || 1) * 1.15, p = new THREE.Vector3(ev.x, view.L.heightAt(ev.x, ev.z) + 0.2, ev.z); if (view.near(p, 70)) einschlag(view, ev.x, ev.z, R); sfx('slam'); if (view.near(p, (ev.r || 1) + 4)) view.ctx.shake(0.35); });
  registerFx('roar', (view, ev) => { lager(view).ruf(ev.x, ev.y, ev.z); if (ev.y - view.L.heightAt(ev.x, ev.z) < 7) einschlag(view, ev.x, ev.z, 6, { nurStaub: true, kraft: 0.55 }); sfx('ambush'); });
}
