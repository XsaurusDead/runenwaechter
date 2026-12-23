// Ebene 2 – Stimmungen: Frosttag, Polarnacht (Polarlicht), Schneesturm, Sonnenfinsternis. Himmel, Licht, Nebel,
// Schneefall und Farben für Fenster, Lampen und Runen. Nur Darstellung – Karte und Ablauf sind in allen Stimmungen gleich.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, makeNightSky } from './hubsky.js';
import { winterwolken } from './reifkrone.js';
import { Zellwerk } from './cells.js';
import { baueZelt, hatHimmel, istLeicht } from './himmel.js';
import { Wetter } from './wetter.js';
import { ZELT } from './stimmungen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// fog [Farbe, nah, fern] · hemi [Himmel, Boden, Stärke] · sun [Farbe, Stärke, Richtung] · snow [Anzahl je Qualität, Fallgeschwindigkeit, Wind, Größe, Deckkraft]
// window/lamp/rune: Leuchtfarben · glow: Stärke der Kristalle · ground: Grundton des Schnees
export const MOOD2 = {
  frosttag: { fog: [0xd4e4f2, 70, 300], hemi: [0xcfe4ff, 0xb4c4d8, 1.45], sun: [0xfff2e0, 2.3, [0.38, 0.62, 0.7]], snow: [700, 0.25, 0.25, 0.06, 0.85], sparkle: 1,
    sky: { top: [0.17, 0.44, 0.86], hor: [0.84, 0.91, 0.98], sun: [1.0, 0.96, 0.85] }, clouds: 0xffffff, window: 0x9fe4ff, lamp: 0xffc878, rune: 0x8af0ff, glow: 0.7, lights: 0.6 },
  polarnacht: { fog: [0x0c1834, 40, 210], hemi: [0x5a78b8, 0x1c2640, 0.95], sun: [0xa8c0ff, 0.75, [-0.3, 0.7, -0.6]], snow: [900, 0.3, 0.2, 0.06, 0.7], sparkle: 0.4, night: true, aurora: true,
    window: 0xffc070, lamp: 0xffb060, rune: 0x7affd8, glow: 1.6, lights: 1.0 },
  schneesturm: { fog: [0xb4c0cc, 6, 72], hemi: [0xc2ccd8, 0x96a0ae, 1.25], sun: [0xdde6f0, 0.75, [0.2, 0.8, 0.5]], snow: [2600, 1.0, 3.2, 0.055, 0.85], sparkle: 0, storm: true,
    sky: { top: [0.55, 0.6, 0.67], hor: [0.72, 0.76, 0.81], sun: [0.8, 0.82, 0.85] }, window: 0xffc070, lamp: 0xffb060, rune: 0x8af0ff, glow: 1.0, lights: 0.9 },
  finsternis: { fog: [0x1c1634, 45, 230], hemi: [0x6a5aa8, 0x1a1a2e, 0.85], sun: [0xc8b0ff, 0.55, [0.22, 0.82, 0.52]], snow: [500, 0.18, 0.15, 0.06, 0.55], sparkle: 0.6, eclipse: true,
    window: 0xd090ff, lamp: 0xffb070, rune: 0xd08aff, glow: 1.8, lights: 1.0 },
};
export const moodOf2 = (L) => MOOD2[L.variant] || MOOD2.frosttag;

// ---------------------------------------------------------------- Himmel (Tag und Sturm: Verlauf, Sonne; Finsternis: schwarze Sonne mit Korona und Sternen)
function daySky(M) {
  const s = M.sky, sd = V(...M.sun[2]).normalize();
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, sd: { value: sd } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 sd; varying vec3 vP; ${NOISE}
      void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0), s = max(dot(d, sd), 0.0);
        vec3 col = mix(vec3(${s.hor.join(',')}), vec3(${s.top.join(',')}), pow(h, 0.5));
        col += vec3(${s.sun.join(',')}) * (pow(s, 900.0) * 3.0 + pow(s, 14.0) * 0.25 + pow(s, 3.0) * 0.06);
        ${M.storm ? 'vec2 q = d.xz / max(d.y + 0.1, 0.05); float c = fbm(vec3(q * 1.2 + vec2(t * 0.09, t * 0.05), t * 0.03)); col = mix(col, vec3(0.86, 0.88, 0.92), smoothstep(0.35, 0.75, c) * 0.6);' : ''}
        gl_FragColor = vec4(col, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), mat); m.renderOrder = -10;
  return { mesh: m, update(t) { mat.uniforms.t.value = t; } };
}
function eclipseSky(M) {
  const sd = V(...M.sun[2]).normalize();
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, sd: { value: sd } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 sd; varying vec3 vP; ${NOISE}
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0), c = dot(d, sd);
        vec3 col = mix(vec3(0.24, 0.13, 0.3), vec3(0.03, 0.03, 0.1), pow(h, 0.45));
        col += vec3(0.5, 0.22, 0.25) * pow(1.0 - h, 6.0) * 0.6;   // glühender Horizont rundum (360°-Dämmerung)
        // Sterne
        vec3 g = floor(d * 260.0); float st = step(0.9965, hash(g)) * (0.6 + 0.4 * sin(t * 2.0 + hash(g + 1.0) * 40.0)); col += vec3(0.9, 0.85, 1.0) * st * smoothstep(0.05, 0.3, h);
        // Korona: Ring und Strahlen um die schwarze Sonne
        float a = acos(clamp(c, -1.0, 1.0)), R = 0.07;
        float ray = fbm(normalize(cross(d, sd)) * 6.0 + vec3(0.0, 0.0, t * 0.05));
        float cor = smoothstep(R + 0.09 + ray * 0.05, R, a) * step(R * 0.96, a);
        col += vec3(0.95, 0.85, 1.0) * cor * 1.4 + vec3(0.6, 0.4, 1.0) * smoothstep(R + 0.35, R, a) * 0.25;
        col = mix(col, vec3(0.0), smoothstep(R, R * 0.96, a));   // Mondscheibe
        col += vec3(1.0, 0.95, 0.85) * smoothstep(0.004, 0.0, abs(a - R * 0.98)) * 0.9 * step(0.0, sin(atan(d.x - sd.x, d.y - sd.y) * 3.0 + 1.0));  // Perlschnur am Rand
        gl_FragColor = vec4(col, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), mat); m.renderOrder = -10;
  return { mesh: m, update(t) { mat.uniforms.t.value = t; } };
}
// Polarlicht: fünf lange Vorhänge hoch über den Bergen, je zwei Schichten (scharfer Saum mit Lichtstrahlen, weicher Schleier
// dahinter). Alles im Shader: Faltenwurf, der langsam am Band entlangwandert, senkrechte Strahlen, die flackern und driften,
// Helligkeitswellen, die durch den Vorhang laufen, ein heller grüner Unterrand, oben ins Violett verglühend. Additiv, ohne Nebel;
// das Bloom des Spiels lässt es leuchten. Die Vorhänge folgen dem Spieler (gehören zum Himmel).
function aurora(Q = 1) {
  const group = new THREE.Group(), T = { value: 0 };
  const vert = `uniform float t; uniform float layer; attribute vec4 rib; varying vec2 vU; varying float vSeed; varying float vFold; ${NOISE}
    void main(){ vU = uv; vSeed = rib.w; vec3 p = position; float u = uv.x, v = uv.y, sd = rib.w * 17.0;
      // Faltenwurf: große, langsam wandernde Schleifen und kleinere, schnellere Wellen quer zum Band (in Richtung zur Mitte)
      float f = (sn(vec3(u * 5.0 - t * 0.035, sd, 0.0)) - 0.5) * 2.0 * 34.0 + (sn(vec3(u * 17.0 + t * 0.09, sd + 3.0, 1.0)) - 0.5) * 2.0 * 9.0 + sin(u * 61.0 - t * 0.5 + sd) * 1.6;
      f *= 0.6 + 0.4 * v; vFold = f;
      p.xz += rib.xy * (f + layer * 10.0);
      // Unterkante wogt, oben verwehen die Strahlen
      p.y += (sn(vec3(u * 9.0 + t * 0.05, sd, 2.0)) - 0.5) * 16.0 * (1.0 - v * 0.5) + v * v * rib.z * (0.15 + 0.1 * sin(t * 0.07 + sd));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
  const frag = `uniform float t; uniform float layer; uniform float k; varying vec2 vU; varying float vSeed; varying float vFold; ${NOISE}
    void main(){ float u = vU.x, v = vU.y, sd = vSeed * 17.0;
      // Senkrechte Strahlen: feine, scharfe Streifen, die am Band entlang driften und flackern
      float r1 = sn(vec3(u * 420.0 + vFold * 0.25 - t * 0.6, sd, t * 0.35)), r2 = sn(vec3(u * 150.0 + t * 0.21, sd + 5.0, t * 0.12));
      float rays = mix(1.0, pow(r1, 2.2) * 1.6 + pow(r2, 3.0) * 0.9, 1.0 - layer);
      // Helligkeitswellen, die durch den Vorhang laufen, und langsames Atmen des ganzen Bandes
      float wave = 0.35 + 0.65 * pow(sn(vec3(u * 3.2 - t * 0.11, sd + 9.0, t * 0.05)), 1.5);
      float puls = 0.75 + 0.25 * sin(t * 0.33 + sd) * sin(t * 0.21 + sd * 1.7);
      // Senkrechter Verlauf: scharfer, heller Saum unten, darüber Grün, das nach oben dünn und violett verglüht
      float hem = smoothstep(0.0, 0.035, v) * exp(-v * 5.5), body = smoothstep(0.0, 0.08, v) * smoothstep(1.0, 0.35, v), top = smoothstep(0.35, 0.75, v) * smoothstep(1.0, 0.8, v);
      vec3 col = vec3(0.35, 1.0, 0.6) * (hem * 2.6 + body * 0.75) + vec3(0.1, 0.75, 0.85) * smoothstep(0.15, 0.5, v) * body * 0.35 + vec3(0.75, 0.25, 0.95) * top * 0.55;
      float ends = smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u);
      float a = ends * wave * puls * rays * k * (layer > 0.5 ? 0.32 : 0.62);
      gl_FragColor = vec4(col * a, 1.0); }`;
  const mk = (layer) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { t: T, layer: { value: layer }, k: { value: 1 } }, vertexShader: vert, fragmentShader: frag });
  const sharp = mk(0), soft = mk(1);
  const N = Q >= 1 ? 260 : 170, M = 12, alle = [];
  // Bänder: Winkel, Länge (rad), Abstand, Höhe der Unterkante, Höhe des Vorhangs, Kurvigkeit
  for (const [a0, len, R, y0, h, curl, seed] of [[-2.6, 1.9, 330, 135, 120, 0.12, 0.13], [-1.2, 1.5, 300, 150, 150, 0.18, 0.41], [0.2, 2.1, 350, 128, 115, 0.1, 0.67], [1.7, 1.4, 310, 145, 135, 0.16, 0.29], [2.9, 1.2, 340, 160, 100, 0.2, 0.83]]) {
    const pos = [], uv = [], rib = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + u * len + Math.sin(u * 5.3 + seed * 9) * curl, rr = R + Math.sin(u * 3.1 + seed * 5) * 30, x = Math.cos(a) * rr, z = Math.sin(a) * rr, nx = -Math.cos(a), nz = -Math.sin(a);
      for (let j = 0; j <= M; j++) { const v = j / M; pos.push(x, y0 + v * h, z); uv.push(u, v); rib.push(nx, nz, h, seed); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * (M + 1) + j; idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('rib', new THREE.Float32BufferAttribute(rib, 4)); g.setIndex(idx);
    alle.push(g);
  }
  // Je Schicht ein Netz, in Abschnitte geteilt: Vorhänge hinter dem Rücken werden nicht gerechnet (Rand: so weit wirft der Shader die Falten)
  const g = mergeGeometries(alle), S = 10 * M * 6, werk = new Zellwerk(group, { rand: 62 }), teile = []; for (let s = 0; s < g.index.count; s += S) teile.push({ key: s, start: s, count: Math.min(S, g.index.count - s) });
  for (const mat of [soft, sharp]) werk.netz(g, mat, teile).renderOrder = -9; werk.fertig();
  return { group, update(t) { T.value = t; } };
}
// Wolken am Frosttag (weiche Haufen, ein Netz)
function cloudMesh(r, color) {
  const parts = [], base = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = 160 + r() * 230, cx = Math.cos(a) * d, cy = 75 + r() * 50, cz = Math.sin(a) * d, sc = 6 + r() * 8, n = 4 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) parts.push(base.clone().scale((1.6 + r() * 1.6) * sc, (0.7 + r() * 0.5) * sc, (1.3 + r()) * sc).translate(cx + ((k - n / 2) * 1.5 + r()) * sc, cy + r() * 0.8 * sc, cz + (r() * 2 - 1) * sc)); }   // Ikosaeder sind schon ohne Index
  let n = 0; for (const g of parts) n += g.attributes.position.count; const pos = new Float32Array(n * 3); let o = 0; for (const g of parts) { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, emissive: 0x5a6a80, fog: false }));
}

// ---------------------------------------------------------------- Schneefall: Flocken in einem Kasten um den Spieler, im Shader bewegt
function snowfall(n, speed, wind, size, alpha, sparkle) {
  const pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, cam: { value: V() }, gust: { value: 0 }, scale: { value: 600 } },
    vertexShader: `uniform float t; uniform vec3 cam; uniform float gust; uniform float scale; varying float vA; varying float vS;
      void main(){ float B = 30.0; vec3 p;
        float fall = t * ${speed.toFixed(3)} * (0.7 + position.z * 0.6), drift = t * ${wind.toFixed(3)} * (0.8 + position.y * 0.4) + gust;
        p.x = cam.x + (fract(position.x - cam.x / B + drift / B + sin(t * 0.7 + position.y * 30.0) * 0.004) - 0.5) * B;
        p.z = cam.z + (fract(position.y - cam.z / B + drift * 0.35 / B) - 0.5) * B;
        float y = fract(position.z - fall / 18.0) * 18.0; p.y = cam.y - 6.0 + y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = length(p - cam);
        vA = ${alpha.toFixed(3)} * smoothstep(0.0, 1.5, y) * smoothstep(18.0, 15.0, y) * smoothstep(15.0, 9.0, d) * smoothstep(0.4, 1.2, -mv.z);
        vS = fract(position.x * 91.7 + position.z * 13.1);
        gl_PointSize = ${size.toFixed(3)} * scale * (0.6 + position.y * 0.8) / max(-mv.z, 0.3); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float t; varying float vA; varying float vS; void main(){ vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(q));
      float tw = ${sparkle.toFixed(2)} * pow(max(0.0, sin(t * 3.0 + vS * 60.0)), 12.0); gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) + tw, a * vA * (1.0 + tw * 2.0)); }` });
  const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = 6;
  const v2 = new THREE.Vector2(); m.onBeforeRender = (renderer) => { mat.uniforms.scale.value = renderer.getDrawingBufferSize(v2).y * 0.5; };   // Flockengröße wie bei Punkten von three (auch in VR)
  return { mesh: m, mat };
}

// ---------------------------------------------------------------- Aufbau
export function buildMood2(L, ctx) {
  const M = moodOf2(L), { group, scene, Q, r } = ctx;
  scene.fog = new THREE.Fog(M.fog[0], M.fog[1] * (0.7 + 0.3 * Q), M.fog[2] * (0.75 + 0.25 * Q)); scene.background = new THREE.Color(M.fog[0]);
  const hemi = new THREE.HemisphereLight(M.hemi[0], M.hemi[1], M.hemi[2]); group.add(hemi);
  const sun = new THREE.DirectionalLight(M.sun[0], M.sun[1]); sun.position.set(...M.sun[2]).multiplyScalar(100); group.add(sun);
  let sky = null, night = null, aur = null, clouds = null; const Z = baueZelt(ZELT[L.variant] ? L.variant : 'frosttag', { group, H: ctx.H, r: 80 }); if (Z?.licht) { sun.position.set(...Z.licht.dir).multiplyScalar(100); sun.intensity *= Z.licht.k; }
  if (Z) ; else if (M.night) { night = makeNightSky(V(0, 0, 0), 430); group.add(night.group); }
  else if (M.eclipse) { sky = eclipseSky(M); group.add(sky.mesh); }
  else { sky = daySky(M); group.add(sky.mesh); }
  if (!Z && M.aurora) { aur = aurora(Q); group.add(aur.group); }
  if (!Z && M.clouds != null) { clouds = winterwolken(r, M.clouds, V(...M.sun[2])) || cloudMesh(r, M.clouds); group.add(clouds); }
  // Wetter (wetter.js), sobald die Himmelsbilder da sind; sonst der einfache Schneefall von früher
  const W = hatHimmel(['dunst', 'kristalle']) ? new Wetter(group, { leicht: istLeicht(), wind: M.storm ? [5.2, 1.9] : [0.45, 0.16], sonne: Z?.licht?.dir || M.sun[2] }) : null;
  if (W) {
    if (M.storm) W.schnee({ n: 5200, fall: 2.3, sturm: 1, glitzer: 0, groesse: 1.25, farbe: [0.93, 0.95, 0.98] }).fegen({ n: 46, farbe: [0.90, 0.93, 0.97], tempo: 6, dichte: 0.62, hoehe: 0.8 }).schwaden({ n: 20, farbe: [0.77, 0.82, 0.88], dichte: 0.42, hoehe: 3.2, breite: 8, zug: 0.9 });
    else if (M.eclipse) W.schnee({ n: 900, fall: 0.45, farbe: [0.80, 0.74, 0.98], glitzer: 1.2 }).schwaden({ n: 20, farbe: [0.27, 0.21, 0.45], dichte: 0.40, hoehe: 1.6 }).fegen({ n: 14, farbe: [0.50, 0.44, 0.72], tempo: 2, dichte: 0.32 });
    else if (M.night) W.schnee({ n: 1300, fall: 0.55, farbe: [0.80, 0.90, 1.0], glitzer: 0.9 }).schwaden({ n: 20, farbe: [0.16, 0.30, 0.42], dichte: 0.40, hoehe: 1.6 }).fegen({ n: 16, farbe: [0.42, 0.58, 0.74], tempo: 2.2, dichte: 0.34 });
    else W.schnee({ n: 1000, fall: 0.45, glitzer: 2.2, dichte: 0.95 }).staub({ n: 300, farbe: [0.96, 0.98, 1.0], hell: 2.2, groesse: 0.004, dichte: 0.8 }).fegen({ n: 20, farbe: [0.97, 0.985, 1.0], tempo: 2.4, dichte: 0.42 });
  }
  const snow = W ? null : snowfall(Math.round(M.snow[0] * (0.45 + 0.55 * Q)), M.snow[1], M.snow[2], M.snow[3], M.snow[4], M.sparkle); if (snow) group.add(snow.mesh);
  let gustT = 0, gust = 0, gustV = 0;
  return {
    M, hemi, sun, wetter: W, sunDir: M.night || M.storm || M.eclipse ? null : V(...M.sun[2]).normalize(),   // bei der Finsternis kein Linsenreflex: die Sonne ist ja verdeckt
    update(dt, t, camPos) {
      Z?.update(dt, t, camPos);
      if (night) { night.update(dt, t, 1); night.group.position.set(camPos.x, 0, camPos.z); }
      if (sky) { sky.update(t); sky.mesh.position.set(camPos.x, 0, camPos.z); }
      if (aur) { aur.update(t); aur.group.position.set(camPos.x, 0, camPos.z); }
      if (clouds) clouds.rotation.y = t * 0.004;
      // Böen im Sturm: der Schnee jagt ab und zu stärker quer
      if (M.storm) { gustT -= dt; if (gustT <= 0) { gustT = 3 + Math.random() * 5; gustV = 2 + Math.random() * 6; } gustV *= Math.max(0, 1 - dt * 0.6); gust += gustV * dt; }
      W?.update(dt, t, camPos, { boe: M.storm ? Math.min(1.6, gustV * 0.2) : Math.max(0, Math.sin(t * 0.2)) * 0.4 }); if (!snow) return;
      const u = snow.mat.uniforms; u.t.value = t; u.cam.value.copy(camPos); u.gust.value = gust;
    },
  };
}
