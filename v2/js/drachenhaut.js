// Haut, Rauch und Lichtspuren der beiden Endboss-Drachen (azgoroth.js). Alles hängt an den Stoffen der Figur, kein zusätzlicher Zeichenaufruf
// außer einem für den Rauch und einem für die Spuren.
//   Lavadrache: Lava fließt sichtbar durch die Risse und pocht vom Herzen aus. Mit jeder Stufe des Kampfs reißt der Panzer weiter auf.
//   Phönix: Flammen laufen durchs Gefieder nach außen, Federspitzen glühen auf, das Gefieder flattert im Wind, Rand schillert golden bis purpurn.
//   Beide: Bevor sie Feuer speien, wandert die Glut sichtbar von der Brust durch den Hals bis ins Maul.
// Lage und Farbe kommen aus der Bindelage (position vor dem Skelett): Das Muster klebt am Körper und rutscht bei keiner Bewegung.
import * as THREE from 'three';

const ZEIT = { value: 0 };
// Hals in Bindelage: Brust -> Rachen, für die wandernde Glut
const HALS = { azgor: [[0, 2.55, 0.7], [0, 4.62, 3.7]], phoenix: [[0, 2.9, 0.75], [0, 5.26, 3.1]] };
const HERZ = { azgor: [0, 2.7, 0.5], phoenix: [0, 3.0, 0.5] };

const RAUSCHEN = `
float hautH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float hautN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hautH(i), hautH(i + vec3(1,0,0)), f.x), mix(hautH(i + vec3(0,1,0)), hautH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hautH(i + vec3(0,0,1)), hautH(i + vec3(1,0,1)), f.x), mix(hautH(i + vec3(0,1,1)), hautH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

const LAVA = `
  float hFluss = hautN(vHaut * 2.3 + vec3(0.0, -hZeit * 0.30, hZeit * 0.55));
  float hFein = LEICHT_ ? 0.5 : hautN(vHaut * 6.1 + vec3(hZeit * 0.4, -hZeit * 0.9, 0.0));
  float hPuls = pow(0.5 + 0.5 * sin(hZeit * (2.1 + uHaut.x * 1.6) - distance(vHaut, hHerz) * 1.25), 3.0);
  float hTemp = clamp(hFluss * 0.75 + hFein * 0.25, 0.0, 1.0);
  // die gemalten Adern: hell strömende und dunkel verkrustete Stellen wandern
  float hAder = max(totalEmissiveRadiance.r, totalEmissiveRadiance.g);
  totalEmissiveRadiance *= (0.50 + 2.1 * hTemp * hTemp + 0.75 * hPuls) * (1.0 + 0.55 * uHaut.x);
  totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * smoothstep(0.55, 0.95, hAder) * smoothstep(0.62, 0.9, hTemp) * 0.55;
  // neue Risse, wenn der Drache in Zorn gerät: schmale Linien, die mit der Hitze breiter werden
  if (uHaut.x > 0.2) {
    float hR0 = hautN(vHaut * 1.05 + 7.3) - 0.5 + 0.13 * (hautN(vHaut * 4.7 + 2.1) - 0.5);
    float hPix = max(1e-5, length(vec2(length(dFdx(vHaut)), length(dFdy(vHaut))))), hG = length(vec2(dFdx(hR0), dFdy(hR0))) / hPix;   // Steigung je Meter: hält die Risse überall gleich schmal
    float hR = abs(hR0) / max(hG, 0.30), hB = 0.010 + 0.040 * uHaut.x * (0.5 + hFein), hRiss = (1.0 - smoothstep(hB * 0.35, max(hB, hPix), hR)) * min(1.0, 1.4 * hB / hPix);   // in der Ferne verblassen sie, statt zu flimmern
    totalEmissiveRadiance += mix(vec3(0.75, 0.10, 0.012), vec3(1.0, 0.55, 0.16), hRiss * hTemp) * hRiss * (0.55 + 0.9 * hPuls + 0.5 * hTemp) * smoothstep(0.2, 0.55, uHaut.x);
    totalEmissiveRadiance += vec3(0.55, 0.06, 0.0) * (1.0 - smoothstep(hB, hB * 3.4, hR)) * 0.34 * smoothstep(0.2, 0.9, uHaut.x);
  }
  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.06, 1.26, 1.30)) * (1.0 - 0.10 * uHaut.x);
  { float hs = 1.0 - clamp(abs(dot(normalize(vViewPosition), normalize(vNormal))), 0.0, 1.0); hs *= hs; totalEmissiveRadiance += vec3(1.0, 0.16, 0.03) * hs * hs * (0.20 + 0.30 * uHaut.x + 0.10 * hPuls); }`;

const FEUER = `
  vec3 hP = vHaut - hHerz; float hWeit = length(hP * vec3(1.0, 0.8, 0.8)), hAus = smoothstep(1.4, 7.5, hWeit);
  float hFluss = hautN(vec3(hWeit * 1.9 - hZeit * 2.6, vHaut.y * 1.7, vHaut.z * 1.3 + abs(vHaut.x) * 0.7));
  float hFein = LEICHT_ ? 0.5 : hautN(vHaut * 7.0 + vec3(0.0, -hZeit * 2.2, hZeit * 1.1));
  float hTemp = hFluss * 0.72 + hFein * 0.28, hPuls = 0.5 + 0.5 * sin(hZeit * (2.4 + uHaut.x * 2.0) - hWeit * 0.9);
  float hHell = max(diffuseColor.r, diffuseColor.g);
  // tiefere, sattere Farben im Gefieder; Schwingen und Schweif werden nach außen dunkler, damit die Flammen darin stehen
  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.45, 1.62, 1.70)) * mix(1.0, 0.82, hAus);
  { float hBr = smoothstep(0.95, 0.30, abs(vHaut.x)) * smoothstep(0.2, 1.1, vHaut.z) * smoothstep(5.0, 4.4, vHaut.y); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.90, 0.62, 0.36), hBr); }   // Brust: warmes Gold statt Gelb
  totalEmissiveRadiance *= (0.62 + 1.25 * hTemp + 0.35 * hPuls) * (1.0 + 0.45 * uHaut.x);
  float hFlamme = smoothstep(0.60 - 0.14 * uHaut.x, 0.86, hTemp) * (0.22 + 0.78 * hAus);
  totalEmissiveRadiance += mix(vec3(0.95, 0.20, 0.02), vec3(1.0, 0.70, 0.24), smoothstep(0.70, 0.95, hTemp)) * hFlamme * (0.50 + 0.55 * uHaut.x) * (0.35 + hHell);
  { float hs = 1.0 - clamp(abs(dot(normalize(vViewPosition), normalize(vNormal))), 0.0, 1.0); vec3 hSch = mix(vec3(1.0, 0.30, 0.04), vec3(0.92, 0.09, 0.13), 0.5 + 0.5 * sin(hWeit * 1.1 + hs * 5.0 - hZeit * 0.7)); totalEmissiveRadiance += hSch * hs * hs * hs * (0.20 + 0.22 * uHaut.x); }`;

// Glut im Hals: uHaut.y = Lage 0 (Brust) bis 1 (Rachen), uHaut.z = Stärke
const KEHLE = `
  if (uHaut.z > 0.01) { vec3 hD = hHalsB - hHalsA; float hL = dot(vHaut - hHalsA, hD) / dot(hD, hD); vec3 hQ = vHaut - hHalsA - hD * clamp(hL, 0.0, 1.1);
    float hBand = exp(-pow((hL - uHaut.y) * 4.2, 2.0)) + 0.28 * smoothstep(uHaut.y + 0.05, uHaut.y - 0.6, hL) * smoothstep(-0.25, 0.1, hL);
    float hNah = 1.0 - smoothstep(0.75, 1.30, length(hQ)), hUnten = mix(0.35, 1.0, smoothstep(0.35, -0.25, hQ.y));
    totalEmissiveRadiance += mix(vec3(1.0, 0.17, 0.015), vec3(1.0, 0.56, 0.16), hBand * hBand * hTemp) * hBand * hNah * hUnten * uHaut.z * (0.16 + 0.95 * hTemp * hTemp) * (0.30 + 1.5 * diffuseColor.r); }`;

const v3 = (a) => `vec3(${a.map(x => x.toFixed(3)).join(', ')})`;
// Liefert die Funktion für creatures[key].stoff: läuft für jeden Stoff jeder neuen Figur (auch im Museum)
export function drachenhaut(art, leicht) {
  const phx = art === 'phoenix';
  return (m) => {
    const u = m.userData.haut = { value: new THREE.Vector3(0, 0, 0) }; m.onBeforeRender = () => { ZEIT.value = performance.now() / 1000 % 3600; };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.hZeit = ZEIT; sh.uniforms.uHaut = u;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHaut; uniform float hZeit;')
        // Flattern: Federspitzen und Flughaut geben dem Wind nach, der Rumpf bleibt ruhig
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvHaut = position; { float hf = smoothstep(${phx ? '1.6, 7.0' : '3.0, 8.5'}, length(position.xz * vec2(1.0, 0.75))); transformed += objectNormal * hf * ${phx ? '0.034' : '0.022'} * sin(hZeit * ${phx ? '9.0' : '7.0'} - length(position.xz) * 2.3 + position.y * 1.7); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vHaut; uniform float hZeit; uniform vec3 uHaut;\nconst vec3 hHerz = ${v3(HERZ[art])}, hHalsA = ${v3(HALS[art][0])}, hHalsB = ${v3(HALS[art][1])};${RAUSCHEN}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{' + (phx ? FEUER : LAVA).replaceAll('LEICHT_', leicht ? 'true' : 'false') + KEHLE + '\n}');
    };
    m.customProgramCacheKey = () => 'drachenhaut-' + art + (leicht ? '-l' : '');
  };
}
// je Bild aus tick(): hitze 0..1 (Stufe des Kampfs), lage und kraft der Glut im Hals
export function hautSetzen(v, hitze, lage, kraft) { for (const m of v.mats || []) m.userData.haut?.value.set(hitze, lage, kraft); }

// ================================================================ Haken: feste Punkte auf dem Körper (Bindelage) an einem Knochen
export function haken(quelle, root, knochen, punkt) {
  let b0 = null, b = null; quelle.updateMatrixWorld(true); quelle.traverse(o => { if (o.name === knochen) b0 = o; }); root.traverse(o => { if (o.name === knochen) b = o; }); if (!b0 || !b) return null;
  const p = new THREE.Vector3(...punkt).applyMatrix4(quelle.matrixWorld).applyMatrix4(b0.matrixWorld.clone().invert()); return { b, p, hole(ziel) { return ziel.copy(p).applyMatrix4(b.matrixWorld); } };
}

// ================================================================ Rauch aus den Schloten auf den Schultern
// Wolken steigen glühend auf, werden dunkel und reißen auf. Ein Zeichenaufruf, nahe der Kamera ausgeblendet.
export class Rauch {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.acc = 0; this.scene = scene; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.A = new Float32Array(n * 4).fill(0); this.V = new Float32Array(n * 3); this.dauer = new Float32Array(n).fill(1);
    for (let k = 0; k < n; k++) this.A[k * 4] = 2; g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('art', new THREE.BufferAttribute(this.A, 4).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hoehe: { value: 700 } },
      vertexShader: `attribute vec4 art; uniform float hoehe; varying vec4 vA; varying float vNah; void main() { vA = art; vec4 q = modelViewMatrix * vec4(position, 1.0); vNah = smoothstep(1.2, 4.0, -q.z); gl_Position = projectionMatrix * q; gl_PointSize = art.x > 1.0 ? 0.0 : art.y * (0.45 + 1.75 * sqrt(art.x)) * hoehe * projectionMatrix[1][1] / max(-q.z, 0.3); }`,
      fragmentShader: `varying vec4 vA; varying float vNah; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { if (vA.x > 1.0) discard; vec2 p = gl_PointCoord - 0.5; float s = sin(vA.w), c = cos(vA.w); p = mat2(c, -s, s, c) * p; float r = length(p) * 2.0, w = n(p * 5.0 + vA.z * 17.0) * 0.6 + n(p * 11.0 - vA.z * 9.0) * 0.4;
          float d = smoothstep(1.0, 0.25, r + (w - 0.5) * 0.9) * smoothstep(0.0, 0.10, vA.x) * (1.0 - smoothstep(0.35, 1.0, vA.x)); float g = (1.0 - smoothstep(0.0, 0.34, vA.x)) * (0.4 + w);
          gl_FragColor = vec4(mix(vec3(0.075, 0.055, 0.055) + 0.10 * w, vec3(1.0, 0.36, 0.08), clamp(g, 0.0, 1.0)), d * 0.62 * vNah); #include <colorspace_fragment>
        }`.replace('; #include', ';\n#include') }));
    this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.onBeforeRender = (r) => { const t = r.getRenderTarget(); this.m.material.uniforms.hoehe.value = (t ? t.height : r.domElement.height) * 0.5; }; scene.add(this.m);
  }
  puste(p, dir, gr, dauer) { const k = this.i; this.i = (k + 1) % this.n; this.P.set([p.x, p.y, p.z], k * 3); this.V.set(dir, k * 3); this.A.set([0, gr, Math.random(), Math.random() * 6.28], k * 4); this.dauer[k] = dauer; }
  update(dt) {
    for (let k = 0; k < this.n; k++) { const a = k * 4, q = k * 3; if (this.A[a] > 1) continue; this.A[a] += dt / this.dauer[k]; this.A[a + 3] += dt * 0.5 * (k % 2 ? 1 : -1); const br = Math.exp(-dt * 0.9); this.V[q] *= br; this.V[q + 2] *= br; this.V[q + 1] = this.V[q + 1] * br + dt * 0.8; for (let e = 0; e < 3; e++) this.P[q + e] += this.V[q + e] * dt; }
    this.g.attributes.position.needsUpdate = this.g.attributes.art.needsUpdate = true;
  }
  weg() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

// ================================================================ Lichtspuren an Schwingenspitzen und Schweif
export class Spuren {
  constructor(scene, k, { n = 26, dauer = 0.55, breit = 0.2, innen = 0xffe6a0, aussen = 0xff4a10 } = {}) {
    this.scene = scene; this.k = k; this.n = n; this.dauer = dauer; this.kraft = 0; const g = this.g = new THREE.BufferGeometry(), e = k * n * 2; this.P = new Float32Array(e * 3); this.T = new Float32Array(e * 3); this.S = new Float32Array(e * 2); const I = [];
    for (let a = 0; a < k; a++) for (let i = 0; i < n; i++) { const o = (a * n + i) * 2; this.S[o * 2] = -1; this.S[o * 2 + 2] = 1; this.S[o * 2 + 1] = this.S[o * 2 + 3] = i / (n - 1); if (i < n - 1) I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('lauf', new THREE.BufferAttribute(this.T, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('seite', new THREE.BufferAttribute(this.S, 2)); g.setIndex(I);
    this.bahn = Array.from({ length: k }, () => []); this.zeit = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { kraft: { value: 0 }, breit: { value: breit }, innen: { value: new THREE.Color(innen) }, aussen: { value: new THREE.Color(aussen) }, zeit: ZEIT },
      vertexShader: 'attribute vec3 lauf; attribute vec2 seite; uniform float breit; varying vec2 vS; varying float vNah; void main() { vS = seite; vec4 q = modelViewMatrix * vec4(position, 1.0); vec3 t = (modelViewMatrix * vec4(lauf, 0.0)).xyz, s = cross(normalize(q.xyz), t); float l = length(s); s = l > 1e-4 ? s / l : vec3(0.0); q.xyz += s * seite.x * breit * (1.0 - seite.y) * (0.35 + 0.65 * smoothstep(0.0, 0.12, seite.y)); vNah = smoothstep(0.8, 3.0, -q.z); gl_Position = projectionMatrix * q; }',
      fragmentShader: `uniform float kraft, zeit; uniform vec3 innen, aussen; varying vec2 vS; varying float vNah; void main() { float q = 1.0 - abs(vS.x), a = q * q * (1.0 - vS.y) * (1.0 - vS.y) * (0.75 + 0.25 * sin(vS.y * 30.0 - zeit * 20.0)); gl_FragColor = vec4(mix(aussen, innen, q * (1.0 - vS.y)) * a * kraft * vNah, 1.0);\n#include <colorspace_fragment>\n}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; scene.add(this.m);
  }
  // punkte: k Weltpunkte dieses Bildes; soll: 0..1
  update(dt, punkte, soll) {
    this.zeit += dt; this.kraft += (soll - this.kraft) * Math.min(1, dt * (soll > this.kraft ? 6 : 3)); this.m.visible = this.kraft > 0.02; this.m.material.uniforms.kraft.value = this.kraft; const V = new THREE.Vector3();
    punkte.forEach((p, a) => { const B = this.bahn[a]; if (B[0] && B[0].distanceToSquared(p) > 36) B.length = 0; const q = p.clone(); q.t = this.zeit; if (B.length > 1 && this.zeit - B[1].t < 0.016) B[0] = q; else B.unshift(q); while (B.length > 2 && this.zeit - B[B.length - 1].t > this.dauer) B.pop();
      if (!this.m.visible) return; for (let i = 0; i < this.n; i++) { const f = Math.min(1, i / (this.n - 1)) * (B.length - 1), j = Math.min(B.length - 1, Math.floor(f)), j2 = Math.min(B.length - 1, j + 1), o = (a * this.n + i) * 6; V.copy(B[j]).lerp(B[j2], f - j); const d = j2 > j ? B[j].clone().sub(B[j2]) : j > 0 ? B[j - 1].clone().sub(B[j]) : V.clone().set(0, 0, 0); for (let e = 0; e < 6; e += 3) { this.P[o + e] = V.x; this.P[o + e + 1] = V.y; this.P[o + e + 2] = V.z; this.T[o + e] = d.x; this.T[o + e + 1] = d.y; this.T[o + e + 2] = d.z; } } });
    if (this.m.visible) this.g.attributes.position.needsUpdate = this.g.attributes.lauf.needsUpdate = true;
  }
  weg() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
