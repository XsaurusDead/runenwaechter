// Austernseitling und Schwefelporling wachsen an Holz: Ihre Modelle sind Stockwerke von Schirmen ohne Fuß, auf der Wiese schweben sie in der Luft.
// Die Karte streut sie wie alle Pilze in den Wald; hier wandern sie an den nächsten Stamm oder Baumstumpf (Oberfläche mit einem Strahl gemessen).
// Wo kein Holz in der Nähe steht, wird ein Bodenpilz daraus. Rein fürs Auge, ohne Kollision.
import * as THREE from 'three';
import { lib } from './assets.js';

const ART = { Mushroom_Oyster: { breit: 0.6, hoechst: 0.5, boden: 'Mushroom_Common' }, Mushroom_Laetiporus: { breit: 0.95, hoechst: 0.75, boden: 'Mushroom_RedCap' } };   // breit: Größe je Meter Stammradius, sonst stehen die Stiele seitlich über
const HOLZ = /^(CommonTree|TallThick|TwistedTree|DeadTree|CherryBlossom|GiantPine|Pine|Birch)_\d$/, STOCK = [0.55, 1.2, 1.8, 0.9, 1.5], WEIT = 18;

export function baumpilze(L, H) {
  const pilze = L.small.filter(o => ART[o.n]); if (!pilze.length) return []; L.small = L.small.filter(o => !ART[o.n]); const fertig = [];
  const wirte = [...L.trees.filter(t => HOLZ.test(t.n) && lib[t.n]).map(t => ({ t, y: H(t.x, t.z) - 0.32, max: STOCK.length, n: 0 })), ...L.statics.filter(o => o.n === 'RW_Stump' && lib[o.n]).map(t => ({ t, y: H(t.x, t.z) + (t.dy || 0), max: 2, n: 0, stumpf: true }))];
  const netze = new Map(), strahl = new THREE.Raycaster(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), Q = new THREE.Quaternion(), OBEN = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3();
  const rinde = (n) => { let m = netze.get(n); if (!m) netze.set(n, m = lib[n].parts.filter(p => !/Leaves|Laub|Grass|Farbstoff/.test((p.still || p.mat).name)).map(p => new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))); return m; };
  // trifft der Strahl aus Richtung a in Höhe h über dem Boden den Stamm? → Ort, Richtung nach außen, Stammradius
  const treffer = (w, a, h) => {
    const { t } = w, bh = H(t.x, t.z) + h; M.compose(O.set(t.x, w.y, t.z), Q.setFromAxisAngle(OBEN, t.rot || 0), new THREE.Vector3().setScalar(t.s || 1)); I.copy(M).invert();
    O.set(t.x + Math.sin(a) * 4, bh, t.z + Math.cos(a) * 4).applyMatrix4(I); D.set(-Math.sin(a), 0, -Math.cos(a)).transformDirection(I); strahl.set(O, D); strahl.far = 4 / (t.s || 1);
    let best = null; for (const m of rinde(t.n)) for (const q of strahl.intersectObject(m, false)) if (!best || q.distance < best.distance) best = q; if (!best) return null;
    N.copy(best.face.normal).transformDirection(M); N.y = 0; if (N.lengthSq() < 0.2) return null; N.normalize(); if (N.x * Math.sin(a) + N.z * Math.cos(a) < 0) N.negate(); const p = best.point.applyMatrix4(M); return { x: p.x, y: p.y, z: p.z, w: Math.atan2(N.x, N.z), r: Math.hypot(p.x - t.x, p.z - t.z) };
  };
  for (const o of pilze) {
    const A = ART[o.n]; let da = false;
    for (const w of wirte.filter(w => w.n < w.max && Math.hypot(w.t.x - o.x, w.t.z - o.z) < WEIT).sort((a, b) => Math.hypot(a.t.x - o.x, a.t.z - o.z) - Math.hypot(b.t.x - o.x, b.t.z - o.z)).slice(0, 6)) {
      const k = w.n, h = w.stumpf ? 0.3 * (w.t.s || 1) : STOCK[k] + (Math.abs(o.rot * 7.3) % 1 - 0.5) * 0.2, a = Math.atan2(o.x - w.t.x, o.z - w.t.z) + k * 1.9, q = treffer(w, a, h); if (!q || q.r < 0.13 || q.r > 1.6) continue;
      const s = Math.min(A.hoechst, A.breit * q.r) * Math.min(1, 0.55 + 0.3 * (o.s || 1)), tief = s * 0.06; w.n++;
      fertig.push({ n: o.n, x: q.x, z: q.z, m: new THREE.Matrix4().compose(new THREE.Vector3(q.x - Math.sin(q.w) * tief, q.y, q.z - Math.cos(q.w) * tief), new THREE.Quaternion().setFromAxisAngle(OBEN, q.w), new THREE.Vector3().setScalar(s)) }); da = true; break;
    }
    if (!da) L.small.push({ ...o, n: A.boden, s: Math.min(1.2, o.s || 1) });
  }
  return fertig;
}
