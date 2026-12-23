// Ebene 4 – Stimmungen der versunkenen Wüste: Sonnengrotte, Sternenhöhle, Sandsturm, Glutsand. Licht, Nebel, Farben der
// Höhlendecke und Teilchen in der Luft (Staub, Sandböen, Glühwürmchen an der Decke, aufsteigende Glut). Nur Darstellung.
import * as THREE from 'three';
import { GLOW } from './fx.js';
import { Wetter } from './wetter.js';
import { hatHimmel, istLeicht } from './himmel.js';
import { nimmLuft } from './luft.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// fog [Farbe, nah, fern] · hemi [oben, unten, Stärke] · sun [Farbe, Stärke, Richtung] (Licht von der Decke) · dust [Anzahl, Farbe, Größe, Wind]
// rock: Grundton der Höhlendecke · deco: Leuchten an der Decke (sonne = Sonnenkristall, sterne = Glühwürmchen, glut = Lavaadern)
// lamp/torch/rune: Leuchtfarben · lights: Stärke der Punktlichter · sand: Ton des Sandes
export const MOOD4 = {
  sonnengrotte: { fog: [0xc8a880, 60, 290], hemi: [0xffe6c0, 0xb48c62, 1.45], sun: [0xfff0d0, 2.0, [0.25, 1, 0.18]], dust: [500, 0xffe8c0, 0.05, 0.3], rock: [0.74, 0.58, 0.44], deco: 'sonne',
    lamp: 0xffb060, torch: 0xffa040, rune: 0xffd860, lights: 0.7, sand: [1.0, 0.86, 0.62], glow: 0.9 },
  sternenhoehle: { fog: [0x222c5c, 50, 250], hemi: [0x9fb2f4, 0x5a5488, 1.75], sun: [0xbcd2ff, 1.25, [-0.3, 1, -0.4]], dust: [300, 0x9ad8ff, 0.04, 0.1], rock: [0.34, 0.36, 0.56], deco: 'sterne', night: true,
    lamp: 0xffa850, torch: 0xff9a40, rune: 0x7ae8ff, lights: 1.2, sand: [0.78, 0.75, 0.86], glow: 1.5 },
  sandsturm: { fog: [0xb08a5c, 8, 85], hemi: [0xe8c89a, 0xa07a50, 1.25], sun: [0xffe0b0, 0.9, [0.4, 1, 0.3]], dust: [2400, 0xd8b080, 0.07, 4.5], rock: [0.62, 0.47, 0.34], deco: 'sonne', storm: true,
    lamp: 0xffb060, torch: 0xffa040, rune: 0xffd070, lights: 1.0, sand: [0.95, 0.8, 0.58], glow: 1.0 },
  glutsand: { fog: [0x5a2414, 45, 250], hemi: [0xffd0a8, 0x9a5238, 1.6], sun: [0xffc090, 1.35, [0.2, 1, 0.3]], dust: [700, 0xff8a30, 0.05, 0.4], rock: [0.56, 0.32, 0.23], deco: 'glut', ember: true,
    lamp: 0xff9040, torch: 0xff7a30, rune: 0xff6a30, lights: 1.1, sand: [0.86, 0.68, 0.55], glow: 1.3 },
};
export const moodOf4 = (L) => MOOD4[L.variant] || MOOD4.sonnengrotte;

// Teilchen in der Luft um die Kamera: Staub, Sandböen (Sturm) oder aufsteigende Glut
function particles(n, col, size, wind, ember) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 24; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; seed[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: ember ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
    uniforms: { t: { value: 0 }, cam: { value: V() }, map: { value: GLOW }, col: { value: new THREE.Color(col) }, size: { value: size }, wind: { value: wind }, gust: { value: 0 } },
    vertexShader: `uniform float t; uniform vec3 cam; uniform float size; uniform float wind; uniform float gust; attribute float seed; varying float vA;
      void main(){ vec3 p = position; float s = seed * 6.2831;
        p.x += t * (wind * (0.6 + seed) + 0.3) + gust + sin(t * 0.7 + s) * 0.8; p.z += sin(t * 0.5 + s * 2.0) * 0.8 + t * wind * 0.3; p.y += ${ember ? 't * (0.6 + seed * 0.8)' : 'sin(t * 0.4 + s) * 0.6 - t * 0.05'};
        p = mod(p - cam + vec3(30.0, 0.0, 30.0), vec3(60.0, 24.0, 60.0)) - vec3(30.0, 0.0, 30.0) + vec3(cam.x, cam.y - 6.0, cam.z);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * 900.0 / -mv.z;
        vA = smoothstep(30.0, 14.0, length(p.xz - cam.xz)) * (0.5 + 0.5 * sin(t * 1.7 + s * 3.0)); }`,
    fragmentShader: 'uniform sampler2D map; uniform vec3 col; varying float vA; void main(){ vec4 m = texture2D(map, gl_PointCoord); gl_FragColor = vec4(col, m.a * vA * 0.8); }' });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  return { mesh: pts, mat };
}

export function buildMood4(L, ctx) {
  const M = moodOf4(L), { group, scene, Q } = ctx;
  scene.fog = new THREE.Fog(M.fog[0], M.fog[1] * (0.7 + 0.3 * Q), M.fog[2] * (0.75 + 0.25 * Q)); scene.background = new THREE.Color(M.fog[0]);
  const hemi = new THREE.HemisphereLight(M.hemi[0], M.hemi[1], M.hemi[2]); group.add(hemi);
  const sun = new THREE.DirectionalLight(M.sun[0], M.sun[1]); sun.position.set(...M.sun[2]).multiplyScalar(100); group.add(sun);
  // Wetter der Höhle (wetter.js), sobald die Bilder da sind; sonst die einfachen Teilchen von früher
  const W = hatHimmel(['dunst']) ? new Wetter(group, { leicht: istLeicht(), oben: 14, wind: M.storm ? [6.2, 2.4] : [0.8, 0.3], sonne: M.sun[2] }) : null;
  if (W) {
    if (M.storm) W.staub({ n: 1500, farbe: [0.90, 0.72, 0.48], groesse: 0.010, dichte: 0.75, hell: 0.6, zug: 1.0, B: 24, hoehe: 10 }).fegen({ n: 64, farbe: [0.98, 0.83, 0.60], tempo: 7, dichte: 0.85, hoehe: 0.9, laenge: 4.6 }).schwaden({ n: 26, farbe: [0.74, 0.57, 0.37], dichte: 0.55, hoehe: 5.5, breite: 10, zug: 0.9 }).staubteufel({ n: 4, farbe: [0.72, 0.55, 0.36], hoehe: 16, dichte: 0.95 }).decke({ y: 40, sack: 22, R: 150, farbe: [0.66, 0.49, 0.30], hell: [1.0, 0.86, 0.60], glut: 0.18, dichte: 0.86, mass: 0.0044, zug: [0.020, 0.008], licht: [0.30, 6.0], dreht: 0.012 });
    else if (M.ember) W.glut({ n: 240 }).staub({ n: 260, farbe: [0.42, 0.30, 0.26], hell: 0.5, asche: true, groesse: 0.011, dichte: 0.8 }).fegen({ n: 16, farbe: [0.62, 0.36, 0.24], tempo: 3, dichte: 0.36 }).schwaden({ n: 16, farbe: [0.52, 0.22, 0.12], dichte: 0.30, hoehe: 2.4 }).staubteufel({ n: 1, farbe: [0.62, 0.34, 0.22], dichte: 0.6 }).decke({ y: 47, sack: 20, R: 146, farbe: [0.25, 0.105, 0.075], hell: [1.0, 0.36, 0.10], glut: 0.55, dichte: 0.70, mass: 0.0040, zug: [0.005, 0.0025] });
    else if (M.night) W.staub({ n: 260, farbe: [0.50, 0.80, 1.0], hell: 0.6, dichte: 0.5 }).schwaden({ n: 22, farbe: [0.24, 0.30, 0.58], dichte: 0.36, hoehe: 1.7 }).gluehwuermchen({ n: 46, farbe: [0.42, 0.92, 1.0] });
    else W.staub({ n: 360, farbe: [1.0, 0.88, 0.62], hell: 1.4 }).fegen({ n: 20, farbe: [0.95, 0.80, 0.56], tempo: 3, dichte: 0.40, hoehe: 0.35 }).staubteufel({ n: 2, farbe: [0.88, 0.70, 0.48], dichte: 0.62 });
  }
  const LUFT4 = { sonnengrotte: { sonne: M.sun[2], glut: 0.10, farbe: [1.0, 0.84, 0.52], schaerfe: 3 }, sternenhoehle: { sonne: M.sun[2], glut: 0.05, farbe: [0.4, 0.7, 1.0], schaerfe: 3 }, sandsturm: { sonne: [0.1, 1, 0.1], glut: 0.12, farbe: [1.0, 0.85, 0.55], schaerfe: 2 }, glutsand: { sonne: [0, -1, 0], glut: 0.10, farbe: [1.0, 0.36, 0.10], schaerfe: 1.5 } }[L.variant];
  const dust = W ? null : particles(Math.round(M.dust[0] * (0.45 + 0.55 * Q)), M.dust[1], M.dust[2], M.dust[3], !!M.ember); if (dust) group.add(dust.mesh);
  let gustT = 0, gust = 0, gustV = 0;
  return {
    M, hemi, sun, wetter: W, sunDir: null,   // die Sonne ist ein Kristall in der Decke: kein Linsenreflex
    update(dt, t, camPos) {
      if (M.storm) { gustT -= dt; if (gustT <= 0) { gustT = 3 + Math.random() * 5; gustV = 3 + Math.random() * 7; } gustV *= Math.max(0, 1 - dt * 0.6); gust += gustV * dt; }
      nimmLuft(W ? LUFT4 : null, t); W?.update(dt, t, camPos, { boe: M.storm ? Math.min(1.5, gustV * 0.16) : 0 }); if (!dust) return;
      const u = dust.mat.uniforms; u.t.value = t; u.cam.value.copy(camPos); u.gust.value = gust;
    },
  };
}
