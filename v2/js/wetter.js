// Wetter: Regen mit Kronen-Spritzern, verzweigte Blitze, Schneekristalle, Schnee- und Sandfegen, fallendes Laub, Pusteblumen, Glühwürmchen, Glut und Asche, Nebelschwaden, Staubteufel.
// Alles läuft im Shader: Jede Sorte ist ein Zeichenaufruf, die Teilchen liegen in einem Kasten um den Spieler und bleiben trotzdem an ihrem Ort in der Welt.
// Dachkarte: ein Höhenbild von oben (ohne Bäume und Wesen) sagt den Teilchen, wo Boden und Dächer sind – im Haus bleibt es trocken, Tropfen zerspringen auf Treppen und Dächern, Laub und Schwaden liegen dem Gelände an.
import * as THREE from 'three';
import { bild } from './himmel.js';
import { makeRng } from './rng.js';
import { sichten, ZELLEN } from './cells.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EBENE = 9;

// ================================================================ Dachkarte
export class Dachkarte {
  constructor(leicht, weite = 64, oben = 46) { this.leicht = leicht; this.oben = oben; this.W = weite; this.N = leicht ? 160 : 320; this.u = { dach: { value: null }, dachM: { value: new THREE.Vector4(0, 0, 1 / weite, 0) }, dachY: { value: new THREE.Vector2(0, 100) } }; this.ort = V(1e9, 0, 0); this.warte = 0; this.liste = null; this.frisch = 0; }
  neu() { this.ort.x = 1e9; this.liste = null; }
  // Was von oben zählt (Gelände, Häuser, Felsen), steht in einer eigenen Liste: So muss nicht jedes Mal der ganze Szenenbaum durchsucht werden
  sammeln(welt) {
    const L = this.liste = [], W = this.werke = new Set(), B = this.boden = new Set(), suche = (o) => {
      if (o.isSkinnedMesh || o.isBone) return;
      if (o.isMesh) { const m = Array.isArray(o.material) ? o.material[0] : o.material, z = o.userData.zellen?.werk || o.userData.stufenwerk; if (o.userData.dach ?? ((!o.isInstancedMesh || o.userData.stufenwerk) && !m.transparent && !m.isShaderMaterial && !(m.alphaTest > 0) && !m.isMeshBasicMaterial)) { o.layers.enable(EBENE); if (z) (z.umriss ? B : W).add(z); if (L.at(-1) !== o) L.push(o); } }
      for (const c of o.children) suche(c); };
    suche(welt); const drin = new Set(L); this.liste = L.filter(o => { for (let p = o.parent; p; p = p.parent) if (drin.has(p)) return false; return true; }); this.frisch = 12;   // Kinder zeichnet three über ihr Elternteil mit
  }
  update(dt, cam, r, szene, welt = szene, gleich = false) {
    this.warte -= dt; if (!r || !szene?.isScene || this.warte > 0 || Math.max(Math.abs(cam.x - this.ort.x), Math.abs(cam.z - this.ort.z)) < this.W * 0.18 && Math.abs(cam.y - this.ort.y) < 14) return;
    if (!this.liste || !this.frisch--) { this.sammeln(welt); if (!gleich) return; szene.updateMatrixWorld(); }   // Sammeln und Zeichnen fallen im Spiel nie in dasselbe Bild
    this.warte = 0.5;
    if (!this.ziel) { this.ziel = new THREE.WebGLRenderTarget(this.N, this.N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); this.mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, blending: THREE.NoBlending }); this.kam = new THREE.OrthographicCamera(-this.W / 2, this.W / 2, this.W / 2, -this.W / 2, 0, 100); this.kam.layers.set(EBENE); this.kam.up.set(0, 0, -1);
      this.S = new THREE.Scene(); this.S.matrixWorldAutoUpdate = false; this.S.overrideMaterial = this.mat; this.S.onBeforeRender = (r, s, c) => { const g = ZELLEN.grob; if (this.leicht) ZELLEN.grob = Math.max(g, 2); sichten(c, null, this.werke); if (this.leicht) ZELLEN.grob = Math.max(g, 1); sichten(c, null, this.boden); ZELLEN.grob = g; }; }   // ein Bildpunkt der Karte misst 40 cm: Für Häuser und Felsen genügt eine Fernstufe, das Gelände bleibt auf 8 cm genau
    const s = this.W / this.N, x = Math.round(cam.x / s) * s, z = Math.round(cam.z / s) * s, oben = cam.y + this.oben; this.ort.set(cam.x, cam.y, cam.z);
    const K = this.kam; K.position.set(x, oben, z); K.lookAt(x, oben - 10, z); K.updateMatrixWorld(true);
    this.S.children = this.liste.filter(o => { for (let p = o.parent; p; p = p.parent) if (!p.visible) return false; return true; });
    const alt = r.getRenderTarget(), xr = r.xr.enabled, sch = r.shadowMap.autoUpdate, cf = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.setClearColor(0xffffff, 1);
    try { r.setRenderTarget(this.ziel); r.clear(); r.render(this.S, K); } finally { this.S.children = []; r.setRenderTarget(alt); r.xr.enabled = xr; r.shadowMap.autoUpdate = sch; r.setClearColor(cf, ca); }
    this.u.dach.value = this.ziel.texture; this.u.dachM.value.set(x, z, 1 / this.W, 1); this.u.dachY.value.set(oben, 100);
  }
  dispose() { this.liste = this.werke = null; this.ziel?.dispose(); this.mat?.dispose(); }
}

// ================================================================ Gemeinsame Bausteine der Shader
const KOPF = `uniform float t, px; uniform vec3 cam; uniform sampler2D dach; uniform vec4 dachM; uniform vec2 dachY; uniform vec2 wind; attribute vec4 iS;
  #include <packing>
  float hh(float n){ return fract(sin(n * 91.3458) * 47453.5453); } vec2 hh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  // Höhe von Boden oder Dach an einer Stelle; ohne Karte: knapp unter den Füßen
  float boden(vec2 w){ vec2 u = vec2(w.x - dachM.x, dachM.y - w.y) * dachM.z + 0.5; if (dachM.w < 0.5 || max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.5) return cam.y - 1.7; float z = unpackRGBAToDepth(texture2D(dach, u)); return z > 0.999 ? cam.y - 30.0 : dachY.x - z * dachY.y; }
  vec2 kasten(vec2 s, float B){ return cam.xz + (fract(s - cam.xz / B) - 0.5) * B; }   // an der Welt fest, wandert mit dem Spieler
  mat3 dreh(vec3 a){ vec3 c = cos(a), s = sin(a); return mat3(c.y * c.z, c.y * s.z, -s.y, s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y, c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y); }
  float halb(float d){ return d / (projectionMatrix[1][1] * px); }   // halbe Bildpunktbreite in Metern
  #define WEG { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }\n`;
const LAMPEN = 'uniform vec4 lampen[4]; uniform vec3 lampF; vec3 schein(vec3 p){ float k = 0.0; for (int i = 0; i < 4; i++) { vec3 d = lampen[i].xyz - p; k += lampen[i].w / (1.0 + dot(d, d) * 0.55); } return lampF * k; }\n';
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const gitter = (nx, ny) => { const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(i / nx * 2 - 1, j / ny * 2 - 1, 0); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
const saat = (g, n, s = 5) => { const r = makeRng(s), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };

// ================================================================ Wetter einer Welt
export class Wetter {
  constructor(parent, { leicht = false, karte = true, oben = 46, wind = [1.2, 0.5], sonne = [0, 1, 0] } = {}) {
    this.parent = parent; this.leicht = leicht; this.dachkarte = karte ? new Dachkarte(leicht, 64, oben) : null; this.teile = []; this.k = 1; this.boe = 0; this.windG = new THREE.Vector2(...wind); this.weg_ = new THREE.Vector2(); this.r = null; if (this.dachkarte) parent.userData.wetter = this;
    const leer = { dach: { value: null }, dachM: { value: new THREE.Vector4(0, 0, 1, 0) }, dachY: { value: new THREE.Vector2(0, 100) } };
    this.U = { t: { value: 0 }, cam: { value: V() }, wind: { value: this.weg_ }, windV: { value: new THREE.Vector2(...wind) }, blitz: { value: 0 }, sonne: { value: V(...sonne).normalize() }, dunst: { value: bild('dunst') || null }, lampen: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, lampF: { value: V(1.0, 0.62, 0.30) }, px: { value: 1080 }, ...(this.dachkarte?.u || leer) };
  }
  zahl(n) { return Math.max(1, Math.round(n * (this.leicht ? 0.42 : 1))); }
  netz(geo, eigen, vs, fs, ordnung = 6, misch = THREE.NormalBlending) {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, blending: misch, uniforms: { ...this.U, ...eigen }, vertexShader: KOPF + vs, fragmentShader: fs }));
    if (!this.teile.length) geo.addEventListener('dispose', () => this.dispose());   // mit der Welt geht auch die Dachkarte
    m.frustumCulled = false; m.renderOrder = ordnung; m.matrixAutoUpdate = false; m.userData.dach = false; m.onBeforeRender = (r) => { this.r = r; this.U.px.value = r.getRenderTarget()?.height || r.domElement.height; }; this.parent.add(m); this.teile.push(m); return m;
  }

  // ---- Regen: Tropfen als dünne, helle Streifen, im Laternenlicht warm; dazu Vorhänge in der Ferne und Kronen am Boden
  regen({ n = 2600, farbe = [0.66, 0.74, 0.86], tempo = 15, dichte = 1 } = {}) {
    const F = { farbe: { value: V(...farbe) } }, B = 30;
    this.netz(saat(quad(), this.zahl(n)), F, `uniform vec2 windV; uniform vec3 farbe; uniform float blitz; ${LAMPEN} varying vec2 q; varying vec4 vC;
      void main(){ float v = ${tempo.toFixed(1)} * (0.85 + 0.3 * iS.w); vec3 r = normalize(vec3(windV.x, -v, windV.y)); vec3 p; p.xz = kasten(iS.xy + wind / ${B}.0, ${B}.0); float z = fract(iS.z - t * v / 24.0); p.y = cam.y - 7.0 + z * 24.0;
        if (p.y < boden(p.xz)) WEG
        vec3 e = p - cameraPosition; float d = length(e); if (d < 0.35) WEG vec3 s = normalize(cross(r, e)); float L = 0.28 + 0.34 * iS.w, w = 0.0032 + 0.0026 * iS.w, W = max(w, halb(d) * 1.25); vec3 o = p + s * position.x * W - r * (position.y * 0.5 + 0.5) * L * 2.0;
        q = position.xy; vC.rgb = farbe * (0.80 + 0.35 * iS.w) + schein(p) * 1.6 + blitz * vec3(0.5, 0.55, 0.7); vC.a = ${(0.62 * dichte).toFixed(2)} * min(1.0, w / W * 1.2) * smoothstep(0.35, 1.2, d) * smoothstep(16.0, 11.0, length(e.xz)) * smoothstep(0.0, 0.06, z) * smoothstep(1.0, 0.92, z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      'varying vec2 q; varying vec4 vC; void main(){ float a = (1.0 - q.x * q.x) * smoothstep(-1.0, -0.72, q.y) * smoothstep(1.0, -0.2, q.y), kern = exp(-q.x * q.x * 9.0); gl_FragColor = vec4(vC.rgb * (0.72 + 0.62 * kern), a * vC.a); }', 7);
    // Vorhänge: Böen treiben Regenwände durchs Tal
    const cyl = new THREE.CylinderGeometry(1, 1, 1, this.leicht ? 24 : 40, 1, true), lagen = this.leicht ? 1 : 2, g = new THREE.InstancedBufferGeometry(); g.index = cyl.index; g.setAttribute('position', cyl.attributes.position); g.setAttribute('uv', cyl.attributes.uv); saat(g, lagen, 3);
    this.netz(g, F, `varying vec3 vP; varying float vR; varying vec2 vU; void main(){ float R = gl_InstanceID == 0 ? 23.0 : 44.0; vec3 p = vec3(position.x * R, position.y * R * 0.95 + R * 0.30, position.z * R); vP = p; vR = R; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(cam.x, cam.y, cam.z), 1.0); }`,
      `uniform float t, blitz; uniform vec3 farbe; uniform vec2 windV; uniform sampler2D dunst; varying vec3 vP; varying float vR; varying vec2 vU;
      void main(){ float a = vU.x * 6.0, h = vP.y / vR; float sch = h * windV.x * 0.02; float s1 = texture2D(dunst, vec2(a * 9.0 + sch, h * 0.35 + t * 14.0 / vR)).b, s2 = texture2D(dunst, vec2(a * 23.0 + 0.4 + sch, h * 0.60 + t * 19.0 / vR)).b, w = texture2D(dunst, vec2(a * 0.33 + t * 0.028, h * 0.10 + t * 0.05)).r;
        float str = smoothstep(0.42, 0.95, s1) * 0.65 + smoothstep(0.50, 0.95, s2) * 0.5, wand = smoothstep(0.36, 0.78, w); float al = (str * 0.30 + 0.10) * wand * smoothstep(-0.18, 0.05, h) * smoothstep(0.78, 0.25, h) * ${dichte.toFixed(2)}; gl_FragColor = vec4(farbe * 0.92 + blitz * vec3(0.35, 0.38, 0.5), al); }`, 5);
    // Spritzer: Krone aus Tröpfchen und Ring auf dem Boden, dort, wo die Dachkarte den Boden kennt
    const k = quad(), P = [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1]; k.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); k.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    this.netz(saat(k, this.zahl(420), 9), F, `uniform vec3 farbe; uniform float blitz; ${LAMPEN} varying vec3 q; varying float vF; varying vec4 vC;
      void main(){ if (dachM.w < 0.5) WEG float z = t * (2.4 + iS.w * 0.8) + iS.z * 7.0, k = floor(z), f = fract(z); vec2 h = hh2(iS.xy * 31.7 + k * 0.137); vec2 p = kasten(h, 15.0); float y = boden(p); if (y > cam.y + 6.0 || y < cam.y - 14.0) WEG vec3 o = vec3(p.x, y + 0.012, p.y), e = o - cameraPosition; float d = length(e); vec3 s = normalize(vec3(e.z, 0.0, -e.x)); float g = 0.040 + 0.050 * iS.w;
        if (position.z > 0.5) o += vec3(position.x, 0.0, position.y) * g * (0.4 + 1.1 * sqrt(f)); else o += s * position.x * g * 1.15 + vec3(0.0, position.y * g * 1.7, 0.0);
        q = position; vF = f; vC = vec4(farbe * 1.12 + schein(o + vec3(0.0, 0.2, 0.0)) * 1.5 + blitz * 0.5, smoothstep(7.4, 5.2, max(abs(p.x - cam.x), abs(p.y - cam.z))) * smoothstep(0.3, 0.8, d)); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      `varying vec3 q; varying float vF; varying vec4 vC; void main(){ float a = 0.0, f = vF; if (q.z > 0.5) { float r = length(q.xy); a = (exp(-pow((r - 0.80) * 9.0, 2.0)) + 0.45 * exp(-pow((r - 0.45) * 11.0, 2.0)) * smoothstep(0.2, 0.5, f)) * (1.0 - f) * (1.0 - f) * 0.30; }
        else { for (int i = 0; i < 6; i++) { float n = float(i), x = (n - 2.5) / 2.5, v = 0.62 + 0.38 * fract(n * 0.618 + 0.3); vec2 c = vec2(x * (0.22 + 0.72 * f), 4.0 * v * f * (1.0 - f) * 0.92 + 0.03); vec2 e = (q.xy - c) * vec2(1.0, 1.35); a += exp(-dot(e, e) * 420.0); } float kr = abs(q.x) - (0.20 + 0.42 * f); a += exp(-kr * kr * 260.0) * smoothstep(0.50 * (1.0 - f), 0.0, q.y) * step(f, 0.55) * 0.65; a *= smoothstep(1.0, 0.72, f); }
        if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, min(a, 1.0) * vC.a * 0.72); }`, 6);
    return this;
  }

  // ---- Schnee: nah dran drehen sich echte Kristalle im Licht, weiter weg weiche Flocken; im Sturm lange, jagende Striche
  schnee({ n = 1900, fall = 0.85, groesse = 1, sturm = 0, farbe = [0.93, 0.96, 1.0], glitzer = 1, dichte = 0.9 } = {}) {
    const B = 26, K = bild('kristalle');
    this.netz(saat(quad(), this.zahl(n)), { farbe: { value: V(...farbe) }, kr: { value: K || null } }, `uniform vec2 windV; uniform vec3 farbe; uniform float blitz; ${LAMPEN} varying vec2 q; varying vec4 vC; varying vec4 vK;
      void main(){ float v = ${fall.toFixed(2)} * (0.65 + 0.7 * iS.w), z = fract(iS.z - t * v / 18.0); vec3 p; p.xz = kasten(iS.xy + wind * (0.75 + 0.5 * iS.w) / ${B}.0, ${B}.0); p.y = cam.y - 5.0 + z * 18.0; p.x += sin(t * (0.7 + iS.w) + iS.x * 40.0) * 0.22; p.z += cos(t * (0.6 + iS.x) + iS.y * 40.0) * 0.22;
        float b = boden(p.xz); if (p.y < b + 0.02) WEG vec3 e = p - cameraPosition; float d = length(e); if (d < 0.25) WEG
        float nah = ${K ? 'step(fract(iS.x * 17.3), 0.55) * smoothstep(5.5, 4.0, d)' : '0.0'}; float g = (0.011 + 0.013 * iS.w * iS.w + 0.010 * nah) * ${groesse.toFixed(2)}, G = max(g, halb(d) * 1.5); vec3 o;
        if (nah > 0.0) { mat3 R = dreh(vec3(t * (0.5 + iS.x), t * (0.8 + iS.y * 0.9), t * 0.4) + iS.xyz * 6.28); o = p + R * vec3(position.xy * G, 0.0); vec3 nn = R * vec3(0.0, 0.0, 1.0); vK = vec4(floor(fract(iS.y * 7.1) * 4.0), floor(fract(iS.x * 5.3) * 4.0), nah, pow(abs(dot(nn, normalize(normalize(-e) + vec3(0.3, 0.8, 0.4)))), 18.0)); }
        else { vec3 r = normalize(vec3(windV.x, -v, windV.y) * ${sturm.toFixed(2)} + vec3(0.0, 0.02, 0.0)), s = normalize(cross(r, e)), u = ${sturm > 0 ? 'r' : 'normalize(cross(e, s))'}; o = p + s * position.x * G + u * position.y * G * ${(1 + sturm * 5).toFixed(2)}; vK = vec4(0.0); }
        q = position.xy; float fu = ${glitzer.toFixed(2)} * pow(max(0.0, sin(t * (2.0 + iS.w * 3.0) + iS.x * 60.0)), 24.0); vC = vec4(farbe + schein(p) * 0.9 + fu * 0.8 + blitz * 0.4, ${dichte.toFixed(2)} * min(1.0, g / G * 1.25) * smoothstep(0.25, 0.7, d) * smoothstep(${B / 2}.0, ${B / 2 - 3.5}, length(e.xz)) * smoothstep(0.02, 0.5, p.y - b) * smoothstep(1.0, 0.9, z)); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      `uniform sampler2D kr; varying vec2 q; varying vec4 vC; varying vec4 vK; void main(){ if (vK.z > 0.0) { vec3 k = texture2D(kr, (vK.xy + q * 0.485 + 0.5) * 0.25).rgb; float a = k.r * vC.a * vK.z; if (a < 0.02) discard; vec3 c = mix(vec3(0.55, 0.72, 0.95), vec3(1.0), k.g * 0.7 + k.b * 0.6) * vC.rgb; gl_FragColor = vec4(c + vK.w * (0.4 + k.g) * vec3(1.0, 0.98, 0.92), min(1.0, a * (0.8 + vK.w))); }
        else { float r = dot(q, q); gl_FragColor = vec4(vC.rgb, exp(-r * 3.2) * smoothstep(1.0, 0.7, r) * vC.a); } }`, 6);
    return this;
  }

  // ---- Fegen: Schnee- oder Sandschleier, die flach über den Boden ziehen und sich dem Gelände anschmiegen
  fegen({ n = 34, farbe = [0.95, 0.97, 1.0], tempo = 5, laenge = 3.6, hoehe = 0.5, dichte = 0.5, B = 34 } = {}) {
    this.netz(saat(gitter(8, 2), this.zahl(n), 21), { farbe: { value: V(...farbe) } }, `uniform vec2 windV; uniform float blitz; uniform vec3 farbe; varying vec3 q; varying vec4 vC;
      void main(){ if (dachM.w < 0.5) WEG vec2 r = normalize(windV + vec2(1e-3, 0.0)), s = vec2(-r.y, r.x); float z = t * (0.10 + 0.07 * iS.w) + iS.z, k = floor(z), f = fract(z); vec2 m = kasten(hh2(iS.xy * 17.0 + k * 0.31), ${B.toFixed(1)}) + r * (f - 0.5) * ${tempo.toFixed(1)} * 4.0; float L = ${laenge.toFixed(1)} * (0.7 + 0.8 * iS.w), W = L * 0.30;
        vec2 p = m + r * position.x * L + s * (position.y * W + sin(position.x * 2.4 + t * 1.3 + iS.x * 9.0) * W * 0.35); float g0 = boden(m), g = boden(p); if (g0 > cam.y + 3.0 || g0 < cam.y - 16.0) WEG float wand = smoothstep(1.9, 0.8, abs(g - g0)); g = g0 + clamp(g - g0, -0.7, 0.7); float h = ${hoehe.toFixed(2)} * (0.5 + 0.5 * position.y) * (0.6 + 0.6 * sin(position.x * 3.0 + iS.y * 20.0 + t * 2.0) * 0.5 + 0.3);
        vec3 o = vec3(p.x, g + 0.05 + h, p.y); float d = length(o - cameraPosition); q = vec3(position.xy, iS.x * 7.0); vC = vec4(farbe + blitz * 0.4, wand * ${dichte.toFixed(2)} * smoothstep(0.0, 0.25, f) * smoothstep(1.0, 0.7, f) * smoothstep(0.8, 3.0, d) * smoothstep(${(B * 0.62).toFixed(1)}, ${(B * 0.42).toFixed(1)}, d)); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      `uniform float t; uniform sampler2D dunst; varying vec3 q; varying vec4 vC; void main(){ vec2 u = vec2(q.x * 0.35 - t * 0.55, q.y * 0.22 + q.z); float a = texture2D(dunst, u).g, b = texture2D(dunst, u * vec2(2.3, 3.1) - vec2(t * 0.6, 0.0)).b; float al = smoothstep(0.30, 0.85, a * 0.7 + b * 0.45) * (1.0 - q.x * q.x) * (1.0 - q.y * q.y) * vC.a; if (al < 0.005) discard; gl_FragColor = vec4(vC.rgb * (0.86 + 0.22 * b), al); }`, 5);
    return this;
  }

  // ---- Schwaden: große, weiche Nebelballen über dem Boden; ihr unterer Rand folgt dem Gelände, nahe am Auge lösen sie sich auf und ebenso
  // vor Wänden und steilen Flächen (wand): dort schnitten sie als harte helle Rechtecke in Pyramiden und Häuser
  schwaden({ n = 22, farbe = [0.6, 0.66, 0.8], breite = 6, hoehe = 2.0, dichte = 0.35, B = 46, y = null, zug = 0.25, licht = 0.6 } = {}) {
    const fest = y !== null;
    this.netz(saat(gitter(6, 3), this.zahl(n), 33), { farbe: { value: V(...farbe) } }, `uniform float blitz; uniform vec3 farbe; ${LAMPEN} varying vec3 q; varying vec4 vC;
      void main(){ ${fest ? '' : 'if (dachM.w < 0.5) WEG'} vec2 m = kasten(iS.xy + wind * ${zug.toFixed(3)} * (0.6 + iS.w) / ${B.toFixed(1)}, ${B.toFixed(1)}); vec3 e = vec3(m.x, cam.y, m.y) - vec3(cameraPosition.x, cam.y, cameraPosition.z); vec2 s = normalize(vec2(e.z, -e.x)); float W = ${breite.toFixed(1)} * (0.7 + 0.7 * iS.w), H = ${hoehe.toFixed(1)} * (0.7 + 0.6 * iS.z); vec2 p = m + s * position.x * W;
        float g0 = ${fest ? y.toFixed(2) : 'boden(m)'}, gp = ${fest ? 'g0' : 'boden(p)'}, g = g0 + clamp(gp - g0, -1.0, 0.8), wand = smoothstep(1.7, 0.6, abs(gp - g0))${fest ? '' : ' * smoothstep(1.35, 0.85, max(abs(boden(m + s * 1.3) - boden(m - s * 1.3)), abs(boden(m + vec2(-s.y, s.x) * 1.3) - boden(m - vec2(-s.y, s.x) * 1.3))) / 2.6 * 1.25)'}; if (g0 > cam.y + 2.5 || g0 < cam.y - 16.0) WEG vec3 o = vec3(p.x, g + (position.y * 0.5 + 0.42) * H + 0.10 * sin(t * 0.3 + iS.x * 30.0), p.y); float d = length(e.xz); q = vec3(position.xy, iS.x * 11.0);
        vC = vec4(farbe + schein(vec3(m.x, g + 1.0, m.y)) * ${licht.toFixed(2)} + blitz * vec3(0.35, 0.38, 0.48), wand * ${dichte.toFixed(2)} * smoothstep(1.6, 6.0, d) * smoothstep(${(B * 0.5).toFixed(1)}, ${(B * 0.36).toFixed(1)}, d) * (0.65 + 0.35 * sin(t * 0.17 + iS.y * 20.0))); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      `uniform float t; uniform sampler2D dunst; varying vec3 q; varying vec4 vC; void main(){ vec2 u = q.xy * vec2(0.30, 0.13) + q.z; float w = ${this.leicht ? '0.48 + 0.10 * sin(u.x * 9.0 + t * 0.1)' : 'texture2D(dunst, u * 0.7 + t * 0.006).r'}; float a = texture2D(dunst, u + vec2(t * 0.010, t * 0.004) + w * 0.12).r, b = texture2D(dunst, u * 2.4 - vec2(t * 0.013, 0.0) + w * 0.2).g; float r = dot(q.xy * vec2(1.0, 1.05), q.xy); float al = smoothstep(0.26, 0.80, a * 0.75 + b * 0.38) * smoothstep(1.0, 0.15, r) * smoothstep(-1.0, -0.55, q.y) * vC.a; if (al < 0.004) discard; gl_FragColor = vec4(vC.rgb * (0.82 + 0.34 * a + 0.12 * q.y), al); }`, 4);
    return this;
  }

  // ---- Nebelteppich für ebene Böden: mehrere dünne Lagen übereinander, die sich wälzen; von oben wie von der Seite dicht und weich, Wände und Dinge tauchen ein
  teppich({ y = 0, R = 20, lagen = 6, hoehe = 0.85, farbe = [0.55, 0.62, 0.56], dichte = 0.6, hell = 1 } = {}) {
    const n = this.leicht ? Math.ceil(lagen / 2) : lagen, g = new THREE.InstancedBufferGeometry(), b = new THREE.RingGeometry(0.001, R, 40, 14).rotateX(-Math.PI / 2); g.index = b.index; g.setAttribute('position', b.attributes.position); const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([(i + 0.5) / n, i * 0.37, i * 0.61, i], i * 4); g.setAttribute('iS', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
    this.netz(g, { farbe: { value: V(...farbe) } }, `uniform sampler2D dunst; uniform vec3 farbe; ${LAMPEN} varying vec3 vP; varying vec3 vK; varying float vH, vD; void main(){ vec3 p = vec3(position.x + cam.x, 0.0, position.z + cam.z); float w = texture2D(dunst, p.xz * 0.045 + t * 0.008).r; vH = iS.x; p.y = ${y.toFixed(2)} + iS.x * ${hoehe.toFixed(2)} + (w - 0.48) * 0.55 * (0.3 + iS.x); vD = length(position.xz); vP = vec3(p.xz, iS.w); vK = farbe * (0.72 + 0.40 * iS.x) + schein(p + vec3(0.0, 0.7, 0.0)) * ${(0.5 * hell).toFixed(2)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      `uniform float t; uniform sampler2D dunst; varying vec3 vP; varying vec3 vK; varying float vH, vD; void main(){ vec2 u = vP.xy * 0.075; vec2 w = (texture2D(dunst, u * 0.5 + t * 0.004).rg - vec2(0.48, 0.40)) * 0.35; float a = texture2D(dunst, u + w + vec2(t * 0.013, t * 0.006)).r, b = texture2D(dunst, u * 2.6 + w * 1.7 - vec2(t * 0.017, t * 0.004)).g, c = ${this.leicht ? '0.42' : 'texture2D(dunst, u * 6.0 + w * 2.0 + t * 0.02).b'}; float n = a * 0.62 + b * 0.36 + c * 0.14; float al = smoothstep(0.30 + vH * 0.30, 0.62 + vH * 0.34, n) * ${dichte.toFixed(2)} * (1.0 - 0.45 * vH) * smoothstep(${R.toFixed(1)}, ${(R * 0.55).toFixed(1)}, vD); if (al < 0.004) discard; gl_FragColor = vec4(vK * (0.78 + 0.42 * b + 0.16 * c), al); }`, 4);
    return this;
  }

  // ---- Laub: Ahorn, Eiche und Birke trudeln herab, legen sich hin und verwehen
  laub({ n = 640, B = 20 } = {}) {
    const N = 20, formen = [(a) => { const l = Math.abs(Math.cos(a * 2.5)); return 0.42 + 0.58 * Math.pow(l, 1.4) * (0.75 + 0.25 * Math.cos(a)); }, (a) => 0.62 * (0.80 + 0.20 * Math.cos(a * 7)) * (0.72 + 0.28 * Math.abs(Math.cos(a))), (a) => 0.52 * (0.62 + 0.38 * Math.abs(Math.cos(a))) * (0.94 + 0.06 * Math.cos(a * 17)) + 0.20 * Math.pow(Math.max(0, Math.cos(a)), 12)], P = [0, 0, 0], F = [0, 0, 0, 0], I = [];
    for (let i = 0; i < N; i++) { const a = i / N * 6.28319, c = Math.sin(a), s = Math.cos(a), r = formen.map(f => f(a)); P.push(c * r[0], s * r[0], 0); F.push(c * r[1], s * r[1], c * r[2], s * r[2]); I.push(0, i + 1, (i + 1) % N + 1); } const o = P.length / 3; for (const [x, y] of [[-0.022, -0.4], [0.022, -0.4], [0.014, -1.05], [-0.014, -1.05]]) { P.push(x, y, 0); F.push(x, y, x, y); } I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('formen', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I);
    const m = this.netz(saat(g, this.zahl(n), 17), {}, `attribute vec4 formen; uniform vec3 sonne; ${LAMPEN} varying vec3 vC; varying vec3 vQ; varying float vL;
      void main(){ float z = t * (0.052 + 0.020 * iS.w) + iS.z, k = floor(z), f = fract(z); vec2 h = hh2(iS.xy * 13.0 + k * 0.173); float fl = min(f / 0.72, 1.0); vec2 p = kasten(h, ${B.toFixed(1)}) + vec2(1.9, 0.8) * (fl - 1.0) * 2.2; float ph = t * (1.5 + iS.w) + iS.x * 30.0, luft = 1.0 - smoothstep(0.93, 1.0, fl); p += vec2(sin(ph), cos(ph * 0.83)) * 0.42 * luft; float g = boden(p), y = g + 0.018 + (1.0 - fl) * (7.5 + 3.0 * iS.w) + abs(cos(ph)) * 0.10 * luft; if (g > cam.y + 9.0) WEG
        float s = hh(iS.x * 7.0 + k), typ = floor(iS.y * 3.0); vec2 b = typ < 0.5 ? position.xy : typ < 1.5 ? formen.xy : formen.zw; vec3 q = vec3(b.x, 0.0, b.y); q.y = abs(b.x) * (0.30 + 0.25 * iS.w) + b.y * b.y * 0.22 * (iS.z - 0.3); vec3 a = vec3(sin(ph) * 1.15, ph * 0.35, cos(ph * 0.83) * 0.95) * luft + vec3(ph * 0.55 * luft, s * 6.28, 0.0) + (1.0 - luft) * vec3(0.12 * sin(iS.x * 50.0), 0.0, 0.12 * cos(iS.y * 50.0));
        mat3 R = dreh(a); float G = (0.074 + 0.050 * iS.w) * smoothstep(0.0, 0.05, f) * smoothstep(1.0, 0.94, f); vec3 o = vec3(p.x, y, p.y) + R * q * G; vec3 n = normalize(R * vec3(-sign(b.x) * 0.45, 1.0, 0.0)); float l = dot(n, sonne); vL = 0.52 + 0.55 * max(l, 0.0) + 0.42 * max(-l, 0.0);
        vC = s < 0.30 ? vec3(0.86, 0.30, 0.09) : s < 0.55 ? vec3(0.95, 0.62, 0.14) : s < 0.75 ? vec3(0.66, 0.15, 0.08) : s < 0.9 ? vec3(0.88, 0.76, 0.24) : vec3(0.50, 0.29, 0.12); vC += schein(o) * 0.35; vQ = vec3(b, typ); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); if (length(o - cameraPosition) > ${(B * 0.72).toFixed(1)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      `varying vec3 vC; varying vec3 vQ; varying float vL; void main(){ float r = length(vQ.xy), mi = smoothstep(0.035, 0.0, abs(vQ.x)), a = atan(vQ.x, vQ.y), ad = smoothstep(0.14, 0.0, abs(fract((vQ.y - abs(vQ.x) * 0.9) * 5.0) - 0.5) * 0.9) * 0.6; if (vQ.z < 0.5) ad = smoothstep(0.10, 0.0, abs(fract(a * 2.5 / 3.14159 + 0.5) - 0.5)); vec3 c = vC * (0.80 + 0.45 * r) * (1.0 - 0.30 * smoothstep(0.55, 0.95, r)) + vec3(0.20, 0.12, 0.03) * max(mi, ad * 0.6); gl_FragColor = vec4(c * vL, 1.0); }`, 3);
    m.material.transparent = false; m.material.depthWrite = true; return this;
  }

  // ---- Schwebteilchen: Pollen, Staub, Asche; gegen die Sonne leuchten sie auf
  staub({ n = 260, farbe = [1.0, 0.92, 0.70], groesse = 0.006, B = 18, hoehe = 7, dichte = 0.55, hell = 1.4, zug = 0.35, asche = false } = {}) {
    this.netz(saat(quad(), this.zahl(n), 41), { farbe: { value: V(...farbe) } }, `uniform vec3 sonne, farbe; ${LAMPEN} varying vec2 q; varying vec4 vC;
      void main(){ vec3 p; p.xz = kasten(iS.xy + wind * ${zug.toFixed(2)} * (0.5 + iS.w) / ${B.toFixed(1)}, ${B.toFixed(1)}); float z = fract(iS.z ${asche ? '- t * 0.045 * (0.6 + iS.w)' : '+ sin(t * 0.05 + iS.x * 20.0) * 0.08'}); p.y = cam.y - 2.2 + z * ${hoehe.toFixed(1)}; p += vec3(sin(t * 0.45 + iS.x * 50.0), sin(t * 0.36 + iS.y * 50.0) * 0.6, cos(t * 0.40 + iS.z * 50.0)) * 0.35; vec3 e = p - cameraPosition; float d = length(e); if (d < 0.2) WEG
        vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), e)), u = normalize(cross(e, s)); float g = ${groesse.toFixed(4)} * (0.5 + iS.w * iS.w * 1.4), G = max(g, halb(d) * 1.5); ${asche ? 'float an = t * (1.0 + iS.w) + iS.x * 20.0; vec2 c = vec2(position.x * cos(an) - position.y * sin(an), position.x * sin(an) + position.y * cos(an)) * vec2(1.0, 0.35 + 0.5 * abs(sin(an * 1.7)));' : 'vec2 c = position.xy;'}
        q = position.xy; float gegen = pow(max(dot(e / d, sonne), 0.0), 5.0); vC = vec4(farbe * (0.75 + ${hell.toFixed(2)} * gegen) + schein(p) * 0.8, ${dichte.toFixed(2)} * min(1.0, g / G * 1.5) * smoothstep(0.2, 0.7, d) * smoothstep(${(B * 0.5).toFixed(1)}, ${(B * 0.36).toFixed(1)}, d) * (0.55 + 0.45 * sin(t * 1.1 + iS.x * 70.0)) * smoothstep(0.0, 0.1, z) * smoothstep(1.0, 0.85, z)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + (s * c.x + u * c.y) * G, 1.0); }`,
      `varying vec2 q; varying vec4 vC; void main(){ float r = dot(q, q); gl_FragColor = vec4(vC.rgb, ${asche ? 'smoothstep(1.0, 0.55, max(abs(q.x), abs(q.y)))' : 'exp(-r * 3.0) * smoothstep(1.0, 0.6, r)'} * vC.a); }`, 6);
    return this;
  }

  // ---- Pusteblumen: Schirmchen segeln im Wind
  schirmchen({ n = 44, B = 18 } = {}) {
    this.netz(saat(quad(), this.zahl(n), 43), {}, `uniform vec3 sonne; varying vec2 q; varying vec4 vC;
      void main(){ vec3 p; p.xz = kasten(iS.xy + wind * (0.55 + 0.4 * iS.w) / ${B.toFixed(1)}, ${B.toFixed(1)}); float b = boden(p.xz); p.y = b + 0.5 + 2.8 * fract(iS.z + 0.0) + 0.45 * sin(t * 0.42 + iS.x * 30.0) + 0.15 * sin(t * 1.3 + iS.y * 30.0); vec3 e = p - cameraPosition; float d = length(e); if (d < 0.25) WEG vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), e)), u = normalize(cross(e, s)); float a = 0.35 * sin(t * 0.9 + iS.x * 40.0) + 0.20; vec2 c = vec2(position.x * cos(a) - position.y * sin(a), position.x * sin(a) + position.y * cos(a)); float g = 0.028 + 0.012 * iS.w;
        q = position.xy; float gegen = pow(max(dot(e / d, sonne), 0.0), 4.0); vC = vec4(vec3(0.95, 0.94, 0.90) * (0.88 + 0.8 * gegen), smoothstep(0.25, 0.6, d) * smoothstep(${(B * 0.5).toFixed(1)}, ${(B * 0.3).toFixed(1)}, d)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + (s * c.x + u * c.y) * g, 1.0); }`,
      `varying vec2 q; varying vec4 vC; void main(){ float w = fwidth(q.x) + 1e-4; vec2 o = q - vec2(0.0, 0.05); float a = atan(o.x, o.y), r = length(o * vec2(1.0, 1.25)); float st = abs(fract(a * 3.2) - 0.5) / 3.2 * r; float f = smoothstep(0.018 + w, 0.0, 0.156 * r - st) * 0.0 + smoothstep(0.020 + w * 0.8, 0.0, abs(fract(a * 3.2 + 0.5) - 0.5) / 3.2 * r) * step(abs(a), 1.65) * smoothstep(0.95, 0.80, r); float fl = exp(-pow((r - 0.88) * 9.0, 2.0)) * step(abs(a), 1.7) * 0.42; float sti = smoothstep(0.012 + w, 0.0, abs(q.x)) * step(q.y, 0.05) * step(-0.78, q.y); vec2 k = (q - vec2(0.0, -0.84)) * vec2(2.6, 1.0); float ke = smoothstep(0.16, 0.10, length(k)); float al = max(max(f * 0.8, fl), max(sti * 0.7, ke)); if (al * vC.a < 0.01) discard; gl_FragColor = vec4(mix(vC.rgb, vec3(0.42, 0.28, 0.14), ke), al * vC.a); }`, 6);
    return this;
  }

  // ---- Glühwürmchen: schweben auf eigenen Bahnen und blinken in ihrem Takt
  gluehwuermchen({ n = 80, B = 30, farbe = [0.78, 1.0, 0.32] } = {}) {
    this.netz(saat(quad(), this.zahl(n), 47), { farbe: { value: V(...farbe) } }, `uniform vec3 farbe; varying vec2 q; varying vec4 vC;
      void main(){ vec3 p; p.xz = kasten(iS.xy, ${B.toFixed(1)}); float w = 0.35 + 0.4 * iS.w; p.xz += vec2(sin(t * w + iS.x * 40.0) + 0.5 * sin(t * w * 2.3 + iS.y * 20.0), cos(t * w * 0.8 + iS.y * 40.0) + 0.5 * sin(t * w * 1.9 + iS.x * 20.0)) * 1.1; float b = boden(p.xz); if (b > cam.y + 3.0) WEG p.y = b + 0.35 + 1.9 * iS.z * iS.z + 0.30 * sin(t * w * 1.4 + iS.z * 40.0); vec3 e = p - cameraPosition; float d = length(e); if (d < 0.3) WEG
        vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), e)), u = normalize(cross(e, s)); float takt = t * (0.55 + 0.5 * iS.w) + iS.x * 9.0, l = pow(0.5 + 0.5 * sin(takt * 2.2), 5.0) * (0.75 + 0.25 * sin(t * 17.0 + iS.y * 90.0)) + 0.06; q = position.xy; vC = vec4(mix(farbe, vec3(1.0, 0.80, 0.30), step(0.72, iS.y)) * l, smoothstep(${(B * 0.5).toFixed(1)}, ${(B * 0.38).toFixed(1)}, d) * smoothstep(0.3, 0.9, d)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + (s * position.x + u * position.y) * (0.16 + d * 0.004), 1.0); }`,
      'varying vec2 q; varying vec4 vC; void main(){ float r = length(q); gl_FragColor = vec4((vC.rgb * (exp(-r * 5.5) * 0.65 + exp(-r * r * 240.0) * 1.6) + vec3(0.6) * exp(-r * r * 420.0) * vC.g) * smoothstep(1.0, 0.6, r) * vC.a, 1.0); }', 6, THREE.AdditiveBlending);
    return this;
  }

  // ---- Glut: Funken steigen in Wirbeln auf, flackern und verglühen von Gelb über Rot zu Schwarz
  glut({ n = 190, B = 26, hoehe = 11, tempo = 1.0, farbe = [1.0, 0.55, 0.16] } = {}) {
    this.netz(saat(quad(), this.zahl(n), 53), { farbe: { value: V(...farbe) } }, `uniform vec3 farbe; varying vec2 q; varying vec4 vC; vec3 bahn(vec2 m, float z, float tt){ float a = tt * 1.6 + iS.x * 40.0 + z * 9.0; return vec3(m.x + cos(a) * (0.15 + 0.5 * z) + sin(tt * 0.6 + iS.y * 20.0) * 0.7, cam.y - 2.2 + z * ${hoehe.toFixed(1)}, m.y + sin(a) * (0.15 + 0.5 * z) + cos(tt * 0.5 + iS.x * 20.0) * 0.7); }
      void main(){ float v = ${tempo.toFixed(2)} * (0.055 + 0.075 * iS.w), z0 = iS.z + t * v, k = floor(z0), z = fract(z0); vec2 m = kasten(hh2(iS.xy * 23.0 + k * 0.29) + wind * 0.2 / ${B.toFixed(1)}, ${B.toFixed(1)}); vec3 p = bahn(m, z, t), p2 = bahn(m, z + v * 0.05, t + 0.05), r = p2 - p; vec3 e = p - cameraPosition; float d = length(e); if (d < 0.3) WEG vec3 s = normalize(cross(r, e)), u = normalize(r); float g = 0.006 + 0.010 * iS.w * iS.w, G = max(g, halb(d) * 1.6); float L = G * 1.6 + min(length(r) * 0.55, 0.09);
        q = position.xy; float fl = 0.55 + 0.45 * sin(t * (9.0 + 9.0 * iS.w) + iS.x * 80.0) * sin(t * 5.3 + iS.y * 50.0); vec3 c = mix(vec3(1.0, 0.88, 0.55), farbe, smoothstep(0.0, 0.35, z)); c = mix(c, vec3(0.62, 0.06, 0.02), smoothstep(0.45, 0.95, z)); vC = vec4(c * fl * 1.5, smoothstep(0.0, 0.05, z) * smoothstep(1.0, 0.65, z) * min(1.0, g / G * 1.4) * smoothstep(${(B * 0.5).toFixed(1)}, ${(B * 0.36).toFixed(1)}, d) * smoothstep(0.3, 1.0, d)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + s * position.x * G * 2.4 + u * position.y * (L + G * 1.4), 1.0); }`,
      'varying vec2 q; varying vec4 vC; void main(){ float r = dot(q, q); gl_FragColor = vec4((vC.rgb * exp(-r * 4.0) + vec3(1.0, 0.8, 0.5) * exp(-r * 26.0) * vC.r * 0.7) * smoothstep(1.0, 0.7, r) * vC.a, 1.0); }', 6, THREE.AdditiveBlending);
    return this;
  }

  // ---- Staubteufel: wandernde Windhosen aus Schlieren
  staubteufel({ n = 2, farbe = [0.86, 0.68, 0.46], hoehe = 9, feld = 60, dichte = 0.75 } = {}) {
    const g = new THREE.InstancedBufferGeometry(), c = new THREE.CylinderGeometry(1, 1, 1, this.leicht ? 20 : 36, this.leicht ? 8 : 16, true).translate(0, 0.5, 0); g.index = c.index; g.setAttribute('position', c.attributes.position); g.setAttribute('uv', c.attributes.uv); const s = saat(g, n * 2, 61), A = s.attributes.iS.array; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) A[(i * 2 + 1) * 4 + k] = A[i * 8 + k]; for (let i = 0; i < n * 2; i++) A[i * 4 + 3] = i % 2;
    this.netz(s, { farbe: { value: V(...farbe) } }, `uniform vec3 farbe; varying vec3 q; varying vec4 vC;
      void main(){ vec2 a = (iS.xy - 0.5) * ${feld.toFixed(1)} + vec2(sin(t * 0.043 + iS.x * 30.0), cos(t * 0.037 + iS.y * 30.0)) * 22.0 + vec2(sin(t * 0.13 + iS.z * 20.0), cos(t * 0.11)) * 5.0; float b = boden(a); if (dachM.w < 0.5 || max(abs(a.x - dachM.x), abs(a.y - dachM.y)) * dachM.z > 0.49) b = cam.y - 1.7; float h = position.y, H = ${hoehe.toFixed(1)} * (0.75 + 0.5 * iS.z), R = (0.35 + 1.9 * pow(h, 1.6) + 0.55 * exp(-h * 14.0)) * (iS.w > 0.5 ? 0.55 : 1.0); vec2 bi = vec2(sin(t * 0.9 + h * 3.0 + iS.x * 9.0), cos(t * 0.7 + h * 2.6)) * h * 0.9;
        vec3 o = vec3(a.x + bi.x + position.x * R, b + h * H, a.y + bi.y + position.z * R); float d = length(vec3(a.x, o.y, a.y) - cameraPosition); q = vec3(uv, iS.w); vC = vec4(farbe, ${dichte.toFixed(2)} * smoothstep(1.5, 5.0, d) * smoothstep(60.0, 42.0, d) * (0.55 + 0.45 * sin(t * 0.07 + iS.x * 40.0))); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      `uniform float t; uniform sampler2D dunst; varying vec3 q; varying vec4 vC; void main(){ float sp = q.z > 0.5 ? 1.5 : 1.0; vec2 u = vec2(q.x * 2.0 + q.y * 1.1 - t * 0.55 * sp, q.y * 1.3 - t * 0.18 * sp); float a = texture2D(dunst, u).g, b = texture2D(dunst, u * vec2(2.0, 1.7) + 0.3).b; float al = smoothstep(0.34, 0.88, a * 0.72 + b * 0.42) * smoothstep(0.0, 0.05, q.y) * smoothstep(1.0, 0.45, q.y) * vC.a; if (al < 0.005) discard; gl_FragColor = vec4(vC.rgb * (0.78 + 0.45 * a), al); }`, 6);
    return this;
  }

  // ---- Irrlichter: kleine kalte Flammen auf ruhigen Kreisen, von Funken umschwirrt, mit Schein auf dem Boden. orte: [{ x, y (Boden), z, ph, rad }]
  irrlichter(orte, { farbe = [0.30, 0.72, 1.0], groesse = 1 } = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]); const A = new Float32Array(orte.length * 4), B = new Float32Array(orte.length); orte.forEach((o, i) => { A.set([o.x, o.y, o.z, o.ph], i * 4); B[i] = o.rad; }); g.setAttribute('iS', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(B, 1)); g.instanceCount = orte.length;
    this.netz(g, { farbe: { value: V(...farbe) } }, `attribute float iR; varying vec3 q; varying vec2 vD; varying float vA, vS; vec3 bahn(float tt){ float a = tt * 0.25 + iS.w; return vec3(iS.x + cos(a) * iR, iS.y + 1.25 + sin(tt * 0.8 + iS.w) * 0.45, iS.z + sin(a * 1.3) * iR); }
      void main(){ vec3 p = bahn(t), v = bahn(t + 0.3) - p, e = p - cameraPosition; float d = length(e); vec3 s = normalize(vec3(-e.z, 0.0, e.x)); vS = iS.w * 7.0; q = position; vD = vec2(dot(v, s), 0.0) * 2.2; vA = smoothstep(75.0, 45.0, d) * smoothstep(0.5, 1.6, d); vec3 o;
        if (position.z > 0.5) o = vec3(p.x, iS.y + 0.10, p.z) + vec3(position.x, 0.0, position.y) * 1.9; else o = p + (s * position.x + vec3(0.0, 1.0, 0.0) * (position.y + 0.25)) * ${(0.62 * groesse).toFixed(2)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      `uniform float t; uniform vec3 farbe; varying vec3 q; varying vec2 vD; varying float vA, vS; void main(){ vec3 c; float puls = 0.85 + 0.15 * sin(t * 2.3 + vS); if (q.z > 0.5) { float r = length(q.xy); c = farbe * exp(-r * r * 4.5) * 0.24 * smoothstep(1.0, 0.7, r); }
        else { vec2 p = q.xy; float h = clamp((p.y + 0.45) / 1.35, 0.0, 1.0); p.x += (sin(p.y * 7.0 - t * 6.0 + vS) * 0.07 + vD.x) * h * h; float w = 0.24 * sqrt(max(1.0 - h, 0.0)) * (0.55 + 0.75 * smoothstep(0.0, 0.22, h)); float f = smoothstep(w, w * 0.15, abs(p.x)) * smoothstep(-0.50, -0.30, p.y) * smoothstep(0.92, 0.35, p.y), kern = exp(-dot(p - vec2(0.0, -0.20), (p - vec2(0.0, -0.20)) * vec2(1.0, 0.65)) * 60.0), hof = exp(-length(q.xy - vec2(0.0, -0.12)) * 4.2) * 0.55; c = farbe * (f * 0.95 + hof) + vec3(0.85, 0.96, 1.0) * kern * 1.2 + mix(farbe, vec3(1.0), 0.4) * f * f * 0.35;
          for (int i = 0; i < 6; i++) { float n = float(i), a = t * (0.9 + 0.23 * n) + n * 2.1 + vS, z = sin(a * 0.7 + n); vec2 k = vec2(cos(a) * (0.36 + 0.07 * n), -0.08 + sin(a * 0.8 + n) * 0.34) - q.xy; c += mix(farbe, vec3(1.0), 0.5) * exp(-dot(k, k) * 1500.0) * (0.6 + 0.4 * z); } c *= smoothstep(1.0, 0.75, max(abs(q.x), abs(q.y))); }
        gl_FragColor = vec4(c * vA * puls, 1.0); }`, 6, THREE.AdditiveBlending);
    return this;
  }

  // ---- Brand: Flammenzungen und eine Rauchsäule, z. B. an Bäumen, die der Blitz getroffen hat. orte: [{ x, y, z, h, r }]
  brand(orte, { zungen = 34 } = {}) {
    const n = this.leicht ? 18 : zungen, g = saat(gitter(2, 6), n * orte.length, 71), O = new Float32Array(n * orte.length * 4); for (let i = 0; i < O.length / 4; i++) { const o = orte[i / n | 0]; O.set([o.x, o.y, o.z, o.h], i * 4); } g.setAttribute('iO', new THREE.InstancedBufferAttribute(O, 4));
    this.netz(g, {}, `attribute vec4 iO; varying vec3 q; varying float vZ, vA; void main(){ float v = 0.55 + 0.45 * iS.w, z0 = t * v + iS.z * 3.0, f = fract(z0); vec2 a = vec2(iS.x * 6.283, sqrt(iS.y)); float h = iS.z * iO.w, R = mix(0.30, 0.95, h / iO.w) * a.y; vec3 m = iO.xyz + vec3(cos(a.x) * R, h + f * 0.55, sin(a.x) * R), e = m - cameraPosition; float d = length(e); if (d > 90.0) WEG vec3 s = normalize(vec3(-e.z, 0.0, e.x)); float H = (0.9 + 1.1 * iS.w) * (0.35 + 0.65 * sin(f * 3.1416)), y = position.y * 0.5 + 0.5, W = 0.30 * (0.7 + 0.6 * iS.w); vec3 o = m + s * (position.x * W + (sin(y * 5.0 - t * 7.0 + iS.x * 30.0) * 0.16) * y) + vec3(0.12 * y * y, y * H, 0.05 * y * y); q = vec3(position.x, y, iS.x * 9.0); vZ = f; vA = smoothstep(90.0, 70.0, d) * smoothstep(0.0, 0.15, f) * smoothstep(1.0, 0.6, f); gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.0); }`,
      'uniform float t; uniform sampler2D dunst; varying vec3 q; varying float vZ, vA; void main(){ float n = texture2D(dunst, vec2(q.x * 0.10 + q.z, q.y * 0.24 - t * 0.62)).g, m = texture2D(dunst, vec2(q.x * 0.22 - q.z, q.y * 0.42 - t * 0.95)).b, y = q.y; float w = 1.0 - abs(q.x) - y * y * 0.75, k = w * 1.25 + (n * 0.7 + m * 0.4 - 0.52) * 1.5; float a = smoothstep(0.10, 0.42, k) * smoothstep(0.0, 0.10, y); vec3 c = mix(vec3(0.75, 0.09, 0.015), vec3(1.0, 0.42, 0.06), smoothstep(0.15, 0.55, k)); c = mix(c, vec3(1.0, 0.86, 0.42), smoothstep(0.55, 1.05, k * (1.15 - y * 0.5))); gl_FragColor = vec4(c * 1.25 * a * vA * 0.8, a * vA * 0.35); }', 6, THREE.NormalBlending).material.premultipliedAlpha = true;
    const nr = this.leicht ? 12 : 22, k = saat(quad(), nr * orte.length, 73), P = new Float32Array(nr * orte.length * 4); for (let i = 0; i < P.length / 4; i++) { const o = orte[i / nr | 0]; P.set([o.x, o.y + o.h, o.z, (i % nr) / nr], i * 4); } k.setAttribute('iO', new THREE.InstancedBufferAttribute(P, 4));
    this.netz(k, {}, `attribute vec4 iO; uniform vec2 windV; uniform float blitz; varying vec2 q; varying vec4 vC; varying float vS; void main(){ float f = fract(t * 0.075 + iO.w); vec3 m = iO.xyz + vec3(windV.x * f * f * 6.0 + sin(t * 0.7 + iS.x * 20.0) * f * 0.8, f * 13.0 - 0.5, windV.y * f * f * 6.0 + cos(t * 0.6 + iS.y * 20.0) * f * 0.8), e = m - cameraPosition; float d = length(e); vec3 s = normalize(vec3(-e.z, 0.0, e.x)), u = normalize(cross(e, s)); u *= sign(u.y); float a = iS.w * 6.28 + t * (iS.z - 0.5) * 0.5, G = 0.8 + f * 3.4; vec2 c = vec2(position.x * cos(a) - position.y * sin(a), position.x * sin(a) + position.y * cos(a)) * G; q = position.xy; vS = iS.x * 9.0; vC = vec4(mix(vec3(0.42, 0.16, 0.05), vec3(0.17, 0.17, 0.19), smoothstep(0.0, 0.16, f)) + blitz * 0.4, 0.62 * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.35, f) * smoothstep(110.0, 80.0, d) * smoothstep(1.5, 5.0, d)); gl_Position = projectionMatrix * modelViewMatrix * vec4(m + s * c.x + u * c.y, 1.0); }`,
      'uniform sampler2D dunst; varying vec2 q; varying vec4 vC; varying float vS; void main(){ float r = dot(q, q), a = texture2D(dunst, q * 0.11 + vS).r, b = texture2D(dunst, q * 0.26 + vS).g; float al = smoothstep(0.30, 0.78, a * 0.7 + b * 0.45 + 0.18 - r * 0.42) * smoothstep(1.0, 0.55, r) * vC.a; if (al < 0.006) discard; gl_FragColor = vec4(vC.rgb * (0.75 + 0.6 * b), al); }', 5);
    return this;
  }

  // ---- Decke aus Rauch, Sand oder Nebel: zwei Lagen wälzen sich unter der Höhlendecke; dünne Stellen lassen das Licht darüber oder den Glutschein von unten durch
  decke({ y = 30, sack = 10, R = 130, farbe = [0.30, 0.16, 0.12], hell = [0.75, 0.34, 0.14], glut = 0.6, dichte = 0.9, mass = 0.010, zug = [0.006, 0.003], innen = 0, licht = [0, 0], dreht = 0 } = {}) {
    if (!bild('decke_1_l')) return this; const g = new THREE.InstancedBufferGeometry(), b = new THREE.RingGeometry(Math.max(innen, 0.01), R, this.leicht ? 48 : 96, this.leicht ? 8 : 20).rotateX(Math.PI / 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.instanceCount = 1; g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
    this.netz(g, { farbe: { value: V(...farbe) }, hell: { value: V(...hell) }, dl: { value: bild('decke_1_l') }, dd: { value: bild('decke_1_d') } }, `uniform sampler2D dunst; varying vec3 vP; varying float vR, vD; void main(){ vec3 p = position; vR = length(p.xz) / ${R.toFixed(1)}; vec2 u = p.xz * ${mass.toFixed(4)}; float h = texture2D(dunst, u * 0.6 + t * vec2(${zug.join(',')})).r + 0.5 * texture2D(dunst, u * 1.5 - t * vec2(${zug.join(',')}) * 0.6).g; p.y = ${y.toFixed(1)} - vR * vR * ${sack.toFixed(1)} - (h - 0.6) * 6.0; vP = p; vec4 m = modelViewMatrix * vec4(p, 1.0); vD = length(m.xyz); gl_Position = projectionMatrix * m; }`,
      `uniform float t; uniform vec3 farbe, hell; uniform sampler2D dunst, dl, dd; varying vec3 vP; varying float vR, vD; vec2 zug = vec2(${zug.join(',')}); const vec3 dw = vec3(0.45, 0.33, 0.22);
      void main(){ float a = ${dreht ? `t * ${dreht.toFixed(4)} * (1.35 - vR) + (1.0 - vR) * 1.2` : '0.0'}, c = cos(a), s = sin(a); vec2 q = mat2(c, s, -s, c) * vP.xz * ${mass.toFixed(4)}; vec2 u = q + zug * t * 0.5 + (texture2D(dunst, q * 0.45 + t * 0.0011).rg - vec2(0.48, 0.40)) * 0.05;
        vec3 l = texture2D(dl, u).rgb, e = texture2D(dd, u).rgb; vec2 uw = u + (l.rg - 0.42) * 0.012; vec3 l1 = ${this.leicht ? 'l' : 'texture2D(dl, uw, 1.0).rgb'}, l2 = texture2D(dl, uw * 0.37 + 0.31 - zug * t * 0.12, 0.8).rgb, e2 = texture2D(dd, uw * 0.37 + 0.31 - zug * t * 0.12).rgb; float li = dot(l, dw), gr = texture2D(dunst, q * 0.55 + t * 0.0012).r, gr2 = ${this.leicht ? '0.43' : 'texture2D(dunst, q * 1.4 - t * 0.0016).g'};
        float x = (dot(l1, dw) - 0.42) * 3.0 + (li - 0.42) * 1.6 + (dot(l2, dw) - 0.42) * 4.2 + (e.r - 0.42) * 1.6 + (e2.r - 0.42) * 2.2 + (gr - 0.52) * 1.6 + (gr2 - 0.43) * 1.3 - 0.15, k = 0.5 + 0.5 * x / sqrt(1.0 + x * x); k = k * k * (3.0 - 2.0 * k);
        vec3 w = mix(farbe * 0.48, farbe * 1.18, k) + hell * ${glut.toFixed(2)} * (0.10 + 0.62 * pow(k, 2.2)) * (0.85 + 0.15 * sin(t * 0.6 + gr * 14.0)) * (1.0 - 0.55 * vR); ${licht[0] ? `w += hell * exp(-vR * ${licht[1].toFixed(1)}) * ${licht[0].toFixed(2)} * (0.35 + 0.9 * k);` : ''}
        gl_FragColor = vec4(w, clamp(0.45 + e.r * 0.7 + gr2 * 0.4, 0.0, 1.0) * ${dichte.toFixed(2)} * smoothstep(1.0, 0.80, vR)${innen ? ` * smoothstep(${(innen / R).toFixed(3)}, ${(innen / R * 1.6).toFixed(3)}, vR)` : ''}); }`, 3).material.side = THREE.DoubleSide;
    return this;
  }

  // ---- Sternenhöhle: Leuchtwürmer hängen wie eine Milchstraße unter der Decke, darunter ihre Fäden mit Leuchttropfen. sterne: [x, y, z, art 0..1]; faeden: [x, y, z, länge]
  leuchtwuermer(sterne, faeden) {
    const g = quad(), n = sterne.length; g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(sterne.flat()), 4)); g.instanceCount = n;
    this.netz(g, {}, `varying vec2 q; varying vec4 vC; void main(){ float h = hh(iS.x * 0.13 + iS.z * 0.71), h2 = hh(h * 7.0 + 0.3); vec3 e = iS.xyz - cameraPosition; float d = length(e); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), e)), u = normalize(cross(e, s)); float gr = 0.16 + 0.85 * pow(h2, 9.0) + 0.16 * h, G = max(gr * 1.6, halb(d) * 5.0); float w = 0.55 + 0.30 * sin(t * (0.5 + 1.6 * h) + h2 * 60.0) + 0.25 * sin(iS.x * 0.09 + iS.z * 0.07 - t * 0.55); vec3 c = h < 0.70 ? vec3(0.36, 0.82, 1.0) : h < 0.88 ? vec3(0.45, 1.0, 0.82) : h < 0.96 ? vec3(0.78, 0.70, 1.0) : vec3(1.0, 0.86, 0.58); q = position.xy; vC = vec4(c * max(w, 0.12) * (0.75 + 0.7 * iS.w), step(0.90, h2)); gl_Position = projectionMatrix * modelViewMatrix * vec4(iS.xyz + (s * position.x + u * position.y) * G, 1.0); }`,
      'varying vec2 q; varying vec4 vC; void main(){ float r = length(q); float k = exp(-r * r * 42.0) * 1.25 + exp(-r * 5.0) * 0.30, x = (exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.0) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.0)) * 0.55 * vC.a; gl_FragColor = vec4((vC.rgb * (k + x) + vec3(0.55) * exp(-r * r * 160.0) * vC.g) * smoothstep(1.0, 0.7, r), 1.0); }', 4, THREE.AdditiveBlending);
    if (faeden?.length) { const f = gitter(1, this.leicht ? 6 : 12); f.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(faeden.flat()), 4)); f.instanceCount = faeden.length;
      this.netz(f, {}, `varying vec3 q; varying float vL, vA; void main(){ float y = position.y * -0.5 + 0.5; vec3 m = iS.xyz, e = m - cameraPosition; float d = length(e.xz); if (d > 95.0) WEG vec3 s = normalize(vec3(-e.z, 0.0, e.x)); float h = hh(iS.x * 0.31 + iS.z), dist = length(vec3(e.x, e.y - y * iS.w, e.z)), W = max(0.030, halb(dist) * 2.2); m += vec3(sin(t * 0.5 + h * 30.0 + y * 1.5), 0.0, cos(t * 0.42 + h * 20.0 + y * 1.3)) * 0.22 * y * y; m.y -= y * iS.w; q = vec3(position.x, y * iS.w, h * 40.0); vL = y; vA = smoothstep(95.0, 60.0, d) * min(1.0, 0.045 / W + 0.25); gl_Position = projectionMatrix * modelViewMatrix * vec4(m + s * position.x * W, 1.0); }`,
        'uniform float t; varying vec3 q; varying float vL, vA; void main(){ float p = fract(q.y * 2.1 + q.z), a = 1.0 - q.x * q.x; vec2 k = vec2(q.x, (p - 0.5) * 3.2); float tr = exp(-dot(k, k) * 4.0), id = floor(q.y * 2.1 + q.z), l = 0.55 + 0.45 * sin(t * 1.4 - id * 0.8 + q.z); float la = smoothstep(0.10, 0.0, abs(fract(q.y * 0.12 - t * 0.09 + q.z) - 0.5)); gl_FragColor = vec4(vec3(0.38, 0.86, 1.0) * (exp(-q.x * q.x * 14.0) * 0.16 + tr * l * 0.75 + tr * la * 0.9) * (1.0 - 0.35 * vL) * vA, 1.0); }', 4, THREE.AdditiveBlending); }
    return this;
  }
  // Leuchtender Schimmer auf der Höhlendecke: das Bild der Milchstraße liegt als feiner Glimmer auf dem Fels. netz: Geometrie der Decke
  schimmer(geo, { bild: name = 'milch', k = 0.8, mass = 0.0042 } = {}) { const m = bild(name); if (!m) return this; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.instanceCount = 1; g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
    this.netz(g, { milch: { value: m } }, 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `uniform float t; uniform sampler2D milch, dunst; varying vec3 vP; void main(){ float r = length(vP.xz); vec3 d = normalize(vec3(vP.x, 46.0, vP.z)); vec2 u = vec2(atan(d.y, d.x) * 0.1591549 + 0.18, 0.5 - asin(clamp(d.z, -1.0, 1.0)) * 0.3183099); vec3 c = texture2D(milch, u).rgb; float w = texture2D(dunst, vP.xz * 0.006 + t * 0.0015).r; gl_FragColor = vec4((c * c * 1.7 + c * 0.35) * vec3(0.70, 0.95, 1.15) * (0.55 + 0.9 * w) * ${k.toFixed(2)} * smoothstep(150.0, 105.0, r), 1.0); }`, 2, THREE.AdditiveBlending); return this; }
  // Strahlenkranz eines Lichts (Sonnenkristall): Schein, wandernde Strahlen, ziehender Staub darin
  strahlen(x, y, z, { groesse = 46, farbe = [1.0, 0.86, 0.56], k = 1 } = {}) {
    const g = quad(); g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array([x, y, z, groesse]), 4)); g.instanceCount = 1;
    this.netz(g, { farbe: { value: V(...farbe) } }, 'varying vec2 q; void main(){ vec3 e = iS.xyz - cameraPosition; vec3 s = normalize(cross(abs(e.y) > 0.98 * length(e) ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), e)), u = normalize(cross(e, s)); q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(iS.xyz + (s * position.x + u * position.y) * iS.w, 1.0); }',
      `uniform float t; uniform vec3 farbe; uniform sampler2D dunst; varying vec2 q; void main(){ float r = length(q), a = atan(q.y, q.x) * 0.1591549; float s1 = texture2D(dunst, vec2(a * 2.0 + t * 0.0022, 0.21 + t * 0.003)).b, s2 = texture2D(dunst, vec2(a * 5.0 - t * 0.0030, 0.63 - t * 0.002)).g, st = smoothstep(0.42, 0.85, s1 * 0.7 + s2 * 0.42), n = texture2D(dunst, q * 0.6 + t * 0.004).r; float hof = exp(-r * 6.5) * 0.85 + exp(-r * 2.6) * 0.20, strahl = st * exp(-r * 2.7) * smoothstep(0.02, 0.18, r) * 0.62 * (0.6 + 0.8 * n); gl_FragColor = vec4((farbe * (hof + strahl) + vec3(1.0) * exp(-r * r * 90.0) * 0.5) * smoothstep(1.0, 0.55, r) * ${k.toFixed(2)}, 1.0); }`, 5, THREE.AdditiveBlending); return this; }

  // Lichter der Umgebung (bis zu vier Punktlichter) färben Tropfen, Flocken und Nebel
  lichter(liste, k = 0.06) { const L = this.U.lampen.value; let f = null; for (let i = 0; i < 4; i++) { const p = liste?.[i]; if (p && p.intensity > 0.05) { L[i].set(p.position.x, p.position.y, p.position.z, p.intensity * k); f ||= p.color; } else L[i].w = 0; } if (f) this.U.lampF.value.set(f.r, f.g, f.b); }
  update(dt, t, cam, { blitz = 0, boe = 0 } = {}) {
    this.U.t.value = t; this.U.cam.value.set(cam.x, cam.y, cam.z); this.U.blitz.value = blitz; this.U.dunst.value ||= bild('dunst'); const f = 1 + boe; this.U.windV.value.copy(this.windG).multiplyScalar(f); this.weg_.x += this.windG.x * f * dt; this.weg_.y += this.windG.y * f * dt;
    if (this.dachkarte) { let s = this.parent, w = s; while (s.parent) { w = s; s = s.parent; } this.dachkarte.update(dt, cam, this.r, s, w); }
  }
  // Hinter der Schwarzblende aufrufen (main.js): Die Dachkarte ist dann beim ersten Bild fertig, ihr Stoff schon übersetzt
  vorab(r, cam) { let s = this.parent, w = s; while (s.parent) { w = s; s = s.parent; } this.dachkarte.neu(); this.dachkarte.warte = 0; this.dachkarte.update(0, cam, r, s, w, true); }
  dispose() { this.dachkarte?.dispose(); }
}

// ================================================================ Blitze
// Ein Blitz sucht sich in Stufen den Weg nach unten (Leitblitz), dann schlägt der Hauptblitz durch den fertigen Kanal und flackert nach; Seitenäste bleiben dünner und verlöschen früher.
export class Blitzwerk {
  constructor(parent, leicht) {
    this.N = leicht ? 220 : 520; const g = quad(), n = this.N; g.instanceCount = 0; this.g = g; this.A = new Float32Array(n * 4); this.B = new Float32Array(n * 4); this.C = new Float32Array(n * 2); const at = (a, k) => new THREE.InstancedBufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.aA = at(this.A, 4)); g.setAttribute('iB', this.aB = at(this.B, 4)); g.setAttribute('iC', this.aC = at(this.C, 2));
    this.U = { t: { value: 9 }, k: { value: 0 }, mild: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.U,
      vertexShader: `attribute vec4 iA, iB; attribute vec2 iC; varying vec2 q; varying vec3 vC; varying float vS; void main(){ vec3 r = iB.xyz - iA.xyz, m = position.y > 0.0 ? iB.xyz : iA.xyz, e = m - cameraPosition; float d = length(e), W = max(iA.w, d * 0.0011) * 9.0; vec3 s = normalize(cross(r, e)), u = normalize(r); vec3 p = m + s * position.x * W + u * position.y * W * 0.22; q = position.xy; vC = vec3(position.y > 0.0 ? iB.w : iA.w * 0.0 + iC.x, iC.y, 0.0); vS = iA.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float t, k, mild; varying vec2 q; varying vec3 vC; varying float vS; void main(){ float weg = vC.x, ast = vC.y; float leit = step(weg, t / 0.16) * step(t, 0.20) * (0.25 + 0.75 * exp(-abs(t / 0.16 - weg) * 26.0)); float x = t - 0.18, haupt = step(0.0, x) * (exp(-x * mix(9.0, 4.0, mild)) + (1.0 - mild) * (exp(-pow((x - 0.13) * 34.0, 2.0)) * 0.85 + exp(-pow((x - 0.24) * 30.0, 2.0)) * 0.55)) * mix(1.0, exp(-x * 7.0), step(0.5, ast)); float nach = step(0.0, x) * exp(-x * 2.8) * 0.16;
        float a = abs(q.x), kern = exp(-a * a * 150.0), hof = (exp(-a * 9.0) * 0.55 + exp(-a * 3.4) * 0.16) * (1.0 - a), en = 1.0 - smoothstep(0.8, 1.0, abs(q.y)) * 0.25; vec3 c = vec3(1.0, 0.98, 1.0) * kern * 1.6 + vec3(0.52, 0.58, 1.0) * hof; gl_FragColor = vec4((c * (haupt * (ast > 0.5 ? 0.62 : 1.0) + leit * 0.45) + vec3(1.0, 0.62, 0.85) * kern * nach) * k * en, 1.0); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.visible = false; this.mesh.userData.dach = false; parent.add(this.mesh); this.zeit = 9; this.leuchten = []; this.dir = [V(0, 1, 0), V(0, 1, 0)]; this.fl = 0;
  }
  // von der Wolke (oben) zum Boden
  schlag(von, zu) {
    let n = 0; const N = this.N, seg = (a, b, w, d0, d1, ast) => { if (n >= N) return; this.A.set([a.x, a.y, a.z, w], n * 4); this.B.set([b.x, b.y, b.z, d1], n * 4); this.C.set([d0, ast], n * 2); n++; };
    const weg = (a, b, w, d0, d1, ast, rau) => { const L = a.distanceTo(b); let P = [a, b]; for (let i = 0, s = L * rau; L / (P.length - 1) > (ast ? 3.6 : 2.4) && i < 7; i++, s *= 0.53) { const Q = [P[0]]; for (let j = 1; j < P.length; j++) { const m = P[j - 1].clone().lerp(P[j], 0.38 + Math.random() * 0.24); m.x += (Math.random() - 0.5) * s; m.y += (Math.random() - 0.5) * s * 0.35; m.z += (Math.random() - 0.5) * s; Q.push(m, P[j]); } P = Q; }
      for (let j = 1; j < P.length; j++) { const f0 = (j - 1) / (P.length - 1), f1 = j / (P.length - 1); seg(P[j - 1], P[j], w * (ast ? 1 - f0 * 0.75 : 1), d0 + (d1 - d0) * f0, d0 + (d1 - d0) * f1, ast ? 1 : 0);
        if (ast < 3 && f1 > 0.12 && f1 < 0.85 && Math.random() < (ast ? 0.07 : 0.10)) { const r = P[j].clone().sub(P[j - 1]).normalize(), l = L * (0.16 + Math.random() * 0.26), z = P[j].clone().addScaledVector(r, l * 0.6); z.x += (Math.random() - 0.5) * l * 1.3; z.z += (Math.random() - 0.5) * l * 1.3; z.y -= Math.random() * l * 0.35; weg(P[j], z, w * 0.42, d0 + (d1 - d0) * f1, Math.min(1.2, d0 + (d1 - d0) * f1 + 0.35), ast + 1, 0.30); } } };
    weg(von, zu, 0.34, 0, 1, 0, 0.26); this.g.instanceCount = n; this.aA.needsUpdate = this.aB.needsUpdate = this.aC.needsUpdate = true; this.zeit = 0; this.mesh.visible = true;
  }
  // Leuchten in den Wolken ohne Einschlag
  wetterleuchten(dir) { this.leuchten.push({ dir: dir.clone().normalize(), t: 0, d: 0.5 + Math.random() * 0.6, n: 2 + Math.random() * 3 | 0 }); if (this.leuchten.length > 2) this.leuchten.shift(); }
  // liefert die Helligkeit des Blitzes 0..1 (schon gedämpft, wenn der Spieler das eingestellt hat)
  update(dt, zelt) {
    const mild = globalThis.RW_FLASH ?? 1, z = this.zeit += dt; this.U.t.value = z; this.U.k.value = 0.55 + 0.45 * mild; this.U.mild.value = mild < 1 ? 1 : 0; if (z > 2) this.mesh.visible = false;
    const x = z - 0.18, h = x < 0 ? (z < 0.18 ? 0.05 : 0) : mild < 1 ? Math.exp(-x * 4) : Math.min(1, Math.exp(-x * 9) + Math.exp(-(((x - 0.13) * 34) ** 2)) * 0.7 + Math.exp(-(((x - 0.24) * 30) ** 2)) * 0.45); this.fl = h * mild; let i = 0; zelt?.blitz(i++, this.dir[0], h * 0.62 * mild);
    for (const l of this.leuchten) l.t += dt; this.leuchten = this.leuchten.filter(l => l.t < l.d); const l = this.leuchten[0]; zelt?.blitz(1, l?.dir, l ? Math.sin(Math.PI * l.t / l.d) * (mild < 1 ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(l.t * l.n * 5.5))) * 0.62 * mild : 0); return Math.max(this.fl, l ? 0.05 * mild * Math.sin(Math.PI * l.t / l.d) : 0);
  }
}

// ================================================================ Todesnebel: eine wogende Wand aus drei Lagen, mit Zungen am Boden, Lichtkämmen und fernem Glimmen; wer hineingerät, sieht Fetzen vorüberziehen
export function todesnebel(farbe, schein, leicht) {
  const G = new THREE.Group(), D = { value: bild('dunst') }, U = { t: { value: 0 }, R: { value: 1 }, dunst: D, farbe: { value: farbe.clone() }, schein: { value: schein }, mild: { value: 1 }, drin: { value: 0 }, dl: { value: bild('decke_1_l') }, dd: { value: bild('decke_1_d') } }, N = leicht ? 96 : 200, M = leicht ? 10 : 22;
  const c = new THREE.CylinderGeometry(1, 1, 1, N, M, true).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry(); g.index = c.index; g.setAttribute('position', c.attributes.position); g.setAttribute('lage', new THREE.InstancedBufferAttribute(new Float32Array(leicht ? [1, 0] : [2, 1, 0]), 1)); g.instanceCount = leicht ? 2 : 3;
  const LAGE = `uniform float t, R; uniform sampler2D dunst; vec3 tuch(vec3 p, float m, vec2 zug, vec2 w){ vec2 q = p.xz * m; float h = p.y * m * 1.15; return texture2D(dunst, vec2(q.x, h) + zug).rgb * w.x + texture2D(dunst, vec2(q.y + 0.37, h) + zug).rgb * w.y; }`;
  const wand = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false, defines: leicht ? {} : { FEIN: 1 }, uniforms: U,
    vertexShader: `${LAGE} attribute float lage; varying vec3 vP, vN, vV; varying vec2 vW; varying float vL, vB;
      float beule(vec3 p, vec2 w){ vec3 n = tuch(p, 0.017, vec2(t * 0.006 + lage * 0.31, -t * 0.007), w), f = tuch(p, 0.045, vec2(-t * 0.010, -t * 0.012 + lage * 0.2), w); vB = (n.r - 0.48) * 6.5 + (f.g - 0.40) * 2.6; float fuss = exp(-p.y * 0.55) * (0.5 + 1.4 * f.r); return max(R + lage * 1.6 - vB * smoothstep(0.0, 3.0, p.y) * 0.9 - fuss * 1.3, 0.05); }
      void main(){ vec2 r = position.xz; vec2 w = r.yx * r.yx; w *= w; w /= w.x + w.y; float y = position.y * position.y * 0.55 + position.y * 0.45; vec3 p = vec3(r.x * R, y * 38.0, r.y * R), tg = vec3(-r.y, 0.0, r.x);
        float R1 = beule(p + tg * 1.6, w), R2 = beule(p + vec3(0.0, 1.6, 0.0), w), RR = beule(p, w); vN = cross(vec3(r.x * (R1 - RR), 0.0, r.y * (R1 - RR)) + tg * 1.6, vec3(r.x * (R2 - RR), 1.6, r.y * (R2 - RR)));
        vP = p; vW = w; vL = lage; vec4 q = modelMatrix * vec4(r.x * RR, p.y - 4.0, r.y * RR, 1.0); vV = cameraPosition - q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `${LAGE} uniform vec3 farbe, schein; uniform float mild, drin; uniform sampler2D dl, dd; varying vec3 vP, vN, vV; varying vec2 vW; varying float vL, vB; const vec3 dw = vec3(0.30, 0.45, 0.25);
      vec3 zwei(sampler2D b, vec3 p, float m, vec2 zug){ vec2 q = p.xz * m; float h = p.y * m * 1.25; return texture2D(b, vec2(q.x, h) + zug).rgb * vW.x + texture2D(b, vec2(q.y + 0.37, h) + zug).rgb * vW.y; }
      void main(){ float L = vL * 0.23, h = vP.y; vec3 a = tuch(vP, 0.011, vec2(t * 0.0045 + L, -t * 0.005), vW); vec3 p = vP + vec3(a.g - 0.40, a.r - 0.48, a.g - 0.40) * 5.0; vec2 zu = vec2(-t * 0.0065 + L, -t * 0.0080 + L * 1.7);
        vec3 l = zwei(dl, p, 0.0165, zu), e = zwei(dd, p, 0.0165, zu); float x = (dot(l, dw) - 0.42) * 5.0 + (e.r - 0.42) * 2.4 + (a.r - 0.50) * 1.6, dick = e.r;
        #ifdef FEIN
        vec2 z2 = vec2(t * 0.0100, -t * 0.0125 + L); vec3 l2 = zwei(dl, p, 0.047, z2), e2 = zwei(dd, p, 0.047, z2); x += (dot(l2, dw) - 0.42) * 2.6 + (e2.r - 0.42) * 1.2; dick = dick * 0.72 + e2.r * 0.28;
        #endif
        float k = 0.5 + 0.5 * x / sqrt(1.0 + x * x); k = k * k * (3.0 - 2.0 * k); float hoch = smoothstep(0.0, 30.0, h);
        float al = smoothstep(31.0, 5.0, h + (0.46 - dick) * 34.0 + (0.50 - a.r) * 26.0); al *= vL < 0.5 ? 1.0 : 0.62 + 0.30 * smoothstep(0.30, 0.62, dick); al *= smoothstep(0.04, 0.46, abs(dot(normalize(vN), normalize(vV))) + 0.12 * dick * step(vL, 0.5));   // Falten lösen sich an ihrem Rand auf, statt hart abzubrechen
        al *= mix(smoothstep(-0.05, 0.60, 1.7 - vV.y), 1.0, smoothstep(5.0, 14.0, length(vV.xz))) * (1.0 - 0.82 * drin * smoothstep(3.0, 18.0, length(vV)));   // nahe am Auge weich auf den Boden auslaufen; wer im Nebel steht, sieht die ferne Wand nur noch als Schemen
        
        vec3 c = mix(farbe * (0.40 + 0.14 * hoch), mix(farbe, vec3(1.0), 0.22 + 0.34 * hoch), k); c *= 0.88 + 0.20 * smoothstep(-2.5, 4.0, vB); c = mix(c, farbe * 0.70, 0.35 * exp(-h * 0.22));
        float gl = tuch(vP, 0.0060, vec2(t * 0.0080, -t * 0.0060), vW).r, z = 0.5 + 0.5 * sin(t * 0.8 + gl * 20.0); c += schein * (smoothstep(0.56, 0.78, gl) * z * z * 0.42 * (1.15 - k) + 0.10 * exp(-h * 0.35)) * mild;   // Glimmen tief in den Schwaden
        gl_FragColor = vec4(c, clamp(al, 0.0, 0.97)); }` }));
  wand.renderOrder = 900; wand.frustumCulled = false; wand.userData.dach = false; G.add(wand);
  const f = new THREE.CylinderGeometry(1, 1, 1.5, leicht ? 20 : 36, 1, true), fg = new THREE.InstancedBufferGeometry(); fg.index = f.index; fg.setAttribute('position', f.attributes.position); fg.setAttribute('uv', f.attributes.uv); fg.setAttribute('lage', new THREE.InstancedBufferAttribute(new Float32Array([2, 1, 0]), 1)); fg.instanceCount = 3; const FU = { t: U.t, dunst: D, farbe: U.farbe, schein: U.schein, an: { value: 0 } };
  const fetzen = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, fog: false, uniforms: FU, vertexShader: 'attribute float lage; varying vec2 vU; varying float vL, vH; void main(){ float r = 2.2 + lage * 3.0; vU = uv; vL = lage; vH = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * r, 1.0); }',
    fragmentShader: 'uniform float t, an; uniform vec3 farbe, schein; uniform sampler2D dunst; varying vec2 vU; varying float vL, vH; void main(){ vec2 u = vec2(vU.x * 2.0 + t * (0.030 - vL * 0.007) + vL * 0.3, vU.y * 0.55 - t * 0.012); float w = texture2D(dunst, u * 0.5).r, a = texture2D(dunst, u + w * 0.16).g, b = texture2D(dunst, u * 2.7 - vec2(t * 0.02, 0.0)).b; float al = smoothstep(0.42, 0.86, a * 0.75 + b * 0.36) * smoothstep(0.75, 0.30, abs(vH)) * an * 0.55; gl_FragColor = vec4(mix(farbe * 0.55, mix(farbe, vec3(1.0), 0.35), b) + schein * smoothstep(0.60, 0.82, w) * (0.5 + 0.5 * sin(t * 1.1 + vL * 2.0)) * 0.30, al); }' }));
  fetzen.renderOrder = 901; fetzen.frustumCulled = false; fetzen.visible = false; fetzen.userData.dach = false;
  return { wand, fetzen, stelle(x, y, z, R) { wand.position.set(x, y, z); U.R.value = R; }, update(t, cam, drin) { D.value ||= bild('dunst'); U.t.value = t; U.mild.value = globalThis.RW_FLASH ?? 1; fetzen.visible = drin > 0.02; FU.an.value = U.drin.value = drin; if (fetzen.visible) fetzen.position.copy(cam); }, weg() { for (const m of [wand, fetzen]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } } };
}
