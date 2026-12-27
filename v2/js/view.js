import { dress, texture } from '../../sternensiegel/combat.js';
// Darstellung der Simulation: animierte Kreaturen, Geschosse, Beute, Truhen, Zonen, Effekte.
import * as THREE from 'three';
import { SCHLEIER } from './luft.js';
import { todesnebel } from './wetter.js';
import { hatHimmel, istLeicht } from './himmel.js';
import { RuneBridge } from './rune-bridge.js';
import { GLOW, makeTextSprite } from './fx.js';
import { hatMH } from './morgenhain.js';
import { PROJ_STYLE, spellFx, boomFx } from './spellfx.js';
import { Auftritte } from './auftritt.js';
import { Wiederkehr } from './wiederkehr.js';
import { spawnCreature, instantiate, lib, creatures } from './assets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENEMY_KEYS, ENEMIES, PROJ, PROJ_KEYS, PICK_KEYS } from './sim.js';
import { NEU_KEYS } from './zauberwesen.js';
import { seltenheit, ELEMENT, SPELLS } from './spells.js';
import { sfx } from './audio.js';
import { bosswerk, augenfrei } from './bosswerk.js';
import { werkDa } from './sternenwerk.js';
import { Balken } from './anzeigen.js';
import { Beutestueck, Rubinstueck, PICK_ART, Fundstueck, FUND, fundDa } from './beute.js';
import { hinten, verborgen, taktBei, knochenVon } from './scenegraph.js';
import { beginne, schritt, ruck } from './sterben.js';
import { Truhen } from './truhen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
const MUSTER = { balken: null };
function glow(color, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity })); s.scale.setScalar(size); return s; }
const lerpAngle = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

// Waldriese: beim Wurf liegt der Felsbrocken zwischen seinen Händen, bis der Host ihn als Geschoss losschickt
const FELS = 2.3, HAND = ['Hand-1', 'Hand1'], H1 = new THREE.Vector3(), H2 = new THREE.Vector3();
function felsInHand(view, v) {
  const t = v.st === 2 && v.cur && v.cur === v.actions.Attack_Wurf ? v.cur.time : -1, an = t > 0.3 && hatMH('Felsbrocken');
  if (v.fels) v.fels.visible = an; if (!an) return;
  if (!v.fels) { v.fels = instantiate('MH_Felsbrocken'); v.root.add(v.fels); v.haende = HAND.map(n => v.model.getObjectByName(n)); }
  if (!v.haende[0] || !v.haende[1]) { v.fels.visible = false; return; }
  v.haende[0].getWorldPosition(H1); v.haende[1].getWorldPosition(H2); v.root.updateWorldMatrix(true, false);
  v.fels.position.copy(v.root.worldToLocal(H1.lerp(H2, 0.5))); v.fels.scale.setScalar(Math.min(1, (t - 0.3) / 0.12) * FELS); v.fels.rotation.set(t * 2, 0.6, 0);
}
// Größe und Animationen je Kreatur. clips: idle, walk, run, attack, death
// ausklang: Angriffsclip nach dem Treffer zu Ende spielen; tempo: Clip-Tempo je Angriff (sonst 1.2), so gewählt, dass der Hieb im Clip auf den Schaden im sim fällt;
// dis0: Beginn des Auflösens beim Tod, aufprall: Zeitpunkt, zu dem der Körper in der Sterbebewegung aufschlägt (Staub), fall: siehe updateDeath
export const LOOK = {
  wolf: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: 'Death', hit: 'Hit', alt: ['Attack', 'Attack2'], bar: 1.3, runSpeed: 1.7 },
  spider: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: 'Death', hit: 'Hit', bar: 0.95, runSpeed: 1.6, ausklang: true, dis0: 1.15, aufprall: 0.74 },
  wasp: { s: 0.9, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: 'Death', hit: 'Hit', bar: 1.6, ausklang: true, dis0: 1.15, fall: [0.1, 0.75], aufprall: 0.86 },
  snake: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: 'Death', hit: 'Hit', bar: 1.35, ausklang: true, dis0: 1.15, aufprall: 0.72 },
  rat: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: 'Death', hit: 'Hit', alt: ['Attack', 'Attack2'], bar: 1.05, runSpeed: 1.5, ausklang: true, tempo: { Attack: 1.49, Attack2: 1.49 }, dis0: 1.15, aufprall: 0.72 },
  orc: { s: 0.9, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', death: 'Death', hit: 'Hit', attacks: ['Attack', 'Attack_Rueckhand', 'Attack_Faustfall', 'Attack_Wurf', 'Attack_Peitsche', 'Attack_Sprung', 'Attack_Kopfstoss', 'Attack_Sturm', 'Attack_Konter', 'Attack_Dreier', 'Attack_Drehhieb', 'Attack_Trank', 'Attack_Stampf', 'Taumel', 'Schrei', 'Erwachen'], bar: 0, bossBar: 7.6, hitPause: 2.5, ausklang: true, tempo: { Taumel: 1 }, dis0: 2.9, aufprall: 2.2, tick: felsInHand },
  deer: { s: 0.34, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack_Headbutt', death: 'Death', graze: 'Eating', bar: 1.6 },
  stag: { s: 0.44, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack_Headbutt', death: 'Death', graze: 'Eating', bar: 2.0 },
  fox: { s: 0.2, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', bar: 0.45, runSpeed: 1.35 },
  frog: { s: 0.09, idle: 'Idle', walk: 'Walk', run: 'Jump', attack: 'Attack', death: 'Death', bar: 0.25 },
};
// Meter, um die der Körper am Ende seiner Sterbebewegung noch über dem Boden hinge (siehe updateDeath)
const LIEGT = { spider: 0.03, fox: 0.14, orc: 0.1, eisskorpion: 0.16, koloss: 0.2, witwe: 0.45, kumpel: 0.06, skorpion: 0.1, mimic: 0.13, mumie: 0.14, sandskorpion: 0.13, fennek: 0.05, imp: 0.2 };
const DMG_COLORS = ['#ffe9c0', '#ffb060', '#9fd0ff', '#c8f6ff', '#9aff7a', '#d09aff'];
const PROJ_LOOK = { glut: [0xff7a20, 0.5, 2], eis: [0xa8ecff, 0.4, 1], feuerball: [0xff7a20, 1.0, 4], funke: [0xffa040, 0.5, 2], lanze: [0x8fe4ff, 0.6, 2], schatten: [0xa060e0, 0.6, 2], arkan: [0xd09aff, 0.45, 1], gift: [0x9aff3a, 0.9, 2], fels: [0x8a7a6a, 0, 0],
  dorn: [0x7ae06a, 0.35, 1], phoenix: [0xffa030, 0.85, 3], speer: [0xbff0ff, 0.9, 2], kugel: [0x9ad0ff, 1.7, 2], klinge: [0xcfe8ff, 0.9, 1], kaefer: [0xc8ff5a, 0.4, 1], pfeil: [0xe8d8b0, 0.18, 1] };
// Zonen am Boden: Farbe, Deckkraft der Scheibe, Partikel pro Sekunde
const ZONE_LOOK = { heil: [0x6aff8a, 0.3, 14], gift: [0x9aff3a, 0.42, 14], brand: [0xd0501a, 0.4, 14], blizzard: [0x8fc8e0, 0.22, 34], wolke: [0x3f8a34, 0.28, 11], ranken: [0x3f9a3a, 0.4, 8], zeit: [0xd09aff, 0.1, 10], falle: [0xd09aff, 0, 0], turm: [0xd09aff, 0, 4], fwall: [0xff7a20, 0, 26], eiswall: [0xbfeaff, 0, 0] };
const NEBELSCHEIN = [null, [0.42, 0.95, 0.62], [0.45, 0.80, 1.0], [0.30, 1.0, 0.80], [1.0, 0.72, 0.28], [1.0, 0.34, 0.12]];   // Glimmen in den Schwaden
const NEBELFARBE = [null, 0x8fae9c, 0x9fbfd6, 0x7f9a9a, 0xc9a26c, 0x9a5a48];
const KAMPFART = [null, 'natur', 'eis', 'erz', 'sand', 'glut'];   // Stoff der Bodenzeichen je Ebene (bosswerk.js)
let THORNS = null, TRAP = null;
function thornGeo() { if (THORNS) return THORNS; const parts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + (i % 2) * 0.3, r = 0.35 + (i % 3) * 0.3, h = 0.5 + (i % 4) * 0.22; const c = new THREE.ConeGeometry(0.07, h, 4).translate(0, h / 2, 0).rotateZ(((i % 3) - 1) * 0.35).translate(Math.cos(a) * r, 0, Math.sin(a) * r); parts.push(c); } THORNS = mergeGeometries(parts); return THORNS; }
function trapGeo() { if (TRAP) return TRAP; TRAP = mergeGeometries([new THREE.RingGeometry(0.95, 1.1, 28), new THREE.RingGeometry(0.4, 0.5, 6), new THREE.RingGeometry(0.62, 0.68, 3)]).rotateX(-Math.PI / 2); return TRAP; }

// Auflösen besiegter Gegner: Der Körper zerfällt entlang eines Rauschmusters von unten nach oben, die Kante glüht in der Zauberfarbe.
// Der Shader hängt von Anfang an am Material (uDis = 0 heißt: nichts passiert), damit beim ersten Tod nichts nachgeladen werden muss.
export function dissolvable(m, geo, saum = null) {   // saum = [Farbe, Stärke]: feiner Lichtsaum an den Umrissen, damit große Gegner sich vom Hintergrund abheben
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox, h = Math.max(1e-4, bb.max.y - bb.min.y);
  const u = m.userData.dis = { uTon: { value: new THREE.Color(0) }, uDis: { value: 0 }, uDisCol: { value: new THREE.Color(0xffd080) }, uDisBox: { value: new THREE.Vector3(bb.min.y, h, 7 / h) }, ...(saum && { uSaum: { value: new THREE.Color(saum[0]).multiplyScalar(saum[1]) } }) };
  const vor = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null, schluessel = vor ? m.customProgramCacheKey.call(m) : '';   // vorhandene Zusätze der Ebene bleiben erhalten
  m.onBeforeCompile = (sh, r) => {
    vor?.call(m, sh, r); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDisP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDisP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uDis; uniform vec3 uTon; uniform vec3 uDisCol; uniform vec3 uDisBox; varying vec3 vDisP; ${saum ? 'uniform vec3 uSaum;' : ''}
      float disH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float disN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(disH(i), disH(i + vec3(1,0,0)), f.x), mix(disH(i + vec3(0,1,0)), disH(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(disH(i + vec3(0,0,1)), disH(i + vec3(1,0,1)), f.x), mix(disH(i + vec3(0,1,1)), disH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float disE = 1.0;
      if (uDis > 0.0) { disE = disN(vDisP * uDisBox.z) * 0.55 + clamp((vDisP.y - uDisBox.x) / uDisBox.y, 0.0, 1.0) * 0.45 - uDis * 1.08; if (disE < 0.0) discard; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uTon;' + (saum ? '\n  { float sk = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0); totalEmissiveRadiance += uSaum * sk * sk * sk * (0.75 + 0.25 * normal.y); }' : ''))   // Aufblitzen und Frost liegen über dem ganzen Körper, nicht nur auf den Leuchtstellen der Textur
      .replace('#include <dithering_fragment>', `if (uDis > 0.0 && disE < 0.09) gl_FragColor.rgb = mix(gl_FragColor.rgb, uDisCol * 1.6 + 0.25, 1.0 - disE / 0.09);
      #include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => 'aufloesen' + (saum ? 'saum' : '') + schluessel;
}

// Truhen bekommen die Holztextur des Dorf-Pakets (die Modelle bringen dafür passende Koordinaten mit). In Ebene 1 stehen
// die Morgenhain-Truhen an ihrer Stelle in lib (eigene Stoffe): dann erst in der nächsten Ebene, die diese Truhen braucht
// Netze einer Truhe: nah, Zwischenstufe, Ferne. Alle auf denselben Ecken, die gröberen mit den Dreieckslisten aus der _fern.bin. Ohne Liste bleibt das nahe Netz.
function truhenNetze(g) {
  if (g.userData.truhe) return g.userData.truhe; const F = g.userData.fern; if (!F || !g.index) return [g, g, g]; if (!g.boundingSphere) g.computeBoundingSphere();
  const netz = (I) => { if (!I?.length) return null; const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, a); n.setIndex(new THREE.BufferAttribute(I, 1)); n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; return n; }, m = netz(F[0]) || g;
  return g.userData.truhe = [g, m, netz(F[1]) || m];
}
const TRUHE_AB = [[16, 32], [9, 20]];   // Umschaltabstände in Metern: PC, Quest
let chestWoodDone = false;
function chestWood() {
  if (chestWoodDone || !lib.Truhe_Korpus || lib.Truhe_Korpus.hd) return;
  let wood = null; for (const e of Object.values(lib)) for (const p of e.parts) if (p.mat.name === 'MI_WoodTrim') wood = p.mat;
  if (!wood) return; chestWoodDone = true; const m = wood.clone(); m.color.set(0xd8b890); m.name = 'Truhe_Holz_Textur';
  m.side = THREE.DoubleSide; m.userData.shared = true;
  for (const k of ['Truhe_Korpus', 'Truhe_Deckel']) for (const p of lib[k]?.parts || []) { if (p.mat.name === 'Truhe_Holz') p.mat = m; else { p.mat.side = THREE.DoubleSide; if (p.mat.name === 'Truhe_Gold') { p.mat.color.set(0xf0b030); p.mat.emissive.set(0x6a4208); p.mat.emissiveIntensity = 1; } } }
}

// Ebenen melden das Aussehen eigener Gegner, Geschosse und Effekte an (siehe levels.js)
const FX_EXT = {};
export function registerLooks(defs) { Object.assign(LOOK, defs); }
export function registerProjLooks(defs) { Object.assign(PROJ_LOOK, defs); }
const VORAB = new Map(); export function registerMuster(ebene, name, fn) { VORAB.set(name, { ebene, fn, netz: null }); } // Netze, die erst mitten im Kampf entstehen: ihr Shader wird schon beim Laden übersetzt
export function registerFx(kind, fn) { FX_EXT[kind] = fn; } // fn(view, ev) für Ereignisse { t: 'fx', k: kind }

// Weicher Schatten unter den Gegnern (eine Textur für alle, bleibt über alle Runs bestehen)
const shadowTexture = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
const _gegen = new THREE.Quaternion();
const _ziel = new THREE.Vector3();
const SHADOW = { mat: new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) };
// Strich im Lebensbalken der Bosse: goldene Raute mit Edelstein, im Shader gezeichnet (scharf in jeder Entfernung)
const STRICH = { geo: new THREE.PlaneGeometry(0.42, 0.62), mat: () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, an: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 u; uniform float t, an; void main(){ vec2 p = abs(u); float w = fwidth(u.x) * 1.2, stab = max(p.x - 0.013, p.y - 0.165), raute = (p.x * 1.25 + abs(p.y - 0.185)) - 0.075, stein = (p.x * 1.25 + abs(p.y - 0.185)) - 0.042, g = min(stab, raute);
    float a = smoothstep(w, -w, g), rand = smoothstep(w, -w, g - 0.013), l = 0.55 + 0.45 * smoothstep(-0.05, 0.05, u.y * sign(u.y) - 0.185 - u.x); vec3 gold = mix(vec3(0.55, 0.32, 0.08), vec3(1.0, 0.86, 0.46), l), st = mix(vec3(0.75, 0.90, 1.0), vec3(1.0, 0.32, 0.10), an) * (0.75 + 0.35 * sin(t * (3.0 + an * 5.0)) + 0.5 * smoothstep(0.02, 0.0, length(vec2(u.x + 0.012, p.y - 0.197))));
    vec3 c = mix(vec3(0.05, 0.02, 0.02), gold, a); c = mix(c, st, smoothstep(w, -w, stein)); float schein = exp(-length(vec2(u.x, max(0.0, p.y - 0.17))) * 15.0) * (0.25 + 0.75 * an) * (0.8 + 0.2 * sin(t * 6.0)); gl_FragColor = vec4(mix(mix(vec3(1.0, 0.85, 0.5), vec3(1.0, 0.45, 0.15), an), c, rand), max(rand, schein * 0.75));
    #include <colorspace_fragment>
  }` }) };
const BAR = new THREE.PlaneGeometry(1, 0.09).translate(0.5, 0, 0), RAY = new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true).translate(0, 0.5, 0);

const HUELLE = { schild: 'Huelle_Schild', schleier: 'Huelle_Schleier', stein: 'Huelle_Stein' };   // Schutzzauber
export class View {
  constructor(ctx, layout, world) {
    this.ctx = ctx; this.scene = ctx.scene; this.L = layout; this.world = world;
    this.enemies = new Map(); this.projs = new Map(); this.predicted = new Map(); this.picks = new Map(); this.fliegend = []; this.zones = [];
    this.time = 0; this.bossId = null; this.buffs = [];
    this.ruhe = ctx.ruhe || 1;   // so viel länger holen gewöhnliche Gegner auf dieser Schwierigkeit aus (progress.js); Bosse behalten ihren Takt
    this.runeFX = new RuneBridge(this);
    this.bw = bosswerk(this);   // Angriffe des Kampfsystems (bosskampf.js)
    // Schatten unter allen Gegnern in einem Aufruf
    const sch = this.schatten = new THREE.InstancedMesh(SHADOW.geo, SHADOW.mat, 160); sch.instanceMatrix.array.fill(0); sch.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sch.count = 0; sch.renderOrder = 1; sch.frustumCulled = false; sch.matrixAutoUpdate = false; this.scene.add(sch);
    this.barGeo = BAR; this.rayGeo = RAY;
    this.buildChests(); this.auftritte = new Auftritte(this); this.wieder = new Wiederkehr(this);
  }

  buildChests() {
    this.chests = {}; this.truhen = new Truhen(this.scene, { leicht: istLeicht(), ebene: this.ctx.ebene, hoehe: this.L.heightAt });   // Rütteln, Deckel, Goldregen (truhen.js)
    chestWood();
    const H = this.L.heightAt;
    for (const c of [...(this.L.chests || []), this.L.bossChest].filter(Boolean)) {
      const g = new THREE.Group(); g.position.set(c.x, c.y ?? H(c.x, c.z), c.z); g.rotation.y = c.rot;
      let body, lid;
      if (this.L.chestKit && lib[this.L.chestKit]) {
        // Truhe einer Ebene (z. B. Raureif): Teile mit Bewegung „deckel“ bilden den Deckel, gedreht um ihren Drehpunkt
        body = instantiate(this.L.chestKit, { still: true }); lid = new THREE.Group(); const parts = [];
        body.traverse(o => { if (o.isMesh && (o.userData.mov?.bew === 'deckel' || (this.L.chestLid && o.name === this.L.chestLid))) parts.push(o); });   // chestLid: Deckel als benannter Teil (z. B. SG_Truhe_Teil0)
        if (parts.length) { lid.position.copy(parts[0].userData.mov.piv); for (const m of parts) { lid.add(m); m.position.sub(lid.position); } }
      } else { body = instantiate('Truhe_Korpus'); lid = instantiate('Truhe_Deckel'); lid.position.set(0, 0.4, -0.28); }
      g.add(body, lid); g.scale.setScalar(1.08);
      const boss = c.id === this.L.bossChest?.id;
      const gl = glow(boss ? 0xff4040 : 0xffd060, 1.5, 0.7); gl.position.y = 0.6; g.add(gl);
      this.scene.add(g);
      const netze = []; for (const w of [body, lid]) w.traverse(o => { if (o.isMesh) { const N = truhenNetze(o.geometry); if (N[2] !== o.geometry) netze.push([o, N]); } });
      this.chests[c.id] = { g, body, lid, gl, netze, fern: 0, drin: !!(c.house || c.tower), stufe: 0, opened: false, locked: boss, openT: -1 }; this.truhen.neu(this.chests[c.id], { boss, fest: c.y != null });
    }
    this.truhen.sammle(g => truhenNetze(g)[2]);
  }

  // ------------------------------------------------------------ Schnappschuss
  applySnapshot(s) {
    this.fogR = s.fog || 0;
    const seen = new Set(); let neu = false;
    for (const a of s.e) {
      const id = a[0], ki = a[1], x = a[2], y = a[3], z = a[4], rot = a[5], hp = a[6], st = a[7], wind = a[8], flags = a[9], atk = a[10];   // einzeln gelesen: Zerlegen erzeugt je Gegner und Bild Müll
      seen.add(id);
      let v = this.enemies.get(id);
      if (!v) { if (neu && this.time > 1 && Math.hypot(x - this.auge.x, z - this.auge.z) > 40) continue; neu = true; v = this.createEnemy(id, ENEMY_KEYS[ki], x, y, z, rot); }   // ferne Gruppen entstehen nacheinander, je Bild höchstens einer, damit nichts ruckelt
      v.tx = x; v.ty = y; v.tz = z; v.trot = rot; v.hp = hp; v.st = st; v.wind = wind / 100; v.mv = flags & 1; v.slow = !!(flags & 2); v.run = !!(flags & 4); v.stun = !!(flags & 8); v.atk = atk; v.missing = 0;
      v.curse = !!(flags & 16); v.mark = !!(flags & 32); v.rooted = !!(flags & 64); v.burn = !!(flags & 128); v.poison = !!(flags & 256); v.halt = !!(flags & 512); v.furcht = !!(flags & 1024);
    }
    for (const [id, v] of this.enemies) if (!seen.has(id) && v.gone == null) { v.missing = (v.missing || 0) + 1; if (v.missing > 3) v.gone = v.dead ? 1.2 : 0.01; }
    const pseen = new Set(), mySlot = this.ctx.mySlot();
    for (const a of s.p) {
      const [id, ki, x, y, z, vx, vy, vz, slot, cid] = a;
      pseen.add(id);
      let v = this.projs.get(id);
      if (!v) { if (cid && slot === mySlot && this.predicted.has(cid)) { v = this.predicted.get(cid); this.predicted.delete(cid); } else v = this.createProj(PROJ_KEYS[ki], x, y, z); this.projs.set(id, v); }
      v.sx = x; v.sy = y; v.sz = z; v.vx = vx; v.vy = vy; v.vz = vz;
    }
    for (const [id, v] of this.projs) if (!pseen.has(id)) { if (v.st) v.st.hit(v.mesh.position.clone(), v, this.ctx.fx, this.ctx.beams, this.L.heightAt); this.scene.remove(v.mesh); this.projs.delete(id); }
    const kseen = new Set();
    for (const a of s.k) {
      const [id, ki, x, y, z, q, sp] = a; if (this.genommen?.has(id)) continue; kseen.add(id);   // genommen: schon selbst aufgehoben, liegt nur noch für die Mitspieler da
      let v = this.picks.get(id);
      if (!v) { v = this.createPick(PICK_KEYS[ki], q, sp); v.mesh.position.set(x, y, z); this.picks.set(id, v); }
      v.tx = x; v.ty = y; v.tz = z;
    }
    for (const [id, v] of this.picks) if (!kseen.has(id)) { this.fliegend.push(v); this.picks.delete(id); }
    this.runeFX.wesen(s.w || []); this.zeitsteht = (s.w || []).some(w => NEU_KEYS[w[1]] === 'weltenstille') ? 0.12 : 1;
  }

  createEnemy(id, key, x, y, z, rot) {
    const look = LOOK[key], def = ENEMIES[key];
    const c = spawnCreature(key);
    const root = new THREE.Group(); root.add(c.root); c.root.scale.setScalar(look.s); if (look.lift) c.root.position.y = look.lift; // schwebende Gegner
    root.position.set(x, y, z); root.rotation.y = rot;
    const v = { id, key, def, look, root, model: c.root, mixer: c.mixer, actions: c.actions, mats: c.mats, shs: def.radius * 3.2, cur: null, tx: x, ty: y, tz: z, trot: rot, hp: 100, st: 8, t: Math.random() * 10, flashT: 0, tint: -1, lastSt: -1, grazeT: Math.random() * 8,
      // Was erst im Lauf dazukommt, steht von Anfang an da: gleiche Bauart für alle (siehe gleiche in sim.js)
      lx: x, lz: z, wx: 0, wz: 0, gehT: 0, vorT: 0, lag: 0, missing: 0, shx: 1e9 + 0.5, shz: 1e9 + 0.5, shy: undefined, wind: 0, mv: 0, slow: false, run: false, stun: false, atk: 0, curse: false, mark: false, rooted: false, burn: false, poison: false, halt: false, furcht: false, air: false, dead: undefined, gone: undefined, die: undefined,
      spawnClip: undefined, holdT: undefined, h: 0, tall: false, hang: null, bar: undefined, fill: undefined, barW: undefined, balken: undefined, bossBar: undefined, bossFill: undefined, bossW: undefined, bossStrich: undefined, skel: undefined, takt: null, swung: undefined, hieb: undefined, altClip: undefined, atkClip: undefined, nAtk: undefined, hitT: undefined, hitAt: undefined, hitClip: undefined, blitzAt: undefined, fxSt: undefined, sign: undefined, marker: undefined, killEl: undefined, stoss: undefined, zorn: undefined, glimm: undefined };
    for (const m of c.mats) m.userData.base = m.emissive.clone();
    c.root.traverse(o => { if (o.isMesh) { dissolvable(o.material, o.geometry, look.saum); if (def.boss) o.frustumCulled = false; } });
    // look.spawn: wer erst während der Ebene erscheint (nicht beim Laden), spielt einmal seinen Auftritt (Mumie steigt aus dem Sarg …)
    if (look.spawn && this.time > 3 && c.actions[look.spawn]) { v.spawnClip = look.spawn; v.holdT = c.actions[look.spawn].getClip().duration; }
    const bx = c.box.getSize(V()); v.h = bx.y * look.s; v.tall = bx.y > Math.max(bx.x, bx.z) * 0.95;
    v.hang = { r: Math.min(0.8, Math.max(0.2, Math.max(bx.x, bx.z) * look.s * 0.36)), steht: !def.boss && !v.tall && !look.lift && !def.fly, x: 0, z: 0, gx: 0, gz: 0 };
    if (look.bar) {
      const w = 0.8, { bar, fill, balken } = this.makeBar(w); bar.visible = false; bar.position.y = look.bar + 0.35; root.add(bar);
      v.bar = bar; v.fill = fill; v.barW = w; v.balken = balken;
    }
    if (def.boss) {
      // Großer Lebensbalken mit Namen über dem Boss (kommt wie alles aus dem Schnappschuss, also bei allen Spielern gleich)
      const w = 3.2, h = look.bossBar ?? ((c.box.max.y - c.box.min.y) * look.s + 0.5), { bar, fill, strich, balken } = this.makeBossBar(w, def.name, def.phasen);
      bar.position.y = h; bar.visible = false; root.add(bar);
      v.bossBar = bar; v.bossFill = fill; v.bossW = w; v.bossStrich = strich; v.balken = balken;
    }
    if (def.mini) {
      // Miniboss: kleinerer Balken mit Namen in Silber, ohne Strich (es gibt keine zweite Phase)
      const w = 2.1, { bar, fill, balken } = this.makeBossBar(w, def.name, 0, true);
      bar.position.y = look.bossBar ?? v.h + 0.5; bar.visible = false; root.add(bar); v.bossBar = bar; v.bossFill = fill; v.bossW = w; v.balken = balken;
    }
    if (def.boss) this.bossId = id;
    if (v.spawnClip) this.play(v, v.spawnClip, 0, true); else this.play(v, look.idle, 0);
    this.scene.add(root);
    this.enemies.set(id, v); this.auftritte.neu(v);   // wer mitten im Spiel dazukommt, bricht aus dem Boden oder verdichtet sich aus Laub und Schnee (auftritt.js)
    return v;
  }

  // Figur entfernen und freigeben, was nur ihr gehört (Knochen-Textur, Namensschild)
  dropEnemy(v) {
    this.scene.remove(v.root); v.mixer.stopAllAction(); v.mixer.uncacheRoot(v.model);
    v.root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); o.userData.dispose?.(); });
  }

  // ---------------------------------------------------------------- Sterben
  // Ablauf: Treffer (kurzer Blitz, Ruck in Stoßrichtung) -> Zusammenbruch mit dem Schwung aus Lauf und Treffer -> Aufschlag -> kurz liegen ->
  // Auflösen in Glut der Zauberfarbe. Schwung, Drehung und Aufschlag stehen in sterben.js; Bosse brauchen länger und beben dabei.
  startDeath(v) {
    const B = !!v.def.boss, clip = !!v.actions[v.look.death];
    v.die = { t: 0, boss: B, clip, hit: B ? 0.55 : 0.16, fall: B ? 1.5 : 0.5, dis0: clip && (v.look.dis0 || v.look.liegen || v.look.tod) || (B ? 1.5 : clip ? 0.9 : 0.36), dis: B ? 1.9 : 0.85, y0: v.model.position.y, dir: Math.random() < 0.5 ? 1 : -1, puff: false, burst: 0,
      col: new THREE.Color(ELEMENT[v.killEl]?.color ?? 0xffd080) };
    if (v.bar) v.bar.visible = false; if (v.bossBar) v.bossBar.visible = false; if (v.marker) v.marker.visible = false;
    for (const m of v.mats) if (m.userData.dis) { m.userData.dis.uTon.value.setScalar(0.2); m.userData.dis.uDisCol.value.copy(v.die.col); }
    if (v.fels) v.fels.visible = false;
    beginne(v, v.die, clip ? v.actions[v.look.death].getClip().duration : 0);
    if (clip) this.play(v, v.look.death, 0.12, true, v.die.tempo);
    const c = v.root.position.clone(); c.y += v.h * 0.5 + v.die.y0;
    this.ctx.fx.emit(c, B ? 70 : 22, v.die.col.getHex(), { speed: B ? 5 : 3, life: 0.5, drag: 3 });
    if (B) this.ctx.shake(0.6);
  }
  // Gefälle des Bodens unter einer Figur (Höhe je Meter nach +x und +z), neu nach jeweils 8 cm Weg. Stufen und Kanten zählen nicht.
  gefaelle(v) {
    const g = v.hang, x = v.root.position.x, z = v.root.position.z; if (g.px != null && Math.abs(x - g.px) + Math.abs(z - g.pz) < 0.08) return g;
    const H = this.L.heightAt, r = g.r, steig = (d) => Math.abs(d) > r * 1.7 ? 0 : d / (2 * r);
    g.px = x; g.pz = z; g.gx = steig(H(x + r, z) - H(x - r, z)); g.gz = steig(H(x, z + r) - H(x, z - r)); return g;
  }
  // Am Hang: Vierbeiner, Krabbler und Schlangen legen sich in die Neigung des Bodens, sonst stecken vorn die Pfoten in der Erde und hinten
  // schweben sie. Aufrechte, Flieger und Bosse bleiben gerade; wer besiegt daliegt (liegt), folgt immer dem Boden.
  neige(v, dt, liegt = false) {
    const neu = v.hang.px == null, g = this.gefaelle(v); if (!liegt && !g.steht) return;
    const s = Math.sin(v.root.rotation.y), c = Math.cos(v.root.rotation.y), k = neu ? 1 : Math.min(1, dt * (liegt ? 4 : 7));
    g.x += (-Math.atan(g.gx * s + g.gz * c) - g.x) * k; g.z += (Math.atan(g.gx * c - g.gz * s) - g.z) * k; v.model.rotation.x = g.x; v.model.rotation.z = g.z;
  }
  // Gibt true zurück, wenn die Figur entfernt werden kann
  updateDeath(v, dt) {
    const d = v.die, fx = this.ctx.fx, ease = (x) => x * x * (3 - 2 * x); d.t += dt;
    // Wer im Flug stirbt, stürzt zu Boden
    // (look.fall = [Beginn, Dauer], passend zur eigenen Sterbebewegung)
    if (d.boss || v.look.fall) { const gy = this.L.heightAt(v.root.position.x, v.root.position.z), [t0, T] = v.look.fall || [0.25, 1]; d.fy ??= v.root.position.y; if (d.fy > gy + 0.05) { const k = Math.max(0, Math.min(1, (d.t - t0) / T)); v.root.position.y = d.fy + (gy - d.fy) * k * k; } }
    const total = d.dis0 + d.dis, L = this.L, auf = schritt(v, d, dt, L), mitte = (h = 0) => { const p = v.root.position.clone(); p.x += d.ox; p.z += d.oz; p.y += h; return p; };   // mitte: wo der Körper wirklich liegt
    // Bewegung läuft aus (eigene Sterbebewegung läuft normal weiter)
    v.mixer.update(d.clip ? dt : dt * Math.max(0, 1 - d.t / d.hit));
    if (d.clip) {
      this.neige(v, dt, true);
      // look.sinkt = [Beginn, Dauer]: Wer schwebt (look.lift), fällt mit seiner Sterbebewegung bis zum Boden. LIEGT: Wer sonst nur auf
      // Schwanz, Zunge oder Schere läge, sinkt gegen Ende der Bewegung so weit ein, dass der Körper aufliegt
      v.model.position.y = d.y0;
      if (v.look.sinkt) { const k = Math.max(0, Math.min(1, (d.t - v.look.sinkt[0]) / v.look.sinkt[1])); v.model.position.y = d.y0 * (1 - k * k); }
      else if (LIEGT[v.key]) { const a = v.actions[v.look.death], k = Math.max(0, Math.min(1, (a.time / a.getClip().duration - 0.45) / 0.5)); v.model.position.y = d.y0 - LIEGT[v.key] * ease(k); }
    }
    // Treffer: Aufblitzen klingt ab
    const fl = Math.max(0, 1 - d.t / (d.boss ? 0.3 : 0.13)); for (const m of v.mats) m.userData.dis?.uTon.value.setScalar(fl * fl * 0.2);
    if (!d.clip) {
      // Ruck nach hinten, dann Zusammenbruch: Aufrechte kippen nach hinten, Vierbeiner und Krabbler auf die Seite, Schwebende fallen
      const f = Math.min(1, d.t / d.fall), e = f * f, back = Math.min(1, d.t / d.hit);
      const ang = (d.boss ? 0.95 : 1.05) * e + 0.16 * Math.sin(back * Math.PI * 0.5) * (1 - e);
      v.model.rotation.x = v.tall ? -ang : 0; v.model.rotation.z = v.tall ? 0 : d.dir * ang * 0.9;
      v.model.position.z = -0.3 * v.look.s * ease(back);
      v.model.position.y = d.y0 * (1 - e) + (v.tall ? 0 : Math.sin(e * Math.PI * 0.5) * v.h * 0.12) + (d.boss && f < 1 ? Math.sin(d.t * 38) * 0.03 * (1 - f) : 0);
      v.model.scale.y = v.look.s * (1 - 0.1 * e);
    }
    ruck(v, d);
    // Aufschlag: Staub unter dem Körper, dumpfer Laut, bei Großen bebt der Boden
    if (auf) {
      const g = d.boss ? 3 : v.def.mini ? 2 : v.h > 1.1 || v.def.radius > 0.6 ? 1 : 0, p = mitte(0.12); fx.emit(p, [8, 14, 34, 60][g], 0xb8a890, { speed: [1.2, 1.8, 3, 4][g], life: 0.7, gravity: 1.5, spread: 1 });
      const nah = this.ctx.camera.getWorldPosition(V()).distanceTo(p); if (d.boss) { this.ctx.shake(0.8); sfx('explode'); } else if (g === 2) { if (nah < 22) this.ctx.shake(0.4); sfx('slam'); } else if (nah < 16) sfx(g ? 'umfall' : 'umfallk');
    }
    {
      // Bosse: mehrere Entladungen, während sie fallen
      if (d.boss && d.t > d.burst && d.t < d.dis0 + 0.6) { d.burst = d.t + 0.28; const p = mitte(); p.x += (Math.random() - 0.5) * v.def.radius * 2; p.z += (Math.random() - 0.5) * v.def.radius * 2; p.y += Math.random() * v.h * 0.8; fx.emit(p, 26, d.col.getHex(), { speed: 4, life: 0.5, drag: 3 }); this.ctx.flash?.(p, d.col.getHex(), 0.12); }
    }
    // Auflösen: Körper zerfällt, Glut steigt auf, Schatten schrumpft
    const k = Math.max(0, Math.min(1, (d.t - d.dis0) / d.dis));
    if (k > 0) {
      for (const m of v.mats) if (m.userData.dis) m.userData.dis.uDis.value = k;
      v.shs *= Math.max(0, 1 - dt * 2.5);
      if (k < 0.95) { const n = Math.random() < dt * (d.boss ? 140 : 46) ? (d.boss ? 3 : 1) : 0; const b = v.def.radius * 2.2 * d.breit; for (let i = 0; i < n; i++) { const p = mitte(Math.random() * Math.max(0.35, v.h * (v.tall ? 0.3 : 0.55))); p.x += (Math.random() - 0.5) * b; p.z += (Math.random() - 0.5) * b; fx.emit(p, 1, Math.random() < 0.3 ? 0xffffff : d.col.getHex(), { speed: 0.5, life: 0.9 + Math.random() * 0.5, gravity: -2.2, jitter: 0.6 }); } }
    }
    if (d.t < total) return false;
    if (!d.end) { d.end = true; v.root.visible = false; if (d.boss) { const p = mitte(1); fx.emit(p, 120, d.col.getHex(), { speed: 7, life: 0.9, drag: 2 }); this.ctx.flash?.(p, d.col.getHex(), 0.25); } }
    // erst entfernen, wenn die Simulation den Gegner nicht mehr meldet (sonst würde er neu angelegt)
    return v.missing > 3 || v.gone != null || d.t > total + 5;
  }

  play(v, name, fade = 0.18, once = false, speed = 1) {
    const a = v.actions[name] || (/^(Attack_|Attack2|Schrei)/.test(name) ? v.actions.Attack : null); if (!a || v.cur === a && !once) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed;
    if (v.cur && v.cur !== a) a.crossFadeFrom(v.cur, fade, false);
    a.play(); v.cur = a; return true;
  }

  // Faktor auf die Ausholzeit eines Gegners (sim.js rechnet sie ebenso)
  ausholen(v) { return v.def.boss || v.def.mini ? 1 : this.ruhe; }

  // Gehen oder Laufen passend zur wirklichen Geschwindigkeit, damit die Füße nicht gleiten; rückwärts läuft der Clip rückwärts (Maße aus gang.js)
  laufe(v, g) {
    const tempo = v.gehT / v.look.s / (v.slow ? 0.5 : 1), rennt = !!v.actions.Lauf && tempo > g.Move * (v.cur === v.actions.Lauf ? 1.45 : 1.8);
    this.play(v, rennt ? 'Lauf' : v.look.walk, 0.2);
    v.cur.timeScale = Math.max(0.5, Math.min(rennt ? 2.6 : 2.2, tempo / (rennt ? g.Lauf : g.Move))) * (v.vorT < -0.35 * v.gehT ? -1 : 1);
  }

  createProj(kind, x, y, z) {
    const eigen = this.bw.geschoss(kind); if (eigen) { eigen.position.set(x, y, z); this.scene.add(eigen); return { mesh: eigen, kind, col: 0xffffff, trail: 0, x, y, z, sx: x, sy: y, sz: z, vx: 0, vy: 0, vz: 0, g: PROJ[kind]?.g || 0 }; }   // Wurfhacke, Sprengfass
    const [col, size, trail] = PROJ_LOOK[kind] || [0xffffff, 0.5, 1];
    // Zauber der Spieler: eigenes Modell, eigener Schweif und Einschlag je Geschoss (spellfx.js)
    const animated = this.runeFX.projectile(kind, x, y, z, PROJ[kind]?.g || 0);
    if (animated) return animated;
    const st = PROJ_STYLE[kind];
    if (st) { const mesh = st.make(); if (PROJ[kind]?.enemy) augenfrei(mesh); mesh.userData.orient = st.orient; mesh.position.set(x, y, z); this.scene.add(mesh); return { mesh, kind, col, trail: 0, st, t: Math.random() * 3, x, y, z, sx: x, sy: y, sz: z, vx: 0, vy: 0, vz: 0, g: PROJ[kind]?.g || 0 }; }
    const mesh = new THREE.Group();
    if (kind === 'fels' && hatMH('Felsbrocken')) { const f = instantiate('MH_Felsbrocken'); f.scale.setScalar(FELS); mesh.add(f); }
    else if ((kind === 'pfeil' && hatMH('Fallenpfeil')) || (kind === 'gift' && hatMH('Giftdorn'))) { mesh.add(instantiate(kind === 'pfeil' ? 'MH_Fallenpfeil' : 'MH_Giftdorn')); mesh.userData.orient = true; if (kind === 'gift') mesh.add(glow(col, size, 0.7)); }
    else if (kind === 'fels') mesh.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshLambertMaterial({ color: 0x7a6a60, flatShading: true })));
    else if (kind === 'lanze' || kind === 'speer' || kind === 'dorn') { const k = kind === 'speer' ? 1.9 : kind === 'dorn' ? 0.55 : 1; const m = new THREE.Mesh(new THREE.ConeGeometry(0.06 * k, 0.7 * k, 5).rotateX(Math.PI / 2), basic(kind === 'dorn' ? 0x9adf6a : 0xd8f6ff)); mesh.add(m); mesh.userData.orient = true; mesh.add(glow(col, size)); }
    else if (kind === 'klinge') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 4, 14, Math.PI).rotateZ(0).rotateX(Math.PI / 2).translate(0, 0, -0.5), basic(0xe8f6ff, { transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.set(1, 2.2, 1); mesh.add(m); mesh.userData.orient = true; mesh.add(glow(col, size, 0.6)); }
    else if (kind === 'kugel') { mesh.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), basic(0xeaf6ff))); mesh.add(glow(col, size)); }
    else { mesh.add(new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.14, 1), basic(kind === 'gift' ? 0x4a8a1a : 0xffffff))); mesh.add(glow(col, size)); }
    if (PROJ[kind]?.enemy) augenfrei(mesh);
    mesh.position.set(x, y, z); this.scene.add(mesh);
    return { mesh, kind, col, trail, x, y, z, sx: x, sy: y, sz: z, vx: 0, vy: 0, vz: 0, g: PROJ[kind]?.g || 0 };
  }
  // Eigener Zauber sofort sichtbar, bevor der Host antwortet
  predict(cid, kind, origin, vel) { const v = this.createProj(kind, origin.x, origin.y, origin.z); v.vx = vel.x; v.vy = vel.y; v.vz = vel.z; v.predT = 0.6; this.predicted.set(cid, v); }

  // Lebensbalken über Gegnern
  makeBar(w) {
    if (werkDa()) { const b = new Balken('Kleinbalken', w); return { bar: b.bar, fill: null, balken: b }; }
    const bar = new THREE.Group();
    const bg = new THREE.Mesh(this.barGeo, basic(0x1a0808, { transparent: true, opacity: 0.75, depthWrite: false })); bg.scale.x = w; bg.position.x = -w / 2;
    const fill = new THREE.Mesh(this.barGeo, basic(0xe33a3a, { depthWrite: false })); fill.scale.x = w; fill.position.set(-w / 2, 0, 0.002);
    dress(bg,fill); bar.add(bg, fill); return { bar, fill };
  }
  // phasen: Strich bei halbem Leben, dort beginnt die zweite Phase
  makeBossBar(w, name, phasen = 0, mini = false) {
    if (werkDa()) { const b = new Balken(mini ? 'Minibalken' : 'Bossbalken', w, name, phasen); return { bar: b.bar, fill: null, strich: null, balken: b }; }
    const bar = new THREE.Group();
    const bg = new THREE.Mesh(this.barGeo, basic(0x140606, { transparent: true, opacity: 0.8, depthWrite: false })); bg.scale.set(w + 0.08, mini ? 2.7 : 3.6, 1); bg.position.x = -w / 2 - 0.04;
    const fill = new THREE.Mesh(this.barGeo, basic(0xff3a2a, { depthWrite: false })); fill.scale.set(w, mini ? 1.9 : 2.6, 1); fill.position.set(-w / 2, 0, 0.004);
    const label = makeTextSprite([name], { width: Math.max(512, name.length * 36 + 80), font: 54, color: mini ? '#e4eefc' : '#ffe2a0' }, mini ? 0.32 : 0.42); label.position.y = mini ? 0.39 : 0.5;
    dress(bg,fill,true); if (mini) { bg.material.color.set(0xb8cdf0); fill.material.color.set(0xffb48a); } bar.add(bg, fill, label); bg.renderOrder = 950; fill.renderOrder = 951;
    let strich = null; if (phasen) { strich = new THREE.Mesh(STRICH.geo, STRICH.mat()); strich.position.z = 0.008; strich.renderOrder = 952; bar.add(strich); }
    return { bar, fill, strich };
  }

  // Der Musterbalken bleibt bestehen wie die Musterfiguren in warm.js: Sonst gibt three den Shader des Namensschilds nach dem Vorwärmen frei
  // und übersetzt ihn neu, wenn der Boss erscheint.
  balkenMuster() {
    if (!werkDa()) return this.makeBossBar(1, 'Boss', 2).bar;
    if (!MUSTER.balken) { MUSTER.balken = this.makeBossBar(1, 'Boss', 2).bar; MUSTER.balken.traverse(o => { delete o.userData.dispose; }); }
    return MUSTER.balken;
  }

  // Beute und Lebensbalken zum Vorwärmen (siehe warm.js)
  samples() { return [...PICK_KEYS.filter(k => k !== 'schluessel' || lib.KeyGold || fundDa('Schluessel')).map(k => { const m = this.createPick(k, 0, 'feuerball').mesh; this.scene.remove(m); return m; }), this.makeBar(1).bar, this.balkenMuster(), ...(this.baueNebelwand() ? [this.nebelwand.wand, this.nebelwand.fetzen] : []), ...(this.ctx.ebene === 3 ? [this.bw.geschoss('bwhacke'), this.bw.geschoss('bwfass')].filter(Boolean) : []), ...[...VORAB.values()].filter(q => q.ebene === this.ctx.ebene).map(q => q.netz ??= q.fn())]; }

  createPick(kind, q, spell) {
    if (kind === 'rubin') { const mesh = new Rubinstueck(glow(0xff3050, 1, 0.7)); this.scene.add(mesh); return { mesh, kind, col: 0xff4060 }; }
    const art = PICK_ART[kind] ? kind : 'muenzen', stufe = Math.max(0, Math.min(4, q | 0)), n = PICK_ART[art][0] + (art === 'rolle' ? Math.min(3, stufe) : ''), neu = fundDa(n);
    const col = { mana: 0x4a8cff, trank: 0xff4a5a, rolle: seltenheit(stufe).color, schluessel: 0xffd040, seele: 0xb8ffd8, muenzen: 0xffc83a }[art], alt = neu ? null : new THREE.Group();   // alt: Modell aus dem Kit, falls das Fundstück noch nicht geladen ist oder fehlt
    if (alt) {
      const p = instantiate(art === 'mana' || art === 'trank' ? 'Trank' : art === 'rolle' ? 'Zauberrolle' : art === 'schluessel' && lib.KeyGold ? 'KeyGold' : 'Muenze'); alt.add(p); p.scale.setScalar(art === 'mana' || art === 'trank' ? 1.5 : art === 'rolle' ? 1.3 : art === 'schluessel' && lib.KeyGold ? 7 : 0.3);
      if (art === 'mana' || art === 'trank') p.add(instantiate('Trank_Korken')); if (art === 'schluessel') p.rotation.x = Math.PI / 2;
      if (art === 'mana') p.traverse(o => { if (o.isMesh && /Inhalt/.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set(0x3a7cff); o.material.emissive?.set(0x10224a); } });
    }
    const mesh = new Beutestueck(art, stufe, col, alt); if (!neu) mesh.add(glow(col, 0.8, 0.8));
    this.scene.add(mesh);
    return { mesh, kind, col };
  }

  nimm(id) { (this.genommen ||= new Set()).add(id); }
  // ------------------------------------------------------------ Ereignisse
  handle(ev) {
    const { fx, texts, beams } = this.ctx;
    switch (ev.t) {
      case 'dmg':
        for (const [id, a, c, krit] of ev.l) { const v = this.enemies.get(id); if (!v) continue; if (!v.bossBar || this.time - (v.blitzAt ?? -9) > 0.34) { v.flashT = 0.12; v.blitzAt = this.time; } v.model.userData.schwung?.stoss((v.def.boss ? 0.45 : v.def.mini ? 0.6 : 0.8) + Math.min(0.6, a / 90) + (c ? 0.5 : 0));   // Bosse blitzen bei Dauerbeschuss im Takt statt durchgehend weiß zu bleiben
          if (v.look.hit && v.st !== 2 && v.st !== 3 && (!v.look.hitPause || this.time - (v.hitAt ?? -99) > v.look.hitPause)) { v.hitT = 0.3; v.hitAt = this.time; }   // hitPause: große Gegner zucken nicht bei jedem Treffer
          const p = v.root.position.clone(); p.y += (v.look.bar || 3) + 0.4; p.x += (Math.random() - 0.5) * 0.4; texts.add(krit ? a + '!' : String(a), p, krit ? '#ffd23a' : DMG_COLORS[c] || '#fff', (v.def.boss ? 0.5 : 0.3) * (krit ? 1.45 : 1), krit ? 1.25 : 1); if (v.bar) v.bar.visible = true; this.runeFX.getroffen(v, c); }
        sfx('hit'); break;
      case 'kill': { const v = this.enemies.get(ev.id); if (v) { v.dead = true; v.killEl = ev.el; v.stoss = ev.w == null ? null : [Math.sin(ev.w), Math.cos(ev.w), ev.k]; sfx(v.def.boss ? 'explode' : 'enemyDie'); } break; }
      case 'boss': if (ev.st === 'phase') break; this.bossId = ev.st === 'fight' ? ev.id : null; if (ev.st === 'fight') sfx('slamWarn'); break;
      case 'zn': this.addZone(ev); break;
      case 'zx': { const z = this.zones.find(q => q.id === ev.id); if (z) { z.triggered = z.t > 0; z.t = 0; } break; }
      case 'obj':
        if (ev.k === 'chest') { const c = this.chests[ev.id]; if (c && !c.opened) { c.opened = true; c.openT = 0; c.gl.visible = false; sfx('chest'); fx.emit(c.g.position.clone().add(V(0, 0.45, 0)), 26, 0xffffff, { speed: 2.2, life: 0.35, drag: 3 }); } }
        else if (ev.k === 'unlock') { const c = this.chests[ev.id]; if (c) { c.locked = false; c.gl.material.color.set(0xffd060); } }
        else { this.world.onObj?.(ev); if (ev.k === 'gate') { this.world.setGateOpen?.(true); sfx('portal'); } }
        break;
      case 'fx': if (ev.k === 'bw') this.bw.event(ev); else this.fxEvent(ev); break;
    }
  }

  fxEvent(ev) {
    const { fx, beams } = this.ctx;
    if (FX_EXT[ev.k]) { FX_EXT[ev.k](this, ev); return; }
    if (this.runeFX.event(ev)) return;
    // Jeder Zauber hat seinen eigenen Effekt (spellfx.js); wo er den Standard ganz ersetzt, bleibt hier nur der Klang
    const tools = { fx, beams, H: this.L.heightAt, flash: this.ctx.flash, pos: (pid) => { const p = this.players?.find(q => q.id === pid); return p ? V(p.head.x, p.head.y, p.head.z) : null; } };
    if (ev.s && spellFx(ev, tools)) { const snd = { bolt: ev.pid !== this.ctx.myId() ? 'lightning' : null, nova: 'frost', curse: 'fizzle', donner: 'meteorCall' }[ev.k]; if (snd) sfx(snd); return; }
    const P = (a) => V(a[0], a[1], a[2]);
    const H = this.L.heightAt;
    switch (ev.k) {
      case 'boom': { const pos = V(ev.x, ev.y, ev.z), r = ev.r, col = ELEMENT[ev.el]?.color ?? 0xff7a20; if (!this.runeFX.stoss(ev) && !boomFx(ev, tools)) { fx.emit(pos, Math.round(40 * r), col, { speed: 3.5 * r, life: 0.7, gravity: -0.5, drag: 3 }); fx.emit(pos, Math.round(14 * r), 0xfff0c0, { speed: 2 * r, life: 0.4, drag: 3 }); fx.emit(pos, Math.round(8 * r), 0x554433, { speed: r, life: 1.2, gravity: -0.8, drag: 1 }); } this.ctx.flash(pos, col, 0.25); sfx('explode'); if (r > 3 && this.near(pos, 16)) this.ctx.shake(0.4); break; }
      case 'bolt': for (let i = 0; i < ev.pts.length - 1; i++) { const a = P(ev.pts[i]), b = P(ev.pts[i + 1]); beams.bolt(a, b, 0x7ab8ff, 0.03, 0.28, 9, 0.35); fx.emit(b, 22, 0x9ad0ff, { speed: 3, life: 0.4 }); } this.ctx.flash(P(ev.pts[0]), 0x9ad8ff, 0.12); if (ev.pid !== this.ctx.myId()) sfx('lightning'); break;
      case 'cone': { const o = P(ev.o), d = P(ev.d), col = ELEMENT[ev.el].color; if (ev.tick) { for (let i = 0; i < 2; i++) fx.emit(o.clone().addScaledVector(d, 0.3 + i * 0.4), 14, i % 2 ? 0xffd070 : col, { speed: ev.range * 1.3, dir: d, spread: 0.3, life: 0.6, drag: 2.2 }); break; } for (let i = 0; i < 6; i++) fx.emit(o.clone().addScaledVector(d, 0.3 + i * 0.3), 22, i % 2 ? 0xffffff : col, { speed: ev.range * 1.25, dir: d, spread: 0.4, life: 0.7, drag: 2.2 }); if (ev.pid !== this.ctx.myId()) sfx(ev.el === 'feuer' ? 'fireball' : 'frost'); break; }
      case 'nova': { const col = ELEMENT[ev.el].color, y = H(ev.x, ev.z) + 0.3; const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.position.set(ev.x, y, ev.z); beams.mesh(ring, 0.45, (o, k) => { o.scale.setScalar(0.3 + k * ev.r); o.material.opacity = 0.9 * (1 - k); }); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; fx.emit(V(ev.x, y + 0.2, ev.z), 4, i % 2 ? 0xffffff : col, { speed: ev.r * 1.8, dir: V(Math.cos(a), 0.1, Math.sin(a)), spread: 0.12, life: 0.6, drag: 2.5 }); } sfx('frost'); break; }
      case 'meteor': case 'donner': {
        const y = H(ev.x, ev.z), target = V(ev.x, y, ev.z), radius = ev.r, delay = ev.d, thunder = ev.k === 'donner', color = thunder ? 0x9ad0ff : 0xff5a20;
        const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.22, radius, 40).rotateX(-Math.PI / 2), basic(color, { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
        ring.position.copy(target).setY(y + 0.08); beams.mesh(ring, delay, (o, k) => { o.material.opacity = 0.4 + 0.5 * Math.sin(k * 30) ** 2; });
        if (thunder) setTimeout(() => { beams.bolt(target.clone().setY(y + 30), target.clone().setY(y + 0.3), 0x9ad0ff, 0.12, 0.35, 12, 1.6); this.ctx.flash(target.clone().setY(y + 2), 0xbfe0ff, 0.3); sfx('lightning'); }, Math.max(0, delay - 0.05) * 1000);
        else { const start = target.clone().add(V(5, 24, 3)); const rock = new THREE.Group(); rock.add(new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.18, 0), basic(0xff6a20))); rock.add(glow(color, radius * 1.3)); beams.mesh(rock, delay, (o, k) => { o.position.lerpVectors(start, target, Math.min(1, k * k * 1.05)); o.rotation.x += 0.2; fx.emit(o.position, 4, Math.random() < 0.5 ? color : 0xffc040, { speed: 1, life: 0.6, spread: 0.8 }); }); sfx('meteorCall'); }
        break;
      }
      case 'ring': if (this.bw.boden) { this.bw.event({ a: 'kreis', x: ev.x, z: ev.z, r: ev.r, d: ev.d, w: 'nichts', s: KAMPFART[this.ctx.ebene] || 'glut' }); break; } else { const y = H(ev.x, ev.z) + 0.08; const ring = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), basic(0xff4020, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); const disc = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 40).rotateX(-Math.PI / 2), basic(0xff4020, { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })); const g = new THREE.Group(); g.add(ring, disc); g.position.set(ev.x, y, ev.z); beams.mesh(g, ev.d, (o, k) => { disc.scale.setScalar(Math.max(0.01, k)); }); sfx('slamWarn'); break; }
      case 'thud': { const p = V(ev.x, H(ev.x, ev.z) + 0.2, ev.z); fx.emit(p, Math.round(30 * ev.r), 0xa09080, { speed: 2.5 * ev.r, life: 0.7, gravity: 3, spread: 1 }); sfx('slam'); if (this.near(p, ev.r + 4)) this.ctx.shake(0.35); break; }
      case 'swing': fx.emit(V(ev.x, ev.y, ev.z), 24, 0xd8c8b0, { speed: 4, life: 0.35 }); sfx('fizzle'); break;
      case 'block': fx.emit(V(ev.x, ev.y, ev.z), 22, 0x9fe4ff, { speed: 3, life: 0.5 }); sfx('frost'); break;
      case 'roar': fx.emit(V(ev.x, ev.y, ev.z), 60, 0xff6030, { speed: 6, life: 0.8, drag: 2 }); sfx('ambush'); break;
      case 'howl': if (this.near(V(ev.x, 0, ev.z), 60)) sfx('ambush'); break;
      case 'buff': this.buffs.push({ pid: ev.pid, b: ev.b, t: ev.d, max: ev.d, mesh: null }); sfx(ev.b === 'schild' ? 'frost' : ev.b === 'schleier' ? 'fizzle' : 'heal'); break;
      case 'unbuff': for (const b of this.buffs) if (b.pid === ev.pid && b.b === ev.b) b.t = Math.min(b.t, 0.01); break;
      // Arkaner Strahl: kurzer Lichtbalken je Tick (optional mit Gabelung)
      case 'ray': { const col = 0xd09aff, segs = [[P(ev.a), P(ev.b)]]; if (ev.b2) segs.push([P(ev.b), P(ev.b2)]); for (const [a, b] of segs) { const dir = b.clone().sub(a), len = dir.length(); const m = new THREE.Mesh(this.rayGeo, basic(col, { transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(a); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize()); beams.mesh(m, 0.24, (o, k) => { o.material.opacity = 0.8 * (1 - k); o.scale.x = o.scale.z = 1 + Math.sin(k * 20) * 0.3; }); fx.emit(b, 8, col, { speed: 2, life: 0.3 }); } if (ev.n === 1 && ev.pid !== this.ctx.myId()) sfx('missile'); break; }
      case 'zap': beams.bolt(P(ev.a), P(ev.b), 0x9ad0ff, 0.02, 0.2, 4, 0.3); fx.emit(P(ev.b), 8, 0x9ad0ff, { speed: 2, life: 0.3 }); break;
      case 'bloom': { const col = 0x7dff9a, y = H(ev.x, ev.z) + 0.3; const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.position.set(ev.x, y, ev.z); beams.mesh(ring, 0.6, (o, k) => { o.scale.setScalar(0.3 + k * ev.r); o.material.opacity = 0.9 * (1 - k); }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; fx.emit(V(ev.x + Math.cos(a) * 1.2, y, ev.z + Math.sin(a) * 1.2), 3, i % 2 ? 0xffc0e0 : col, { speed: 1.2, life: 1.1, gravity: -1.6 }); } sfx('heal'); break; }
      case 'seele': { const y = H(ev.x, ev.z) + 0.08; const ring = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), basic(0xa060e0, { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); ring.position.set(ev.x, y, ev.z); beams.mesh(ring, ev.d, (o, k) => { o.scale.setScalar(1.3 - 0.3 * k); o.material.opacity = 0.3 + 0.6 * k; }); break; }
      case 'step': {
        const a = V(ev.a[0], H(ev.a[0], ev.a[1]) + 1, ev.a[1]), b = V(ev.b[0], H(ev.b[0], ev.b[1]) + 1, ev.b[1]);
        for (const p of [a, b]) fx.emit(p, 40, 0xa060e0, { speed: 2.2, life: 0.6, jitter: 0.8 });
        if (ev.pid !== this.ctx.myId()) sfx('portal');
        if (ev.decoy) { const ghost = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.0, 3, 8), basic(0x8a4ad0, { transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); ghost.position.copy(a).setY(a.y - 0.1); beams.mesh(ghost, ev.decoy, (o, k) => { o.material.opacity = 0.3 + 0.4 * Math.sin(k * 40) ** 2; o.scale.setScalar(1 + k * 0.3); }); }
        break;
      }
      case 'pull': { const c = V(ev.x, ev.y, ev.z); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, p = V(c.x + Math.cos(a) * 4, c.y, c.z + Math.sin(a) * 4); fx.emit(p, 3, 0x9ad0ff, { speed: 9, dir: c.clone().sub(p).normalize(), spread: 0.1, life: 0.4, drag: 0.5 }); } sfx('wave'); break; }
      case 'curse': fx.emit(V(ev.x, ev.y, ev.z), 30, 0xa060e0, { speed: 1.6, life: 0.7, gravity: -0.6 }); sfx('fizzle'); break;
    }
  }

  near(p, r) { return this.ctx.camera.getWorldPosition(V()).distanceTo(p) < r; }

  addZone(ev) {
    const k = ev.k, [col0, op, rate] = ZONE_LOOK[k] || ZONE_LOOK.gift, y = this.L.heightAt(ev.x, ev.z) + 0.07, col = k === 'turm' && ev.e === 'feuer' ? 0xff7a20 : col0;   // Runenturm glüht, das Arkane Geschütz leuchtet violett
    const g = new THREE.Group(); g.position.set(ev.x, y, ev.z);
    const Z = { id: ev.id, k, g, t: ev.d, max: ev.d, x: ev.x, y, z: ev.z, r: ev.r, a: ev.a || 0, hl: ev.hl || 0, vx: ev.vx || 0, vz: ev.vz || 0, col, op, rate, fade: [] };
    const add = (geo, mat, baseOp) => { const m = new THREE.Mesh(geo, mat); g.add(m); if (baseOp) Z.fade.push([mat, baseOp]); return m; };
    if (k === 'gift' && this.bw.boden) { Z.rate = 0; Z.op = 0; this.bw.event({ a: 'zone', x: ev.x, z: ev.z, r: ev.r, d: 0, l: ev.d, s: 'natur' }); this.scene.add(g); this.zones.push(Z); }   // Giftlache der Gegner: Pilze, Schwaden, Blasen
    else if (this.runeFX.zone(ev, Z)) { this.scene.add(g); this.zones.push(Z); }
    else {
    if (op) add(new THREE.CircleGeometry(ev.r, 28).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }), op);
    if (k === 'ranken') { const m = add(thornGeo(), new THREE.MeshLambertMaterial({ color: 0x4a6a2a })); m.scale.set(ev.r / 1.2, 1, ev.r / 1.2); Z.grow = m; m.scale.y = 0.01; }
    else if (k === 'zeit') { add(new THREE.SphereGeometry(ev.r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), basic(col, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0.1); add(new THREE.RingGeometry(ev.r - 0.18, ev.r, 48).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0.8); }
    else if (k === 'falle') { Z.pulse = add(trapGeo(), basic(col, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0.85); }
    else if (k === 'turm') { const c = add(new THREE.OctahedronGeometry(0.26, 0), basic(ev.e === 'feuer' ? 0xffd8a0 : 0xead8ff)); c.scale.y = 1.9; c.position.y = 1.65; Z.spin = c; const gl = glow(col, 1.3, 0.8); gl.position.y = 1.65; g.add(gl); add(new THREE.CylinderGeometry(0.1, 0.28, 1.1, 6).translate(0, 0.55, 0), new THREE.MeshLambertMaterial({ color: 0x5a4a78, flatShading: true })); }
    else if (k === 'fwall') {
      const geo = new THREE.PlaneGeometry(ev.hl * 2, 2.4, 12, 1).translate(0, 1.2, 0), pos = geo.attributes.position, cols = [];
      for (let i = 0; i < pos.count; i++) { const top = pos.getY(i) > 1; cols.push(top ? 0.45 : 1, top ? 0.03 : 0.42, top ? 0 : 0.06); if (top) pos.setY(i, 1.7 + (i % 3) * 0.45); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const m = add(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), 0.6); m.rotation.y = -Z.a; Z.flame = m;
      const gl = add(new THREE.PlaneGeometry(ev.hl * 2 + 1, 2.4).rotateX(-Math.PI / 2), basic(0xff5a10, { transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }), 0.35); gl.rotation.y = -Z.a; gl.position.y = 0.02;
    }
    else if (k === 'eiswall') { const m = add(new THREE.BoxGeometry(ev.hl * 2, 2.6, 0.75).translate(0, 1.3, 0), new THREE.MeshLambertMaterial({ color: 0xbfeaff, emissive: 0x2a5a7a, transparent: true, opacity: 0.78, flatShading: true }), 0.78); m.rotation.y = -Z.a; Z.grow = m; m.scale.y = 0.01; }
    this.scene.add(g); this.zones.push(Z);
    }
    sfx(k === 'heil' ? 'heal' : k === 'blizzard' || k === 'eiswall' ? 'frost' : k === 'fwall' || k === 'brand' ? 'fireball' : k === 'falle' || k === 'turm' || k === 'zeit' ? 'rune' : 'fizzle');
  }

  dropZone(z) { if (z.rune) { this.runeFX.drop(z); return; } this.scene.remove(z.g); z.g.traverse(o => { if (o.geometry && o.geometry !== THORNS && o.geometry !== TRAP) o.geometry.dispose(); if (o.material && o.material.map !== GLOW) o.material.dispose(); }); }

  updateZones(dt, fx) {
    const H = this.L.heightAt;
    for (const z of this.zones) {
      z.t -= dt;
      if (z.vx || z.vz) { z.x += z.vx * dt; z.z += z.vz * dt; z.y = H(z.x, z.z) + 0.07; z.g.position.set(z.x, z.y, z.z); }
      if (z.rune) { if (z.t <= 0) this.runeFX.drop(z, true); continue; }
      const f = Math.min(1, Math.max(0, z.t) / 0.6);
      for (const [m, o] of z.fade) m.opacity = o * f;
      if (z.grow) z.grow.scale.y = Math.min(1, (z.max - z.t) / 0.25) * Math.max(0.05, Math.min(1, z.t / 0.3));
      if (z.flame) z.flame.scale.y = 1 + Math.sin(this.time * 9) * 0.12;
      if (z.pulse) z.pulse.scale.setScalar(0.9 + Math.sin(this.time * 5) * 0.08);
      if (z.spin) { z.spin.rotation.y += dt * 2.5; z.spin.position.y = 1.65 + Math.sin(this.time * 3) * 0.06; }
      let n = z.rate * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        if (z.k === 'fwall') { const u = (Math.random() * 2 - 1) * z.hl; const q = V(z.x + Math.cos(z.a) * u, z.y + 0.15, z.z + Math.sin(z.a) * u); fx.emit(q, 1, Math.random() < 0.6 ? 0xffb040 : 0xe89030, { speed: 0.6, life: 0.7, gravity: -3 }); if (Math.random() < 0.4) fx.big.emit(q.setY(z.y + 0.6), 1, Math.random() < 0.5 ? 0xff5a10 : 0xb02808, { speed: 0.4, life: 0.6, gravity: -2.5 }); continue; }
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * z.r, p = V(z.x + Math.cos(a) * r, z.y + 0.1, z.z + Math.sin(a) * r);
        if (z.k === 'blizzard') { p.y += 3.5 + Math.random() * 1.5; fx.fine.emit(p, 2, Math.random() < 0.6 ? 0xffffff : z.col, { speed: 1.5, dir: V(0.6, -1, 0.2), spread: 0.3, life: 1.1, gravity: 3, drag: 0.3 }); if (Math.random() < 0.2) fx.big.emit(p.setY(z.y + 0.6 + Math.random() * 1.5), 1, 0x9ab8d0, { speed: 3, dir: V(0.9, 0, 0.3), spread: 0.2, life: 0.7, drag: 1 }); }
        else if (z.k === 'heil') { fx.fine.emit(p, 2, Math.random() < 0.6 ? 0x9affb0 : 0xfff0a0, { speed: 0.3, life: 1.3, gravity: -1.5 }); if (Math.random() < 0.15) fx.big.emit(p, 1, 0x2a8a4a, { speed: 0.2, life: 0.9, gravity: -0.6 }); }
        else if (z.k === 'wolke') { fx.big.emit(p.setY(z.y + 0.3 + Math.random() * 1.2), 1, Math.random() < 0.5 ? 0x3f8a34 : 0x6a9a20, { speed: 0.5, life: 1.6, drag: 0.6 }); if (Math.random() < 0.5) fx.fine.emit(p, 1, 0xd8ff60, { speed: 0.3, life: 1.0, gravity: -1.2 }); }
        else if (z.k === 'brand') { fx.big.emit(p, 1, Math.random() < 0.5 ? 0xff5a10 : 0xc02808, { speed: 0.4, life: 0.7, gravity: -2.2 }); fx.emit(p, 1, 0xffc040, { speed: 0.8, life: 0.7, gravity: -2.5 }); }
        else if (z.k === 'ranken') { fx.emit(p.setY(z.y + 0.3 + Math.random() * 0.8), 1, Math.random() < 0.6 ? 0x5fc04a : 0xc8e060, { speed: 0.6, life: 0.9, gravity: 1.2 }); }
        else if (z.k === 'turm') { p.set(z.x, z.y + 1.65, z.z); fx.emit(p, 1, z.col, { speed: 0.5, life: 0.6 }); }
        else if (z.k === 'zeit') { p.y += Math.random() * 2.5; fx.fine.emit(p, 2, Math.random() < 0.5 ? z.col : 0xffffff, { speed: 0.9, dir: V(-Math.sin(a), 0, Math.cos(a)), spread: 0.05, life: 1.6, drag: 0 }); }
        else fx.emit(p, 1, z.k === 'brand' && Math.random() < 0.5 ? 0xffc040 : z.col, { speed: 0.4, life: z.k === 'wolke' ? 1.5 : 0.9, gravity: z.k === 'brand' ? -2.5 : -1.3 });
      }
      if (z.t <= 0) { this.dropZone(z); if (z.k === 'eiswall') { for (let i = -2; i <= 2; i++) fx.emit(V(z.x + Math.cos(z.a) * z.hl * i / 2.2, z.y + 1.2, z.z + Math.sin(z.a) * z.hl * i / 2.2), 14, 0xbfeaff, { speed: 2.5, life: 0.7, gravity: 6 }); sfx('frost'); } }
    }
    this.zones = this.zones.filter(z => z.t > 0);
  }

  // ------------------------------------------------------------ Pro Frame
  update(dt, players, camQuat) {
    this.players = players;
    this.runeFX.update(dt); this.bw.update(dt * (this.zeitsteht ?? 1));
    this.updateFog(dt);
    this.time += dt; this.frame = (this.frame || 0) + 1;
    const fx = this.ctx.fx, k = 1 - Math.exp(-dt * 12), camPos = this.ctx.camera.getWorldPosition(this.auge ||= V());
    const weitT = Math.min(130, this.scene.fog?.far ?? 130), weitG = Math.min(135, (this.scene.fog?.far ?? 135) + 4);   // draußen bis in den Dunst zu sehen, in Haus und Turm nur aus der Nähe
    for (const kiste in this.chests) { const c = this.chests[kiste];
      const d = Math.hypot(c.g.position.x - camPos.x, c.g.position.z - camPos.z), [a, b] = TRUHE_AB[+!!istLeicht()], q = d > b - (c.stufe > 1) ? 2 : d > a - (c.stufe > 0) ? 1 : 0; c.g.visible = d < (c.drin ? 45 : weitT) && !(d > 5 && verborgen(c.g.position.x, c.g.position.y, c.g.position.z, 0.8, 1.6));
      if (q !== c.stufe) { c.stufe = q; for (const [o, N] of c.netze) o.geometry = N[q]; }
    }
    for (const [id, v] of this.enemies) {
      v.t += dt; if ((v.die || v.gone != null) && v.skel) for (const s of v.skel) s.rast = false;
      if (v.die) { if (this.updateDeath(v, dt)) { this.dropEnemy(v); this.enemies.delete(id); } continue; }
      if (v.gone != null) { v.gone -= dt; v.model.position.y -= dt * 0.4; if (v.gone <= 0) { this.dropEnemy(v); this.enemies.delete(id); } v.mixer.update(dt); continue; }
      v.root.position.x += (v.tx - v.root.position.x) * k; v.root.position.y += (v.ty - v.root.position.y) * k; v.root.position.z += (v.tz - v.root.position.z) * k;
      v.root.rotation.y = lerpAngle(v.root.rotation.y, v.trot, k);
      if (v.st === 8 && !v.root.visible && !v.look.fx && (this.frame + id) % 3 && Math.abs(v.tx - v.root.position.x) + Math.abs(v.tz - v.root.position.z) + Math.abs(v.ty - v.root.position.y) < 0.02) continue;   // steht still und war eben nicht zu sehen: jedes dritte Bild genügt
      { const ry = v.root.rotation.y, T = Math.max(dt, 1e-3), dx = (v.root.position.x - (v.lx ?? v.root.position.x)) / T, dz = (v.root.position.z - (v.lz ?? v.root.position.z)) / T, g = Math.min(1, dt * 9); v.lx = v.root.position.x; v.lz = v.root.position.z; v.wx = (v.wx || 0) + (dx - (v.wx || 0)) * g; v.wz = (v.wz || 0) + (dz - (v.wz || 0)) * g; v.gehT = (v.gehT || 0) + (Math.hypot(dx, dz) - (v.gehT || 0)) * g; v.vorT = (v.vorT || 0) + (dx * Math.sin(ry) + dz * Math.cos(ry) - (v.vorT || 0)) * g; }   // wirkliches Tempo und Anteil nach vorn (für laufe)
      const L = v.look, px = v.root.position.x, pz = v.root.position.z, off = Math.hypot(px - camPos.x, pz - camPos.z), dying = v.dead || v.st === 5;
      v.root.visible = off < weitG && (dying || !!v.bossBar || !hinten(px, pz, 14) && !(off > 5 && !v.def?.boss && !v.def?.mini && verborgen(px, v.root.position.y, pz)));
      if (!v.root.visible && !dying && !L.fx) continue;
      { const g = v.bossBar || off < 105 ? 1 : Math.max(0.05, Math.min(1, (weitG - off) / 26)); if (g !== v.weitS) v.root.scale.setScalar(v.weitS = g); }   // ganz weit weg wächst ein Gegner unmerklich heran, statt aufzutauchen
      if (px !== v.shx || pz !== v.shz) { v.shx = px; v.shz = pz; v.shy = this.L.heightAt(px, pz); }
      // Animation wählen
      // look.air { idle, walk, run }: eigene Bewegungen, solange die Figur fliegt (wechselt zwischen Luft und Boden)
      v.air = !!L.air && v.ty - this.L.heightAt(v.tx, v.tz) > 1.1; const A = L.air && v.air ? L.air : L;
      // Ebenen können an Ausholen (2), Zuschlagen (3) und Ende (4) eigene Effekte hängen (look.fx)
      if (v.st !== v.fxSt) { const prev = v.fxSt; v.fxSt = v.st; if (prev === 3 && v.st === 2) v.lastSt = 3;   // gleich der nächste Angriff einer Folge: Bewegung von vorn
        if (L.fx) { if (v.st === 2) { this.runeFX.tempo = 1 / this.ausholen(v); L.fx.wind?.(this, v); this.runeFX.tempo = 1; } else if (v.st === 3) L.fx.active?.(this, v); else if (prev === 3 || prev === 2) L.fx.end?.(this, v, prev); } }
      if (v.dead || v.st === 5) { if (v.lastSt !== 5) { v.lastSt = 5; this.startDeath(v); } continue; }
      else if (v.st === 2 || v.st === 3) {
        // look.rise: Auftauchen aus dem Boden (Ausholen mit Angriff 1); look.alt: abwechselnde Angriffsbewegungen; look.windClip: eigene Bewegung beim Ausholen, Zuschlagen dann mit attack
        if (v.lastSt !== 2 || (L.ausklang && L.attacks && v.atk !== v.atkClip)) { v.lastSt = 2; v.atkClip = v.atk; if (L.alt) v.altClip = L.alt[(v.nAtk = (v.nAtk ?? v.id) + 1) % L.alt.length]; const clip = L.rise && v.atk === 1 && v.actions[L.rise] ? L.rise : L.attacks ? L.attacks[v.atk] || L.attack : L.windClip && v.st === 2 ? L.windClip : L.alt ? v.altClip : (v.key === 'spider' && v.st === 3 ? L.jump : L.attack); v.takt = null; if (this.play(v, clip, clip === L.rise ? 0.01 : 0.1, true, L.tempo?.[clip] && v.actions[L.death] ? L.tempo[clip] : 1.2)) v.takt = [v.cur, v.cur.timeScale]; v.swung = v.st === 3; v.hieb = L.ausklang ? v.cur : null; }
        else if (v.st === 3 && !v.swung) { v.swung = true; if (L.windClip && !L.attacks) this.play(v, L.attack, 0.08, true, 1.2); }
      }
      else {
        v.lastSt = v.st;
        if (v.holdT > 0) v.holdT -= dt;   // eine Ebene spielt gerade eine eigene Bewegung (z. B. Heulen)
        else if (v.hitT > 0) { v.hitT -= dt; if (v.hitT > 0.28) v.hitClip = L.hitAlt && Math.random() < L.hitAlt[1] ? L.hitAlt[0] : L.hit; this.play(v, v.hitClip || L.hit, 0.08); }
        else if (v.st === 4 && v.hieb && v.cur === v.hieb && v.hieb.time < v.hieb.getClip().duration - 0.05) { /* look.ausklang: der Hieb schwingt nach dem Treffer zu Ende */ }
        else if (v.mv && A === L && creatures[v.key]?.gang) this.laufe(v, creatures[v.key].gang);
        else if (v.mv) this.play(v, v.run ? A.run : A.walk, 0.2, false, v.run ? (L.runSpeed || 1) : (L.walkSpeed || 1));
        else if (A !== L) this.play(v, A.idle, 0.3);
        else { v.grazeT -= dt; if (L.graze && v.grazeT < 0) { this.play(v, L.graze, 0.3); if (v.grazeT < -5) v.grazeT = 6 + Math.random() * 8; } else this.play(v, L.tarn && v.st === 8 && v.actions[L.tarn] ? L.tarn : L.idle, 0.25); }   // look.tarn: reglos, solange der Gegner niemanden bemerkt hat
      }
      if (v.takt && v.takt[0] === v.cur) v.cur.timeScale = v.takt[1] / (v.st === 2 ? this.ausholen(v) : 1);   // der Schlag sitzt genau dann, wenn der Schaden kommt
      // Bewegung: ferne Gegner nur in jedem zweiten oder dritten Bild, was gerade niemand sieht gar nicht
      v.lag = (v.lag || 0) + dt * (v.slow ? 0.5 : 1) * (v.stun || v.halt && !v.def.boss && !v.def.mini ? 0 : 1) * (v.halt ? 0.12 : 1); if (!v.root.visible) continue;
      const dran = !!v.bossBar || (this.frame + id) % taktBei(v.root.position.x, v.root.position.z, off) === 0; v.skel ??= knochenVon(v.root); for (const s of v.skel) s.rast = !dran;
      if (dran) { v.mixer.update(v.lag); v.lag = 0; }
      this.neige(v, dt);
      L.tick?.(this, v, dt);   // eigene Wirkung je Frame (z. B. Flammenaura des Phönix)
      if (v.flashT > 0) v.flashT -= dt;
      const want = v.flashT > 0 ? 2 : v.slow || v.stun || v.halt ? 1 : 0;
      if (want !== v.tint) { v.tint = want; for (const m of v.mats) { const c = m.userData.dis?.uTon.value; if (want === 2) { if (v.look.treffer) c?.setRGB(...v.look.treffer); else c?.setScalar(v.bossBar ? 0.16 : 0.34); } else if (want === 1) c?.setRGB(0.05, 0.2, 0.42); else c?.setScalar(0); } }
      if (!want && v.glimm) for (const m of v.mats) m.userData.dis?.uTon.value.copy(v.glimm);   // zweite Phase: der Körper glimmt in der Farbe des Bosses (bosswerk.js)
      if (v.bar?.visible || v.bossBar?.visible) v.balken?.update(dt, v.hp / 100);
      if (v.bar?.visible) { if (v.fill) v.fill.scale.x = Math.max(0.001, v.hp / 100) * v.barW; v.bar.quaternion.copy(camQuat).premultiply(_gegen.copy(v.root.quaternion).invert()); }
      if (v.bossBar) { v.bossBar.visible = !v.dead && v.st !== 5 && (v.st !== 8 || v.hp < 100); if (v.bossFill) v.bossFill.scale.x = Math.max(0.001, v.hp / 100) * v.bossW; if (v.bossStrich) this.strich(v, dt); v.bossBar.quaternion.copy(camQuat).premultiply(_gegen.copy(v.root.quaternion).invert()); }
      // Zeichen für Fluch (lila) und Markierung (gelb), Partikel für Brand, Gift und Fessel
      const sign = v.dead || this.runeFX.live.has(v.runeMark) ? 0 : v.curse ? 1 : v.mark ? 2 : 0;
      if (sign !== (v.sign || 0)) { v.sign = sign; if (sign && !v.marker) { v.marker = glow(0xffffff, 0.55, 0.95); v.marker.material.map=texture('mark'); v.marker.position.y = (v.look.bar || v.def.hc * 2) + 0.75; v.marker.material.depthTest = false; v.root.add(v.marker); } if (v.marker) { v.marker.visible = !!sign; v.marker.material.color.set(sign === 1 ? 0xb04aff : 0xffe04a); } }
      if (v.marker?.visible) v.marker.scale.setScalar(0.5 + Math.sin(this.time * 6 + id) * 0.08);
      if (!v.dead && (v.burn || v.poison || v.rooted) && Math.random() < dt * 14) { const p = v.root.position.clone(); p.y += v.burn || v.poison ? v.def.hc : 0.2; fx.emit(p, 1, v.burn ? (Math.random() < 0.5 ? 0xff7a20 : 0xffc040) : v.poison ? 0x9aff3a : 0x5fc04a, { speed: 0.6, life: 0.6, gravity: v.burn ? -2.5 : -1, jitter: v.def.radius }); }
    }
    this.auftritte.update(dt); this.updateSchatten();
    for (const v of [...this.projs.values(), ...this.predicted.values()]) {
      v.vy -= v.g * dt; v.sx += v.vx * dt; v.sy += v.vy * dt; v.sz += v.vz * dt;
      const kk = Math.min(1, dt * 20); v.x += (v.sx - v.x) * kk; v.y += (v.sy - v.y) * kk; v.z += (v.sz - v.z) * kk;
      v.mesh.position.set(v.x, v.y, v.z);
      if (v.mesh.userData.orient) v.mesh.lookAt(v.x + v.vx, v.y + v.vy, v.z + v.vz);
      if (v.kind === 'fels') v.mesh.rotation.x += dt * 6; v.mesh.userData.bw?.(v, dt);
      if (v.st) { v.t += dt; if (Math.abs(v.vx) + Math.abs(v.vy) + Math.abs(v.vz) > 0.01) v.st.tick(v, dt, fx, this.ctx.beams, v.t); }
      else if (v.trail) fx.emit(v.mesh.position, v.trail, v.kind === 'feuerball' || v.kind === 'glut' ? (Math.random() < 0.5 ? v.col : 0xffc040) : v.col, { speed: 0.4, life: 0.35, spread: 0.5, gravity: v.kind === 'feuerball' ? -1 : 0 });
    }
    for (const [cid, v] of this.predicted) { v.predT -= dt; if (v.predT <= 0) { this.scene.remove(v.mesh); this.predicted.delete(cid); } }
    for (const [id, p] of this.picks) { const m = p.mesh; m.position.x += (p.tx - m.position.x) * k; m.position.z += (p.tz - m.position.z) * k; m.position.y += (p.ty + Math.sin(this.time * 2.5 + id) * 0.06 - m.position.y) * k; m.update(dt, players[0]?.head); }
    // Eingesammeltes fliegt zum nächsten Spieler, Verfallenes löst sich nach oben auf
    for (let i = this.fliegend.length - 1; i >= 0; i--) { const v = this.fliegend[i], m = v.mesh; if (v.pl === undefined) { let b = 3.4; v.pl = null; for (const p of players) { const d = p.head ? Math.hypot(p.head.x - m.position.x, p.head.z - m.position.z) : 99; if (d < b) { b = d; v.pl = p; } } } if (!m.fliege(dt, v.pl ? _ziel.set(v.pl.head.x, v.pl.head.y - 0.45, v.pl.head.z) : null, fx, v.col)) { m.dispose(); this.fliegend.splice(i, 1); } }
    this.updateZones(dt, fx);
    // Schutzzauber als Hülle um den Spieler
    for (const b of this.buffs) {
      b.t -= dt;
      const pl = players.find(p => p.id === b.pid);
      const ich = b.pid === this.ctx.myId(); b.alter = (b.alter || 0) + dt;
      if (!b.mesh) { const n = HUELLE[b.b] || 'Huelle_Schild', alt = fundDa(n) ? null : new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 12), basic(FUND[n], { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); b.mesh = new Fundstueck(n, { alt, eigen: true }); this.scene.add(b.mesh); }
      if (pl) b.mesh.position.set(pl.head.x, pl.head.y - (b.b === 'stein' && ich ? 1.2 : 0.6), pl.head.z);
      // geht mit Schwung auf, atmet leicht und fällt am Ende in sich zusammen; um den eigenen Kopf weiter, damit die Sicht frei bleibt
      const auf = Math.min(1, b.alter / 0.45), zu = Math.min(1, Math.max(0, b.t) / 0.35), g = (1 + 2.7 * (auf - 1) ** 3 + 1.7 * (auf - 1) ** 2) * zu * zu * (3 - 2 * zu) * (ich ? 1.22 : 1.02) * (1 + 0.012 * Math.sin(this.time * 3));
      b.mesh.scale.setScalar(Math.max(0.01, g)); b.mesh.rotation.y += dt * (1 - auf + 1 - zu) * 9; b.mesh.update(dt);
      // um den eigenen Kopf nach dem Aufleuchten zurückhaltend, damit Ziel und Rune gut zu sehen sind; die letzte Sekunde kündigt das Ende an
      if (b.mesh.u) { const an = Math.max(0, 1 - b.alter / 0.9), aus = b.t < 1 ? 0.5 + 0.5 * Math.sin(b.t * 25) : 0; b.mesh.u.uLade.value = (ich ? -0.30 : 0.15) + 0.6 * an + (ich ? 0.25 : 0.4) * aus; }
      if (b.t <= 0) { b.mesh.alt?.material.dispose(); b.mesh.dispose(); }
    }
    this.buffs = this.buffs.filter(b => b.t > 0);
    this.truhen.update(dt, this.time, camPos, { fx, blitz: this.ctx.flash }); this.truhen.ferne?.update(camPos, this.ctx.camera.getWorldDirection(this.blick ||= V()));
  }

  // Strich bei halbem Leben: ruhig golden, blitzt beim Durchbrechen auf, danach glüht der Balken
  strich(v, dt) {
    const zwei = v.hp <= 50, s = v.bossStrich, u = s.material.uniforms; if (zwei !== !!v.strichZwei) { v.strichZwei = zwei; v.strichT = zwei ? 1 : 0; } v.strichT = Math.max(0, (v.strichT || 0) - dt * 0.7);
    u.t.value = this.time; u.an.value += ((zwei ? 1 : 0) - u.an.value) * Math.min(1, dt * 4); s.scale.setScalar(1 + v.strichT * 0.9); const g = zwei ? 0.86 + 0.14 * Math.sin(this.time * 5) : 1; v.bossFill.material.color.setRGB(1 + (zwei ? 0.35 * v.strichT : 0), g * (zwei ? 0.72 : 1), g * (zwei ? 0.62 : 1));
  }
  bossInfo() { if (this.bossId == null) return null; const v = this.enemies.get(this.bossId); return v && !v.dead ? { name: v.def.name, hp: v.hp } : null; }
  // Todesnebel schon beim Vorwärmen bauen (samples): Sonst übersetzt die Brille seine Shader erst, wenn er mitten im Kampf aufzieht
  baueNebelwand() {
    if (!this.nebelwand && this.L.fog && hatHimmel(['dunst', 'decke_1_l', 'decke_1_d'])) this.nebelwand = todesnebel(new THREE.Color(...new THREE.Color(NEBELFARBE[this.ctx.ebene] ?? 0x9aa8a4).toArray().map(v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)), V(...(NEBELSCHEIN[this.ctx.ebene] || [0.6, 0.9, 1.0])), istLeicht());
    return this.nebelwand;
  }
  // Nebelring: steht am Rand des sicheren Bereichs; wer draußen ist, sieht kaum noch etwas
  updateFog(dt) {
    const F = this.L.fog, scene = this.scene; if (!F) return;
    this.schleier ||= new THREE.Color(NEBELFARBE[this.ctx.ebene] ?? 0x8a9694).multiplyScalar(0.85);
    if (!this.fogMesh) {
      if (!this.fogR) return;
      if (this.baueNebelwand()) { this.fogMesh = this.nebelwand.wand; scene.add(this.fogMesh, this.nebelwand.fetzen); }
      else {
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { t: { value: 0 }, R: { value: 1 }, muster: { value: this.bw.muster }, farbe: { value: new THREE.Color(NEBELFARBE[this.ctx.ebene] ?? 0x9aa8a4) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform float t; uniform float R; uniform vec3 farbe; uniform sampler2D muster; varying vec3 vP;
          // Schwaden in echter Größe, egal wie weit der Ring ist: das Muster wird von zwei Seiten aufgelegt und nach der Wandrichtung gemischt
          vec3 lage(float m, vec2 zug, vec2 w){ vec2 q = vP.xz * R * m; float h = vP.y * m * 0.9; return texture2D(muster, vec2(q.x, h) + zug).rgb * w.x + texture2D(muster, vec2(q.y + 0.37, h) + zug).rgb * w.y; }
          void main(){ vec2 w = vP.zx * vP.zx; w = w * w; w /= w.x + w.y; float h = vP.y;
          vec3 a = lage(0.019, vec2(t * 0.005, -t * 0.006), w), b = lage(0.053, vec2(-t * 0.011 + a.g * 0.12, -t * 0.014 + a.g * 0.09), w); float n = a.g * 0.6 + b.g * 0.4, f = b.g;
          float al = smoothstep(30.0, 8.0, h + (0.5 - n) * 40.0) * (0.72 + 0.4 * n), licht = smoothstep(0.28, 0.72, n * 0.7 + f * 0.3);
          vec3 c = mix(farbe * 0.62, mix(farbe, vec3(1.0), 0.45), licht) + farbe * smoothstep(0.55, 0.9, f) * 0.18;   // Kämme fangen Licht
          gl_FragColor = vec4(c, clamp(al, 0.0, 0.96)); }` });
      this.fogMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 72, 1, true).translate(0, 16, 0), mat); this.fogMesh.renderOrder = 900; this.fogMesh.frustumCulled = false; scene.add(this.fogMesh); }
      this.fogBase = this.world.nebelBasis || (scene.fog ? { c: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far } : null); if (this.world.nebelBasis) this.fogBase.fremd = true; this.fogShow = 0; this.fogOut = 0;
    }
    this.fogShow += ((this.fogR || this.fogShow) - this.fogShow) * Math.min(1, dt * 3);
    this.fogMesh.visible = this.fogR > 0; if (!this.fogR) { this.fogShow = 0; }
    const cam = this.ctx.camera.getWorldPosition(V()), d = Math.hypot(cam.x - F.x, cam.z - F.z);
    if (this.nebelwand) this.nebelwand.stelle(F.x, this.L.heightAt(F.x, F.z), F.z, this.fogShow || 1); else this.fogMesh.position.set(F.x, this.L.heightAt(F.x, F.z) - 4, F.z), this.fogMesh.scale.set(this.fogShow || 1, 1, this.fogShow || 1); this.fogMesh.material.uniforms.t.value = this.time; this.fogMesh.material.uniforms.R.value = this.fogShow || 1;
    // draußen: dichter grauer Schleier
    const out = this.fogR > 0 && d > this.fogR ? 1 : 0; this.fogOut += (out - this.fogOut) * Math.min(1, dt * 2.5); SCHLEIER.set(...this.schleier.toArray().map(v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), this.fogOut < 0.004 ? 0 : this.fogOut);
    this.nebelwand?.update(this.time, cam, this.fogOut);
    if (this.fogBase && scene.fog) { const k = this.fogOut; scene.fog.color.copy(this.fogBase.c).lerp(this.schleier, k); scene.fog.near = this.fogBase.n + (1.5 - this.fogBase.n) * k; const weit = this.fogBase.f + (this.world.mehr?.nebel || 0); scene.fog.far = weit + (16 - weit) * k; if (scene.background?.isColor && this.bgBase === undefined) this.bgBase = scene.background.clone(); if (this.bgBase) scene.background.copy(this.fogBase.bg || this.bgBase).lerp(this.schleier, k); }
  }
  inFog() { return (this.fogOut || 0) > 0.5; }

  updateSchatten() {
    const sch = this.schatten, A = sch.instanceMatrix.array; let n = 0;
    for (const v of this.enemies.values()) { const p = v.root.position; if (!v.root.visible || v.shs < 0.02 || n >= 160 || !v.die && p.y < (v.shy ?? p.y) - 2.5) continue; const o = n++ * 16, g = this.gefaelle(v), d = v.die, s = d ? v.shr : v.shs, x = d ? d.ox : 0, z = d ? d.oz : 0; A[o] = A[o + 10] = s; A[o + 1] = g.gx * s; A[o + 9] = g.gz * s; A[o + 5] = A[o + 15] = 1; A[o + 12] = p.x + x; A[o + 13] = (d ? this.L.heightAt(p.x, p.z) : v.shy ?? p.y) + g.gx * x + g.gz * z + 0.05; A[o + 14] = p.z + z; }
    sch.count = n; sch.visible = n > 0; if (n) { sch.instanceMatrix.clearUpdateRanges(); sch.instanceMatrix.addUpdateRange(0, n * 16); sch.instanceMatrix.needsUpdate = true; }
  }

  clear() {
    this.runeFX.clear(); this.bw.ab(); this.scene.remove(this.schatten); this.schatten.dispose();
    this.nebelwand?.weg(); this.nebelwand = null; if (this.fogMesh) { this.scene.remove(this.fogMesh); this.fogMesh.geometry.dispose(); this.fogMesh.material.dispose(); this.fogMesh = null; if (this.fogBase && this.scene.fog) { this.scene.fog.color.copy(this.fogBase.c); this.scene.fog.near = this.fogBase.n; this.scene.fog.far = this.fogBase.f; } if (this.bgBase) this.scene.background.copy(this.bgBase); }
    for (const v of this.enemies.values()) this.dropEnemy(v);
    for (const v of this.projs.values()) this.scene.remove(v.mesh);
    for (const v of this.predicted.values()) this.scene.remove(v.mesh);
    for (const v of [...this.picks.values(), ...this.fliegend]) v.mesh.dispose(); this.fliegend = [];
    for (const z of this.zones) this.dropZone(z);
    for (const b of this.buffs) b.mesh?.dispose();
    for (const c of Object.values(this.chests)) this.scene.remove(c.g); this.truhen?.weg();
    this.enemies.clear(); this.projs.clear(); this.predicted.clear(); this.picks.clear(); this.zones = []; this.buffs = [];
  }
}
