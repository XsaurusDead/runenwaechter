// Ebene 2 – Das Frostschloss: baut aus dem Layout die sichtbare Welt. Gelände aus Schnee (gemalt, mit Glitzern), Bergkette rundum,
// zugefrorener See und Gletscherspalte; alles Gebaute und Gewachsene stammt aus dem Frost-Paket „Raureif“: Schloss (Ringmauer,
// Mauer- und Spitztürme, Torbau, Bergfried, Prunktreppe, Kandelaber), Frostwald, Kristalle, Eisnadeln, Siegel, Lager, Quellen,
// Geysire, Riesengerippe, Steinkreis, Brücken und Laternen. Bewegte Teile (Fahnen, Flammen, Ringe, Dampf, Wind) bewegt der
// Shader aus rfmove.js. Stimmung (Himmel, Licht, Schnee) aus mood2.js. Seit dem Paket „Nordlicht“ kommen Kit, Figuren und Effekte
// von dort, dazu seine Zusatzmodelle: Eishöhlen-Tunnel, Ruinenmauern, See, Gletscherspalte, Gipfel, Schlosshof, Eissperre und
// Minentor (mit Clips) und die Frost-Minenteile am Mineneingang. Das Polarlicht der Polarnacht ist ein eigener Shader (mood2.js).
import * as THREE from 'three';
import { still, unterTage } from './scenegraph.js';
import { kacheln } from './cells.js';
import { hatWasser, hatEis, hatWA, Wasser, Springfisch, treibend, schollen, lichtAus } from './wasser.js';
import { lib, instantiate, eigenesMat, StaticBatch, Scatter, WIND, FOLIAGE, FROST, disposeGroup, frostMaterial, spawnAnimated } from './assets.js';
import { RFT } from './rfmove.js';
import { GLOW } from './fx.js';
import { NOISE } from './hubsky.js';
import { makeRng } from './rng.js';
import { buildMood2 } from './mood2.js';
import { RK, GRENZEN2, hatRK, schneeboden, bergkette } from './reifkrone.js';
import { iceMaterial, Merger, stairParts, gateBarrier, mtx, mtxS } from './ice2.js';
import { sfx } from './audio.js';
import { eissperre, minentor, schlossherz } from './tore.js';
import { frostsiegel } from './ziele.js';
import { geysire, duennesEis, eiszapfen } from './fallen.js';
import { makeGround } from './stand.js';
import { Spuren, neigung } from './spuren.js';
import { lichthoefe } from './lichthof.js';
import { verwischen, fransen, wegenden } from './bodenbild.js';
import { baueArena, aussenstoffe } from './arenen.js';
import { Horizont } from './horizont.js';
import { hofblick } from './hofblick.js';
import { lichtstimmung } from './bauten.js';
import { Grotte, grottenGelaende } from './grottenbau.js';
import { feuer, feuerMesh } from './feuer.js';
let laternenglas = null;
const WIRFT = /^(NZ_(Geroell|Holzstapel|Lore)|RF_(Baumstamm|Brunnen|Eisgrab|Eisspiegel|Frostaltar|Grabstein|Kandelaber|Kerzen|KristallMittel|Laterne|Mammutschaedel|Riesenschaedel|Runenstein|Saeule|SaeuleBruch|Sarkophag|Schatzhaufen|Statue|Steinmann|Stumpf|Thron|Wegweiser|Schwebekristall|Iglu|Blockhuette|Schneeburg|Schneemann|Eisschwan|Totempfahl|Schmucktanne|Nordlichtbaum))$/;   // steht auf dem Boden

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
// Teile eines Bausteins, die sich bewegen (still instanziiert), in eine Gruppe um ihren Drehpunkt legen: die Welt bewegt sie selbst
function moverGroup(model, bew) {
  const parts = []; model.traverse(o => { if (o.isMesh && o.userData.mov?.bew === bew) parts.push(o); });
  if (!parts.length) return null;
  const piv = parts[0].userData.mov.piv, g = new THREE.Group(); g.position.copy(piv); model.add(g);
  for (const m of parts) { g.add(m); m.position.sub(piv); }
  return g;
}

// Fuß eines Randgebirges (offene Kanten unten) tiefer in den Hang ziehen: einzelne Ecken standen sonst bis zu 8 m in der Luft
function fussTief(e, t) {
  if (e.tief) return; e.tief = true;
  for (const { geo } of e.parts) {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, id = (k) => `${P.getX(k).toFixed(2)},${P.getY(k).toFixed(2)},${P.getZ(k).toFixed(2)}`, zahl = new Map(), rand = new Set();
    for (let k = 0; k < n; k += 3) { const v = [0, 1, 2].map(i => id(I ? I.getX(k + i) : k + i)); for (let i = 0; i < 3; i++) { const a = v[i], b = v[(i + 1) % 3], q = a < b ? a + '|' + b : b + '|' + a; zahl.set(q, (zahl.get(q) || 0) + 1); } }
    for (const [q, z] of zahl) if (z === 1) for (const v of q.split('|')) rand.add(v);
    for (let k = 0; k < P.count; k++) if (rand.has(id(k))) P.setY(k, P.getY(k) - t);
    P.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();
  }
}
export function buildWorld2(L, scene, Q = 1) {
  FOLIAGE.value = 0; FROST.value = 1;
  const r = makeRng((L.seed ^ 0x51ce) >>> 0), H = L.heightAt, OB = L.oberAt || H, C = L.castle;   // OB: sichtbares Gelände, H: Boden unter den Füßen (in den Eisgrotten viel tiefer)
  const group = still(new THREE.Group()); group.name = 'frost'; scene.add(group);
  const mood = buildMood2(L, { group, scene, Q, r, H: OB }), MD = mood.M;
  const aussenDinge = group.children.filter(o => !o.isLight), nr0 = group.children.length;   // was tief in den Eisgrotten niemand sieht: Himmel, Gelände, Berge, See
  const HD = RK.an, GZ = GRENZEN2(); RK.eis.value = MD.eclipse ? 0.5 : MD.night ? 0.55 : MD.storm ? 0.8 : 1;   // Reifkrone-Kit: Umschaltgrenzen, Lichtkante des Eises je Stimmung
  const mixers = [];   // bewegte Einzelmodelle (Eissperre, Minentor, Grubenlampen)
  const anim = (key) => { const a = spawnAnimated(key); if (a) mixers.push(a.mixer); return a; };
  const cell = (v, s) => Math.floor(v / s), ck = (x, z) => `f${cell(x, 22)},${cell(z, 22)}`;
  const sunD = V(...MD.sun[2]).normalize();
  // Leuchtfarben je Art (aus der Stimmung)
  const LC = { lamp: MD.lamp, torch: MD.torch ?? 0x7ad8ff, rune: MD.rune, crystal: 0x6ad8ff, fire: 0xff8a3a, candle: 0x9fe0ff, gold: 0xffc850, heart: 0x8ae8ff };

  // ================================================================ Gelände: Schneetextur
  aussenstoffe(2, 'WE2_');   // Säulen, Fenster und Ritter der Frosthalle auch draußen: im Tempel, bei den Gräbern, am Wegrand
  const TEX = Q >= 1 ? 3072 : 2560, SIZE = 445, px = (v) => (v / SIZE + 0.5) * TEX, pm = TEX / SIZE;
  const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
  g.fillStyle = '#e8eef6'; g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 14000; i++) { const x = r() * TEX, y = r() * TEX, rad = 6 + r() * 40; g.fillStyle = i % 3 ? 'rgba(196,212,234,0.18)' : 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x, y, rad, rad * (0.4 + r() * 0.5), r() * 3, 0, 6.3); g.fill(); }
  // Steile Hänge felsig: Rand des Tals, Klippe des Plateaus
  g.lineCap = 'round';
  for (let i = 0; i < 46000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE; if (x * x + z * z < 23000 && Math.hypot(x - C.x, z - C.z) > C.P + 12 && i % 3) continue; const e = 1.2, gx = (OB(x + e, z) - OB(x - e, z)) / (2 * e), gz = (OB(x, z + e) - OB(x, z - e)) / (2 * e), sl = Math.hypot(gx, gz); if (sl < 0.55) continue;
    const k = Math.min(1, (sl - 0.55) * 1.4), l = (1.2 + r() * 2.5) * pm, ux = gx / sl, uz = gz / sl, v = 112 + r() * 26 | 0;   // Fels als Striche hangabwärts, dazwischen bleibt Schnee liegen
    g.strokeStyle = `rgba(${v - 8},${v},${v + 18},${0.35 * k})`; g.lineWidth = (0.25 + r() * 0.5) * pm; g.beginPath(); g.moveTo(px(x), px(z)); g.lineTo(px(x) + ux * l, px(z) + uz * l); g.stroke(); }
  // Waldboden: bläuliche Schatten
  for (let i = 0; i < 13000; i++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, f = L.forest(x, z); if (f < 0.35) continue; g.fillStyle = `rgba(150,166,196,${0.2 * f})`; g.beginPath(); g.arc(px(x), px(z), (2 + r() * 4) * pm, 0, 6.3); g.fill(); }
  verwischen(g, 4);   // Flecken, Felsstriche und Waldschatten laufen ineinander
  // Schneedünen: die sonnenabgewandte Seite liegt in weichem Blau, die Kämme leuchten
  { const N = 256, m = SIZE / N, F = new Float32Array((N + 1) * (N + 1)), sl = Math.hypot(sunD.x, sunD.z) || 1, lx = sunD.x / sl, lz = sunD.z / sl;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) F[j * (N + 1) + i] = L.duenen((i + 0.5) * m - SIZE / 2, (j + 0.5) * m - SIZE / 2);
    const c2 = document.createElement('canvas'); c2.width = c2.height = N; const g2 = c2.getContext('2d'), im = g2.createImageData(N, N), D = im.data;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * (N + 1) + i, q = (j * N + i) * 4, v = ((F[o + 1] - F[o]) * lx + (F[o + N + 1] - F[o]) * lz) / m, k = Math.max(-1, Math.min(1, v * 2.4));   // Neigung gegen die Sonne
      if (k > 0) { D[q] = 116; D[q + 1] = 142; D[q + 2] = 200; D[q + 3] = 150 * k; } else { D[q] = 255; D[q + 1] = 253; D[q + 2] = 246; D[q + 3] = -130 * k; } }
    g2.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c2, 0, 0, TEX, TEX); }
  // Baumschatten (fallen von der Sonne weg)
  const sx = -sunD.x / Math.max(0.3, sunD.y), sz = -sunD.z / Math.max(0.3, sunD.y);
  for (const t of L.trees) { const b = lib[t.n]?.box; if (!b) continue; const w = (b.max.x - b.min.x) * 0.38 * t.s, h = b.max.y * t.s * 0.5, cx = px(t.x + sx * h * 0.5), cz = px(t.z + sz * h * 0.5), rad = w * pm;
    const gr = g.createRadialGradient(cx, cz, rad * 0.1, cx, cz, rad * 1.4); gr.addColorStop(0, 'rgba(110,130,175,0.38)'); gr.addColorStop(1, 'rgba(110,130,175,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cz, rad * 1.4, rad * (1 + h * 0.08), Math.atan2(sz, sx), 0, 6.3); g.fill(); }
  // Wege: festgetretener Schnee mit Spuren
  const drawPaths = (w, col) => { g.strokeStyle = col; g.lineWidth = w * pm; g.lineCap = g.lineJoin = 'round'; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => { if (!i) g.moveTo(px(x), px(z)); else { const [ax, az] = p[i - 1]; g.quadraticCurveTo(px(ax), px(az), px((ax + x) / 2), px((az + z) / 2)); } }); g.lineTo(px(p.at(-1)[0]), px(p.at(-1)[1])); g.stroke(); } };
  for (const [x, z] of wegenden(L.paths)) { const gr = g.createRadialGradient(px(x), px(z), 0, px(x), px(z), 4 * pm); gr.addColorStop(0, 'rgba(203,214,229,0.9)'); gr.addColorStop(0.4, 'rgba(203,214,229,0.65)'); gr.addColorStop(1, 'rgba(203,214,229,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(x), px(z), 4 * pm, 0, 6.3); g.fill(); }
  drawPaths(4.4, 'rgba(198,210,228,0.55)'); drawPaths(2.8, '#d3dce8'); drawPaths(1.6, 'rgba(184,196,214,0.55)');
  { const w = makeRng(L.seed ^ 0x3f1d); for (const p of L.paths) fransen(g, p, { px, pm, w, breit: 2.9, boden: ['rgba(240,245,252,0.55)', 'rgba(228,236,247,0.6)', 'rgba(250,252,255,0.5)'], weg: 'rgba(205,216,231,0.6)' }); verwischen(g, 1.6); }   // Trittränder
  for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = 0; t < len; t += 0.7 + r() * 0.4) { const sd = Math.floor(t / 0.7) % 2 ? 1 : -1, x = ax + ux * t - uz * sd * 0.22 + (r() - 0.5) * 0.3, z = az + uz * t + ux * sd * 0.22; g.fillStyle = 'rgba(150,165,190,0.35)'; g.beginPath(); g.ellipse(px(x), px(z), 0.13 * pm, 0.07 * pm, Math.atan2(uz, ux), 0, 6.3); g.fill(); } }
  // Plateau des Schlosses: festgetretene Terrasse
  { const gr = g.createRadialGradient(px(C.x), px(C.z), C.r * pm, px(C.x), px(C.z), (C.P + 1) * pm); gr.addColorStop(0, 'rgba(206,216,230,0.9)'); gr.addColorStop(1, 'rgba(206,216,230,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(C.x), px(C.z), (C.P + 1) * pm, 0, 6.3); g.fill(); }
  // Gletscherspalte: tiefblaue Kante
  { const cr = L.crevasse; g.strokeStyle = 'rgba(70,120,190,0.55)'; g.lineWidth = (cr.w + 2.4) * pm; g.lineCap = 'butt'; g.beginPath(); g.moveTo(px(cr.ax), px(cr.az)); g.lineTo(px(cr.bx), px(cr.bz)); g.stroke(); g.strokeStyle = 'rgba(20,50,110,0.9)'; g.lineWidth = cr.w * pm; g.stroke(); }
  // Quellen: dunkler, nasser Fels, Lagerfeuer: Asche
  for (const q of L.springs) { const gr = g.createRadialGradient(px(q.x), px(q.z), q.r * pm * 0.6, px(q.x), px(q.z), (q.r + 2.2) * pm); gr.addColorStop(0, 'rgba(80,90,100,0.9)'); gr.addColorStop(1, 'rgba(80,90,100,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(q.x), px(q.z), (q.r + 2.2) * pm, 0, 6.3); g.fill(); }
  for (const f of L.fires) { if (f.tief) continue; const gr = g.createRadialGradient(px(f.x), px(f.z), 0, px(f.x), px(f.z), 3.2 * pm); gr.addColorStop(0, 'rgba(70,64,60,0.85)'); gr.addColorStop(1, 'rgba(120,120,130,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px(f.x), px(f.z), 3.2 * pm, 0, 6.3); g.fill(); }
  const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8; L.kartengrund = { tex: gt, size: SIZE };
  const SEG = Q >= 1 ? 320 : 250, geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const { HM, low, footR, onSlope, fest } = makeGround(OB, SIZE, SEG);   // Höhe des sichtbaren Geländenetzes: darauf stehen alle Dinge
  // Unter der Schlosstreppe liegt der Schnee genau auf Höhe der Stufen und stieß aus der Ferne in hellen Linien hindurch: Dort sinkt nur das gezeichnete Netz ein, Laufhöhe und Normalen bleiben
  { const p = geo.attributes.position, S = L.castle.stairs; for (let i = 0; i < p.count; i++) p.setY(i, HM.data[i]); geo.computeVertexNormals();
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > S.z0 && z < S.z1 - 1.5 && Math.abs(p.getX(i) - S.x) < S.w / 2 - 1.2) p.setY(i, p.getY(i) - 0.45); } }
  const LIEGT = new Set(['RF_Runenkreis', 'RF_Trittsteine', 'RF_Baumstamm', 'RF_Schlafplatz', 'RF_Schlitten', 'NZ_Gleis', 'NZ_Lore', 'RF_Schneewehe', 'RF_Schneehaufen']);
  const groundMat = new THREE.MeshLambertMaterial({ map: gt });
  const spark = { value: MD.sparkle }, sunU = { value: sunD };
  { const det = DETAIL || (DETAIL = snowDetail(makeRng(808)));
    groundMat.onBeforeCompile = (sh) => { sh.uniforms.uDet = { value: det }; sh.uniforms.uSpark = spark; sh.uniforms.uSun = sunU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;').replace('#include <project_vertex>', '#include <project_vertex>\n  vSW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; uniform float uSpark; uniform vec3 uSun; varying vec3 vSW;')
        .replace('#include <map_fragment>', '#include <map_fragment>' + (RK.boden ? '' : '\n  diffuseColor.rgb *= 0.82 + 0.36 * texture2D(uDet, vMapUv * 60.0).r;'))
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 cell = floor(vSW * 9.0); float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            vec3 vd = normalize(cameraPosition - vSW); float glint = step(0.993, h) * pow(max(0.0, dot(reflect(-vd, vec3(0.0, 1.0, 0.0)), uSun)), 3.0);
            float tw = 0.5 + 0.5 * sin(dot(vd, vec3(40.0)) + h * 50.0); totalEmissiveRadiance += vec3(1.0, 0.98, 0.94) * glint * tw * uSpark * 1.6; }`); if (RK.boden) schneeboden(sh); };
    groundMat.customProgramCacheKey = () => 'schnee' + (RK.boden ? 'rk' : '') + (RK.relief ? 'r' : ''); }
  const blick = hofblick(L); let grotte = null; const verdeckt = (a, b, c, d, e) => grotte?.zu || blick.zelle(a, b, c, d, e), kugel = (a, b, c, d, e, f, g) => grotte?.zu || blick.kugel(a, b, c, d, e, f, g), feinstuecke = L.grotte ? grottenGelaende(L.grotte, geo, HM, OB, SIZE, SEG, groundMat, group, kacheln, verdeckt) : null; feinstuecke?.(); kacheln(group, geo, groundMat, 16, verdeckt, { n: SEG + 1, stufen: RK.leicht ? [26, 60] : [52, 110] });
  // Spuren im Schnee: Fuchs, Hase und Hirsch zwischen den Bäumen, Wölfe um ihre Lager, Stiefel auf den Wegen, Kufen hinter dem Schlitten (eigener Zufall)
  { const S = new Spuren({ hoehe: HM, seed: L.seed ^ 0x5b0e, ton: 0x7a92cc, frei: (x, z) => L.walk(x, z) && Math.hypot(x, z) < 150 && !L.col.resolve({ x, z }, 0.26) && Math.hypot(x - L.lake.x, z - L.lake.z) > L.lake.r + 1 && Math.hypot(x - C.x, z - C.z) > C.P - 0.5 && !L.springs.some(q => Math.hypot(x - q.x, z - q.z) < q.r + 0.8) && neigung(H, x, z) < 0.62 }), q = S.r;
    S.streue(Q >= 1 ? 34 : 24, 'fuchs', 140, 20); S.streue(Q >= 1 ? 34 : 24, 'hase', 140, 18); S.streue(Q >= 1 ? 26 : 18, 'hirsch', 140, 24);
    for (const c of L.camps || []) if (!L.drin?.(c.x, c.z, 1)) for (let i = 0; i < 2; i++) S.laufe('wolf', c.x + (q() - 0.5) * 6, c.z + (q() - 0.5) * 6, q() * 6.283, 12 + q() * 8);
    for (const p of L.paths) S.wanderer(p);
    for (const o of L.statics) if (o.n === 'RF_Schlitten') S.rille('kufe', S.weg(o.x, o.z, o.rot, 16, { schlinger: 0.06 }), 0.85);
    S.build(group, (a, b, c, d, e) => grotte?.zu || blick.zelle(a, b, c, d, e)); }
  // Bergkette rundum (Gelände weiter außen, Fels an steilen Hängen) und ferne Gipfel
  scene.fog.horizont = new Horizont((x, z) => { const d = Math.hypot(x, z); return d > 425 ? -1e3 : OB(x, z) + Math.max(0, d - 236) * 0.35; }, 860, 192);
  { const ring = new THREE.RingGeometry(204, 430, HD ? 260 : 140, HD ? 28 : 14).rotateX(-Math.PI / 2), P = ring.attributes.position, col = [];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = OB(x, z) + Math.max(0, Math.hypot(x, z) - 236) * 0.35; P.setY(i, h); }
    ring.computeVertexNormals(); const N = ring.attributes.normal;
    for (let i = 0; i < P.count; i++) { const k = Math.max(0, Math.min(1, (N.getY(i) - 0.55) / 0.25)), rock = [0.5, 0.56, 0.66], snow = [0.93, 0.95, 0.99]; col.push(...rock.map((v, j) => v + (snow[j] - v) * k)); }
    ring.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    // Unter dem Geländenetz (Quadrat, halbe Seite SIZE / 2) läge der Ring fast in derselben Ebene und flimmerte: dort taucht er ab, knapp davor nur etwas
    for (let i = 0; i < P.count; i++) { const m = Math.max(Math.abs(P.getX(i)), Math.abs(P.getZ(i))) - SIZE / 2; if (m < 12) P.setY(i, P.getY(i) - (m < 0 ? 5 : 1.6)); }
    kacheln(group, ring, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !HD }), 90, verdeckt);
    if (HD) { const l = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * 0.2, d = 372 + r() * 84; l.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h: 84 + r() * 104, w: 54 + r() * 52 }); } group.add(new THREE.Mesh(bergkette(l, r, RK.leicht ? 0.6 : 1), new THREE.MeshLambertMaterial({ vertexColors: true }))); }
    else {
    const peaks = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * 0.2, d = 372 + r() * 84, h = 70 + r() * 90, w = 40 + r() * 40, cg = new THREE.ConeGeometry(w, h, 6 + Math.floor(r() * 3), 3).translate(Math.cos(a) * d, h / 2 + 10, Math.sin(a) * d).toNonIndexed(), cc = [];
      const pp = cg.attributes.position; for (let k = 0; k < pp.count; k++) { const s = pp.getY(k) > 10 + h * (0.45 + r() * 0.1) ? 1 : 0; cc.push(s ? 0.95 : 0.48, s ? 0.97 : 0.55, s ? 1.0 : 0.68); } cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cg.deleteAttribute('uv'); peaks.push(cg); }
    let n = 0; for (const p of peaks) n += p.attributes.position.count; const pos = new Float32Array(n * 3), cc = new Float32Array(n * 3); let o = 0; for (const p of peaks) { pos.set(p.attributes.position.array, o * 3); cc.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); pg.computeVertexNormals();
    group.add(new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); } }

  aussenDinge.push(...group.children.slice(nr0));
  // ================================================================ Zugefrorener See (eigener Shader: Tiefe, Risse, Schneeverwehungen, dünnes Eis)
  const lake = L.lake, thinU = []; for (let i = 0; i < 6; i++) { const t = L.thin[i]; thinU.push(t ? new THREE.Vector4(t.x, t.z, t.r, 0) : new THREE.Vector4(0, 0, 0, -1)); }
  const iceMat = new THREE.ShaderMaterial({ fog: true, transparent: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 }, thin: { value: thinU }, c: { value: new THREE.Vector3(lake.x, lake.z, lake.r) }, night: { value: MD.night || MD.eclipse ? 1 : 0 }, only: { value: lib.NZ_See ? 1 : 0 } },
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t; uniform vec4 thin[6]; uniform vec3 c; uniform float night; uniform float only; varying vec3 vW; ${NOISE}
      #include <fog_pars_fragment>
      float cracks(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5453); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; }
      void main(){ vec2 p = vW.xz; float d = length(p - c.xy) / c.z;
        vec3 deep = mix(vec3(0.16, 0.38, 0.6), vec3(0.04, 0.1, 0.22), night), sh = mix(vec3(0.62, 0.82, 0.94), vec3(0.2, 0.32, 0.5), night);
        float n = fbm(vec3(p * 0.15, 1.0)); vec3 col = mix(deep, sh, smoothstep(0.2, 1.0, d) * 0.8 + n * 0.25);
        float cr = smoothstep(0.06, 0.0, cracks(p * 0.35)) * 0.55 + smoothstep(0.04, 0.0, cracks(p * 1.1 + 3.0)) * 0.35; col = mix(col, vec3(0.9, 0.97, 1.0), cr * (1.0 - night * 0.4));
        float snow = smoothstep(0.55, 0.8, fbm(vec3(p * 0.22, 4.0)) + d * 0.35); col = mix(col, vec3(0.8, 0.85, 0.92) * (1.0 - night * 0.6), snow * 0.85);
        float mask = 0.0;
        for (int i = 0; i < 6; i++) { if (thin[i].w < -0.5) continue; float td = length(p - thin[i].xy) / thin[i].z; mask = max(mask, smoothstep(1.05, 0.85, td) * (thin[i].w > 0.5 ? 1.0 : 0.55));
          if (thin[i].w > 0.5) { col = mix(col, vec3(0.01, 0.04, 0.09) + 0.04 * sin(t * 2.0 + td * 9.0), smoothstep(1.0, 0.85, td)); col = mix(col, vec3(0.95), smoothstep(0.08, 0.0, abs(td - 1.0)) * 0.8); }
          else { col = mix(col, vec3(0.2, 0.44, 0.62), smoothstep(1.0, 0.6, td) * 0.6); } }
        col += vec3(0.6, 0.8, 1.0) * pow(1.0 - abs(normalize(cameraPosition - vW).y), 3.0) * 0.1 * (1.0 - night * 0.6);
        gl_FragColor = vec4(col, only > 0.5 ? mask : smoothstep(1.08, 0.94, d));
        #include <fog_fragment>
      }` });
  const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(lake.r + 1.2, 56).rotateX(-Math.PI / 2), iceMat); lakeMesh.position.set(lake.x, lake.y + 0.06, lake.z); group.add(lakeMesh);
  // Eisdecke (wasser.js): Risse in die Tiefe, Luftblasen, Fischschatten, wehender Schnee; ohne die Bilder bleibt die alte Fläche
  const decke = hatEis() ? new Wasser(group, { flaechen: [{ x: lake.x, z: lake.z, r: lake.r, y: lake.y + 0.075, frei: 1.4 }], H: HM, licht: lichtAus(group), sonnenGlanz: 0.8, saum: 0.03, nah: 60, himmel: [MD.fog[0], new THREE.Color(MD.fog[0]).multiplyScalar(0.6).getHex()], farben: { tief: [0.03, 0.24, 0.31], flach: [0.42, 0.78, 0.86] }, eis: { loecher: thinU, schnee: MD.storm ? 1 : 0.4 } }) : null; if (decke) lakeMesh.visible = false; aussenDinge.push(decke ? decke.mesh : lakeMesh);
  // Der zugefrorene See selbst: Nordlicht-Modell (10 m Grundradius, Schneewülste am Ufer) auf die Größe des Sees gebracht
  const lakeNZ = lib.NZ_See ? instantiate('NZ_See') : null; if (lakeNZ) { lakeNZ.position.set(lake.x, lake.y + 0.02, lake.z); lakeNZ.scale.setScalar((lake.r + 0.6) / 10.2); group.add(lakeNZ); aussenDinge.push(lakeNZ); }
  // Dünneis: rissige Raureif-Platten über den Stellen, die brechen
  const thinPlates = L.thin.map(t => { const m = instantiate('RF_Duenneis'); m.position.set(t.x, lake.y + 0.1, t.z); m.rotation.y = t.rot || 0; m.scale.set(t.r * 2 / 3.8, 1, t.r * 2 / 3.8); group.add(m); return m; });

  // Bricht das Eis, steht dort offenes, eiskaltes Wasser mit treibenden Schollen (wasser.js); die Löcher liegen in einem Netz und werden einzeln aufgedeckt
  const loch = hatWasser() && L.thin.length ? new Wasser(group, { flaechen: L.thin.map((q, i) => ({ x: q.x, z: q.z, r: q.r, y: lake.y + 0.1, teil: i, frei: 0.3, tiefe: (x, z) => { const dx = x - q.x, dz = z - q.z, w = Math.atan2(dz, dx) * 3 + i, d = Math.hypot(dx, dz) / q.r + 0.05 * Math.sin(w) + 0.04 * Math.sin(w * 2.3); return d < 1 ? 0.14 + 1.5 * Math.min(1, (1 - d) * 2.2) : -0.6 * (d - 1); } })),
    licht: lichtAus(group), sonnenGlanz: 0.7, schaum: 0.5, hub: 0.8, himmel: [MD.fog[0], new THREE.Color(MD.fog[0]).multiplyScalar(0.6).getHex()], farben: { tief: [0.02, 0.18, 0.25], flach: [0.18, 0.54, 0.66], grund: [0.22, 0.30, 0.42], klar: 0.55 } }) : null;
  const eis = loch ? L.thin.map((q, i) => { const g = new THREE.Group(); g.visible = false; group.add(g); const art = schollen(), n = 7; treibend(g, loch, Array.from({ length: n }, (_, k) => { const a = k * 2.4 + i, d = q.r * Math.sqrt((k + 0.4) / n) * 0.78; return { n: art[(k + i) % 4], x: q.x + Math.cos(a) * d, z: q.z + Math.sin(a) * d, rot: k * 2.1 + i, s: 0.55 + 0.35 * ((k * 5 + i) % 4) / 3 }; }), lake.y + 0.1); return g; }) : [];
  const lochAuf = (i, an) => { if (!loch) return; loch.oeffnen(i, an ? 1 : 0); if (eis[i]) eis[i].visible = an; const q = L.thin[i]; if (an) for (let k = 0; k < 4; k++) loch.ring(q.x + (k - 1.5) * 0.25, q.z + (k % 2 - 0.5) * 0.5, 0.5); }; L.thin.forEach((q, i) => lochAuf(i, false)); for (let i = L.thin.length; i < 8; i++) loch?.oeffnen(i, 0);
  const bruch = duennesEis(group, L.thin.map(q => ({ x: q.x, y: lake.y + 0.1, z: q.z, rot: q.rot, s: q.r * 2 / 3.8, r: q.r })), { ring: (x, z, k) => loch?.ring(x, z, k), treib: (i, k) => { if (eis[i]) { eis[i].visible = k > 0.01; eis[i].position.y = -0.7 * (1 - k); } }, leicht: Q < 1, hell: MD.night || MD.eclipse ? 0.62 : 0.95 });
  const eisfisch = loch && hatWA('Eisfisch') ? new Springfisch(group, loch, 'Eisfisch', lake.y + 0.1, () => L.thin.filter((q, i) => eis[i].visible), 2.4) : null;

  // ================================================================ Feste Bausteine (Raureif; Frost nur auf den eigenen Teilen aus Eis und Stein)
  // Bauten (Schloss, Dorf, Klippen): je Stück eine eigene Zelle, damit jedes Haus für sich gröber wird oder hinter anderem verschwindet
  const bau = new StaticBatch({ stufen: RK.leicht ? [7, 20, 42, 85, 135] : [16, 46, 95], verdeckt, grob: RK.leicht }); let bauNr = 0;
  const fixed = new StaticBatch(HD ? { stufen: GZ.fest, verdeckt, inst: 60000, grob: RK.leicht } : { frost: true, frei: /^(fenster|laterne)$/ }), deko = new StaticBatch({ frost: !HD, lod: ['near', 48], range: 48, stufen: HD ? GZ.klein : undefined, verdeckt }), rail = new StaticBatch({ lod: ['near', 90], range: 90, cell: 12, stufen: HD ? GZ.klein : undefined, verdeckt });
  const ice = frostMaterial(iceMaterial(0xa6dcf6)), iceDeep = iceMaterial(0x5aa8e0, { emissive: 0x0a3050, rimK: 1.1, side: THREE.DoubleSide }), merge = new Merger();
  // Kleines (unter 3,2 m) steckt in einem eigenen Netz mit Sichtweite: Auf der weiten Karte wäre es hinten nur noch ein paar Bildpunkte groß
  const kram = HD ? new StaticBatch({ range: Q >= 1 ? 190 : 150, stufen: GZ.fest, verdeckt, inst: 60000, grob: RK.leicht }) : fixed, wohin = (n, k = 1) => { const B = lib[n]?.box; return B && !B.isEmpty() && Math.max(B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z) * k < 3.2 ? kram : fixed; };
  const special = new Set(['RF_Siegel']), addGlowLater = [];
  // Fenster des Schlosses (Runen-Teile von Bergfried, Türmen und Torbau) und die Laternen bekommen eigene Gebiete: dort leuchten sie
  // je nach Stimmung warm (Nacht, Sturm) oder violett (Finsternis); bei Dunkelheit liegt um jedes Fenster ein Lichtschein
  const WIN = new Set(['RF_Bergfried', 'RF_Mauerturm', 'RF_Turm', 'RF_Tor', 'RF_Tuermchen', 'RF_Blockhuette']), dark = MD.night || MD.storm || MD.eclipse;
  // Laternen: eigenes Glas, das bei Dunkelheit von innen leuchtet
  for (const p of lib.RF_Laterne?.parts || []) if (p.mov && (p.mat === laternenglas || p.mat.name === 'RK_Fenster')) { if (!laternenglas) { laternenglas = eigenesMat(p.mat); laternenglas.userData.shared = true; laternenglas.name = 'RK_Laternenglas'; } p.mat = laternenglas; }
  laternenglas?.emissive.setRGB(1, 0.5, 0.13).multiplyScalar(dark ? 0.75 : 0.2);
  const spots = new Map(), winSpots = (n) => { if (spots.has(n)) return spots.get(n); const cells = new Map();
    for (const p of lib[n].parts) { if (!/^(RF_Runen|RK_Fenster)$/.test(p.mat.name) || p.mov) continue; const P = p.geo.attributes.position, I = p.geo.index, cnt = I ? I.count : P.count;
      for (let t = 0; t < cnt; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const i = I ? I.getX(t + k) : t + k; x += P.getX(i) / 3; y += P.getY(i) / 3; z += P.getZ(i) / 3; } const key = `${Math.round(x / 1.1)},${Math.round(y / 1.1)},${Math.round(z / 1.1)}`, c = cells.get(key) || [0, 0, 0, 0]; c[0] += x; c[1] += y; c[2] += z; c[3]++; cells.set(key, c); } }
    const out = [...cells.values()].map(c => V(c[0] / c[3], c[1] / c[3], c[2] / c[3])); spots.set(n, out); return out; };
  for (const s of L.statics) { if (!lib[s.n] || special.has(s.n)) continue; const k = s.s || 1, e = Math.min(footR(s.n, k) * 0.7, 2.2), y = s.y ?? (s.hang ? HM(s.x, s.z) : low(s.x, s.z, e)) + (s.dy || 0);
    const m = s.y == null && LIEGT.has(s.n) ? onSlope(s.x, s.z, s.rot || 0, k, e, s.dy || 0) : mtxS(s.x, y, s.z, s.rot || 0, (s.sx || 1) * k, (s.sy || 1) * k, (s.sz || 1) * k);
    if (s.n.startsWith('B2_')) { bau.add(s.n, m, 'b' + bauNr++); continue; }
    const win = WIN.has(s.n); wohin(s.n, k).add(s.n, m, HD ? ck(s.x, s.z) : win ? 'fenster' : s.n === 'RF_Laterne' ? 'laterne' : ck(s.x, s.z));
    if (win && dark) for (const q of winSpots(s.n)) { const w = q.clone().applyMatrix4(m); addGlowLater.push([w.x, w.y, w.z]); } }
  // Felsen und Eis setzen am Hang tief genug ein (niedrigster Punkt unter dem Umriss)
  const sink = (n, x, z, s) => { const b = lib[n]?.box, w = b ? Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.4 * s : 1; return low(x, z, w); };
  for (const k of L.rocks) if (lib[k.n]) wohin(k.n, k.s).add(k.n, mtx(k.x, fest(k.n, k.x, k.z, k.rot, k.s, sink(k.n, k.x, k.z, k.s) - (k.flat ? 0.02 : 0.12 * k.s)), k.z, k.rot, k.s), ck(k.x, k.z));
  // Gletscherwand: die Vorderkante (+Z, zur Talmitte) steht auf dem Boden, der Rücken steckt im Hang
  const vorn = (q) => { const b = lib[q.n].box, c = Math.cos(q.rot), sn = Math.sin(q.rot), w = b.max.z * 0.8 * q.s; return Math.min(...[b.min.x * 0.8, 0, b.max.x * 0.8].map(lx => OB(q.x + lx * q.s * c + w * sn, q.z - lx * q.s * sn + w * c))); };
  for (const q of L.spires) if (!q.skip && lib[q.n]) fixed.add(q.n, mtx(q.x, q.n === 'RF_Eisklippe' ? vorn(q) - 0.25 * q.s : fest(q.n, q.x, q.z, q.rot, q.s, sink(q.n, q.x, q.z, q.s) - 0.25 * q.s, 2), q.z, q.rot, q.s), ck(q.x, q.z));
  for (const c of L.crystals) wohin(c.n, c.s).add(c.n, mtx(c.x, fest(c.n, c.x, c.z, c.rot, c.s, low(c.x, c.z, c.rad * 0.8) - 0.05), c.z, c.rot, c.s), ck(c.x, c.z));
  for (const o of L.small) if (lib[o.n]) deko.add(o.n, LIEGT.has(o.n) ? onSlope(o.x, o.z, o.rot, o.s, footR(o.n, o.s) * 0.7, -0.03) : mtx(o.x, low(o.x, o.z, Math.min(0.7, footR(o.n, o.s) * 0.5)) - 0.03, o.z, o.rot, o.s), `${cell(o.x, 14)},${cell(o.z, 14)}`);
  for (const f of L.floes || []) fixed.add('RF_Eisscholle', mtx(f.x, lake.y + 0.05, f.z, f.rot, f.s), ck(f.x, f.z));
  // Basaltklippen um den Burgberg
  for (const q of L.klippen || []) if (lib[q.n]) bau.add(q.n, mtxS(q.x, q.y, q.z, q.rot, q.sx, q.sy, 1), 'k' + Math.floor(bauNr++ / 2));
  // Fenster und Laternen der neuen Bauten: am Tag ein Schimmer, bei Dunkelheit warm, in der Finsternis violett
  lichtstimmung(MD.eclipse ? { warm: 1.7, kalt: 1.5, ton: [0.62, 0.36, 1.0], flackern: 1, mond: [0.11, 0.09, 0.17] } : MD.night ? { warm: 1.6, kalt: 1.3, flackern: 1, mond: [0.105, 0.14, 0.23] } : MD.storm ? { warm: 1.25, kalt: 0.8, flackern: 1 } : { warm: 0.55, kalt: 0.5 });
  // Windmühlen: Flügel drehen sich im Wind; Feuerwarten: Signalfeuer auf der Plattform
  const fluegel = lib.B2_Fluegel ? (L.muehlen || []).map(q => { const m = instantiate('B2_Fluegel'), o = new THREE.Group(); o.add(m); o.position.set(q.x, low(q.x, q.z, 2.2) + q.dy + 9.3, q.z); o.rotation.y = q.rot; m.position.z = 3.05; m.rotation.z = q.ph; group.add(o); return m; }) : [];
  { const F = (L.warten || []).flatMap(q => feuer({ x: q.x, y: low(q.x, q.z, 2.2) - 0.08 + 10.5, z: q.z, bx: 1.1, h: 1.7 })); if (F.length && lib.B2_Warte) group.add(feuerMesh(F)); }
  // Prunktreppe, Geländer und Brüstung
  for (const [n, m] of stairParts(C)) (n === 'RF_Treppe' ? fixed : rail).add(n, m, HD && n === 'RF_Treppe' ? 'treppe' : 'schloss');
  // Leuchtpunkte und Lichtquellen
  const glowPos = [], glowCol = [], gcol = (c, k = 1) => { const q = new THREE.Color(c); return [q.r * k, q.g * k, q.b * k]; };
  // Vor hellem Schnee laufen Lichtkugeln ins Weiße und verdecken Pilze und Kristalle: bei Tag nur ein Hauch, im Schneesturm die Hälfte
  const hell = MD.glow < 0.9 ? 0.25 : MD.glow < 1.2 ? 0.55 : 1, addGlow = (x, y, z, c, k) => { glowPos.push(x, y, z); glowCol.push(...gcol(c, k * hell)); };
  const srcL = [];   // hoch: die Lampe hängt über dem Leuchtkörper, sonst brennt sie den Schnee darunter aus
  for (const l of L.lights) { const y = l.abs ? l.y : H(l.x, l.z) + l.y, c = typeof l.c === 'number' ? l.c : LC[l.c] ?? 0xffffff, crystal = l.c === 'crystal';
    if (!l.nurSchein) addGlow(l.x, y, l.z, c, (crystal ? 0.7 * MD.glow : 1) * Math.min(1.4, l.k));   // nurSchein: beleuchtet nur die Umgebung, ohne Lichtkugel
    if (!l.fire && !l.heart) srcL.push({ x: l.x, y: y + (l.hoch || 0), z: l.z, c, k: (l.hoch ? 0.75 : 1) * (crystal ? 4 * MD.glow : l.c === 'candle' ? 2.5 : 6) * l.k }); }
  for (const c of L.crystals) addGlow(c.x, H(c.x, c.z) + 1.2 * c.s, c.z, c.c ? 0xd08aff : 0x7ae8ff, (hell < 1 ? 0.7 : 0.36) * MD.glow);
  for (const c of L.crystals.filter((c, i) => i % 3 === 0)) srcL.push({ x: c.x, y: H(c.x, c.z) + 1.5, z: c.z, c: c.c ? 0xc88aff : 0x6ad8ff, k: 4 * MD.glow });
  for (const o of L.small) if (o.glow) addGlow(o.x, H(o.x, o.z) + 0.4, o.z, 0x7affe0, (hell < 1 ? 0.3 : 0.12) * MD.glow);
  for (const q of L.warten || []) { const y = HM(q.x, q.z) + 11.2; addGlow(q.x, y, q.z, 0xff9a40, 2.2); srcL.push({ x: q.x, y, z: q.z, c: 0xff8a38, k: 9 }); }
  for (const [x, y, z] of addGlowLater) addGlow(x, y, z, MD.window, 0.55);
  // Lichtkreise auf Schnee und Pflaster (lichthof.js) und Kontaktschatten unter allem, was im Tal und im Burghof steht
  const imHof = (x, z) => Math.hypot(x - C.x, z - C.z) < C.r + 0.2, grund = (x, z) => imHof(x, z) ? Math.max(C.h + 0.075, HM(x, z)) : HM(x, z);
  const lh = lichthoefe(group, L.lights.filter(l => !l.tief && (l.abs ? l.y - grund(l.x, l.z) : l.y) < 4.6).map(l => { const h = l.abs ? l.y - grund(l.x, l.z) : l.y; return { x: l.x, z: l.z, r: l.fire ? 5.5 : l.heart ? 6 : 1.5 + 0.75 * h, c: typeof l.c === 'number' ? l.c : LC[l.c] ?? 0xffffff, k: l.fire ? 1.4 : (l.c === 'candle' || l.c === 'gold' ? 1.3 : 1) * Math.min(1.2, l.k), feuer: l.fire || l.c === 'torch' }; })
    .concat(L.crystals.map(c => ({ x: c.x, z: c.z, r: 1.3 + 1.9 * c.s, c: c.c ? 0xb070ff : 0x5ad0ff, k: 0.85 })), L.small.filter(o => o.glow).map(o => ({ x: o.x, z: o.z, r: 1.5, c: 0x4ae0c8, k: 0.6 }))), { hoehe: grund, verdeckt, kraft: MD.glow < 0.9 ? 0.10 : MD.glow < 1.2 ? 0.24 : 0.42 });
  { const S = new Spuren({ hoehe: grund, seed: L.seed ^ 0x77, ton: 0x56689a, kraft: MD.night || MD.eclipse ? 0.6 : 0.8, rand: 0, weit: 45, frei: () => true });
    for (const o of L.statics) { const B = lib[o.n]?.box; if (!B || !WIRFT.test(o.n) || /KristallMittel/.test(o.n) && L.lights.some(l => Math.hypot(l.x - o.x, l.z - o.z) < 0.3) || o.hang || (o.y != null && o.y > grund(o.x, o.z) + 0.4)) continue; const k = o.s || 1, c = Math.cos(o.rot || 0), w = Math.sin(o.rot || 0), fuss = /Laterne|Kandelaber|Wegweiser|Banner|Totempfahl|Schmucktanne|Nordlichtbaum|Schneemann|Eisschwan/.test(o.n) && (/Schneemann|Eisschwan/.test(o.n) ? 0.6 : 0.24), mx = fuss ? 0 : (B.min.x + B.max.x) / 2 * k, mz = fuss ? 0 : (B.min.z + B.max.z) / 2 * k, hx = fuss || (B.max.x - B.min.x) / 2 * k * 0.86, hz = fuss || (B.max.z - B.min.z) / 2 * k * 0.86; if (Math.max(hx, hz) < (/Blockhuette|Schneeburg|Iglu/.test(o.n) ? 5 : 3.2)) S.schatten(o.x + mx * c + mz * w, o.z - mx * w + mz * c, o.rot || 0, hx, hz, 0.9 * Math.min(1, 0.25 + 0.75 * B.max.y * k), 0.3 + 0.1 * Math.min(3, hx + hz)); }
    for (const c of L.chests) if (!L.drin?.(c.x, c.z, 1)) S.schatten(c.x, c.z, c.rot || 0, 0.6, 0.45, 0.9, 0.35); S.build(group, verdeckt); }

  // ================================================================ Orte, die die Raureif-Teile ergänzen: Mauerreste der Ruine
  // Gipfel krönen die Bergkette rundum
  // (78 × 33 m groß; der Fuß fällt von links +1,3 nach rechts −5,2 m ab): so tief gesetzt, dass er überall im Hang steckt
  if (L.peaks?.length && lib.NZ_Gipfel) fussTief(lib.NZ_Gipfel, 8.5);
  for (const q of L.peaks || []) if (lib.NZ_Gipfel) { let y = OB(q.x, q.z); const co = Math.cos(q.rot), si = Math.sin(q.rot);
    for (let i = 0; i <= 6; i++) for (const lz of [-10, 0, 9, 16.6]) { const lx = -36 + i * 13, wx = q.x + (co * lx + si * lz) * q.s, wz = q.z + (-si * lx + co * lz) * q.s; if (Math.max(Math.abs(wx), Math.abs(wz)) < SIZE / 2) y = Math.min(y, HM(wx, wz) - (1.3 - i * 1.083) * q.s); }
    fixed.add('NZ_Gipfel', mtx(q.x, y - 1.5, q.z, q.rot, q.s), 'gipfel'); }
  for (const o of L.pois) {
    // Mauerreste der Ruine (je Mauer gestreckt)
    if (o.k === 'ruine') for (const [ax, az, bx, bz] of o.walls) { const [x0, z0] = o.toW(ax, az), [x1, z1] = o.toW(bx, bz), len = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      fixed.add('NZ_Ruine', mtxS(mx, Math.min(H(x0, z0), H(x1, z1), H(mx, mz)) - 0.05, mz, Math.atan2(-(z1 - z0), x1 - x0), (len + 0.8) / 6.35, 1, 1), ck(mx, mz)); }
  }
  const fires = L.fires.map(f => ({ ...f, y: H(f.x, f.z) }));
  // Eisgeysire: Krater fest, die Fontäne hebt sich im Takt des Spiels (Ereignisse vom Host)
  const geysers = L.geysers.map(gy => { const y = H(gy.x, gy.z), m = instantiate('RF_Geysir', { still: true }); m.position.set(gy.x, y - 0.05, gy.z); m.rotation.y = gy.rot || 0; group.add(m); const f = moverGroup(m, 'fontaene'); if (f) f.visible = false; return { ...gy, y, m }; }), quell = geysire(group, geysers, { leicht: Q < 1, hell: MD.night || MD.eclipse ? 0.62 : 0.95 });   // Fontäne, Tropfen, Dunst (fallen.js)

  // ================================================================ Gletscherspalte: Eiswände, leuchtende Tiefe, Raureif-Brücken
  { const cr = L.crevasse, ux = cr.ux, uz = cr.uz, nx = cr.nx, nz = cr.nz, cuts = cr.bridges.map(b => [b * cr.len - 1.9, b * cr.len + 1.9]);
    const wallGeo = [], step = 1.2;
    for (const sd of [-1, 1]) for (let t = 0; t < cr.len - 0.01; t += step) {
      const t1 = Math.min(cr.len, t + step), mid = (t + t1) / 2; if (cuts.some(([a, b]) => mid > a && mid < b)) continue;
      const p0 = [cr.ax + ux * t + nx * sd * cr.w / 2, cr.az + uz * t + nz * sd * cr.w / 2], p1 = [cr.ax + ux * t1 + nx * sd * cr.w / 2, cr.az + uz * t1 + nz * sd * cr.w / 2];
      const y0 = H(p0[0] + nx * sd * 0.8, p0[1] + nz * sd * 0.8), y1 = H(p1[0] + nx * sd * 0.8, p1[1] + nz * sd * 0.8), j = (Math.sin(t * 3.1 + sd) * 0.25);
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([p0[0], y0 + 0.1, p0[1], p1[0], y1 + 0.1, p1[1], p0[0] - nx * sd * (0.6 + j), -10, p0[1] - nz * sd * (0.6 + j), p1[0] - nx * sd * (0.6 - j), -10, p1[1] - nz * sd * (0.6 - j)], 3)); q.setIndex(sd > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]); q.computeVertexNormals(); wallGeo.push(q.toNonIndexed());
    }
    // Wände der Spalte: Nordlicht-Stücke (12,4 m lang, Spalt 2,75 m, 10 m tief) aneinandergereiht; ohne sie die gebauten Eiswände
    if (lib.NZ_Spalte) { const n = Math.ceil(cr.len / 12), sl = cr.len / n, sz = sl / 12.1, sx = cr.w / 2.75, rot = Math.atan2(ux, uz), ox = Math.cos(rot) * -0.9 * sx, oz = -Math.sin(rot) * -0.9 * sx;
      for (let i = 0; i < n; i++) { const t = i * sl, x = cr.ax + ux * t + ox + ux * 0.87 * sz, z = cr.az + uz * t + oz + uz * 0.87 * sz, mx = x + ux * sl / 2, mz = z + uz * sl / 2;
        // Höhe außerhalb der Böschung ablesen (das Geländenetz fällt schon weit vor der Kante ab) und das Stück mit dem Gelände neigen, damit die Ränder aneinanderstoßen
        const [h0, h1, l, r] = [[0, -1], [0, 1], [sl, -1], [sl, 1]].map(([d, sd]) => L.heightAt(cr.ax + ux * (t + d) + nx * sd * 4.3, cr.az + uz * (t + d) + nz * sd * 4.3)), M = mtxS(x, 0, z, rot, sx, 1, sz), e = M.elements, laengs = (l + r - h0 - h1) / 2 / sl, quer = (h1 + r - h0 - l) / 2 / 8.6;
        for (const k of [0, 8]) e[k + 1] = (e[k] * ux + e[k + 2] * uz) * laengs + (e[k] * nx + e[k + 2] * nz) * quer;
        e[13] = (h0 + h1 + l + r) / 4 - 0.42 + ((x - mx) * ux + (z - mz) * uz) * laengs + ((x - mx) * nx + (z - mz) * nz) * quer;
        fixed.add('NZ_Spalte', M, ck(mx, mz)); } }
    else for (const q of wallGeo) merge.add(q, iceDeep);
    const depth = new THREE.Mesh(new THREE.PlaneGeometry(cr.len, cr.w + 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3ac0ff, fog: true }));
    depth.position.set((cr.ax + cr.bx) / 2, -9.6, (cr.az + cr.bz) / 2); depth.rotation.y = -Math.atan2(uz, ux); group.add(depth);
    // Brücke quer über die Spalte (lokale x-Achse = Normale der Spalte); der Scheitel liegt auf der Höhe, die das Layout für den Steg rechnet
    for (const b of cr.bridges) { const bx = cr.ax + ux * b * cr.len, bz = cr.az + uz * b * cr.len; fixed.add('RF_Eisbruecke', mtx(bx, H(bx, bz) - 0.84, bz, Math.atan2(-nz, nx)), ck(bx, bz)); } }

  // ================================================================ Frostsiegel: Runenobelisk mit kreisenden Ringen auf einem Runenkreis, Fortschrittsring und Lichtsäule
  const seals = L.seals.map((s) => {
    const y = H(s.x, s.z), g2 = new THREE.Group(); g2.position.set(s.x, y, s.z); group.add(g2);
    const model = instantiate('RF_Siegel'); model.rotation.y = s.rot; model.position.y = -0.05; g2.add(model);
    const broken = instantiate('RF_SiegelBruch'); broken.rotation.y = s.rot; broken.visible = false; g2.add(broken);
    const circle = instantiate('RF_Runenkreis'); circle.scale.set(2.05, 1, 2.05); circle.position.y = 0.04; g2.add(circle);
    const ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, p: { value: 0 }, on: { value: 0 }, c: { value: new THREE.Color(MD.rune) } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; uniform float p; uniform float on; uniform vec3 c; varying vec2 vU;
        void main(){ float d = length(vU) * 2.0, a = atan(vU.y, vU.x) / 6.2832 + 0.5; float ring = smoothstep(0.03, 0.0, abs(d - 0.96)), fill = step(a, p) * ring * 1.8;
          float pulse = 0.45 + 0.35 * sin(t * 3.0); gl_FragColor = vec4(c * (ring * 0.3 * (0.4 + on * pulse) + fill), 1.0); }` });
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 11.4).rotateX(-Math.PI / 2), ringMat); ring.position.y = 0.1; g2.add(ring);
    addGlow(s.x, y + 3.6, s.z, MD.rune, 0.9); srcL.push({ x: s.x, y: y + 3.2, z: s.z, c: MD.rune, k: 5 });
    return { s, g: g2, model, broken, rot: s.rot, ringMat, st: 0 };
  }), bann = frostsiegel(seals, { farbe: MD.rune, hoehe: H, leicht: Q < 1 });   // Aufladen, Bersten, Säule, Komet zum Schlosstor (ziele.js)

  // ================================================================ Schloss: Eissperre im Torbau, schwebender Torschlüssel, Herz des Schlosses, Portal
  const barrier = gateBarrier(C); group.add(barrier.group);
  // Eissperre aus Nordlicht (Clip „Open“ zieht die Eisspieße ein); die drei Runen davor zeigen die gebrochenen Siegel
  const sperre = anim('NZ_Eissperre'); if (sperre) { sperre.root.position.set(C.x, C.h - 0.05, C.gate.z + 0.25); sperre.root.scale.set(1.02, 1.2, 1); group.add(sperre.root); barrier.gate.visible = false; for (const rn of barrier.runes) rn.position.z += 0.22; }
  const key = instantiate('RF_Schluessel'); key.position.set(C.x, C.h + 1.0, C.gate.z + 2.4); key.scale.setScalar(1.5); group.add(key);
  const eisbruch = sperre ? eissperre(sperre.root, { gruppe: group, ort: sperre.root.position, skala: sperre.root.scale, runen: barrier.runes, schluessel: () => instantiate('RF_Schluessel', { still: true }), schluesselOrt: key.position, leicht: Q < 1 }) : null, openSperre = (on) => { if (on) { eisbruch?.auf(); if (eisbruch) key.visible = false; } else eisbruch?.zu(); };   // Risse, Schlüssel, Bersten (tore.js)
  const heart = instantiate('RF_Herzkristall'); heart.position.set(C.heart.x, C.h, C.heart.z); group.add(heart); const herz = heart.children.length ? schlossherz(heart, { leicht: Q < 1 }) : null;
  // Ankunft: das Raureif-Portal hinter dem Startpunkt (aus dem Grasland kommt man hier heraus)
  const portal = instantiate('RF_Portal'); { const sy = L.start.yaw, px = L.start.x + Math.sin(sy) * 3.2, pz = L.start.z + Math.cos(sy) * 3.2; portal.position.set(px, H(px, pz) - 0.1, pz); portal.rotation.y = sy; } group.add(portal);
  // Mineneingang in der aufgebrochenen Hofmauer: dunkler Stollen, Bretter und Eiskruste davor; nach dem Sieg über Hrimgar bricht er auf
  const mine = (() => { const M = L.mine; if (!M) return null; const g = new THREE.Group(), y = H(M.x, M.z); g.position.set(M.x, y, M.z); g.rotation.y = M.rot; group.add(g);
    const stollen = hatRK('Stollen') ? instantiate('RK_Stollen') : null; if (stollen) g.add(stollen);
    const eis = []; stollen?.traverse(o => { if (o.isMesh && /RK_Eis/.test(o.material.name)) eis.push(o); });   // der Eisvorhang im Stollen zerspringt mit dem Tor
    const dark = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.4, 3.2).translate(0, 1.66, -1.75), new THREE.MeshBasicMaterial({ color: 0x050403, side: THREE.BackSide })); g.add(dark);
    { const s = new THREE.Shape([[-3.3, 0], [3.3, 0], [3.3, 5.7], [-3.3, 5.7]].map(q => new THREE.Vector2(...q))); s.holes.push(new THREE.Path([[-1.98, 0], [-1.98, 3.2], [1.98, 3.2], [1.98, 0]].map(q => new THREE.Vector2(...q))));   // dunkler Fels rund um den Stollen: sonst schiene über dem Tor der Himmel durch
      const wand = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshLambertMaterial({ color: 0x1c2740, side: THREE.DoubleSide })); wand.position.z = -1.55; g.add(wand); }
    const wood = new THREE.MeshLambertMaterial({ color: 0x6a4a2c }); wood.userData.frost = [0.2, 0.9]; const woodF = frostMaterial(wood);
    const tor = anim('NZ_Minentor'); if (tor) { tor.root.position.z = 0.3; g.add(tor.root); }
    const planks = []; if (!tor) for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.32, 0.08), woodF); b.position.set((Math.random() - 0.5) * 0.2, 0.5 + i * 0.68, 0.32); b.rotation.z = (i % 2 ? 1 : -1) * (0.08 + Math.random() * 0.12); g.add(b); planks.push({ m: b, p0: b.position.clone(), r0: b.rotation.z, v: new THREE.Vector3() }); }
    const crust = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 3.6).translate(0, 1.8, 0.38), iceMaterial(0x9fd8f4, { opacity: 0.55, side: THREE.DoubleSide, emissive: 0x16445e })); if (!tor) g.add(crust); else crust.visible = false;
    for (const q of M.lamps || []) { const l = anim('NZ_Grubenlampe'); if (!l) break; l.root.position.set(q.x, H(q.x, q.z) + 3.62, q.z); group.add(l.root); l.actions.Idle?.play(); }
    const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff9a40, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); glowS.position.set(0, 1.6, -1.2); glowS.scale.setScalar(3.2); g.add(glowS);
    const light = new THREE.PointLight(0xff9a50, 0, 12, 1.4); light.position.set(0, 1.8, -0.6); g.add(light);
    return { g, planks, crust, glowS, light, tor, eis, bruch: tor ? minentor(tor, eis, { gruppe: g, leicht: Q < 1 }) : null, open: 0, t: 0 }; })();
  // Hofboden: Nordlicht-Hof (34 m, Schneeflocken-Ring) – ohne ihn helle Platten im Kreis (in der Mitte liegen die Mosaikplatten)
  const arena = baueArena(L, group, { hoehe: () => C.h, verdeckt, grenzen: HD && !RK.leicht ? [22, 48] : [11, 26, 48, 90], hof: MD.glow < 0.9 ? 0.16 : MD.glow < 1.2 ? 0.28 : 0.45 });
  if (arena); else if (lib.NZ_Hof) fixed.add('NZ_Hof', mtx(C.x, C.h + 0.02, C.z, 0, (C.r + 0.2) / 17), 'schloss');
  else { const cvs = document.createElement('canvas'); cvs.width = cvs.height = 1024; const q = cvs.getContext('2d'), c0 = 512, sc = 512 / (C.r + 1.3);
    q.fillStyle = '#cfd8e4'; q.fillRect(0, 0, 1024, 1024);
    for (let ring2 = 1; ring2 < 14; ring2++) { const rr = ring2 * 1.3 * sc, n = Math.max(6, Math.round(ring2 * 7)); for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; q.fillStyle = `rgb(${200 + (k * 13 + ring2 * 7) % 30},${210 + (k * 7) % 24},${222 + (k * 5 + ring2) % 22})`; q.beginPath(); q.arc(c0, c0, rr, a0 + 0.01, a1 - 0.01); q.arc(c0, c0, rr - 1.3 * sc + 3, a1 - 0.01, a0 + 0.01, true); q.closePath(); q.fill(); } }
    const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const fm = new THREE.MeshLambertMaterial({ map: tx }); fm.userData.frost = [0.05, 0.25];
    const floor = new THREE.Mesh(new THREE.CircleGeometry(C.r + 1.3, 64).rotateX(-Math.PI / 2), frostMaterial(fm)); floor.position.set(C.x, C.h + 0.005, C.z); group.add(floor); }

  // ================================================================ Frostwald: Bäume je großem Gebiet zusammengefasst (wenige Zeichenaufrufe), wiegen sich im Wind (Raureif-Bewegung)
  // Reifkrone: nah und mittel als Instanzen (je Baum umgeschaltet, wiegen sich), dahinter die Fernfassung in großen Netzen
  const trees = HD ? new StaticBatch({ lod: ['far', GZ.wald], stufen: GZ.weit, verdeckt }) : new StaticBatch({ frost: true }), waldNah = HD ? new Scatter(GZ.baum) : null, waldMitte = HD ? new Scatter(GZ.wald, GZ.baum) : null; if (waldNah) waldNah.verdeckt = waldMitte.verdeckt = kugel;
  for (const t of L.trees) { if (!lib[t.n]) continue;
    if (HD) { const y = low(t.x, t.z, 0.55 * t.s) - 0.12; waldNah.add(t.n, t.x, y, t.z, t.rot, t.s); waldMitte.add(lib[t.n + '_mittel'] ? t.n + '_mittel' : t.n, t.x, y, t.z, t.rot, t.s); trees.add(lib[t.n + '_fern'] ? t.n + '_fern' : t.n, mtx(t.x, y, t.z, t.rot, t.s), `${cell(t.x, 24)},${cell(t.z, 24)}`); continue; }
    trees.add(t.n, mtx(t.x, low(t.x, t.z, 0.55 * t.s) - 0.12, t.z, t.rot, t.s), `${cell(t.x, 24)},${cell(t.z, 24)}`); }
  merge.build(group);
  bau.build(group); const eigene = fixed.build(group); if (kram !== fixed) kram.build(group);
  for (const b of [deko, trees, rail, ...(HD ? [waldNah, waldMitte] : [])]) b.build(group);
  // Fenster in der Farbe der Stimmung, Laternen mit dem Licht der Lampen (am Tag bleiben beide eisblau)
  const tint = (key, col, k) => { const c = eigene.find(q => q.key === key); if (!c || !col) return; c.group.traverse(o => { if (!o.isMesh || !/^RF_Runen/.test(o.material.name)) return; const m = eigenesMat(o.material); m.color.set(col); m.emissive.set(col).multiplyScalar(k); o.material = m; }); };
  if (HD) { if (MD.eclipse) { const l = new Map(); group.traverse(o => { if (!o.isMesh || o.material.name !== 'RK_Fenster') return; let m = l.get(o.material); if (!m) { m = eigenesMat(o.material); m.color.set(MD.window); m.emissive.set(MD.window).multiplyScalar(0.9); l.set(o.material, m); } o.material = m; }); } }   // die Scheiben leuchten von sich aus warm, nur die Finsternis färbt sie violett
  else if (dark) { tint('fenster', MD.window, 0.9); tint('laterne', MD.lamp, 0.85); }

  // ================================================================ Eisgrotten unter dem Berg (grottenbau.js)
  if (L.grotte) { grotte = new Grotte(L, group, { leicht: Q < 1, mood, glanz: scene }); if (lh?.isObject3D) aussenDinge.push(lh); grotte.nurAussen = aussenDinge.filter(o => o?.isObject3D); }
  // ================================================================ Leuchtpunkte, Lichter, Effekte
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glows = new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.4, map: GLOW, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(glows);
  const pool = []; for (let i = 0; i < (Q >= 1 ? 4 : 2); i++) { const pl = new THREE.PointLight(0xffa850, 0, 12, 1.5); group.add(pl); pool.push(pl); }
  const hand = MD.night || MD.eclipse || MD.storm ? new THREE.PointLight(MD.storm ? 0xe0e8f4 : 0xb8c8ff, MD.storm ? 2.2 : 3, 12, 1.3) : null; if (hand) group.add(hand);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 14, 1.4); group.add(fireLight);
  const heartLight = new THREE.PointLight(LC.heart, 0, 28, 1.3); heartLight.position.set(C.heart.x, C.h + 2.8, C.heart.z); group.add(heartLight);
  // Fallende Eiszapfen in der Höhle (Raureif-Eiszapfen, Ursprung an der Decke)
  const drops = (L.drops || []).map((d) => { const m = instantiate('RF_Eiszapfen'); m.scale.setScalar(d.s); const y0 = H(d.x, d.z) + d.y; m.position.set(d.x, y0, d.z); group.add(m); return { x: d.x, z: d.z, s: d.s, y0, m }; }), zapfen = eiszapfen(group, drops, { hoehe: H, leicht: Q < 1, hell: MD.night || MD.eclipse ? 0.62 : 0.95 });
  let barrierK = 1, portalOpen = 0, shimmer = 0, assignT = 0, emitAcc = 0, heartGone = 0, keyGone = 0;
  const tmp = V();
  const resetAll = () => {
    for (const s of seals) { s.st = 0; s.model.visible = true; s.broken.visible = false; s.ringMat.uniforms.p.value = 0; s.ringMat.uniforms.on.value = 0; } bann.zu();
    barrierK = 1; openSperre(false); barrier.gate.visible = !sperre; barrier.gate.scale.set(1, 1, 1); barrier.barrierMat.opacity = 0.72; for (const rn of barrier.runes) rn.material.color.set(0x8aa0b8);
    key.visible = true; key.scale.setScalar(1.5); key.position.y = C.h + 1.0; keyGone = 0; heart.visible = true; heart.scale.setScalar(1); heartGone = 0; herz?.zu(); if (L.heartCol) L.heartCol.off = false;
    if (mine) { mine.open = 0; mine.t = 0; mine.bruch?.zu(); mine.crust.visible = !mine.tor; mine.crust.material.opacity = 0.55; mine.glowS.material.opacity = 0; mine.light.intensity = 0; for (const q of mine.planks) { q.m.visible = true; q.m.position.copy(q.p0); q.m.rotation.set(0, 0, q.r0); q.v.set(0, 0, 0); } }
    for (const u of iceMat.uniforms.thin.value) if (u.w > 0.5) u.w = 0; L.thin.forEach((q, i) => lochAuf(i, false)); eisfisch?.aus(); for (const p of thinPlates) p.visible = true; bruch.zu(); quell.zu(); zapfen.zu();
  };

  return {
    sperre: (x, y, z, B, b) => unterTage(L.grotte, grotte, B, b) || blick.zelle(x, y, z, B, b),
    group, grotte, nebelBasis: grotte?.basis || null, fog: scene.fog, background: scene.background, sunDir: mood.sunDir, sunOccluders: [], foliage: 0,
    dispose() { disposeGroup(group); },
    reset: resetAll,
    onObj(ev) {
      if (ev.k === 'siegel') { const s = seals[ev.i]; if (!s) return; if (ev.st === 1) { s.st = 1; s.ringMat.uniforms.on.value = 1; s.ringMat.uniforms.p.value = ev.p ?? 0; bann.laden(ev.i, ev.p ?? 0); }
        else if (ev.st === 2 && s.st !== 2) { s.st = 2; s.ringMat.uniforms.p.value = 1; const rn = barrier.runes[ev.n - 1]; bann.brechen(ev.i, rn ? rn.getWorldPosition(new THREE.Vector3()) : null, () => rn?.material.color.set(MD.rune)); } return; }
      if (ev.k === 'frosttor') { openSperre(true); barrierK = 0.999; keyGone = 0.001; for (const rn of barrier.runes) rn.material.color.set(MD.rune); sfx('explode'); return; }
      if (ev.k === 'eisbruch') { const u = iceMat.uniforms.thin.value[ev.i]; if (u) u.w = 1; lochAuf(ev.i, true); if (thinPlates[ev.i]) thinPlates[ev.i].visible = false; bruch.brich(ev.i); return; }
      if (ev.k === 'geysir') { if (ev.st === 1) quell.warnen(ev.i); else quell.los(ev.i); return; }
      if (ev.k === 'zapfen') { if (ev.st === 1) zapfen.warnen(ev.i); else zapfen.los(ev.i); return; }
      if (ev.k === 'f3portal') { if (herz) herz.auf(); else heartGone = 0.001; if (L.heartCol) L.heartCol.off = true; return; }
      if (ev.k === 'f3mine' && mine && !mine.open) { mine.open = 1; mine.t = 0; mine.bruch?.auf(); for (const q of mine.planks) q.v.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, 3 + Math.random() * 3); sfx('explode'); return; }
    },
    update(dt, t, camPos, fx) {
      for (const m of mixers) m.update(dt);
      FROST.value = 1; FOLIAGE.value = 0; WIND.value = t * (MD.storm ? 2.2 : 1); RFT.value = t * (MD.storm ? 1.4 : 1);
      arena?.update(dt, t, camPos); mood.wetter?.lichter(pool); mood.update(dt, t, camPos); grotte?.update(dt, t, camPos);
      iceMat.uniforms.t.value = t; decke?.update(dt, t, camPos, fx); if (loch?.mesh.visible) { loch.update(dt, t, camPos, fx); eisfisch?.update(dt, t, camPos, fx); }
      for (const m of fluegel) m.rotation.z -= dt * (MD.storm ? 1.5 : 0.55);
      glows.material.size = 1.4 + Math.sin(t * 5) * 0.05;
      // Siegel: Ring füllt sich, gebrochen = Lichtsäule über dem gespaltenen Obelisken
      for (const s of seals) s.ringMat.uniforms.t.value = t; bann.update(dt, t, fx);
      // Eissperre bricht, der Torschlüssel steigt auf und zerspringt in Funken
      eisbruch?.update(dt, t, fx); if (eisbruch) barrierK = Math.max(0, barrierK - (barrierK < 1 ? dt : 0)); else if (barrierK < 1 && barrierK > 0) { barrierK = Math.max(0, barrierK - dt * 0.8); barrier.gate.scale.set(1, barrierK, 1); barrier.barrierMat.opacity = 0.72 * barrierK; if (fx && Math.random() < dt * 40) fx.emit(tmp.set(C.x + (Math.random() - 0.5) * 3.4, C.h + Math.random() * 5 * barrierK, C.gate.z + 0.4), 2, 0xc8f4ff, { speed: 3, life: 0.9, gravity: 6 }); if (barrierK <= 0) barrier.gate.visible = false; }
      else if (barrierK === 1) { shimmer += dt; barrier.barrierMat.userData.rimK.value = 1.2 + Math.sin(shimmer * 2.2) * 0.3; }
      if (keyGone > 0 && key.visible) { keyGone += dt; key.scale.setScalar(1.5 * Math.max(0.01, 1 - keyGone * 1.5)); key.position.y = C.h + 1.0 + keyGone * 1.5; if (keyGone > 0.66) { key.visible = false; if (fx) fx.emit(tmp.copy(key.position), 60, 0xffd870, { speed: 4, life: 1.0, gravity: 1 }); } }
      // Herz des Schlosses: pocht (Licht), nach dem Sieg zerspringt es und das Portal öffnet sich an seiner Stelle
      herz?.update(dt, t, fx); heartLight.intensity = heart.visible || herz?.licht > 0.02 ? (6 + Math.sin(t * 3.1) * 1.5) * MD.lights * (herz ? herz.licht : 1) : 0;
      if (heartGone > 0 && heart.visible) { heartGone += dt; heart.scale.setScalar(Math.max(0.01, 1 - heartGone * 1.4)); if (fx && Math.random() < dt * 50) fx.emit(tmp.set(C.heart.x, C.h + 2.6, C.heart.z), 3, 0x9fefff, { speed: 5, life: 0.9, gravity: 1 }); if (heartGone > 0.7) heart.visible = false; }
      // Mineneingang bricht auf: Bretter fliegen, die Eiskruste zerspringt, drinnen glimmt warmes Licht
      if (mine && mine.open) { mine.t += dt; for (const q of mine.planks) { if (!q.m.visible) continue; q.v.y -= 9.8 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 4; if (q.m.position.y < -0.5) q.m.visible = false; }
        mine.crust.material.opacity = Math.max(0, 0.55 - mine.t * 1.2); mine.crust.visible = mine.crust.material.opacity > 0; mine.bruch?.update(dt, t, fx); const warm = mine.bruch ? mine.bruch.warm : Math.min(1, mine.t * 0.6); mine.glowS.material.opacity = (mine.bruch ? 0 : 0.85) * Math.min(1.1, warm) * (0.85 + Math.sin(t * 7) * 0.08); mine.light.intensity = Math.min(1.5, warm) * (7 + Math.sin(t * 9) * 1.2);
        if (fx && !mine.bruch && mine.t < 0.5 && Math.random() < 0.8) fx.emit(tmp.set(L.mine.x, H(L.mine.x, L.mine.z) + 1 + Math.random() * 1.6, L.mine.z), 9, Math.random() < 0.6 ? 0xd8f4ff : 0x7ad0ff, { speed: 5, life: 1.0, gravity: 6 }); }
      quell.update(dt, t, camPos); bruch.update(dt, t, camPos, fx); zapfen.update(dt, t, camPos, fx);
      // Lagerfeuer: Licht und Glut
      let bf = null, bd = 1e9; for (const f of fires) { const dd = Math.hypot(f.x - camPos.x, f.z - camPos.z); if (dd < bd) { bd = dd; bf = f; } }
      if (bf && bd < 45) { fireLight.position.set(bf.x, bf.y + 1.3, bf.z); fireLight.intensity = (14 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 2) * Math.max(0.7, MD.lights); if (fx) { emitAcc += dt * 16; while (emitAcc > 1) { emitAcc--; fx.emit(tmp.set(bf.x + (Math.random() - 0.5) * 0.4, bf.y + 0.7, bf.z + (Math.random() - 0.5) * 0.4), 1, Math.random() < 0.5 ? 0xff7a20 : 0xffc040, { speed: 0.6, life: 0.8, gravity: -2.4, spread: 0.6 }); } } } else fireLight.intensity = 0;
      // Punktlichter wandern zu den nahen Lichtquellen
      assignT -= dt; if (assignT <= 0) { assignT = 0.4; const near = srcL.map(s => [s, (s.x - camPos.x) ** 2 + (s.z - camPos.z) ** 2 + (Math.max(0, Math.abs(s.y - camPos.y) - 6) * 4) ** 2]).sort((a, b) => a[1] - b[1]);
        pool.forEach((pl, i) => { const s = near[i]?.[0]; if (!s || near[i][1] > 32 * 32) { pl.userData.s = null; pl.intensity = 0; return; } pl.userData.s = s; pl.color.set(s.c); pl.position.set(s.x, s.y, s.z); }); }
      for (const pl of pool) { const s = pl.userData.s; if (s) pl.intensity = s.k * MD.lights * (0.92 + Math.sin(t * 9 + s.x) * 0.05); }
      if (hand) hand.position.set(camPos.x, camPos.y + 0.4, camPos.z);
    },
  };
}
