// Magier-Figuren aus den fertigen Modellen (assets/mages): Abbild im Spiegel, Puppe im Skin-Laden, Mitspieler.
// Jedes Modell bringt die Bewegungen Idle, Move und Attack mit. Geladen wird nur der gerade gebrauchte Skin.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader(), cache = new Map();
export function loadMage(file) {
  if (!cache.has(file)) cache.set(file, loader.loadAsync(file).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { const s = o.material, m = new THREE.MeshLambertMaterial({ color: s.color?.clone() ?? 0xffffff, map: s.map || null }); if (s.emissiveMap) { m.emissiveMap = s.emissiveMap; m.emissive.set(0xffffff); } o.material = m; o.frustumCulled = false; } });
    return { scene: g.scene, clips: Object.fromEntries(g.animations.map(c => [c.name, c])) };
  }).catch(e => { cache.delete(file); throw e; }));
  return cache.get(file);
}

// Eine Figur, die ihren Skin wechseln kann. Bis das Modell geladen ist, bleibt die Gruppe leer (oder zeigt den alten Skin).
export class MageFigure {
  constructor(scale = 0.88) { this.root = new THREE.Group(); this.scale = scale; this.file = null; this.model = null; this.mixer = null; this.actions = {}; this.cur = null; this.attackT = 0; }
  set(file) {
    if (file === this.file) return; this.file = file;
    loadMage(file).then(src => {
      if (this.file !== file) return; // inzwischen wurde ein anderer Skin gewählt
      const t = this.cur ? this.cur.time : 0;
      if (this.model) this.root.remove(this.model);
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
  // moving: läuft die Figur gerade?
  update(dt, moving = false) {
    if (!this.mixer) return;
    if (this.attackT > 0) { this.attackT -= dt; if (this.attackT <= 0) { this.cur = null; this.play(moving ? 'Move' : 'Idle'); } }
    else this.play(moving ? 'Move' : 'Idle');
    this.mixer.update(dt);
  }
  dispose() { this.root.removeFromParent(); this.file = null; }
}
