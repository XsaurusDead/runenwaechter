// Ebene 1: baut aus dem Layout die sichtbare Welt.
import * as THREE from 'three';
import { lib, instantiate, StaticBatch, Scatter, updateChunks } from './assets.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';

const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, ...x });
const up = new THREE.Vector3(0, 1, 0);
function mtx(x, y, z, rot = 0, s = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), new THREE.Vector3(s, s, s)); }

// Vereinfachte Fern-Bäume (wenige Dreiecke, Farbe pro Ecke)
const FERN = {
  CommonTree: [0x3f7a2c, 'laub'], Birch: [0x9cba4a, 'laub'], Pine: [0x2f6a34, 'nadel'], CherryBlossom: [0xc06ad8, 'laub'], TwistedTree: [0x8a1c1c, 'laub'], DeadTree: [0x4a4038, 'tot'],
};
const fernMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function colored(geo, color, darkBottom = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count; const c = new Float32Array(n * 3); const col = new THREE.Color(color);
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  for (let i = 0; i < n; i++) { const k = 1 - darkBottom * (1 - (g.attributes.position.getY(i) - y0) / (y1 - y0 || 1)); c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
function mergeGeos(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); out.computeBoundingBox(); return out;
}
function registerFernTrees() {
  for (const name of Object.keys(lib)) {
    const kind = Object.keys(FERN).find(k => name.startsWith(k)); if (!kind || name.endsWith('_fern')) continue;
    const [color, type] = FERN[kind]; const b = lib[name].box; const h = b.max.y, w = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5;
    const cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2;
    const parts = [colored(new THREE.CylinderGeometry(0.12 * w, 0.2 * w, h * 0.6, 5).translate(0, h * 0.3, 0), type === 'tot' ? 0x3a322c : 0x5a4030)];
    if (type === 'laub') for (const [ox, oy, oz, s] of [[0, 0.72, 0, 1], [0.35, 0.62, 0.2, 0.7], [-0.3, 0.6, -0.25, 0.75]]) parts.push(colored(new THREE.IcosahedronGeometry(w * 0.62 * s, 0).scale(1, 0.85, 1).translate(cx * 0.5 + ox * w, oy * h, cz * 0.5 + oz * w), color, 0.45));
    else if (type === 'nadel') { parts.push(colored(new THREE.ConeGeometry(w * 0.75, h * 0.6, 6).translate(0, h * 0.5, 0), color, 0.4)); parts.push(colored(new THREE.ConeGeometry(w * 0.5, h * 0.42, 6).translate(0, h * 0.8, 0), color, 0.3)); }
    else for (const [rx, rz] of [[0.7, 0.2], [-0.5, 0.5], [0.1, -0.7]]) parts.push(colored(new THREE.CylinderGeometry(0.03 * w, 0.07 * w, h * 0.45, 4).translate(0, h * 0.22, 0).rotateZ(rx).rotateX(rz).translate(0, h * 0.55, 0), 0x3a322c));
    const geo = mergeGeos(parts);
    lib[name + '_fern'] = { parts: [{ geo, mat: fernMat }], box: geo.boundingBox };
  }
}

function skyDome() {
  return new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0);
      vec3 col = mix(vec3(0.78,0.89,0.97), vec3(0.20,0.47,0.86), pow(h, 0.55));
      vec3 sun = normalize(vec3(-0.45, 0.62, -0.64)); float s = max(dot(d, sun), 0.0);
      col += vec3(1.0,0.9,0.7) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.18);
      gl_FragColor = vec4(col, 1.0); }` }));
}

export function buildWorld1(L, scene, Q = 1) {
  const r = makeRng(L.seed ^ 0x77aa);
  const group = new THREE.Group(); scene.add(group);
  const H = L.heightAt;
  registerFernTrees();
  scene.fog = new THREE.Fog(0xbfd9ee, 45 * Q, 120 + 90 * Q);
  scene.background = new THREE.Color(0xbfd9ee);
  const sky = skyDome(); sky.renderOrder = -10; group.add(sky);

  // ---- Wolken (ein Mesh)
  { const parts = []; const base = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 24; i++) { const a = r() * Math.PI * 2, d = 150 + r() * 240, cx = Math.cos(a) * d, cy = 70 + r() * 50, cz = Math.sin(a) * d, sc = 6 + r() * 8, n = 4 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) { const g = base.clone().scale((1.6 + r() * 1.6) * sc, (0.8 + r() * 0.6) * sc, (1.3 + r()) * sc).translate(cx + ((k - n / 2) * 1.5 + r()) * sc, cy + r() * 0.8 * sc, cz + (r() * 2 - 1) * sc); parts.push(colored(g, 0xffffff, 0.22)); } }
    const m = new THREE.Mesh(mergeGeos(parts.map(p => { p.computeVertexNormals(); return p; })), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); group.add(m); }

  // ---- Licht
  group.add(new THREE.HemisphereLight(0xd8e8ff, 0x6f7f4a, 1.55));
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.position.set(L.sun.x, L.sun.y, L.sun.z).multiplyScalar(100); group.add(sun);

  // ---- Bodentextur: Wiese, Wege, Erde, gemalte Schatten
  const TEX = 2048, SIZE = 300, px = (v) => (v / SIZE + 0.5) * TEX, pm = TEX / SIZE;
  const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
  g.fillStyle = '#4f8a34'; g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 22000; i++) { const x = r() * TEX, y = r() * TEX, rad = 3 + r() * 22; g.fillStyle = ['rgba(70,128,44,0.35)', 'rgba(120,170,64,0.3)', 'rgba(52,104,40,0.35)', 'rgba(160,178,78,0.2)'][i % 4]; g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 6.3); g.fill(); }
  // Waldboden dunkler
  for (let i = 0; i < 5000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE; const f = L.forest(x, z); if (f < 0.3) continue; g.fillStyle = `rgba(40,70,34,${0.25 * f})`; g.beginPath(); g.arc(px(x), px(z), (3 + r() * 5) * pm, 0, 6.3); g.fill(); }
  // Erde um Häuser, Lager, Tor
  const dirt = (x, z, rad, col = 'rgba(150,128,88,0.55)') => { const gr = g.createRadialGradient(px(x), px(z), rad * pm * 0.3, px(x), px(z), rad * pm); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(150,128,88,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(x), px(z), rad * pm, 0, 6.3); g.fill(); };
  for (const h of L.houses) dirt(h.x, h.z, 8);
  dirt(L.hamlet.x, L.hamlet.z, 9); dirt(L.camp.x, L.camp.z, L.camp.r + 4, 'rgba(110,92,70,0.8)'); dirt(L.gate.x, L.gate.z + 8, 12, 'rgba(120,118,110,0.6)'); dirt(L.grove.x, L.grove.z, 8, 'rgba(140,150,110,0.5)'); dirt(L.start.x, L.start.z, 5);
  dirt(L.pond.x, L.pond.z, L.pond.r + 3, 'rgba(96,110,70,0.8)');
  g.fillStyle = 'rgba(190,170,80,0.5)'; g.fillRect(px(L.field.x0), px(L.field.z0), (L.field.x1 - L.field.x0) * pm, (L.field.z1 - L.field.z0) * pm);
  // Wege
  const drawPaths = (w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => { if (!i) g.moveTo(px(x), px(z)); else { const [ax, az] = p[i - 1]; g.quadraticCurveTo(px(ax), px(az), px((ax + x) / 2), px((az + z) / 2)); } }); g.lineTo(px(p.at(-1)[0]), px(p.at(-1)[1])); g.stroke(); } };
  drawPaths(4.6, 'rgba(120,135,70,0.5)'); drawPaths(3.2, '#a08a5c'); drawPaths(2.4, '#b39a68');
  for (let i = 0; i < 5000; i++) { const x = (r() - 0.5) * 230, z = (r() - 0.5) * 230; if (L.pathDist(x, z) > 1.5) continue; g.fillStyle = r() < 0.5 ? 'rgba(140,118,80,0.5)' : 'rgba(190,170,125,0.5)'; g.beginPath(); g.arc(px(x), px(z), 1 + r() * 2.5, 0, 6.3); g.fill(); }
  // Gemalte Schatten (Sonne steht im Nordwesten -> Schatten fallen nach Südosten)
  const sx = -L.sun.x / L.sun.y, sz = -L.sun.z / L.sun.y;
  const shadow = (x, z, rx, rz, h, a = 0.34) => { const cx = px(x + sx * h * 0.5), cz = px(z + sz * h * 0.5), rad = Math.max(rx, rz) * pm; const gr = g.createRadialGradient(cx, cz, rad * 0.2, cx, cz, rad); gr.addColorStop(0, `rgba(20,40,30,${a})`); gr.addColorStop(1, 'rgba(20,40,30,0)'); g.fillStyle = gr; g.save(); g.translate(cx, cz); g.rotate(Math.atan2(sz, sx)); g.scale(1 + h * 0.12, rz / Math.max(rx, rz)); g.beginPath(); g.arc(0, 0, rad, 0, 6.3); g.fill(); g.restore(); };
  for (const t of L.trees) { const b = lib[t.n]?.box; if (!b) continue; const w = (b.max.x - b.min.x) * 0.5 * t.s; shadow(t.x, t.z, w * 1.15, w * 1.05, b.max.y * t.s * 0.55, t.n.startsWith('Dead') ? 0.16 : 0.36); }
  for (const h of L.houses) shadow(h.x, h.z, h.l * 0.9, h.w * 0.85, 5, 0.42);
  for (const k of L.rocks) shadow(k.x, k.z, 1.8 * k.s, 1.6 * k.s, 1.2 * k.s, 0.3);
  for (const b of L.bushes) shadow(b.x, b.z, 1.3 * b.s, 1.2 * b.s, 0.8, 0.26);
  shadow(L.tower.x, L.tower.z, 5, 4, 9, 0.42); shadow(L.gate.x, L.gate.z, 12, 5, 4, 0.4);
  const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, 110, 110).rotateX(-Math.PI / 2);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); geo.computeVertexNormals(); }
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: gt })); ground.matrixAutoUpdate = false; group.add(ground);
  const far = new THREE.Mesh(new THREE.RingGeometry(140, 470, 48).rotateX(-Math.PI / 2), lam(0x4f8a34)); far.position.y = 6; group.add(far);
  { const parts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + r() * 0.3, d = 210 + r() * 90; const s = 50 + r() * 50; parts.push(colored(new THREE.SphereGeometry(1, 12, 6).scale(s, s * (0.25 + r() * 0.2), s).translate(Math.cos(a) * d, 2, Math.sin(a) * d), new THREE.Color(0x4f8f3a).lerp(new THREE.Color(0x7aa6c8), 0.3).getHex(), 0.2)); } group.add(new THREE.Mesh(mergeGeos(parts), new THREE.MeshLambertMaterial({ vertexColors: true }))); }

  // ---- Teich
  const water = new THREE.Mesh(new THREE.CircleGeometry(L.pond.r + 1.5, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3f8fb0, transparent: true, opacity: 0.82, emissive: 0x0a2a3a }));
  water.position.set(L.pond.x, H(L.pond.x, L.pond.z) + 1.05, L.pond.z); group.add(water);

  // ---- Feste Bausteine (zusammengefasst je Gebiet und Material)
  const chunks = [];
  const cell = (v, size) => Math.floor(v / size);
  const houses = new StaticBatch({ range: 125 * Q }), inside = new StaticBatch({ range: 24 }), fixed = new StaticBatch({ range: 70 * Q }), marks = new StaticBatch({ range: 400 });
  const foundMat = lam(0x8a8378);
  for (const h of L.houses) {
    const base = mtx(h.x, h.y, h.z, h.rot);
    const grp = Math.hypot(h.x - L.hamlet.x, h.z - L.hamlet.z) < 30 ? 'weiler' : h.id; // die drei Häuser des Weilers als ein Gebiet
    for (const p of h.pieces) houses.add(p.n, new THREE.Matrix4().multiplyMatrices(base, mtx(p.x, p.y, p.z, p.r, p.s || 1)), grp);
    for (const p of h.furniture) inside.add(p.n, new THREE.Matrix4().multiplyMatrices(base, mtx(p.x, p.y, p.z, p.r, p.s || 1)), h.id);
    houses.addGeo(new THREE.BoxGeometry(h.w + 0.5, 1.6, h.l + 0.5), foundMat, new THREE.Matrix4().multiplyMatrices(base, mtx(0, -0.82, 0)), grp);
  }
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 5.2, 6).translate(0, 2.6, 0), poleMat = lam(0x4a3524);
  for (const s of L.statics) {
    const y = H(s.x, s.z) + s.dy, chunk = `s${cell(s.x, 112)},${cell(s.z, 112)}`;
    if (s.n === '_pole') { fixed.addGeo(poleGeo, poleMat, mtx(s.x, y, s.z), chunk); continue; }
    // Tor und Felswand sind Landmarken: immer sichtbar
    if (Math.hypot(s.x - L.gate.x, s.z - L.gate.z) < 30 && /Rock_Big|Arch/.test(s.n)) marks.add(s.n, mtx(s.x, y, s.z, s.rot, s.s), 'tor');
    else fixed.add(s.n, mtx(s.x, y, s.z, s.rot, s.s), chunk);
  }
  { const base = mtx(L.tower.x, H(L.tower.x, L.tower.z) - 0.1, L.tower.z, 0.5); for (const p of L.towerPieces) marks.add(p.n, new THREE.Matrix4().multiplyMatrices(base, mtx(p.x, p.y, p.z, p.r, p.s || 1)), 'turm'); }
  for (const l of L.lanterns) fixed.add('Laternenpfahl', mtx(l.x, H(l.x, l.z) - 0.05, l.z, l.rot), `s${cell(l.x, 112)},${cell(l.z, 112)}`);
  for (const s of L.stones) fixed.add(s.n, mtx(s.x, H(s.x, s.z) + 0.02, s.z, s.rot, s.s), `s${cell(s.x, 112)},${cell(s.z, 112)}`);
  const tag = (list, type) => { for (const c of list) c.type = type; return list; };
  chunks.push(...tag(houses.build(group), 'haus'), ...tag(inside.build(group), 'innen'), ...tag(fixed.build(group), 'fest'), ...tag(marks.build(group), 'marke'));

  // ---- Laternenlicht und Fackeln als Leuchtpunkte (eine Partikelwolke)
  const glowPts = [];
  for (const l of L.lanterns) glowPts.push(l.x + Math.cos(-l.rot) * 0.82, H(l.x, l.z) + 2.5, l.z + Math.sin(-l.rot) * 0.82);
  for (const t of L.torches) glowPts.push(t.x, H(t.x, t.z) + t.y, t.z);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPts, 3));
  const lanternGlow = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xffc070, size: 1.5, map: GLOW, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(lanternGlow);

  // ---- Bewuchs: volle Bäume als Instanzen (bis 38 m), dahinter vereinfachte Bäume, Gras blendet bei 40 m aus
  const TREE_LOD = Math.round(32 * Q);
  const full = new Scatter(24, TREE_LOD), blobs = new StaticBatch({ lod: ['far', TREE_LOD], range: 400 });
  for (const t of L.trees) { const y = H(t.x, t.z) - 0.32; if (Math.hypot(t.x, t.z) < L.R + TREE_LOD) full.add(t.n, t.x, y, t.z, t.rot, t.s); blobs.add(t.n + '_fern', mtx(t.x, y, t.z, t.rot, t.s), `${cell(t.x, 96)},${cell(t.z, 96)}`); }
  const GRASS = Math.round(34 * Q);
  const near = new StaticBatch({ lod: ['near', GRASS], range: GRASS }), mid = new StaticBatch({ range: 60 * Q });
  let gi = 0;
  for (const list of [L.grass, L.flowers, L.small, L.wheat]) for (const o of list) if (Q >= 1 || (gi++ * 0.618) % 1 < 0.45 + 0.55 * Q) near.add(o.n, mtx(o.x, H(o.x, o.z) - 0.03, o.z, o.rot, o.s), `${cell(o.x, 20)},${cell(o.z, 20)}`);
  for (const o of L.bushes) mid.add(o.n, mtx(o.x, H(o.x, o.z) - 0.1, o.z, o.rot, o.s), `${cell(o.x, 112)},${cell(o.z, 112)}`);
  for (const o of L.rocks) mid.add(o.n, mtx(o.x, H(o.x, o.z) - 0.25 * o.s, o.z, o.rot, o.s), `${cell(o.x, 112)},${cell(o.z, 112)}`);
  chunks.push(...tag(full.build(group), 'baum'), ...tag(blobs.build(group), 'fern'), ...tag(near.build(group), 'gras'), ...tag(mid.build(group), 'busch'));

  // ---- Bewegliche Teile: Tor, Lagerfeuer, Vögel
  const gate = instantiate('DoorsGothicArchCovered'); gate.scale.setScalar(1.55); gate.position.set(L.gate.x, H(L.gate.x, L.gate.z), L.gate.z - 0.25); group.add(gate);
  const lock = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); lock.scale.setScalar(1.1); lock.position.set(L.gate.x, H(L.gate.x, L.gate.z) + 1.9, L.gate.z + 0.15); group.add(lock);
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.4), new THREE.MeshBasicMaterial({ color: 0x8a5cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); portal.position.set(L.gate.x, H(L.gate.x, L.gate.z) + 2.3, L.gate.z - 0.6); group.add(portal);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 22, 1.4); fireLight.position.set(L.fire.x, H(L.fire.x, L.fire.z) + 1.6, L.fire.z); group.add(fireLight);
  { const logs = new THREE.Group(); for (let i = 0; i < 5; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6), lam(0x2a1c12)); lg.rotation.set(1.1, i * 1.26, 0); lg.position.y = 0.45; logs.add(lg); } logs.position.set(L.fire.x, H(L.fire.x, L.fire.z), L.fire.z); group.add(logs); }
  // Vögel: kleiner Schwarm kreist am Himmel
  const birds = [];
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1.1, 0.0, -0.05], 3)); wing.computeVertexNormals();
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x24242c, side: THREE.DoubleSide });
  for (let f = 0; f < 3; f++) { const cx = (r() - 0.5) * 120, cz = (r() - 0.5) * 120, rad = 30 + r() * 30, hgt = 26 + r() * 14, n = 4 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) { const b = new THREE.Group(); const wl = new THREE.Mesh(wing, birdMat), wr = new THREE.Mesh(wing, birdMat); wr.scale.x = -1; b.add(wl, wr); b.scale.setScalar(0.7); group.add(b); birds.push({ b, wl, wr, cx, cz, rad: rad + i * 1.8, hgt: hgt + (i % 3) * 1.2, ph: i * 0.22 + f * 2, sp: 0.16 + f * 0.03 }); } }

  let gateOpen = 0, gateTarget = 0, emitAcc = 0;
  const gateY = gate.position.y;
  const tmp = new THREE.Vector3();
  return {
    group, chunks, ground,
    setGateOpen(v) { gateTarget = v ? 1 : 0; },
    update(dt, t, camPos, fx) {
      updateChunks(chunks, camPos);
      sky.position.copy(camPos).setY(0);
      for (const o of birds) { const a = t * o.sp + o.ph; o.b.position.set(o.cx + Math.cos(a) * o.rad, o.hgt + Math.sin(a * 3) * 1.5, o.cz + Math.sin(a) * o.rad); o.b.rotation.y = -a; const fl = Math.sin(t * 7 + o.ph * 9) * 0.7; o.wl.rotation.z = fl; o.wr.rotation.z = -fl; }
      // Tor
      gateOpen += (gateTarget - gateOpen) * Math.min(1, dt * 1.2);
      gate.position.y = gateY - gateOpen * 5.2; lock.material.opacity = (1 - gateOpen) * (0.7 + Math.sin(t * 3) * 0.3); portal.material.opacity = gateOpen * (0.45 + Math.sin(t * 2.3) * 0.1);
      // Lagerfeuer nur in der Nähe
      const fd = Math.hypot(camPos.x - L.fire.x, camPos.z - L.fire.z);
      fireLight.intensity = fd < 60 ? 26 + Math.sin(t * 11) * 4 + Math.sin(t * 23) * 3 : 0;
      if (fx && fd < 70) { emitAcc += dt * 34; const n = Math.floor(emitAcc); emitAcc -= n; if (n) { fx.emit(tmp.set(L.fire.x, fireLight.position.y - 1.2, L.fire.z), n, Math.random() < 0.5 ? 0xff7a20 : 0xffc040, { speed: 0.6, life: 0.9, gravity: -2.4, spread: 0.7, drag: 1, jitter: 0.5 }); if (Math.random() < 0.3) fx.emit(tmp.set(L.fire.x, fireLight.position.y + 1.5, L.fire.z), 1, 0x555050, { speed: 0.4, life: 5, gravity: -1.2, drag: 0.2, jitter: 0.6 }); } }
      lanternGlow.material.size = 1.5 + Math.sin(t * 9) * 0.06;
    },
  };
}
