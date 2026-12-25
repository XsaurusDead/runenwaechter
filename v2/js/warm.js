// Vorwärmen hinter der Schwarzblende: Alles, was in einer Ebene vorkommen kann (Welt, Gegner, Beute, Zaubereffekte), wird einmal
// übersetzt und zur Grafikkarte geschickt. Sonst passiert das erst beim ersten Anblick – und ruckelt dann mitten im Kampf.
import * as THREE from 'three';
import { creatures, spawnCreature } from './assets.js';
import { dissolvable, LOOK } from './view.js';
import { runeSamples } from './rune-player.js';
import { ZELLEN } from './cells.js';

// Eine Musterfigur je Gegnerart mit dem Material, das sie im Kampf trägt. Bleibt bestehen, damit ihr Shader geladen bleibt.
const SAMPLES = new Map();
function enemySample(key) {
  if (!creatures[key]) return null;
  if (!SAMPLES.has(key)) { const c = spawnCreature(key); c.root.traverse(o => { if (o.isMesh) dissolvable(o.material, o.geometry, LOOK[key]?.saum); }); c.root.scale.setScalar(0.01); SAMPLES.set(key, c.root); }
  return SAMPLES.get(key);
}
const hasLight = (o) => { let l = false; o.traverse(q => { if (q.isLight) l = true; }); return l; };
const wait = (ms) => new Promise(r => setTimeout(r, ms));

export class Warmer {
  constructor(renderer, scene, camera) { this.r = renderer; this.scene = scene; this.camera = camera; this.job = null; }
  // skip: Gruppen der Szene, die nicht zu sehen sein werden (Schloss oder Ebene); stand(0..1): so viele Shader sind fertig; keys: Gegnerarten; more: weitere Objekte (Beute); ohne: Effekte, die hier nicht vorkommen
  // abseits: nur die Zusatzobjekte und mit (Gruppen, die schon in der Szene hängen und gerade nichts zeigen), weit unter dem Boden, während man schon spielt (ein Bild lang etwas mehr Arbeit, zu sehen ist nichts)
  // Aufträge laufen nacheinander: Ein Start in die Ebene wartet einen laufenden ab
  run(o = {}) { const p = (this.folge || Promise.resolve()).then(() => this.lauf(o)); this.folge = p.catch(() => {}); return p; }
  async lauf({ skip = [], keys = [], more = [], runes = true, ohne = new Set(), ready = null, stand = null, abseits = false, mit = [] }) {
    if (ready) await Promise.race([ready, wait(6000)]);
    const extra = new THREE.Group(); extra.name = 'vorwaermen'; if (abseits) extra.position.y = -80;
    for (const k of keys) { const s = enemySample(k); if (s) extra.add(s); }
    for (const o of more) extra.add(o);
    if (runes) for (const g of runeSamples(ohne)) extra.add(g);
    this.scene.add(extra);
    try {
      // 1. Shader im Hintergrund übersetzen lassen (die Brille zeigt so lange weiter flüssig das schwarze Bild)
      const list = abseits ? [extra, ...mit] : this.scene.children.filter(o => !skip.includes(o));
      // VR-Turbo: gleich die Fassung für beide Augen übersetzen; three liest sie am aktuellen Ziel ab, und das ist zwischen zwei Bildern keines
      const r = this.r, turbo = globalThis.RW_TURBO && r.xr.isPresenting && this.ziel, frage = r.getRenderTarget; let mats; if (turbo) r.getRenderTarget = () => this.ziel;
      try { mats = [...r.compile({ traverse: (f) => { for (const o of list) o.traverse(f); }, traverseVisible() {} }, this.camera, this.scene)]; } finally { if (turbo) r.getRenderTarget = frage; }
      const done = (m) => { const q = this.r.properties.get(m).currentProgram; return !q || q.isReady(); };
      for (let i = 0; i < 160; i++) { let n = 0; for (const m of mats) if (done(m)) n++; stand?.(n / Math.max(1, mats.length)); if (n === mats.length) break; await wait(25); }
      // 2. Ein Bild lang alles zeichnen: lädt Texturen und Geometrien hoch (siehe frame)
      await Promise.race([new Promise(res => { this.job = { list, res, abseits }; }), wait(3000)]);
    } finally { this.job = null; this.scene.remove(extra); extra.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); o.userData.dispose?.(); }); extra.clear(); }
  }
  // Von der Hauptschleife statt des normalen Zeichnens aufgerufen, solange ein Auftrag wartet
  frame(render) {
    const { list, res, abseits } = this.job, undo = []; this.job = null;
    // Gruppen mit Lichtern bleiben, wie sie sind: Eine andere Zahl von Lichtern ergäbe andere Shader
    const show = (o) => { if (!o.visible) { if (hasLight(o)) return; o.visible = true; undo.push(() => { o.visible = false; }); } if (o.frustumCulled) { o.frustumCulled = false; undo.push(() => { o.frustumCulled = true; }); } for (const c of o.children) show(c); };
    for (const o of list) if (o.visible) show(o);
    ZELLEN.alles = !abseits;
    try { render(); } finally { ZELLEN.alles = false; for (const f of undo) f(); res(); }
  }
}
