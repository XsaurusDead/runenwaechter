// Gangart: Lauftempo und Beinbewegung passen zusammen, damit Füße nicht über den Boden gleiten.
// Misst einmal je Modell, wie schnell die Sohlen im Clip „Move“ nach hinten ziehen (Meter je Sekunde bei Größe 1), und leitet daraus den
// Clip „Lauf“ mit größeren Schritten ab. Die Darstellung (view.js) wählt dann Clip und Tempo nach der wirklichen Geschwindigkeit.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { creatures } from './assets.js';

const BEIN = /^(Leg|Knee|Knie|Foot)/, ARM = /^(Arm|Elbow)/, V = () => new THREE.Vector3();

// weit: um wie viel die Beine im Lauf weiter ausholen, arm: dasselbe für die Arme, sprung: Anteil der Flugphase (0 = immer ein Fuß am Boden)
// fest: Das Modell bringt einen eigenen Clip „Lauf“ mit, { Move, Lauf } = Tempo der Sohlen aus dem Bauplan der Clips
export function gangart(key, { weit = 1.7, arm = 1.25, sprung = 0.5, fest = null } = {}) {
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
  // Clip „Lauf“: Ausschlag gegenüber dem Stand vergrößern, danach die Höhe so nachführen, dass die Sohlen den Boden treffen
  stelle(idle, 0); const ruhe = Object.fromEntries(bones.map(b => [b.name, b.quaternion.clone()])), q = new THREE.Quaternion(), one = new THREE.Quaternion();
  const tracks = move.tracks.map(t => { const T = t.clone(), [n, art] = [t.name.slice(0, t.name.lastIndexOf('.')).replace(/^.*[/.]/, ''), t.name.slice(t.name.lastIndexOf('.') + 1)], k = BEIN.test(n) ? weit : ARM.test(n) ? arm : 1;
    if (art === 'quaternion' && k !== 1 && ruhe[n]) { const inv = ruhe[n].clone().invert(); for (let i = 0; i < T.values.length; i += 4) { q.fromArray(T.values, i).premultiply(inv); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const w = 2 * Math.acos(Math.min(1, q.w)), s = Math.sin(w / 2); if (s > 1e-4) q.set(q.x / s, q.y / s, q.z / s, 0), one.setFromAxisAngle(V().set(q.x, q.y, q.z), w * k); else one.identity(); one.premultiply(ruhe[n]).toArray(T.values, i); } }
    return T; });
  const lauf = new THREE.AnimationClip('Lauf', move.duration, tracks), wurzel = bones.find(b => !b.parent.isBone), zeiten = [], werte = [];
  if (wurzel) {
    const M = new THREE.Matrix3(); for (let i = 0; i <= N; i++) { const t = move.duration * i / N; stelle(lauf, t); const lo = Math.min(...sohlen.map(s => tief(s).y)), d = stand - lo, w = V().set(0, d < 0 ? d * (1 - sprung) : d, 0); M.setFromMatrix4(wurzel.parent.matrixWorld).invert(); w.applyMatrix3(M).add(wurzel.position); zeiten.push(t); werte.push(w.x, w.y, w.z); }
    for (let i = tracks.length - 1; i >= 0; i--) if (tracks[i].name === wurzel.name + '.position') tracks.splice(i, 1);
    tracks.push(new THREE.VectorKeyframeTrack(wurzel.name + '.position', zeiten, werte));
  }
  src.clips.Lauf = new THREE.AnimationClip('Lauf', move.duration, tracks); gang.Lauf = tempo(src.clips.Lauf); src.gang = gang;
  mixer.stopAllAction(); mixer.uncacheRoot(root);
}
