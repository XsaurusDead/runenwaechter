// Nachthimmel über der Glaskuppel des Schlosses: Farbverlauf mit Milchstraße und Mond, einzelne Sterne mit ruhigem Funkeln,
// ab und zu eine Sternschnuppe. Dazu das Material für die Fenster mit Nachtblick in den Flügeln und auf der Empore.
import * as THREE from 'three';
import { makeRng } from './rng.js';
import { hatHimmel, Himmelszelt, bilderFuer, fensterStoff, FENSTERBILDER } from './himmel.js';
import { ZELT } from './stimmungen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Richtung zum Mond (von der Hallenmitte aus): hoch im Nordwesten, über dem Kamin
export const MOON_DIR = V(-0.2, 0.86, -0.46).normalize();

export const NOISE = `
  float sh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float sn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(sh(i), sh(i + vec3(1,0,0)), f.x), mix(sh(i + vec3(0,1,0)), sh(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(sh(i + vec3(0,0,1)), sh(i + vec3(1,0,1)), f.x), mix(sh(i + vec3(0,1,1)), sh(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ return sn(p) * 0.55 + sn(p * 2.03) * 0.28 + sn(p * 4.1) * 0.17; }`;

// center: Mittelpunkt der Himmelskugel (Kuppelfuß), R: Radius
export function makeNightSky(center, R = 90) {
  if (hatHimmel(bilderFuer(0))) { const z = new Himmelszelt(ZELT.schloss, R); z.group.position.copy(center); return { group: z.group, update: (dt, t) => z.update(dt, t) }; }   // sonst der einfache Himmel von früher
  const group = new THREE.Group(); group.position.copy(center);
  const r = makeRng(9917);
  // ---- Himmelskugel: Verlauf, Milchstraße, Mond mit Hof
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, moon: { value: MOON_DIR.clone() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; uniform vec3 moon; varying vec3 vD; ${NOISE}
      void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
        // Verlauf: am Rand violett-blau, im Zenit tiefes Nachtblau
        vec3 col = mix(vec3(0.085, 0.07, 0.19), vec3(0.012, 0.022, 0.075), pow(h, 0.55));
        col += vec3(0.05, 0.03, 0.09) * pow(1.0 - h, 5.0);
        // Milchstraße: Band entlang eines schrägen Großkreises, aus ruhigem Rauschen
        vec3 axis = normalize(vec3(0.55, 0.35, 0.76)); float band = 1.0 - abs(dot(d, axis));
        float mw = smoothstep(0.72, 1.0, band) * (0.35 + 0.65 * fbm(d * 5.0 + 3.0)) * (0.6 + 0.4 * fbm(d * 13.0));
        col += vec3(0.20, 0.22, 0.34) * mw * 0.55 + vec3(0.16, 0.07, 0.17) * mw * fbm(d * 3.0 + 9.0) * 0.5;
        // zarte Nebelschleier, die sehr langsam wandern
        col += vec3(0.03, 0.05, 0.09) * fbm(d * 2.2 + vec3(t * 0.004, 0.0, t * 0.003)) * h;
        // Mond: Scheibe mit Kratern und weichem Hof
        float md = distance(d, moon); float disc = smoothstep(0.062, 0.056, md);
        vec3 ml = (d - moon) / 0.06; float crat = fbm(ml * 2.6 + 5.0) * 0.5 + fbm(ml * 6.0) * 0.2;
        vec3 mcol = vec3(0.96, 0.95, 0.88) * (0.72 + 0.38 * crat) * (1.0 - 0.25 * dot(ml.xy, ml.xy));
        col = mix(col, mcol, disc);
        col += vec3(0.55, 0.62, 0.85) * (0.045 / (md * md * 60.0 + 0.16)) * (1.0 - disc) + vec3(0.25, 0.3, 0.5) * exp(-md * 7.0) * 0.35 * (1.0 - disc);
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 20), skyMat); sky.renderOrder = -20; sky.frustumCulled = false; group.add(sky);

  // ---- Sterne: einzelne Punkte, jeder mit eigener Phase und eigenem, langsamem Takt (kein Flackern)
  const N = 2300, pos = new Float32Array(N * 3), dat = new Float32Array(N * 4), colr = new Float32Array(N * 3);
  const axis = V(0.55, 0.35, 0.76).normalize(), tmp = V();
  for (let i = 0; i < N; i++) {
    // gleichmäßig über die obere Halbkugel, entlang der Milchstraße dichter
    for (let k = 0; k < 8; k++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); tmp.set(Math.cos(a) * s, Math.abs(u), Math.sin(a) * s); const band = 1 - Math.abs(tmp.dot(axis)); if (tmp.y > 0.04 && (r() < 0.45 + (band > 0.8 ? 0.55 : 0) || k === 7)) break; }
    if (tmp.distanceTo(MOON_DIR) < 0.11) tmp.y = Math.min(1, tmp.y + 0.25), tmp.normalize();
    pos[i * 3] = tmp.x * R * 0.96; pos[i * 3 + 1] = tmp.y * R * 0.96; pos[i * 3 + 2] = tmp.z * R * 0.96;
    const big = r() < 0.06, mid = r() < 0.25;
    dat[i * 4] = big ? 3.4 + r() * 1.6 : mid ? 2.0 + r() * 1.0 : 1.1 + r() * 0.8;   // Größe in Bildpunkten
    dat[i * 4 + 1] = r() * Math.PI * 2;                                              // Phase
    dat[i * 4 + 2] = 0.35 + r() * 0.9;                                               // Takt des Funkelns (rad/s)
    dat[i * 4 + 3] = big ? 0.34 : 0.14 + r() * 0.2;                                  // Tiefe des Funkelns
    const tone = r(), w = tone < 0.2 ? [1.0, 0.86, 0.7] : tone < 0.45 ? [0.75, 0.85, 1.0] : [1, 1, 1];
    colr[i * 3] = w[0]; colr[i * 3 + 1] = w[1]; colr[i * 3 + 2] = w[2];
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('dat', new THREE.BufferAttribute(dat, 4)); sg.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute vec4 dat; attribute vec3 color; uniform float t; uniform float px; varying vec4 vC;
      void main(){ float tw = 1.0 - dat.w + dat.w * (0.5 + 0.5 * sin(t * dat.z + dat.y)) * (0.75 + 0.25 * sin(t * dat.z * 0.37 + dat.y * 2.1));
        vC = vec4(color, tw); gl_PointSize = dat.x * px * (0.85 + 0.15 * tw); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: 'varying vec4 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = dot(p, p) * 4.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vC.rgb * a * a * vC.a * 1.25, 1.0); }',
  });
  const stars = new THREE.Points(sg, starMat); stars.renderOrder = -19; stars.frustumCulled = false; group.add(stars);

  // ---- Sternschnuppe: kurzer, heller Strich, der alle paar Sekunden über den Himmel zieht
  const trailTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 16; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(190,215,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 5, 128, 6); const t = new THREE.CanvasTexture(c); return t; })();
  const shoot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 }));
  shoot.renderOrder = -18; shoot.frustumCulled = false; group.add(shoot);
  // ---- Ferne Welten: zwei Spiralgalaxien, ein Schwarzes Loch und drei Planeten. Alle ziehen langsam auf Kreisbahnen um den
  // Zenit (so bleiben sie immer über dem Kuppelrand sichtbar) und drehen sich dabei um sich selbst.
  const T = { value: 0 }, SUN = V(0.55, 0.45, 0.3), bodies = [];
  const VS = 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const place = (obj, el, az, dist, speed, roll = 0) => { bodies.push({ obj, el, az, dist, speed, roll }); group.add(obj); obj.frustumCulled = false; };
  // Spiralgalaxie: zwei Arme (logarithmische Spirale), heller Kern, Staub, eingestreute Sternhaufen; dreht sich sichtbar
  const galaxy = (size, flat, core, arm, tw, speed) => new THREE.Mesh(new THREE.PlaneGeometry(size, size * flat), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: T, core: { value: new THREE.Color(core) }, arm: { value: new THREE.Color(arm) }, tw: { value: tw }, sp: { value: speed } },
    vertexShader: VS, fragmentShader: `uniform float t, tw, sp; uniform vec3 core, arm; varying vec2 vU; ${NOISE}
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec2 p = vU; float r = length(p), a = atan(p.y, p.x) - t * sp;
        float arms = pow(0.5 + 0.5 * cos(2.0 * a - log(r + 0.03) * tw), 2.2);
        float dust = fbm(vec3(cos(a) * r * 5.0, sin(a) * r * 5.0, 2.0)) ;
        float I = exp(-r * r * 3.2) * (0.16 + 0.95 * arms) * (0.55 + 0.9 * dust) * smoothstep(1.0, 0.62, r);
        vec2 g = vec2(cos(a), sin(a)) * r * 26.0; float st = step(0.965, h2(floor(g))) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * arms * exp(-r * 2.0);
        vec3 col = mix(arm, core, exp(-r * 5.0)) * I * 1.15 + core * exp(-r * r * 70.0) * 1.6 + vec3(1.0) * st * (0.6 + 0.4 * sin(t * 1.3 + h2(floor(g)) * 30.0));
        gl_FragColor = vec4(col, 1.0); }` }));
  place(galaxy(40, 0.62, 0xfff2d8, 0x6a8cff, 5.5, 0.05), 1.22, 1.0, 0.92, 0.004, 0.5);
  place(galaxy(24, 0.42, 0xffe0c0, 0xff7ab8, 4.2, -0.07), 0.74, 3.3, 0.92, -0.003, -0.9);
  // Schwarzes Loch: dunkle Scheibe, die die Sterne verdeckt, Photonenring, glühende Akkretionsscheibe mit hellerer Seite,
  // dahinter die durch die Schwerkraft „hochgebogene“ Rückseite der Scheibe
  place(new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, uniforms: { t: T }, vertexShader: VS,
    fragmentShader: `uniform float t; varying vec2 vU; ${NOISE}
      void main(){ vec2 p = vU; float r = length(p);
        vec2 q = vec2(p.x, p.y * 3.4); float rd = length(q), ad = atan(q.y, q.x);
        float sw = fbm(vec3(cos(ad - t * 0.35 + rd * 7.0) * 2.2, sin(ad - t * 0.35 + rd * 7.0) * 2.2, rd * 9.0));
        float ring = smoothstep(0.30, 0.40, rd) * smoothstep(1.0, 0.5, rd);
        vec3 hot = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.92, 0.75), smoothstep(0.95, 0.38, rd));
        vec3 disk = hot * ring * (0.45 + 1.0 * sw) * (0.55 + 0.6 * cos(ad - 0.5));
        float hole = smoothstep(0.275, 0.25, r);
        float photon = exp(-pow((r - 0.285) / 0.014, 2.0));
        float lens = exp(-pow((r - 0.37) / 0.055, 2.0)) * (0.3 + 0.8 * sw) * smoothstep(-0.1, 0.25, abs(p.y));
        vec3 col = vec3(1.0, 0.62, 0.25) * lens * (1.0 - hole) + vec3(1.0, 0.9, 0.75) * photon * 0.9 + disk * (p.y < 0.0 ? 1.0 : 1.0 - hole);
        col *= smoothstep(1.0, 0.8, r);
        float a = clamp(max(hole, max(col.r, max(col.g, col.b))), 0.0, 1.0);
        gl_FragColor = vec4(col, a); }` })), 0.86, 2.55, 0.9, 0.0035, 0.35);
  // Planeten: echte Kugeln mit Tag- und Nachtseite. kind 0 = Gasriese mit Bändern und Sturm, 1 = Gestein mit Meeren und Wolken, 2 = Eis
  const planetMat = (kind, c1, c2, c3) => new THREE.ShaderMaterial({ fog: false, uniforms: { t: T, sun: { value: SUN.clone() }, kind: { value: kind }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, c3: { value: new THREE.Color(c3) } },
    vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vV; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t, kind; uniform vec3 sun, c1, c2, c3; varying vec3 vO; varying vec3 vN; varying vec3 vV; ${NOISE}
      void main(){ vec3 o = normalize(vO); vec3 col;
        if (kind < 0.5) { float w = fbm(vec3(o.x * 2.0, o.y * 9.0, o.z * 2.0) + t * 0.01); float b = sin(o.y * 15.0 + w * 3.5); col = mix(c1, c2, 0.5 + 0.5 * b); col = mix(col, c3, smoothstep(0.55, 0.9, fbm(o * vec3(3.0, 14.0, 3.0) + 4.0)) * 0.6);
          vec2 sp = vec2(atan(o.z, o.x) - 0.8, o.y + 0.28); col = mix(col, c3 * 1.25, smoothstep(0.24, 0.1, length(sp * vec2(1.0, 2.2)))); }
        else if (kind < 1.5) { float h = fbm(o * 2.6 + 7.0) + fbm(o * 6.0) * 0.4; col = mix(c1, c2, smoothstep(0.62, 0.72, h)); col = mix(col, c3, smoothstep(0.84, 0.98, h)); col = mix(col, vec3(0.95), smoothstep(0.82, 1.0, abs(o.y) + fbm(o * 5.0) * 0.2));
          float cl = fbm(o * 4.0 + vec3(t * 0.03, 0.0, t * 0.02)); col = mix(col, vec3(1.0), smoothstep(0.56, 0.78, cl) * 0.75); }
        else { float h = fbm(o * 3.5 + 2.0); col = mix(c1, c2, h); col = mix(col, c3, smoothstep(0.45, 0.5, abs(fbm(o * 9.0) - 0.5) * 2.0) * 0.5); }
        vec3 n = normalize(vN); float l = dot(n, sun), day = smoothstep(-0.12, 0.35, l);
        col *= 0.05 + 1.15 * day;
        float rim = pow(1.0 - max(0.0, dot(n, normalize(vV))), 3.0); col += mix(c2, vec3(0.6, 0.8, 1.0), 0.5) * rim * (0.15 + 0.6 * day);
        gl_FragColor = vec4(col, 1.0); }` });
  const sphere = new THREE.SphereGeometry(1, 40, 24), spins = [];
  const planet = (radius, kind, cols, spin, tilt) => { const g = new THREE.Group(), m = new THREE.Mesh(sphere, planetMat(kind, ...cols)); m.scale.setScalar(radius); m.rotation.z = tilt; const ax = new THREE.Group(); ax.rotation.z = tilt; ax.add(m); m.rotation.z = 0; g.add(ax); g.scale.setScalar(R / 90); spins.push({ m, spin }); g.userData.mats = [m.material]; m.frustumCulled = false; m.renderOrder = -16; return { g, ax }; };
  { // Gasriese mit Ringen
    const p = planet(5.6, 0, [0xd8b078, 0x8a5a34, 0xf2dcb0], 0.09, 0.42);
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.6 * 1.35, 5.6 * 2.25, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { t: T },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; varying vec3 vP; void main(){ float r = (length(vP.xz) / 5.6 - 1.35) / 0.9; float b = 0.55 + 0.45 * sin(r * 34.0) * sin(r * 11.0 + 1.0); float gap = smoothstep(0.02, 0.05, abs(r - 0.52)); float a = atan(vP.z, vP.x) + t * 0.05; float gr = 0.85 + 0.15 * sin(a * 40.0 + r * 60.0);
        gl_FragColor = vec4(vec3(0.92, 0.82, 0.66) * (0.6 + 0.5 * b) * gr, b * gap * 0.75 * smoothstep(0.0, 0.06, r) * smoothstep(1.0, 0.92, r)); }` }));
    ring.renderOrder = -15; ring.frustumCulled = false; p.ax.add(ring); place(p.g, 0.64, 5.5, 0.84, 0.011); }
  { // Gesteinsplanet mit Meeren und Wolken, um den ein kleiner Mond kreist
    const p = planet(3.3, 1, [0x1c4a8a, 0x4a8a4a, 0xa08a6a], 0.14, 0.3); const moonlet = new THREE.Mesh(sphere, planetMat(2, 0x8a8a90, 0xc8c8cc, 0x5a5a60)); moonlet.scale.setScalar(0.62); moonlet.renderOrder = -16; moonlet.frustumCulled = false; p.g.add(moonlet); p.g.userData.moon = moonlet; p.g.userData.mats.push(moonlet.material); place(p.g, 0.93, 0.15, 0.82, -0.017); }
  { // kleiner Eisplanet
    const p = planet(2.1, 2, [0x9ad8f0, 0xe8f8ff, 0x5a9ac8], -0.2, 0.15); place(p.g, 0.55, 3.9, 0.86, 0.026); }
  const setBodies = (t) => { for (const b of bodies) { const a = b.az + b.speed * t, ce = Math.cos(b.el); b.obj.position.set(Math.cos(a) * ce, Math.sin(b.el), Math.sin(a) * ce).multiplyScalar(R * b.dist);
      if (b.obj.isMesh) { b.obj.lookAt(group.position); b.obj.rotateZ(b.roll); } // Licht kommt schräg von hinter dem Betrachter: man sieht die Planeten überwiegend beleuchtet, mit einer Schattenseite
      if (b.obj.userData.mats) { tmp.copy(b.obj.position).normalize().multiplyScalar(-0.75).add(SUN).normalize(); for (const m of b.obj.userData.mats) m.uniforms.sun.value.copy(tmp); }
      const mo = b.obj.userData.moon; if (mo) mo.position.set(Math.cos(t * 0.22) * 6.2, Math.sin(t * 0.22) * 1.4, Math.sin(t * 0.22) * 6.2); }
    for (const q of spins) q.m.rotation.y = t * q.spin; };
  for (const b of bodies) if (b.obj.isMesh) b.obj.renderOrder = -17;
  setBodies(0);
  let nextShoot = 6 + Math.random() * 8, sT = -1; const sA = V(), sB = V(), sP = V(), sDir = V(), sN = V();
  return {
    group,
    update(dt, t, pixelRatio = 1) {
      skyMat.uniforms.t.value = t; starMat.uniforms.t.value = t; starMat.uniforms.px.value = pixelRatio; T.value = t; setBodies(t);
      nextShoot -= dt;
      if (nextShoot <= 0 && sT < 0) {
        nextShoot = 9 + Math.random() * 14; sT = 0;
        const a = Math.random() * Math.PI * 2, e = 0.55 + Math.random() * 0.4, len = 0.35 + Math.random() * 0.25, da = (Math.random() < 0.5 ? -1 : 1) * len;
        sA.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); sB.set(Math.cos(a + da) * Math.cos(e - 0.22), Math.sin(e - 0.22), Math.sin(a + da) * Math.cos(e - 0.22));
      }
      if (sT >= 0) {
        sT += dt / 0.85; const k = Math.min(1, sT);
        sP.copy(sA).lerp(sB, k).normalize(); sDir.copy(sB).sub(sA).normalize(); sN.copy(sP).cross(sDir).normalize();
        // Fläche entlang der Flugbahn ausrichten, Spitze vorn
        const L = R * 0.16, W = R * 0.012; const m = new THREE.Matrix4().makeBasis(sDir.clone().multiplyScalar(L), sN.clone().multiplyScalar(W), sP.clone().negate());
        shoot.matrixAutoUpdate = false; shoot.matrix.copy(m).setPosition(sP.clone().multiplyScalar(R * 0.93).addScaledVector(sDir, -L * 0.5));
        shoot.material.opacity = Math.sin(k * Math.PI) * 0.9;
        if (sT >= 1) { sT = -1; shoot.material.opacity = 0; }
      }
    },
  };
}

// Fenster mit Nachtblick: Sterne, Mond und ferne Berge, darüber Sprossen. arch = Rundbogen oben.
export function nightWindowMaterial(seed = 1, { moon = false, arch = true } = {}) {
  if (hatHimmel(FENSTERBILDER)) return fensterStoff({ arch });
  return new THREE.ShaderMaterial({
    fog: false, uniforms: { t: { value: 0 }, seed: { value: seed }, moon: { value: moon ? 1 : 0 }, arch: { value: arch ? 1 : 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; uniform float seed; uniform float moon; uniform float arch; varying vec2 vU;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed * 17.3) * 43758.5453); }
      void main(){ vec2 u = vU;
        // Rundbogen: oben außerhalb des Bogens ist Mauerwerk (nicht zeichnen)
        if (arch > 0.5) { float top = 0.78; if (u.y > top) { vec2 q = vec2((u.x - 0.5) / 0.5, (u.y - top) / (1.0 - top)); if (dot(q, q) > 1.0) discard; } }
        vec3 col = mix(vec3(0.10, 0.09, 0.22), vec3(0.015, 0.03, 0.09), pow(u.y, 0.7));
        // Sterne in einem Raster, jeder mit eigener Phase
        vec2 g = u * vec2(16.0, 26.0); vec2 id = floor(g), f = fract(g) - 0.5;
        float r1 = h2(id), r2 = h2(id + 7.7); vec2 o = vec2(h2(id + 1.3), h2(id + 4.1)) - 0.5;
        float star = smoothstep(0.09 * (0.5 + r2), 0.0, length(f - o * 0.7)) * step(0.55, r1);
        col += vec3(0.9, 0.93, 1.0) * star * (0.62 + 0.38 * sin(t * (0.4 + r2) + r1 * 40.0));
        if (moon > 0.5) { float md = distance(u * vec2(1.0, 1.6), vec2(0.68, 1.12)); col = mix(col, vec3(0.95, 0.94, 0.86), smoothstep(0.085, 0.075, md)); col += vec3(0.35, 0.42, 0.6) * exp(-md * 9.0) * 0.5; }
        // Berge am Horizont
        float m = 0.16 + 0.06 * sin(u.x * 7.0 + seed) + 0.04 * sin(u.x * 17.0 + seed * 2.0) + 0.02 * sin(u.x * 41.0);
        col = mix(col, vec3(0.02, 0.025, 0.05), smoothstep(m + 0.004, m - 0.004, u.y));
        float m2 = 0.09 + 0.05 * sin(u.x * 4.0 + seed * 3.0) + 0.02 * sin(u.x * 23.0);
        col = mix(col, vec3(0.008, 0.01, 0.02), smoothstep(m2 + 0.004, m2 - 0.004, u.y));
        // Sprossen
        vec2 s = abs(fract(u * vec2(3.0, 5.0)) - 0.5); float bar = step(0.47, max(s.x, s.y));
        col = mix(col, vec3(0.05, 0.035, 0.025), bar);
        gl_FragColor = vec4(col, 1.0); }`,
  });
}
