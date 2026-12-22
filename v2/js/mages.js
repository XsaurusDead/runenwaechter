// Magier-Figuren aus den fertigen Modellen (assets/mages): Abbild im Spiegel, Puppe im Skin-Laden, Mitspieler.
// Jedes Modell bringt die Bewegungen Idle, Move und Attack mit. Geladen wird nur der gerade gebrauchte Skin.
import * as THREE from 'three';
import { lader } from './lader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { flacheFigur } from './assets.js';

const loader = lader, cache = new Map();
export function loadMage(file) {
  if (!cache.has(file)) cache.set(file, loader.loadAsync(file).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { const s = o.material, m = new THREE.MeshLambertMaterial({ color: s.color?.clone() ?? 0xffffff, map: s.map || null, vertexColors: !!(s.vertexColors || o.geometry.attributes.color), flatShading: !o.geometry.attributes.normal }); if (s.emissiveMap) { m.emissiveMap = s.emissiveMap; m.emissive.set(0xffffff); } o.material = m; o.frustumCulled = false; } });
    flacheFigur(g.scene);
    return { scene: g.scene, clips: Object.fromEntries(g.animations.map(c => [c.name, c])) };
  }).catch(e => { cache.delete(file); throw e; }));
  return cache.get(file);
}

const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), Q5 = new THREE.Quaternion(), Q6 = new THREE.Quaternion(), E1 = new THREE.Euler();
const P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Vector3(), P4 = new THREE.Vector3();
// Eine Figur, die ihren Skin wechseln kann. Bis das Modell geladen ist, bleibt die Gruppe leer (oder zeigt den alten Skin).
export class MageFigure {
  constructor(scale = 0.88) { this.root = new THREE.Group(); this.scale = scale; this.file = null; this.model = null; this.mixer = null; this.actions = {}; this.cur = null; this.attackT = 0; }
  set(file) {
    if (file === this.file) return; this.file = file;
    loadMage(file).then(src => {
      if (this.file !== file) return; // inzwischen wurde ein anderer Skin gewählt
      const t = this.cur ? this.cur.time : 0;
      if (this.model) { this.free(); this.root.remove(this.model); }
      this.model = SkeletonUtils.clone(src.scene); this.model.scale.setScalar(this.scale); this.root.add(this.model);
      this.mixer = new THREE.AnimationMixer(this.model); this.actions = {}; for (const [n, c] of Object.entries(src.clips)) this.actions[n] = this.mixer.clipAction(c);
      this.cur = null; this.play('Idle'); if (this.cur) this.cur.time = t;
    }).catch(() => { /* Datei fehlt: Figur bleibt, wie sie ist */ });
  }
  play(name, once = false) {
    const a = this.actions[name]; if (!a || (this.cur === a && !once)) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = false;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, 0.15, false);
    a.play(); this.cur = a;
  }
  attack() { this.attackT = 0.85; this.play('Attack', true); }
  // Kopf und Arme folgen den echten Bewegungen des Spielers (nach update() aufrufen, überschreibt dort die Animation).
  // yawRel/pitch: Kopfdrehung gegenüber dem Körper und Neigung (Radiant, hoch = positiv) · head: Kopf des Spielers (Welt)
  // right/left: Hände des Spielers (Welt) oder null · bodyYaw: Blickrichtung des Körpers
  limbs({ yawRel = 0, pitch = 0, head, right = null, left = null, bodyYaw = 0 }) {
    if (!this.model) return;
    if (this.bonesOf !== this.model) { this.bonesOf = this.model; this.bones = {}; this.model.traverse(o => { if (o.isBone) this.bones[o.name] = o; }); }
    const B = this.bones; this.root.updateMatrixWorld(true);
    const rootQ = this.root.getWorldQuaternion(Q1);
    const turn = (bone, wq) => { const cur = bone.getWorldQuaternion(Q2), par = bone.parent.getWorldQuaternion(Q3).invert(); bone.quaternion.copy(par.multiply(Q4.copy(wq).multiply(cur))); bone.updateMatrixWorld(true); };
    const aim = (bone, child, dir) => { const a = bone.getWorldPosition(P1), c = child.getWorldPosition(P2).sub(a); if (c.lengthSq() < 1e-8 || dir.lengthSq() < 1e-8) return; turn(bone, Q5.setFromUnitVectors(c.normalize(), P3.copy(dir).normalize())); };
    // Arme: Schulter -> Ellbogen -> Hand per Zwei-Knochen-Lösung; die echte Armhaltung wird auf die kurzen Arme der Figur übertragen
    const arm = (A, E, tip, hand, side) => {
      if (!A || !E || !hand || !head) return;
      const S = A.getWorldPosition(new THREE.Vector3()), l1 = E.getWorldPosition(P2).distanceTo(S), l2 = tip ? Math.max(l1 * 0.6, tip.getWorldPosition(P3).distanceTo(E.getWorldPosition(P2))) : l1;
      const sh = P4.set(head.x - Math.cos(bodyYaw) * 0.17 * side, head.y - 0.22, head.z + Math.sin(bodyYaw) * 0.17 * side);   // geschätzte echte Schulter
      const dir = new THREE.Vector3(hand.x - sh.x, hand.y - sh.y, hand.z - sh.z), reach = Math.max(0.3, Math.min(1, dir.length() / 0.6));
      if (dir.lengthSq() < 1e-6) return; dir.normalize();
      const d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, (l1 + l2) * reach)), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const pole = new THREE.Vector3(Math.cos(bodyYaw) * -0.35 * side, -1, Math.sin(bodyYaw) * 0.35 * side); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1); pole.normalize();
      const T = S.clone().addScaledVector(dir, d), El = S.clone().addScaledVector(dir, a).addScaledVector(pole, h);
      aim(A, E, El.clone().sub(S)); if (tip) aim(E, tip, T.sub(E.getWorldPosition(P2)));
    };
    if (!(this.attackT > 0 && !left)) arm(B['Arm-1'], B['Elbow-1'], B.Staff, right, 1);   // Stabhand (rechts); Browser-Spieler behalten ihre Zauber-Animation
    arm(B.Arm1, B.Elbow1, B.Spell, left, -1);
    // Kopf zuletzt (unabhängig von den Armen): Drehung im Bezug zum Körper
    if (B.Head) { const dq = Q5.setFromEuler(E1.set(-pitch, yawRel, 0, 'YXZ')); turn(B.Head, Q6.copy(rootQ).multiply(dq).multiply(Q2.copy(rootQ).invert())); }
  }
  // Sprung-Pose (die Figuren bringen keine eigene Sprung-Animation mit): h = Höhe über dem Boden.
  // Beim Absprung streckt sich die Figur, in der Luft zieht sie sich leicht zusammen und neigt sich vor, bei der Landung federt sie ein.
  air(h, dt) {
    if (!this.model) return;
    const v = (h - (this.airH || 0)) / Math.max(dt, 1e-3); this.airH = h;
    if (h <= 0.01 && (this.airT || 0) > 0.12) this.landT = 0.22;                    // gerade gelandet
    this.airT = h > 0.01 ? (this.airT || 0) + dt : 0; if (this.landT > 0) this.landT -= dt;
    const want = h > 0.01 ? 1 + Math.max(-0.1, Math.min(0.16, v * 0.04)) : this.landT > 0 ? 1 - 0.2 * Math.sin(Math.max(0, this.landT) / 0.22 * Math.PI) : 1;
    this.sq = (this.sq ?? 1) + (want - (this.sq ?? 1)) * Math.min(1, dt * 18);
    const s = this.scale; this.model.scale.set(s / Math.sqrt(this.sq), s * this.sq, s / Math.sqrt(this.sq));
    this.model.position.y = h; this.model.rotation.x = Math.min(0.3, h * 0.38);
    if (h > 0.01 && this.cur && this.attackT <= 0) this.cur.timeScale = 0.35; else if (this.cur) this.cur.timeScale = 1;   // Beine in der Luft fast still
  }
  // moving: läuft die Figur gerade?
  update(dt, moving = false) {
    if (!this.mixer) return;
    if (this.attackT > 0) { this.attackT -= dt; if (this.attackT <= 0) { this.cur = null; this.play(moving ? 'Move' : 'Idle'); } }
    else this.play(moving ? 'Move' : 'Idle');
    this.mixer.update(dt);
  }
  dispose() { this.root.removeFromParent(); this.free(); this.file = null; }
  // Knochen-Textur der bisherigen Figur freigeben
  free() { this.model?.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
}
