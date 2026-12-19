// Hub: das Magierschloss. Runde Bibliothek mit Globus, östlich der Zauberladen, westlich das eigene Zimmer.
import * as THREE from 'three';
import { lib, StaticBatch, instantiate } from './assets.js';
import { Colliders } from './collide.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { LEVELS, LOOKS } from './progress.js';
import { makeWizard } from './wizard.js';
import { MageFigure } from './mages.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mtx = (x, y, z, rot = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), typeof s === 'number' ? V(s, s, s) : s);

export const RL = 9.5, HL = 8.2;            // Radius und Wandhöhe der Bibliothek
const DOOR = 1.6, DOORH = 3.85;             // halbe Breite und Höhe der Durchgänge
const SHOP = { x0: 9.2, x1: 18.6, z0: -4.2, z1: 4.2, h: 4.6 };
const ROOM = { x0: -18.2, x1: -9.2, z0: -4.2, z1: 4.2, h: 4.3 };

// ================================================================ Layout: Kollision, Startpunkt, Stationen
export function makeHubLayout() {
  const col = new Colliders(4, 40);
  const rc = RL - 0.78, da = Math.asin(DOOR / rc);
  // Rundwand (Vorderkante der Regale), Durchgänge nach Osten (Winkel 0) und Westen (Winkel π)
  const arc = (a0, a1) => { const n = 14; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; col.addSeg(Math.cos(a) * rc, Math.sin(a) * rc, Math.cos(b) * rc, Math.sin(b) * rc, 0.2); } };
  arc(da, Math.PI - da); arc(Math.PI + da, Math.PI * 2 - da);
  for (const [R, s] of [[SHOP, 1], [ROOM, -1]]) {
    const xi = s > 0 ? R.x0 : R.x1, xo = s > 0 ? R.x1 : R.x0, xc = s * Math.cos(da) * rc;
    for (const z of [-DOOR, DOOR]) { col.addSeg(xc, z, xi, z, 0.2); col.addSeg(xi, z, xi, z < 0 ? R.z0 : R.z1, 0.2); }
    col.addSeg(xi, R.z0, xo, R.z0, 0.2); col.addSeg(xo, R.z0, xo, R.z1, 0.2); col.addSeg(xo, R.z1, xi, R.z1, 0.2);
  }
  col.addCircle(0, 0, 1.55, 'globus');
  const tables = [[-4.7, -3.6, 0.5], [4.7, -3.6, -0.5], [-4.9, 3.5, -0.45], [4.9, 3.5, 0.45]];
  for (const [x, z] of tables) col.addCircle(x, z, 1.25);
  col.addSeg(15.5, -1.9, 15.5, 2.3, 0.55, 'theke');           // Ladentheke
  col.addCircle(-17.3, 0, 0.75);                              // Podest vor dem Spiegel
  col.addCircle(14.9, 3.2, 0.7);                              // Puppe im Skin-Laden
  col.addSeg(-10.3, 1.9, -10.3, 4.0, 1.0);                    // Bett
  col.addCircle(-12.0, -3.5, 0.7); col.addCircle(-16.4, -3.6, 0.45); col.addCircle(-12.5, 3.5, 0.4);
  return {
    name: 'Das Magierschloss', R: 40, col, heightAt: () => 0, tables,
    start: { x: 0, z: 6.4, yaw: 0 },
    // Tafeln: Mitte, Drehung um die Hochachse (Vorderseite zeigt zum Betrachter), Breite in Metern
    stations: {
      globus: { x: 2.55, y: 1.5, z: 1.75, ry: -0.56, w: 1.5 },
      laden: { x: 12.6, y: 1.78, z: SHOP.z0 + 0.14, ry: 0, w: 2.3 },
      spiegel: { x: ROOM.x0 + 0.14, y: 1.72, z: 2.45, ry: Math.PI / 2, w: 2.0 },
      stab: { x: -14.4, y: 1.72, z: ROOM.z0 + 0.14, ry: 0, w: 2.0 },
      pult: { x: -14.7, y: 1.72, z: ROOM.z1 - 0.14, ry: Math.PI, w: 2.0 },
      trophaeen: { x: ROOM.x1 - 0.2, y: 1.72, z: -2.95, ry: -Math.PI / 2, w: 2.0 },
      skins: { x: 12.3, y: 1.78, z: SHOP.z1 - 0.14, ry: Math.PI, w: 2.3 },
    },
  };
}

// ================================================================ Bauteile
function findMat(name, fallback) {
  for (const e of Object.values(lib)) for (const p of e.parts) if (p.mat.name === name) { const m = p.mat.clone(); m.side = THREE.DoubleSide; return m; }
  return new THREE.MeshLambertMaterial({ color: fallback, side: THREE.DoubleSide });
}
function geoFrom(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// Gebogene Wand (Innenseite eines Zylinders) zwischen zwei Winkeln
function arcWall(r, a0, a1, y0, y1, tile) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / 0.9)), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a); for (const y of [y0, y1]) { pos.push(c * r, y, s * r); nor.push(-c, 0, -s); uv.push(a * r / tile, -y / tile); } }
  for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  return geoFrom(pos, nor, uv, idx);
}
// Gerade Wand von A nach B; die Normale zeigt nach links der Laufrichtung
function flatWall(ax, az, bx, bz, y0, y1, tile) {
  const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
  return geoFrom([ax, y0, az, bx, y0, bz, ax, y1, az, bx, y1, bz], [nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], [0, -y0 / tile, l / tile, -y0 / tile, 0, -y1 / tile, l / tile, -y1 / tile], [0, 1, 2, 1, 3, 2]);
}
function flatRect(x0, z0, x1, z1, y, tile, up = 1) {
  return geoFrom([x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1], [0, up, 0, 0, up, 0, 0, up, 0, 0, up, 0], [x0 / tile, z0 / tile, x1 / tile, z0 / tile, x0 / tile, z1 / tile, x1 / tile, z1 / tile], [0, 2, 1, 1, 2, 3]);
}
// Dielenboden: Streifen aus dem hellen oder dunklen Holz der Trim-Textur (v0..v1), Maserung längs x
function planks(x0, z0, x1, z1, y, r, v0 = 0.03, v1 = 0.27, w = 0.28, up = 1) {
  const pos = [], nor = [], uv = [], idx = []; let k = 0;
  const col = [];
  for (let z = z0; z < z1 - 1e-3; z += w) { const zb = Math.min(z1, z + w), u0 = r() * 3, c = 0.72 + r() * 0.28; pos.push(x0, y, z, x1, y, z, x0, y, zb, x1, y, zb); for (let i = 0; i < 4; i++) { nor.push(0, up, 0); col.push(c, c, c * 0.97); } uv.push(u0, v0, u0 + (x1 - x0) / 2.2, v0, u0, v1, u0 + (x1 - x0) / 2.2, v1); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); k += 4; }
  const g = geoFrom(pos, nor, uv, idx); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---- Gemalte Texturen
function carpetRound() {
  return canvasTex(512, 512, (g, W) => {
    const c = W / 2; g.clearRect(0, 0, W, W);
    const ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); };
    ring(254, '#3a1420'); ring(244, '#c9a227'); ring(236, '#6a1c2a'); ring(190, '#c9a227'); ring(184, '#4a1626'); ring(120, '#c9a227'); ring(115, '#5a1a2c');
    g.strokeStyle = '#d8b040'; g.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 122, c + Math.sin(a) * 122); g.lineTo(c + Math.cos(a + 0.1) * 182, c + Math.sin(a + 0.1) * 182); g.stroke(); g.beginPath(); g.arc(c + Math.cos(a + 0.2) * 212, c + Math.sin(a + 0.2) * 212, 9, 0, 7); g.stroke(); }
  });
}
function carpetRect(a, b) {
  return canvasTex(256, 512, (g, W, H) => {
    g.fillStyle = a; g.fillRect(0, 0, W, H); g.strokeStyle = b; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28); g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
    for (let i = 0; i < 5; i++) { const y = 90 + i * 83; g.beginPath(); g.moveTo(W / 2, y - 30); g.lineTo(W / 2 + 40, y); g.lineTo(W / 2, y + 30); g.lineTo(W / 2 - 40, y); g.closePath(); g.stroke(); }
  });
}
function domeSky(r) {
  return canvasTex(1024, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0c1238'); gr.addColorStop(0.6, '#1c2466'); gr.addColorStop(1, '#3a2a6a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * H * 0.95, s = r() * r() * 2.4 + 0.5; g.fillStyle = `rgba(255,${230 + Math.floor(r() * 25)},${190 + Math.floor(r() * 60)},${0.45 + r() * 0.55})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(230,200,120,0.5)'; g.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) { let x = r() * W, y = 40 + r() * (H * 0.7); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 110; y += (r() - 0.5) * 70; g.lineTo(x, y); g.fillStyle = '#fff2c8'; g.fillRect(x - 2.5, y - 2.5, 5, 5); } g.stroke(); }
    g.strokeStyle = 'rgba(200,160,80,0.9)'; g.lineWidth = 7; for (let i = 0; i < 8; i++) { const x = i / 8 * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    g.fillStyle = '#7a5a2a'; g.fillRect(0, H - 14, W, 14);
  });
}
function stainedWindow() {
  return canvasTex(256, 640, (g, W, H) => {
    g.fillStyle = '#1c1410'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.moveTo(14, H - 14); g.lineTo(14, 190); g.quadraticCurveTo(14, 40, W / 2, 14); g.quadraticCurveTo(W - 14, 40, W - 14, 190); g.lineTo(W - 14, H - 14); g.closePath(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(0.5, '#9ad0ff'); gr.addColorStop(1, '#6a8ae0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const cols = ['#ffd870', '#8ad0ff', '#c8a0ff', '#ff9a7a', '#9af0c0'];
    for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[(x * 3 + y * 2) % 5]; g.globalAlpha = 0.55; g.beginPath(); const cx = 32 + x * 64, cy = 60 + y * 68; g.moveTo(cx, cy - 34); g.lineTo(cx + 32, cy); g.lineTo(cx, cy + 34); g.lineTo(cx - 32, cy); g.closePath(); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = '#2a1e16'; g.lineWidth = 4; for (let x = 0; x <= 4; x++) { g.beginPath(); g.moveTo(x * 64, 0); g.lineTo(x * 64, H); g.stroke(); } for (let y = 0; y < 10; y++) { g.beginPath(); g.moveTo(0, 26 + y * 68); g.lineTo(W, 26 + y * 68); g.stroke(); }
    g.fillStyle = 'rgba(255,240,180,0.9)'; g.beginPath(); g.arc(W / 2, 150, 46, 0, 7); g.fill(); g.strokeStyle = '#2a1e16'; g.stroke();
    g.restore();
  });
}
function sign(text) {
  return canvasTex(512, 128, (g, W, H) => {
    g.fillStyle = '#2a1c12'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c9a227'; g.lineWidth = 8; g.strokeRect(8, 8, W - 16, H - 16);
    g.font = '700 58px "Cinzel", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe2a0'; g.fillText(text, W / 2, H / 2 + 4);
  });
}
// Weltkarte für den Globus: Kontinente aus Rauschen
function globeMap(seed) {
  const r = makeRng(seed);
  const P = Array.from({ length: 5 }, () => [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28]);
  const noise = (lon, lat) => { let v = 0, a = 1, f = 1.3; for (let o = 0; o < 5; o++) { v += a * (Math.sin(lon * Math.round(f) + P[o][0] + Math.sin(lat * f * 1.7 + P[o][1]) * 1.4) * Math.cos(lat * f * 2.1 + P[o][2]) + Math.sin(lon * Math.round(f * 1.6) - lat * f + P[o][3]) * 0.6); a *= 0.55; f *= 1.9; } return v; };
  return canvasTex(1024, 512, (g, W, H) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const lon = x / W * Math.PI * 2, lat = (0.5 - y / H) * Math.PI, n = noise(lon, lat) - Math.abs(lat) * 0.25, i = (y * W + x) * 4;
      let R, G, B;
      if (n > 0.22) { const k = Math.min(1, (n - 0.22) * 1.4); R = 96 + k * 80; G = 150 - k * 30 + (Math.abs(lat) > 1.05 ? 60 : 0); B = 70 + k * 20 + (Math.abs(lat) > 1.05 ? 130 : 0); if (Math.abs(lat) > 1.05) R += 90; }
      else if (n > 0.14) { R = 222; G = 204; B = 150; }
      else { const k = Math.max(0, Math.min(1, (n + 1.2) / 1.4)); R = 20 + k * 40; G = 60 + k * 80; B = 110 + k * 80; }
      d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.strokeStyle = 'rgba(255,235,180,0.28)'; g.lineWidth = 1.5;
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i / 12 * W, 0); g.lineTo(i / 12 * W, H); g.stroke(); }
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i / 6 * H); g.lineTo(W, i / 6 * H); g.stroke(); }
  });
}

// ================================================================ Aufbau
export function buildHub(L, scene) {
  const r = makeRng(4242);
  const group = new THREE.Group(); group.name = 'hub'; scene.add(group);
  const brick = findMat('MI_Brick', 0x8a8478), stone = findMat('MI_UnevenBrick', 0x7a766c), plaster = findMat('MI_Plaster', 0xd8c8a0), wood = findMat('MI_WoodTrim', 0x6a4a2a);
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x3a2618, side: THREE.DoubleSide });
  const floorWood = wood.clone(); floorWood.vertexColors = true;
  const bookMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const gold = new THREE.MeshLambertMaterial({ color: 0xc9a227, emissive: 0x3a2a08 });
  const fixed = new StaticBatch();
  const I = new THREE.Matrix4();
  const put = (name, x, y, z, rot = 0, s = 1) => fixed.add(name, mtx(x, y, z, rot, s));
  const da = Math.asin(DOOR / RL);

  // ---------------- Bibliothek: Boden, Wände, Empore, Kuppel
  { const g = new THREE.CircleGeometry(RL + 0.3, 40).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8); fixed.addGeo(g, stone, I); }
  fixed.addGeo(arcWall(RL, da, Math.PI - da, 0, DOORH, 2.4), brick, I);
  fixed.addGeo(arcWall(RL, Math.PI + da, Math.PI * 2 - da, 0, DOORH, 2.4), brick, I);
  fixed.addGeo(arcWall(RL, 0, Math.PI * 2, DOORH, HL, 2.4), brick, I);
  // Empore mit Geländer
  const GY = 4.15, GR = RL - 1.25;
  fixed.addGeo(new THREE.RingGeometry(GR, RL, 48).rotateX(Math.PI / 2), darkWood, mtx(0, GY - 0.12, 0));
  fixed.addGeo(new THREE.RingGeometry(GR, RL, 48).rotateX(-Math.PI / 2), darkWood, mtx(0, GY, 0));
  fixed.addGeo(new THREE.CylinderGeometry(GR, GR, 0.14, 48, 1, true), darkWood, mtx(0, GY - 0.06, 0));
  fixed.addGeo(new THREE.TorusGeometry(GR + 0.02, 0.045, 5, 64).rotateX(Math.PI / 2), gold, mtx(0, GY + 0.95, 0));
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; fixed.addGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 5), darkWood, mtx(Math.cos(a) * (GR + 0.02), GY + 0.475, Math.sin(a) * (GR + 0.02))); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; fixed.addGeo(new THREE.BoxGeometry(0.22, 0.3, 1.5), darkWood, mtx(Math.cos(a) * (RL - 0.7), GY - 0.3, Math.sin(a) * (RL - 0.7), -a + Math.PI / 2)); }
  // Kuppel mit Sternenhimmel
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RL, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: domeSky(r), side: THREE.BackSide, fog: false }));
  dome.scale.y = 0.62; dome.position.y = HL; group.add(dome);
  fixed.addGeo(new THREE.TorusGeometry(RL - 0.05, 0.16, 6, 48).rotateX(Math.PI / 2), gold, mtx(0, HL, 0));

  // ---------------- Regale (unten und auf der Empore), Säulen, Bögen
  // Bücher: farbige Quader auf den vier Regalböden. Unten mit Seiten und Deckel, oben auf der Empore nur die Rücken.
  const BOOKC = [0x7a2a2a, 0x2a4a7a, 0x2f6a3a, 0x6a4a2a, 0x4a2a6a, 0x8a6a2a, 0x2a5a6a, 0x5a2a3a, 0x3a3a4a, 0x8a3a1a, 0xb8a888].map(c => new THREE.Color(c));
  function books(m, full) {
    const pos = [], nor = [], col = [], idx = []; let k = 0;
    const quad = (a, b, c, d, n, cc) => { pos.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { nor.push(...n); col.push(cc.r, cc.g, cc.b); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; };
    for (const sy of [0.775, 1.155, 1.535, 1.925]) {
      let x = -0.575;
      while (x < 0.55) {
        if (r() < 0.07) { x += 0.05 + r() * 0.12; continue; }
        const w = Math.min(0.575 - x, 0.035 + r() * 0.045), h = 0.2 + r() * 0.13, z1 = 0.1 + r() * 0.045, z0 = -0.08, c = BOOKC[Math.floor(r() * BOOKC.length)].clone().multiplyScalar(0.8 + r() * 0.4);
        const x1 = x + w, y1 = sy + h;
        quad([x, sy, z1], [x1, sy, z1], [x1, y1, z1], [x, y1, z1], [0, 0, 1], c);
        if (full) { const d = c.clone().multiplyScalar(0.7); quad([x, y1, z1], [x1, y1, z1], [x1, y1, z0], [x, y1, z0], [0, 1, 0], new THREE.Color(0xd8ccb0)); quad([x, sy, z0], [x, sy, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0], d); quad([x1, sy, z1], [x1, sy, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], d); }
        x = x1 + 0.004;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    fixed.addGeo(g, bookMat, m);
  }
  const shelf = (x, y, z, rot, full) => { const m = mtx(x, y, z, rot); fixed.add('Bookcase_2_hub', m); books(m, full); };
  const step = 1.52 / (RL - 0.3), skip = (a, c, w) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < w;
  for (let i = 0; i < Math.floor(Math.PI * 2 / step); i++) {
    const a = (i + 0.5) * step, x = Math.cos(a) * (RL - 0.3), z = Math.sin(a) * (RL - 0.3), rot = -a - Math.PI / 2;
    if (!(skip(a, 0, 0.3) || skip(a, Math.PI, 0.3) || skip(a, Math.PI / 2, 0.24) || skip(a, -Math.PI / 2, 0.26))) shelf(x, 0, z, rot, true);
    if (!skip(a, -Math.PI / 2, 0.2)) shelf(x, GY, z, rot, false);
  }
  for (const c of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) for (const s of [-1, 1]) { const a = c + s * 0.215; put('ColumnRound', Math.cos(a) * (RL - 0.62), 0, Math.sin(a) * (RL - 0.62), 0, V(0.8, 1.03, 0.8)); }
  put('ArchGothic', RL - 0.12, 0, 0, -Math.PI / 2, V(1.04, 1.04, 1)); put('ArchGothic', -RL + 0.12, 0, 0, Math.PI / 2, V(1.04, 1.04, 1));
  // Südportal (verschlossen) und Nordfenster
  put('DoorsGothicArch', 0, 0, RL - 0.2, Math.PI, 1.12); put('ArchGothic', 0, 0, RL - 0.05, Math.PI, V(1.0, 1.04, 1));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 5.6), new THREE.MeshBasicMaterial({ map: stainedWindow(), fog: false })); win.position.set(0, 3.9, -RL + 0.06); group.add(win);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 9), new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  shaft.position.set(0, 3.3, -RL + 3.6); shaft.rotation.x = -1.02; group.add(shaft);
  put('MD_CandelabrumTall', -1.9, 0, -RL + 1.1); put('MD_CandelabrumTall', 1.9, 0, -RL + 1.1);
  put('TableLarge', 0, 0, -RL + 1.25, 0, 0.8); put('MD_BookOpen', 0, 0.66, -RL + 1.25, Math.PI / 2, 0.42); put('BookStack_2', -0.8, 0.66, -RL + 1.2, 0.4); put('Chalice', 0.85, 0.66, -RL + 1.2);
  // Schilder über den Durchgängen
  for (const [text, x, ry] of [['Zauberladen', RL - 1.33, -Math.PI / 2], ['Dein Zimmer', -RL + 1.33, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: sign(text), fog: false })); m.position.set(x, 4.66, 0); m.rotation.y = ry; group.add(m); }
  // Teppich
  const carpet = new THREE.Mesh(new THREE.CircleGeometry(4.3, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: carpetRound() })); carpet.position.y = 0.012; group.add(carpet);
  // Lesetische
  for (const [x, z, rot] of L.tables) {
    put('TableLarge', x, 0, z, rot);
    const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    for (const [lx, lz, ry] of [[-0.7, 0.85, Math.PI], [0.6, 0.85, Math.PI], [0.1, -0.85, 0]]) { const [px, pz] = at(lx, lz); put('Chair_1', px, 0, pz, rot + ry + (r() - 0.5) * 0.5); }
    { const [px, pz] = at(-0.8, 0); put('BookStack_1', px, 0.81, pz, r() * 6); } { const [px, pz] = at(0.9, 0.1); put('CandleStickTriple_hub', px, 0.81, pz, rot); }
    { const [px, pz] = at(0.1, 0); put(r() < 0.5 ? 'MD_BookOpen' : 'BookGroupSmall_1', px, 0.81, pz, rot + 1.4, r() < 0.5 ? 0.34 : 1); } { const [px, pz] = at(-0.3, -0.25); put('Scroll_1', px, 0.81, pz, r() * 6); }
  }
  // Kronleuchter
  const chand = [[0, HL + 3.6, 0, 2.6], [5.6, 7.4, 0, 1.25], [-5.6, 7.4, 0, 1.25], [0, 7.4, 5.6, 1.25], [0, 7.4, -5.6, 1.25]];
  const flames = [];
  for (const [x, y, z, s] of chand) { put('Chandelier_hub', x, y, z, r() * 6, s); fixed.addGeo(new THREE.CylinderGeometry(0.02, 0.02, 4, 4), darkWood, mtx(x, y + 2, z)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; flames.push(x + Math.cos(a) * 0.55 * s, y - 1.0 * s, z + Math.sin(a) * 0.55 * s); } }

  // ---------------- Flügel: Laden und Zimmer
  for (const [R, s] of [[SHOP, 1], [ROOM, -1]]) {
    const xi = s > 0 ? R.x0 : R.x1, xo = s > 0 ? R.x1 : R.x0, xr = s * RL * Math.cos(da);
    const [xa, xb] = [Math.min(xi, xo), Math.max(xi, xo)];
    fixed.addGeo(planks(xa, R.z0, xb, R.z1, 0.0, r), floorWood, I);
    fixed.addGeo(planks(xa, R.z0, xb, R.z1, R.h, r, 0.36, 0.56, 0.4, -1), floorWood, I);
    fixed.addGeo(planks(Math.min(xr, xi) - 0.3, -DOOR, Math.max(xr, xi) + 0.3, DOOR, 0.004, r), floorWood, I);
    for (const [ax, az, bx, bz] of [[xi, R.z0, xo, R.z0], [xo, R.z0, xo, R.z1], [xo, R.z1, xi, R.z1], [xi, R.z1, xi, DOOR], [xi, -DOOR, xi, R.z0]]) {
      fixed.addGeo(flatWall(ax, az, bx, bz, 1.15, R.h, 3), plaster, I); fixed.addGeo(flatWall(ax, az, bx, bz, 0, 1.15, 2.4), brick, I);
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 2.4)), ang = Math.atan2(-(bz - az), bx - ax);
      for (let i = 0; i <= n; i++) fixed.addGeo(new THREE.BoxGeometry(0.2, R.h, 0.2), darkWood, mtx(ax + (bx - ax) * i / n, R.h / 2, az + (bz - az) * i / n));
      fixed.addGeo(new THREE.BoxGeometry(l, 0.16, 0.12), darkWood, mtx((ax + bx) / 2, 1.15, (az + bz) / 2, ang));
    }
    fixed.addGeo(flatWall(xi, -DOOR, xi, DOOR, DOORH - 0.3, R.h, 3), plaster, I);
    for (const z of [-DOOR, DOOR]) fixed.addGeo(flatWall(xr, z, xi, z, 0, DOORH, 2.4), brick, I);   // Laibung des Durchgangs
    fixed.addGeo(flatRect(Math.min(xr, xi), -DOOR, Math.max(xr, xi), DOOR, DOORH, 2.4, -1), brick, I);
    for (let x = xa + 1.6; x < xb; x += 2.3) fixed.addGeo(new THREE.BoxGeometry(0.22, 0.26, R.z1 - R.z0), darkWood, mtx(x, R.h - 0.13, 0));
  }
  // Laden
  const sx = SHOP.x1;
  put('Workbench', 15.5, 0, -0.8, Math.PI / 2); put('Workbench', 15.5, 0, 1.25, Math.PI / 2);
  put('ShelfSmallBottles', 15.45, 0.9, -1.3, -Math.PI / 2); put('Scroll_1', 15.4, 0.9, 0.1, 0.5); put('Scroll_2', 15.6, 0.9, 0.45, 2); put('Potion_1', 15.3, 0.9, 1.0); put('Potion_2', 15.55, 0.9, 1.3); put('Potion_4', 15.35, 0.9, 1.7); put('CoinPile', 15.6, 0.9, -0.35); put('Chalice', 15.4, 0.9, 2.05); put('BookStack_1', 15.6, 0.9, 1.75, 1);
  for (const z of [-2.8, -0.9, 1.0, 2.9]) { put('ShelfArch', sx - 0.1, 2.05, z, -Math.PI / 2, 1.15); put('SmallBottles_1', sx - 0.32, 2.2, z - 0.3, -Math.PI / 2, 1.6); put('SmallBottles_1', sx - 0.32, 2.2, z + 0.25, -Math.PI / 2, 1.6); put('BookGroupSmall_2', sx - 0.3, 1.55, z, -Math.PI / 2); }
  shelf(sx - 0.3, 0, -3.3, -Math.PI / 2, true); shelf(sx - 0.3, 0, 3.3, -Math.PI / 2, true);
  put('Cauldron', 10.1, 0, 3.3, 0, 0.8); put('Barrel', 10.2, 0, -3.5); put('Barrel', 11.0, 0, -3.6); put('CrateWooden', 17.6, 0, -1.6, 0.3); put('CandleStickStand', 17.9, 0, 0.2); put('D_Pedestal2', 14.9, -0.52, 3.2, 0, V(0.62, 0.3, 0.62));
  shelf(16.7, 0, SHOP.z1 - 0.3, Math.PI, true); put('Banner_2', 17.0, 3.4, SHOP.z0 + 0.12, 0);
  put('D_Chair', 17.4, 0, 1.6, -Math.PI / 2 - 0.4); put('Chandelier_hub', 13.2, SHOP.h + 0.1, 0.4, 0, 1.2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; flames.push(13.2 + Math.cos(a) * 0.66, SHOP.h - 1.1, 0.4 + Math.sin(a) * 0.66); }
  const shopCarpet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: carpetRect('#2a3a5a', '#c9a227') })); shopCarpet.position.set(12.6, 0.012, 0.1); group.add(shopCarpet);
  const brew = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x6aff8a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); brew.scale.setScalar(1.1); brew.position.set(10.1, 0.7, 3.3); group.add(brew);
  // Zimmer
  const rx = ROOM.x0;
  put('D_Pedestal2', -17.3, -0.52, 0, 0, V(0.62, 0.3, 0.62));
  put('Cabinet', rx + 0.35, 0, -2.6, Math.PI / 2, V(1.25, 1.9, 1.25)); put('BedTwin1', -10.3, 0, 2.95); put('NightstandShelf', -11.75, 0, 3.85, Math.PI); put('CandleStick', -11.75, 1.21, 3.85);
  put('WeaponStand', -12.0, 0, -3.55); put('Stool', -16.4, 0, -3.6); put('BookStand', -12.5, 0, 3.5, Math.PI); put('CrateWooden', -10.1, 0, -3.6, 0.2); put('Vase_2', -17.6, 0, 3.7);
  put('Banner_2', -16.6, 3.3, ROOM.z0 + 0.12, 0); put('Banner_1', -11.6, 3.2, ROOM.z1 - 0.12, Math.PI); put('Chandelier_hub', -13.7, ROOM.h + 0.1, 0, 0, 1.1); put('BookGroupMedium_2', -11.75, 0.62, 3.85, Math.PI);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; flames.push(-13.7 + Math.cos(a) * 0.6, ROOM.h - 1.02, Math.sin(a) * 0.6); }
  const roomCarpet = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 5.0).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: carpetRect('#5a1a2c', '#c9a227') })); roomCarpet.position.set(-13.7, 0.012, 0); roomCarpet.rotation.y = Math.PI / 2; group.add(roomCarpet);
  // Spiegel: goldener Rahmen mit schimmernder Fläche, davor das eigene Abbild
  const mirror = new THREE.Group(); mirror.position.set(rx + 0.1, 0, 0); mirror.rotation.y = Math.PI / 2; group.add(mirror);
  { const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.08), gold); frame.position.y = 1.5; mirror.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float w = sin(vU.y * 9.0 + t * 0.7) * 0.5 + sin((vU.x + vU.y) * 14.0 - t) * 0.5; vec3 c = mix(vec3(0.16,0.22,0.36), vec3(0.42,0.55,0.75), vU.y * 0.7 + w * 0.08); gl_FragColor = vec4(c, 1.0); }' }));
    glass.position.set(0, 1.5, 0.045); mirror.add(glass); mirror.userData.glass = glass; }

  fixed.build(group);

  // ---------------- Licht
  group.add(new THREE.HemisphereLight(0xffe8c8, 0x3a3048, 1.25));
  const lights = [[0, 6.2, 0, 0xffd9a0, 16, 30], [13.4, 3.3, 0.2, 0xffcf90, 8, 13], [-13.7, 3.0, 0, 0xffcf90, 8, 13]].map(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i, d, 0.9); l.position.set(x, y, z); l.userData.base = i; group.add(l); return l; });
  const sun = new THREE.DirectionalLight(0xfff0d0, 0.9); sun.position.set(0, 9, -12); group.add(sun);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flames, 3));
  const flameGlow = new THREE.Points(fg, new THREE.PointsMaterial({ map: GLOW, color: 0xffc070, size: 0.6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); group.add(flameGlow);

  // ---------------- Globus
  const globe = new THREE.Group(); globe.position.set(0, 0, 0); group.add(globe);
  { const base = instantiate('D_Pedestal2'); base.scale.set(0.72, 0.52, 0.72); globe.add(base); }
  const GYC = 2.62, GRAD = 1.2;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(GRAD, 40, 24), new THREE.MeshLambertMaterial({ map: globeMap(77), emissive: 0x223344, emissiveIntensity: 0.5 }));
  const tilt = new THREE.Group(); tilt.position.y = GYC; tilt.rotation.z = 0.41; globe.add(tilt); tilt.add(ball);
  { const m1 = new THREE.Mesh(new THREE.TorusGeometry(GRAD + 0.09, 0.035, 6, 48), gold); tilt.add(m1);
    const m2 = new THREE.Mesh(new THREE.TorusGeometry(GRAD + 0.16, 0.03, 6, 48).rotateX(Math.PI / 2), gold); m2.position.y = GYC; globe.add(m2);
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, GRAD * 2 + 0.5, 6), gold); tilt.add(ax);
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.5, 6), gold); arm.position.set(s * (GRAD + 0.16), GYC - 0.75, 0); globe.add(arm); } }
  const markers = LEVELS.map(l => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd870, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    const c = Math.cos(l.lat); m.position.set(Math.cos(l.lon) * c, Math.sin(l.lat), -Math.sin(l.lon) * c).multiplyScalar(GRAD + 0.03); m.scale.setScalar(0.3); ball.add(m); return m;
  });
  const globeGlow = new THREE.PointLight(0x9ad0ff, 5, 9, 1.2); globeGlow.position.set(0, GYC, 0); group.add(globeGlow);
  let selLevel = 0, spin = 0, spinTarget = null;

  // ---------------- Figuren: Abbild im Spiegel und Händler
  let wandShow = null;
  const figure = new MageFigure(0.9); figure.root.position.set(-17.3, 0.19, 0); figure.root.rotation.y = Math.PI / 2; group.add(figure.root);
  const doll = new MageFigure(0.9); doll.root.position.set(14.9, 0.19, 3.2); doll.root.rotation.y = Math.PI + 0.5; group.add(doll.root);
  let dollT = 0;
  const merchant = makeWizard(LOOKS.haendler, { hat: 'krempe', robe: 0x3a2a5a, trim: 0xd8b040, hatc: 0x2a1c44 });
  merchant.root.position.set(17.0, 0, 0.2); merchant.root.rotation.y = -Math.PI / 2; group.add(merchant.root);
  const wandSpot = new THREE.Group(); wandSpot.position.set(-16.4, 1.02, -3.6); group.add(wandSpot);
  const wandLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xb48cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.6 })); wandLight.scale.setScalar(0.5); wandSpot.add(wandLight);

  const tmp = V();
  return {
    group, fog: new THREE.Fog(0x1a1420, 30, 90), background: new THREE.Color(0x100c16), stations: L.stations,
    // Abbild im Spiegel neu einkleiden
    // Abbild im Spiegel und Puppe im Skin-Laden: Datei des Skins (assets/mages/...)
    setFigure(file) { figure.set(file); },
    setDoll(file) { doll.set(file); dollT = 0; },
    // Ausgestellter Stab mit Anhänger
    setWand(model, charm, glow) { if (wandShow) wandSpot.remove(wandShow); wandShow = new THREE.Group(); const w = instantiate(model); w.rotation.x = Math.PI / 2; w.scale.setScalar(1.6); wandShow.add(w); if (charm) { charm.scale.setScalar(1.6); charm.position.set(0, -0.06, 0); wandShow.add(charm); } wandSpot.add(wandShow); wandLight.material.color.set(glow); wandLight.position.y = 0.5; },
    setLevel(i) { selLevel = i; const l = LEVELS[i]; spinTarget = -l.lon - Math.PI / 2 + 0.3; },
    update(dt, t, camPos, fx) {
      if (spinTarget != null) { let d = spinTarget - spin; d = Math.atan2(Math.sin(d), Math.cos(d)); spin += d * Math.min(1, dt * 2.2); } else spin += dt * 0.08;
      ball.rotation.y = spin;
      markers.forEach((m, i) => { const on = i === selLevel; m.material.color.set(on ? 0xffe890 : 0x8a7a5a); m.scale.setScalar(on ? 0.42 + Math.sin(t * 4) * 0.07 : 0.22); });
      globeGlow.intensity = 5 + Math.sin(t * 1.3) * 0.8;
      for (const l of lights) l.intensity = l.userData.base * (1 + Math.sin(t * 9 + l.position.x) * 0.025 + Math.sin(t * 23 + l.position.x * 2) * 0.02);
      flameGlow.material.size = 0.6 + Math.sin(t * 11) * 0.04;
      mirror.userData.glass.material.uniforms.t.value = t;
      figure.update(dt); dollT += dt; if (dollT > 5) { dollT = 0; doll.attack(); } doll.update(dt); merchant.update(dt, t, camPos.distanceTo(merchant.root.position) < 8 ? camPos : null);
      if (wandShow) { wandShow.rotation.y = t * 0.8; wandShow.position.y = 0.42 + Math.sin(t * 1.6) * 0.04; }
      brew.material.opacity = 0.5 + Math.sin(t * 3) * 0.15;
      if (fx && Math.random() < dt * 6) { const a = Math.random() * 6.28, rr = GRAD + 0.3 + Math.random() * 0.5; fx.emit(tmp.set(Math.cos(a) * rr, GYC + (Math.random() - 0.5) * 2, Math.sin(a) * rr), 1, 0xbfe0ff, { speed: 0.15, life: 1.6, gravity: -0.15 }); }
      if (fx && Math.random() < dt * 4) fx.emit(tmp.set(10.1 + (Math.random() - 0.5) * 0.4, 0.7, 3.3 + (Math.random() - 0.5) * 0.4), 1, 0x6aff8a, { speed: 0.2, life: 1.4, gravity: -0.5 });
    },
  };
}
