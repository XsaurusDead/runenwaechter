// Holografische 3D-Karte der gerade gespielten Ebene: schwebt vor dem Spieler, parallel zur echten Welt ausgerichtet
// (Norden der Karte = Norden der Welt). Goldene Punkte = noch ungeöffnete Truhen, weißer Pfeil = du, blaue Punkte = Mitspieler.
import * as THREE from 'three';

const SIZE = 0.64, N = 52, LIFT = 1.6;   // Kantenlänge der Karte (m), Rasterzellen je Seite, Überhöhung des Geländes
export function makeHoloMap() {
  const group = new THREE.Group(); group.visible = false; group.renderOrder = 2040;
  const holo = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, ...extra });
  // Fläche dunkel und halb durchsichtig (damit die Karte auch vor heller Wiese lesbar bleibt), darüber das leuchtende Gitter
  const mSurf = holo(0x06243f, 0.62, { blending: THREE.NormalBlending }), mWire = holo(0x52dcff, 0.5, { wireframe: true, blending: THREE.NormalBlending }), mLine = new THREE.LineBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  const mBuild = holo(0x9fe8ff, 0.5), mGold = holo(0xffc83a, 1), mMe = holo(0xffffff, 1), mMate = holo(0x5aa8ff, 1), mGoal = holo(0xc890ff, 0.9), mRing = holo(0x3ac0ff, 0.35);
  const dotGeo = new THREE.SphereGeometry(0.0085, 10, 8), haloGeo = new THREE.RingGeometry(0.012, 0.017, 20).rotateX(-Math.PI / 2), meGeo = new THREE.ConeGeometry(0.011, 0.034, 4).rotateX(Math.PI / 2);
  const land = new THREE.Group(), marks = new THREE.Group(); group.add(land, marks);
  const me = new THREE.Mesh(meGeo, mMe); me.renderOrder = 2043; marks.add(me);
  const gold = [], mates = [];
  let M = null;   // Abbildung Welt -> Karte der gebauten Ebene

  function build(L) {
    for (const o of [...land.children]) { land.remove(o); o.geometry?.dispose(); }
    const grid = L.X0 != null && L.CW; let x0 = grid ? L.X0 : -L.R, x1 = grid ? L.X0 + L.CW * L.GS : L.R, z0 = grid ? L.Z0 : -L.R, z1 = grid ? L.Z0 + L.CH * L.GS : L.R;
    const H = (x, z) => { try { const h = L.heightAt(x, z); return Number.isFinite(h) ? h : 0; } catch (e) { return 0; } };
    // Erst grob abtasten: tiefster Punkt (Lava) und der Ausschnitt, der wirklich begehbar ist – darauf wird die Karte zugeschnitten
    let lo = 1e9, hi = -1e9; const C = 64, pre = [];
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const x = x0 + (i + 0.5) / C * (x1 - x0), z = z0 + (j + 0.5) / C * (z1 - z0), h = H(x, z); pre.push([x, z, h]); if (h < lo) lo = h; }
    const lavaY = lo, walk = (x, z) => L.walkAt ? L.walkAt(x, z) : Math.hypot(x, z) < L.R && (!L.walk || H(x, z) > lavaY + 0.05);
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const [x, z] of pre) if (walk(x, z)) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z; }
    if (bx1 > bx0) { const pad = Math.max(bx1 - bx0, bz1 - bz0) * 0.04 + (x1 - x0) / C; x0 = bx0 - pad; x1 = bx1 + pad; z0 = bz0 - pad; z1 = bz1 + pad; }
    const span = Math.max(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = SIZE / span, step = span / N, ox = cx - span / 2, oz = cz - span / 2;
    const hs = new Float32Array((N + 1) * (N + 1)); lo = 1e9;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const h = H(ox + i * step, oz + j * step); hs[j * (N + 1) + i] = h; if (h < lo) lo = h; if (h > hi) hi = h; }
    const base = L.walk ? lo : Math.max(lo, hi - 14);
    M = { s, cx, cz, base, H, y: (h) => Math.max(0, h - base) * s * LIFT };
    const pos = new Float32Array((N + 1) * (N + 1) * 3), idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = (j * (N + 1) + i) * 3; pos[k] = (ox + i * step - cx) * s; pos[k + 1] = M.y(hs[j * (N + 1) + i]); pos[k + 2] = (oz + j * step - cz) * s; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!walk(ox + (i + 0.5) * step, oz + (j + 0.5) * step)) continue; const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const surf = new THREE.Mesh(geo, mSurf), wire = new THREE.Mesh(geo, mWire); surf.renderOrder = 2040; wire.renderOrder = 2041; land.add(surf, wire);
    const P = (x, z, up = 0) => new THREE.Vector3((x - cx) * s, M.y(H(x, z)) + up, (z - cz) * s);
    // Wege als helle Linien, Häuser und Türme als kleine Körper, Ziel (Tor / Portal) als violetter Punkt
    for (const p of L.paths || []) { const g = new THREE.BufferGeometry().setFromPoints(p.map(([x, z]) => P(x, z, 0.002))); const l = new THREE.Line(g, mLine); l.renderOrder = 2042; land.add(l); }
    const box = (x, z, w, l, h, rot = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s * LIFT, l * s), mBuild); m.position.copy(P(x, z, h * s * LIFT / 2)); m.rotation.y = rot; m.renderOrder = 2042; land.add(m); };
    for (const h of L.houses || []) box(h.x, h.z, h.w || 6, h.l || 6, 5, h.rot || 0);
    for (const t of L.towers || []) box(t.x, t.z, 4.4, 4.4, 9, t.rot || 0);
    const goal = L.gate || L.portal || (L.arena && { x: L.arena.x, z: L.arena.z }); if (goal) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), mGoal); m.position.copy(P(goal.x, goal.z, 0.03)); m.renderOrder = 2043; land.add(m); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(SIZE * 0.72, SIZE * 0.735, 64).rotateX(-Math.PI / 2), mRing); ring.position.y = -0.012; ring.renderOrder = 2040; land.add(ring);
    M.L = L; M.P = P;
  }

  return {
    group, get open() { return group.visible; },
    // pos = Kopf des Spielers, fwd = Blickrichtung in der Ebene (Länge 1)
    show(L, pos, fwd) { if (!L?.heightAt) return false; if (!M || M.L !== L) build(L); group.position.set(pos.x + fwd.x * 0.62, pos.y - 0.42, pos.z + fwd.z * 0.62); group.visible = true; return true; },
    hide() { group.visible = false; },
    forget() { M = null; group.visible = false; },
    // self = { x, z, yaw }, others = [{ x, z }], chests = [{ x, z, y?, opened }]
    update(t, self, others, chests) {
      if (!group.visible || !M) return;
      me.position.copy(M.P(self.x, self.z, 0.016)); me.rotation.y = self.yaw; me.scale.setScalar(1 + Math.sin(t * 5) * 0.15);
      let n = 0;
      for (const c of chests) { if (c.opened) continue; let d = gold[n]; if (!d) { d = new THREE.Mesh(dotGeo, mGold); d.renderOrder = 2044; const h = new THREE.Mesh(haloGeo, mGold); h.renderOrder = 2044; d.add(h); marks.add(d); gold.push(d); } d.visible = true; d.position.copy(M.P(c.x, c.z, 0.012)); d.scale.setScalar(1 + Math.sin(t * 4 + n) * 0.22); n++; }
      for (let i = n; i < gold.length; i++) gold[i].visible = false;
      others.forEach((o, i) => { let d = mates[i]; if (!d) { d = new THREE.Mesh(dotGeo, mMate); d.renderOrder = 2043; marks.add(d); mates.push(d); } d.visible = true; d.position.copy(M.P(o.x, o.z, 0.014)); });
      for (let i = others.length; i < mates.length; i++) mates[i].visible = false;
      mWire.opacity = 0.46 + Math.sin(t * 2.2) * 0.08; land.position.y = Math.sin(t * 1.3) * 0.004; marks.position.y = land.position.y;
    },
  };
}
