// Dinge auf das sichtbare Gelände stellen: tiefster Punkt der Grundfläche (nichts schwebt am Hang) und Lage auf der Hangneigung.
import * as THREE from 'three';
import { lib } from './assets.js';
import { gridHeights } from './placing.js';

const UP = new THREE.Vector3(0, 1, 0);
// Fußpunkte eines Bausteins: in zwölf Richtungen die am weitesten außen liegende Ecke nahe der Unterkante
const FUSS = new Map();
function fuesse(n) {
  if (FUSS.has(n)) return FUSS.get(n); const F = Array(12).fill(null), R = new Float32Array(12), y0 = lib[n]?.box?.min.y ?? 0, bis = Math.max(y0, -0.6) + 0.3;
  for (const p of lib[n]?.parts || []) { if (p.mov) continue; const P = p.geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > bis) continue; const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), k = Math.min(11, Math.floor((Math.atan2(x, z) / 6.2832 + 0.5) * 12)); if (r > R[k]) { R[k] = r; F[k] = [x, y, z]; } } }
  const L = F.filter(Boolean); FUSS.set(n, L); return L;
}
// Tiefe für Felsen: Jeder äußere Fußpunkt des Modells steckt im Gelände H, der Fels sinkt dafür höchstens `weit` unter y
export const festAuf = (H) => (n, x, z, rot, s, y, weit = 1.2) => {
  const c = Math.cos(rot), w = Math.sin(rot); let t = y; for (const [a, h, b] of fuesse(n)) t = Math.min(t, H(x + (a * c + b * w) * s, z + (b * c - a * w) * s) - h * s - 0.03);
  return Math.max(y - weit, t);
};
// H = genaue Höhe, size/seg = Maße des Geländenetzes
export function makeGround(H, size, seg) {
  const HM = gridHeights(H, size, seg);
  const low = (x, z, e) => Math.min(HM(x, z), HM(x + e, z), HM(x - e, z), HM(x, z + e), HM(x, z - e));
  const footR = (n, s) => { const b = lib[n]?.box; return b && !b.isEmpty() ? Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * s : 0.5; };
  // Matrix für Flaches und Liegendes: folgt dem Hang, nirgends ist Luft unter der Fläche (e = Radius der Auflage)
  const onSlope = (x, z, rot, s, e, dy) => {
    const n = new THREE.Vector3(HM(x - e, z) - HM(x + e, z), 2 * e, HM(x, z - e) - HM(x, z + e)).normalize();
    let y = HM(x, z); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, dx = Math.cos(a) * e, dz = Math.sin(a) * e; y = Math.min(y, HM(x + dx, z + dz) + (n.x * dx + n.z * dz) / n.y); }
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y + dy, z), new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rot)), new THREE.Vector3(s, s, s)); };
  return { HM, low, footR, onSlope, fest: festAuf(HM) };
}
