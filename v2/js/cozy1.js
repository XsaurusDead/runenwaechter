// Ebene 1: gemütliche Kleinigkeiten je Stimmung. Die Fensterscheiben der Häuser sind im Modell schon warmgelb eingefärbt –
// abends, nachts und im Gewitter leuchten sie selbst (nur nach außen). Dazu Licht im Haus, vor dem man steht, Rauch aus den
// Schornsteinen, eine Bank unter dem Fenster, Blumen am Haus, Wäscheleinen und am Tag Schmetterlinge über den Blumen.
// Reine Darstellung; nur Bank und Wäschepfosten bekommen eine Kollision (für alle Spieler gleich, weil aus dem Seed gebaut).
import * as THREE from 'three';
import { lib } from './assets.js';
import { GLOW } from './fx.js';
import { softPoints } from './dunst.js';
import { hausfenster, hauslaternen, hauskamin, dorflicht } from './dorf.js';
import { wiesenfenster, wiesenlicht } from './wiesenwerk.js';
import { MH, hatMH, waescheleinen, kuerbisfeld, schwarm } from './morgenhain.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// win: Leuchtkraft der Fenster · inner: Licht im Haus [Farbe, Stärke] · smoke: Schornsteinrauch [Farbe, Deckkraft]
// lamp: Laternenschein (0..1) · water: Teich [tief, flach, Glanz] · rain: Regenringe auf dem Wasser
export const COZY = {
  tag: { win: 0.12, inner: [0xffd8a8, 2.2], smoke: [0xf4f0ea, 0.3], lamp: 0.28, water: [[0.10, 0.33, 0.40], [0.40, 0.68, 0.70], [1.0, 0.96, 0.84]], falter: true, wash: true },
  nacht: { win: 1.0, inner: [0xffa458, 8], smoke: [0x8a90a6, 0.22], lamp: 1, water: [[0.015, 0.03, 0.08], [0.05, 0.09, 0.19], [0.95, 0.82, 0.6]], wash: true },
  herbst: { win: 0.66, inner: [0xffae68, 5.5], smoke: [0xe2cbbd, 0.34], lamp: 0.9, water: [[0.42, 0.28, 0.36], [0.96, 0.62, 0.4], [1.0, 0.86, 0.56]], wash: true, pumpkins: true },
  gewitter: { win: 0.8, inner: [0xffa458, 7], smoke: [0x80848c, 0.24], lamp: 1, water: [[0.06, 0.08, 0.1], [0.2, 0.25, 0.29], [0.95, 0.82, 0.62]], rain: 1 },
};
export const cozyOf = (L) => COZY[L.variant] || COZY.tag;

// ---------------------------------------------------------------- Fenster
const isWin = (r, g, b) => r > 0.93 && g > 0.54 && g < 0.78 && b > 0.08 && b < 0.34;
export const WIN = { value: 0 };
const insideDone = new WeakSet();
// Innenseiten und Kanten der Scheiben aus dem Leuchtfilter nehmen (Blauanteil minimal anheben): von drinnen leuchtet nichts
function markInside(geo) {
  if (insideDone.has(geo)) return; insideDone.add(geo);
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color; if (!C || !N) return;
  geo.computeBoundingBox(); const cx = (geo.boundingBox.min.x + geo.boundingBox.max.x) / 2, cz = (geo.boundingBox.min.z + geo.boundingBox.max.z) / 2;
  for (let i = 0; i < P.count; i++) { if (!isWin(C.getX(i), C.getY(i), C.getZ(i))) continue;
    if (Math.abs(N.getY(i)) > 0.5 || N.getX(i) * (P.getX(i) - cx) + N.getZ(i) * (P.getZ(i) - cz) <= 0) C.setZ(i, 0.37); }
  C.needsUpdate = true;
}
const winCache = new Map();
// Material mit leuchtenden Scheiben (gleiches Aussehen, nur zusätzliches Eigenleuchten über der Scheibenfarbe)
export function winMat(mat) {
  if (/^[A-Z]{2}_(?!Fenster)/.test(mat.name) && lib.MH_HouseA) return mat;   // HD-Kits: Scheiben haben einen eigenen Stoff, der Rest leuchtet nie
  if (winCache.has(mat.uuid)) return winCache.get(mat.uuid);
  const m = mat.clone(), vor = mat.userData.rfmove ? mat.onBeforeCompile : null; m.name = mat.name + '_win';   // rfmove: Scheiben der Laternen schwingen mit
  m.onBeforeCompile = (sh, rend) => { vor?.call(mat, sh, rend); sh.uniforms.uWin = WIN;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWin;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_COLOR
        { vec3 wc = vColor.rgb; float w = step(0.93, wc.r) * step(0.54, wc.g) * step(wc.g, 0.78) * step(0.08, wc.b) * step(wc.b, 0.34);
          totalEmissiveRadiance += wc * vec3(1.0, 0.6, 0.22) * w * uWin; }
      #endif`); };
  m.customProgramCacheKey = () => 'cozywin' + (vor ? mat.customProgramCacheKey() : '');
  winCache.set(mat.uuid, m); return m;
}
// Hausmodell vorbereiten und seine Teile mit Fenster-Material zurückgeben
export function houseParts(name) { const e = lib[name]; if (!e) return []; return e.parts.map(p => { if (!e.hd || /_Fenster/.test(p.mat.name)) for (const g of [p.geo, ...(p.stufen || [])]) if (g) markInside(g); return { geo: p.geo, mat: winMat(p.mat), stufen: p.stufen }; }); }

// Mitten der Fenster (nach außen zeigende Scheiben) eines Hausmodells, lokal: { x, y, z, nx, nz }
const spotCache = new Map();
export function windowSpots(name) {
  if (spotCache.has(name)) return spotCache.get(name);
  const out = [];
  const T = lib[name]?.parts || [], scheiben = T.some(p => /_Fenster/.test(p.mat.name));   // HD-Kits: nur der Scheibenstoff zählt (das Gold der Firstspitze hat fast dieselbe Farbe)
  for (const { geo, mat } of T) {
    if (scheiben && !/_Fenster/.test(mat.name)) continue;
    markInside(geo); const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color; if (!C || !N) continue;
    const cl = [];
    for (let i = 0; i < P.count; i++) { if (!isWin(C.getX(i), C.getY(i), C.getZ(i)) || Math.abs(N.getY(i)) > 0.3) continue;
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), nz = N.getZ(i);
      let c = cl.find(c => Math.hypot(c.x / c.n - x, c.z / c.n - z) < 0.9 && Math.abs(c.y / c.n - y) < 0.9 && c.nx * nx + c.nz * nz > 0.7);
      if (!c) cl.push(c = { x: 0, y: 0, z: 0, n: 0, nx, nz, y0: y, y1: y, t0: 1e9, t1: -1e9 }); const tg = Math.abs(nx) > Math.abs(nz) ? z : x;
      c.x += x; c.y += y; c.z += z; c.n++; c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); c.t0 = Math.min(c.t0, tg); c.t1 = Math.max(c.t1, tg); }
    // nur echte Scheibenflächen (breit entlang der Wand), nicht die schmalen Kanten der Scheiben
    for (const c of cl) if (c.n >= 6 && c.y1 - c.y0 > 0.3 && c.t1 - c.t0 > 0.3) out.push({ x: c.x / c.n, y: c.y / c.n, z: c.z / c.n, nx: c.nx, nz: c.nz });
  }
  spotCache.set(name, out); return out;
}
export const fensterOrte = (h) => hausfenster(h) || windowSpots('RW_House' + h.type);
const CHIMNEY = { RW_HouseA: [1.61, 6.3, -1.62], RW_HouseB: [-1.6, 6.3, 0.47] };

// Pilzhäuser und Windmühle: ein eigener Scheibenstoff, der je nach Stimmung leuchtet
let warmglas = null;
function warmeScheiben(win) {
  for (const n of ['MH_Pilzhaus', 'MH_Windmuehle']) for (const p of lib[n]?.parts || []) if (p.mat !== warmglas && !p.mov && /_Fenster$/.test(p.mat.name)) { if (!warmglas) { warmglas = p.mat.clone(); warmglas.name = 'MH_Fenster_warm'; } p.mat = warmglas; }
  warmglas?.emissive.setRGB(0.95, 0.38, 0.05).multiplyScalar(win);
}
// ---------------------------------------------------------------- Vorbereiten (vor dem Aufbau der festen Teile)
const colDone = new WeakSet();
export function prepareCozy1(L, H, r) {
  const C = cozyOf(L), v = L.variant, out = { C, windows: [], lampen: [], chimneys: [], lines: [], houses: [] };
  const addCol = !colDone.has(L.col); colDone.add(L.col);
  const busy = (x, z, d) => L.pathDist(x, z) < 1.3 || L.statics.some(s => Math.hypot(s.x - x, s.z - z) < (/^Candles/.test(s.n) ? Math.min(d, 0.28) : d)) || L.chests?.some(c => Math.hypot(c.x - x, c.z - z) < d + 0.5);
  const benchBox = lib.Bench?.box, benchLong = benchBox && !benchBox.isEmpty() ? (benchBox.max.x - benchBox.min.x >= benchBox.max.z - benchBox.min.z ? 'x' : 'z') : 'x';
  warmeScheiben(C.win); dorflicht(C.win); wiesenlicht(C.win);
  for (const T of L.towers) { const [x, z] = T.toW(-0.55, 2.5); out.lampen.push({ x, y: T.y + 2.3, z }); for (const t of T.pieces) if (t.n === 'NH_Laterne') { const [a, b] = T.toW(t.x, t.z); out.lampen.push({ x: a, y: T.y + t.y - 0.32, z: b }); } }   // Fackeln der Wachtürme
  for (const o of L.statics) { const art = /(^|_)(Pilzhaus|Windmuehle|Ballon)$/.exec(o.n)?.[2]; if (!art) continue;
    const k = o.s || 1, c = Math.cos(o.rot), s = Math.sin(o.rot), wo = (x, z) => [o.x + (x * c + z * s) * k, o.z + (z * c - x * s) * k], y = H(o.x, o.z), lampe = (lx, ly, lz) => { const [x, z] = wo(lx, lz); out.lampen.push({ x, y: y + ly * k, z }); };
    if (art === 'Ballon') { lampe(0, 2.2, 0); continue; }   // Flamme des Brenners
    if (art === 'Pilzhaus') lampe(0.9, 1.52, 1.05);         // Laterne neben der Tür
    for (const w of (wiesenfenster('MH_' + art) || windowSpots('MH_' + art)).filter((w, i, W) => !W.slice(0, i).some(q => Math.hypot(q.x - w.x, q.y - w.y, q.z - w.z) < 0.9))) { const [x, z] = wo(w.x, w.z); out.windows.push({ x, y: y + w.y * k, z, nx: w.nx * c + w.nz * s, nz: w.nz * c - w.nx * s }); } }
  const BS = 0.75, benchLen = (benchBox && !benchBox.isEmpty() ? Math.max(benchBox.max.x - benchBox.min.x, benchBox.max.z - benchBox.min.z) : 2.2) * BS;
  const kinds = ['RW_PoppyGroup', 'RW_StarGroup', 'RW_FlaxGroup'];
  let washN = 0; const benches = [];
  const segD = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
  for (const h of L.houses) {
    const name = h.pieces?.[0]?.n; if (!/^(RW_House|NH_)/.test(name || '')) continue;
    const c = Math.cos(h.rot), s = Math.sin(h.rot), rotN = (nx, nz) => [nx * c + nz * s, -nx * s + nz * c];
    const spots = fensterOrte(h);
    for (const w of spots) { const [x, z] = h.toW(w.x, w.z), [nx, nz] = rotN(w.nx, w.nz); out.windows.push({ x, y: h.y + w.y, z, nx, nz }); }
    for (const q of hauslaternen(h)) { const [x, z] = h.toW(q.x, q.z); out.lampen.push({ x, y: h.y + q.y, z }); }
    if (/^RW_House/.test(name)) { const la = lib[name].parts.find(p => p.mov && /_Fenster/.test(p.mat.name)); if (la) { la.geo.computeBoundingBox(); const m = la.geo.boundingBox.getCenter(new THREE.Vector3()), [x, z] = h.toW(m.x, m.z + 0.14); out.lampen.push({ x, y: h.y + m.y, z }); } }   // Laterne neben der Tür
    const kamin = hauskamin(h) || CHIMNEY[name]; if (kamin) { const [lx, y, lz] = kamin, [x, z] = h.toW(lx, lz); out.chimneys.push({ x, y: h.y + y, z }); }
    out.houses.push({ x: h.x, y: h.y, z: h.z, r: Math.max(h.w, h.l) / 2 + 0.6 });
    // Vorderseite: Bank unter dem ersten Fenster neben der Tür, Blumen unter dem anderen
    const doorX = h.type === 'C' ? 1 : 0, front = spots.filter(w => w.nz > 0.97 && Math.abs(w.x - doorX) > 1.1 && w.y < 3).sort((a, b) => a.x - b.x);
    front.forEach((w, i) => {
      const fz = w.z + 0.55, wx = w.x, [x, z] = h.toW(wx, fz);
      if (i % 2 === 0 && lib.Bench) {
        const [ax, az] = h.toW(wx - benchLen / 2, fz), [bx, bz] = h.toW(wx + benchLen / 2, fz);
        const seg = [ax, az, bx, bz]; if (L.pathDist(x, z) < 1.3 || L.pathDist(ax, az) < 1.0 || L.pathDist(bx, bz) < 1.0 || L.statics.some(q => segD(q.x, q.z, seg) < (/^Candles/.test(q.n) ? 0.3 : 0.75))) return;
        L.statics.push({ n: 'Bench', x, z, rot: h.rot + (benchLong === 'x' ? 0 : Math.PI / 2), s: BS, dy: 0 }); benches.push(seg);
        if (addCol) {
          // Liegt das äußere Bankende nahe der Hausecke, wird Bank + Ecke ein rechteckiger Block (Seitenwand läuft gerade bis zur Bankkante):
          // nur nach außen gewölbte Ecken, keine Kerbe, in der man beim Entlanglaufen an der Wand hängen bleibt
          // (Wände haben Radius 0.2 um die Wandlinie: die Blockkante liegt 0.12 weiter innen, damit die Oberflächen bündig sind)
          const so = Math.sign(wx - doorX), xin = wx - so * benchLen / 2, xout = wx + so * benchLen / 2, cx = so * (h.w / 2 - 0.12);
          if ((so * h.w / 2 - xout) * so < 1.2) { const [ix, iz] = h.toW(xin, fz), [kx, kz] = h.toW(cx, fz), [wx2, wz2] = h.toW(cx, h.l / 2 - 0.3); L.col.addSeg(ix, iz, kx, kz, 0.32, 'bank'); L.col.addSeg(kx, kz, wx2, wz2, 0.32, 'bank'); }
          else L.col.addSeg(ax, az, bx, bz, 0.32, 'bank'); }
        for (const sd of [-1, 1]) { const [px, pz] = h.toW(wx + sd * (benchLen / 2 + 0.45), w.z + 0.45); if (!busy(px, pz, 0.5)) L.flowers.push({ n: kinds[Math.floor(r() * 3)], x: px, z: pz, rot: r() * 6.283, s: 0.45 + r() * 0.2 }); }
      } else {
        for (let k = 0; k < 4; k++) { const [px, pz] = h.toW(w.x + (k - 1.5) * 0.42 + (r() - 0.5) * 0.15, w.z + 0.42 + r() * 0.25); if (!busy(px, pz, 0.45) && !benches.some(b => segD(px, pz, b) < 0.45)) L.flowers.push({ n: kinds[(k + i) % 3], x: px, z: pz, rot: r() * 6.283, s: 0.45 + r() * 0.25 }); }
      }
    });
    // Wäscheleine an der Seite (höchstens zwei im Dorf)
    if (C.wash && washN < 2 && r() < 0.6) {
      const sd = r() < 0.5 ? -1 : 1, lx = sd * (h.w / 2 + 2.8), [ax, az] = h.toW(lx, -2.1), [bx, bz] = h.toW(lx, 2.1), [mx, mz] = h.toW(lx, 0);
      if (!busy(ax, az, 1.2) && !busy(bx, bz, 1.2) && !busy(mx, mz, 1.2) && L.pathDist(mx, mz) > 2.2 && Math.hypot(mx, mz) < L.R - 6
        && !L.bushes?.some(b => segD(b.x, b.z, [ax, az, bx, bz]) < 0.3 + (lib[b.n]?.box.max.x || 1.4) * (b.s || 1))) {   // keine Wäsche im Busch
        out.lines.push({ ax, az, bx, bz }); washN++;
        if (addCol) { L.col.addCircle(ax, az, 0.16, 'pfosten'); L.col.addCircle(bx, bz, 0.16, 'pfosten'); }
      }
    }
  }
  // Herbst: Kürbisse neben den Türen, auf dem Feld und am Wegrand
  out.pumpkins = [];
  if (C.pumpkins) {
    const pk = (x, z, s) => { if (L.pathDist(x, z) > 0.9 && !L.statics.some(q => Math.hypot(q.x - x, q.z - z) < 0.6) && !benches.some(b => segD(x, z, b) < 0.6)) out.pumpkins.push({ x, z, s, rot: r() * 6.283 }); };
    for (const h of L.houses) { const doorX = h.type === 'C' ? 1 : 0; for (const sd of [-1, 1]) if (r() < 0.75) { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const [x, z] = h.toW(doorX + sd * (1.05 + k * 0.42 + r() * 0.1), h.l / 2 + 0.35 + r() * 0.3); pk(x, z, k ? 0.6 + r() * 0.3 : 0.95 + r() * 0.3); } } }
    const F = L.field; if (F) for (let i = 0; i < 22; i++) pk(F.x0 + r() * (F.x1 - F.x0), F.z0 + r() * (F.z1 - F.z0), 0.8 + r() * 0.6);
    for (const p of L.paths) for (let i = 0; i < p.length - 1; i++) if (r() < 0.25) { const [ax, az] = p[i], [bx, bz] = p[i + 1], t = r(), nx = -(bz - az), nz = bx - ax, l = Math.hypot(nx, nz) || 1, sd = r() < 0.5 ? -1 : 1;
      const x = ax + (bx - ax) * t + nx / l * 1.9 * sd, z = az + (bz - az) * t + nz / l * 1.9 * sd; if (Math.hypot(x, z) < L.R - 5) { pk(x, z, 0.9 + r() * 0.4); pk(x + 0.5, z + 0.3, 0.55); } }
    out.pumpkins = out.pumpkins.filter(p => !L.col.resolve({ x: p.x, z: p.z }, 0.3 * p.s));   // nicht im Zaun, im Findling oder im Baumstamm
  }
  return out;
}

// ---------------------------------------------------------------- Kürbis (einmal erzeugt): gerippte, plattgedrückte Kugel mit Stiel
let PUMPKIN = null;
function pumpkinGeo() {
  if (PUMPKIN) return PUMPKIN;
  const g = new THREE.SphereGeometry(0.3, 16, 10), P = g.attributes.position, col = [], c0 = new THREE.Color(0xe8761c), c1 = new THREE.Color(0xb24c10), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), rib = 1 - 0.09 * Math.pow(Math.abs(Math.cos(a * 4)), 0.6), k = 1 - Math.abs(Math.cos(a * 4)) ** 4;
    P.setXYZ(i, x * rib, y * 0.72 + 0.215, z * rib); c.copy(c1).lerp(c0, 0.35 + 0.65 * k); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const st = new THREE.CylinderGeometry(0.025, 0.04, 0.12, 5).translate(0, 0.48, 0).toNonIndexed(), sc = []; for (let i = 0; i < st.attributes.position.count; i++) sc.push(0.32, 0.36, 0.12);
  st.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); st.deleteAttribute('uv'); const gg = g.toNonIndexed(); gg.deleteAttribute('uv');
  const n = gg.attributes.position.count + st.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cc = new Float32Array(n * 3);
  pos.set(gg.attributes.position.array); pos.set(st.attributes.position.array, gg.attributes.position.count * 3); nor.set(gg.attributes.normal.array); nor.set(st.attributes.normal.array, gg.attributes.position.count * 3);
  cc.set(gg.attributes.color.array); cc.set(st.attributes.color.array, gg.attributes.position.count * 3);
  PUMPKIN = new THREE.BufferGeometry(); PUMPKIN.setAttribute('position', new THREE.BufferAttribute(pos, 3)); PUMPKIN.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); PUMPKIN.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  return PUMPKIN;
}

// ---------------------------------------------------------------- Aufbauen
export function buildCozy1(L, prep, ctx) {
  const { group, H } = ctx, C = prep.C, v = L.variant, tmp = V();
  WIN.value = C.win;
  // Licht im Haus, vor dem man steht (ein einziges Licht wandert mit)
  const inner = new THREE.PointLight(C.inner[0], 0, 9, 1.5); group.add(inner);
  // Rauch aus den Schornsteinen
  const SM = 11, ch = prep.chimneys, smoke = ch.length ? softPoints(ch.length * SM, C.smoke[0], 2.4) : null;
  if (smoke) { smoke.renderOrder = 2; group.add(smoke); }
  // Wäscheleinen: zwei Pfosten, Leine, bunte Tücher, die im Wind schaukeln
  const cloths = [];
  if (prep.lines.length && hatMH('Leine')) waescheleinen(group, prep.lines, H);
  else if (prep.lines.length) {
    const post = new THREE.CylinderGeometry(0.06, 0.08, 2.25, 6).translate(0, 1.12, 0), postMat = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
    const cols = [0xf4efe4, 0xa8c8e8, 0xe8a0a0, 0xf0d890, 0xb8dca0, 0xf4efe4, 0xd8b8e8];
    for (const ln of prep.lines) {
      const ya = H(ln.ax, ln.az), yb = H(ln.bx, ln.bz);
      for (const [x, y, z] of [[ln.ax, ya, ln.az], [ln.bx, yb, ln.bz]]) { const m = new THREE.Mesh(post, postMat); m.position.set(x, y - 0.05, z); group.add(m); }
      const a = V(ln.ax, ya + 2.05, ln.az), b = V(ln.bx, yb + 2.05, ln.bz), len = a.distanceTo(b);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 4).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd8ccb0 }));
      rope.position.copy(a).add(b).multiplyScalar(0.5); rope.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); group.add(rope);
      const n = 4 + Math.abs(Math.floor(ln.ax * 7 + ln.az * 3)) % 2;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.7) / (n + 0.4), w = 0.45 + ((i * 37) % 5) * 0.08, hgt = 0.55 + ((i * 53) % 4) * 0.12;
        const pv = new THREE.Group(); pv.position.lerpVectors(a, b, t); pv.position.y -= Math.sin(t * Math.PI) * 0.12; pv.rotation.y = rope.rotation.y;
        const cl = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt).translate(0, -hgt / 2, 0), new THREE.MeshLambertMaterial({ color: cols[(i + Math.floor(Math.abs(ln.ax))) % cols.length], side: THREE.DoubleSide }));
        pv.add(cl); group.add(pv); cloths.push({ pv, ph: i * 1.3 + ln.ax });
        // Wäscheklammern
        for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.07, 0.03), postMat); k.position.set(sx, 0.01, 0); pv.add(k); }
      }
    }
  }
  if (prep.pumpkins?.length && hatMH('Kuerbis_1')) kuerbisfeld(group, prep.pumpkins, H);
  else if (prep.pumpkins?.length) {
    const im = new THREE.InstancedMesh(pumpkinGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), prep.pumpkins.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    prep.pumpkins.forEach((p, i) => { q.setFromAxisAngle(V(0, 1, 0), p.rot); im.setMatrixAt(i, m.compose(V(p.x, H(p.x, p.z) - 0.04, p.z), q, V(p.s, p.s * (0.9 + (i % 3) * 0.08), p.s))); });
    im.computeBoundingSphere(); group.add(im);
  }
  // Lichthof vor jedem Fenster (ohne Bloom in VR wichtig, damit die Fenster wirklich leuchten)
  if (C.win > 0.5 && prep.windows.length) {
    const pos = []; for (const w of prep.windows) pos.push(w.x + w.nx * 0.18, w.y, w.z + w.nz * 0.18);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffa850, size: 1.9, map: GLOW, transparent: true, opacity: Math.min(0.75, C.win * 0.45), blending: THREE.AdditiveBlending, depthWrite: false })));
  }
  // Schmetterlinge am Tag: ein Vorrat, der sich die Blumen in der Nähe des Spielers sucht (ein Zeichenaufruf)
  let falter = null, falterHD = null; const FN = MH.leicht ? 14 : 22, fl = [], FARBEN = [0xfff6e0, 0xffe066, 0xffa040, 0x9ccaff, 0xf6b0d8, 0xffffff];
  if (C.falter && L.flowers.length && hatMH('Falter')) { falterHD = schwarm('MH_Falter', FN, { farben: FARBEN, grob: MH.leicht ? 1 : 0 }); group.add(falterHD.gruppe); for (let i = 0; i < FN; i++) fl.push({ home: null, ph: i * 1.7, sp: 0.7 + (i % 5) * 0.12 }); }
  else if (C.falter && L.flowers.length) {
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0, 0, -0.06, 0.11, 0.0, 0.07, 0, 0, -0.06, 0.11, 0.0, 0.07, 0.09, 0, -0.05], 3)); wing.computeVertexNormals();
    falter = new THREE.InstancedMesh(wing, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), FN * 2); falter.frustumCulled = false; falter.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.Color();
    for (let i = 0; i < FN; i++) { col.set(FARBEN[i % FARBEN.length]); falter.setColorAt(i * 2, col); falter.setColorAt(i * 2 + 1, col); fl.push({ home: null, ph: i * 1.7, sp: 0.7 + (i % 5) * 0.12 }); }
    group.add(falter);
  }
  const fB = new THREE.Matrix4(), fR = new THREE.Matrix4(), fW = new THREE.Matrix4(), fFlip = new THREE.Matrix4().makeScale(-1, 1, 1), fQ = new THREE.Quaternion(), fS = V(1, 1, 1), fP = V();
  let homeT = 0;
  return {
    update(dt, t, camPos, wind = 1) {
      // Hauslicht: im nächsten Haus, sanft ein- und ausgeblendet
      let best = null, bd = 1e9; for (const h of prep.houses) { const d = Math.hypot(h.x - camPos.x, h.z - camPos.z) - h.r; if (d < bd) { bd = d; best = h; } }
      if (best && bd < 8) { inner.position.set(best.x, best.y + 2.3, best.z); inner.intensity = C.inner[1] * Math.min(1, (8 - bd) / 4) * (0.94 + Math.sin(t * 9 + best.x) * 0.04 + Math.sin(t * 5.3) * 0.03); } else inner.intensity = 0;
      if (smoke) {
        const P = smoke.geometry.attributes.position, A = smoke.geometry.attributes.al, S = smoke.geometry.attributes.ps;
        for (let c = 0; c < ch.length; c++) { const o = ch[c], far = Math.hypot(o.x - camPos.x, o.z - camPos.z) > 160;
          for (let i = 0; i < SM; i++) { const j = c * SM + i, k = (t * 0.07 * (0.9 + (c % 3) * 0.08) + i / SM) % 1;
            P.setXYZ(j, o.x + Math.sin(k * 4 + i + c) * k * 0.9 + k * k * 3.2 * wind, o.y + 0.2 + k * 7.5, o.z + Math.cos(k * 3 + i * 2) * k * 0.7 + k * k * 1.4 * wind);
            A.setX(j, far ? 0 : C.smoke[1] * Math.min(1, k * 7) * (1 - k) * (1 - k * 0.3)); S.setX(j, 0.5 + k * 2.2); } }
        P.needsUpdate = A.needsUpdate = S.needsUpdate = true;
      }
      for (const c of cloths) { c.pv.rotation.x = Math.sin(t * 1.6 + c.ph) * 0.14 * wind + Math.sin(t * 3.7 + c.ph * 2) * 0.04 * wind - 0.05; c.pv.rotation.z = Math.sin(t * 1.1 + c.ph) * 0.03; }
      if (falter || falterHD) {
        homeT -= dt;
        if (homeT <= 0) { homeT = 1.5; const near = []; for (const f of L.flowers) { const d = (f.x - camPos.x) ** 2 + (f.z - camPos.z) ** 2; if (d < 26 * 26 && d > 2.5 * 2.5) near.push(f); }
          for (const b of fl) if (!b.home || (b.home.x - camPos.x) ** 2 + (b.home.z - camPos.z) ** 2 > 30 * 30) b.home = near.length ? near[Math.floor(Math.random() * near.length)] : null; }
        for (let i = 0; i < FN; i++) { const b = fl[i]; if (!b.home) { if (falterHD) { falterHD.weg(i); continue; } falter.setMatrixAt(i * 2, fW.makeScale(0, 0, 0)); falter.setMatrixAt(i * 2 + 1, fW); continue; }
          const a = t * b.sp + b.ph, x = b.home.x + Math.sin(a) * 1.3 + Math.sin(a * 2.3) * 0.5, z = b.home.z + Math.cos(a * 0.8) * 1.2, y = H(x, z) + 0.75 + Math.sin(a * 3.1) * 0.35 + Math.sin(t * 7 + b.ph) * 0.05;
          const dx = Math.cos(a) * 1.3 + Math.cos(a * 2.3) * 1.15, dz = -Math.sin(a * 0.8) * 0.96, fla = Math.sin(t * 22 + b.ph * 5) * 1.1;
          fQ.setFromAxisAngle(tmp.set(0, 1, 0), Math.atan2(dx, dz)); fB.compose(fP.set(x, y, z), fQ, fS);
          if (falterHD) { falterHD.setze(i, fB, fla); continue; }
          falter.setMatrixAt(i * 2, fW.multiplyMatrices(fB, fR.makeRotationZ(fla)));
          falter.setMatrixAt(i * 2 + 1, fW.multiplyMatrices(fB, fR.makeRotationZ(-fla)).multiply(fFlip)); }
        if (falterHD) falterHD.fertig(); else falter.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
