// Ebene 2 – Stimmungen: Frosttag, Polarnacht (Polarlicht), Schneesturm, Sonnenfinsternis. Himmel, Licht, Nebel,
// Schneefall und Farben für Fenster, Lampen und Runen. Nur Darstellung – Karte und Ablauf sind in allen Stimmungen gleich.
import * as THREE from 'three';
import { NOISE, makeNightSky } from './hubsky.js';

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
// Polarlicht: weite, gebogene Vorhänge, die langsam wehen (additiv, ohne Nebel)
function aurora() {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: `uniform float t; varying vec2 vU; ${NOISE} void main(){ vU = uv; vec3 p = position; p.x += sin(uv.x * 9.0 + t * 0.15) * 10.0 + sin(uv.x * 23.0 - t * 0.21) * 4.0; p.z += cos(uv.x * 7.0 + t * 0.12) * 14.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float t; varying vec2 vU; ${NOISE}
      void main(){ float n = fbm(vec3(vU.x * 14.0 + t * 0.06, t * 0.08, 0.0)); float rays = 0.55 + 0.45 * sin(vU.x * 180.0 + n * 9.0 + t * 0.4);
        float a = smoothstep(0.0, 0.18, vU.y) * smoothstep(1.0, 0.35, vU.y) * smoothstep(0.0, 0.08, vU.x) * smoothstep(1.0, 0.92, vU.x) * (0.35 + 0.65 * n) * rays;
        vec3 c = mix(vec3(0.2, 1.0, 0.55), vec3(0.55, 0.35, 1.0), smoothstep(0.35, 1.0, vU.y)); gl_FragColor = vec4(c * a * 0.55, 1.0); }` });
  for (const [a0, len, y, r] of [[-2.4, 2.2, 70, 330], [-0.6, 1.6, 95, 360], [1.0, 1.9, 60, 300]]) {
    const g = new THREE.PlaneGeometry(1, 1, 64, 1), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = P.getY(i) + 0.5, a = a0 + u * len; P.setXYZ(i, Math.cos(a) * r, y + v * 85, Math.sin(a) * r); }
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -9; group.add(m);
  }
  return { group, update(t) { mat.uniforms.t.value = t; } };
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
  let sky = null, night = null, aur = null, clouds = null;
  if (M.night) { night = makeNightSky(V(0, 0, 0), 430); group.add(night.group); }
  else if (M.eclipse) { sky = eclipseSky(M); group.add(sky.mesh); }
  else { sky = daySky(M); group.add(sky.mesh); }
  if (M.aurora && !ctx.noAurora) { aur = aurora(); group.add(aur.group); }   // noAurora: die Welt setzt eigene Polarlicht-Modelle
  if (M.clouds != null) { clouds = cloudMesh(r, M.clouds); group.add(clouds); }
  const snow = snowfall(Math.round(M.snow[0] * (0.45 + 0.55 * Q)), M.snow[1], M.snow[2], M.snow[3], M.snow[4], M.sparkle); group.add(snow.mesh);
  let gustT = 0, gust = 0, gustV = 0;
  return {
    M, hemi, sun, sunDir: M.night || M.storm || M.eclipse ? null : V(...M.sun[2]).normalize(),   // bei der Finsternis kein Linsenreflex: die Sonne ist ja verdeckt
    update(dt, t, camPos) {
      if (night) { night.update(dt, t, 1); night.group.position.set(camPos.x, 0, camPos.z); }
      if (sky) { sky.update(t); sky.mesh.position.set(camPos.x, 0, camPos.z); }
      if (aur) { aur.update(t); aur.group.position.set(camPos.x, 0, camPos.z); }
      if (clouds) clouds.rotation.y = t * 0.004;
      // Böen im Sturm: der Schnee jagt ab und zu stärker quer
      if (M.storm) { gustT -= dt; if (gustT <= 0) { gustT = 3 + Math.random() * 5; gustV = 2 + Math.random() * 6; } gustV *= Math.max(0, 1 - dt * 0.6); gust += gustV * dt; }
      const u = snow.mat.uniforms; u.t.value = t; u.cam.value.copy(camPos); u.gust.value = gust;
    },
  };
}
