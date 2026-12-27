// Stimmungen der Ebene 1: Sommertag, Mondnacht, Herbstabend, Gewitter. Liefert Farben für Boden und Licht, den Himmel,
// zusätzliche Lichtquellen (Nacht) und das Wetter (Regen, Blitze, fallendes Laub, Glühwürmchen). Nur Darstellung – das Spiel
// selbst (Karte, Kollision, Gegner) ist in allen Stimmungen gleich.
import * as THREE from 'three';
import { NOISE, makeNightSky } from './hubsky.js';
import { GLOW } from './fx.js';
import { sfx } from './audio.js';
import { Footprints } from './placing.js';
import { lib } from './assets.js';
import { Wetter, Blitzwerk } from './wetter.js';
import { istLeicht, hatHimmel } from './himmel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const MOOD1 = {
  tag: { fog: 0xdfe3d6, near: 1, far: 1, hemi: [0xd2e2f2, 0x8a8456, 1.5], sun: [0xffe4ba, 2.55], clouds: 0xfffaf0, birds: true, fol: 0.06, pool: 0,
    sky: [[0.89, 0.90, 0.84], [0.27, 0.53, 0.87]],
    pal: { base: '#5a8c39', blot: ['rgba(80,134,48,0.35)', 'rgba(134,174,70,0.3)', 'rgba(60,110,42,0.35)', 'rgba(184,182,88,0.22)'], forest: [44, 72, 34], far: 0x5a8c3c, hills: 0x5a903e } },
  nacht: { fog: 0x10163a, near: 0.55, far: 0.8, hemi: [0x7f94dc, 0x3a4248, 1.5], sun: [0xb8caff, 1.9], clouds: null, birds: false, fol: 0, dir: [-0.2, 0.86, -0.46], pool: 1,
    pal: { base: '#45703a', blot: ['rgba(60,110,60,0.35)', 'rgba(90,140,80,0.3)', 'rgba(40,90,50,0.35)', 'rgba(120,150,110,0.2)'], forest: [30, 56, 40], far: 0x2c4a36, hills: 0x2a4634 } },
  herbst: { fog: 0xd8a078, near: 0.8, far: 0.9, hemi: [0xffcaa0, 0x6e4c2a, 1.3], sun: [0xffa462, 2.5], clouds: 0xffb890, birds: true, fol: 1, dir: [-0.62, 0.2, -0.76], pool: 0.6,
    pal: { base: '#7d8a36', blot: ['rgba(150,130,50,0.35)', 'rgba(176,112,40,0.3)', 'rgba(110,120,44,0.35)', 'rgba(196,150,70,0.28)'], forest: [92, 62, 30], far: 0x7c7a36, hills: 0x86783a } },
  gewitter: { fog: 0x5a6270, near: 0.4, far: 0.6, hemi: [0x8e9aac, 0x46422e, 1.05], sun: [0xb8c4d4, 0.8], clouds: 0x4a5058, birds: false, fol: 0, pool: 0.85,
    pal: { base: '#3c6c30', blot: ['rgba(50,96,40,0.35)', 'rgba(80,120,60,0.3)', 'rgba(40,80,36,0.4)', 'rgba(110,130,90,0.2)'], forest: [30, 52, 30], far: 0x395f30, hills: 0x3a5c34 } },
};
export const moodOf = (L) => MOOD1[L.variant] || MOOD1.tag;

// ---------------------------------------------------------------- Himmel je Stimmung
function sunsetSky() {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec3 vP; ${NOISE}
      void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0); vec3 sun = normalize(vec3(-0.62, 0.12, -0.78)); float s = max(dot(d, sun), 0.0);
        vec3 col = mix(vec3(1.0, 0.66, 0.34), vec3(0.94, 0.52, 0.46), smoothstep(0.0, 0.2, h)); col = mix(col, vec3(0.28, 0.23, 0.47), smoothstep(0.18, 0.8, h));
        col += vec3(1.0, 0.55, 0.2) * pow(s, 6.0) * 0.45 * (1.0 - h);
        float c = fbm(vec3(d.x * 3.0 + t * 0.006, d.y * 9.0, d.z * 3.0)); float band = smoothstep(0.55, 0.75, c) * smoothstep(0.02, 0.12, h) * smoothstep(0.45, 0.2, h);
        col = mix(col, mix(vec3(0.55, 0.28, 0.35), vec3(1.0, 0.62, 0.38), pow(s, 2.0)), band * 0.75);
        col += vec3(1.0, 0.86, 0.55) * (smoothstep(0.9965, 0.9985, s) * 2.5 + pow(s, 140.0) * 0.8);
        gl_FragColor = vec4(col, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), mat); m.renderOrder = -10;
  return { mesh: m, update(t) { mat.uniforms.t.value = t; } };
}
function stormSky() {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform float flash; varying vec3 vP; ${NOISE}
      void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(vec3(0.33, 0.37, 0.42), vec3(0.15, 0.17, 0.21), pow(h, 0.6));
        vec2 q = d.xz / max(d.y + 0.12, 0.05);
        float c = fbm(vec3(q * 0.9 + vec2(t * 0.05, t * 0.032), t * 0.02)); float c2 = fbm(vec3(q * 2.2 - vec2(t * 0.08, 0.0), 3.0));
        float dark = smoothstep(0.35, 0.8, c * 0.7 + c2 * 0.3);
        col = mix(col, vec3(0.08, 0.09, 0.11), dark * 0.75 * smoothstep(0.0, 0.25, h));
        col += vec3(0.75, 0.8, 0.95) * flash * (0.35 + 0.65 * (1.0 - dark)) * (0.4 + h);
        gl_FragColor = vec4(col, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), mat); m.renderOrder = -10;
  return { mesh: m, update(t, flash) { mat.uniforms.t.value = t; mat.uniforms.flash.value = flash; } };
}

// ---------------------------------------------------------------- Regen: Striche in einem Kasten um den Spieler, im Shader bewegt
function rainMesh(n = 2200) {
  const pos = new Float32Array(n * 2 * 3), end = new Float32Array(n * 2), sd = new Float32Array(n * 2 * 3);
  for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); for (let k = 0; k < 2; k++) { const j = i * 2 + k; end[j] = k; sd[j * 3] = a; sd[j * 3 + 1] = b; sd[j * 3 + 2] = c; } }   // beide Enden eines Tropfens teilen ihre Zufallswerte
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.BufferAttribute(end, 1)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, cam: { value: V() }, flash: { value: 0 } },
    vertexShader: `uniform float t; uniform vec3 cam; attribute float e; attribute vec3 sd; varying float vA;
      void main(){ float B = 34.0; vec3 p; p.x = cam.x + (fract(sd.x - cam.x / B) - 0.5) * B; p.z = cam.z + (fract(sd.y - cam.z / B) - 0.5) * B;
        float y = fract(sd.z - t * (0.75 + sd.x * 0.25)) * 26.0; p.y = cam.y - 8.0 + y; vec3 dir = normalize(vec3(0.18, -1.0, 0.08));
        p -= dir * e * (0.6 + sd.y * 0.5); vA = (0.22 + sd.z * 0.18) * smoothstep(0.0, 2.0, y) * smoothstep(26.0, 22.0, y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float flash; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.72, 0.78, 0.88) + flash * 0.4, vA); }' });
  const m = new THREE.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = 5;
  return { mesh: m, mat };
}

// ---------------------------------------------------------------- Vorbereiten (vor dem Aufbau der festen Teile): zusätzliche Kerzen und Lichtquellen bei Nacht
// Gibt die Lichtquellen zurück: [{ x, y, z, c, k }]  (y = Höhe über dem Boden)
export function prepareMood1(L, H, r) {
  const M = moodOf(L), src = [];
  // Zusätzliche Dinge nur auf freie Plätze stellen (eigene Liste, damit ein erneuter Aufbau derselben Karte dasselbe ergibt)
  const T = L.taken, own = T && new Footprints(T.table); T?.sync(L.col, /prop/);
  for (const t of L.traps || []) own?.add(own.rect(t.x, t.z, 0.85, 0.85));
  const place = (e, reach = 1.2) => { if (T && !T.fit(e, reach, 0.04, (x, z) => L.pathDist(x, z) > 1.5, own)) return null; own?.add(T.of(e.n, e.x, e.z, e.rot, e.s)); L.statics.push(e); return e; };
  // Laternen und Fackeln: Lichtpfützen am Abend, in der Nacht und im Gewitter
  if (M.pool) { for (const l of L.lanterns) src.push({ x: l.x + Math.cos(-l.rot) * 0.82, z: l.z + Math.sin(-l.rot) * 0.82, y: 2.5, c: 0xffb060, k: 1 }); for (const t of [...(L.torches || []), ...(L.fackeln || [])]) src.push({ x: t.x, z: t.z, y: t.y, c: 0xff9040, k: 1 }); }
  if (L.variant === 'herbst') {
    // Erntezeit: Apfelkisten, Fässer und Garbenhaufen an den Häusern, Vogelscheuchen auf der Wiese, mehr Pilze im Wald
    for (const h of L.houses) { for (let k = 0; k < 3; k++) { const [x, z] = h.toW((r() < 0.5 ? -1 : 1) * (h.w / 2 + 0.8 + r() * 0.6), (r() - 0.5) * h.l * 0.7); const e = place({ n: ['BarrelApples', 'FarmCrateApple', 'FarmCrateCarrot'][k], x, z, rot: r() * 6, s: 1.2, dy: 0 }); if (e) L.col?.addCircle(e.x, e.z, 0.42, 'prop'); } }
    for (let i = 0, n = 0; i < 500 && n < 12; i++) { const a = r() * 6.283, d = 20 + Math.sqrt(r()) * (L.R - 32), x = Math.cos(a) * d, z = Math.sin(a) * d; if (L.forest(x, z) > 0.2 || L.pathDist(x, z) < 3) continue;
      { const e = place({ n: 'Dummy', x, z, rot: r() * 6, s: 1.1, dy: 0 }); if (e) L.col?.addCircle(e.x, e.z, 0.3, 'prop'); } for (let k = 0; k < 5; k++) L.wheat.push({ n: 'Grass_Wheat', x: x + (r() - 0.5) * 3, z: z + (r() - 0.5) * 3, rot: r() * 6, s: 1.2 + r() * 0.4 }); n++; }
    for (let i = 0, n = 0; i < 2400 && n < 300; i++) { const a = r() * 6.283, d = 10 + Math.sqrt(r()) * (L.R - 22), x = Math.cos(a) * d, z = Math.sin(a) * d; if (L.forest(x, z) < 0.4 || L.pathDist(x, z) < 1.5) continue; L.small.push({ n: ['Mushroom_Laetiporus', 'Mushroom_RedCap', 'Mushroom_Oyster', 'Mushroom_Common'][Math.floor(r() * 4)], x, z, rot: r() * 6, s: 0.9 + r() * 0.9 }); n++; }
    // Laub auf dem Boden: unter Bäumen dicht, auf der Wiese verstreut
    const leaves = L.trees.filter(t => Math.hypot(t.x, t.z) < L.R + 4);
    return { M, src, paint(g, px, pm) { const col = ['rgba(214,96,26,0.75)', 'rgba(236,160,40,0.7)', 'rgba(170,52,24,0.7)', 'rgba(120,70,30,0.6)', 'rgba(230,190,70,0.6)'];
      for (const t of leaves) for (let k = 0; k < 26; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 4.2 * (t.s || 1); g.fillStyle = col[Math.floor(r() * col.length)]; g.beginPath(); g.ellipse(px(t.x + Math.cos(a) * d), px(t.z + Math.sin(a) * d), (0.18 + r() * 0.16) * pm, (0.09 + r() * 0.07) * pm, r() * 3, 0, 6.3); g.fill(); }
      for (let i = 0; i < 17000; i++) { const x = (r() - 0.5) * L.R * 2.15, z = (r() - 0.5) * L.R * 2.15; g.fillStyle = col[i % col.length]; g.beginPath(); g.ellipse(px(x), px(z), (0.14 + r() * 0.12) * pm, (0.07 + r() * 0.05) * pm, r() * 3, 0, 6.3); g.fill(); } } };
  }
  if (L.variant === 'gewitter') {
    // Vom Blitz getroffen: zwei Bäume brennen (verkohlt, mit Glut und Rauch); Pfützen auf Wegen und in Senken
    const burn = []; for (let i = 0; i < 200 && burn.length < 2; i++) { const t = L.trees[Math.floor(r() * L.trees.length)]; if (!t || Math.hypot(t.x, t.z) > L.R - 10 || L.pathDist(t.x, t.z) > 14 || burn.some(b => Math.hypot(b.x - t.x, b.z - t.z) < 40) || /Pine/.test(t.n)) continue; t.n = 'DeadTree_2'; burn.push(t); }
    return { M, src, burn, paint(g, px, pm) {
      for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az); for (let t = r() * 6; t < len; t += 5 + r() * 9) { const x = ax + (bx - ax) * t / len + (r() - 0.5) * 2, z = az + (bz - az) * t / len + (r() - 0.5) * 2, rx = (0.6 + r() * 1.1) * pm, rz = rx * (0.5 + r() * 0.4), a = r() * 3;
        g.fillStyle = 'rgba(60,70,82,0.55)'; g.beginPath(); g.ellipse(px(x), px(z), rx * 1.15, rz * 1.15, a, 0, 6.3); g.fill(); g.fillStyle = 'rgba(120,140,160,0.55)'; g.beginPath(); g.ellipse(px(x), px(z), rx, rz, a, 0, 6.3); g.fill(); g.fillStyle = 'rgba(200,215,230,0.35)'; g.beginPath(); g.ellipse(px(x) - rx * 0.25, px(z) - rz * 0.2, rx * 0.35, rz * 0.25, a, 0, 6.3); g.fill(); } }
      for (const b of burn) { const gr = g.createRadialGradient(px(b.x), px(b.z), 0, px(b.x), px(b.z), 5 * pm); gr.addColorStop(0, 'rgba(20,16,14,0.85)'); gr.addColorStop(1, 'rgba(20,16,14,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(b.x), px(b.z), 5 * pm, 0, 6.3); g.fill(); } } };
  }
  if (L.variant !== 'nacht') return { M, src };
  const doorOf = (h) => h.toW(h.type === 'C' ? 1 : 0, h.l / 2 + 1.35);   // vor der Tür, vor der Bank unter dem Fenster
  // Lichtschein in der Mitte der Flammen einer Kerzengruppe (Kits nennen die Dochte in lib[n].licht), auch bei den Kerzen, die schon in der Karte stehen
  const schein = (e) => { const D = lib[e.n]?.licht, n = D?.length || 1, m = D ? D.reduce((a, d) => [a[0] + d[0] / n, a[1] + d[1] / n, a[2] + d[2] / n], [0, 0, 0]) : [0, 0.7, 0], c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0), k = e.s || 1;
    src.push({ x: e.x + (m[0] * c + m[2] * s) * k, z: e.z + (-m[0] * s + m[2] * c) * k, y: D ? (m[1] + 0.08) * k + (e.dy || 0) : m[1], c: 0xffa848, k: 0.7 }); };
  for (const e of L.statics) if (/^Candles_/.test(e.n) && !(e.dy > 1)) schein(e);
  // Kerzen an jeder Haustür, an den Türmen und am Steinkreis
  const candle = (x, z, rot, big) => { const e = place({ n: big ? 'Candles_2' : 'Candles_1', x, z, rot, s: big ? 1.2 : 1.0, dy: 0 }); if (e) schein(e); };
  for (const h of L.houses) { const [dx, dz] = doorOf(h); const c = Math.cos(h.rot), s = Math.sin(h.rot); for (const sd of [-1, 1]) candle(dx + sd * 0.95 * c, dz - sd * 0.95 * s, r() * 6, sd > 0); }
  for (const T of L.towers) { const [x, z] = T.toW(2.4, 3.4); candle(x, z, r() * 6, true); }
  if (L.grove) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5; candle(L.grove.x + Math.cos(a) * 4.6, L.grove.z + Math.sin(a) * 4.6, r() * 6, i % 2 === 0); }
  // Kerzengruppen und kleine Lichter am Wegrand, ungefähr alle 20 m
  for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az);
    for (let t = 8 + r() * 10; t < len; t += 16 + r() * 12) { const ux = (bx - ax) / len, uz = (bz - az) / len, sd = r() < 0.5 ? -1 : 1, d = 2.0 + r() * 0.6, x = ax + ux * t - uz * d * sd, z = az + uz * t + ux * d * sd;
      if (L.pathDist(x, z) < 1.6 || Math.hypot(x, z) > L.R - 4 || (L.pond && Math.hypot(x - L.pond.x, z - L.pond.z) < L.pond.r + 1.5)) continue; candle(x, z, r() * 6, r() < 0.4); } }
  // Leuchtpilze im Wald (blaugrün)
  for (let i = 0, n = 0; i < 1800 && n < 130; i++) { const a = r() * 6.283, d = 12 + Math.sqrt(r()) * (L.R - 22), x = Math.cos(a) * d, z = Math.sin(a) * d; if (L.forest(x, z) < 0.45 || L.pathDist(x, z) < 1.5) continue; L.small.push({ n: 'Mushroom_Common', x, z, rot: r() * 6, s: 1.2 + r() * 0.6 }); src.push({ x, z, y: 0.35, c: 0x48f0d0, k: 0.35, cold: true }); n++; }
  const wisps = []; for (let i = 0, n = 0; i < 900 && n < 44; i++) { const a = r() * 6.283, d = 15 + Math.sqrt(r()) * (L.R - 27), x = Math.cos(a) * d, z = Math.sin(a) * d; if (L.forest(x, z) < 0.35) continue; wisps.push({ x, z, ph: r() * 6.28, rad: 2 + r() * 4 }); n++; }
  for (const m of L.landmarks || []) if (m.k === 'sonnenmal') src.push({ x: m.x, z: m.z, y: 1.9, c: 0xb890ff, k: 0.8, cold: true });
  if (L.pond) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; src.push({ x: L.pond.x + Math.cos(a) * L.pond.r * 0.6, z: L.pond.z + Math.sin(a) * L.pond.r * 0.6, y: 1.2, c: 0x8ab8ff, k: 0.4, cold: true }); }
  return { M, src, wisps };
}

// ---------------------------------------------------------------- Aufbauen (nach dem Boden)
// ctx: { group, scene, Q, H, sky (Standardhimmel), clouds, birds, hemi, sun, ground, groundMat, lanternGlow }
export function buildMood1(L, prep, ctx) {
  const { M, src } = prep, { group, Q, H } = ctx, v = L.variant;
  let sky = null, rain = null, flash = 0, nextBolt = 4 + Math.random() * 6, bolt = null, boltT = 0, leafAcc = 0, flyAcc = 0, thunder = [];
  const lights = [], tmp = V();
  ctx.hemi.color.set(M.hemi[0]); ctx.hemi.groundColor.set(M.hemi[1]); ctx.hemi.intensity = M.hemi[2];
  ctx.sun.color.set(M.sun[0]); ctx.sun.intensity = M.sun[1]; if (M.dir) ctx.sun.position.set(...M.dir).multiplyScalar(100);
  const Z = ctx.zelt; if (Z?.licht) { ctx.sun.position.set(...Z.licht.dir).multiplyScalar(100); ctx.sun.intensity *= Z.licht.k; }   // der Mond steht tiefer, damit man ihn beim Laufen sieht
  if (Z || M.clouds == null) ctx.clouds.visible = false; else ctx.clouds.material.color.set(M.clouds);
  if (!M.birds) ctx.birds.visible = false;
  const baseHemi = M.hemi[2], baseSun = ctx.sun.intensity, neuesWetter = hatHimmel(['dunst']);

  if (v === 'herbst' && !Z) { sky = sunsetSky(); ctx.sky.visible = false; group.add(sky.mesh); }
  if (v === 'gewitter') { if (!Z) { sky = stormSky(); ctx.sky.visible = false; group.add(sky.mesh); } if (!neuesWetter) { rain = rainMesh(Math.round(1400 + 1200 * Q)); group.add(rain.mesh); }
    if (ctx.clouds.visible) { ctx.clouds.scale.set(1, 0.7, 1); }
    if (!neuesWetter) bolt = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0, fog: false })); if (bolt) { bolt.frustumCulled = false; group.add(bolt); } }
  if (v === 'nacht' && !Z) { ctx.sky.visible = false; sky = makeNightSky(V(0, 0, 0), 430); group.add(sky.group); }
  if (M.pool && src.length) {
    // Lichtpfützen auf dem Boden (selbstleuchtend, wirken also unabhängig vom schwachen Mondlicht)
    const TEX = 1024, SIZE = 300, px = (q) => (q / SIZE + 0.5) * TEX, pm = TEX / SIZE, cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, TEX, TEX); g.globalCompositeOperation = 'lighter';
    for (const s of src) { const col = new THREE.Color(s.c), rad = (s.cold ? 2.2 : s.win ? 3.2 : s.k > 0.9 ? 7 : 4.2) * pm, a = (s.cold ? 0.22 : 0.42 * s.k) * M.pool; const gr = g.createRadialGradient(px(s.x), px(s.z), 0, px(s.x), px(s.z), rad);
      gr.addColorStop(0, `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(s.x), px(s.z), rad, 0, 6.3); g.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    ctx.groundMat.emissive = new THREE.Color(0xffffff); ctx.groundMat.emissiveMap = tex; ctx.groundMat.needsUpdate = true;
    // Leuchtpunkte an allen Kerzen und Pilzen
    const pos = [], col = []; for (const s of src) { if (s.win) continue; pos.push(s.x, H(s.x, s.z) + s.y, s.z); const c = new THREE.Color(s.c); col.push(c.r, c.g, c.b); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const pts = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.9, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(pts); ctx.nightGlow = pts;
    // Echte Lichter: ein kleiner Vorrat wandert zu den Lichtquellen in der Nähe des Spielers (feste Anzahl, damit nichts neu übersetzt werden muss)
    for (let i = 0; i < (v === 'nacht' ? (Q >= 1 ? 4 : 2) : (Q >= 1 ? 3 : 2)); i++) { const pl = new THREE.PointLight(0xffa850, 0, 11, 1.6); group.add(pl); lights.push(pl); }
    if (v === 'nacht') { const hand = new THREE.PointLight(0xb8c4ff, 3.4, 12, 1.3); group.add(hand); lights.hand = hand; }   // Lichtschein um den Spieler: Gegner im Wald bleiben erkennbar
  }
  // Nacht: Irrlichter im Wald (blau schimmernde Punkte, die langsam kreisen)
  let wispPts = null; if (v === 'nacht' && prep.wisps?.length && !neuesWetter) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(prep.wisps.length * 3), 3)); wispPts = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, size: 1.1, color: 0x8ad0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); wispPts.frustumCulled = false; group.add(wispPts); }
  // Gewitter: brennende Bäume (Feuerschein wandert zum nächsten)
  let burnLight = null; if (v === 'gewitter' && prep.burn?.length) { burnLight = new THREE.PointLight(0xff7a2a, 0, 16, 1.4); group.add(burnLight); }
  let assignT = 0;
  // Wetter (wetter.js), sobald die Himmelsbilder da sind; sonst das einfache von früher
  const W = hatHimmel(['dunst']) ? new Wetter(group, { leicht: istLeicht(), wind: { tag: [0.9, 0.4], nacht: [0.35, 0.15], herbst: [1.3, 0.6], gewitter: [2.7, 1.2] }[v] || [0.9, 0.4], sonne: Z?.licht?.dir || Z?.S.himmel.sonne?.dir || M.dir || [-0.45, 0.62, -0.64] }) : null; let blitze = null;
  if (W) {
    if (v === 'tag') W.staub({ n: 240, farbe: [1.0, 0.94, 0.72], hell: 1.6 }).schirmchen({ n: 40 });
    else if (v === 'herbst') W.laub().staub({ n: 240, farbe: [1.0, 0.76, 0.42], hell: 1.9 }).gluehwuermchen({ n: 26, farbe: [1.0, 0.86, 0.30] }).schwaden({ n: 16, farbe: [0.93, 0.66, 0.47], dichte: 0.26, hoehe: 1.5 });
    else if (v === 'nacht') W.gluehwuermchen({ n: 95 }).staub({ n: 150, farbe: [0.62, 0.74, 1.0], hell: 0.9, dichte: 0.35 }).schwaden({ n: 26, farbe: [0.20, 0.26, 0.46], dichte: 0.42, hoehe: 1.8, licht: 0.35 });
    else if (v === 'gewitter') { W.regen().schwaden({ n: 20, farbe: [0.40, 0.45, 0.52], dichte: 0.34, hoehe: 1.7, zug: 0.45, licht: 0.35 }); blitze = new Blitzwerk(group, istLeicht()); if (prep.burn?.length) W.brand(prep.burn.map(b => ({ x: b.x, y: H(b.x, b.z) + 0.6, z: b.z, h: 5.2 * (b.s || 1) }))); }
    if (v === 'nacht' && prep.wisps?.length) W.irrlichter(prep.wisps.map(w => ({ x: w.x, y: H(w.x, w.z), z: w.z, ph: w.ph, rad: w.rad })));
  }
  return {
    wetter: W, get blitze() { return blitze; }, foliage: M.fol,
    windSpeed: v === 'gewitter' ? 1.9 : v === 'herbst' ? 1.2 : 1,
    update(dt, t, camPos, fx) {
      if (v === 'nacht') sky?.update(dt, t, 1); Z?.update(dt, t, camPos, blitze ? flash : flash * (globalThis.RW_FLASH ?? 1));
      if (sky?.group) sky.group.position.set(camPos.x, 0, camPos.z); else if (sky?.mesh) { sky.mesh.position.set(camPos.x, 0, camPos.z); }
      if (v === 'herbst') sky?.update(t);
      const boe = v === 'gewitter' ? Math.max(0, Math.sin(t * 0.23) + Math.sin(t * 0.61 + 1) * 0.6) * 0.45 : v === 'herbst' ? Math.max(0, Math.sin(t * 0.31)) * 0.5 : 0;
      if (blitze) {   // Einschlag mit Donner oder nur Wetterleuchten in den Wolken
        nextBolt -= dt; if (nextBolt <= 0) { nextBolt = 5 + Math.random() * 9; const a = Math.random() * 6.283;
          if (Math.random() < 0.38) { blitze.wetterleuchten(V(Math.cos(a), 0.25 + Math.random() * 0.5, Math.sin(a))); thunder.push({ k: 2.2 + Math.random() * 1.5 }); nextBolt *= 0.6; }
          else { const d = 45 + Math.random() * 110, gx = camPos.x + Math.cos(a) * d, gz = camPos.z + Math.sin(a) * d, zu = V(gx, H(gx, gz), gz), von = V(gx + (Math.random() - 0.5) * 70, 135, gz + (Math.random() - 0.5) * 70); blitze.schlag(von, zu); blitze.dir[0].copy(von).sub(camPos).normalize(); thunder.push({ k: d / 120 + 0.25 }); } }
        flash = blitze.update(dt, Z?.zelt); ctx.hemi.intensity = baseHemi + flash * 3.2; ctx.sun.intensity = baseSun + flash * 2.5;
        for (const th of thunder) { th.k -= dt; if (th.k <= 0) sfx('lightning'); } thunder = thunder.filter(th => th.k > 0);
      }
      if (W) { W.lichter(lights); W.update(dt, t, camPos, { blitz: flash, boe }); }
      if (v === 'gewitter' && !blitze) {
        sky?.update(t, flash * (globalThis.RW_FLASH ?? 1)); rain.mat.uniforms.t.value = t; rain.mat.uniforms.cam.value.copy(camPos); rain.mat.uniforms.flash.value = flash;
        nextBolt -= dt;
        if (nextBolt <= 0) { nextBolt = 6 + Math.random() * 10; flash = 1; boltT = 0.32;
          const a = Math.random() * 6.283, d = 45 + Math.random() * 110, gx = camPos.x + Math.cos(a) * d, gz = camPos.z + Math.sin(a) * d, pts = []; let x = gx + (Math.random() - 0.5) * 30, z = gz + (Math.random() - 0.5) * 30;
          for (let y = 150; y > H(gx, gz); y -= 8 + Math.random() * 10) { pts.push(V(x, y, z)); x += (Math.random() - 0.5) * 9; z += (Math.random() - 0.5) * 9; } pts.push(V(gx, H(gx, gz), gz));
          bolt.geometry.dispose(); bolt.geometry = new THREE.BufferGeometry().setFromPoints(pts); bolt.material.opacity = 1;
          thunder.push({ k: d / 120 + 0.25 }); }
        if (boltT > 0) { boltT -= dt; if (boltT < 0.2 && boltT > 0.12) flash = Math.max(flash, 0.7); bolt.material.opacity = Math.max(0, boltT / 0.32) * (0.6 + Math.random() * 0.4); }
        flash = Math.max(0, flash - dt * 4.5); const fl = flash * (globalThis.RW_FLASH ?? 1);
        ctx.hemi.intensity = baseHemi + fl * 3.2; ctx.sun.intensity = baseSun + fl * 2.5;
        for (const th of thunder) { th.k -= dt; if (th.k <= 0) sfx('lightning'); } thunder = thunder.filter(th => th.k > 0);
        if (fx && Math.random() < dt * 9) { const a = Math.random() * 6.283, d = 1 + Math.random() * 9; tmp.set(camPos.x + Math.cos(a) * d, 0, camPos.z + Math.sin(a) * d); tmp.y = H(tmp.x, tmp.z) + 0.05; fx.emit(tmp, 2, 0xc8d4e4, { speed: 0.9, life: 0.25, gravity: 6, spread: 1, dir: V(0, 1, 0) }); }   // Spritzer auf dem Boden
      }
      if (v === 'herbst' && fx && !W) {   // fallendes Laub
        leafAcc += dt * 7; while (leafAcc > 1) { leafAcc--; const a = Math.random() * 6.283, d = 2 + Math.random() * 13; tmp.set(camPos.x + Math.cos(a) * d, 0, camPos.z + Math.sin(a) * d); if (L.forest(tmp.x, tmp.z) < 0.2 && Math.random() < 0.6) continue; tmp.y = H(tmp.x, tmp.z) + 4 + Math.random() * 4;
          fx.emit(tmp, 1, [0xe0601a, 0xf0a028, 0xb8301a, 0xd88a2a][Math.floor(Math.random() * 4)], { speed: 0.5, life: 3.2, gravity: 0.9, drag: 0.6, spread: 1, jitter: 0.4 }); }
      }
      if (wispPts) { const P = wispPts.geometry.attributes.position; prep.wisps.forEach((w, i) => { const a = t * 0.25 + w.ph, x = w.x + Math.cos(a) * w.rad, z = w.z + Math.sin(a * 1.3) * w.rad; P.setXYZ(i, x, H(x, z) + 1.3 + Math.sin(t * 0.8 + w.ph) * 0.5, z); }); P.needsUpdate = true; wispPts.material.size = 1.0 + Math.sin(t * 2.3) * 0.15; }
      if (burnLight) { let best = null, bd = 1e9; for (const b of prep.burn) { const d = Math.hypot(b.x - camPos.x, b.z - camPos.z); if (d < bd) { bd = d; best = b; } }
        burnLight.position.set(best.x, H(best.x, best.z) + 3, best.z); burnLight.intensity = bd < 50 ? 14 + Math.sin(t * 13) * 3 + Math.sin(t * 29) * 2 : 0;
        if (fx && !W && bd < 60 && Math.random() < dt * 30) { const y = H(best.x, best.z); fx.emit(tmp.set(best.x + (Math.random() - 0.5) * 2, y + 1.5 + Math.random() * 3.5, best.z + (Math.random() - 0.5) * 2), 1, Math.random() < 0.5 ? 0xff6a14 : 0xffb030, { speed: 0.8, life: 0.9, gravity: -2.5, spread: 1 }); if (Math.random() < 0.3) fx.emit(tmp.set(best.x, y + 5, best.z), 1, 0x3a3836, { speed: 0.6, life: 2.5, gravity: -1.2, spread: 1 }); } }
      if ((v === 'nacht' || v === 'herbst') && !W) {   // Glühwürmchen (abends weniger)
        if (fx) { flyAcc += dt * (v === 'nacht' ? 4.5 : 1.6); while (flyAcc > 1) { flyAcc--; const a = Math.random() * 6.283, d = 2 + Math.random() * 12; tmp.set(camPos.x + Math.cos(a) * d, 0, camPos.z + Math.sin(a) * d); tmp.y = H(tmp.x, tmp.z) + 0.4 + Math.random() * 1.6; fx.emit(tmp, 1, Math.random() < 0.65 ? 0xffe070 : 0xd8ff7a, { speed: 0.12, life: 3.2, gravity: -0.05, spread: 1 }); } }
      }
      if (lights.length) {
        assignT -= dt;
        if (assignT <= 0) { assignT = 0.35; const near = src.filter(s => !s.cold).map(s => [s, (s.x - camPos.x) ** 2 + (s.z - camPos.z) ** 2]).sort((a, b) => a[1] - b[1]);
          lights.forEach((pl, i) => { const s = near[i]?.[0]; if (!s || near[i][1] > 30 * 30) { pl.intensity = 0; pl.userData.s = null; return; } pl.userData.s = s; pl.color.set(s.c); pl.position.set(s.x, H(s.x, s.z) + s.y + 0.15, s.z); }); }
        for (const pl of lights) { const s = pl.userData.s; if (s) pl.intensity = (s.k > 0.9 ? 9 : 5) * (0.55 + 0.45 * M.pool) * (0.9 + Math.sin(t * 13 + s.x) * 0.06 + Math.sin(t * 7.3 + s.z) * 0.05); }
        if (lights.hand) lights.hand.position.set(camPos.x, camPos.y + 0.4, camPos.z);
        if (ctx.nightGlow) ctx.nightGlow.material.size = 0.9 + Math.sin(t * 8) * 0.05;
      }
    },
  };
}
