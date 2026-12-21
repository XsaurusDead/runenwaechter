// Ebene 4 – Die versunkene Wüste: baut aus dem Layout die sichtbare Welt. Sandboden mit Dünen, Spuren und Treibsand (gemalt),
// Felswand und Höhlendecke mit Tropfsteinen und gewaltigen Felssäulen, die Oase, begehbare Pyramiden mit Eingang, Gang und
// Halle, die große Pyramide mit Tor, Säulenhalle, Thron und dem Boden, der nach dem Sieg einbricht (darunter das rote Portal).
// PLATZHALTER: Pyramiden, Statuen, Sarkophage, Obelisken, Palmen, Zelte und Sphinx entstehen hier im Code; Feuerschalen,
// Fackeln, Altäre, Knochen und Kristalle kommen aus Glutkrone und Erzlicht. Ein eigenes Wüsten-Paket ersetzt sie später –
// die Maße der Orte sind darauf ausgelegt (viel Platz, Decke 30–62 m hoch).
import * as THREE from 'three';
import { lib, instantiate, StaticBatch, updateChunks, WIND, FOLIAGE, FROST, disposeGroup, libMat } from './assets.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { buildMood4 } from './mood4.js';
import { Merger, stoneBox, stoneCyl, mtx, mtxS } from './ice2.js';
import { R4, ceilAt } from './layout4.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

// Sandstein: Mauertextur des Dorf-Pakets, warm getönt (für Pyramiden, Säulen, Statuen)
function sandstone(tint = [1.28, 1.04, 0.72]) {
  const b = libMat('MI_UnevenBrick') || libMat('MI_Brick'), m = b ? b.clone() : lam(0xd8b888);
  m.color = new THREE.Color().setRGB(...tint); m.side = THREE.DoubleSide; m.name = 'Sandstein'; m.userData = {}; return m;
}
// Pyramide (Ursprung Mitte der Grundfläche, Tür an +z): vier Seiten, vorn mit Türöffnung; Texturkoordinaten in 2-m-Kacheln
function pyramidGeo(S, H, door, doorH) {
  const h = S / 2, slant = Math.hypot(H, h), out = [];
  const face = (hole, rot) => {
    const s = new THREE.Shape(); s.moveTo(-h, 0); s.lineTo(h, 0); s.lineTo(0, slant); s.lineTo(-h, 0);
    if (hole) { const v1 = doorH * slant / H, p = new THREE.Path(); p.moveTo(-door / 2, 0); p.lineTo(-door / 2, v1); p.lineTo(door / 2, v1); p.lineTo(door / 2, 0); p.lineTo(-door / 2, 0); s.holes.push(p); }
    const g = new THREE.ShapeGeometry(s, 1).toNonIndexed(), P = g.attributes.position, uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), k = v / slant; uv[i * 2] = u / 2; uv[i * 2 + 1] = v / 2; P.setXYZ(i, u * (1 - k), k * H, h * (1 - k)); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.rotateY(rot); g.computeVertexNormals(); out.push(g);
  };
  face(true, 0); face(false, Math.PI / 2); face(false, Math.PI); face(false, -Math.PI / 2);
  return out;
}

export function buildWorld4(L, scene, Q = 1) {
  FOLIAGE.value = 0; FROST.value = 0;
  const r = makeRng((L.seed ^ 0x3e51) >>> 0), H = L.heightAt, G = L.great;
  const group = new THREE.Group(); group.name = 'wueste'; scene.add(group);
  const mood = buildMood4(L, { group, scene, Q, r }), MD = mood.M;
  const chunks = [], tag = (list, type) => { for (const c of list) c.type = type; return list; };
  const cell = (v, s) => Math.floor(v / s), ck = (x, z) => `w${cell(x, 130)},${cell(z, 130)}`;
  const LC = { lamp: MD.lamp, torch: MD.torch, fire: 0xff8a3a, rune: MD.rune, crystal: 0x6ad8ff };
  const SAND = new THREE.Color().setRGB(...MD.sand);
  const stone = sandstone(), stoneDark = sandstone([0.95, 0.78, 0.55]), gold = lam(0xf0c050, { emissive: 0x4a3008 }), dark = new THREE.MeshBasicMaterial({ color: 0x060403 });
  const merge = new Merger();

  // ================================================================ Boden: Sandtextur (Rippeln, Fels an steilen Hängen, Wege, Treibsand, Oase)
  const TEX = 2048, SIZE = 320, px = (v) => (v / SIZE + 0.5) * TEX, pm = TEX / SIZE;
  const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
  const sc = (k, a = 1) => `rgba(${Math.round(SAND.r * 255 * k)},${Math.round(SAND.g * 255 * k)},${Math.round(SAND.b * 255 * k)},${a})`;
  g.fillStyle = sc(0.86); g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 9000; i++) { const x = r() * TEX, y = r() * TEX, rad = 6 + r() * 40; g.fillStyle = i % 3 ? sc(0.78, 0.2) : sc(1.0, 0.35); g.beginPath(); g.ellipse(x, y, rad, rad * (0.3 + r() * 0.4), r() * 3, 0, 6.3); g.fill(); }
  // Windrippeln
  g.strokeStyle = sc(0.7, 0.16); g.lineWidth = 2; for (let i = 0; i < 2600; i++) { const x = r() * TEX, y = r() * TEX, l = 10 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + 3, x + l, y); g.stroke(); }
  // Fels an steilen Hängen (Höhlenwand)
  g.lineCap = 'round';
  for (let i = 0; i < 26000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, e = 1.2, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), sl = Math.hypot(gx, gz); if (sl < 0.6) continue;
    const k = Math.min(1, (sl - 0.6) * 1.4), l = (1.2 + r() * 2.5) * pm, v = 70 + r() * 30 | 0; g.strokeStyle = `rgba(${v + 30},${v + 12},${v - 4},${0.4 * k})`; g.lineWidth = (0.3 + r() * 0.6) * pm; g.beginPath(); g.moveTo(px(x), px(z)); g.lineTo(px(x) + gx / sl * l, px(z) + gz / sl * l); g.stroke(); }
  // Wege: festgetretener Sand mit Spuren
  const drawPaths = (w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => { if (!i) g.moveTo(px(x), px(z)); else { const [ax, az] = p[i - 1]; g.quadraticCurveTo(px(ax), px(az), px((ax + x) / 2), px((az + z) / 2)); } }); g.lineTo(px(p.at(-1)[0]), px(p.at(-1)[1])); g.stroke(); } };
  drawPaths(4.6, sc(0.8, 0.5)); drawPaths(2.8, sc(0.74, 0.8));
  for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = 0; t < len; t += 0.7 + r() * 0.4) { const sd = Math.floor(t / 0.7) % 2 ? 1 : -1, x = ax + ux * t - uz * sd * 0.22, z = az + uz * t + ux * sd * 0.22; g.fillStyle = sc(0.6, 0.35); g.beginPath(); g.ellipse(px(x), px(z), 0.13 * pm, 0.07 * pm, Math.atan2(uz, ux), 0, 6.3); g.fill(); } }
  // Treibsand: glatte, dunklere Wirbel
  for (const q of L.quick) { const gr = g.createRadialGradient(px(q.x), px(q.z), 0, px(q.x), px(q.z), q.r * pm); gr.addColorStop(0, sc(0.62, 0.9)); gr.addColorStop(0.8, sc(0.7, 0.6)); gr.addColorStop(1, sc(0.8, 0)); g.fillStyle = gr; g.beginPath(); g.arc(px(q.x), px(q.z), q.r * pm, 0, 6.3); g.fill();
    g.strokeStyle = sc(0.55, 0.4); g.lineWidth = 0.12 * pm; for (let k = 0; k < 3; k++) { g.beginPath(); for (let a = 0; a < 12; a += 0.2) { const rr = (a / 12) * q.r * 0.9; g.lineTo(px(q.x + Math.cos(a + k * 2.1) * rr), px(q.z + Math.sin(a + k * 2.1) * rr)); } g.stroke(); } }
  // Oase: nasser, dunkler Sand am Ufer
  { const o = L.oasis, gr = g.createRadialGradient(px(o.x), px(o.z), o.r * pm * 0.8, px(o.x), px(o.z), (o.r + 4) * pm); gr.addColorStop(0, sc(0.5, 0.95)); gr.addColorStop(1, sc(0.86, 0)); g.fillStyle = gr; g.beginPath(); g.arc(px(o.x), px(o.z), (o.r + 4) * pm, 0, 6.3); g.fill(); }
  // Sockel der Pyramiden: Plattenpflaster
  for (const p of L.pyramids) { g.save(); g.translate(px(p.x), px(p.z)); g.rotate(-p.rot); const s = (p.S / 2 + 3) * pm; g.fillStyle = sc(0.9, 0.85); g.fillRect(-s, -s, s * 2, s * 2); g.strokeStyle = sc(0.62, 0.5); g.lineWidth = 2; for (let k = -s; k <= s; k += 1.6 * pm) { g.beginPath(); g.moveTo(k, -s); g.lineTo(k, s); g.stroke(); g.beginPath(); g.moveTo(-s, k); g.lineTo(s, k); g.stroke(); } g.restore(); }
  const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const SEG = Q >= 1 ? 230 : 180, geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); geo.computeVertexNormals(); }
  const ground = new THREE.Mesh(geo, lam(0xffffff, { map: gt })); ground.matrixAutoUpdate = false; group.add(ground);

  // ================================================================ Höhlendecke mit Tropfsteinen, Leuchten je Stimmung
  { const S2 = 420, N = Q >= 1 ? 100 : 70, cg = new THREE.PlaneGeometry(S2, S2, N, N).rotateX(Math.PI / 2), P = cg.attributes.position, col = [];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), n = Math.sin(x * 0.11) * Math.cos(z * 0.13) * 2.2 + Math.sin(x * 0.31 + z * 0.27) * 0.9; P.setY(i, ceilAt(x, z) + n); const k = 0.75 + 0.25 * Math.sin(x * 0.07 + z * 0.05); col.push(MD.rock[0] * k, MD.rock[1] * k, MD.rock[2] * k); }
    cg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cg.computeVertexNormals();
    const cm = lam(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    const ceil = new THREE.Mesh(cg, cm); ceil.matrixAutoUpdate = false; group.add(ceil);
    // Tropfsteine
    const st = []; for (let i = 0; i < 130; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 6), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 3 + r() * 9, w = 0.6 + r() * 1.4; const c = new THREE.ConeGeometry(w, h, 6).rotateX(Math.PI).translate(x, ceilAt(x, z) - h / 2 + 1.5, z).toNonIndexed(); st.push(c); }
    const stm = lam(0xffffff, { color: new THREE.Color().setRGB(MD.rock[0] * 1.3, MD.rock[1] * 1.3, MD.rock[2] * 1.3), flatShading: true }); for (const c of st) merge.add(c, stm);
  }
  const deco = [];
  if (MD.deco === 'sonne') {
    // Sonnenkristall in der Mitte der Decke: hängende, glühende Kristallsäulen
    const cm = new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + r(), d = i ? 2 + r() * 7 : 0, h = 6 + r() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d; const c = new THREE.Mesh(new THREE.CylinderGeometry(0, 1 + r(), h, 6).translate(0, -h / 2, 0), cm); c.position.set(x, ceilAt(x, z) + 1, z); c.rotation.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); group.add(c); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffe8b0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: MD.storm ? 0.45 : 0.9 })); halo.position.set(0, ceilAt(0, 0) - 6, 0); halo.scale.setScalar(70); group.add(halo); deco.push(halo);
  } else if (MD.deco === 'sterne') {
    // Glühwürmchen an der Decke wie ein Sternenhimmel
    const n = Q >= 1 ? 2600 : 1600, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 20), x = Math.cos(a) * d, z = Math.sin(a) * d; pos.set([x, ceilAt(x, z) - 0.6, z], i * 3); const c = new THREE.Color(r() < 0.8 ? 0x7ae8ff : 0xb8ffd8); cl.set([c.r, c.g, c.b], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const pts = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.9, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(pts); deco.push(pts);
  } else if (MD.deco === 'glut') {
    // Lavaadern in Decke und Wand: glühende Risse
    const lm = new THREE.MeshBasicMaterial({ color: 0xff5a18, fog: false });
    for (let i = 0; i < 40; i++) { let a = r() * 6.283, d = Math.sqrt(r()) * (R4 + 10), x = Math.cos(a) * d, z = Math.sin(a) * d; const pts = []; for (let k = 0; k < 8; k++) { pts.push(V(x, ceilAt(x, z) - 0.4, z)); a += (r() - 0.5) * 0.8; x += Math.cos(a) * 4; z += Math.sin(a) * 4; }
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.25 + r() * 0.3, 4), lm)); }
  }
  // Gewaltige Felssäulen vom Boden bis zur Decke
  { const cm = lam(0xffffff, { color: new THREE.Color().setRGB(MD.rock[0] * 1.6, MD.rock[1] * 1.6, MD.rock[2] * 1.6), flatShading: true });
    for (const c of L.columns) { const y0 = H(c.x, c.z) - 2, y1 = ceilAt(c.x, c.z) + 3, h = y1 - y0, cg = new THREE.CylinderGeometry(c.r * 0.8, c.r * 1.35, h, 9, 6), P = cg.attributes.position;
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) / h + 0.5, k = 1 + Math.sin(P.getX(i) * 2.1 + P.getZ(i) * 1.7 + y * 9) * 0.12 + (y < 0.12 || y > 0.9 ? 0.35 : 0) * (y > 0.9 ? (y - 0.9) * 8 : (0.12 - y) * 6); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
      cg.computeVertexNormals(); merge.add(cg, cm, mtx(c.x, y0 + h / 2, c.z, r() * 6)); } }

  // ================================================================ Oase: leuchtendes Wasser (heilt), Palmen, Schilf
  const oasis = L.oasis, waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 }, night: { value: MD.night ? 1 : 0 } },
    vertexShader: `varying vec2 vU;
      #include <fog_pars_vertex>
      void main(){ vU = uv - 0.5; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t; uniform float night; varying vec2 vU;
      #include <fog_pars_fragment>
      void main(){ float d = length(vU) * 2.0, w = sin(d * 22.0 - t * 1.6) * 0.5 + 0.5 + sin(vU.x * 30.0 + t) * 0.15; vec3 c = mix(vec3(0.05, 0.42, 0.48), vec3(0.3, 0.85, 0.8), (1.0 - d) * 0.6 + w * 0.12); c += vec3(0.2, 0.7, 0.65) * night * 0.4;
        gl_FragColor = vec4(c, smoothstep(1.0, 0.9, d) * 0.9);
        #include <fog_fragment>
      }` });
  { const m = new THREE.Mesh(new THREE.CircleGeometry(oasis.r + 0.5, 48).rotateX(-Math.PI / 2), waterMat); m.position.set(oasis.x, oasis.y + 0.25, oasis.z); group.add(m); }
  const palmTrunk = lam(0x8a6a44, { flatShading: true }), palmLeaf = lam(0x4a8a3a, { flatShading: true, side: THREE.DoubleSide });
  for (const p of L.palms) { const y = H(p.x, p.z), hgt = 6 + p.s * 2.5, segs = 6, lean = p.lean; let x = p.x, z = p.z, yy = y, a = p.rot;
    for (let i = 0; i < segs; i++) { const sh = hgt / segs, t = (i + 1) / segs, nx = p.x + Math.sin(a) * lean * hgt * t * t, nz = p.z + Math.cos(a) * lean * hgt * t * t, ny = y + hgt * t; const len = Math.hypot(nx - x, ny - yy, nz - z), cg = new THREE.CylinderGeometry(0.2 - i * 0.015, 0.26 - i * 0.015, len, 6).translate(0, len / 2, 0);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(nx - x, ny - yy, nz - z).normalize()); merge.add(cg, palmTrunk, new THREE.Matrix4().compose(V(x, yy, z), q, V(1, 1, 1))); x = nx; z = nz; yy = ny; }
    for (let k = 0; k < 8; k++) { const fa = k / 8 * 6.283 + p.rot, fg = new THREE.ConeGeometry(0.55, 4.2, 3).rotateX(Math.PI / 2).translate(0, 0, 2.1).scale(1, 0.15, 1); merge.add(fg, palmLeaf, new THREE.Matrix4().compose(V(x, yy, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 + (k % 2) * 0.25, fa, 0, 'YXZ')), V(1, 1, 1))); } }

  // ================================================================ Pyramiden
  const relics = [], beams = [], glowPos = [], glowCol = [], srcL = [];
  const addGlow = (x, y, z, c, k) => { const q = new THREE.Color(c); glowPos.push(x, y, z); glowCol.push(q.r * k, q.g * k, q.b * k); };
  for (const p of L.pyramids) {
    const grp = new THREE.Group(); grp.position.set(p.x, p.y, p.z); grp.rotation.y = p.rot; grp.updateMatrix();
    const M0 = grp.matrix, doorH = p === G ? 5.2 : 4.0;   // Türhöhe innen (der Torbau davor ist etwas höher)
    for (const f of pyramidGeo(p.S, p.H, p.door, doorH)) merge.add(f, stone, M0);
    // vergoldete Spitze
    { const cap = new THREE.ConeGeometry(p.S / 2 * 0.1 * Math.SQRT2, p.H * 0.1, 4).rotateY(Math.PI / 4).translate(0, p.H * 0.95 + 0.02, 0); merge.add(cap, gold, M0); }
    // Torbau vor der Öffnung und Gang durch die Schräge
    const h = p.S / 2, dw = p.door;
    const L0 = (geo, mat, x, y, z) => merge.add(geo, mat, M0.clone().multiply(mtx(x, y, z)));
    for (const sd of [-1, 1]) { L0(stoneBox(1.1, doorH + 0.9, 1.4), stoneDark, sd * (dw / 2 + 0.55), (doorH + 0.9) / 2, h + 0.3); L0(stoneBox(0.5, doorH, h - p.hi + 0.4), stone, sd * (dw / 2 + 0.25), doorH / 2, (h + p.hi) / 2); }
    L0(stoneBox(dw + 2.4, 1.0, 1.6), stoneDark, 0, doorH + 0.9, h + 0.3); L0(stoneBox(dw + 0.6, 0.4, h - p.hi + 0.6), stone, 0, doorH + 0.2, (h + p.hi) / 2);   // Gang durch die Schräge (Wände, Decke)
    // Boden der Halle (in der großen Pyramide mit Loch für den Einsturz)
    { const hi = p.hi + 0.6, fs = new THREE.Shape(); fs.moveTo(-hi, -hi); fs.lineTo(hi, -hi); fs.lineTo(hi, hi); fs.lineTo(-hi, hi); fs.lineTo(-hi, -hi);
      if (p === G) { const [hx, hz] = G.toL(G.hole.x, G.hole.z), hp = new THREE.Path(); hp.absarc(hx, -hz, G.hole.r, 0, Math.PI * 2, true); fs.holes.push(hp); }
      const fg = new THREE.ShapeGeometry(fs, 24).rotateX(-Math.PI / 2), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, fg.attributes.position.getX(i) / 2, fg.attributes.position.getZ(i) / 2);
      L0(fg, stoneDark, 0, 0.03, 0); }
    // Fackeln an den Wänden der Halle (Ständer mit Glutschale)
    for (const l of L.lights) if (l.pyr === p.id) { const fx2 = lib.GK_Fackel ? 'GK_Fackel' : null; const yb = H(l.x, l.z); if (fx2) srcL.push({ x: l.x, y: yb + 2.2, z: l.z, c: LC.torch, k: 7 * l.k }); }
    // Säulen der Halle
    for (const q of L.pillars) if (q.pyr === p.id) { const y = p.y; merge.add(stoneCyl(q.r * 0.8, q.r, q.h, 12), stone, mtx(q.x, y + q.h / 2, q.z)); merge.add(stoneBox(q.r * 2.4, 0.6, q.r * 2.4), stoneDark, mtx(q.x, y + q.h, q.z, p.rot)); merge.add(stoneBox(q.r * 2.3, 0.4, q.r * 2.3), stoneDark, mtx(q.x, y + 0.2, q.z, p.rot)); }
    // Zwischenwand der Grabkammer
    for (const w of p.inner || []) { const [a, b] = w, len = Math.hypot(b[0] - a[0], b[1] - a[1]); L0(stoneBox(len, 4.2, 0.9), stoneDark, (a[0] + b[0]) / 2, 2.1, (a[1] + b[1]) / 2); }
  }
  // Fackeln (Glutkrone) an den Lichtpunkten der Hallen
  const fixed = new StaticBatch({}), deko = new StaticBatch({ lod: ['near', 46], range: 46 });
  for (const l of L.lights) if (l.wall && lib.GK_Fackel) { const y = H(l.x, l.z); fixed.add('GK_Fackel', mtx(l.x, y, l.z, r() * 6, 1.1), ck(l.x, l.z)); }

  // ================================================================ Große Pyramide: Tor, Sonnenscheiben, Thron, Statuen, Einsturz und rotes Portal
  const gateSlab = new THREE.Mesh(stoneBox(G.door + 0.5, 5.4, 0.8), stoneDark); { const [x, z] = G.toW(0, G.S / 2 + 0.1); gateSlab.position.set(x, G.y + 2.7, z); gateSlab.rotation.y = G.rot; } group.add(gateSlab);
  const suns = [-1, 0, 1].map((k) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0x6a5a40, side: THREE.DoubleSide, fog: false })); const [x, z] = G.toW(k * 1.7, G.S / 2 + 1.05); m.position.set(x, G.y + 7.4, z); m.rotation.y = G.rot; group.add(m); return m; });
  if (lib.GK_Thron) fixed.add('GK_Thron', mtx(L.throne.x, G.y, L.throne.z, G.rot, 1.8), 'gross');
  // Einsturz: Deckel aus Platten über dem Loch, darunter Schacht und rotes Portal
  const lid = [], hole = G.hole;
  for (let k = 0; k < 9; k++) { const a0 = k / 9 * 6.283, a1 = (k + 1) / 9 * 6.283, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, hole.r + 0.05, a0, a1, false); sh.lineTo(0, 0);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false }).rotateX(Math.PI / 2), m = new THREE.Mesh(pg, stoneDark); m.position.set(hole.x, G.y + 0.03, hole.z); group.add(m); lid.push({ m, v: 0, w: (r() - 0.5) * 3, d: 0.15 + r() * 0.5 }); }
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(hole.r, hole.r * 0.85, 16, 24, 1, true).translate(0, -8, 0), lam(0x3a2418, { side: THREE.BackSide })); shaft.position.set(hole.x, G.y, hole.z); shaft.visible = false; group.add(shaft);
  const portalMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { t: { value: 0 }, open: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform float open; varying vec2 vU; void main(){ float d = length(vU) * 2.0, a = atan(vU.y, vU.x); float sw = sin(a * 4.0 + d * 12.0 - t * 3.0) * 0.5 + 0.5;
      vec3 c = mix(vec3(0.45, 0.02, 0.01), vec3(1.0, 0.35, 0.08), sw * (1.0 - d * 0.5)) + vec3(1.0, 0.8, 0.4) * smoothstep(0.35, 0.0, d) * 0.6; gl_FragColor = vec4(c, smoothstep(1.0, 0.8, d) * open); }` });
  const portal = new THREE.Mesh(new THREE.CircleGeometry(hole.r * 0.85, 32).rotateX(-Math.PI / 2), portalMat); portal.position.set(hole.x, G.y - 15.6, hole.z); portal.visible = false; group.add(portal);
  const portalLight = new THREE.PointLight(0xff4a18, 0, 18, 1.4); portalLight.position.set(hole.x, G.y - 11, hole.z); group.add(portalLight);   // leuchtet den Schacht aus, die Halle nur schwach
  // Ankunft: rot glühender Durchgang hinter dem Start (aus der Mine kommt man hier heraus)
  { const A = L.arrival, ag = new THREE.Group(), y = H(A.x, A.z); ag.position.set(A.x, y, A.z); ag.rotation.y = A.rot; group.add(ag);
    for (const sd of [-1, 1]) { const pm2 = new THREE.Mesh(stoneBox(0.9, 4.6, 0.9), stoneDark); pm2.position.set(sd * 2.1, 2.3, 0); ag.add(pm2); }
    const lt = new THREE.Mesh(stoneBox(5.4, 0.9, 1.1), stoneDark); lt.position.y = 4.9; ag.add(lt);
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 4.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: portalMat.uniforms,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float t; varying vec2 vU; void main(){ float d = length(vU * vec2(1.0, 0.8)) * 2.0, a = atan(vU.y, vU.x); float sw = sin(a * 3.0 + d * 10.0 - t * 2.4) * 0.5 + 0.5; vec3 c = mix(vec3(0.4, 0.03, 0.01), vec3(1.0, 0.4, 0.1), sw * (1.0 - d * 0.6)); gl_FragColor = vec4(c, smoothstep(1.0, 0.75, d) * 0.85); }` }));
    sw.position.y = 2.2; ag.add(sw); addGlow(A.x, y + 2.4, A.z, 0xff5a20, 1.2); srcL.push({ x: A.x, y: y + 2.4, z: A.z, c: 0xff5a20, k: 6 }); }

  // ================================================================ Sonnensteine auf Altären (Glutkrone-Altar), Lichtstrahl durch die Spitze
  for (const q of L.relics) {
    const p = L.pyramids.find(y => y.id === q.pyr), y = p.y;
    if (lib.GK_Altar) fixed.add('GK_Altar', mtx(q.x, y, q.z, q.rot, 1.2), ck(q.x, q.z)); else merge.add(stoneBox(1.6, 1.0, 1.6), stoneDark, mtx(q.x, y + 0.5, q.z, q.rot));
    const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshLambertMaterial({ color: 0xffd060, emissive: 0x6a4808 })); sun.position.set(q.x, y + 1.9, q.z); group.add(sun);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.35 })); halo.position.copy(sun.position); halo.scale.setScalar(2.2); group.add(halo);
    const ring = new THREE.Mesh(new THREE.RingGeometry(q.r - 0.25, q.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending })); ring.position.set(q.x, y + 0.06, q.z); group.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, p.H + 40, 12, 1, true).translate(0, (p.H + 40) / 2, 0), new THREE.MeshBasicMaterial({ color: 0xffd880, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(p.x, y + 1.5, p.z); group.add(beam);
    srcL.push({ x: q.x, y: y + 2.2, z: q.z, c: 0xffc040, k: 5 });
    relics.push({ q, sun, halo, ring, beam, st: 0, p: 0 });
  }

  // ================================================================ Platzhalter-Requisiten (im Code) und Kit-Teile
  const cloth = [0xb84a2c, 0x2c6ab8, 0xd8a440].map(c => lam(c, { side: THREE.DoubleSide, flatShading: true })), boneM = lam(0xe8e0cc), shrub = lam(0x8a7448, { flatShading: true });
  const PROP = {
    _sarkophag: (m) => { merge.add(stoneBox(2.3, 0.9, 1.0), stoneDark, m.clone().multiply(mtx(0, 0.45, 0))); merge.add(stoneBox(2.4, 0.22, 1.1), stone, m.clone().multiply(mtx(0, 1.0, 0))); merge.add(new THREE.BoxGeometry(1.5, 0.22, 0.5), gold, m.clone().multiply(mtx(0, 1.2, 0))); },
    _statue: (m) => { merge.add(stoneBox(1.6, 1.0, 1.6), stoneDark, m.clone().multiply(mtx(0, 0.5, 0))); merge.add(stoneBox(1.0, 2.6, 0.7), stone, m.clone().multiply(mtx(0, 2.3, 0))); merge.add(stoneBox(0.6, 0.7, 0.6), stone, m.clone().multiply(mtx(0, 3.95, 0))); merge.add(new THREE.ConeGeometry(0.62, 0.9, 4).rotateY(Math.PI / 4).translate(0, 4.6, -0.05), gold, m); for (const sd of [-1, 1]) merge.add(stoneBox(0.3, 1.6, 0.4), stone, m.clone().multiply(mtx(sd * 0.65, 2.4, 0.1))); },
    _zelt: (m, i) => merge.add(new THREE.ConeGeometry(2.0, 2.8, 4, 1, true).rotateY(Math.PI / 4).translate(0, 1.4, 0), cloth[i % 3], m),
    _obelisk: (m) => { merge.add(new THREE.CylinderGeometry(0.55, 0.85, 8.5, 4).rotateY(Math.PI / 4).translate(0, 4.25, 0), stone, m); merge.add(new THREE.ConeGeometry(0.78, 1.1, 4).rotateY(Math.PI / 4).translate(0, 9.05, 0), gold, m); merge.add(stoneBox(2.2, 0.6, 2.2), stoneDark, m.clone().multiply(mtx(0, 0.3, 0))); },
    _saeule_bruch: (m) => { merge.add(stoneCyl(0.7, 0.75, 1.2, 10), stone, m.clone().multiply(mtx(0, 0.6, 0))); for (let k = 0; k < 3; k++) merge.add(stoneCyl(0.65, 0.65, 1.3, 10).rotateZ(Math.PI / 2), stone, m.clone().multiply(mtx(1.3 + k * 1.4, 0.55, (k - 1) * 0.3, k * 0.2))); },
    _sphinx: (m) => { merge.add(stoneBox(3.0, 2.2, 9.0), stone, m.clone().multiply(mtx(0, 1.6, -1.5))); for (const sd of [-1, 1]) merge.add(stoneBox(0.9, 0.8, 3.6), stone, m.clone().multiply(mtx(sd * 1.0, 0.4, 4.2))); merge.add(stoneBox(2.0, 2.4, 2.0), stone, m.clone().multiply(mtx(0, 3.8, 2.6))); merge.add(new THREE.ConeGeometry(1.7, 2.4, 4).rotateY(Math.PI / 4).translate(0, 4.3, 2.3), stoneDark, m); merge.add(stoneBox(3.4, 0.6, 10), stoneDark, m.clone().multiply(mtx(0, 0.3, -1))); },
    _busch: (m) => { for (let k = 0; k < 5; k++) merge.add(new THREE.ConeGeometry(0.06, 0.9, 3).translate(0, 0.45, 0).rotateZ((k - 2) * 0.35).rotateY(k * 1.3), shrub, m); },
    _knochen: (m) => { for (let k = 0; k < 3; k++) merge.add(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5).rotateZ(Math.PI / 2).rotateY(k * 1.1).translate(0, 0.05, 0), boneM, m); },
  };
  let pi = 0;
  for (const s of L.statics) { const y = s.y ?? H(s.x, s.z) + (s.dy || 0), m = mtxS(s.x, y, s.z, s.rot || 0, s.s, s.s, s.s);
    if (PROP[s.n]) { PROP[s.n](m, pi++); continue; }
    if (lib[s.n]) fixed.add(s.n, m, ck(s.x, s.z)); }
  // Ruinen-Säulen der Tempelhalle
  for (const q of L.pillars) if (q.ruin) { const y = H(q.x, q.z); merge.add(stoneCyl(q.r * 0.8, q.r, q.h, 12), stone, mtx(q.x, y + q.h / 2 - 0.2, q.z)); merge.add(stoneBox(q.r * 2.4, 0.6, q.r * 2.4), stoneDark, mtx(q.x, y + q.h - 0.2, q.z)); }
  for (const k of L.rocks) if (lib[k.n]) fixed.add(k.n, mtx(k.x, H(k.x, k.z) - 0.2 * k.s, k.z, k.rot, k.s), ck(k.x, k.z));
  for (const o of L.small) { const m = mtx(o.x, H(o.x, o.z) - 0.02, o.z, o.rot, o.s); if (PROP[o.n]) PROP[o.n](m, 0); else if (lib[o.n]) deko.add(o.n, m, `${cell(o.x, 36)},${cell(o.z, 36)}`); }
  merge.build(group);
  chunks.push(...tag(fixed.build(group), 'fest'), ...tag(deko.build(group), 'gras'));

  // ================================================================ Leuchtpunkte und Lichter
  for (const l of L.lights) { if (l.pyr && !lib.GK_Fackel) continue; const y = l.abs ? l.y : H(l.x, l.z) + l.y, c = typeof l.c === 'number' ? l.c : LC[l.c] ?? 0xffffff; addGlow(l.x, y, l.z, c, Math.min(1.4, l.k)); if (!l.fire && !l.pyr) srcL.push({ x: l.x, y, z: l.z, c, k: 6 * l.k }); if (l.fire && !L.fires.some(f => Math.hypot(f.x - l.x, f.z - l.z) < 1)) srcL.push({ x: l.x, y: y + 0.3, z: l.z, c, k: 7 * l.k }); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glows = new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.3, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(glows);
  const pool = []; for (let i = 0; i < (Q >= 1 ? 5 : 3); i++) { const pl = new THREE.PointLight(0xffa850, 0, 13, 1.5); group.add(pl); pool.push(pl); }
  const hand = MD.night || MD.storm ? new THREE.PointLight(0xffd8b0, MD.night ? 2.4 : 1.6, 11, 1.3) : null; if (hand) group.add(hand);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 14, 1.4); group.add(fireLight);
  const fires = L.fires.map(f => ({ ...f, y: H(f.x, f.z) }));
  const fireLogs = lam(0x3a2414); for (const f of fires) { const lg = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.3, 6), fireLogs); m.rotation.set(1.15, i * 1.26, 0); m.position.y = 0.32; lg.add(m); } lg.position.set(f.x, f.y, f.z); group.add(lg); addGlow(f.x, f.y + 0.7, f.z, 0xff9a40, 1.3); }

  let gateK = 0, holeT = -1, assignT = 0, emitAcc = 0;
  const tmp = V();
  const resetAll = () => {
    gateK = 0; gateSlab.position.y = G.y + 2.7; gateSlab.visible = true; for (const s of suns) s.material.color.set(0x6a5a40);
    for (const o of relics) { o.st = 0; o.p = 0; o.beam.material.opacity = 0; o.ring.material.opacity = 0.15; o.halo.material.opacity = 0.35; }
    holeT = -1; for (const l of lid) { l.m.visible = true; l.m.position.set(hole.x, G.y + 0.03, hole.z); l.m.rotation.set(0, 0, 0); l.v = 0; } shaft.visible = false; portal.visible = false; portalMat.uniforms.open.value = 0; portalLight.intensity = 0;
  };

  return {
    group, chunks, fog: scene.fog, background: scene.background, sunDir: null, sunOccluders: [], foliage: 0,
    dispose() { disposeGroup(group); },
    reset: resetAll,
    onObj(ev) {
      if (ev.k === 'w4relikt') { const o = relics[ev.i]; if (!o) return; if (ev.st === 1) { o.st = 1; o.p = ev.p ?? 0; } else if (ev.st === 2 && o.st !== 2) { o.st = 2; o.p = 1; o.burst = 1; const s = suns[(ev.n || 1) - 1]; if (s) s.material.color.set(0xffd860); sfx('explode'); } return; }
      if (ev.k === 'w4tor') { gateK = 0.001; for (const s of suns) s.material.color.set(0xffd860); sfx('explode'); return; }
      if (ev.k === 'w4einsturz') { holeT = 0; shaft.visible = true; portal.visible = true; sfx('explode'); return; }
    },
    update(dt, t, camPos, fx) {
      FROST.value = 0; FOLIAGE.value = 0; WIND.value = t * (MD.storm ? 2.2 : 1);
      updateChunks(chunks, camPos); mood.update(dt, t, camPos);
      waterMat.uniforms.t.value = t; portalMat.uniforms.t.value = t; glows.material.size = 1.3 + Math.sin(t * 5) * 0.05;
      for (const d of deco) if (d.isPoints) d.material.opacity = 0.75 + Math.sin(t * 0.7) * 0.2;
      // Sonnensteine: laden sich auf, erweckt schießt ein Lichtstrahl durch die Spitze
      for (const o of relics) { const k = o.st === 2 ? 1 : o.p; o.sun.rotation.y += dt * (0.5 + k * 3); o.halo.material.opacity = 0.35 + k * 0.6 + (o.st === 1 ? Math.sin(t * 8) * 0.1 : 0); o.halo.scale.setScalar(2.2 + k * 2.5); o.ring.material.opacity = o.st === 1 ? 0.25 + 0.2 * Math.sin(t * 4) : o.st === 2 ? 0.4 : 0.15;
        if (o.st === 2) { o.beam.material.opacity = Math.min(0.5, o.beam.material.opacity + dt * 0.6) * (0.85 + Math.sin(t * 2.4) * 0.15); if (o.burst && fx) { o.burst = 0; fx.emit(tmp.copy(o.sun.position), 80, 0xffd060, { speed: 6, life: 1.2, gravity: 1 }); } } }
      // Tor der großen Pyramide sinkt in den Boden
      if (gateK > 0 && gateK < 1) { gateK = Math.min(1, gateK + dt * 0.35); gateSlab.position.y = G.y + 2.7 - gateK * 5.6; if (fx && Math.random() < dt * 30) { const [x, z] = G.toW((Math.random() - 0.5) * G.door, G.S / 2 + 0.6); fx.emit(tmp.set(x, G.y + 0.3, z), 2, 0xd8b880, { speed: 1.5, life: 0.9, gravity: 2 }); } if (gateK >= 1) gateSlab.visible = false; }
      // Einsturz: Platten kippen und fallen, das Portal glüht auf
      if (holeT >= 0) { holeT += dt; for (const l of lid) { if (!l.m.visible || holeT < l.d) continue; l.v -= 9.8 * dt; l.m.position.y += l.v * dt; l.m.rotation.x += dt * l.w; if (l.m.position.y < G.y - 15) l.m.visible = false; }
        if (fx && holeT < 1.6 && Math.random() < 0.8) { const a = Math.random() * 6.283; fx.emit(tmp.set(hole.x + Math.cos(a) * hole.r, G.y + 0.2, hole.z + Math.sin(a) * hole.r), 3, 0xd0b080, { speed: 2, life: 1, gravity: 4 }); }
        portalMat.uniforms.open.value = Math.min(1, holeT * 0.5); portalLight.intensity = Math.min(1, holeT * 0.5) * (9 + Math.sin(t * 6) * 1.5); }
      // Lagerfeuer: Licht und Glut
      let bf = null, bd = 1e9; for (const f of fires) { const dd = Math.hypot(f.x - camPos.x, f.z - camPos.z); if (dd < bd) { bd = dd; bf = f; } }
      if (bf && bd < 45) { fireLight.position.set(bf.x, bf.y + 1.3, bf.z); fireLight.intensity = 14 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 2; if (fx) { emitAcc += dt * 18; while (emitAcc > 1) { emitAcc--; fx.emit(tmp.set(bf.x + (Math.random() - 0.5) * 0.4, bf.y + 0.5, bf.z + (Math.random() - 0.5) * 0.4), 1, Math.random() < 0.5 ? 0xff7a20 : 0xffc040, { speed: 0.6, life: 0.8, gravity: -2.4, spread: 0.6 }); } } } else fireLight.intensity = 0;
      // Punktlichter wandern zu den nahen Lichtquellen
      assignT -= dt; if (assignT <= 0) { assignT = 0.4; const near = srcL.map(s => [s, (s.x - camPos.x) ** 2 + (s.z - camPos.z) ** 2]).sort((a, b) => a[1] - b[1]);
        pool.forEach((pl, i) => { const s = near[i]?.[0]; if (!s || near[i][1] > 34 * 34) { pl.userData.s = null; pl.intensity = 0; return; } pl.userData.s = s; pl.color.set(s.c); pl.position.set(s.x, s.y, s.z); }); }
      for (const pl of pool) { const s = pl.userData.s; if (s) pl.intensity = s.k * MD.lights * (0.9 + Math.sin(t * 9 + s.x) * 0.06); }
      if (hand) hand.position.set(camPos.x, camPos.y + 0.4, camPos.z);
    },
  };
}
