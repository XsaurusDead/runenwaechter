import * as THREE from 'three';
import { Particles, FloatingTexts, Beams, GLOW, makeTextSprite } from './fx.js';
import { AREAS, AREA_NAMES, ARENA_R, resolveCollision } from './world.js';
import { Enemy, Projectile, Pickup, BOSS_NAMES } from './entities.js';
import { SPELLS, SPELL_BY_GESTURE, castSpell } from './spells.js';
import { recognize } from './gestures.js';
import { initAudio, sfx, setAmbient } from './audio.js';
import { CanvasPanel, drawHud, drawSpellbook, drawAnnouncement } from './ui.js';

const $ = id => document.getElementById(id);
const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// ================================================================ Grundgerüst
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
$('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 400);
const dolly = new THREE.Group();
dolly.add(camera); scene.add(dolly);
camera.position.set(0, 1.6, 0);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); sizeDrawCanvas();
});

const fx = new Particles(scene);
const texts = new FloatingTexts(scene);
const beams = new Beams(scene);
const flash = new THREE.PointLight(0xffffff, 0, 12, 1.2); scene.add(flash);
let flashT = 0;

// ================================================================ Spielstand
const SAVE_KEY = 'runenwaechter.v1';
const defaultSave = () => ({ level: 1, xp: 0, gold: 0, runes: 0, up: { vit: 0, mana: 0, power: 0 }, area: 0, loop: 0 });
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.level) return { ...defaultSave(), ...s, up: { ...defaultSave().up, ...(s.up || {}) } };
  } catch (e) { /* kein Speicher */ }
  return defaultSave();
}
let save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* egal */ } }
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ save }));
hot?.ready?.(d => { if (d?.save?.level) { save = { ...defaultSave(), ...d.save }; refreshMenu(); } });

const stats = {
  maxHp: () => 100 + (save.level - 1) * 10 + save.up.vit * 20,
  maxMana: () => 100 + (save.level - 1) * 8 + save.up.mana * 10,
  regen: () => 9 * (1 + 0.2 * save.up.mana),
  power: () => (1 + 0.06 * (save.level - 1)) * (1 + 0.1 * save.up.power) * (1 + 0.03 * save.runes),
  xpNext: () => 60 + (save.level - 1) * 40,
};
const P = { hp: 100, mana: 100, invuln: 0, hurt: 0 };

// ================================================================ Gemeinsamer Kontext
const G = {
  scene, camera, fx, texts, beams,
  enemies: [], projectiles: [], pickups: [], timers: [],
  playerHead: V(), camQuat: new THREE.Quaternion(),
  area: null, arenaR: ARENA_R,
  get player() { return save; },
  state: 'menu', started: false, mode: 'desk',
  wave: 0, waveState: 'between', nextWaveT: 0, spawnQueue: [],
  inter: null, fade: 0, fadeTarget: 0, shakeT: 0,
  spellPower: () => stats.power(),
  later(t, fn) { this.timers.push({ t, fn }); },
};

G.findTarget = (origin, dir, maxAngle, maxDist) => {
  let best = null, bs = Infinity;
  const c = V();
  for (const e of G.enemies) {
    if (e.dead || (e.state === 'spawn' && e.stateT > 0.5)) continue;
    e.center(c).sub(origin);
    const d = c.length();
    if (d > maxDist || d < 0.01) continue;
    const ang = Math.acos(THREE.MathUtils.clamp(c.dot(dir) / d, -1, 1));
    if (ang > maxAngle) continue;
    const s = ang + d * 0.005;
    if (s < bs) { bs = s; best = e; }
  }
  return best;
};

G.flashLight = (pos, color, dur) => { flash.position.copy(pos); flash.color.set(color); flash.intensity = 5; flashT = dur; };

G.explode = (pos, radius, dmg, color, primary, primaryDmg) => {
  if (primary && !primary.dead) primary.hurt(primaryDmg, G, { color: '#ffb060' });
  for (const e of G.enemies) {
    if (e.dead || e === primary) continue;
    const d = e.center(V()).distanceTo(pos);
    if (d < radius + e.radius) e.hurt(dmg * (1 - 0.5 * d / (radius + e.radius)), G, { color: '#ffb060', silent: true });
  }
  for (const p of G.projectiles) if (p.owner === 'enemy' && !p.dead && p.pos.distanceTo(pos) < radius) p.destroy(G, true);
  fx.emit(pos, Math.round(40 * radius), color, { speed: 3.5 * radius, life: 0.7, gravity: -0.5, drag: 3 });
  fx.emit(pos, Math.round(15 * radius), 0xffe8a0, { speed: 2 * radius, life: 0.4, drag: 3 });
  fx.emit(pos, Math.round(10 * radius), 0x553322, { speed: radius, life: 1.2, gravity: -0.8, drag: 1 });
  G.flashLight(pos, color, 0.25);
  sfx('explode');
  if (radius > 3) G.shake(0.35);
};

G.meteor = (target, dmg, radius) => {
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.25, radius, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a20, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  ring.position.copy(target).setY(0.04);
  beams.mesh(ring, 1.0, (o, k) => { o.material.opacity = 0.4 + 0.5 * Math.sin(k * 30) ** 2; });
  const start = target.clone().add(V().set(5, 22, 3));
  const rock = new THREE.Group();
  rock.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), new THREE.MeshBasicMaterial({ color: 0xff6a20 })));
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff7a20, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  gl.scale.setScalar(5); rock.add(gl);
  beams.mesh(rock, 1.0, (o, k) => {
    o.position.lerpVectors(start, target, Math.min(1, k * k * 1.1));
    o.rotation.x += 0.2;
    fx.emit(o.position, 6, Math.random() < 0.5 ? 0xff4a10 : 0xffc040, { speed: 1, life: 0.6, spread: 0.8 });
  });
  G.later(0.95, () => {
    G.explode(target.clone().setY(0.5), radius, dmg, 0xff5a10, null, 0);
    fx.emit(target.clone().setY(0.2), 120, 0xff8a30, { speed: 9, life: 1, gravity: 4, drag: 2 });
    G.shake(0.6);
  });
};

G.shake = (a) => { G.shakeT = Math.max(G.shakeT, a); if (G.mode === 'vr') hands.forEach(h => pulse(h, 0.6, 120)); };

G.hurtPlayer = (dmg, src) => {
  if (G.state !== 'playing' || P.invuln > 0) return;
  P.hp -= dmg; P.invuln = 0.35; P.hurt = 1;
  sfx('hurt');
  hands.forEach(h => pulse(h, 1, 150));
  if (P.hp <= 0) { P.hp = 0; playerDied(src); }
};

G.healPlayer = (amount) => {
  const before = P.hp;
  P.hp = Math.min(stats.maxHp(), P.hp + amount);
  const gained = Math.round(P.hp - before);
  if (gained >= 1) texts.add('+' + gained, headForward(1.2).setY(G.playerHead.y - 0.25), '#7dff9a', 0.14);
};

G.spawnEnemyProjectile = (kind, pos, vel, dmg) => {
  if (kind === 'orb') G.projectiles.push(new Projectile(G, { kind, pos, vel, owner: 'enemy', damage: dmg, radius: 0.18, color: 0xa050ff, size: 0.22, life: 6 }));
  else G.projectiles.push(new Projectile(G, { kind, pos, vel, owner: 'enemy', damage: dmg, radius: 0.32, gravity: 9.8, life: 4 }));
};

G.onEnemyKilled = (e, pos) => {
  const boss = e.def.boss;
  addXp(Math.round(e.def.xp * (1 + 0.2 * save.loop)));
  const coinVal = Math.max(1, Math.round(1 + save.area * 0.5 + save.loop));
  const [a, b] = e.def.gold;
  let total = (a + Math.floor(Math.random() * (b - a + 1))) * coinVal;
  const coins = Math.min(boss ? 14 : 5, total);
  for (let i = 0; i < coins; i++) {
    const v = i === coins - 1 ? total : Math.max(1, Math.floor(total / (coins - i)));
    total -= v;
    G.pickups.push(new Pickup(G, 'gold', pos, v));
  }
  if (boss || Math.random() < 0.18) G.pickups.push(new Pickup(G, 'hp', pos, 25));
  if (boss || Math.random() < 0.25) G.pickups.push(new Pickup(G, 'mana', pos, 35));
  if (boss || Math.random() < 0.05) G.pickups.push(new Pickup(G, 'rune', pos, 1));
  if (boss) { G.pickups.push(new Pickup(G, 'hp', pos, 25)); announce([`${e.name} besiegt!`, { t: 'Sammle die Beute ein', c: '#ffc83a' }], 3); }
};

G.collectPickup = (p) => {
  const at = G.playerHead.clone().add(headForward(0.6).sub(G.playerHead)).setY(G.playerHead.y - 0.35);
  if (p.kind === 'gold') { save.gold += p.value; sfx('coin'); texts.add('+' + p.value, at, '#ffc83a', 0.14, 0.7); }
  else if (p.kind === 'hp') { G.healPlayer(p.value); sfx('potion'); }
  else if (p.kind === 'mana') { P.mana = Math.min(stats.maxMana(), P.mana + p.value); sfx('potion'); texts.add('+' + p.value + ' Mana', at, '#6aaaff', 0.16); }
  else if (p.kind === 'rune') { save.runes++; sfx('rune'); announce(['Rune gefunden!', { t: '+3 % Zauberkraft (dauerhaft)', c: '#d8a0ff' }], 2.5); persist(); }
};

G.checkInteractableHit = (pos, r) => {
  const I = G.inter;
  if (!I) return false;
  if (!I.chest.opened && pos.distanceTo(I.chest.center) < 0.6 + r) { openChest(); return true; }
  for (const o of I.orbs) if (o.mesh.position.distanceTo(pos) < 0.25 + r) { buyUpgrade(o); return true; }
  return false;
};

// ================================================================ Fortschritt
function addXp(n) {
  save.xp += n;
  while (save.xp >= stats.xpNext()) {
    save.xp -= stats.xpNext();
    save.level++;
    P.hp = stats.maxHp(); P.mana = stats.maxMana();
    const unlocked = SPELLS.filter(s => s.level === save.level);
    const lines = [`Stufe ${save.level}!`, { t: 'Mehr Leben, Mana und Zauberkraft', c: '#ffe2a0' }];
    for (const s of unlocked) lines.push({ t: `Neuer Zauber: ${s.name} – ${s.gestureName} zeichnen`, c: '#' + new THREE.Color(s.color).getHexString() });
    announce(lines, unlocked.length ? 5 : 3);
    sfx('levelUp');
    for (let i = 0; i < 5; i++) fx.emit(V().set(G.playerHead.x, 0.2 + i * 0.4, G.playerHead.z), 30, 0xffd870, { speed: 2, life: 1.2, gravity: -1, jitter: 1.2 });
    redrawBook();
  }
  persist();
}

const UPGRADES = [
  { key: 'vit', name: 'Lebenskraft', eff: '+20 max. Leben', color: 0xff4a5a, x: -2.4 },
  { key: 'power', name: 'Zaubermacht', eff: '+10 % Schaden', color: 0xc070ff, x: 0 },
  { key: 'mana', name: 'Manaquelle', eff: '+10 Mana, +20 % Regeneration', color: 0x4aa0ff, x: 2.4 },
];
const upCost = (k) => Math.round(30 * Math.pow(1.6, save.up[k]));

function buyUpgrade(o) {
  if (o.cool > 0) return;
  o.cool = 0.8;
  const cost = upCost(o.def.key);
  if (save.gold < cost) { sfx('deny'); texts.add(`Noch ${cost - save.gold} Gold nötig`, o.mesh.position.clone().setY(1.9), '#ff9a8a', 0.16); return; }
  save.gold -= cost; save.up[o.def.key]++;
  if (o.def.key === 'vit') P.hp += 20;
  if (o.def.key === 'mana') P.mana += 10;
  sfx('buy');
  fx.emit(o.mesh.position, 60, o.def.color, { speed: 3, life: 0.9, gravity: -1 });
  texts.add(o.def.eff, o.mesh.position.clone().setY(1.9), '#ffffff', 0.15);
  updateOrbLabel(o);
  persist();
}

// ================================================================ Gebiete & Wellen
const WAVES = [
  [['slime', 'slime', 'slime'], ['slime', 'slime', 'slime', 'slime', 'slime'], ['slime', 'slime', 'skeleton', 'skeleton'], ['golem', 'slime', 'slime']],
  [['skeleton', 'skeleton', 'skeleton'], ['skeleton', 'skeleton', 'skeleton', 'ghost', 'ghost'], ['skeleton', 'skeleton', 'skeleton', 'skeleton', 'ghost', 'ghost'], ['golem', 'ghost', 'ghost']],
  [['ghost', 'ghost', 'ghost', 'skeleton', 'skeleton'], ['skeleton', 'skeleton', 'skeleton', 'skeleton', 'ghost', 'ghost', 'ghost'], ['skeleton', 'skeleton', 'skeleton', 'skeleton', 'ghost', 'ghost', 'ghost', 'slime', 'slime'], ['golem', 'ghost', 'ghost', 'ghost']],
];
function waveList(area, w) {
  const list = [...WAVES[area][w]];
  for (let i = 0; i < Math.min(3, save.loop); i++) list.push(i % 2 ? 'ghost' : 'skeleton');
  return list;
}

function disposeTree(o) {
  o.traverse(c => {
    c.geometry?.dispose?.();
    const ms = Array.isArray(c.material) ? c.material : c.material ? [c.material] : [];
    for (const m of ms) { if (m.map && m.map !== GLOW) m.map.dispose(); m.dispose(); }
  });
}

function clearEntities() {
  for (const e of G.enemies) scene.remove(e.root);
  for (const p of G.projectiles) scene.remove(p.mesh);
  for (const p of G.pickups) scene.remove(p.mesh);
  G.enemies = []; G.projectiles = []; G.pickups = []; G.spawnQueue = []; G.timers = [];
  texts.clear(); beams.clear(); fx.clear();
}

function loadArea(idx) {
  if (G.area) { scene.remove(G.area.group); disposeTree(G.area.group); }
  removeInteractables();
  clearEntities();
  G.area = AREAS[idx]();
  scene.add(G.area.group);
  scene.fog = G.area.fog;
  scene.background = G.area.fog.color.clone();
  G.area.emitAcc = G.area.emitters.map(() => 0);
}

function resetPlayerPos() {
  dolly.position.set(0, 0, 2);
  dolly.rotation.set(0, 0, 0);
  if (G.mode !== 'vr') { camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0); }
}

function startArea(idx) {
  save.area = idx; persist();
  loadArea(idx);
  resetPlayerPos();
  G.wave = 0; G.waveState = 'between'; G.nextWaveT = 4.5;
  P.hp = stats.maxHp(); P.mana = stats.maxMana();
  setAmbient(G.area.key);
  const depth = save.loop ? ` · Tiefe ${save.loop + 1}` : '';
  announce([G.area.name + depth, { t: `Überlebe ${WAVES[idx].length} Wellen`, c: '#d8cce8' }], 4);
}

function startWave() {
  const list = waveList(save.area, G.wave);
  G.waveState = 'fighting';
  G.spawnQueue = list.map((type, i) => ({ type, t: 0.4 + i * 0.7 }));
  const last = G.wave === WAVES[save.area].length - 1;
  announce(last ? [`Letzte Welle`, { t: `${BOSS_NAMES[save.area]} erscheint!`, c: '#ff9a6a' }] : [`Welle ${G.wave + 1} / ${WAVES[save.area].length}`], 2.5);
  sfx('wave');
}

function spawnEnemy(type) {
  const pts = G.area.spawnPoints;
  const head = G.playerHead;
  let cands = pts.filter(p => Math.hypot(p.x - head.x, p.z - head.z) > 7);
  if (!cands.length) cands = pts;
  let p;
  if (type === 'golem') p = cands.reduce((a, b) => (Math.hypot(b.x - head.x, b.z - head.z) > Math.hypot(a.x - head.x, a.z - head.z) ? b : a));
  else p = cands[Math.floor(Math.random() * cands.length)];
  const pos = p.clone().add(V().set((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 1.5));
  G.enemies.push(new Enemy(type, pos, G, save.area, save.loop));
}

function areaCleared() {
  G.waveState = 'cleared';
  announce(['Gebiet gesäubert!', { t: 'Öffne die Truhe · stärke dich am Schrein', c: '#ffe2a0' }, { t: 'Betritt dann das Portal', c: '#b8a0ff' }], 6);
  createInteractables();
  persist();
}

// ---------------------------------------------------------------- Truhe, Schrein, Portal
function lam(color, extra = {}) { return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }); }

function createInteractables() {
  const grp = new THREE.Group();
  // Truhe
  const chest = new THREE.Group(); chest.position.set(0, 0, -3.2);
  const wood = lam(0x6a3e1e), gold = lam(0xe0b040, { emissive: 0x3a2800 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), wood); base.position.y = 0.25; chest.add(base);
  for (const x of [-0.3, 0.3]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.62), gold); band.position.set(x, 0.25, 0); chest.add(band); }
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.3); chest.add(lid);
  const lidM = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), wood);
  lidM.position.z = 0.3; lid.add(lidM);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), gold); lock.position.set(0, 0.45, 0.31); chest.add(lock);
  const cg = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd060, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); cg.scale.setScalar(2.2); cg.position.y = 0.4; chest.add(cg);
  grp.add(chest);

  // Schrein mit drei Kugeln
  const orbs = UPGRADES.map(def => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.0, 8), lam(0x5a5470)); ped.position.set(def.x, 0.5, -7 - Math.abs(def.x) * -0.15); grp.add(ped);
    const orb = new THREE.Group();
    orb.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 2), new THREE.MeshBasicMaterial({ color: def.color })));
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: def.color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); g.scale.setScalar(1.1); orb.add(g);
    orb.position.set(def.x, 1.3, ped.position.z); grp.add(orb);
    const o = { def, mesh: orb, label: null, cool: 0 };
    updateOrbLabel(o, grp);
    return o;
  });

  // Portal
  const portal = new THREE.Group(); portal.position.set(0, 0, -11.5);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.14, 10, 40), lam(0x8a7aa8, { emissive: 0x2a1a50 })); ring.position.y = 1.6; portal.add(ring);
  const discTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 5, 128, 128, 128);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.25, '#c8a0ff'); grd.addColorStop(0.7, '#5a30d0'); grd.addColorStop(1, 'rgba(40,10,120,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 6;
    for (let i = 0; i < 5; i++) { g.beginPath(); for (let a = 0; a < 9; a += 0.1) { const r = a * 13; g.lineTo(128 + Math.cos(a + i * 1.256) * r, 128 + Math.sin(a + i * 1.256) * r); } g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ map: discTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  disc.position.y = 1.6; portal.add(disc);
  const plabel = makeTextSprite(['Portal', { t: save.area === 2 ? 'Tiefer hinab …' : AREA_NAMES[save.area + 1], c: '#d8c0ff', f: 36 }], { width: 512, font: 52, color: '#ffe2a0' }, 0.5);
  plabel.position.y = 3.4; portal.add(plabel);
  grp.add(portal);

  scene.add(grp);
  G.inter = { grp, chest: { mesh: chest, lid, glow: cg, opened: false, center: V().set(0, 0.4, -3.2), openT: 0 }, orbs, portal: { mesh: portal, disc, ring } };
  sfx('portal');
}

function updateOrbLabel(o, grp = G.inter?.grp) {
  if (o.label) { o.label.parent?.remove(o.label); o.label.userData.dispose(); }
  const cost = upCost(o.def.key);
  o.label = makeTextSprite([o.def.name, { t: o.def.eff, c: '#d8cce8', f: 28 }, { t: `${cost} Gold · Stufe ${save.up[o.def.key]}`, c: '#ffc83a', f: 30 }], { width: 512, font: 40, color: '#ffffff' }, 0.42);
  o.label.position.copy(o.mesh.position).setY(2.05);
  grp?.add(o.label);
}

function removeInteractables() {
  if (!G.inter) return;
  scene.remove(G.inter.grp);
  disposeTree(G.inter.grp);
  G.inter = null;
}

function openChest() {
  const c = G.inter.chest;
  if (c.opened) return;
  c.opened = true;
  sfx('chest');
  const pos = c.center.clone().setY(0.7);
  const total = Math.round(40 * (1 + save.area * 0.6 + save.loop));
  for (let i = 0; i < 10; i++) G.pickups.push(new Pickup(G, 'gold', pos, Math.round(total / 10)));
  G.pickups.push(new Pickup(G, 'rune', pos, 1));
  if (save.area === 2) G.pickups.push(new Pickup(G, 'rune', pos, 1));
  G.pickups.push(new Pickup(G, 'hp', pos, 25), new Pickup(G, 'mana', pos, 35));
  fx.emit(pos, 80, 0xffd060, { speed: 3.5, life: 1, gravity: 2 });
}

function updateInteractables(dt, t) {
  const I = G.inter; if (!I) return;
  const head = G.playerHead;
  // Truhe
  const c = I.chest;
  if (c.opened) { c.openT = Math.min(1, c.openT + dt * 2.5); c.lid.rotation.x = -1.9 * c.openT; c.glow.material.opacity = 1 - c.openT; }
  else if (Math.hypot(head.x - c.center.x, head.z - c.center.z) < 1.3) openChest();
  // Schreinkugeln
  for (const o of I.orbs) {
    o.cool -= dt;
    o.mesh.position.y = 1.3 + Math.sin(t * 2 + o.def.x) * 0.06;
    o.mesh.rotation.y += dt;
    for (const h of hands) if (h.active && h.tipWorld.distanceTo(o.mesh.position) < 0.24) buyUpgrade(o);
  }
  // Portal
  I.portal.disc.rotation.z -= dt * 1.5;
  I.portal.ring.rotation.z += dt * 0.2;
  if (Math.random() < dt * 30) fx.emit(V().set((Math.random() - 0.5) * 2.4, 1.6 + (Math.random() - 0.5) * 2.4, -11.5), 1, 0xb090ff, { speed: 0.4, life: 1.2, gravity: -0.3 });
  if (G.state === 'playing' && Math.hypot(head.x, head.z + 11.5) < 1.1) enterPortal();
}

function enterPortal() {
  G.state = 'transition';
  sfx('portal');
  G.fadeTarget = 1;
  let next = save.area + 1;
  if (next >= AREAS.length) { next = 0; save.loop++; }
  G.later(1.0, () => { startArea(next); G.state = 'playing'; G.fadeTarget = 0; });
}

function playerDied(src) {
  G.state = 'dead';
  G.fadeTarget = 0.85;
  const lost = Math.floor(save.gold * 0.25);
  save.gold -= lost; persist();
  announce(['Du bist gefallen …', { t: src ? `besiegt von: ${src}` : '', c: '#ffb0a0' }, { t: lost ? `${lost} Gold verloren · Welle startet neu` : 'Die Welle startet neu', c: '#d8cce8' }], 4);
  G.later(4.0, () => {
    for (const e of G.enemies) scene.remove(e.root);
    for (const p of G.projectiles) scene.remove(p.mesh);
    G.enemies = []; G.projectiles = []; G.spawnQueue = [];
    P.hp = stats.maxHp(); P.mana = stats.maxMana();
    resetPlayerPos();
    G.waveState = 'between'; G.nextWaveT = 2.5;
    G.state = 'playing'; G.fadeTarget = 0;
  });
}

// ================================================================ Hände / Zauberstäbe
function makeWand(color) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.015, 0.32, 7).translate(0, 0.1, 0).rotateX(-Math.PI / 2), lam(0x5a3a26));
  g.add(handle);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.1, 7).rotateX(-Math.PI / 2), lam(0x2a1a12)); grip.position.z = 0.0; g.add(grip);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 5, 10), lam(0xd8b040, { emissive: 0x302000 })); ringM.position.z = -0.06; g.add(ringM);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), new THREE.MeshBasicMaterial({ color })); gem.position.z = -0.29; gem.scale.z = 1.6; g.add(gem);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  glow.scale.setScalar(0.12); glow.position.z = -0.29; g.add(glow);
  return { group: g, gem, glow, tip: new THREE.Vector3(0, 0, -0.29) };
}

function makeStrokeViz(color) {
  const max = 900;
  const pos = new Float32Array(max * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const mat = new THREE.PointsMaterial({ color, size: 0.035, map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  dolly.add(pts);
  return { pts, geo, pos, max, n: 0, fade: 0, mat };
}

const HAND_COLORS = [0xc08aff, 0x7ad8ff];
const hands = [0, 1].map(i => {
  const ctrl = renderer.xr.getController(i);
  dolly.add(ctrl);
  const wand = makeWand(HAND_COLORS[i]);
  wand.group.visible = false;
  ctrl.add(wand.group);
  const h = { i, ctrl, wand, source: null, handedness: i === 0 ? 'left' : 'right', active: false, drawing: false, pts: [], len: 0, cool: 0, tipWorld: V(), q0: new THREE.Quaternion(), stroke: makeStrokeViz(HAND_COLORS[i]) };
  ctrl.addEventListener('connected', e => { h.source = e.data; h.handedness = e.data.handedness || h.handedness; h.active = true; wand.group.visible = true; });
  ctrl.addEventListener('disconnected', () => { h.source = null; h.active = false; wand.group.visible = false; h.drawing = false; });
  ctrl.addEventListener('selectstart', () => beginStroke(h));
  ctrl.addEventListener('selectend', () => endStroke(h));
  return h;
});

function pulse(h, v, ms) { try { h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (e) { /* kein Rumble */ } }

function canCast() { return G.state === 'playing'; }

function camLocalQuat(out) {
  const qd = dolly.getWorldQuaternion(new THREE.Quaternion()).invert();
  return out.copy(camera.getWorldQuaternion(new THREE.Quaternion())).premultiply(qd);
}

function beginStroke(h) {
  if (!canCast()) return;
  h.drawing = true; h.pts = []; h.len = 0;
  camLocalQuat(h.q0);
  h.stroke.n = 0; h.stroke.fade = 0; h.stroke.mat.opacity = 1; h.stroke.mat.color.set(HAND_COLORS[h.i]);
  pulse(h, 0.15, 30);
}

function sampleStroke(h) {
  const tipLocal = dolly.worldToLocal(h.tipWorld.clone());
  const last = h.pts[h.pts.length - 1];
  if (!last || last.distanceTo(tipLocal) > 0.004) {
    if (last) h.len += last.distanceTo(tipLocal);
    h.pts.push(tipLocal);
    const s = h.stroke;
    if (s.n < s.max) { s.pos[s.n * 3] = tipLocal.x; s.pos[s.n * 3 + 1] = tipLocal.y; s.pos[s.n * 3 + 2] = tipLocal.z; s.n++; s.geo.setDrawRange(0, s.n); s.geo.attributes.position.needsUpdate = true; }
    if (h.pts.length % 6 === 0) pulse(h, 0.05, 10);
  }
}

function endStroke(h) {
  if (!h.drawing) return;
  h.drawing = false;
  h.stroke.fade = 0.6;
  if (!canCast()) return;
  const origin = h.tipWorld.clone();
  const dir = V().set(0, 0, -1).applyQuaternion(h.ctrl.getWorldQuaternion(new THREE.Quaternion())).normalize();
  let spell = null;
  if (h.len < 0.09) spell = SPELL_BY_GESTURE.tippen;
  else {
    const right = V().set(1, 0, 0).applyQuaternion(h.q0), up = V().set(0, 1, 0).applyQuaternion(h.q0);
    const r = recognize(h.pts.map(p => ({ x: p.dot(right), y: p.dot(up) })));
    spell = r.name ? SPELL_BY_GESTURE[r.name] : null;
  }
  if (spell) h.stroke.mat.color.set(spell.color);
  tryCast(spell, origin, dir, h);
}

function tryCast(spell, origin, dir, h) {
  if (!spell) { sfx('fizzle'); fx.emit(origin, 15, 0x777777, { speed: 1, life: 0.5 }); texts.add('?', origin.clone().add(V().set(0, 0.12, 0)), '#bbbbbb', 0.16, 0.7); return; }
  if (spell.level > save.level) { sfx('locked'); texts.add(`${spell.name}: ab Stufe ${spell.level}`, origin.clone().add(V().set(0, 0.15, 0)), '#e6b84a', 0.14); return; }
  if (P.mana < spell.mana) { sfx('fizzle'); texts.add('Zu wenig Mana', origin.clone().add(V().set(0, 0.15, 0)), '#6aaaff', 0.14); return; }
  if (h.cool > 0) return;
  h.cool = spell.gesture === 'tippen' ? 0.22 : 0.35;
  P.mana -= spell.mana;
  castSpell(G, spell, origin, dir);
  if (spell.gesture !== 'tippen') texts.add(spell.name, origin.clone().addScaledVector(dir, 1.2).add(V().set(0, 0.25, 0)), '#' + new THREE.Color(spell.color).getHexString(), 0.16, 0.8);
  pulse(h, spell.gesture === 'tippen' ? 0.3 : 0.8, spell.gesture === 'tippen' ? 40 : 100);
}

// ================================================================ Browser-Steuerung (ohne VR)
const deskWand = makeWand(0xc08aff);
deskWand.group.position.set(0.2, -0.2, -0.42);
deskWand.group.rotation.set(0.25, 0.15, 0);
camera.add(deskWand.group);
const deskHand = { i: 0, ctrl: deskWand.group, wand: deskWand, cool: 0, tipWorld: V(), desktop: true };
const drawCv = $('draw'), dctx = drawCv.getContext('2d');
function sizeDrawCanvas() { drawCv.width = innerWidth * devicePixelRatio; drawCv.height = innerHeight * devicePixelRatio; }
sizeDrawCanvas();
const keys = {};
let mouseDraw = null, look = null;

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (G.mode !== 'desk' || G.state === 'menu') return;
  if (e.code === 'Escape') pauseToMenu();
  if (e.code === 'KeyB') $('deskbook').classList.toggle('small');
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= SPELLS.length && canCast()) {
    // Abkürzung zum Testen: Zauber auf die Bildschirmmitte
    const dir = V(); camera.getWorldDirection(dir);
    deskWand.group.updateWorldMatrix(true, true);
    tryCast(SPELLS[n - 1], deskWand.group.localToWorld(deskWand.tip.clone()), dir, deskHand);
  }
});
addEventListener('keyup', e => { keys[e.code] = false; });
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => {
  if (G.mode !== 'desk' || G.state === 'menu') return;
  renderer.domElement.setPointerCapture(e.pointerId);
  if (e.button === 2 || e.button === 1) look = { x: e.clientX, y: e.clientY };
  else if (e.button === 0 && canCast()) { mouseDraw = [{ x: e.clientX, y: e.clientY }]; sfx('draw'); }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (look) {
    dolly.rotation.y -= (e.clientX - look.x) * 0.004;
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - (e.clientY - look.y) * 0.004, -1.2, 1.2);
    look = { x: e.clientX, y: e.clientY };
  }
  if (mouseDraw) { mouseDraw.push({ x: e.clientX, y: e.clientY }); drawMouseStroke(); }
});
renderer.domElement.addEventListener('pointerup', e => {
  if (look && (e.button === 2 || e.button === 1)) { look = null; return; }
  if (!mouseDraw) return;
  const pts = mouseDraw; mouseDraw = null;
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let spell, aim;
  if (len < 18) { spell = SPELL_BY_GESTURE.tippen; aim = pts[pts.length - 1]; }
  else {
    const r = recognize(pts.map(p => ({ x: p.x, y: -p.y })));
    spell = r.name ? SPELL_BY_GESTURE[r.name] : null;
    aim = pts.reduce((a, p) => ({ x: a.x + p.x / pts.length, y: a.y + p.y / pts.length }), { x: 0, y: 0 });
  }
  fadeMouseStroke(pts, spell);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(aim.x / innerWidth * 2 - 1, -(aim.y / innerHeight) * 2 + 1), camera);
  deskWand.group.updateWorldMatrix(true, true);
  const origin = deskWand.group.localToWorld(deskWand.tip.clone());
  // Richtung: vom Stab zu dem Punkt, auf den die Maus zeigt (in ~15 m Entfernung)
  const target = ray.ray.origin.clone().addScaledVector(ray.ray.direction, 15);
  tryCast(spell, origin, target.sub(origin).normalize(), deskHand);
});

function drawMouseStroke(pts = mouseDraw, color = '#d8b0ff', alpha = 1) {
  dctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  dctx.clearRect(0, 0, innerWidth, innerHeight);
  if (!pts || pts.length < 2) return;
  dctx.globalAlpha = alpha;
  dctx.lineCap = dctx.lineJoin = 'round';
  for (const [w, c] of [[14, 'rgba(160,100,255,0.35)'], [5, color], [2, '#ffffff']]) {
    dctx.strokeStyle = c; dctx.lineWidth = w; dctx.beginPath();
    pts.forEach((p, i) => i ? dctx.lineTo(p.x, p.y) : dctx.moveTo(p.x, p.y)); dctx.stroke();
  }
  dctx.globalAlpha = 1;
}
function fadeMouseStroke(pts, spell) {
  const col = spell ? '#' + new THREE.Color(spell.color).getHexString() : '#888888';
  let a = 1;
  const step = () => { a -= 0.08; if (mouseDraw) return; if (a <= 0) { drawMouseStroke(null); return; } drawMouseStroke(pts, col, a); requestAnimationFrame(step); };
  step();
}

// ================================================================ Anzeigen
const hud = new CanvasPanel(1024, 170, 0.46, { onTop: true });
hud.mesh.position.set(0, -0.3, -0.85);
camera.add(hud.mesh);
const book = new CanvasPanel(1024, 720, 0.52);
book.mesh.visible = false;
scene.add(book.mesh);
const announcer = new CanvasPanel(1024, 340, 1.7, { onTop: true });
announcer.mesh.renderOrder = 2100;
announcer.mesh.visible = false;
scene.add(announcer.mesh);
let annT = 0, annMax = 1, annYaw = 0;

function announce(lines, dur = 3) {
  announcer.draw((g, W, H) => drawAnnouncement(g, W, H, lines.filter(l => (l.t ?? l) !== '')));
  annT = annMax = dur;
  announcer.mesh.visible = true;
  annYaw = headYaw();
  placeAnnouncer(1);
}
function headYaw() { const d = V(); camera.getWorldDirection(d); return Math.atan2(d.x, d.z); }
function headForward(dist) { const d = V(); camera.getWorldDirection(d); d.y = 0; d.normalize(); return G.playerHead.clone().addScaledVector(d, dist); }
function placeAnnouncer(k) {
  const yaw = headYaw();
  let dy = yaw - annYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  annYaw += dy * k;
  const target = G.playerHead.clone().add(V().set(Math.sin(annYaw) * 2.4, 0.2, Math.cos(annYaw) * 2.4));
  announcer.mesh.position.lerp(target, k);
  announcer.mesh.lookAt(G.playerHead);
}

const bookCanvas = $('book');
function redrawBook() {
  book.draw((g, W, H) => drawSpellbook(g, W, H, SPELLS, save.level));
  const bg = bookCanvas.getContext('2d');
  bg.clearRect(0, 0, bookCanvas.width, bookCanvas.height);
  drawSpellbook(bg, bookCanvas.width, bookCanvas.height, SPELLS, save.level);
}
let bookYaw = 0;
function placeBook(dt) {
  const yaw = headYaw();
  let dy = yaw - bookYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (Math.abs(dy) > 0.35) bookYaw += dy * Math.min(1, dt * 4);
  const h = G.playerHead;
  book.mesh.position.set(h.x + Math.sin(bookYaw) * 0.45, h.y - 0.62, h.z + Math.cos(bookYaw) * 0.45);
  book.mesh.lookAt(h);
}

let hudSig = '', hudT = 0;
function updateHud(dt) {
  hudT -= dt;
  let info = '';
  if (G.area) {
    if (G.waveState === 'cleared') info = `${G.area.name} · gesäubert`;
    else info = `${G.area.name} · Welle ${Math.min(G.wave + 1, WAVES[save.area].length)}/${WAVES[save.area].length}`;
  }
  const s = { hp: P.hp, maxHp: stats.maxHp(), mana: P.mana, maxMana: stats.maxMana(), level: save.level, xp: save.xp, xpNext: stats.xpNext(), gold: save.gold, runes: save.runes, info };
  const sig = [Math.ceil(s.hp), s.maxHp, Math.floor(s.mana), s.maxMana, s.level, s.xp, s.gold, s.runes, info].join('|');
  if (sig !== hudSig && hudT <= 0) { hudSig = sig; hudT = 0.08; hud.draw((g, W, H) => drawHud(g, W, H, s)); }
}

// Vignette (rot bei Treffern) und Abblenden
const overlayMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide, fog: false,
  uniforms: { hurt: { value: 0 }, fade: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float hurt; uniform float fade; varying vec3 vP;
    void main(){ float c = dot(normalize(vP), vec3(0.,0.,-1.)); float v = smoothstep(0.95, 0.3, c) * hurt;
      vec3 col = fade > v ? vec3(0.02,0.0,0.04) : vec3(0.75,0.0,0.06); gl_FragColor = vec4(col, max(v, fade)); }`,
});
const overlay = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), overlayMat);
overlay.renderOrder = 2000; overlay.frustumCulled = false;
camera.add(overlay);

// ================================================================ Bewegung
let snapReady = true;
function movePlayer(dt) {
  let mx = 0, mz = 0, turn = 0;
  if (G.mode === 'vr') {
    for (const h of hands) {
      const gp = h.source?.gamepad; if (!gp) continue;
      const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0;
      const ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
      if (h.handedness === 'left') { if (Math.hypot(ax, ay) > 0.15) { mx += ax; mz += ay; } }
      else {
        if (Math.abs(ax) > 0.65 && snapReady) { turn = -Math.sign(ax) * Math.PI / 6; snapReady = false; }
        if (Math.abs(ax) < 0.3) snapReady = true;
      }
    }
  } else {
    if (keys.KeyW || keys.ArrowUp) mz -= 1;
    if (keys.KeyS || keys.ArrowDown) mz += 1;
    if (keys.KeyA) mx -= 1;
    if (keys.KeyD) mx += 1;
    if (keys.KeyQ || keys.ArrowLeft) dolly.rotation.y += dt * 2;
    if (keys.KeyE || keys.ArrowRight) dolly.rotation.y -= dt * 2;
  }
  if (turn) {
    const c = camera.getWorldPosition(V());
    dolly.position.sub(c).applyAxisAngle(UP, turn).add(c);
    dolly.rotation.y += turn;
  }
  if (G.state !== 'playing') return;
  const l = Math.hypot(mx, mz);
  if (l > 0) {
    if (l > 1) { mx /= l; mz /= l; }
    const fwd = V(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const right = V().crossVectors(fwd, UP).normalize();
    const speed = G.mode === 'vr' ? 2.6 : 4;
    dolly.position.addScaledVector(fwd, -mz * speed * dt).addScaledVector(right, mx * speed * dt);
  }
  // Kollision mit Arena-Rand und Hindernissen
  const head = camera.getWorldPosition(V());
  const p = head.clone();
  resolveCollision(p, 0.3, G.area.colliders, ARENA_R);
  dolly.position.x += p.x - head.x; dolly.position.z += p.z - head.z;
}

// ================================================================ Hauptschleife
const clock = new THREE.Clock();
let time = 0;
renderer.setAnimationLoop(frame);

function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  time += dt;
  if (G.area) update(dt);
  renderer.render(scene, camera);
}

function update(dt) {
  camera.getWorldPosition(G.playerHead);
  camera.getWorldQuaternion(G.camQuat);

  if (!G.started) {
    // Menü-Hintergrund: langsame Kamerafahrt
    dolly.rotation.y = time * 0.05;
    dolly.position.set(Math.sin(time * 0.05) * 6, 0.6, Math.cos(time * 0.05) * 6);
  } else if (G.state !== 'menu') {
    movePlayer(dt);
    camera.getWorldPosition(G.playerHead);
  }

  // Zauberstäbe
  for (const h of hands) {
    h.cool -= dt;
    if (h.active) {
      h.wand.group.updateWorldMatrix(true, false);
      h.wand.group.localToWorld(h.tipWorld.copy(h.wand.tip));
      if (h.drawing) sampleStroke(h);
      h.wand.glow.scale.setScalar(h.drawing ? 0.22 + Math.sin(time * 30) * 0.03 : 0.12);
      if (h.drawing && Math.random() < 0.6) fx.emit(h.tipWorld, 1, HAND_COLORS[h.i], { speed: 0.2, life: 0.5 });
    }
    const s = h.stroke;
    if (s.fade > 0) { s.fade -= dt; s.mat.opacity = Math.max(0, s.fade / 0.6); if (s.fade <= 0) { s.n = 0; s.geo.setDrawRange(0, 0); } }
  }
  deskHand.cool -= dt;
  deskWand.group.visible = G.mode === 'desk' && G.started;
  if (G.mode === 'desk') { deskWand.group.updateWorldMatrix(true, false); deskWand.group.localToWorld(deskHand.tipWorld.copy(deskWand.tip)); }

  const running = G.started && G.state !== 'menu';
  if (running) {
    // Mana & Unverwundbarkeit
    P.mana = Math.min(stats.maxMana(), P.mana + stats.regen() * dt);
    P.invuln -= dt;
    P.hurt = Math.max(0, P.hurt - dt * 1.6);

    // Wellen
    if (G.state === 'playing') {
      if (G.waveState === 'between') {
        G.nextWaveT -= dt;
        if (G.nextWaveT <= 0) startWave();
      } else if (G.waveState === 'fighting') {
        for (const s of G.spawnQueue) { s.t -= dt; if (s.t <= 0 && !s.done) { s.done = true; spawnEnemy(s.type); if (s.type === 'golem') G.shake(0.3); } }
        G.spawnQueue = G.spawnQueue.filter(s => !s.done);
        if (!G.spawnQueue.length && G.enemies.every(e => e.dead)) {
          G.wave++;
          if (G.wave >= WAVES[save.area].length) areaCleared();
          else { G.waveState = 'between'; G.nextWaveT = 3; announce([`Welle ${G.wave} geschafft`, { t: 'Atme kurz durch …', c: '#d8cce8' }], 2.2); }
        }
      }
    }

    // Timer
    for (const t of G.timers) { t.t -= dt; if (t.t <= 0 && !t.done) { t.done = true; t.fn(); } }
    G.timers = G.timers.filter(t => !t.done);

    for (const e of G.enemies) if (G.state !== 'dead' || e.dead) e.update(dt, G);
    G.enemies = G.enemies.filter(e => !e.removed);
    for (const p of G.projectiles) if (!p.dead) p.update(dt, G);
    G.projectiles = G.projectiles.filter(p => !p.dead);
    for (const p of G.pickups) if (!p.dead) p.update(dt, G);
    G.pickups = G.pickups.filter(p => !p.dead);
    updateInteractables(dt, time);
  }

  // Umgebung
  const A = G.area;
  A.update(dt, time);
  A.emitters.forEach((em, i) => {
    A.emitAcc[i] += em.rate * dt;
    const n = Math.floor(A.emitAcc[i]); A.emitAcc[i] -= n;
    if (n) fx.emit(em.pos, n, em.color, em.opts);
  });
  for (const tc of A.torches) {
    const f = 0.85 + Math.random() * 0.3;
    tc.sprite.scale.setScalar((tc.sprite.userData.s ??= tc.sprite.scale.x) * f);
    if (tc.light) tc.light.intensity = tc.base * f;
  }
  if (flashT > 0) { flashT -= dt; flash.intensity = Math.max(0, Math.min(5, flashT * 25)); } else flash.intensity = 0;

  fx.update(dt); texts.update(dt); beams.update(dt);

  // Anzeigen
  if (G.started) {
    updateHud(dt);
    hud.mesh.visible = true;
    book.mesh.visible = G.mode === 'vr';
    if (G.mode === 'vr') placeBook(dt);
  } else hud.mesh.visible = false;
  if (annT > 0) {
    annT -= dt;
    placeAnnouncer(Math.min(1, dt * 2.5));
    announcer.mesh.material.opacity = Math.min(1, annT / 0.5, (annMax - annT) / 0.25 + 0.2);
    if (annT <= 0) announcer.mesh.visible = false;
  }
  const lowHp = G.started && P.hp / stats.maxHp() < 0.3 ? 0.35 + Math.sin(time * 5) * 0.1 : 0;
  overlayMat.uniforms.hurt.value = Math.max(P.hurt * 0.9, lowHp);
  G.fade += (G.fadeTarget - G.fade) * Math.min(1, dt * 3);
  overlayMat.uniforms.fade.value = G.fade;
  overlay.visible = overlayMat.uniforms.hurt.value > 0.01 || G.fade > 0.01;

  // Wackeln (nur ohne VR)
  if (G.shakeT > 0) {
    G.shakeT -= dt;
    if (G.mode === 'desk') camera.position.set((Math.random() - 0.5) * G.shakeT * 0.3, 1.6 + (Math.random() - 0.5) * G.shakeT * 0.3, 0);
  } else if (G.mode === 'desk' && G.started) camera.position.set(0, 1.6, 0);
}

// ================================================================ Menü & Start
function refreshMenu() {
  const fresh = save.level === 1 && save.xp === 0 && save.area === 0 && save.loop === 0 && save.gold === 0;
  $('progress').textContent = fresh ? 'Neues Abenteuer' : `Gespeichert: Stufe ${save.level} · ${AREA_NAMES[save.area]}${save.loop ? ' (Tiefe ' + (save.loop + 1) + ')' : ''} · ${save.gold} Gold`;
  $('reset').hidden = fresh;
  $('desk').textContent = G.started ? 'Weiterspielen im Browser' : 'Im Browser spielen';
  redrawBook();
}

function beginGame(mode) {
  initAudio();
  G.mode = mode;
  $('menu').hidden = true;
  $('deskhud').hidden = mode !== 'desk';
  if (!G.started) {
    G.started = true;
    startArea(save.area);
  } else {
    setAmbient(G.area.key);
  }
  if (mode === 'desk') { camera.position.set(0, 1.6, 0); $('deskbook').appendChild(bookCanvas); }
  G.state = G.resumeState || 'playing';
  G.resumeState = null;
}

function pauseToMenu() {
  if (G.state !== 'menu') G.resumeState = G.state;
  G.state = 'menu';
  $('bookslot').appendChild(bookCanvas);
  mouseDraw = null; drawMouseStroke(null);
  $('menu').hidden = false; $('deskhud').hidden = true;
  refreshMenu();
}

async function enterVR() {
  initAudio();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    await renderer.xr.setSession(session);
    session.addEventListener('end', () => {
      G.mode = 'desk';
      hands.forEach(h => { h.active = false; h.wand.group.visible = false; h.drawing = false; });
      camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
      pauseToMenu();
    });
    beginGame('vr');
  } catch (err) {
    $('vrmsg').textContent = 'VR konnte nicht gestartet werden: ' + (err?.message || err);
  }
}

$('vr').addEventListener('click', enterVR);
$('desk').addEventListener('click', () => beginGame('desk'));
$('pause').addEventListener('click', pauseToMenu);
$('reset').addEventListener('click', () => { $('confirm').hidden = false; });
$('no').addEventListener('click', () => { $('confirm').hidden = true; });
$('yes').addEventListener('click', () => {
  save = defaultSave(); persist();
  $('confirm').hidden = true;
  if (G.started) { G.started = false; G.state = 'menu'; G.resumeState = null; G.fade = G.fadeTarget = 0; }
  loadArea(0);
  refreshMenu();
});

(async () => {
  let vrOk = false;
  try { vrOk = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { vrOk = false; }
  $('vr').disabled = !vrOk;
  if (!vrOk) $('vrmsg').textContent = 'Keine VR-Brille erkannt. Öffne diese Seite im Browser deiner Meta Quest, oder spiele erst mal hier mit der Maus.';
  else $('vrmsg').textContent = 'Brille erkannt – setz sie auf und drück „In VR spielen“.';
})();

loadArea(save.area);
try { await document.fonts?.ready; } catch (e) { /* egal */ }
refreshMenu();
$('loading').hidden = true;
$('menu').hidden = false;

// Für automatische Tests
window.__game = { G, P, renderer, setSave: (o) => Object.assign(save, o), save: () => save, stats, SPELLS, tryCast: (i, dir) => { const o = deskHand.tipWorld.clone(); tryCast(SPELLS[i], o, dir || camera.getWorldDirection(V()), deskHand); } };
