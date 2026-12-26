// Kammern der Pyramiden (Ebene 4), was gezeichnet wird: gewebte Läufer, bemalte Gangdecken und die Sichtprüfung durch das Tor. Die Einrichtung selbst steht in kammern.js.
import * as THREE from 'three';
import { lib } from './assets.js';
import { makeRng } from './rng.js';

// ---------------------------------------------------------------- Läufer: gewebte Bahn 1,7 × 6,4 m mit Lotusborte und Fransen, drei Farben auf einem Bild
const FARBEN = { rot: ['#9c1f1a', '#7a1414', '#1f3f7a'], blau: ['#1f4486', '#16305f', '#9c2a1c'], gruen: ['#1f7a5a', '#145240', '#1f3f86'] };
export function laeufer() {
  if (lib.WH_Laeufer_rot || typeof document === 'undefined') return;
  const B = 256, T = 1024, c = document.createElement('canvas'); c.width = B * 5; c.height = T; const g = c.getContext('2d'), gold = '#d9a53a', hell = '#f0d58a';
  Object.values(FARBEN).forEach(([grund, tief, rand], i) => {
    g.save(); g.translate(i * B, 0); g.beginPath(); g.rect(0, 0, B, T); g.clip(); g.fillStyle = tief; g.fillRect(0, 0, B, T); g.fillStyle = rand; g.fillRect(8, 34, B - 16, T - 68); g.fillStyle = gold; g.fillRect(14, 42, B - 28, T - 84); g.fillStyle = tief; g.fillRect(20, 48, B - 40, T - 96);
    // Borte aus Dreiecken, darin das Feld mit Rauten und Lotusblüten
    for (let y = 52; y < T - 60; y += 24) for (const s of [0, 1]) { const x = s ? B - 22 : 22, d = s ? -16 : 16; g.fillStyle = (y / 24 | 0) % 2 ? gold : hell; g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y + 11); g.lineTo(x, y + 22); g.fill(); }
    g.fillStyle = gold; g.fillRect(42, 66, B - 84, T - 132); g.fillStyle = grund; g.fillRect(47, 71, B - 94, T - 142);
    const M = B / 2; for (let y = 132, k = 0; y < T - 110; y += 95, k++) {
      g.strokeStyle = gold; g.lineWidth = 4; g.beginPath(); g.moveTo(M, y - 44); g.lineTo(M + 62, y); g.lineTo(M, y + 44); g.lineTo(M - 62, y); g.closePath(); g.stroke();
      for (let b = 0; b < 8; b++) { g.save(); g.translate(M, y); g.rotate(b * Math.PI / 4); g.fillStyle = b % 2 ? gold : hell; g.beginPath(); g.ellipse(0, -16, 5, 12, 0, 0, 6.3); g.fill(); g.restore(); } g.fillStyle = rand; g.beginPath(); g.arc(M, y, 7, 0, 6.3); g.fill();
      for (const s of [-1, 1]) { g.fillStyle = tief; g.beginPath(); g.arc(M + s * 62, y + 47, 7, 0, 6.3); g.fill(); }
    }
    // Webstruktur und Alter
    for (let y = 0; y < T; y += 3) { g.fillStyle = y % 6 ? 'rgba(0,0,0,0.10)' : 'rgba(255,240,210,0.05)'; g.fillRect(0, y, B, 1); } for (let x = 0; x < B; x += 4) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x, 0, 1, T); }
    const z = makeRng(91 + i); for (let k = 0; k < 40; k++) { const x = z() * B, y = z() * T, rr = 14 + z() * 50, v = g.createRadialGradient(x, y, 0, x, y, rr); v.addColorStop(0, 'rgba(214,180,120,0.16)'); v.addColorStop(1, 'rgba(214,180,120,0)'); g.fillStyle = v; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    // Fransen: Lücken zwischen den Fäden schneidet der Alphatest aus
    for (const y of [0, T - 26]) for (let x = 0; x < B; x += 8) g.clearRect(x, y, 3, 26);
    g.restore();
  });
  // Decke des Eingangsgangs: nachtblau mit goldenen Sternen, rundum ein Band aus Farbfeldern (Feld 512 × 717 rechts auf dem Bild, für 3 × 4,2 m)
  { const X = B * 3, W = 512, H = 717, z = makeRng(97), stern = (x, y, rr, f) => { g.fillStyle = f; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, d = k % 2 ? rr * 0.34 : rr; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); };
    g.save(); g.translate(X, 0); g.fillStyle = '#c99a4a'; g.fillRect(0, 0, W, H); const F = ['#a02418', '#1d6a50', '#20407e', '#d8c08a'];
    for (let k = 0; k < 24; k++) for (const y of [8, H - 32]) { g.fillStyle = F[k % 4]; g.fillRect(8 + k * 20.7, y, 18, 24); } for (let k = 0; k < 32; k++) for (const x of [8, W - 32]) { g.fillStyle = F[k % 4]; g.fillRect(x, 38 + k * 20.2, 24, 17.5); }
    g.fillStyle = '#e2bb5c'; g.fillRect(38, 38, W - 76, H - 76); g.fillStyle = '#3463c4'; g.fillRect(45, 45, W - 90, H - 90); for (let k = 0; k < 60; k++) { const x = 45 + z() * (W - 90), y = 45 + z() * (H - 90), v = g.createRadialGradient(x, y, 0, x, y, 70); v.addColorStop(0, z() < 0.5 ? 'rgba(84,134,226,0.25)' : 'rgba(20,40,110,0.3)'); v.addColorStop(1, 'rgba(20,40,92,0)'); g.fillStyle = v; g.fillRect(45, 45, W - 90, H - 90); }
    for (let i = 0, y = 74; y < H - 60; y += 47, i++) for (let x = i % 2 ? 98 : 74; x < W - 56; x += 48) stern(x + (z() - 0.5) * 3, y + (z() - 0.5) * 3, 12.5, z() < 0.12 ? '#a8843c' : '#eec565'); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true;
  const mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); mat.name = 'WH_Laeufer'; mat.userData.shared = true;
  Object.keys(FARBEN).forEach((n, i) => {
    const G = new THREE.PlaneGeometry(1.7, 6.4, 1, 8).rotateX(-Math.PI / 2), U = G.attributes.uv; for (let k = 0; k < U.count; k++) U.setX(k, (i + 0.004 + U.getX(k) * 0.992) / 5); G.computeBoundingBox(); G.computeBoundingSphere(); G.userData.shared = true;
    lib['WH_Laeufer_' + n] = { parts: [{ geo: G, mat }], box: G.boundingBox.clone() };
  });
  const D = new THREE.PlaneGeometry(3, 4.2).rotateX(Math.PI / 2), U = D.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, 0.601 + U.getX(k) * 0.398, 1 - 0.7002 * (0.002 + (1 - U.getY(k)) * 0.996)); for (let k = 0; k < 4; k++) D.attributes.normal.setXYZ(k, 0, 0, 1); D.computeBoundingBox(); D.computeBoundingSphere();   // Lichteinfall wie an den Wänden, sonst wäre die Decke fast schwarz
  D.userData.shared = true; lib.WH_Gangdecke = { parts: [{ geo: D, mat }], box: D.boundingBox.clone() };
}

// ---------------------------------------------------------------- Sicht: Die Mauern sind dicht, hinein und hinaus sieht man nur durch das Tor
// draussen: für alles unter freiem Himmel (Kamera in einer Halle) · drinnen: für die Einrichtung der Hallen. Beide wahr, wenn die Zelle nicht zu sehen ist.
export function kammersicht(L) {
  const P = L.pyramids.map(p => ({ x: p.x, y: p.y, z: p.z, c: Math.cos(p.rot), s: Math.sin(p.rot), hi: p.hi, um: p.S / 2, tor: p.door / 2 + 0.25, hoch: p === L.great ? 3.6 : 2.7 * p.sc }));
  let vx = 1e9, vz = 0, vy = 0, hier = null, X = 0, Z = 0;
  const halle = (cx, cy, cz) => { if (cx === vx && cz === vz && cy === vy) return hier; vx = cx; vy = cy; vz = cz; hier = null;
    for (const p of P) { const dx = cx - p.x, dz = cz - p.z; if (dx * dx + dz * dz > p.um * p.um * 2 || cy < p.y - 0.5) continue; const x = dx * p.c - dz * p.s, z = dx * p.s + dz * p.c; if (Math.abs(x) < p.hi + 0.3 && z > -p.hi - 0.3 && z < p.um - 0.6) { hier = p; X = x; Z = z; break; } } return hier; };
  const draussen = (cx, cy, cz, B, b) => {
    const p = halle(cx, cy, cz); if (!p) return false;
    const mx = (B[b] + B[b + 3]) / 2 - p.x, mz = (B[b + 2] + B[b + 5]) / 2 - p.z, r = Math.hypot(B[b + 3] - B[b], B[b + 5] - B[b + 2]) / 2, x = mx * p.c - mz * p.s, z = mx * p.s + mz * p.c;
    if (Math.abs(x) < p.um + 3 + r && z > -p.um - 3 - r && z < p.um + 5 + r && B[b + 1] < p.y + 4) return false;   // die Pyramide selbst und was vor dem Tor steht
    if (z + r < p.um) return true;
    const t = (z + r - Z) / (p.um - Z); if (x + r < Math.min(X + (-p.tor - X) * t, -p.tor) || x - r > Math.max(X + (p.tor - X) * t, p.tor)) return true;
    return Z < p.hi - 1 && B[b + 1] > cy + (p.y + p.hoch + 0.3 - cy) * (z + r - Z) / (p.hi - Z) + 0.5;   // Höhlendecke: über dem inneren Torsturz
  };
  const drinnen = (cx, cy, cz, B, b) => {
    const mx = (B[b] + B[b + 3]) / 2, mz = (B[b + 2] + B[b + 5]) / 2, r = Math.hypot(B[b + 3] - B[b], B[b + 5] - B[b + 2]) / 2; let p = null, best = 1e9; for (const q of P) { const d = (q.x - mx) ** 2 + (q.z - mz) ** 2 - q.um * q.um; if (d < best) { best = d; p = q; } }
    const da = halle(cx, cy, cz); if (da === p) return false; if (da && draussen(cx, cy, cz, B, b)) return true;
    const dx = cx - p.x, dz = cz - p.z, A = dx * p.c - dz * p.s, C = dx * p.s + dz * p.c; if (C < p.um - 0.6) return true;
    const ex = mx - p.x, ez = mz - p.z, x = ex * p.c - ez * p.s, z = Math.min(p.hi - 0.05, ex * p.s + ez * p.c), t = (C - z) / (C - p.hi); return x + r < Math.min(A + (-p.tor - A) * t, A + (p.tor - A) * t) || x - r > Math.max(A + (p.tor - A) * t, A + (-p.tor - A) * t);
  };
  // figur: Gegner, Tiere und Truhen stehen mal in einer Halle, mal davor. Unter dem Boden der Pyramide (Bosshalle) gilt keine Sperre
  const figur = (cx, cy, cz, B, b) => {
    const mx = (B[b] + B[b + 3]) / 2, mz = (B[b + 2] + B[b + 5]) / 2; let drin = false;
    for (const p of P) { const dx = mx - p.x, dz = mz - p.z; if (dx * dx + dz * dz > p.um * p.um * 2) continue; if (B[b + 4] < p.y || cy < p.y - 0.5) return false; const x = dx * p.c - dz * p.s, z = dx * p.s + dz * p.c; if (Math.abs(x) < p.hi && Math.abs(z) < p.hi) drin = true; break; }
    return drin ? drinnen(cx, cy, cz, B, b) : draussen(cx, cy, cz, B, b);
  };
  return { draussen, drinnen, figur, innen: halle };
}
