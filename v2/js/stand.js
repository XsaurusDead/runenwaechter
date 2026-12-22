// Dinge auf das sichtbare Gelände stellen: tiefster Punkt der Grundfläche (nichts schwebt am Hang) und Lage auf der Hangneigung.
import * as THREE from 'three';
import { lib } from './assets.js';
import { gridHeights } from './placing.js';

const UP = new THREE.Vector3(0, 1, 0);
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
  return { HM, low, footR, onSlope };
}
