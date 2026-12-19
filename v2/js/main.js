// Runenwächter 2 – Hauptmodul: Start, Spielzustand, Werte, Tränke, Anzeigen, Ereignisse.
import * as THREE from 'three';
import { Particles, FloatingTexts, Beams } from './fx.js';
import { loadKit, loadCreature, instantiate } from './assets.js';
import { LEVEL_MODS } from './levels.js';
import { Rig } from './rig.js';
import { Casting } from './casting.js';
import { Caster } from './cast.js';
import { Sim } from './sim.js';
import { View } from './view.js';
import { SPELLS, RARITY, CHARACTERS, spellStats } from './spells.js';
import { CanvasPanel, Menu3D, drawBracer, drawSpellList, drawAnnouncement } from './ui.js';
import { makeHubLayout, buildHub } from './hub.js';
import { makeStations } from './hubui.js';
import { makeCharm } from './wizard.js';
import { GLOW } from './fx.js';
import { profile, saveProfile, resetProfile, DIFFS, LEVELS, LOOKS, addStat, maxStat, collectAchievements, recordRun, startSlots, currentCostume, currentWand, currentCharm, currentTrail, charUnlocked, tierLabel } from './progress.js';
import { initAudio, sfx, setAmbient } from './audio.js';
import { RUNES } from './runes.js';

const $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const hex = (c) => '#' + new THREE.Color(c).getHexString();

// ================================================================ Grundgerüst
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 700);
const drawCv = $('draw');
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); drawCv.width = innerWidth * devicePixelRatio; drawCv.height = innerHeight * devicePixelRatio; }
addEventListener('resize', resize); resize();

// ---- Laden
const setLoad = (t) => { $('loadtext').textContent = t; };
setLoad('Lade Welt und Kreaturen …');
const CREATURES = ['spider', 'rat', 'wasp', 'snake', 'frog', 'wolf', 'stag', 'deer', 'fox', 'orc'];
let loaded = 0; const total = 4 + CREATURES.length; const tick = () => setLoad(`Lade Welt und Kreaturen … ${Math.round(++loaded / total * 100)} %`);
await Promise.all([loadKit('assets/stage1.glb').then(tick), loadKit('assets/custom.glb').then(tick), loadKit('assets/items.glb').then(tick), loadKit('assets/hub.glb').then(tick), ...CREATURES.map(k => loadCreature(k, `assets/creatures/${k}.glb`).then(tick))]);
setLoad('Baue die Welt …');
await new Promise(r => setTimeout(r, 30));

// Grafikstufe: bestimmt Sichtweiten und Grasdichte (Standard auf der Quest: Mittel)
const QUALITY = { hoch: 1, mittel: 0.75, niedrig: 0.55 };
let quality = 'hoch';
try { quality = localStorage.getItem('runenwaechter2.grafik') || (/OculusBrowser|Quest/i.test(navigator.userAgent) ? 'mittel' : 'hoch'); } catch (e) { /* egal */ }
if (!(quality in QUALITY)) quality = 'hoch';
const Q = QUALITY[quality];
renderer.xr.setFoveation(1);
if (Q < 1) renderer.xr.setFramebufferScaleFactor(Q < 0.7 ? 0.85 : 0.95);
// Ebenen: Nummer -> { layout, world }. Gebaut wird beim ersten Betreten; Ebene 1 sofort (Hintergrund des Startmenüs).
const WORLDS = {}, levelLoads = {};
function buildLevel(id) { if (!WORLDS[id]) { const w = LEVEL_MODS[id].build(scene, Q); w.world.group.visible = false; WORLDS[id] = w; } return WORLDS[id]; }
const loadLevel = (id) => levelLoads[id] ||= Promise.resolve(LEVEL_MODS[id].load({ loadKit, loadCreature }));
for (const l of LEVELS) l.built = LEVEL_MODS[l.id].ready !== false;
const { layout, world } = buildLevel(1); world.group.visible = true;
// Zum Testen: ?nebel=30 lässt den Nebel schon nach 30 Sekunden aufziehen
const FOG_START = +new URLSearchParams(location.search).get('nebel') || 900;
const hubLayout = makeHubLayout();
const hub = buildHub(hubLayout, scene); hub.group.visible = false;
const fx = new Particles(scene, 2200), texts = new FloatingTexts(scene), beams = new Beams(scene);
const flashLight = new THREE.PointLight(0xffffff, 0, 14, 1.2); scene.add(flashLight);
let flashT = 0, shakeT = 0;
const rig = new Rig(renderer, scene, camera);

// ================================================================ Profil und Spielzustand
const LP = { hp: 100, maxHp: 100, mana: 100, maxMana: 100, stamina: 100, potions: 1, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0, castN: 0 };
const me = { id: 'p0', slot: 0, inGame: false, alive: true, head: { x: 0, y: 1.6, z: 0 }, potions: 1 };
const G = {
  scene, rig, fx, texts, beams, layout, world, camera,
  state: 'menu', paused: false, char: CHARACTERS[0], slots: [null, null, null, null], cds: {}, sim: null, view: null, key: false, coins: 0, listOpen: false, diff: DIFFS[0], level: LEVELS[0],
};
const io = { emit: (ev) => handleEvent(ev), sendTo: (pid, ev) => handleEvent(ev), players: () => [me] };

G.equipped = () => [
  { id: G.char.base[0], rarity: 0, key: 'b0' }, { id: G.char.base[1], rarity: 0, key: 'b1' },
  ...G.slots.map((s, i) => s ? { ...s, key: 's' + i } : null),
];
G.canCast = () => G.state === 'play' && LP.alive && !G.paused && !menu.open && !held && fadeDir <= 0 && !caster.channeling?.();
G.trail = () => currentTrail();
G.blocked = (e) => caster.blocked(e);
G.floatText = (text, color = '#ffffff') => texts.add(text, rig.tip.clone().addScaledVector(rig.aimDir, 1.0).add(V(0, 0.22, 0)), color, 0.15, 0.9);
// Zielhilfe: Punkt eines Gegners nahe der Ziellinie (nur für die Anzeige)
G.aimAssist = (o, d, maxT) => {
  let best = null, bs = 0.12;
  for (const v of G.view.enemies.values()) { if (v.dead || v.def.ai === 'critter') continue; const c = v.root.position.clone(); c.y += v.def.hc; const to = c.clone().sub(o), dist = to.length(); if (dist > maxT + 2) continue; const ang = Math.acos(Math.min(1, to.normalize().dot(d))); if (ang < bs) { bs = ang; best = c; } }
  return best;
};

const caster = new Caster({ G, LP, me, rig, fx });
G.cast = (entry, origin, dir) => { if (caster.cast(entry, origin, dir)) { addStat('casts'); if (entry.key[0] === 's') RUN.usedSlot = true; statsDirty = true; } };
// Sauber gezeichnete Rune (Wert der Erkennung 0..1)
G.onRune = (score) => { if (score >= 0.93) { addStat('clean'); statsDirty = true; } };
// Mitschrift des laufenden Runs für die Erfolge
let RUN = { damaged: false, potions: 0, usedSlot: false, cid: {} }, statsDirty = false, fogHintAt = -99;

// ================================================================ Ereignisse aus der Simulation
function handleEvent(ev) {
  if (caster.handle(ev)) return;
  switch (ev.t) {
    case 'hurt':
      if (!LP.alive || LP.invuln > 0) return;
      LP.hp -= ev.a; LP.invuln = 0.3; LP.hurt = 1; RUN.damaged = true; if (ev.fog && time - fogHintAt > 7) { fogHintAt = time; announce([{ t: 'Du stehst im Nebel!', c: '#d8e0e8' }, { t: 'Lauf zum Boss – dort ist die Luft klar', c: '#ffe2a0' }], 2.6); } if (ev.slow) LP.slowT = Math.max(LP.slowT, ev.slow);
      sfx('hurt'); rig.pulse('right', 1, 150); rig.pulse('left', 1, 150);
      if (LP.hp <= 0) { LP.hp = 0; LP.alive = false; sfx('down'); announce(['Du bist gefallen …', { t: ev.src ? `besiegt von: ${ev.src}` : '', c: '#ffb0a0' }], 4); }
      break;
    case 'heal': { const b = LP.hp; LP.hp = Math.min(LP.maxHp, LP.hp + ev.a); const g = Math.round(LP.hp - b); if (g >= 1 && !ev.quiet) texts.add('+' + g, rig.headForward(1.2).setY(rig.headPos().y - 0.25), '#7dff9a', 0.13); break; }
    case 'kh': {
      addStat('kills'); if (ev.boss) addStat('bossKills'); if (ev.el) addStat('el_' + ev.el);
      if (ev.cid) { const n = RUN.cid[ev.cid] = (RUN.cid[ev.cid] || 0) + 1; maxStat('chain', n); }
      statsDirty = true; break;
    }
    case 'st':
      if (ev.k === 'chest') addStat('chests'); else if (ev.k === 'far') addStat('sniper');
      else if (ev.k === 'nebel') RUN.fogBoss = true;          // Boss im Nebel besiegt
      else if (ev.k === 'kartograf') maxStat('kartograf', 1); // alle Sackgassen der Mine gesehen
      statsDirty = true; break;
    case 'offer': offerSpell(ev); break;
    case 'pk':
      if (ev.k === 'muenzen') { G.coins = ev.total; sfx('coin'); texts.add('+' + ev.v + ' Münzen', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#ffc83a', 0.13, 0.9); }
      else if (ev.k === 'trank') { LP.potions = Math.min(3, LP.potions + 1); sfx('potion'); texts.add('Heiltrank', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#ff8a9a', 0.13, 0.9); }
      else if (ev.k === 'schluessel') { G.key = true; sfx('rune'); }
      else if (ev.k === 'rolle') { const sp = SPELLS[ev.s]; G.slots[ev.slot] = { id: ev.s, rarity: ev.q }; G.cds['s' + ev.slot] = 0; if (ev.q === 3) { addStat('legendFound'); statsDirty = true; } sfx('rune'); announce([sp.name, { t: `${RARITY[ev.q].name} · Rune: ${runeName(sp.rune)}`, c: hex(RARITY[ev.q].color) }, { t: sp.desc, c: '#d8cce8' }], 3.5); }
      break;
    case 'hint': announce([{ t: ev.m, c: '#ffe2a0' }], 3.2); break;
    case 'ann': announce(ev.l, ev.d); break;
    case 'done': endRun(ev); break;
    default: G.view?.handle(ev);
  }
}
const runeName = (id) => RUNES[id]?.name || id;

function offerSpell(ev) {
  const sp = SPELLS[ev.s], R = RARITY[ev.q], st = spellStats(ev.s, ev.q);
  const lines = [{ t: `${R.name} · ${sp.mana} Mana · ${st.cd.toFixed(1)} s Abklingzeit`, c: hex(R.color) }, { t: sp.desc + (st.legendary ? ` · ${sp.legend}` : '') }, { t: `Rune: ${runeName(sp.rune)}`, c: '#b8acc8' }];
  const answer = (take, slot) => G.sim.onOffer(me.id, { id: ev.id, take, slot });
  const free = G.slots.findIndex(s => !s);
  const options = [];
  if (free >= 0) options.push({ key: '1', label: 'Aufnehmen', c: '#9aff9a', fn: () => answer(true, free) });
  else G.slots.forEach((s, i) => options.push({ key: String(i + 1), label: `Ersetzt: ${SPELLS[s.id].name}`, c: hex(RARITY[s.rarity].color), fn: () => answer(true, i) }));
  options.push({ key: '0', label: 'Liegen lassen', fn: () => answer(false) });
  openMenu({ title: sp.name, color: R.color, rune: sp.rune, runeColor: sp.color, lines, options });
  sfx('chest');
}

// ================================================================ Anzeigen
const bracerPanel = new CanvasPanel(192, 320, 0.058);
bracerPanel.mesh.rotation.x = -Math.PI / 2; bracerPanel.mesh.position.set(0, 0.0345, 0); rig.bracer.add(bracerPanel.mesh);
const listPanel = new CanvasPanel(1024, 768, 0.85, { onTop: true }); listPanel.mesh.visible = false; listPanel.mesh.renderOrder = 2150; scene.add(listPanel.mesh);
const announcer = new CanvasPanel(1024, 300, 1.7, { onTop: true }); announcer.mesh.visible = false; announcer.mesh.renderOrder = 2100; scene.add(announcer.mesh);
const menu = new Menu3D(1.0); scene.add(menu.mesh);
let annT = 0, annMax = 1, annYaw = 0, hudSig = '', hudT = 0, listT = 0;

function announce(lines, dur = 3) {
  announcer.draw((g, W, H) => drawAnnouncement(g, W, H, lines.filter(l => (typeof l === 'string' ? l : l.t) !== '')));
  annT = annMax = dur; announcer.mesh.visible = true; annYaw = rig.headYaw(); placeFront(announcer.mesh, 2.4, 0.25, 1);
}
function placeFront(mesh, dist, dy, k, yaw = rig.headYaw()) { const h = rig.headPos(); mesh.position.lerp(V(h.x + Math.sin(yaw) * dist, h.y + dy, h.z + Math.cos(yaw) * dist), k); mesh.lookAt(h); }
function openMenu(spec) { casting.cancel(); menu.show(spec); placeFront(menu.mesh, 1.15, -0.05, 1); }
function toggleList() { if (G.state !== 'play' && G.state !== 'hub') return; G.listOpen = !G.listOpen; listPanel.mesh.visible = G.listOpen; listT = 0; if (G.listOpen) placeFront(listPanel.mesh, 1.0, -0.05, 1, rig.headYaw() + 0.35); sfx('draw'); }

// Ziel der Ebene und Zeit bis zum Nebel
function goalText() {
  const s = G.sim, goal = G.layout.goal?.({ key: G.key, boss: s?.bossState }) || '';
  if (!s || !G.layout.fog || s.bossState === 'dead') return goal;
  const left = Math.max(0, Math.round(s.fogStart - s.time));
  return `${goal}   ·   ${left > 0 ? `Nebel in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Der Nebel zieht zum Boss!'}`;
}
function updateHud(dt) {
  hudT -= dt;
  if (hudT <= 0) {
    hudT = 0.08;
    const s = { hp: LP.hp, maxHp: LP.maxHp, mana: LP.mana, maxMana: LP.maxMana, stamina: LP.stamina, low: LP.hp < 30 && LP.alive };
    const sig = `${Math.round(s.hp)}|${Math.round(s.mana)}|${Math.round(s.stamina)}|${s.low}`;
    if (sig !== hudSig) { hudSig = sig; bracerPanel.draw((g, W, H) => drawBracer(g, W, H, s)); }
  }
  // In VR blendet die Anzeige ein, wenn man auf den Handrücken schaut
  if (rig.mode === 'vr') {
    const p = bracerPanel.mesh.getWorldPosition(V()), h = rig.headPos(), to = p.clone().sub(h), d = to.length();
    const look = camera.getWorldDirection(V()).dot(to.normalize());
    const n = V(0, 0, 1).applyQuaternion(bracerPanel.mesh.getWorldQuaternion(new THREE.Quaternion())), facing = -n.dot(to);
    const want = look > 0.86 && facing > 0.25 && d < 0.9 ? 1 : 0;
    bracerPanel.mesh.material.opacity += (want - bracerPanel.mesh.material.opacity) * Math.min(1, dt * 10);
  } else bracerPanel.mesh.material.opacity = 1;
  if (G.listOpen) {
    listT -= dt;
    if (listT <= 0) { listT = 0.2; const entries = G.equipped().map(e => e ? { ...e, cd: G.cds[e.key] || 0 } : null); listPanel.draw((g, W, H) => drawSpellList(g, W, H, { entries, potions: LP.potions, coins: G.state === 'hub' ? profile.coins : G.coins, key: G.key, goal: G.state === 'hub' ? 'Am Globus in der Bibliothek wählst du Ebene und Schwierigkeit' : goalText() })); }
    if (rig.mode !== 'vr') placeFront(listPanel.mesh, 1.0, -0.02, 1);
  }
}

const overlayMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide, fog: false,
  uniforms: { hurt: { value: 0 }, fade: { value: 0 }, ghost: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float hurt; uniform float fade; uniform float ghost; varying vec3 vP;
    void main(){ float c = dot(normalize(vP), vec3(0.,0.,-1.)); float v = smoothstep(0.95, 0.3, c) * hurt; vec3 col = fade > v ? vec3(0.02,0.0,0.04) : vec3(0.75,0.0,0.06); float a = max(v, fade);
      if (ghost > 0.0) { col = mix(col, vec3(0.2,0.2,0.3), ghost); a = max(a, ghost * 0.5); } gl_FragColor = vec4(col, a); }`,
});
const overlay = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), overlayMat); overlay.renderOrder = 2000; overlay.frustumCulled = false; camera.add(overlay);

// ================================================================ Heiltränke: am Gürtel, greifen, entkorken, trinken
const belt = [];
for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const flask = instantiate('Trank'), cork = instantiate('Trank_Korken'); g.add(flask, cork); g.visible = false; scene.add(g); belt.push({ g, cork, i }); }
let held = null; // { p, opened, corkHeld, drink }
let beltYaw = 0;
function drink() { LP.potions--; RUN.potions++; held = null; healOver(40, 2); sfx('potion'); announce([{ t: 'Heiltrank getrunken', c: '#9aff9a' }], 1.6); }
let healLeft = 0, healRate = 0;
function healOver(amount, time) { healLeft += amount; healRate = healLeft / time; }
function updatePotions(dt) {
  if (healLeft > 0) { const a = Math.min(healLeft, healRate * dt); healLeft -= a; LP.hp = Math.min(LP.maxHp, LP.hp + a); if (Math.random() < dt * 20) fx.emit(rig.headForward(0.4).setY(rig.headPos().y - 0.5 + Math.random() * 0.5), 1, 0x7dff9a, { speed: 0.5, life: 0.8, gravity: -1 }); }
  const vr = rig.mode === 'vr', h = rig.headPos();
  let dy = rig.headYaw() - beltYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (Math.abs(dy) > 0.6) beltYaw += dy * Math.min(1, dt * 4);
  belt.forEach((b, i) => {
    b.g.visible = vr && G.state === 'play' && i < LP.potions;
    if (!b.g.visible || held?.p === b) return;
    const side = (i - 1) * 0.13, fwd = 0.2;
    b.g.position.set(h.x + Math.sin(beltYaw) * fwd + Math.cos(beltYaw) * side, h.y - 0.62, h.z + Math.cos(beltYaw) * fwd - Math.sin(beltYaw) * side);
    b.g.quaternion.identity(); b.cork.position.set(0, 0, 0); b.cork.visible = true;
  });
  if (!held) return;
  const b = held.p;
  // Flasche folgt der linken Hand
  rig.left.grip.getWorldPosition(b.g.position); rig.left.grip.getWorldQuaternion(b.g.quaternion); b.g.rotateX(-0.6); b.g.translateY(-0.03);
  const neck = b.g.localToWorld(V(0, 0.13, 0));
  if (held.corkHeld) {
    const local = b.g.worldToLocal(rig.rightPos.clone()); b.cork.position.copy(local).sub(V(0, 0.134, 0));
    if (!held.opened && rig.rightPos.distanceTo(neck) > 0.09) { held.opened = true; sfx('cork'); rig.pulse('right', 0.8, 60); rig.pulse('left', 0.5, 60); fx.emit(neck, 14, 0xff8a9a, { speed: 1, life: 0.5 }); }
  } else if (held.opened) b.cork.visible = false;
  if (held.opened) {
    const mouth = V(h.x, h.y - 0.09, h.z).addScaledVector(camera.getWorldDirection(V()), 0.06);
    const upDot = V(0, 1, 0).applyQuaternion(b.g.quaternion).y;
    if (neck.distanceTo(mouth) < 0.24 && upDot < 0.45) { held.drink = (held.drink || 0) + dt; rig.pulse('left', 0.25, 30); if (Math.random() < dt * 10) sfx('gulp'); if (held.drink > 0.9) drink(); }
    else held.drink = 0;
  }
}
rig.on.gripL = (down) => {
  if (G.state !== 'play' || rig.mode !== 'vr') return;
  if (down && !held && LP.alive) {
    let best = null, bd = 0.2;
    belt.forEach(b => { if (!b.g.visible) return; const d = b.g.position.distanceTo(rig.leftPos); if (d < bd) { bd = d; best = b; } });
    if (best) { held = { p: best, opened: false, corkHeld: false, drink: 0 }; casting.cancel(); rig.pulse('left', 0.5, 40); sfx('draw'); }
  } else if (!down && held) held = null;
};
rig.on.gripR = (down) => {
  if (down && casting.state === 'locked') { casting.cancel(); return; }
  if (!held) return;
  if (down) { const neck = held.p.g.localToWorld(V(0, 0.14, 0)); if (rig.rightPos.distanceTo(neck) < 0.2) { held.corkHeld = true; rig.pulse('right', 0.4, 30); } }
  else held.corkHeld = false;
};

// ================================================================ Eingaben
const casting = new Casting(G);
G.casting = casting;
rig.on.trigger = (down) => {
  if (menu.open) { if (down) menu.choose(); return; }
  if (G.state === 'hub') { if (down && fadeDir <= 0 && stations.click()) rig.pulse('right', 0.4, 30); return; }
  if (G.state !== 'play') return;
  if (down) casting.begin(); else casting.end();
};
rig.on.triggerL = (down) => { if (menu.open && down) menu.choose(); };
rig.on.list = toggleList;
rig.on.menu = () => {
  if (G.state !== 'play' && G.state !== 'hub') return;
  if (menu.open && G.paused) { menu.hide(); G.paused = false; return; }
  if (menu.open || fadeDir !== 0) return;
  G.paused = true;
  if (G.state === 'play') openMenu({ title: 'Pause', lines: [{ t: 'Das Spiel ist angehalten.' }, { t: `${G.level.name} · ${G.diff.name}`, c: '#b8acc8' }], options: [{ key: '1', label: 'Weiterspielen', c: '#9aff9a', fn: () => { G.paused = false; } }, { key: '0', label: 'Abbrechen und zurück ins Schloss', fn: () => { G.paused = false; abortRun(); } }] });
  else openMenu({ title: 'Runenwächter', lines: [{ t: 'Du bist im Magierschloss.' }, { t: 'Am Globus startest du ein Abenteuer.', c: '#b8acc8' }], options: [{ key: '1', label: 'Weiter', c: '#9aff9a', fn: () => { G.paused = false; } }, { key: '0', label: 'Zum Hauptmenü', fn: () => { G.paused = false; backToMenu(); } }] });
};
rig.on.key = (code, key) => {
  if (menu.open) { const o = menu.spec.options.findIndex(o => o.key === key); if (o >= 0) menu.choose(o); return; }
  if (G.state !== 'play' || rig.mode !== 'desk') return;
  if (code === 'KeyH' && LP.potions > 0 && LP.alive && LP.hp < LP.maxHp) drink();
  const n = parseInt(key, 10);
  if (n >= 1 && n <= 6 && G.canCast()) { const e = G.equipped()[n - 1]; if (e) G.cast(e, rig.tip.clone(), rig.aimDir.clone()); }
};

// ================================================================ Welten, Ausrüstung, Schloss
function setWorld(name) {
  const cur = name === 'hub' ? { layout: hubLayout, world: hub } : buildLevel(name);
  hub.group.visible = name === 'hub';
  for (const [id, w] of Object.entries(WORLDS)) w.world.group.visible = String(id) === String(name);
  scene.fog = cur.world.fog; scene.background = cur.world.background; G.layout = cur.layout; G.world = cur.world; G.worldName = name;
}
// Magier, Kostüm, Stab, Anhänger und Startzauber aus dem Profil anwenden
function applyEquip() {
  if (!CHARACTERS.some(c => c.id === profile.char) || !charUnlocked(profile.char)) profile.char = CHARACTERS[0].id;
  G.char = CHARACTERS.find(c => c.id === profile.char);
  const w = currentWand(), ch = currentCharm();
  rig.setWand(w.model, w.glow, ch ? makeCharm(ch) : null);
  hub.setWand(w.model, ch ? makeCharm(ch) : null, w.glow);
  hub.setFigure(LOOKS[G.char.id] || LOOKS.aldric, currentCostume(G.char.id));
  if (G.state !== 'play' && G.state !== 'end') G.slots = [...startSlots(), null, null];
  listT = 0;
}
const stations = makeStations(hub, { sfx, startRun: (li, di) => startRun(li, di), onEquip: () => { applyEquip(); statsDirty = true; } });
// Zeiger auf die Tafeln
const ptrBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 5, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ptrBeam.visible = false; scene.add(ptrBeam);
const ptrDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffe2a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, fog: false })); ptrDot.scale.setScalar(0.09); ptrDot.visible = false; ptrDot.renderOrder = 1500; scene.add(ptrDot);
// Schwarzblende beim Wechsel zwischen Schloss und Ebene
let fadeDir = 0, fadeV = 0, fadeFn = null;
function transition(fn) { if (fadeDir > 0) return; casting.cancel(); fadeDir = 1; fadeFn = fn; }
// Erfolge: neu erreichte Stufen nacheinander ansagen
const achQueue = []; let achT = 0;
function checkAchievements(show = true) {
  const news = collectAchievements(); statsDirty = false;
  if (news.length) { saveProfile(); if (show) achQueue.push(...news); applyEquip(); stations.refresh(); }
  return news;
}
const achLine = (n) => `${n.a.name}${n.a.tiers.length > 1 ? ' ' + 'I II III IV V'.split(' ')[n.tier - 1] : ''}`;

// ================================================================ Hauptschleife
const clock = new THREE.Clock();
let time = 0, birdT = 4;
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()); time += dt;
  update(dt);
  renderer.render(scene, camera);
});

function update(dt) {
  const camQuat = camera.getWorldQuaternion(new THREE.Quaternion());
  rig.wand.visible = G.state !== 'menu'; rig.bracer.visible = G.state !== 'menu' && !(G.state === 'hub' && rig.mode === 'desk');
  ptrBeam.visible = ptrDot.visible = false;
  if (G.state === 'menu') {
    // Kamerafahrt über die Wiese als Hintergrund
    const a = time * 0.04; rig.dolly.rotation.set(0, a + Math.PI, 0);
    const x = Math.sin(a) * 30, z = 45 + Math.cos(a) * 26; rig.dolly.position.set(x, layout.heightAt(x, z) + 2.5, z);
    rig.dolly.updateMatrixWorld(true);
  } else if (G.state === 'hub') {
    rig.update(dt, rig.mode === 'vr' ? 2.9 : 4.2, 1.7, true, hubLayout, G.paused || fadeDir > 0);
    for (const k of ['hp', 'mana', 'stamina']) LP[k] = Math.min(100, LP[k] + 40 * dt);
    const o = rig.mode === 'vr' ? rig.tip : rig.mouseRay().origin, d = rig.mode === 'vr' ? rig.aimDir : rig.mouseRay().direction;
    if (menu.open) menu.point(o, d);
    else {
      const hit = stations.point(o, d);
      if (hit) { ptrDot.visible = true; ptrDot.position.copy(hit); if (rig.mode === 'vr') { const v = hit.clone().sub(o), len = v.length(); ptrBeam.visible = true; ptrBeam.position.copy(o); ptrBeam.scale.set(1, len, 1); ptrBeam.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); } }
    }
    stations.update();
    updateHud(dt);
  } else {
    const frozen = G.paused || G.state === 'end' || fadeDir > 0;
    const speed = (rig.mode === 'vr' ? 2.9 : 4.2) * (LP.slowT > 0 ? 0.55 : 1) * (LP.alive ? 1 : 0.6);
    const sprinting = rig.update(dt, speed, 1.7, LP.stamina > 1 && LP.alive, G.layout, frozen);
    if (!frozen) {
      // Ausdauer und Mana
      if (sprinting) { LP.stamina = Math.max(0, LP.stamina - 20 * dt); LP.stamPause = 1.0; }
      else { LP.stamPause -= dt; if (LP.stamPause <= 0) LP.stamina = Math.min(100, LP.stamina + 12 * dt); }
      LP.manaPause -= dt; if (LP.manaPause <= 0 && LP.alive) LP.mana = Math.min(LP.maxMana, LP.mana + 4 * dt);
      LP.invuln -= dt; LP.slowT -= dt;
      caster.update(dt);
      const h = rig.headPos(); me.head.x = h.x; me.head.y = h.y; me.head.z = h.z; me.alive = LP.alive; me.potions = LP.potions; me.inGame = true;
      casting.update(dt); updatePotions(dt);
      G.sim.update(dt);
      if (G.sim) G.view.applySnapshot(G.sim.snapshot());
    }
    LP.hurt = Math.max(0, LP.hurt - dt * 1.6);
    if (G.view) G.view.update(dt, [me], camQuat);
    updateHud(dt);
    if (menu.open) { if (rig.mode === 'vr') menu.point(rig.tip, rig.aimDir); else { const ray = rig.mouseRay(); menu.point(ray.origin, ray.direction); } }
    birdT -= dt; if (birdT <= 0) { birdT = 5 + Math.random() * 9; sfx('bird'); }
  }
  G.world.update(dt, time, rig.headPos(), fx);
  if (flashT > 0) { flashT -= dt; flashLight.intensity = Math.max(0, Math.min(5, flashT * 25)); } else flashLight.intensity = 0;
  fx.update(dt); texts.update(dt); beams.update(dt);
  // Erfolge prüfen und ansagen
  achT -= dt;
  if (achT <= 0 && (G.state === 'hub' || G.state === 'play')) { achT = 1.5; if (statsDirty) checkAchievements(); }
  if (achQueue.length && annT <= 0 && !menu.open && (G.state === 'hub' || G.state === 'play')) { const n = achQueue.shift(); sfx('levelUp'); announce([{ t: 'Erfolg', c: '#ffc83a' }, achLine(n), { t: n.reward, c: '#9aff9a' }], 3.6); }
  if (annT > 0) { annT -= dt; let dy = rig.headYaw() - annYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); annYaw += dy * Math.min(1, dt * 2.5); placeFront(announcer.mesh, 2.4, 0.25, Math.min(1, dt * 2.5), annYaw); announcer.mesh.material.opacity = Math.min(1, annT / 0.5, (annMax - annT) / 0.25 + 0.2); if (annT <= 0) announcer.mesh.visible = false; }
  // Schwarzblende
  if (fadeDir !== 0) { fadeV = Math.max(0, Math.min(1, fadeV + fadeDir * dt * 3.2)); if (fadeDir === 1 && fadeV >= 1) { const f = fadeFn; fadeFn = null; fadeDir = 2; Promise.resolve().then(() => f?.()).catch(e => console.error(e)).finally(() => { fadeDir = -1; }); } else if (fadeDir === -1 && fadeV <= 0) fadeDir = 0; }
  const low = G.state === 'play' && LP.alive && LP.hp < 30 ? 0.35 + Math.sin(time * 5) * 0.1 : 0;
  overlayMat.uniforms.hurt.value = G.state === 'menu' ? 0 : Math.max(LP.hurt * 0.9, low); overlayMat.uniforms.ghost.value = (G.state === 'play' || G.state === 'end') && !LP.alive ? 1 : 0; overlayMat.uniforms.fade.value = fadeV;
  overlay.visible = overlayMat.uniforms.hurt.value > 0.01 || overlayMat.uniforms.ghost.value > 0 || fadeV > 0.005;
  if (shakeT > 0) { shakeT -= dt; if (rig.mode === 'desk') camera.position.set((Math.random() - 0.5) * shakeT * 0.3, 1.6 + (Math.random() - 0.5) * shakeT * 0.3, 0); } else if (rig.mode === 'desk' && G.state !== 'menu') camera.position.set(0, 1.6, 0);
}

// ================================================================ Schloss betreten, Run starten und beenden
function resetPlayer() { Object.assign(LP, { hp: 100, mana: 100, stamina: 100, potions: 1, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0 }); hudSig = ''; held = null; }
function clearRun() { G.view?.clear(); G.view = null; G.sim = null; me.inGame = false; G.key = false; G.coins = 0; G.paused = false; G.listOpen = false; listPanel.mesh.visible = false; menu.hide(); for (const b of belt) b.g.visible = false; caster.reset(); }

function enterHub(mode) {
  initAudio(); setAmbient('kristall');
  clearRun(); resetPlayer(); setWorld('hub'); G.state = 'hub'; announcer.mesh.visible = false; annT = 0;
  if (mode === 'vr') rig.setVR(); else if (mode === 'desk') { rig.setDesktop(); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0); }
  rig.teleport(hubLayout.start.x, hubLayout.start.z, hubLayout.start.yaw, hubLayout);
  applyEquip(); stations.refresh(); checkAchievements();
  $('menu').hidden = true; $('deskhud').hidden = rig.mode !== 'desk'; $('deskhint').textContent = 'Im Schloss: WASD laufen · mit der Maus auf eine Tafel zeigen und klicken · Tab Zauberliste · Esc Menü';
}

// Vom Globus aus: neuer Run auf der gewählten Ebene
let CHAIN = []; // in diesem Run nacheinander geschaffte Ebenen (für „Marathon“)
function startRun(li, di) {
  const lvl = LEVELS[li]; if (!lvl?.built || G.state !== 'hub') return;
  sfx('levelUp'); CHAIN = [];
  transition(() => beginLevel(lvl, DIFFS[di], false));
}
// Ebene laden (falls nötig), bauen und betreten. carry = true: Zauber, Tränke und Leben aus der vorigen Ebene mitnehmen
async function beginLevel(lvl, diff, carry) {
  const slots = carry ? G.slots : null;
  announce([{ t: `${lvl.name} …`, c: '#d8cce8' }], 60);
  await loadLevel(lvl.id);
  clearRun();
  if (carry) Object.assign(LP, { hp: Math.min(LP.maxHp, Math.max(LP.hp, 1) + 30), mana: 100, stamina: 100, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0 }); else resetPlayer();
  hudSig = ''; held = null;
  setWorld(lvl.id); setAmbient(LEVEL_MODS[lvl.id].meta.ambient);
  const { layout: L, world: W } = WORLDS[lvl.id]; W.reset?.();
  G.level = lvl; G.diff = diff; applyEquip(); G.slots = slots || [...startSlots(), null, null];
  RUN = { damaged: false, potions: 0, usedSlot: false, cid: {}, fogBoss: false };
  G.view = new View({ scene, fx, texts, beams, camera, myId: () => me.id, mySlot: () => 0, shake: (a) => { shakeT = Math.max(shakeT, a); rig.pulse('right', 0.6, 120); rig.pulse('left', 0.6, 120); }, flash: (pos, color, dur) => { flashLight.position.copy(pos); flashLight.color.set(color); flashLight.intensity = 5; flashT = dur; } }, L, W);
  G.sim = new Sim(io, L, { diff, pool: { ...profile.shop }, fogStart: FOG_START });
  rig.teleport(L.start.x, L.start.z, L.start.yaw, L);
  me.inGame = true; me.potions = LP.potions; G.state = 'play'; announcer.mesh.visible = false; annT = 0;
  $('deskhint').textContent = 'Maus: Rune zeichnen, stillhalten, zielen, loslassen · WASD · Umschalt Sprint · Tab Zauberliste · H Trank';
  G.sim.start();
}

function endRun(ev, silent = false) {
  G.state = 'end'; casting.cancel();
  const gain = ev.win ? ev.reward + ev.coins : Math.floor(ev.coins / 2);
  recordRun({ level: G.level.id, diff: DIFFS.indexOf(G.diff), time: ev.time, win: ev.win, coins: gain, noDamage: !RUN.damaged, potions: RUN.potions, onlyBase: !RUN.usedSlot, hpFrac: LP.hp / LP.maxHp, legendSlots: G.slots.filter(s => s && s.rarity === 3).length, players: 1, fogBoss: !!RUN.fogBoss });
  // Marathon: alle drei Ebenen hintereinander in einem Run
  if (ev.win) { CHAIN.push(G.level.id); if (G.level.id === 3 && [1, 2, 3].every(l => CHAIN.includes(l))) maxStat('marathon', DIFFS.indexOf(G.diff) + 1); } else CHAIN = [];
  const news = checkAchievements(false); saveProfile();
  if (silent) { achQueue.push(...news); return; }
  achQueue.push(...news.slice(4));
  const mm = Math.floor(ev.time / 60), ss = String(ev.time % 60).padStart(2, '0');
  sfx(ev.win ? 'levelUp' : 'down');
  const lines = [{ t: `${G.level.name} · ${G.diff.name} · Zeit ${mm}:${ss} · ${ev.kills} besiegt` }, { t: `+${gain} Münzen (gesamt ${profile.coins})`, c: '#ffc83a' }];
  if (!ev.win) lines.push({ t: 'Münzen aus Truhen bleiben dir zur Hälfte.', c: '#b8acc8' });
  for (const n of news.slice(0, 4)) lines.push({ t: `Erfolg: ${achLine(n)} – ${n.reward}`, c: '#9aff9a' });
  // Nach einem Sieg geht es auf Wunsch gleich in die nächste Ebene (Zauber, Tränke und Leben bleiben)
  const next = ev.win ? LEVELS.find(l => l.id === G.level.id + 1 && l.built) : null, diff = G.diff;
  const options = [];
  if (next) options.push({ key: '1', label: `Weiter: ${next.name}`, c: '#9aff9a', fn: () => transition(() => beginLevel(next, diff, true)) });
  options.push({ key: next ? '0' : '1', label: 'Zurück ins Schloss', c: next ? '#ffffff' : '#9aff9a', fn: () => transition(() => enterHub()) });
  openMenu({ title: !ev.win ? 'Run gescheitert' : G.level.id === 3 ? 'Der Höllenschlund ist bezwungen!' : 'Ebene geschafft!', color: ev.win ? 0xffe2a0 : 0xff8a7a, lines, options });
}
// Abbruch über das Pausenmenü: zählt als gescheitert
function abortRun() { if (G.state !== 'play') return; const s = G.sim; endRun({ win: false, time: Math.round(s.time), kills: s.kills, coins: s.coins, reward: 0 }, true); transition(() => enterHub()); }

function backToMenu() {
  const s = renderer.xr.getSession(); if (s) s.end().catch(() => {});
  clearRun(); G.state = 'menu'; setWorld(1); announcer.mesh.visible = false; annT = 0; achQueue.length = 0; fadeDir = 0; fadeV = 0;
  rig.setDesktop(); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
  $('menu').hidden = false; $('deskhud').hidden = true; refreshMenu();
}

async function enterVR() {
  initAudio();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    await renderer.xr.setSession(session);
    session.addEventListener('end', () => { if (G.state !== 'menu') backToMenu(); });
    enterHub('vr');
  } catch (err) { $('vrmsg').textContent = 'VR konnte nicht gestartet werden: ' + (err?.message || err); }
}

// ================================================================ Startmenü
function refreshMenu() {
  const c = CHARACTERS.find(x => x.id === profile.char) || CHARACTERS[0], st = profile.stats;
  $('coins').textContent = `${c.name}, ${c.title}   ·   Münzen: ${profile.coins}   ·   Ebenen geschafft: ${st.wins || 0}   ·   Gegner besiegt: ${st.kills || 0}`;
}
for (const b of document.querySelectorAll('#quality button')) {
  b.classList.toggle('sel', b.dataset.q === quality);
  b.addEventListener('click', () => { try { localStorage.setItem('runenwaechter2.grafik', b.dataset.q); } catch (e) { /* egal */ } location.reload(); });
}
$('vr').addEventListener('click', enterVR);
$('desk').addEventListener('click', () => enterHub('desk'));
$('pausebtn').addEventListener('click', () => rig.on.menu());
$('reset').addEventListener('click', () => { if (confirm('Wirklich den ganzen Spielstand löschen? Münzen, Zauber und Erfolge gehen verloren.')) { resetProfile(); applyEquip(); stations.refresh(); refreshMenu(); } });
(async () => {
  let ok = false; try { ok = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { ok = false; }
  $('vr').disabled = !ok;
  $('vrmsg').textContent = ok ? 'VR-Brille erkannt.' : 'Keine VR-Brille erkannt. Öffne die Seite im Browser deiner Meta Quest – oder teste hier mit Maus und Tastatur.';
})();
try { await document.fonts?.ready; } catch (e) { /* egal */ }
applyEquip(); refreshMenu();
$('loading').hidden = true; $('menu').hidden = false;

// Für automatische Tests
window.__g = { G, LP, me, rig, layout, WORLDS, buildLevel, beginLevel, loadLevel, DIFFS, LEVELS, hubLayout, hub, stations, renderer, profile, casting, menu, V, SPELLS, handleEvent, startRun, enterHub, quality, saveProfile, checkAchievements, get RUN() { return RUN; } };
