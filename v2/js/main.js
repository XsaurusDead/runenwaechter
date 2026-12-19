// Runenwächter 2 – Hauptmodul: Start, Spielzustand, Werte, Tränke, Anzeigen, Ereignisse.
import * as THREE from 'three';
import { Particles, FloatingTexts, Beams } from './fx.js';
import { loadKit, loadCreature, instantiate } from './assets.js';
import { makeLayout1 } from './layout1.js';
import { buildWorld1 } from './world1.js';
import { Rig } from './rig.js';
import { Casting } from './casting.js';
import { Sim } from './sim.js';
import { View } from './view.js';
import { SPELLS, RARITY, CHARACTERS, spellStats } from './spells.js';
import { CanvasPanel, Menu3D, drawBracer, drawSpellList, drawAnnouncement } from './ui.js';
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
let loaded = 0; const total = 3 + CREATURES.length; const tick = () => setLoad(`Lade Welt und Kreaturen … ${Math.round(++loaded / total * 100)} %`);
await Promise.all([loadKit('assets/stage1.glb').then(tick), loadKit('assets/custom.glb').then(tick), loadKit('assets/items.glb').then(tick), ...CREATURES.map(k => loadCreature(k, `assets/creatures/${k}.glb`).then(tick))]);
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
const layout = makeLayout1();
const world = buildWorld1(layout, scene, Q);
const fx = new Particles(scene, 2200), texts = new FloatingTexts(scene), beams = new Beams(scene);
const flashLight = new THREE.PointLight(0xffffff, 0, 14, 1.2); scene.add(flashLight);
let flashT = 0, shakeT = 0;
const rig = new Rig(renderer, scene, camera);

// ================================================================ Profil und Spielzustand
const PROFILE_KEY = 'runenwaechter2.profil';
const profile = (() => { try { return { coins: 0, runs: 0, wins: 0, kills: 0, char: 'aldric', ...JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') }; } catch (e) { return { coins: 0, runs: 0, wins: 0, kills: 0, char: 'aldric' }; } })();
const saveProfile = () => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { /* egal */ } };

const LP = { hp: 100, maxHp: 100, mana: 100, maxMana: 100, stamina: 100, potions: 1, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0, castN: 0 };
const me = { id: 'p0', slot: 0, inGame: false, alive: true, head: { x: 0, y: 1.6, z: 0 }, potions: 1 };
const G = {
  scene, rig, fx, texts, beams, layout, world, camera,
  state: 'menu', paused: false, char: CHARACTERS[0], slots: [null, null, null, null], cds: {}, sim: null, view: null, key: false, coins: 0, listOpen: false,
};
const io = { emit: (ev) => handleEvent(ev), sendTo: (pid, ev) => handleEvent(ev), players: () => [me] };

G.equipped = () => [
  { id: G.char.base[0], rarity: 0, key: 'b0' }, { id: G.char.base[1], rarity: 0, key: 'b1' },
  ...G.slots.map((s, i) => s ? { ...s, key: 's' + i } : null),
];
G.canCast = () => G.state === 'play' && LP.alive && !G.paused && !menu.open && !held;
G.blocked = (e) => { const cd = G.cds[e.key] || 0; if (cd > 0.05) return `${SPELLS[e.id].name} lädt noch ${cd.toFixed(1)} s`; if (LP.mana < SPELLS[e.id].mana) return 'Zu wenig Mana'; return null; };
G.floatText = (text, color = '#ffffff') => texts.add(text, rig.tip.clone().addScaledVector(rig.aimDir, 1.0).add(V(0, 0.22, 0)), color, 0.15, 0.9);
// Zielhilfe: Punkt eines Gegners nahe der Ziellinie (nur für die Anzeige)
G.aimAssist = (o, d, maxT) => {
  let best = null, bs = 0.12;
  for (const v of G.view.enemies.values()) { if (v.dead || v.def.ai === 'critter') continue; const c = v.root.position.clone(); c.y += v.def.hc; const to = c.clone().sub(o), dist = to.length(); if (dist > maxT + 2) continue; const ang = Math.acos(Math.min(1, to.normalize().dot(d))); if (ang < bs) { bs = ang; best = c; } }
  return best;
};

G.cast = (entry, origin, dir) => {
  const why = G.blocked(entry); if (why) { G.floatText(why, '#ffb060'); sfx('locked'); return; }
  const S = spellStats(entry.id, entry.rarity);
  LP.mana -= S.mana; LP.manaPause = 1.0; G.cds[entry.key] = S.cd;
  const cid = `${me.id}-${++LP.castN}`;
  if (S.kind === 'bolt') {
    const n = S.count || 1;
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (S.spread || 0), ca = Math.cos(a), sa = Math.sin(a); G.view.predict(cid + '_' + i, S.proj, origin, V((dir.x * ca - dir.z * sa) * S.speed, dir.y * S.speed, (dir.x * sa + dir.z * ca) * S.speed)); }
  }
  fx.emit(origin, 16, S.color, { speed: 1.6, life: 0.35 });
  sfx({ feuer: S.radius ? 'fireball' : 'missile', eis: 'frost', sturm: 'lightning', natur: 'heal', schatten: 'missile', arkan: 'missile' }[S.el]);
  rig.pulse('right', 0.8, 90);
  let o = origin;
  if (S.kind === 'nova' || S.self) { const h = rig.headPos(); o = V(h.x, layout.heightAt(h.x, h.z) + 1, h.z); }
  G.sim.onCast(me.id, 0, { s: entry.id, r: entry.rarity, o: [r2(o.x), r2(o.y), r2(o.z)], d: [r3(dir.x), r3(dir.y), r3(dir.z)], cid });
  profile.casts = (profile.casts || 0) + 1;
};

// ================================================================ Ereignisse aus der Simulation
function handleEvent(ev) {
  switch (ev.t) {
    case 'hurt':
      if (!LP.alive || LP.invuln > 0) return;
      LP.hp -= ev.a; LP.invuln = 0.3; LP.hurt = 1; if (ev.slow) LP.slowT = Math.max(LP.slowT, ev.slow);
      sfx('hurt'); rig.pulse('right', 1, 150); rig.pulse('left', 1, 150);
      if (LP.hp <= 0) { LP.hp = 0; LP.alive = false; sfx('down'); announce(['Du bist gefallen …', { t: ev.src ? `besiegt von: ${ev.src}` : '', c: '#ffb0a0' }], 4); }
      break;
    case 'heal': { const b = LP.hp; LP.hp = Math.min(LP.maxHp, LP.hp + ev.a); const g = Math.round(LP.hp - b); if (g >= 1 && !ev.quiet) texts.add('+' + g, rig.headForward(1.2).setY(rig.headPos().y - 0.25), '#7dff9a', 0.13); break; }
    case 'kh': profile.kills++; break;
    case 'offer': offerSpell(ev); break;
    case 'pk':
      if (ev.k === 'muenzen') { G.coins = ev.total; sfx('coin'); texts.add('+' + ev.v + ' Münzen', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#ffc83a', 0.13, 0.9); }
      else if (ev.k === 'trank') { LP.potions = Math.min(3, LP.potions + 1); sfx('potion'); texts.add('Heiltrank', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#ff8a9a', 0.13, 0.9); }
      else if (ev.k === 'schluessel') { G.key = true; sfx('rune'); }
      else if (ev.k === 'rolle') { const sp = SPELLS[ev.s]; G.slots[ev.slot] = { id: ev.s, rarity: ev.q }; G.cds['s' + ev.slot] = 0; sfx('rune'); announce([sp.name, { t: `${RARITY[ev.q].name} · Rune: ${runeName(sp.rune)}`, c: hex(RARITY[ev.q].color) }, { t: sp.desc, c: '#d8cce8' }], 3.5); }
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
function toggleList() { if (G.state !== 'play') return; G.listOpen = !G.listOpen; listPanel.mesh.visible = G.listOpen; listT = 0; if (G.listOpen) placeFront(listPanel.mesh, 1.0, -0.05, 1, rig.headYaw() + 0.35); sfx('draw'); }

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
    if (listT <= 0) { listT = 0.2; const entries = G.equipped().map(e => e ? { ...e, cd: G.cds[e.key] || 0 } : null); listPanel.draw((g, W, H) => drawSpellList(g, W, H, { entries, potions: LP.potions, coins: G.coins, key: G.key, goal: G.key ? 'Ziel: Bring den Schlüssel zum Dungeon-Tor im Norden (Turmruine)' : 'Ziel: Hol den Schlüssel vom Ork im Lager im Nordosten (Rauchsäule)' })); }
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
function drink() { LP.potions--; held = null; healOver(40, 2); sfx('potion'); announce([{ t: 'Heiltrank getrunken', c: '#9aff9a' }], 1.6); }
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
  if (G.state !== 'play') return;
  if (down) casting.begin(); else casting.end();
};
rig.on.triggerL = (down) => { if (menu.open && down) menu.choose(); };
rig.on.list = toggleList;
rig.on.menu = () => { if (G.state !== 'play') return; if (menu.open && G.paused) { menu.hide(); G.paused = false; return; } if (menu.open) return; G.paused = true; openMenu({ title: 'Pause', lines: [{ t: 'Das Spiel ist angehalten.' }], options: [{ key: '1', label: 'Weiterspielen', c: '#9aff9a', fn: () => { G.paused = false; } }, { key: '0', label: 'Run abbrechen', fn: () => { G.paused = false; backToMenu(); } }] }); };
rig.on.key = (code, key) => {
  if (menu.open) { const o = menu.spec.options.findIndex(o => o.key === key); if (o >= 0) menu.choose(o); return; }
  if (G.state !== 'play' || rig.mode !== 'desk') return;
  if (code === 'KeyH' && LP.potions > 0 && LP.alive && LP.hp < LP.maxHp) drink();
  const n = parseInt(key, 10);
  if (n >= 1 && n <= 6 && G.canCast()) { const e = G.equipped()[n - 1]; if (e) G.cast(e, rig.tip.clone(), rig.aimDir.clone()); }
};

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
  rig.wand.visible = rig.bracer.visible = G.state !== 'menu';
  if (G.state === 'menu') {
    // Kamerafahrt über die Wiese als Hintergrund
    const a = time * 0.04; rig.dolly.rotation.set(0, a + Math.PI, 0);
    const x = Math.sin(a) * 30, z = 45 + Math.cos(a) * 26; rig.dolly.position.set(x, layout.heightAt(x, z) + 2.5, z);
    rig.dolly.updateMatrixWorld(true);
  } else {
    const frozen = G.paused || G.state === 'end';
    const speed = (rig.mode === 'vr' ? 2.9 : 4.2) * (LP.slowT > 0 ? 0.55 : 1) * (LP.alive ? 1 : 0.6);
    const sprinting = rig.update(dt, speed, 1.7, LP.stamina > 1 && LP.alive, layout, frozen);
    if (!frozen) {
      // Ausdauer und Mana
      if (sprinting) { LP.stamina = Math.max(0, LP.stamina - 20 * dt); LP.stamPause = 1.0; }
      else { LP.stamPause -= dt; if (LP.stamPause <= 0) LP.stamina = Math.min(100, LP.stamina + 12 * dt); }
      LP.manaPause -= dt; if (LP.manaPause <= 0 && LP.alive) LP.mana = Math.min(LP.maxMana, LP.mana + 4 * dt);
      LP.invuln -= dt; LP.slowT -= dt;
      for (const k in G.cds) if (G.cds[k] > 0) G.cds[k] -= dt;
      const h = rig.headPos(); me.head.x = h.x; me.head.y = h.y; me.head.z = h.z; me.alive = LP.alive; me.potions = LP.potions; me.inGame = true;
      casting.update(dt); updatePotions(dt);
      G.sim.update(dt);
      G.view.applySnapshot(G.sim.snapshot());
    }
    LP.hurt = Math.max(0, LP.hurt - dt * 1.6);
    G.view.update(dt, [me], camQuat);
    updateHud(dt);
    if (menu.open) { if (rig.mode === 'vr') menu.point(rig.tip, rig.aimDir); else { const ray = rig.mouseRay(); menu.point(ray.origin, ray.direction); } }
    birdT -= dt; if (birdT <= 0) { birdT = 5 + Math.random() * 9; sfx('bird'); }
  }
  world.update(dt, time, rig.headPos(), fx);
  if (flashT > 0) { flashT -= dt; flashLight.intensity = Math.max(0, Math.min(5, flashT * 25)); } else flashLight.intensity = 0;
  fx.update(dt); texts.update(dt); beams.update(dt);
  if (annT > 0) { annT -= dt; let dy = rig.headYaw() - annYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); annYaw += dy * Math.min(1, dt * 2.5); placeFront(announcer.mesh, 2.4, 0.25, Math.min(1, dt * 2.5), annYaw); announcer.mesh.material.opacity = Math.min(1, annT / 0.5, (annMax - annT) / 0.25 + 0.2); if (annT <= 0) announcer.mesh.visible = false; }
  const low = G.state === 'play' && LP.alive && LP.hp < 30 ? 0.35 + Math.sin(time * 5) * 0.1 : 0;
  overlayMat.uniforms.hurt.value = Math.max(LP.hurt * 0.9, low); overlayMat.uniforms.ghost.value = G.state !== 'menu' && !LP.alive ? 1 : 0;
  overlay.visible = overlayMat.uniforms.hurt.value > 0.01 || overlayMat.uniforms.ghost.value > 0;
  if (shakeT > 0) { shakeT -= dt; if (rig.mode === 'desk') camera.position.set((Math.random() - 0.5) * shakeT * 0.3, 1.6 + (Math.random() - 0.5) * shakeT * 0.3, 0); } else if (rig.mode === 'desk' && G.state !== 'menu') camera.position.set(0, 1.6, 0);
}

// ================================================================ Run starten und beenden
function startRun(mode) {
  initAudio(); setAmbient('wiese');
  G.char = CHARACTERS.find(c => c.id === profile.char) || CHARACTERS[0];
  G.slots = [null, null, null, null]; G.cds = {}; G.key = false; G.coins = 0; G.paused = false; G.listOpen = false; listPanel.mesh.visible = false; menu.hide(); held = null;
  Object.assign(LP, { hp: 100, mana: 100, stamina: 100, potions: 1, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0 }); hudSig = '';
  G.view?.clear();
  for (const c of layout.col.all) if (c.tag === 'gate') c.off = false;
  world.setGateOpen(false);
  G.view = new View({ scene, fx, texts, beams, camera, myId: () => me.id, mySlot: () => 0, shake: (a) => { shakeT = Math.max(shakeT, a); rig.pulse('right', 0.6, 120); rig.pulse('left', 0.6, 120); }, flash: (pos, color, dur) => { flashLight.position.copy(pos); flashLight.color.set(color); flashLight.intensity = 5; flashT = dur; } }, layout, world);
  G.sim = new Sim(io, layout);
  if (mode === 'vr') rig.setVR(); else { rig.setDesktop(); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0); }
  rig.teleport(layout.start.x, layout.start.z, layout.start.yaw, layout);
  me.inGame = true; G.state = 'play';
  $('menu').hidden = true; $('deskhud').hidden = mode !== 'desk';
  G.sim.start();
  profile.runs++; saveProfile();
}

function endRun(ev) {
  G.state = 'end'; casting.cancel();
  const gain = ev.win ? ev.reward + ev.coins : Math.floor(ev.coins / 2);
  profile.coins += gain; if (ev.win) profile.wins++; saveProfile();
  const mm = Math.floor(ev.time / 60), ss = String(ev.time % 60).padStart(2, '0');
  sfx(ev.win ? 'levelUp' : 'down');
  openMenu({ title: ev.win ? 'Ebene geschafft!' : 'Run gescheitert', color: ev.win ? 0xffe2a0 : 0xff8a7a,
    lines: [{ t: `Zeit ${mm}:${ss}   ·   ${ev.kills} Kreaturen besiegt` }, { t: `+${gain} Münzen (gesamt ${profile.coins})`, c: '#ffc83a' }, { t: ev.win ? 'Die Mine (Ebene 2) folgt in der nächsten Bauphase.' : 'Münzen aus Truhen bleiben dir zur Hälfte.', c: '#b8acc8' }],
    options: [{ key: '1', label: 'Zurück zum Hauptmenü', c: '#9aff9a', fn: backToMenu }] });
}

function backToMenu() {
  const s = renderer.xr.getSession(); if (s) s.end().catch(() => {});
  G.state = 'menu'; me.inGame = false; G.view?.clear(); G.view = null; G.sim = null; listPanel.mesh.visible = false; menu.hide(); announcer.mesh.visible = false; annT = 0;
  rig.setDesktop(); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
  for (const b of belt) b.g.visible = false;
  $('menu').hidden = false; $('deskhud').hidden = true; refreshMenu();
}

async function enterVR() {
  initAudio();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    await renderer.xr.setSession(session);
    session.addEventListener('end', () => { if (G.state !== 'menu') backToMenu(); });
    startRun('vr');
  } catch (err) { $('vrmsg').textContent = 'VR konnte nicht gestartet werden: ' + (err?.message || err); }
}

// ================================================================ Startmenü
function refreshMenu() {
  const box = $('chars'); box.textContent = '';
  for (const c of CHARACTERS) {
    const b = document.createElement('button'); b.className = 'char' + (profile.char === c.id ? ' sel' : ''); b.style.setProperty('--c', hex(c.robe));
    const h = document.createElement('strong'); h.textContent = `${c.name}, ${c.title}`;
    const p = document.createElement('span'); p.textContent = c.base.map(id => `${SPELLS[id].name} (${runeName(SPELLS[id].rune)})`).join(' · ');
    b.append(h, p); b.addEventListener('click', () => { profile.char = c.id; saveProfile(); refreshMenu(); }); box.append(b);
  }
  $('coins').textContent = `Münzen: ${profile.coins}   ·   Runs: ${profile.runs}   ·   geschafft: ${profile.wins}`;
}
for (const b of document.querySelectorAll('#quality button')) {
  b.classList.toggle('sel', b.dataset.q === quality);
  b.addEventListener('click', () => { try { localStorage.setItem('runenwaechter2.grafik', b.dataset.q); } catch (e) { /* egal */ } location.reload(); });
}
$('vr').addEventListener('click', enterVR);
$('desk').addEventListener('click', () => startRun('desk'));
$('pausebtn').addEventListener('click', () => rig.on.menu());
(async () => {
  let ok = false; try { ok = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { ok = false; }
  $('vr').disabled = !ok;
  $('vrmsg').textContent = ok ? 'VR-Brille erkannt.' : 'Keine VR-Brille erkannt. Öffne die Seite im Browser deiner Meta Quest – oder teste hier mit Maus und Tastatur.';
})();
try { await document.fonts?.ready; } catch (e) { /* egal */ }
refreshMenu();
$('loading').hidden = true; $('menu').hidden = false;

// Für automatische Tests
window.__g = { G, LP, me, rig, layout, renderer, profile, casting, menu, V, SPELLS, handleEvent, startRun, quality };
