import * as art from '../sternensiegel/atelier.js';
import * as THREE from 'three';
import { Particles, FloatingTexts, Beams, GLOW } from './fx.js';
import { generateLayout, resolveCollision, WORLD_R, BIOMES } from './stages.js';
import { SPELLS, SPELL_BY_GESTURE } from './spells.js';
import { recognize } from './gestures.js';
import { initAudio, sfx, setAmbient } from './audio.js';
import { CanvasPanel, drawHud, drawSpellbook, drawAnnouncement } from './ui.js';
import { Sim, XP_NEXT } from './sim.js';
import { View, PLAYER_COLORS } from './view.js';
import { Net, MAX_PLAYERS, PROTOCOL } from './net.js';
import { computeMods, castMods, ITEM_BY_ID } from './items.js';

const $ = id => document.getElementById(id);
const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;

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
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); sizeDrawCanvas(); });

const fx = new Particles(scene, 2200);
const texts = new FloatingTexts(scene);
const beams = new Beams(scene);
const flashLight = new THREE.PointLight(0xffffff, 0, 12, 1.2); scene.add(flashLight);
let flashT = 0, shakeT = 0;

// ================================================================ Zustand
const net = new Net();
const S = {
  phase: 'menu', // menu | lobby | game
  mode: 'desk', inGame: false, started: false,
  myId: 'p0', mySlot: 0, hostRun: null,
  players: new Map(), // id -> Spielerdaten (Host: alle; Client: aus Schnappschuss)
  peerToId: new Map(),
  sim: null, layout: null,
  team: { level: 1, xp: 0, next: XP_NEXT(1), gold: 0, kills: 0 },
  paused: false,
};
const LP = { hp: 100, mana: 100, items: [], mods: computeMods([]), alive: true, phoenixUsed: 0, invuln: 0, hurt: 0, slowT: 0, castN: 0 };
const NAME_KEY = 'runenwaechter.name';
let myName = 'Magier';
try { myName = localStorage.getItem(NAME_KEY) || myName; } catch (e) { /* egal */ }

const stats = {
  maxHp: () => Math.max(20, 100 + (S.team.level - 1) * 10 + LP.mods.maxHp),
  maxMana: () => 100 + (S.team.level - 1) * 8 + LP.mods.maxMana,
  regen: () => 10 * LP.mods.regen,
};

function newPlayer(id, slot, name) {
  return { id, slot, name, inGame: false, joined: false, alive: true, hp: 100, head: { x: 0, y: 1.6, z: 0 }, yaw: 0, hands: [null, null], thorns: 0, goldMul: 1, fam: 0, dmg: 1, vr: 0 };
}
function me() { return S.players.get(S.myId); }

// ================================================================ Darstellung
const view = new View({
  scene, fx, texts, beams, camera,
  myId: () => S.myId, mySlot: () => S.mySlot,
  players: () => [...S.players.values()],
  shake: (a) => { shakeT = Math.max(shakeT, a); if (S.mode === 'vr') hands.forEach(h => pulse(h, 0.6, 120)); },
  flash: (pos, color, dur) => { flashLight.position.copy(pos); flashLight.color.set(color); flashLight.intensity = 5; flashT = dur; },
});

// ================================================================ Ereignisse (Host & Client)
function emit(ev) { if (net.role === 'host') net.broadcast(ev); handleEvent(ev); }
function sendTo(pid, ev) {
  if (pid === S.myId) { handleEvent(ev); return; }
  const p = S.players.get(pid); if (p?.peer) net.sendTo(p.peer, ev);
}

function handleEvent(ev) {
  switch (ev.t) {
    case 'stage': enterStage(ev.stage, ev.depth, ev.seed, ev.pc); break;
    case 'team': {
      const lvlChanged = ev.level !== S.team.level;
      S.team = { level: ev.level, xp: ev.xp, next: ev.next, gold: ev.gold, kills: ev.kills };
      if (lvlChanged) redrawBook();
      break;
    }
    case 'lvl': {
      S.team.level = ev.level;
      if (LP.alive) { LP.hp = stats.maxHp(); LP.mana = stats.maxMana(); }
      const unlocked = SPELLS.filter(s => s.level === ev.level);
      const lines = [`Stufe ${ev.level}!`, { t: 'Mehr Leben, Mana und Zauberkraft', c: '#ffe2a0' }];
      for (const s of unlocked) lines.push({ t: `Neuer Zauber: ${s.name} – ${s.gestureName} zeichnen`, c: '#' + new THREE.Color(s.color).getHexString() });
      announce(lines, unlocked.length ? 5 : 3);
      sfx('levelUp');
      const h = headPos();
      for (let i = 0; i < 5; i++) fx.emit(V().set(h.x, 0.2 + i * 0.4, h.z), 30, 0xffd870, { speed: 2, life: 1.2, gravity: -1, jitter: 1.2 });
      redrawBook();
      break;
    }
    case 'ann': announce(ev.l, ev.d); break;
    case 'hurt': localHurt(ev.a, ev.src, ev.slow); break;
    case 'got':
      if (ev.k === 'hp') healLocal(ev.v);
      else if (ev.k === 'mana') { LP.mana = Math.min(stats.maxMana(), LP.mana + ev.v); texts.add('+' + ev.v + ' Mana', headForward(1.2).setY(headPos().y - 0.3), '#6aaaff', 0.14); }
      break;
    case 'kh': if (LP.mods.lifeOnKill && LP.alive) healLocal(LP.mods.lifeOnKill, true); break;
    case 'revive':
      if (!LP.alive) { LP.alive = true; LP.hp = Math.round(stats.maxHp() * ev.hp); announce(['Wiederbelebt!', { t: 'Weiter geht\'s', c: '#9aff9a' }], 2); sfx('heal'); }
      break;
    case 'rv': {
      const p = S.players.get(ev.pid);
      if (p && ev.p < 1) texts.add(`Wiederbelebung ${Math.round(ev.p * 100)} %`, V().set(p.head.x, p.head.y + 0.7, p.head.z), '#9aff9a', 0.16, 0.5);
      break;
    }
    case 'deny': texts.add(`Noch ${ev.need} Gold nötig`, headForward(1.2).setY(headPos().y - 0.1), '#ff9a8a', 0.15); sfx('deny'); break;
    case 'obj':
      view.handle(ev);
      if ((ev.k === 'altar' || ev.k === 'battar' || ev.k === 'shop') && ev.item) {
        const it = ITEM_BY_ID[ev.item];
        if (ev.by === S.myId) {
          LP.items.push(ev.item); applyMods();
          announce([it.name, { t: it.desc, c: '#' + new THREE.Color(it.color).getHexString() }], 3.5);
        } else {
          const p = S.players.get(ev.by);
          if (p) texts.add(`${p.name}: ${it.name}`, V().set(p.head.x, p.head.y + 0.6, p.head.z), '#ffe2a0', 0.16, 2);
        }
      }
      break;
    case 'over': gameOver(ev); break;
    case 'newrun': // Neuer Run: alle Relikte weg, volles Leben
      LP.items = []; LP.phoenixUsed = 0; S.team.level = 1; applyMods(); LP.alive = true; LP.hp = stats.maxHp(); LP.mana = stats.maxMana(); redrawBook();
      break;
    case 'lobby': updateLobby(ev.players); break;
    default: view.handle(ev);
  }
}

function applyMods() {
  const oldMax = stats.maxHp();
  LP.mods = computeMods(LP.items);
  const newMax = stats.maxHp();
  if (newMax > oldMax) LP.hp += newMax - oldMax;
  LP.hp = Math.min(LP.hp, newMax);
  const p = me();
  if (p) { p.thorns = LP.mods.thorns; p.goldMul = LP.mods.goldMul; p.fam = LP.mods.familiars; p.dmg = LP.mods.dmg; }
  redrawBook();
}

function enterStage(stage, depth, seed, pc) {
  S.layout = generateLayout(stage, depth, seed, pc);
  S.stageInfo = { stage, depth };
  view.setStage(S.layout);
  placeAtStart();
  setAmbient(S.layout.biome.ambient);
  hudSig = '';
}

function placeAtStart() {
  const L = S.layout; if (!L) return;
  const dx = L.lair.x - L.start.x, dz = L.lair.z - L.start.z;
  const yaw = Math.atan2(-dx, -dz);
  const off = (S.mySlot - 1.5) * 1.4;
  const tx = L.start.x + Math.cos(yaw) * off, tz = L.start.z - Math.sin(yaw) * off;
  dolly.rotation.set(0, yaw, 0);
  // Kopf (nicht die Spielfläche) auf den Startpunkt setzen
  dolly.position.set(tx, 0, tz);
  dolly.updateMatrixWorld(true);
  const h = camera.getWorldPosition(V());
  dolly.position.x += tx - h.x; dolly.position.z += tz - h.z;
}

// ================================================================ Lokaler Spieler
function localHurt(a, src, slow) {
  if (!LP.alive || !S.inGame || LP.invuln > 0) return;
  LP.hp -= a; LP.invuln = 0.3; LP.hurt = 1;
  if (slow) LP.slowT = Math.max(LP.slowT, slow);
  sfx('hurt');
  hands.forEach(h => pulse(h, 1, 150));
  if (LP.hp <= 0) {
    if (LP.mods.phoenix > LP.phoenixUsed) {
      LP.phoenixUsed++; LP.hp = Math.round(stats.maxHp() * 0.5);
      announce(['Phönixfeder!', { t: 'Du erhebst dich aus der Asche', c: '#ffb060' }], 2.5); sfx('levelUp');
      const h = headPos(); fx.emit(V().set(h.x, 1, h.z), 120, 0xff9a30, { speed: 4, life: 1.2, gravity: -1 });
      return;
    }
    LP.hp = 0; LP.alive = false;
    sfx('down');
    const others = [...S.players.values()].filter(p => p.inGame && p.id !== S.myId && p.alive).length;
    announce(['Du bist am Boden', { t: src ? `besiegt von: ${src}` : '', c: '#ffb0a0' }, { t: others ? 'Ein Mitspieler kann dich wiederbeleben' : 'Der Run ist vorbei …', c: '#d8cce8' }], 4);
  }
}

function healLocal(v, quiet) {
  const before = LP.hp;
  LP.hp = Math.min(stats.maxHp(), LP.hp + v);
  const g = Math.round(LP.hp - before);
  if (g >= 1) texts.add('+' + g, headForward(1.2).setY(headPos().y - 0.25), '#7dff9a', quiet ? 0.11 : 0.14);
  if (!quiet) sfx('potion');
}

function headPos() { return camera.getWorldPosition(V()); }
function headYaw() { const d = V(); camera.getWorldDirection(d); return Math.atan2(d.x, d.z); }
function headForward(dist) { const d = V(); camera.getWorldDirection(d); d.y = 0; d.normalize(); return headPos().addScaledVector(d, dist); }

function updateMyRecord() {
  const p = me(); if (!p) return;
  const h = headPos();
  p.head = { x: h.x, y: h.y, z: h.z };
  p.yaw = headYaw();
  p.alive = LP.alive; p.hp = Math.round(LP.hp / stats.maxHp() * 100);
  p.inGame = S.inGame; p.vr = S.mode === 'vr' ? 1 : 0;
  p.hands = hands.map(hd => {
    if (!hd.active || S.mode !== 'vr') return null;
    const q = hd.ctrl.getWorldQuaternion(new THREE.Quaternion());
    const pos = hd.ctrl.getWorldPosition(V());
    return { x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), q: [r3(q.x), r3(q.y), r3(q.z), r3(q.w)] };
  });
}

function compactPlayers() {
  return [...S.players.values()].map(p => ({ id: p.id, s: p.slot, n: p.name, h: [r2(p.head.x), r2(p.head.y), r2(p.head.z)], y: r2(p.yaw), a: p.alive ? 1 : 0, hp: p.hp, f: p.fam || 0, i: p.inGame ? 1 : 0, H: p.hands }));
}
function expandPlayers(list) {
  const seen = new Set();
  for (const c of list) {
    seen.add(c.id);
    if (c.id === S.myId) continue;
    let p = S.players.get(c.id);
    if (!p) { p = newPlayer(c.id, c.s, c.n); S.players.set(c.id, p); }
    p.slot = c.s; p.name = c.n; p.head = { x: c.h[0], y: c.h[1], z: c.h[2] }; p.yaw = c.y; p.alive = !!c.a; p.hp = c.hp; p.fam = c.f; p.inGame = !!c.i; p.hands = c.H || [null, null];
  }
  for (const id of [...S.players.keys()]) if (!seen.has(id) && id !== S.myId) S.players.delete(id);
}

// ================================================================ Hände / Zauberstäbe
const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
function makeWand(color) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.015, 0.32, 7).translate(0, 0.1, 0).rotateX(-Math.PI / 2), lam(0x5a3a26)));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.1, 7).rotateX(-Math.PI / 2), lam(0x2a1a12)));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 5, 10), lam(0xd8b040, { emissive: 0x302000 })); ring.position.z = -0.06; g.add(ring);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), new THREE.MeshBasicMaterial({ color })); gem.position.z = -0.29; gem.scale.z = 1.6; g.add(gem);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  glow.scale.setScalar(0.12); glow.position.z = -0.29; g.add(glow);
  return { group: g, gem, glow, tip: new THREE.Vector3(0, 0, -0.29) };
}
function makeStrokeViz(color) {
  const max = 900, pos = new Float32Array(max * 3);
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
  const wand = makeWand(HAND_COLORS[i]); wand.group.visible = false; ctrl.add(wand.group);
  const h = { i, ctrl, wand, source: null, handedness: i === 0 ? 'left' : 'right', active: false, drawing: false, pts: [], len: 0, cool: 0, tipWorld: V(), q0: new THREE.Quaternion(), stroke: makeStrokeViz(HAND_COLORS[i]) };
  ctrl.addEventListener('connected', e => { h.source = e.data; h.handedness = e.data.handedness || h.handedness; h.active = true; wand.group.visible = true; });
  ctrl.addEventListener('disconnected', () => { h.source = null; h.active = false; wand.group.visible = false; h.drawing = false; });
  ctrl.addEventListener('selectstart', () => beginStroke(h));
  ctrl.addEventListener('selectend', () => endStroke(h));
  return h;
});
function pulse(h, v, ms) { try { h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (e) { /* kein Rumble */ } }
function canCast() { return S.inGame && LP.alive && !S.paused; }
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
    if (s.n < s.max) { s.pos.set([tipLocal.x, tipLocal.y, tipLocal.z], s.n * 3); s.n++; s.geo.setDrawRange(0, s.n); s.geo.attributes.position.needsUpdate = true; }
    if (h.pts.length % 6 === 0) pulse(h, 0.05, 10);
  }
}
function endStroke(h) {
  if (!h.drawing) return;
  h.drawing = false; h.stroke.fade = 0.6;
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
  if (spell.level > S.team.level) { sfx('locked'); texts.add(`${spell.name}: ab Stufe ${spell.level}`, origin.clone().addScaledVector(dir, 1).add(V().set(0, 0.2, 0)), '#e6b84a', 0.14); return; }
  const free = Math.random() < LP.mods.echo;
  if (!free && LP.mana < spell.mana) { sfx('fizzle'); texts.add('Zu wenig Mana', origin.clone().addScaledVector(dir, 1).add(V().set(0, 0.2, 0)), '#6aaaff', 0.14); return; }
  if (h.cool > 0) return;
  h.cool = spell.gesture === 'tippen' ? 0.22 : 0.35;
  if (!free) LP.mana -= spell.mana; else texts.add('Echo!', origin.clone().addScaledVector(dir, 1).add(V().set(0, 0.35, 0)), '#60ffc0', 0.12, 0.6);
  const cid = `${S.myId}-${++LP.castN}`;
  const m = castMods(LP.mods);
  // Sofort sichtbar machen, bevor der Host antwortet
  if (spell.id === 'pfeil') {
    const n = 1 + m.ms;
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.09, c = Math.cos(a), s = Math.sin(a); view.predictProj(cid + '_' + i, 'missile', origin, V().set((dir.x * c - dir.z * s) * 22, dir.y * 22, (dir.x * s + dir.z * c) * 22)); }
    fx.emit(origin, 10, spell.color, { speed: 1.5, life: 0.3 }); sfx('missile');
  } else if (spell.id === 'feuer') { view.predictProj(cid + '_0', 'fireball', origin, dir.clone().multiplyScalar(15)); fx.emit(origin, 25, 0xffa040, { speed: 2, life: 0.4 }); sfx('fireball'); }
  else if (spell.id === 'blitz') sfx('lightning');
  else if (spell.id === 'frost') sfx('frost');
  else if (spell.id === 'heil') {
    healLocal(40 * (1 + 0.05 * (S.team.level - 1)), true);
    const hp = headPos(); for (let i = 0; i < 4; i++) fx.emit(V().set(hp.x, 0.3 + i * 0.4, hp.z), 30, spell.color, { speed: 1.2, life: 1.2, gravity: -1.5, jitter: 1 });
    sfx('heal');
  }
  if (spell.gesture !== 'tippen') texts.add(spell.name, origin.clone().addScaledVector(dir, 1.2).add(V().set(0, 0.25, 0)), '#' + new THREE.Color(spell.color).getHexString(), 0.16, 0.8);
  const msg = { t: 'cast', s: spell.id, o: [r2(origin.x), r2(origin.y), r2(origin.z)], d: [r3(dir.x), r3(dir.y), r3(dir.z)], cid, m };
  if (net.role === 'client') net.send(msg); else S.sim?.onCast(S.myId, S.mySlot, msg);
  pulse(h, spell.gesture === 'tippen' ? 0.3 : 0.8, spell.gesture === 'tippen' ? 40 : 100);
}

// ================================================================ Browser-Steuerung
const deskWand = makeWand(0xc08aff);
deskWand.group.position.set(0.2, -0.2, -0.42); deskWand.group.rotation.set(0.25, 0.15, 0);
camera.add(deskWand.group);
const deskHand = { i: 0, ctrl: deskWand.group, wand: deskWand, cool: 0, tipWorld: V(), desktop: true };
const drawCv = $('draw'), dctx = drawCv.getContext('2d');
function sizeDrawCanvas() { drawCv.width = innerWidth * devicePixelRatio; drawCv.height = innerHeight * devicePixelRatio; }
sizeDrawCanvas();
const keys = {};
let mouseDraw = null, look = null;
function deskTip() { deskWand.group.updateWorldMatrix(true, true); return deskWand.group.localToWorld(deskWand.tip.clone()); }

addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (S.phase !== 'game' || S.mode !== 'desk' || !S.inGame) return;
  if (e.code === 'Escape') togglePause();
  if (e.code === 'KeyB') $('deskbook').classList.toggle('small');
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= SPELLS.length && canCast()) tryCast(SPELLS[n - 1], deskTip(), camera.getWorldDirection(V()), deskHand);
});
addEventListener('keyup', e => { keys[e.code] = false; });
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => {
  if (S.mode !== 'desk' || !S.inGame || S.paused) return;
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
  const origin = deskTip();
  const target = ray.ray.origin.clone().addScaledVector(ray.ray.direction, 15);
  tryCast(spell, origin, target.sub(origin).normalize(), deskHand);
});
function drawMouseStroke(pts = mouseDraw, color = '#d8b0ff', alpha = 1) {
  dctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  dctx.clearRect(0, 0, innerWidth, innerHeight);
  if (!pts || pts.length < 2) return;
  dctx.globalAlpha = alpha; dctx.lineCap = dctx.lineJoin = 'round';
  art.jewel(dctx,pts[0].x,pts[0].y,7,'#ffde94'); art.icon(dctx,'Stern',pts.at(-1).x,pts.at(-1).y,21,'#b4fff8');
  for (const [w, c] of [[16, 'rgba(72,235,255,0.3)'], [5, color], [2, '#ffffff']]) {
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
const hud = new CanvasPanel(1024, 300, 0.5, { onTop: true });
hud.mesh.position.set(0, -0.27, -0.85); camera.add(hud.mesh);
const book = new CanvasPanel(1024, 900, 0.55); book.mesh.visible = false; scene.add(book.mesh);
const announcer = new CanvasPanel(1024, 340, 1.7, { onTop: true }); announcer.mesh.visible = false; announcer.mesh.renderOrder = 2100; scene.add(announcer.mesh);
let annT = 0, annMax = 1, annYaw = 0;
function announce(lines, dur = 3) {
  announcer.draw((g, W, H) => drawAnnouncement(g, W, H, lines.filter(l => (typeof l === 'string' ? l : l.t) !== '')));
  annT = annMax = dur; announcer.mesh.visible = true; annYaw = headYaw(); placeAnnouncer(1);
}
function placeAnnouncer(k) {
  let dy = headYaw() - annYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); annYaw += dy * k;
  const h = headPos();
  announcer.mesh.position.lerp(h.clone().add(V().set(Math.sin(annYaw) * 2.4, 0.2, Math.cos(annYaw) * 2.4)), k);
  announcer.mesh.lookAt(h);
}
const bookCanvas = $('book');bookCanvas.width=2048;bookCanvas.height=1800;
function redrawBook() {
  book.draw((g, W, H) => drawSpellbook(g, W, H, SPELLS, S.team.level, LP.items));
  const bg = bookCanvas.getContext('2d'); bg.clearRect(0, 0, bookCanvas.width, bookCanvas.height);
  bg.save();bg.scale(2,2);drawSpellbook(bg,1024,900,SPELLS,S.team.level,LP.items);bg.restore();
}
let bookYaw = 0;
function placeBook(dt) {
  let dy = headYaw() - bookYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (Math.abs(dy) > 0.35) bookYaw += dy * Math.min(1, dt * 4);
  const h = headPos();
  book.mesh.position.set(h.x + Math.sin(bookYaw) * 0.45, h.y - 0.62, h.z + Math.cos(bookYaw) * 0.45);
  book.mesh.lookAt(h);
}
let hudSig = '', hudT = 0;
function updateHud(dt) {
  hudT -= dt;
  if (hudT > 0) return;
  hudT = 0.1;
  const L = S.layout; if (!L) return;
  const h = headPos();
  const markers = [];
  const angTo = (x, z) => Math.atan2(x - h.x, z - h.z);
  const portalOpen = view.objs?.portal.g.visible;
  markers.push(portalOpen ? { ang: angTo(L.portal.x, L.portal.z), color: '#b090ff', shape: 'ring', dist: Math.hypot(L.portal.x - h.x, L.portal.z - h.z) } : { ang: angTo(L.lair.x, L.lair.z), color: '#ff5a6a', shape: 'skull', dist: Math.hypot(L.lair.x - h.x, L.lair.z - h.z) });
  if (L.treasure && Object.values(view.objs?.altars || {}).some(a => !a.taken)) markers.push({ ang: angTo(L.treasure.x, L.treasure.z), color: '#ffd060', shape: 'star' });
  if (L.shop) markers.push({ ang: angTo(L.shop.x, L.shop.z), color: '#ffc83a', shape: 'dot' });
  for (const p of S.players.values()) if (p.id !== S.myId && p.inGame) markers.push({ ang: angTo(p.head.x, p.head.z), color: p.alive ? '#' + new THREE.Color(PLAYER_COLORS[p.slot % 4]).getHexString() : '#ff6060', shape: 'dot' });
  const party = [...S.players.values()].filter(p => p.inGame && p.id !== S.myId).map(p => ({ name: p.name, hp: p.hp, alive: p.alive, col: '#' + new THREE.Color(PLAYER_COLORS[p.slot % 4]).getHexString() }));
  const s = { yaw: headYaw(), markers, boss: view.bossInfo(), hp: LP.hp, maxHp: stats.maxHp(), mana: LP.mana, maxMana: stats.maxMana(), level: S.team.level, xp: S.team.xp, xpNext: S.team.next, gold: S.team.gold, alive: LP.alive, party, info: `${L.biome.name} · Stage ${S.stageInfo.stage + 1 + S.stageInfo.depth * BIOMES.length}` };
  const sig = JSON.stringify([Math.round(s.yaw * 20), markers.map(m => Math.round(m.ang * 20) + (m.dist | 0)), s.boss, Math.ceil(s.hp), s.maxHp, Math.floor(s.mana), s.level, s.xp, s.gold, s.alive, party]);
  if (sig !== hudSig) { hudSig = sig; hud.draw((g, W, H) => drawHud(g, W, H, s)); }
}
const overlayMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide, fog: false,
  uniforms: { hurt: { value: 0 }, fade: { value: 0 }, ghost: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float hurt; uniform float fade; uniform float ghost; varying vec3 vP;
    void main(){ float c = dot(normalize(vP), vec3(0.,0.,-1.)); float v = (1.0-smoothstep(0.31,0.93,c))*hurt;
      vec3 col = fade > v ? vec3(0.012,0.031,0.063) : mix(vec3(0.46,0.016,0.10),vec3(0.92,0.16,0.09),v);
      float a = max(v, fade);
      if (ghost > 0.0) { col = mix(col, vec3(0.08,0.27,0.36), ghost); a = max(a, ghost * 0.45); }
      gl_FragColor = vec4(col, a); }`,
});
const overlay = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), overlayMat);
overlay.renderOrder = 2000; overlay.frustumCulled = false; camera.add(overlay);

// ================================================================ Bewegung
let snapReady = true;
function movePlayer(dt) {
  let mx = 0, mz = 0, turn = 0;
  if (S.mode === 'vr') {
    for (const h of hands) {
      const gp = h.source?.gamepad; if (!gp) continue;
      const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0;
      const ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
      if (h.handedness === 'left') { if (Math.hypot(ax, ay) > 0.15) { mx += ax; mz += ay; } }
      else { if (Math.abs(ax) > 0.65 && snapReady) { turn = -Math.sign(ax) * Math.PI / 6; snapReady = false; } if (Math.abs(ax) < 0.3) snapReady = true; }
    }
  } else if (!S.paused) {
    if (keys.KeyW || keys.ArrowUp) mz -= 1;
    if (keys.KeyS || keys.ArrowDown) mz += 1;
    if (keys.KeyA) mx -= 1;
    if (keys.KeyD) mx += 1;
    if (keys.KeyQ || keys.ArrowLeft) dolly.rotation.y += dt * 2;
    if (keys.KeyE || keys.ArrowRight) dolly.rotation.y -= dt * 2;
  }
  if (turn) { const c = camera.getWorldPosition(V()); dolly.position.sub(c).applyAxisAngle(UP, turn).add(c); dolly.rotation.y += turn; }
  const l = Math.hypot(mx, mz);
  if (l > 0) {
    if (l > 1) { mx /= l; mz /= l; }
    const fwd = V(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const right = V().crossVectors(fwd, UP).normalize();
    const speed = (S.mode === 'vr' ? 2.8 : 4.2) * LP.mods.speed * (LP.slowT > 0 ? 0.5 : 1) * (LP.alive ? 1 : 0.7);
    dolly.position.addScaledVector(fwd, -mz * speed * dt).addScaledVector(right, mx * speed * dt);
  }
  if (S.layout) {
    const head = camera.getWorldPosition(V()), p = head.clone();
    resolveCollision(p, 0.3, S.layout.colliders, WORLD_R);
    dolly.position.x += p.x - head.x; dolly.position.z += p.z - head.z;
  }
}

// ================================================================ Hauptschleife
const clock = new THREE.Clock();
let time = 0, netT = 0;
renderer.setAnimationLoop(frame);
function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  time += dt;
  update(dt);
  renderer.render(scene, camera);
}

function update(dt) {
  const camQuat = camera.getWorldQuaternion(new THREE.Quaternion());
  if (!S.inGame) {
    if (S.layout) {
      const L = S.layout, a = time * 0.05;
      dolly.rotation.set(0, a, 0);
      dolly.position.set(L.start.x + Math.sin(a) * 6, 0.8, L.start.z - 12 + Math.cos(a) * 6);
    }
  } else movePlayer(dt);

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
  deskWand.group.visible = S.mode === 'desk' && S.inGame && LP.alive;

  if (S.inGame) {
    LP.mana = Math.min(stats.maxMana(), LP.mana + stats.regen() * dt * (LP.alive ? 1 : 0));
    LP.invuln -= dt; LP.slowT -= dt;
    LP.hurt = Math.max(0, LP.hurt - dt * 1.6);
  }
  updateMyRecord();

  // Simulation (nur Host) und Netzwerk
  if (S.sim && !(S.paused && net.role === 'offline')) {
    S.sim.update(dt);
    view.applySnapshot(S.sim.snapshot());
    netT -= dt;
    if (net.role === 'host' && netT <= 0) { netT = 0.05; net.broadcast({ t: 'snap', s: S.sim.snapshot(), pl: compactPlayers() }); }
    S.sim.clearFlags();
  } else if (net.role === 'client' && S.phase === 'game') {
    netT -= dt;
    if (netT <= 0) { netT = 0.05; const p = me(); if (p) net.send({ t: 'pose', h: [r2(p.head.x), r2(p.head.y), r2(p.head.z)], y: r2(p.yaw), a: p.alive ? 1 : 0, hp: p.hp, H: p.hands, i: p.inGame ? 1 : 0, st: { th: p.thorns, gm: p.goldMul, f: p.fam, d: p.dmg } }); }
  }
  if (S.layout) view.update(dt, [...S.players.values()], camQuat);
  if (flashT > 0) { flashT -= dt; flashLight.intensity = Math.max(0, Math.min(5, flashT * 25)); } else flashLight.intensity = 0;
  fx.update(dt); texts.update(dt); beams.update(dt);

  if (S.inGame) {
    updateHud(dt);
    hud.mesh.visible = true;
    book.mesh.visible = S.mode === 'vr';
    if (S.mode === 'vr') placeBook(dt);
  } else { hud.mesh.visible = false; book.mesh.visible = false; }
  if (annT > 0) {
    annT -= dt; placeAnnouncer(Math.min(1, dt * 2.5));
    announcer.mesh.material.opacity = Math.min(1, annT / 0.5, (annMax - annT) / 0.25 + 0.2);
    if (annT <= 0) announcer.mesh.visible = false;
  }
  const lowHp = S.inGame && LP.alive && LP.hp / stats.maxHp() < 0.3 ? 0.35 + Math.sin(time * 5) * 0.1 : 0;
  overlayMat.uniforms.hurt.value = Math.max(LP.hurt * 0.9, lowHp);
  overlayMat.uniforms.ghost.value = S.inGame && !LP.alive ? 1 : 0;
  overlay.visible = overlayMat.uniforms.hurt.value > 0.01 || overlayMat.uniforms.ghost.value > 0;
  if (shakeT > 0) { shakeT -= dt; if (S.mode === 'desk') camera.position.set((Math.random() - 0.5) * shakeT * 0.3, 1.6 + (Math.random() - 0.5) * shakeT * 0.3, 0); }
  else if (S.mode === 'desk' && S.inGame) camera.position.set(0, 1.6, 0);
}

// ================================================================ Netzwerk-Nachrichten
const io = { emit, sendTo, players: () => [...S.players.values()] };

net.on('message', (from, msg) => {
  if (net.role === 'host') hostMessage(from, msg);
  else clientMessage(msg);
});
net.on('disconnect', (peerId) => {
  const id = S.peerToId.get(peerId); if (!id) return;
  const p = S.players.get(id);
  S.players.delete(id); S.peerToId.delete(peerId);
  broadcastLobby();
  if (p && S.phase === 'game') emit({ t: 'ann', l: [`${p.name} hat das Spiel verlassen`], d: 2.5 });
});
net.on('hostlost', () => {
  if (S.phase === 'menu') return;
  leaveToMenu('Die Verbindung zum Host wurde getrennt.');
});

function hostMessage(peerId, msg) {
  let id = S.peerToId.get(peerId);
  if (msg.t === 'hello') {
    if (msg.v !== PROTOCOL) { net.sendTo(peerId, { t: 'refuse', why: 'Unterschiedliche Spielversion – bitte Seite neu laden.' }); setTimeout(() => net.kick(peerId), 300); return; }
    if (S.players.size >= MAX_PLAYERS) { net.sendTo(peerId, { t: 'refuse', why: 'Die Lobby ist voll (max. 4 Spieler).' }); setTimeout(() => net.kick(peerId), 300); return; }
    const used = new Set([...S.players.values()].map(p => p.slot));
    let slot = 0; while (used.has(slot)) slot++;
    id = 'p' + slot + '-' + Math.random().toString(36).slice(2, 6);
    const p = newPlayer(id, slot, String(msg.name || 'Magier').slice(0, 16));
    p.peer = peerId; p.joined = S.phase === 'game';
    S.players.set(id, p); S.peerToId.set(peerId, id);
    net.sendTo(peerId, { t: 'welcome', id, slot, code: net.code });
    broadcastLobby();
    if (S.phase === 'game' && S.sim) net.sendTo(peerId, { t: 'start', sync: S.sim.syncState() });
    sfx('join');
    return;
  }
  const p = S.players.get(id); if (!p) return;
  switch (msg.t) {
    case 'pose':
      p.head = { x: msg.h[0], y: msg.h[1], z: msg.h[2] }; p.yaw = msg.y; p.alive = !!msg.a; p.hp = msg.hp; p.hands = msg.H || [null, null]; p.inGame = !!msg.i;
      if (msg.st) { p.thorns = msg.st.th || 0; p.goldMul = msg.st.gm || 1; p.fam = msg.st.f || 0; p.dmg = msg.st.d || 1; }
      break;
    case 'cast': if (S.sim && p.alive && p.inGame) S.sim.onCast(id, p.slot, msg); break;
    case 'enter': p.inGame = true; p.joined = true; emit({ t: 'ann', l: [`${p.name} ist dabei!`], d: 2 }); break;
  }
}

function clientMessage(msg) {
  switch (msg.t) {
    case 'welcome': S.myId = msg.id; S.mySlot = msg.slot; S.players.set(msg.id, newPlayer(msg.id, msg.slot, myName)); break;
    case 'refuse': leaveToMenu(msg.why); break;
    case 'start':
      S.phase = 'game';
      if (msg.sync) {
        const y = msg.sync;
        enterStage(y.stage, y.depth, y.seed, y.pc);
        view.applyObjState(y.obj, y.boss, y.portal);
        handleEvent(y.team);
      }
      showJoinButtons();
      break;
    case 'snap': expandPlayers(msg.pl); view.applySnapshot(msg.s); break;
    default: handleEvent(msg);
  }
}

function broadcastLobby() {
  const list = [...S.players.values()].map(p => ({ id: p.id, name: p.name, slot: p.slot }));
  if (net.role === 'host') net.broadcast({ t: 'lobby', players: list });
  updateLobby(list);
}

// ================================================================ Menü, Lobby, Start
function show(id) { for (const s of ['home', 'lobby']) $(s).hidden = s !== id; }

function updateLobby(list) {
  const ul = $('plist');
  ul.textContent = '';
  for (const p of list) {
    const li = document.createElement('li');
    const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = '#' + new THREE.Color(PLAYER_COLORS[p.slot % 4]).getHexString();
    const nm = document.createElement('span'); nm.textContent = p.name + (p.id === S.myId ? ' (du)' : '') + (p.slot === 0 && net.role !== 'offline' ? ' · Host' : '');
    li.append(dot, nm); ul.append(li);
  }
  $('pcount').textContent = `${list.length} / ${MAX_PLAYERS} Spieler`;
}

function readName() {
  myName = ($('name').value || 'Magier').trim().slice(0, 16) || 'Magier';
  try { localStorage.setItem(NAME_KEY, myName); } catch (e) { /* egal */ }
}

function setupHostLocal() {
  S.players.clear(); S.peerToId.clear();
  S.myId = 'p0-host'; S.mySlot = 0;
  S.players.set(S.myId, newPlayer(S.myId, 0, myName));
}

async function soloStart() {
  readName(); initAudio();
  net.close();
  setupHostLocal();
  S.phase = 'lobby';
  show('lobby');
  $('codebox').hidden = true;
  $('lobbytitle').textContent = 'Allein spielen';
  $('hoststart').hidden = false; $('clientwait').hidden = true; $('joinbtns').hidden = true;
  updateLobby([{ id: S.myId, name: myName, slot: 0 }]);
}

async function hostLobby() {
  readName(); initAudio();
  $('msg').textContent = 'Lobby wird erstellt …';
  try {
    net.close();
    const code = await net.host();
    setupHostLocal();
    S.phase = 'lobby';
    show('lobby');
    $('codebox').hidden = false; $('code').textContent = code;
    $('lobbytitle').textContent = 'Deine Lobby';
    $('hoststart').hidden = false; $('clientwait').hidden = true; $('joinbtns').hidden = true;
    $('msg').textContent = '';
    broadcastLobby();
  } catch (e) { $('msg').textContent = 'Lobby konnte nicht erstellt werden: ' + (e?.message || e); }
}

async function joinLobby() {
  readName(); initAudio();
  const code = $('joincode').value.trim();
  if (code.length < 5) { $('msg').textContent = 'Bitte den 5-stelligen Code eingeben.'; return; }
  $('msg').textContent = 'Verbinde …';
  try {
    net.close();
    S.players.clear();
    await net.join(code);
    net.send({ t: 'hello', name: myName, v: PROTOCOL });
    S.phase = 'lobby';
    show('lobby');
    $('codebox').hidden = false; $('code').textContent = net.code;
    $('lobbytitle').textContent = 'Lobby beigetreten';
    $('hoststart').hidden = true; $('clientwait').hidden = false; $('joinbtns').hidden = true;
    $('msg').textContent = '';
  } catch (e) { net.close(); $('msg').textContent = e?.message || String(e); }
}

function showJoinButtons() {
  $('clientwait').hidden = true; $('joinbtns').hidden = false;
  $('lobbytitle').textContent = 'Das Spiel läuft!';
}

// Host startet den Run
function hostStart(mode) {
  if (S.sim) { beginPlay(mode); return; }
  S.phase = 'game';
  const seed = (Math.random() * 2 ** 31) | 0;
  for (const p of S.players.values()) p.joined = true;
  if (net.role === 'host') net.broadcast({ t: 'start' });
  LP.items = []; LP.phoenixUsed = 0; applyMods();
  S.sim = new Sim(io);
  S.sim.startRun(seed);
  beginPlay(mode);
}

function clientEnter(mode) { beginPlay(mode); net.send({ t: 'enter' }); }

async function beginPlay(mode) {
  initAudio();
  if (mode === 'vr') {
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
      await renderer.xr.setSession(session);
      session.addEventListener('end', () => {
        S.mode = 'desk';
        hands.forEach(h => { h.active = false; h.wand.group.visible = false; h.drawing = false; });
        camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
        if (S.phase === 'game') { $('menu').hidden = false; show('lobby'); showJoinButtons(); S.inGame = false; }
      });
      S.mode = 'vr';
    } catch (err) { $('msg').textContent = 'VR konnte nicht gestartet werden: ' + (err?.message || err); return; }
  } else {
    S.mode = 'desk';
    camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
    $('deskbook').appendChild(bookCanvas);
  }
  const first = !S.inGame && LP.hp > 0;
  S.inGame = true;
  if (first) { LP.alive = true; LP.hp = stats.maxHp(); LP.mana = stats.maxMana(); }
  $('menu').hidden = true;
  $('deskhud').hidden = mode !== 'desk';
  placeAtStart();
  setAmbient(S.layout?.biome.ambient);
  redrawBook();
}

function togglePause() {
  S.paused = !S.paused;
  $('pausemenu').hidden = !S.paused;
  $('pausenote').textContent = net.role === 'offline' ? 'Das Spiel ist angehalten.' : 'Achtung: Im Mehrspieler läuft das Spiel weiter!';
  mouseDraw = null; drawMouseStroke(null);
}

function gameOver(ev) {
  const lines = ['Run vorbei', { t: `Stage ${ev.stage + 1 + ev.depth * BIOMES.length} erreicht · ${ev.kills} Kreaturen besiegt · Stufe ${ev.level}`, c: '#ffe2a0' }];
  try {
    const best = JSON.parse(localStorage.getItem('runenwaechter.best') || '{}');
    const score = ev.stage + ev.depth * BIOMES.length;
    if (!(best.score >= score)) { localStorage.setItem('runenwaechter.best', JSON.stringify({ score, kills: ev.kills })); lines.push({ t: 'Neuer Rekord!', c: '#9aff9a' }); }
  } catch (e) { /* egal */ }
  lines.push({ t: net.role === 'client' ? 'Der Host startet gleich einen neuen Run …' : 'Neuer Run startet in 10 Sekunden …', c: '#d8cce8' });
  announce(lines, 10);
  sfx('down');
  if (S.sim) setTimeout(() => {
    if (!S.sim) return;
    emit({ t: 'newrun' });
    const seed = (Math.random() * 2 ** 31) | 0;
    S.sim.startRun(seed);
  }, 10000);
}

function leaveToMenu(why) {
  net.close();
  if (renderer.xr.getSession()) renderer.xr.getSession().end().catch(() => {});
  S.sim = null; S.inGame = false; S.phase = 'menu'; S.paused = false;
  S.players.clear(); S.peerToId.clear();
  LP.items = []; applyMods();
  $('menu').hidden = false; $('deskhud').hidden = true; $('pausemenu').hidden = true;
  $('bookslot').appendChild(bookCanvas);
  show('home');
  $('msg').textContent = why || '';
  menuBackdrop();
}

function menuBackdrop() {
  enterStage(Math.floor(Math.random() * BIOMES.length), 0, (Math.random() * 1e9) | 0, 1);
  setAmbient(null);
}

// Knöpfe
$('solo').addEventListener('click', soloStart);
$('host').addEventListener('click', hostLobby);
$('join').addEventListener('click', joinLobby);
$('joincode').addEventListener('keydown', e => { if (e.key === 'Enter') joinLobby(); });
$('startvr').addEventListener('click', () => hostStart('vr'));
$('startdesk').addEventListener('click', () => hostStart('desk'));
$('entervr').addEventListener('click', () => clientEnter('vr'));
$('enterdesk').addEventListener('click', () => clientEnter('desk'));
$('leave').addEventListener('click', () => leaveToMenu(''));
$('resume').addEventListener('click', togglePause);
$('pausebtn').addEventListener('click', togglePause);
$('quit').addEventListener('click', () => leaveToMenu(''));
$('copycode').addEventListener('click', async () => { try { await navigator.clipboard.writeText(net.code); $('copycode').textContent = 'Kopiert'; setTimeout(() => $('copycode').textContent = 'Code kopieren', 1500); } catch (e) { /* egal */ } });

(async () => {
  let vrOk = false;
  try { vrOk = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { vrOk = false; }
  for (const b of ['startvr', 'entervr']) $(b).disabled = !vrOk;
  $('vrmsg').textContent = vrOk ? 'VR-Brille erkannt.' : 'Keine VR-Brille erkannt – öffne die Seite im Browser deiner Meta Quest. Im Browser geht es mit der Maus.';
  if (!window.Peer) { $('host').disabled = $('join').disabled = true; $('netmsg').textContent = 'Online-Spiel ist hier nicht verfügbar (Netzwerk blockiert). Allein spielen geht.'; }
})();

$('name').value = myName;
menuBackdrop();
try { await document.fonts?.ready; } catch (e) { /* egal */ }
redrawBook();
$('loading').hidden = true;
$('menu').hidden = false;
const code = new URLSearchParams(location.search).get('lobby');
if (code) $('joincode').value = code;

// Für automatische Tests
window.__game = { S, LP, net, view, stats, renderer, SPELLS, V: (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), tryCast: (i, dir) => tryCast(SPELLS[i], S.mode === 'vr' ? hands[1].tipWorld.clone() : deskTip(), dir || camera.getWorldDirection(V()), deskHand), handleEvent: (e) => handleEvent(e),
  tp: (x, z) => { const h = headPos(); dolly.position.x += x - h.x; dolly.position.z += z - h.z; },
  face: (x, z) => { const h = headPos(); const want = Math.atan2(-(x - h.x), -(z - h.z)); const c = headPos(); dolly.position.sub(c).applyAxisAngle(UP, want - headYaw() - Math.PI).add(c); dolly.rotation.y += want - headYaw() - Math.PI; } };
