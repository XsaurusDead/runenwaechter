// Gangart: Lauftempo und Beinbewegung passen zusammen, damit Füße nicht über den Boden gleiten.
// Misst einmal je Modell, wie schnell die Sohlen im Clip „Move“ nach hinten ziehen (Meter je Sekunde bei Größe 1), und leitet daraus den
// Clip „Lauf“ mit größeren Schritten ab. Die Darstellung (view.js) wählt dann Clip und Tempo nach der wirklichen Geschwindigkeit.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { creatures } from './assets.js';

const BEIN = /^(Leg|Knee|Knie|Foot)/, ARM = /^(Arm|Elbow)/, V = () => new THREE.Vector3();

// weit: um wie viel die Beine im Lauf weiter ausholen, arm: dasselbe für die Arme, sprung: Anteil der Flugphase (0 = immer ein Fuß am Boden)
// fest: Das Modell bringt einen eigenen Clip „Lauf“ mit, { Move, Lauf } = Tempo der Sohlen aus dem Bauplan der Clips
// neu: Clips mit berechneten Schritten statt vergrößerter, { Move, Lauf } = { schritt: halbe Schrittlänge in Metern, dauer: Sekunden je Umlauf, hub: Fußhöhe beim Vorsetzen, tief: so weit geht der Körper in die Knie, arm: Armschwung gegenüber dem Gehen }.
//      Für Beine mit einem Gelenk (Spinne), mit Hüfte und Knie (Sandskorpion, Skarabäus) oder dazu mit Fuß (Mumie): Jeder Fuß zieht in der Standphase gleichmäßig nach hinten, das Tempo stimmt genau.
export function gangart(key, { weit = 1.7, arm = 1.25, sprung = 0.5, fest = null, neu = null } = {}) {
  const src = creatures[key], move = src?.clips.Move, idle = src?.clips.Idle; if (!move || !idle || src.gang) return; if (fest && src.clips.Lauf) { src.gang = fest; return; }
  const root = SkeletonUtils.clone(src.scene), mixer = new THREE.AnimationMixer(root), bones = [], haut = [];
  root.traverse(o => { if (o.isBone) bones.push(o); if (o.isSkinnedMesh) haut.push(o); });
  const stelle = (clip, t) => { mixer.stopAllAction(); const a = mixer.clipAction(clip); a.play(); mixer.setTime(Math.min(t, clip.duration * 0.9999)); root.updateMatrixWorld(true); };
  stelle(idle, 0);
  // Sohlen: je Bein der unterste Knochen und seine tiefsten Hautpunkte im Stand
  const enden = bones.filter(b => BEIN.test(b.name) && !b.children.some(c => BEIN.test(c.name))), sohlen = []; if (!enden.length) return;
  for (const m of haut) {
    m.skeleton.update(); const P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, L = enden.map(b => [m.skeleton.bones.findIndex(q => q.name === b.name), b, []]);
    for (let i = 0; i < P.count; i++) for (const [n, , T] of L) if (n >= 0 && I.getX(i) === n && W.getX(i) > 0.6) { const p = m.getVertexPosition(i, V()).applyMatrix4(m.matrixWorld); T.push(p); }
    for (const [, b, T] of L) if (T.length) { T.sort((p, q) => p.y - q.y); const y = T[0].y, U = T.filter(p => p.y < y + 0.03), vorn = U.reduce((p, q) => q.z > p.z ? q : p), hinten = U.reduce((p, q) => q.z < p.z ? q : p); sohlen.push({ b, y, P: [T[0], vorn, hinten].map(p => b.worldToLocal(p.clone())) }); }
  }
  if (!sohlen.length) return;
  const stand = Math.min(...sohlen.map(s => s.y)), N = 28, tief = (s) => s.P.map(p => s.b.localToWorld(p.clone())).reduce((p, q) => q.y < p.y ? q : p);
  // Tempo der Sohlen, solange sie am Boden sind
  const tempo = (clip) => {
    const dt = clip.duration / N, bahn = sohlen.map(() => []); for (let i = 0; i <= N; i++) { stelle(clip, i * dt); sohlen.forEach((s, j) => { const q = tief(s); bahn[j].push([q.y, s.b.localToWorld(s.P[0].clone()).z]); }); }
    const L = []; for (const B of bahn) { const lo = Math.min(...B.map(q => q[0])), hi = Math.max(...B.map(q => q[0])), g = lo + Math.max(0.015, (hi - lo) * 0.3); for (let i = 1; i <= N; i++) if (B[i][0] < g && B[i - 1][0] < g) L.push(Math.abs(B[i][1] - B[i - 1][1]) / dt); }
    L.sort((a, b) => a - b); return L[L.length >> 1] || 0;
  };
  const gang = { Move: tempo(move) }; if (gang.Move < 0.05) return;
  // Ausschlag einer Drehspur gegenüber dem Stand vergrößern
  stelle(idle, 0); const ruhe = Object.fromEntries(bones.map(b => [b.name, b.quaternion.clone()])), q = new THREE.Quaternion(), one = new THREE.Quaternion();
  const weiter = (T, n, k) => { const inv = ruhe[n].clone().invert(); for (let i = 0; i < T.values.length; i += 4) { q.fromArray(T.values, i).premultiply(inv); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const w = 2 * Math.acos(Math.min(1, q.w)), s = Math.sin(w / 2); if (s > 1e-4) q.set(q.x / s, q.y / s, q.z / s, 0), one.setFromAxisAngle(V().set(q.x, q.y, q.z), w * k); else one.identity(); one.premultiply(ruhe[n]).toArray(T.values, i); } };
  const teil = (t) => [t.name.slice(0, t.name.lastIndexOf('.')).replace(/^.*[/.]/, ''), t.name.slice(t.name.lastIndexOf('.') + 1)];
  if (neu) {
    // je Bein: Drehpunkt (oberster Beinknochen), geführter Punkt (Knöchel oder Sohle) und seine Lage im Stand
    const beine = sohlen.map(o => { let k = o.b, m = null; for (let q = o.b.parent; q?.isBone; q = q.parent) if (BEIN.test(q.name)) k = q; const fuss = k !== o.b && /^Foot/.test(o.b.name); if (k !== o.b) m = !fuss ? o.b : o.b.parent !== k ? o.b.parent : null; const P = fuss ? o.b.getWorldPosition(V()) : o.b.localToWorld(o.P[0].clone()); return { ...o, k, m, m0: m?.quaternion.clone(), fuss, R: P, L: P.distanceTo(k.getWorldPosition(V())), W: o.b.getWorldQuaternion(new THREE.Quaternion()), k0: k.quaternion.clone(), b0: o.b.quaternion.clone(), ph: 0 }; });
    const lage = []; for (let i = 0; i < N; i++) { stelle(move, move.duration * i / N); lage.push(beine.map(o => o.b.localToWorld(o.P[0].clone()).z)); }
    beine.forEach((o, j) => { let m = 0; for (let i = 1; i < N; i++) if (lage[i][j] > lage[m][j]) m = i; o.ph = m / N; });
    const wurzel = bones.find(b => !b.parent.isBone), H = V(), Z = V(), A = V(), G1 = V(), G2 = V(), G3 = V(), M3 = new THREE.Matrix3(), dq = new THREE.Quaternion(), wq = new THREE.Quaternion(), nick = new THREE.Quaternion(), X = V().set(1, 0, 0), fertig = {}, gangNeu = {}, w0 = wurzel.position.clone(), feder = move.tracks.some(t => t.name === wurzel.name + '.position');   // ohne eigene Spur stünde sonst die Verschiebung des vorigen Bildes noch drin
    for (const [name, o] of Object.entries(neu)) {
      const K = 20, zeiten = [], pos = [], dreh = new Map(); for (const q of beine) { dreh.set(q.k, []); if (q.m) dreh.set(q.m, []); if (q.fuss) dreh.set(q.b, []); }
      for (let i = 0; i <= K; i++) {
        const t = i / K; stelle(move, move.duration * (i === K ? 0 : t)); zeiten.push(o.dauer * t); if (!feder) wurzel.position.copy(w0); if (o.tief) { M3.setFromMatrix4(wurzel.parent.matrixWorld).invert(); wurzel.position.add(A.set(0, -o.tief, 0).applyMatrix3(M3)); root.updateMatrixWorld(true); }
        for (const q of beine) {
          q.k.quaternion.copy(q.k0); if (q.m) q.m.quaternion.copy(q.m0); if (q.fuss) q.b.quaternion.copy(q.b0); q.k.updateWorldMatrix(true, true); q.k.getWorldPosition(H);
          const f = (t - q.ph + 2) % 1, u = f < 0.5 ? 0 : (f - 0.5) * 2, z = f < 0.5 ? o.schritt * (1 - 4 * f) : o.schritt * (2 * u * u * (3 - 2 * u) - 1), hoch = f < 0.5 ? 0 : o.hub * Math.sin(Math.PI * u);
          const zx = q.R.x - H.x, zz = q.R.z + z - H.z;
          if (q.m) {   // Knie: so weit beugen, dass der Knöchel genau bis zum Ziel reicht
            Z.set(zx, q.R.y + hoch - H.y, zz); q.m.getWorldPosition(G1); (q.fuss ? q.b.getWorldPosition(A) : A.copy(q.P[0]).applyMatrix4(q.b.matrixWorld)).sub(G1); G1.sub(H); if (q.fuss) G3.copy(X); else G3.crossVectors(G1, A).normalize(); const a = G1.length(), b = A.length(), l = Math.min(Z.length(), (a + b) * 0.998), soll = Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - l * l) / (2 * a * b)))), ist = Math.atan2(G2.crossVectors(G1, A).dot(G3), G1.dot(A));
            dq.setFromAxisAngle(G3, soll - ist); q.m.getWorldQuaternion(wq).premultiply(dq); q.m.parent.getWorldQuaternion(q.m.quaternion).invert().multiply(wq); q.m.updateWorldMatrix(false, true); Z.normalize();
          } else Z.set(zx, -Math.sqrt(Math.max(0.01, q.L * q.L - zx * zx - zz * zz)) + hoch, zz).normalize();
          (q.fuss ? q.b.getWorldPosition(A) : A.copy(q.P[0]).applyMatrix4(q.b.matrixWorld)).sub(H).normalize();
          dq.setFromUnitVectors(A, Z); q.k.getWorldQuaternion(wq).premultiply(dq); q.k.parent.getWorldQuaternion(q.k.quaternion).invert().multiply(wq); q.k.updateWorldMatrix(false, true);
          if (q.fuss) { nick.setFromAxisAngle(X, u ? 0.55 * Math.sin(Math.PI * u) * (1 - 1.6 * u) : 0); wq.copy(nick).multiply(q.W); q.b.parent.getWorldQuaternion(q.b.quaternion).invert().multiply(wq); q.b.updateWorldMatrix(false, true); dreh.get(q.b).push(...q.b.quaternion.toArray()); }
          dreh.get(q.k).push(...q.k.quaternion.toArray()); if (q.m) dreh.get(q.m).push(...q.m.quaternion.toArray());
        }
        const d = stand - Math.min(...sohlen.map(q => tief(q).y)); M3.setFromMatrix4(wurzel.parent.matrixWorld).invert(); A.set(0, d, 0).applyMatrix3(M3).add(wurzel.position); pos.push(A.x, A.y, A.z);
      }
      const T = move.tracks.filter(t => !(t.name === wurzel.name + '.position') && ![...dreh.keys()].some(b => t.name === b.name + '.quaternion')).map(t => { const c = t.clone(); c.times = Float32Array.from(c.times, x => x * o.dauer / move.duration); const [n, art] = teil(t); if (o.arm && art === 'quaternion' && ARM.test(n) && ruhe[n]) weiter(c, n, o.arm); return c; });
      for (const [b, w] of dreh) { for (let i = 4; i < w.length; i += 4) if (w[i] * w[i - 4] + w[i + 1] * w[i - 3] + w[i + 2] * w[i - 2] + w[i + 3] * w[i - 1] < 0) for (let j = 0; j < 4; j++) w[i + j] *= -1; T.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', zeiten, w)); }
      T.push(new THREE.VectorKeyframeTrack(wurzel.name + '.position', zeiten, pos)); fertig[name] = new THREE.AnimationClip(name, o.dauer, T); gangNeu[name] = 4 * o.schritt / o.dauer;
    }
    Object.assign(src.clips, fertig); src.gang = { ...gang, ...gangNeu }; mixer.stopAllAction(); mixer.uncacheRoot(root); return;
  }
  // Clip „Lauf“: Ausschlag gegenüber dem Stand vergrößern, danach die Höhe so nachführen, dass die Sohlen den Boden treffen
  const tracks = move.tracks.map(t => { const T = t.clone(), [n, art] = teil(t), k = BEIN.test(n) ? weit : ARM.test(n) ? arm : 1; if (art === 'quaternion' && k !== 1 && ruhe[n]) weiter(T, n, k); return T; });
  const lauf = new THREE.AnimationClip('Lauf', move.duration, tracks), wurzel = bones.find(b => !b.parent.isBone), zeiten = [], werte = [];
  if (wurzel) {
    const M = new THREE.Matrix3(); for (let i = 0; i <= N; i++) { const t = move.duration * i / N; stelle(lauf, t); const lo = Math.min(...sohlen.map(s => tief(s).y)), d = stand - lo, w = V().set(0, d < 0 ? d * (1 - sprung) : d, 0); M.setFromMatrix4(wurzel.parent.matrixWorld).invert(); w.applyMatrix3(M).add(wurzel.position); zeiten.push(t); werte.push(w.x, w.y, w.z); }
    for (let i = tracks.length - 1; i >= 0; i--) if (tracks[i].name === wurzel.name + '.position') tracks.splice(i, 1);
    tracks.push(new THREE.VectorKeyframeTrack(wurzel.name + '.position', zeiten, werte));
  }
  src.clips.Lauf = new THREE.AnimationClip('Lauf', move.duration, tracks); gang.Lauf = tempo(src.clips.Lauf); src.gang = gang;
  mixer.stopAllAction(); mixer.uncacheRoot(root);
}
