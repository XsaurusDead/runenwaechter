// Magier-Figuren aus den fertigen Modellen (assets/mages): Abbild im Spiegel, Puppe im Skin-Laden, Mitspieler.
// Runenmagier (assets/magier): je Figur ein Modell mit den Bewegungen Idle, Move, Attack, Winken, Jubel, Reden, Nicken und Fallen, dazu je Skin
// ein Farbbild. Der Skin schaltet außerdem seinen Schmuck ein (Netze Schmuck2…Schmuck6) und färbt die Leuchtteile. Fehlt etwas, kommen die bisherigen
// Modelle (assets/mages, nur Idle, Move, Attack). Die kaufbaren Skins (Platz 2 bis 6) sind eigene Prunk-Modelle (assets/magier/prunk) mit eigenen
// Bewegungen, Auftritt, Pose und Effekten (prunk.js); fehlt eines, kommt das bisherige Modell. Geladen wird nur der gerade gebrauchte Skin; lange nicht gebrauchte Farbbilder werden freigegeben.
import * as THREE from 'three';
import { lader } from './lader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { flacheFigur } from './assets.js';
import { figurRueck } from './figurrueck.js';
import { SKINS } from './progress.js';
import { Blick } from './blick.js';
import { Arme } from './arme.js';
import { kuerzeBeine, stimmeAb } from './saum.js';
import { Prunk, prunkVon, prunkDatei, prunkStoff, ladePrunk } from './prunk.js';

const loader = lader, cache = new Map(), formen = new Map(), bilder = new THREE.TextureLoader(); let leicht = false;
export const magierLeicht = (l) => { leicht = l; ladePrunk(l); };
// Leuchtfarbe je Skin
const GLUT = { Saphir: 0x4ae0ff, Granat: 0xffd23a, Jade: 0x5effb8, Amethyst: 0xf08cff, Bernstein: 0x5cf0e4, Perlmutt: 0xfc60ea, Smaragd: 0x4cfcfc, Glut: 0xffc41c, Onyx: 0xbc78ff, Obsidian: 0xff5a1c, Eisblau: 0x6af4ff, Elfenbein: 0x3cfce8, Pflaume: 0xf880ff, Sakura: 0xff70c4, Grund: 0xffd070 };
const form = (name) => { if (!formen.has(name)) formen.set(name, lade(`assets/magier/${name}${leicht ? '_mobil' : ''}.glb`).catch(e => { formen.delete(name); throw e; })); return formen.get(name); };
// Fernlisten (tools/assets/figurfern.mjs): kürzere Dreieckslisten auf denselben Ecken stecken in der Datei. Sie hängen hinter der vollen Liste im selben Netz,
// vor jedem Zeichnen wählt die Entfernung den Abschnitt; danach steht er wieder auf der vollen Liste, weil sich alle Exemplare das Netz teilen.
const FERNAB = () => leicht ? [5.5] : [8, 18];
const fernlisten = async (g, url) => { const N = []; g.scene.traverse(o => { if (o.isMesh && o.geometry.userData.fern && !o.geometry.userData.listen) N.push(o.geometry); }); await Promise.all(N.map(async q => { try { q.userData.listen = (await Promise.all(q.userData.fern.map(i => g.parser.getDependency('accessor', i)))).map(a => a.array); } catch { /* ohne Listen bleibt die Figur fein */ } })); await figurRueck(g.scene, url); return g; };
const lade = async (url) => fernlisten(await loader.loadAsync(url), url);
const listenDran = (scene) => scene.traverse(o => {
  const g = o.geometry, L = o.isMesh && g.userData.listen; if (!L) return; delete g.userData.listen; const I = g.index.array, J = new I.constructor(I.length + L.reduce((s, l) => s + l.length, 0)), T = [[0, I.length]]; J.set(I); let ab = I.length; for (const l of L) { J.set(l, ab); T.push([ab, l.length]); ab += l.length; }
  g.setIndex(new THREE.BufferAttribute(J, 1)); g.setDrawRange(0, I.length); g.userData.figurfern = [T, FERNAB()];
});
function fernVor(r, s, kamera, geo) { const [T, ab] = geo.userData.figurfern, a = this.matrixWorld.elements, c = kamera.matrixWorld.elements, d = Math.hypot(a[12] - c[12], a[13] - c[13], a[14] - c[14]); let k = 0; while (k < ab.length && k < T.length - 1 && d > ab[k] - (this.fernstufe > k ? 0.8 : 0)) k++; this.fernstufe = k; if (k) geo.setDrawRange(...T[k]); }
function fernNach(r, s, kamera, geo) { if (this.fernstufe) geo.setDrawRange(0, geo.userData.figurfern[0][0][1]); }
// Außerdem mit großzügiger Hüllkugel: Wer hinter einem steht, wird nicht gezeichnet
export const inDerFerne = (figur) => figur.traverse(o => {
  if (!o.isSkinnedMesh) return; const g = o.geometry; if (g.userData.figurfern) { o.onBeforeRender = fernVor; o.onAfterRender = fernNach; } if (!g.boundingSphere) g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere.clone(); o.boundingSphere.radius = o.boundingSphere.radius * 1.5 + 0.6; o.frustumCulled = true;
});
// Etwas eigenes Licht: Gesichter bleiben auch im Schatten lesbar
const aufhellen = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.13;\n#include <opaque_fragment>'); };
const farbbild = (u) => bilder.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = leicht ? 2 : 4; return t; });
// Runenmagier: Modell und Farbbild zusammensetzen. slot = Schmuckstufe
export async function ladeMagier(name, skin, slot = 1) {
  const [g, map] = await Promise.all([form(name), farbbild(`assets/magier/${name}_${skin}${leicht ? '_mobil' : ''}.webp`)]), scene = SkeletonUtils.clone(g.scene); let m = null; const weg = [];
  scene.traverse(o => {
    if (!o.isMesh) return; if (o.name.startsWith('Schmuck') && o.name !== 'Schmuck' + slot) { weg.push(o); return; }
    const s = o.material; m ||= new THREE.MeshLambertMaterial({ map, normalMap: s.normalMap || null, emissiveMap: s.emissiveMap || null, emissive: s.emissiveMap ? GLUT[skin] ?? 0xffffff : 0, name: 'Runes' }); if (s.normalScale) m.normalScale.copy(s.normalScale); m.onBeforeCompile = aufhellen; m.customProgramCacheKey = () => 'magier';
    o.material = m; o.frustumCulled = false;
  });
  for (const o of weg) o.removeFromParent(); kuerzeBeine(scene, name); listenDran(scene);
  return { scene, clips: bewegungen(g), farbe: map, stoff: m, n: 0, neu: true };
}
// Prunk-Skin: ein eigenes Modell je Skin, Bilder und Bewegungen stecken darin
export async function ladePrunkskin(name, skin) {
  const key = prunkVon(name, skin); if (!key) throw new Error('kein Prunk-Skin'); const g = await lade(prunkDatei(key, leicht)); let haut = null;
  g.scene.traverse(o => { if (!o.isMesh) return; haut = o; o.frustumCulled = false; for (const t of ['map', 'normalMap', 'emissiveMap']) if (o.material[t]) o.material[t].anisotropy = leicht ? 2 : 4; });
  const weg = () => { for (const t of ['map', 'normalMap', 'emissiveMap']) { haut.material[t]?.dispose(); haut.material[t]?.source?.data?.close?.(); } haut.geometry.dispose(); haut.material.dispose(); };
  // Stabspitze: höchster Punkt, der am Knochen Staff hängt, gemessen von diesem Knochen aus (in Ruhelage sind alle Knochen ungedreht)
  const si = haut.skeleton.bones.findIndex(b => b.name === 'Staff'), J = haut.geometry.attributes.skinIndex, G = haut.geometry.attributes.skinWeight, P = haut.geometry.attributes.position, spitze = new THREE.Vector3(0, -9, 0);
  if (si >= 0) { for (let i = 0; i < P.count; i++) if (J.getX(i) === si && G.getX(i) > 0.9 && P.getY(i) > spitze.y) spitze.fromBufferAttribute(P, i); spitze.applyMatrix4(haut.skeleton.boneInverses[si]); spitze.y -= 0.10; }
  kuerzeBeine(g.scene, key); listenDran(g.scene); return { scene: g.scene, clips: bewegungen(g), prunk: key, spitze, weg, n: 0, neu: true };
}
// Beim Laufen kein Lidschlag aus der Bewegung: Sie dauert nur eine knappe Sekunde, die Figur würde ununterbrochen blinzeln. Das übernimmt blick.js
const bewegungen = (g) => (stimmeAb(g.animations), Object.fromEntries(g.animations.map(c => { if (c.name === 'Move') c.tracks = c.tracks.filter(t => !t.name.startsWith('Lid')); return [c.name, c]; })));
// Körper und Schmuck hängen an denselben Knochen: eine Knochentabelle genügt
export const eineHaut = (m) => { let s = null; m.traverse(o => { if (!o.isSkinnedMesh) return; if (s) { if (o.skeleton !== s) o.bind(s, o.bindMatrix); } else s = o.skeleton; }); };
const alt = (file) => loader.loadAsync(file).then(g => {
  g.scene.traverse(o => { if (o.isMesh) { const s = o.material, m = new THREE.MeshLambertMaterial({ color: s.color?.clone() ?? 0xffffff, map: s.map || null, vertexColors: !!(s.vertexColors || o.geometry.attributes.color), flatShading: !o.geometry.attributes.normal }); if (s.emissiveMap) { m.emissiveMap = s.emissiveMap; m.emissive.set(0xffffff); } o.material = m; o.frustumCulled = false; } });
  flacheFigur(g.scene);
  return { scene: g.scene, clips: Object.fromEntries(g.animations.map(c => [c.name, c])), n: 0 };
});
export function loadMage(file) {
  if (!cache.has(file)) {
    const [, name, skin] = file.match(/assets\/mages\/\w+\/(\w+?)_(\w+)\.glb$/) || [];
    const p = (name ? (prunkVon(name, skin) ? ladePrunkskin(name, skin) : ladeMagier(name, skin, SKINS.find(k => k.file === file)?.slot)).catch(e => { console.warn('Figur fehlt, bisheriges Modell:', file, e); return alt(file); }) : alt(file)).then(q => { q.file = file; return q; }, e => { cache.delete(file); throw e; });
    cache.set(file, p);
  }
  return cache.get(file);
}
// Farbbilder, die niemand mehr trägt: die letzten vier bleiben für schnelles Zurückblättern
let frei = [];
const nimm = (q) => { q.n++; frei = frei.filter(f => f !== q); }, gib = (q) => { if (q?.neu && --q.n <= 0) raeume(q); };
const raeume = (q) => { q.n = 0; frei = frei.filter(f => f !== q); frei.push(q); while (frei.length > 4) { const f = frei.shift(); cache.delete(f.file); if (f.weg) f.weg(); else { f.farbe.dispose(); f.stoff.dispose(); } } };

const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), E1 = new THREE.Euler(), P1 = new THREE.Vector3(), R1 = new THREE.Vector3(), R2 = new THREE.Vector3();
// boden(x, z): Bodenhöhe für Kreis und Spur der Prunk-Skins · sockel: Halbmesser des Bodenkreises (kleiner, wenn die Figur auf einem Sockel steht)
// Eine Figur, die ihren Skin wechseln kann. Bis das Modell geladen ist, bleibt die Gruppe leer (oder zeigt den alten Skin).
export class MageFigure {
  constructor(scale = 0.88) { this.root = new THREE.Group(); this.scale = scale; this.file = null; this.model = null; this.mixer = null; this.actions = {}; this.cur = null; this.attackT = 0; this.tempo = 1; this.arme = null; this.prunk = null; this.boden = null; this.sockel = 1.12; }
  set(file) {
    if (file === this.file) return; this.file = file;
    loadMage(file).then(src => {
      if (this.file !== file) { if (src.neu && !src.n) raeume(src); return; } // inzwischen wurde ein anderer Skin gewählt
      const t = this.cur ? this.cur.time : 0;
      if (this.model) { this.free(); this.root.remove(this.model); } this.quelle = src; if (src.neu) nimm(src);
      this.model = SkeletonUtils.clone(src.scene); eineHaut(this.model); inDerFerne(this.model); this.model.scale.setScalar(this.scale); this.root.add(this.model);
      this.stoff = null; if (src.prunk) { this.model.traverse(o => { if (o.isMesh) o.material = this.stoff = prunkStoff(o.material, src.prunk); }); this.prunk = new Prunk(src.prunk, { mass: this.sockel }); this.prunk.root.scale.setScalar(this.scale / 0.9); this.root.add(this.prunk.root); }
      this.mixer = new THREE.AnimationMixer(this.model); this.actions = {}; for (const [n, c] of Object.entries(src.clips)) this.actions[n] = this.mixer.clipAction(c);
      this.blick = src.neu ? new Blick(this.model, { kopf: this.kopf ?? 0 }) : null; this.arme = new Arme(this.model, src.spitze); this.liegt = false; this.geste = null; this.attackT = 0;
      this.cur = null; this.play(this.steh); if (this.cur) this.cur.time = t % this.cur.getClip().duration;
      if (this.prunk) { this.prunk.auftritt(); this.zeige('Auftritt'); }
    }).catch(() => { /* Datei fehlt: Figur bleibt, wie sie ist */ });
  }
  // echt: hinter der Figur steckt ein Mensch (Mitspieler, Spiegelbild). Sie steht dann ruhig (Clip Ruhe), die Gesten von Idle würden seinen eigenen Bewegungen widersprechen
  get steh() { return this.echt && this.actions.Ruhe ? 'Ruhe' : 'Idle'; }
  play(name, once = false) {
    const a = this.actions[name]; if (!a || (this.cur === a && !once)) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = true;   // bleibt am Ende stehen, bis die nächste Bewegung übernommen hat (sonst zuckt die Figur in die Grundhaltung)
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, 0.24, false);
    a.play(); this.cur = a;
  }
  attack() { this.geste = null; this.attackT = Math.max(0.3, (this.actions.Attack?.getClip().duration ?? 0.85) - 0.24); this.play('Attack', true); if (this.model) this.prunk?.stoss(this.spitze()); }
  // Zauber nur mit Armen und Oberkörper werfen (Mitspieler): die Beine laufen weiter
  wirf() { if (this.liegt) return; if (this.arme?.gut && this.actions.Attack) { this.arme.wirf(this.actions.Attack.getClip()); this.prunk?.stoss(this.spitze()); } else this.attack(); }
  // Spitze des Stabs in Weltmaßen (stab: echter Zauberstab eines Mitspielers, siehe mitstab.js)
  spitze() { if (this.stab?.g.visible) return this.stab.spitze(P1); const B = this.knochen(), o = this.quelle?.spitze ? B.Staff : B.Stern || B.Staff; if (!o) return null; o.updateWorldMatrix(true, false); return this.quelle?.spitze ? P1.copy(this.quelle.spitze).applyMatrix4(o.matrixWorld) : o.getWorldPosition(P1); }
  knochen() { if (this.bonesOf !== this.model) { this.bonesOf = this.model; this.bones = {}; this.model.traverse(o => { if (o.isBone) this.bones[o.name] = o; }); } return this.bones; }
  // Einmalige Geste (Winken, Jubel, Reden, Nicken …), danach geht es von selbst weiter. false: das Modell kennt sie nicht
  zeige(name) { const a = this.actions[name]; if (!a || this.liegt) return false; this.attackT = 0; this.geste = name; this.gesteT = a.getClip().duration - 0.24; this.play(name, true); return true; }
  // Umfallen und liegen bleiben. false: das bisherige Modell kann es nicht, dann kippt der Aufrufer die Figur
  tot(ja) {
    const a = this.actions.Fallen; if (!a) return false;
    if (ja && !this.liegt) { this.liegt = true; this.geste = null; this.attackT = 0; this.play('Fallen', true); a.clampWhenFinished = true; } else if (!ja && this.liegt) { this.liegt = false; this.play(this.steh); }
    return true;
  }
  // Blick auf einen Weltpunkt (nach update() und limbs() aufrufen); null: der Blick wandert
  schau(dt, ziel, fest = false) { if (this.blick && this.model) this.blick.nach(dt, this.liegt ? null : ziel, fest); }
  // Kopf und Arme folgen den echten Bewegungen des Spielers (nach update() aufrufen, siehe arme.js).
  // yawRel/pitch: Kopfdrehung gegenüber dem Körper und Neigung (Radiant, hoch = positiv) · h: Hände gegenüber den Augen im Raum der Figur
  limbs(dt, { yawRel = 0, pitch = 0, beuge = 0, ...h }) {
    const A = this.arme; if (!this.model || !A?.gut || this.liegt) return; const H = A.K.Head; A.lage(H, P1, Q1);
    A.stelle(dt, { ...h, beuge, neigung: pitch });
    // Kopf zuletzt: seine Drehung zählt gegenüber der ganzen Figur, egal wie sich der Oberkörper dreht
    Q1.premultiply(Q2.setFromEuler(E1.set(-pitch, yawRel, 0, 'YXZ'))); A.lage(H.parent, P1, Q3); H.quaternion.copy(Q3.invert().multiply(Q1));
    const S = A.K.Spell; if (S) { this.kugel = (this.kugel ?? 1) + ((h.haelt || A.hoch > 0.45 ? 0.001 : 1) - (this.kugel ?? 1)) * Math.min(1, dt * 9); S.scale.setScalar(this.kugel); }   // Leuchtkugel weicht dem Buch und der winkenden Hand
  }
  // Sitz auf dem Besen (nach limbs() aufrufen): Oberschenkel nach vorn über den Stiel, Unterschenkel nach hinten gezogen. Die Robe legt sich über die Knie, der Umhang weht nach hinten.
  // k = 0…1 wie weit aufgestiegen, v = 0…1 Fahrt, t = Zeit
  reite(k, v = 0.5, t = 0) {
    const A = this.arme; if (!this.model || !A || this.liegt || k <= 0) return; const B = this.knochen();
    const setz = (o) => { Q3.identity().slerp(Q2, k).multiply(Q1); A.lage(o.parent, P1, Q1); o.quaternion.copy(Q1.invert().multiply(Q3)); };
    const zeig = (o, c, x, y, z) => { if (!o || !c) return; A.lage(o, P1, Q1); const l = Math.hypot(x, y, z); R1.copy(c.position).normalize().applyQuaternion(Q1); R2.set(x / l, y / l, z / l); Q2.setFromUnitVectors(R1, R2); setz(o); };
    const kipp = (o, x, z) => { if (!o) return; A.lage(o, P1, Q1); Q2.setFromEuler(E1.set(x, 0, z, 'XYZ')); setz(o); };
    const w = Math.sin(t * 9) * 0.05 + Math.sin(t * 14.3) * 0.03, weh = 0.25 + 0.75 * v;
    for (const s of [-1, 1]) {
      const L = B['Leg' + s]; if (L) { A.lage(L, P1, Q1); const q = Math.sign(P1.x) || s; zeig(L, B['Knee' + s], q * 0.40, -0.62, 0.68); zeig(B['Knee' + s], B['Foot' + s], q * -0.06, -0.72, -0.69); }
      kipp(B['RockV' + s], -0.92 + w * weh * 0.6, 0); kipp(B['RockH' + s], 0.42 + (0.30 + w * 1.4) * weh, 0); const S = B['RockS' + s]; if (S) { A.lage(S, P1, Q1); kipp(S, 0.12 * weh, (Math.sign(P1.x) || s) * (0.42 + w * weh)); }
    }
    kipp(B.Train, 0.30 + 0.62 * weh + w * 1.2 * weh, 0); if (B.Umh2) kipp(B.Umh2, (0.16 + Math.sin(t * 9 - 1.1) * 0.10) * weh, 0); if (B.Umh3) kipp(B.Umh3, (0.10 + Math.sin(t * 9 - 2.2) * 0.14) * weh, 0);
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
    if (h > 0.01 && this.cur && this.attackT <= 0) this.cur.timeScale = 0.35; else if (this.cur) this.cur.timeScale = this.cur === this.actions.Move ? this.tempo : 1;   // Beine in der Luft fast still
  }
  // moving: läuft die Figur gerade?
  update(dt, moving = false) {
    if (!this.mixer) return;
    this.blick?.vor(); this.arme?.vor();
    if (this.liegt) { /* bleibt liegen */ }
    else if (this.geste && !moving) { this.gesteT -= dt; if (this.gesteT <= 0) { this.geste = null; this.play(this.steh); } }
    else if (this.attackT > 0) { this.geste = null; this.attackT -= dt; if (this.attackT <= 0) this.play(moving ? 'Move' : this.steh); }
    else { this.geste = null; this.play(moving ? 'Move' : this.steh); }
    this.mixer.update(dt); this.blick?.merke(); this.arme?.merke();
    this.prunk?.update(dt, { boden: this.boden, stoff: this.stoff, amBoden: !(this.airH > 0.05), lebt: !this.liegt });
  }
  dispose() { this.root.removeFromParent(); this.free(); this.file = null; }
  // Knochen-Textur der bisherigen Figur freigeben
  free() { this.model?.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.prunk?.dispose(); this.prunk = null; this.stoff?.dispose(); this.stoff = null; gib(this.quelle); this.quelle = null; }
}
