// Ebene 3 – Das Frostschloss: baut aus dem Layout die sichtbare Welt. Gelände aus Schnee (gemalt, mit Glitzern),
// Bergkette rundum, verschneite Wälder und Felsen (Windhain), Kristallgärten (Erzlicht), Siegel, Thron, Geysire, Schollen
// und Riesenknochen (Glutkrone, eisig umgefärbt), zugefrorener See, Gletscherspalte mit Eisbrücken, Eishöhle, Lager,
// heiße Quellen und das Frostschloss. Stimmung (Himmel, Licht, Schnee) aus mood3.js.
import * as THREE from 'three';
import { lib, instantiate, StaticBatch, Scatter, updateChunks, WIND, FOLIAGE, FROST, disposeGroup, frostMaterial } from './assets.js';
import { fitWindhain } from './windhain.js';
import { GLOW } from './fx.js';
import { NOISE } from './hubsky.js';
import { makeRng } from './rng.js';
import { buildMood3 } from './mood3.js';
import { iceMaterial, castleMats, Merger, crystalGeo, spireCluster, caveTunnel, tentGeo, iceBridge, buildCastle, mtx, stoneBox } from './ice3.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Feine, kachelbare Struktur für den Schnee (Körnung, Windrippeln)
let DETAIL = null;
function snowDetail(r) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#bfbfbf'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(120,130,150,0.16)'; g.beginPath(); g.arc(r() * 256, r() * 256, 0.6 + r() * 2.2, 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(150,160,185,0.18)'; g.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const y = r() * 256; for (const oy of [-256, 0, 256]) { g.beginPath(); for (let x = -10; x <= 266; x += 8) g.lineTo(x, y + oy + Math.sin(x * 0.05 + i) * 4); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function buildWorld3(L, scene, Q = 1) {
  fitWindhain(); FOLIAGE.value = 0; FROST.value = 1;
  // Glutkrone-Teile (Lava-Farben) stark umfärben, Erzlicht-Kristalle nur leicht
  for (const [n, e] of Object.entries(lib)) { if (n.startsWith('GK_')) for (const p of e.parts) p.mat.userData.frost = [0.85, 1.0]; else if (n.startsWith('EL_')) for (const p of e.parts) p.mat.userData.frost = [0.55, 0.7]; }
  const r = makeRng((L.seed ^ 0x51ce) >>> 0), H = L.heightAt, C = L.castle;
  const group = new THREE.Group(); group.name = 'frost'; scene.add(group);
  const mood = buildMood3(L, { group, scene, Q, r }), MD = mood.M;
  const chunks = [], tag = (list, type) => { for (const c of list) c.type = type; return list; };
  const cell = (v, s) => Math.floor(v / s), ck = (x, z) => `f${cell(x, 90)},${cell(z, 90)}`;
  const sunD = V(...MD.sun[2]).normalize();

  // ================================================================ Gelände: Schneetextur
  const TEX = 2048, SIZE = 300, px = (v) => (v / SIZE + 0.5) * TEX, pm = TEX / SIZE;
  const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
  g.fillStyle = '#e8eef6'; g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 9000; i++) { const x = r() * TEX, y = r() * TEX, rad = 6 + r() * 40; g.fillStyle = i % 3 ? 'rgba(196,212,234,0.18)' : 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x, y, rad, rad * (0.4 + r() * 0.5), r() * 3, 0, 6.3); g.fill(); }
  // Steile Hänge felsig: Rand des Tals, Klippe des Plateaus
  g.lineCap = 'round';
  for (let i = 0; i < 30000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, e = 1.2, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), sl = Math.hypot(gx, gz); if (sl < 0.55) continue;
    const k = Math.min(1, (sl - 0.55) * 1.4), l = (1.2 + r() * 2.5) * pm, ux = gx / sl, uz = gz / sl, v = 112 + r() * 26 | 0;   // Fels als Striche hangabwärts, dazwischen bleibt Schnee liegen
    g.strokeStyle = `rgba(${v - 8},${v},${v + 18},${0.35 * k})`; g.lineWidth = (0.25 + r() * 0.5) * pm; g.beginPath(); g.moveTo(px(x), px(z)); g.lineTo(px(x) + ux * l, px(z) + uz * l); g.stroke(); }
  // Waldboden: bläuliche Schatten, Nadeln
  for (let i = 0; i < 7000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, f = L.forest(x, z); if (f < 0.35) continue; g.fillStyle = `rgba(150,166,196,${0.2 * f})`; g.beginPath(); g.arc(px(x), px(z), (2 + r() * 4) * pm, 0, 6.3); g.fill(); }
  // Baumschatten (fallen von der Sonne weg)
  const sx = -sunD.x / Math.max(0.3, sunD.y), sz = -sunD.z / Math.max(0.3, sunD.y);
  for (const t of L.trees) { const b = lib[t.n]?.box; if (!b) continue; const w = (b.max.x - b.min.x) * 0.45 * t.s, h = b.max.y * t.s * 0.5, cx = px(t.x + sx * h * 0.5), cz = px(t.z + sz * h * 0.5), rad = w * pm;
    const gr = g.createRadialGradient(cx, cz, rad * 0.1, cx, cz, rad * 1.4); gr.addColorStop(0, 'rgba(110,130,175,0.38)'); gr.addColorStop(1, 'rgba(110,130,175,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cz, rad * 1.4, rad * (1 + h * 0.08), Math.atan2(sz, sx), 0, 6.3); g.fill(); }
  // Wege: festgetretener Schnee mit Spuren
  const drawPaths = (w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => { if (!i) g.moveTo(px(x), px(z)); else { const [ax, az] = p[i - 1]; g.quadraticCurveTo(px(ax), px(az), px((ax + x) / 2), px((az + z) / 2)); } }); g.lineTo(px(p.at(-1)[0]), px(p.at(-1)[1])); g.stroke(); } };
  drawPaths(4.4, 'rgba(198,210,228,0.55)'); drawPaths(2.8, '#d3dce8'); drawPaths(1.6, 'rgba(184,196,214,0.55)');
  for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = 0; t < len; t += 0.7 + r() * 0.4) { const sd = Math.floor(t / 0.7) % 2 ? 1 : -1, x = ax + ux * t - uz * sd * 0.22 + (r() - 0.5) * 0.3, z = az + uz * t + ux * sd * 0.22; g.fillStyle = 'rgba(150,165,190,0.35)'; g.beginPath(); g.ellipse(px(x), px(z), 0.13 * pm, 0.07 * pm, Math.atan2(uz, ux), 0, 6.3); g.fill(); } }
  // Plateau des Schlosses: festgetretene Terrasse
  { const gr = g.createRadialGradient(px(C.x), px(C.z), C.r * pm, px(C.x), px(C.z), (C.P + 1) * pm); gr.addColorStop(0, 'rgba(206,216,230,0.9)'); gr.addColorStop(1, 'rgba(206,216,230,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(C.x), px(C.z), (C.P + 1) * pm, 0, 6.3); g.fill(); }
  // Gletscherspalte: tiefblaue Kante
  { const cr = L.crevasse; g.strokeStyle = 'rgba(70,120,190,0.55)'; g.lineWidth = (cr.w + 2.4) * pm; g.lineCap = 'butt'; g.beginPath(); g.moveTo(px(cr.ax), px(cr.az)); g.lineTo(px(cr.bx), px(cr.bz)); g.stroke(); g.strokeStyle = 'rgba(20,50,110,0.9)'; g.lineWidth = cr.w * pm; g.stroke(); }
  // Lichtungen der Siegel: Runenkreis, Quellen: dunkler, nasser Fels, Lagerfeuer: Asche
  for (const s of L.seals) { g.strokeStyle = 'rgba(120,170,230,0.45)'; g.lineWidth = 0.35 * pm; g.beginPath(); g.arc(px(s.x), px(s.z), 5.2 * pm, 0, 6.3); g.stroke(); g.beginPath(); g.arc(px(s.x), px(s.z), 4.4 * pm, 0, 6.3); g.stroke(); }
  for (const q of L.springs) { const gr = g.createRadialGradient(px(q.x), px(q.z), q.r * pm * 0.6, px(q.x), px(q.z), (q.r + 2.2) * pm); gr.addColorStop(0, 'rgba(80,90,100,0.9)'); gr.addColorStop(1, 'rgba(80,90,100,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(q.x), px(q.z), (q.r + 2.2) * pm, 0, 6.3); g.fill(); }
  for (const f of L.fires) { const gr = g.createRadialGradient(px(f.x), px(f.z), 0, px(f.x), px(f.z), 3.2 * pm); gr.addColorStop(0, 'rgba(70,64,60,0.85)'); gr.addColorStop(1, 'rgba(120,120,130,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(f.x), px(f.z), 3.2 * pm, 0, 6.3); g.fill(); }
  const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const SEG = Q >= 1 ? 230 : 180, geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); geo.computeVertexNormals(); }
  const groundMat = new THREE.MeshLambertMaterial({ map: gt });
  const spark = { value: MD.sparkle }, sunU = { value: sunD };
  { const det = DETAIL || (DETAIL = snowDetail(makeRng(808)));
    groundMat.onBeforeCompile = (sh) => { sh.uniforms.uDet = { value: det }; sh.uniforms.uSpark = spark; sh.uniforms.uSun = sunU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;').replace('#include <project_vertex>', '#include <project_vertex>\n  vSW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; uniform float uSpark; uniform vec3 uSun; varying vec3 vSW;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= 0.82 + 0.36 * texture2D(uDet, vMapUv * 60.0).r;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 cell = floor(vSW * 9.0); float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            vec3 vd = normalize(cameraPosition - vSW); float glint = step(0.993, h) * pow(max(0.0, dot(reflect(-vd, vec3(0.0, 1.0, 0.0)), uSun)), 3.0);
            float tw = 0.5 + 0.5 * sin(dot(vd, vec3(40.0)) + h * 50.0); totalEmissiveRadiance += vec3(1.0, 0.98, 0.94) * glint * tw * uSpark * 1.6; }`); };
    groundMat.customProgramCacheKey = () => 'schnee'; }
  const ground = new THREE.Mesh(geo, groundMat); ground.matrixAutoUpdate = false; group.add(ground);
  // Bergkette rundum (Gelände weiter außen, Fels an steilen Hängen) und ferne Gipfel
  { const ring = new THREE.RingGeometry(140, 330, 120, 14).rotateX(-Math.PI / 2), P = ring.attributes.position, col = [];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = H(x, z) + Math.max(0, Math.hypot(x, z) - 180) * 0.35; P.setY(i, h); }
    ring.computeVertexNormals(); const N = ring.attributes.normal;
    for (let i = 0; i < P.count; i++) { const k = Math.max(0, Math.min(1, (N.getY(i) - 0.55) / 0.25)), rock = [0.5, 0.56, 0.66], snow = [0.93, 0.95, 0.99]; col.push(...rock.map((v, j) => v + (snow[j] - v) * k)); }
    ring.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    group.add(new THREE.Mesh(ring, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    const peaks = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * 0.2, d = 300 + r() * 90, h = 70 + r() * 90, w = 40 + r() * 40, cg = new THREE.ConeGeometry(w, h, 6 + Math.floor(r() * 3), 3).translate(Math.cos(a) * d, h / 2 + 10, Math.sin(a) * d).toNonIndexed(), cc = [];
      const pp = cg.attributes.position; for (let k = 0; k < pp.count; k++) { const s = pp.getY(k) > 10 + h * (0.45 + r() * 0.1) ? 1 : 0; cc.push(s ? 0.95 : 0.48, s ? 0.97 : 0.55, s ? 1.0 : 0.68); } cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cg.deleteAttribute('uv'); peaks.push(cg); }
    let n = 0; for (const p of peaks) n += p.attributes.position.count; const pos = new Float32Array(n * 3), cc = new Float32Array(n * 3); let o = 0; for (const p of peaks) { pos.set(p.attributes.position.array, o * 3); cc.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); pg.computeVertexNormals();
    group.add(new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); }

  // ================================================================ Zugefrorener See (eigener Shader: Tiefe, Risse, Schneeverwehungen, dünnes Eis)
  const lake = L.lake, thinU = []; for (let i = 0; i < 6; i++) { const t = L.thin[i]; thinU.push(t ? new THREE.Vector4(t.x, t.z, t.r, 0) : new THREE.Vector4(0, 0, 0, -1)); }
  const iceMat = new THREE.ShaderMaterial({ fog: true, transparent: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 }, thin: { value: thinU }, c: { value: new THREE.Vector3(lake.x, lake.z, lake.r) }, night: { value: MD.night || MD.eclipse ? 1 : 0 } },
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t; uniform vec4 thin[6]; uniform vec3 c; uniform float night; varying vec3 vW; ${NOISE}
      #include <fog_pars_fragment>
      float cracks(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5453); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; }
      void main(){ vec2 p = vW.xz; float d = length(p - c.xy) / c.z;
        vec3 deep = mix(vec3(0.16, 0.38, 0.6), vec3(0.04, 0.1, 0.22), night), sh = mix(vec3(0.62, 0.82, 0.94), vec3(0.2, 0.32, 0.5), night);
        float n = fbm(vec3(p * 0.15, 1.0)); vec3 col = mix(deep, sh, smoothstep(0.2, 1.0, d) * 0.8 + n * 0.25);
        float cr = smoothstep(0.06, 0.0, cracks(p * 0.35)) * 0.55 + smoothstep(0.04, 0.0, cracks(p * 1.1 + 3.0)) * 0.35; col = mix(col, vec3(0.9, 0.97, 1.0), cr * (1.0 - night * 0.4));
        float snow = smoothstep(0.55, 0.8, fbm(vec3(p * 0.22, 4.0)) + d * 0.35); col = mix(col, vec3(0.8, 0.85, 0.92) * (1.0 - night * 0.6), snow * 0.85);
        for (int i = 0; i < 6; i++) { if (thin[i].w < -0.5) continue; float td = length(p - thin[i].xy) / thin[i].z;
          if (thin[i].w > 0.5) { col = mix(col, vec3(0.01, 0.04, 0.09) + 0.04 * sin(t * 2.0 + td * 9.0), smoothstep(1.0, 0.85, td)); col = mix(col, vec3(0.95), smoothstep(0.08, 0.0, abs(td - 1.0)) * 0.8); }
          else { col = mix(col, vec3(0.2, 0.44, 0.62), smoothstep(1.0, 0.6, td) * 0.6); col = mix(col, vec3(0.95, 1.0, 1.0), smoothstep(0.05, 0.0, cracks(p * 3.0)) * smoothstep(1.1, 0.5, td)); } }
        col += vec3(0.6, 0.8, 1.0) * pow(1.0 - abs(normalize(cameraPosition - vW).y), 3.0) * 0.1 * (1.0 - night * 0.6);
        gl_FragColor = vec4(col, smoothstep(1.08, 0.94, d));
        #include <fog_fragment>
      }` });
  const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(lake.r + 1.2, 56).rotateX(-Math.PI / 2), iceMat); lakeMesh.position.set(lake.x, lake.y + 0.06, lake.z); group.add(lakeMesh);

  // ================================================================ Feste Bausteine (Batches mit Frost)
  const fixed = new StaticBatch({ frost: true }), poiB = new StaticBatch({ frost: true }), deko = new StaticBatch({ frost: true, lod: ['near', 46], range: 46 });
  const ice = frostMaterial(iceMaterial(0xa6dcf6)), iceDeep = iceMaterial(0x5aa8e0, { emissive: 0x0a3050, rimK: 1.1, side: THREE.DoubleSide }), merge = new Merger();
  for (const s of L.statics) { if (!lib[s.n]) continue; fixed.add(s.n, mtx(s.x, H(s.x, s.z) + (s.dy || 0) - 0.05, s.z, s.rot, s.s), ck(s.x, s.z)); }
  for (const k of L.rocks) if (lib[k.n]) fixed.add(k.n, mtx(k.x, H(k.x, k.z) - 0.25 * k.s, k.z, k.rot, k.s), ck(k.x, k.z));
  for (const o of L.small) if (lib[o.n]) deko.add(o.n, mtx(o.x, H(o.x, o.z) - 0.03, o.z, o.rot, o.s), `${cell(o.x, 36)},${cell(o.z, 36)}`);
  // Eisnadeln
  for (const s of L.spires) spireCluster(merge, ice, s, H, r);
  // Kristalle (Erzlicht) im Kristallgarten
  const glowPos = [], glowCol = [], gcol = (c, k = 1) => { const q = new THREE.Color(c); return [q.r * k, q.g * k, q.b * k]; };
  const addGlow = (x, y, z, c, k) => { glowPos.push(x, y, z); glowCol.push(...gcol(c, k)); };
  for (const c of L.crystals) { const n = lib.EL_Kristall ? 'EL_Kristall' : null; if (n) poiB.add(n, mtx(c.x, H(c.x, c.z) - 0.1, c.z, c.rot, c.s * 1.5), ck(c.x, c.z)); else merge.add(crystalGeo(0.5 * c.s, 2.4 * c.s), ice, mtx(c.x, H(c.x, c.z) - 0.1, c.z, c.rot)); addGlow(c.x, H(c.x, c.z) + 1.2 * c.s, c.z, c.c ? 0xd08aff : 0x7ae8ff, 0.7 * MD.glow); }
  for (const o of L.small) if (o.glow) addGlow(o.x, H(o.x, o.z) + 0.35, o.z, 0x7affe0, 0.35 * MD.glow);
  // Orte
  const tents = [], fires = [], springMeshes = [], geysers = [];
  const clothMats = [0xd8662a, 0xb83a2c, 0xc8a46a].map(c => { const m = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true }); m.userData.frost = [0.15, 1.0]; return frostMaterial(m); });
  for (const o of L.pois) {
    const y = H(o.x, o.z);
    if (o.k === 'hoehle') { caveTunnel(merge, ice, o, H); for (const lz of [-5, -2, 1, 4]) for (const sd of [-1, 1]) { const [x, z] = o.toW(sd * (o.wIn / 2 - 0.2), lz); if (lib.EL_Kristall) poiB.add('EL_Kristall', mtx(x, H(x, z) - 0.1, z, r() * 6, 0.7 + r() * 0.4), ck(x, z)); addGlow(x, H(x, z) + 0.7, z, 0x6ad8ff, 0.8 * MD.glow); }
      for (let lz = -6; lz <= 6; lz += 1.6) for (const lx of [-1.2, 0.4, 1.5]) { const [x, z] = o.toW(lx + (r() - 0.5) * 0.4, lz); if (lib.GK_Zapfen && r() < 0.7) poiB.add('GK_Zapfen', mtx(x, H(x, z) + 4.1 + r() * 0.3, z, r() * 6, 0.7 + r() * 0.5), ck(x, z)); } }
    else if (o.k === 'ruine') { const { stone } = castleMats(); for (const [ax, az, bx, bz] of o.walls) { const [x0, z0] = o.toW(ax, az), [x1, z1] = o.toW(bx, bz), len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.2); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h = 1.2 + Math.abs(Math.sin(i * 1.7 + ax)) * 2.6 * (1 - Math.abs(u - 0.5)), x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; merge.add(stoneBox(len / n + 0.05, h, 0.9), stone, mtx(x, H(x, z) + h / 2 - 0.2, z, Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2)); } } }
    else if (o.k === 'riese') { for (const [n, lx, lz, rot, s] of o.bones) { const [x, z] = o.toW(lx, lz); if (lib[n]) poiB.add(n, mtx(x, H(x, z) - 0.3, z, o.rot + rot, s), ck(x, z)); } }
    else if (o.k === 'steinkreis') { for (const s of o.stones) { if (lib.RW_Menhir) poiB.add('RW_Menhir', mtx(s.x, H(s.x, s.z) - 0.2, s.z, s.rot, s.s), ck(s.x, s.z)); addGlow(s.x, H(s.x, s.z) + 1.6, s.z, MD.rune, 0.55); } }
    else if (o.k === 'geysire') { }
  }
  for (const t of L.tents) { const m = new THREE.Mesh(tentGeo(), clothMats[tents.length % 3]); m.position.set(t.x, H(t.x, t.z) - 0.05, t.z); m.rotation.y = t.rot; group.add(m); tents.push(m); }
  const logGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.3, 6), logMat = new THREE.MeshLambertMaterial({ color: 0x3a2a1c });
  for (const f of L.fires) { const lg = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(logGeo, logMat); m.rotation.set(1.15, i * 1.26, 0); m.position.y = 0.32; lg.add(m); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), new THREE.MeshLambertMaterial({ color: 0x5a6070 })); m.position.set(Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75); lg.add(m); }
    lg.position.set(f.x, H(f.x, f.z), f.z); group.add(lg); fires.push({ ...f, y: H(f.x, f.z) }); addGlow(f.x, H(f.x, f.z) + 0.6, f.z, 0xff9a40, 1.2); }
  const springMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 } },
    vertexShader: `varying vec2 vU;
      #include <fog_pars_vertex>
      void main(){ vU = uv - 0.5; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t; varying vec2 vU;
      #include <fog_pars_fragment>
      void main(){ float d = length(vU) * 2.0, w = sin(d * 18.0 - t * 2.5) * 0.5 + 0.5; vec3 c = mix(vec3(0.22, 0.62, 0.66), vec3(0.55, 0.9, 0.88), (1.0 - d) * 0.6 + w * 0.12);
        gl_FragColor = vec4(c, smoothstep(1.0, 0.86, d) * 0.92);
        #include <fog_fragment>
      }` });
  for (const q of L.springs) { const m = new THREE.Mesh(new THREE.CircleGeometry(q.r, 28).rotateX(-Math.PI / 2), springMat); m.position.set(q.x, H(q.x, q.z) + 0.08, q.z); group.add(m); springMeshes.push(m); }
  for (const gy of L.geysers) { const y = H(gy.x, gy.z); if (lib.GK_Geysir) poiB.add('GK_Geysir', mtx(gy.x, y - 0.1, gy.z, r() * 6, 0.8), ck(gy.x, gy.z));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 1, 10, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xe0f6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    col.position.set(gy.x, y, gy.z); col.scale.set(1, 0.01, 1); group.add(col); geysers.push({ ...gy, y, col, st: 0, t: 0 }); }
  for (const f of L.floes || []) if (lib.GK_Scholle) poiB.add('GK_Scholle', mtx(f.x, lake.y + 0.02, f.z, f.rot, f.s), ck(f.x, f.z));
  // Laternen am Weg (Windhain)
  for (const l of L.lanterns) { if (lib.RW_Lantern) fixed.add('RW_Lantern', mtx(l.x, H(l.x, l.z) - 0.05, l.z, l.rot), ck(l.x, l.z)); addGlow(l.x + Math.cos(-l.rot) * 0.82, H(l.x, l.z) + 2.5, l.z + Math.sin(-l.rot) * 0.82, MD.lamp, 1.1); }

  // ================================================================ Gletscherspalte: Eiswände, leuchtende Tiefe, Brücken
  { const cr = L.crevasse, ux = cr.ux, uz = cr.uz, nx = cr.nx, nz = cr.nz, cuts = cr.bridges.map(b => [b * cr.len - 1.9, b * cr.len + 1.9]);
    const wallGeo = [], step = 1.2;
    for (const sd of [-1, 1]) for (let t = 0; t < cr.len - 0.01; t += step) {
      const t1 = Math.min(cr.len, t + step), mid = (t + t1) / 2; if (cuts.some(([a, b]) => mid > a && mid < b)) continue;
      const p0 = [cr.ax + ux * t + nx * sd * cr.w / 2, cr.az + uz * t + nz * sd * cr.w / 2], p1 = [cr.ax + ux * t1 + nx * sd * cr.w / 2, cr.az + uz * t1 + nz * sd * cr.w / 2];
      const y0 = H(p0[0] + nx * sd * 0.8, p0[1] + nz * sd * 0.8), y1 = H(p1[0] + nx * sd * 0.8, p1[1] + nz * sd * 0.8), j = (Math.sin(t * 3.1 + sd) * 0.25);
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([p0[0], y0 + 0.1, p0[1], p1[0], y1 + 0.1, p1[1], p0[0] - nx * sd * (0.6 + j), -10, p0[1] - nz * sd * (0.6 + j), p1[0] - nx * sd * (0.6 - j), -10, p1[1] - nz * sd * (0.6 - j)], 3)); q.setIndex(sd > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]); q.computeVertexNormals(); wallGeo.push(q.toNonIndexed());
    }
    for (const q of wallGeo) merge.add(q, iceDeep);
    const depth = new THREE.Mesh(new THREE.PlaneGeometry(cr.len, cr.w + 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3ac0ff, fog: true }));
    depth.position.set((cr.ax + cr.bx) / 2, -9.6, (cr.az + cr.bz) / 2); depth.rotation.y = -Math.atan2(uz, ux); group.add(depth);
    const railMat = new THREE.MeshLambertMaterial({ color: 0xc8b090 });
    for (const b of cr.bridges) iceBridge(merge, ice, railMat, cr, b, H); }

  // ================================================================ Frostsiegel (Glutkrone-Siegel, eisig) mit Runenring und Lichtsäule
  const seals = L.seals.map((s) => {
    const y = H(s.x, s.z), g2 = new THREE.Group(); g2.position.set(s.x, y, s.z); group.add(g2);
    const model = lib.GK_Siegel ? instantiate('GK_Siegel') : new THREE.Mesh(crystalGeo(0.6, 3), ice); if (lib.GK_Siegel) model.traverse(o => { if (o.isMesh) o.material = frostMaterial(o.material); }); model.scale.setScalar(1.5); model.rotation.y = s.rot; g2.add(model);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.4, m = new THREE.Mesh(crystalGeo(0.28, 1.8 + (k % 2) * 0.6), ice); m.position.set(Math.cos(a) * 3.4, -0.2, Math.sin(a) * 3.4); m.rotation.set((Math.random() - 0.5) * 0.3, a, 0.2 * (k % 2 ? 1 : -1)); g2.add(m); }
    const ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, p: { value: 0 }, on: { value: 0 }, c: { value: new THREE.Color(MD.rune) } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; uniform float p; uniform float on; uniform vec3 c; varying vec2 vU;
        void main(){ float d = length(vU) * 2.0, a = atan(vU.y, vU.x) / 6.2832 + 0.5; float ring = smoothstep(0.035, 0.0, abs(d - 0.9)), fill = step(a, p) * ring * 1.6;
          float runes = smoothstep(0.03, 0.0, abs(d - 0.78)) * step(0.5, fract(a * 24.0)) * 0.6;
          float pulse = 0.45 + 0.35 * sin(t * 3.0); gl_FragColor = vec4(c * ((ring * 0.35 + runes) * (0.4 + on * pulse) + fill), 1.0); }` });
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), ringMat); ring.position.y = 0.08; g2.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 60, 12, 1, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: MD.rune, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); g2.add(beam);
    addGlow(s.x, y + 3.6, s.z, MD.rune, 0.9);
    return { s, g: g2, model, ringMat, beam, st: 0 };
  });

  // ================================================================ Schloss
  const castle = buildCastle(C, H, r, { window: MD.window, lamp: MD.lamp, rune: MD.rune }); group.add(castle.group);
  for (const l of castle.lamps) if (lib.CandleStickTriple) fixed.add('CandleStickTriple', mtx(l.x, l.y - 1.05, l.z, 0, 2.4), 'schloss');
  if (lib.GK_Thron) poiB.add('GK_Thron', mtx(L.throne.x, C.h - 0.25, L.throne.z, 0, 1.7), 'schloss');
  if (lib.GK_Banner) for (const sd of [-1, 1]) poiB.add('GK_Banner', mtx(C.x + sd * (C.gate.w / 2 + 2.8), C.h + 3.2, C.gate.z + 2.7, 0, 1.6), 'schloss');
  if (lib.GK_Becken) for (const sd of [-1, 1]) { const x = C.x + sd * 6.5, z = L.throne.z + 1.5; poiB.add('GK_Becken', mtx(x, C.h - 0.2, z, 0, 1.1), 'schloss'); addGlow(x, C.h + 1.2, z, MD.rune, 1.2); }
  // Hofboden: Platten im Kreis, in der Mitte ein Schneestern aus blauen Steinen
  { const cvs = document.createElement('canvas'); cvs.width = cvs.height = 1024; const q = cvs.getContext('2d'), c0 = 512, sc = 512 / (C.r + 1.3);
    q.fillStyle = '#cfd8e4'; q.fillRect(0, 0, 1024, 1024);
    for (let ring2 = 1; ring2 < 14; ring2++) { const rr = ring2 * 1.3 * sc, n = Math.max(6, Math.round(ring2 * 7)); for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; q.fillStyle = `rgb(${200 + (k * 13 + ring2 * 7) % 30},${210 + (k * 7) % 24},${222 + (k * 5 + ring2) % 22})`; q.beginPath(); q.arc(c0, c0, rr, a0 + 0.01, a1 - 0.01); q.arc(c0, c0, rr - 1.3 * sc + 3, a1 - 0.01, a0 + 0.01, true); q.closePath(); q.fill(); } }
    q.strokeStyle = '#3a6ab8'; q.lineWidth = 16; q.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; q.beginPath(); q.moveTo(c0, c0); q.lineTo(c0 + Math.cos(a) * 300, c0 + Math.sin(a) * 300); q.stroke(); for (const f of [0.45, 0.72]) { const bx = c0 + Math.cos(a) * 300 * f, by = c0 + Math.sin(a) * 300 * f; for (const sd of [-1, 1]) { q.beginPath(); q.moveTo(bx, by); q.lineTo(bx + Math.cos(a + sd * 0.8) * 70, by + Math.sin(a + sd * 0.8) * 70); q.stroke(); } } }
    q.fillStyle = '#7ab8f0'; q.beginPath(); q.arc(c0, c0, 40, 0, 6.3); q.fill();
    const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const fm = new THREE.MeshLambertMaterial({ map: tx }); fm.userData.frost = [0.05, 0.25];
    const floor = new THREE.Mesh(new THREE.CircleGeometry(C.r + 1.3, 64).rotateX(-Math.PI / 2), frostMaterial(fm)); floor.position.set(C.x, C.h + 0.03, C.z); group.add(floor); }

  // ================================================================ Bewuchs: Bäume in zwei Detailstufen (wie Ebene 1), immer sichtbar
  const TREE = Math.round(40 + 22 * Q), trees = new Scatter(48, TREE, 'cut', true), treesFar = new StaticBatch({ lod: ['far', TREE] }), rim = new StaticBatch({ frost: true });
  const big = (o) => `${cell(o.x, 130)},${cell(o.z, 130)}`;
  for (const t of L.trees) { if (!lib[t.n]) continue; const y = H(t.x, t.z) - 0.3; if (!lib[t.n + '_fern']) { rim.add(t.n, mtx(t.x, y, t.z, t.rot, t.s), big(t)); continue; } trees.add(t.n, t.x, y, t.z, t.rot, t.s); treesFar.add(t.n + '_fern', mtx(t.x, y, t.z, t.rot, t.s), big(t)); }
  merge.build(group);
  chunks.push(...tag(fixed.build(group), 'fest'), ...tag(poiB.build(group), 'marke'), ...tag(deko.build(group), 'gras'), ...tag(trees.build(group), 'baum'), ...tag(treesFar.build(group), 'baum'), ...tag(rim.build(group), 'baum'));

  // ================================================================ Leuchtpunkte, Lichter, Effekte
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glows = new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.4, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(glows);
  const cglows = new THREE.Points(castle.glowGeo, new THREE.PointsMaterial({ size: 1.6, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(cglows);
  // Lichtquellen für den wandernden Vorrat an Punktlichtern: Laternen, Feuer, Schlosslampen, Kristalle
  const srcL = [...L.lanterns.map(l => ({ x: l.x + Math.cos(-l.rot) * 0.82, y: H(l.x, l.z) + 2.5, z: l.z + Math.sin(-l.rot) * 0.82, c: MD.lamp, k: 6 })), ...fires.map(f => ({ x: f.x, y: f.y + 1.2, z: f.z, c: 0xff8a3a, k: 12, fire: true })), ...castle.lamps.map(l => ({ x: l.x, y: l.y, z: l.z, c: MD.lamp, k: 7 })),
    ...L.crystals.filter((c, i) => i % 3 === 0).map(c => ({ x: c.x, y: H(c.x, c.z) + 1.5, z: c.z, c: c.c ? 0xc88aff : 0x6ad8ff, k: 4 * MD.glow }))];
  const pool = []; for (let i = 0; i < (Q >= 1 ? 4 : 2); i++) { const pl = new THREE.PointLight(0xffa850, 0, 12, 1.5); group.add(pl); pool.push(pl); }
  const hand = MD.night || MD.eclipse || MD.storm ? new THREE.PointLight(MD.storm ? 0xe0e8f4 : 0xb8c8ff, MD.storm ? 2.2 : 3, 12, 1.3) : null; if (hand) group.add(hand);
  // Portal nach dem Boss
  const portalMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { t: { value: 0 }, open: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform float open; varying vec2 vU; void main(){ float d = length(vU) * 2.0, a = atan(vU.y, vU.x); float sw = sin(a * 4.0 + d * 10.0 - t * 2.4) * 0.5 + 0.5;
      vec3 c = mix(vec3(0.1, 0.4, 0.7), vec3(0.75, 0.95, 1.0), sw * (1.0 - d * 0.5)); gl_FragColor = vec4(c, smoothstep(1.0, 0.8, d) * open * 0.9); }` });
  const portal = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), portalMat); portal.position.set(L.exit.x, C.h + 1.9, L.exit.z); portal.visible = false; group.add(portal);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 14, 1.4); group.add(fireLight);
  // Fallende Eiszapfen in der Höhle
  const drops = (L.drops || []).map((d) => { const m = lib.GK_Zapfen ? instantiate('GK_Zapfen') : new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.2, 6).rotateX(Math.PI), ice); if (lib.GK_Zapfen) m.traverse(o => { if (o.isMesh) o.material = frostMaterial(o.material); }); m.scale.setScalar(d.s * 1.3); m.position.set(d.x, H(d.x, d.z) + d.y, d.z); group.add(m); return { d, m, y0: H(d.x, d.z) + d.y, st: 0, v: 0 }; });
  const holes = new Set();
  let barrier = 1, portalOpen = 0, shimmer = 0, assignT = 0, emitAcc = 0;
  const tmp = V();
  const resetAll = () => { for (const s of seals) { s.st = 0; s.model.visible = true; s.ringMat.uniforms.p.value = 0; s.ringMat.uniforms.on.value = 0; s.beam.material.opacity = 0; } barrier = 1; castle.gate.visible = true; castle.gate.scale.set(1, 1, 1); for (const rn of castle.runes) rn.material.color.set(0x8aa0b8); portal.visible = false; portalOpen = 0; for (const d of drops) { d.st = 0; d.v = 0; d.m.position.y = d.y0; d.m.rotation.set(0, 0, 0); d.m.visible = true; } holes.clear(); for (const u of iceMat.uniforms.thin.value) if (u.w > 0.5) u.w = 0; for (const gy of geysers) { gy.st = 0; gy.col.material.opacity = 0; } };

  return {
    group, chunks, fog: scene.fog, background: scene.background, sunDir: mood.sunDir, sunOccluders: [], foliage: 0,
    dispose() { disposeGroup(group); },
    reset: resetAll,
    onObj(ev) {
      if (ev.k === 'siegel') { const s = seals[ev.i]; if (!s) return; if (ev.st === 1) { s.st = 1; s.ringMat.uniforms.on.value = 1; s.ringMat.uniforms.p.value = ev.p ?? 0; }
        else if (ev.st === 2 && s.st !== 2) { s.st = 2; s.model.visible = false; s.ringMat.uniforms.p.value = 1; s.burst = 1; const rn = castle.runes[ev.n - 1]; if (rn) rn.material.color.set(MD.rune); sfx('explode'); } return; }
      if (ev.k === 'frosttor') { barrier = 0.999; for (const rn of castle.runes) rn.material.color.set(MD.rune); sfx('explode'); return; }
      if (ev.k === 'eisbruch') { const u = iceMat.uniforms.thin.value[ev.i]; if (u) u.w = 1; sfx('fizzle'); return; }
      if (ev.k === 'geysir') { const gy = geysers[ev.i]; if (gy) { gy.st = ev.st; gy.t = 0; } return; }
      if (ev.k === 'zapfen') { const d = drops[ev.i]; if (!d) return; if (ev.st === 1 && d.st === 0) d.st = 1; else if (ev.st === 2 && d.st < 2) { d.st = 2; d.v = 0; } return; }
      if (ev.k === 'f3portal') { portal.visible = true; return; }
    },
    update(dt, t, camPos, fx) {
      FROST.value = 1; FOLIAGE.value = 0; WIND.value = t * (MD.storm ? 2.2 : 1);
      updateChunks(chunks, camPos); mood.update(dt, t, camPos);
      iceMat.uniforms.t.value = t; springMat.uniforms.t.value = t; portalMat.uniforms.t.value = t;
      glows.material.size = 1.4 + Math.sin(t * 5) * 0.05; cglows.material.size = 1.6 + Math.sin(t * 3.3) * 0.08;
      // Siegel: Ring füllt sich, gebrochen = Lichtsäule
      for (const s of seals) { s.ringMat.uniforms.t.value = t; if (s.st === 2) { s.beam.material.opacity = Math.min(0.55, s.beam.material.opacity + dt * 0.8) * (0.85 + Math.sin(t * 2.4) * 0.15); if (s.burst && fx) { s.burst = 0; fx.emit(tmp.set(s.s.x, H(s.s.x, s.s.z) + 2.5, s.s.z), 80, MD.rune, { speed: 6, life: 1.2, gravity: 1 }); } }
        else if (s.st === 1 && fx && Math.random() < dt * 20) { const a = Math.random() * 6.283; fx.emit(tmp.set(s.s.x + Math.cos(a) * 4.8, H(s.s.x, s.s.z) + 0.2, s.s.z + Math.sin(a) * 4.8), 1, MD.rune, { speed: 1, life: 1, gravity: -2 }); } }
      // Eissperre bricht
      if (barrier < 1 && barrier > 0) { barrier = Math.max(0, barrier - dt * 0.8); castle.gate.scale.set(1, barrier, 1); castle.barrierMat.opacity = 0.72 * barrier; if (fx && Math.random() < dt * 40) fx.emit(tmp.set(C.x + (Math.random() - 0.5) * C.gate.w, C.h + Math.random() * 5 * barrier, C.gate.z + 0.4), 2, 0xc8f4ff, { speed: 3, life: 0.9, gravity: 6 }); if (barrier <= 0) castle.gate.visible = false; }
      else if (barrier === 1) { shimmer += dt; castle.barrierMat.userData.rimK.value = 1.2 + Math.sin(shimmer * 2.2) * 0.3; }
      // Portal
      if (portal.visible) { portalOpen = Math.min(1, portalOpen + dt * 0.7); portalMat.uniforms.open.value = portalOpen; portal.lookAt(camPos.x, portal.position.y, camPos.z); }
      // Geysire: Warnung (Blubbern), dann Ausbruch
      for (const gy of geysers) { gy.t += dt; if (gy.st === 1 && fx && Math.random() < dt * 22) fx.emit(tmp.set(gy.x + (Math.random() - 0.5) * 0.6, gy.y + 0.3, gy.z + (Math.random() - 0.5) * 0.6), 1, 0xe8f8ff, { speed: 1.5, life: 0.5, gravity: 3 });
        if (gy.st === 2) { const k = Math.min(1, gy.t / 0.25) * Math.max(0, 1 - Math.max(0, gy.t - 1.4) / 0.8); gy.col.scale.set(1, 0.01 + 7 * k, 1); gy.col.material.opacity = 0.55 * k; if (fx && k > 0.2 && Math.random() < dt * 60) fx.emit(tmp.set(gy.x, gy.y + Math.random() * 6 * k, gy.z), 2, 0xf0faff, { speed: 2.5, life: 1.0, gravity: -1, spread: 1 }); if (gy.t > 2.3) { gy.st = 0; gy.col.material.opacity = 0; } } }
      // Fallende Eiszapfen
      for (const d of drops) { if (d.st === 1) { d.m.rotation.z = Math.sin(t * 40) * 0.05; if (fx && Math.random() < dt * 10) fx.emit(tmp.set(d.d.x, d.y0 - 0.3, d.d.z), 1, 0xe0f4ff, { speed: 0.2, life: 0.6, gravity: 5 }); }
        else if (d.st === 2 && d.m.visible) { d.v -= 16 * dt; d.m.position.y += d.v * dt; const gy = H(d.d.x, d.d.z) + 0.2; if (d.m.position.y <= gy) { d.m.visible = false; d.st = 3; if (fx) fx.emit(tmp.set(d.d.x, gy, d.d.z), 40, 0xd8f4ff, { speed: 3.5, life: 0.7, gravity: 6 }); sfx('explode'); } } }
      // Feuer, Dampf, Glut
      let bf = null, bd = 1e9; for (const f of fires) { const dd = Math.hypot(f.x - camPos.x, f.z - camPos.z); if (dd < bd) { bd = dd; bf = f; } }
      if (bf && bd < 45) { fireLight.position.set(bf.x, bf.y + 1.3, bf.z); fireLight.intensity = 14 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 2; if (fx) { emitAcc += dt * 26; while (emitAcc > 1) { emitAcc--; fx.emit(tmp.set(bf.x + (Math.random() - 0.5) * 0.4, bf.y + 0.4, bf.z + (Math.random() - 0.5) * 0.4), 1, Math.random() < 0.5 ? 0xff7a20 : 0xffc040, { speed: 0.6, life: 0.8, gravity: -2.4, spread: 0.6 }); } } } else fireLight.intensity = 0;
      if (fx) for (const q of L.springs) if (Math.hypot(q.x - camPos.x, q.z - camPos.z) < 50 && Math.random() < dt * 8 * q.r) fx.emit(tmp.set(q.x + (Math.random() - 0.5) * q.r * 1.4, H(q.x, q.z) + 0.2, q.z + (Math.random() - 0.5) * q.r * 1.4), 1, 0xe8f2f6, { speed: 0.4, life: 2.4, gravity: -0.8, spread: 1 });
      // Punktlichter wandern zu den nahen Lichtquellen
      assignT -= dt; if (assignT <= 0) { assignT = 0.4; const near = srcL.filter(s => !s.fire).map(s => [s, (s.x - camPos.x) ** 2 + (s.z - camPos.z) ** 2]).sort((a, b) => a[1] - b[1]);
        pool.forEach((pl, i) => { const s = near[i]?.[0]; if (!s || near[i][1] > 32 * 32) { pl.userData.s = null; pl.intensity = 0; return; } pl.userData.s = s; pl.color.set(s.c); pl.position.set(s.x, s.y, s.z); }); }
      for (const pl of pool) { const s = pl.userData.s; if (s) pl.intensity = s.k * MD.lights * (0.92 + Math.sin(t * 9 + s.x) * 0.05); }
      if (hand) hand.position.set(camPos.x, camPos.y + 0.4, camPos.z);
    },
  };
}
