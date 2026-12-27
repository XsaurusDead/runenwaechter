import { setzeKampf } from './arenen.js';
import { texture as uiTexture } from '../../sternensiegel/combat.js';
// Runenwächter 2 – Hauptmodul: Start, Spielzustand, Werte, Tränke, Anzeigen, Ereignisse.
import { wegmale } from './wegmale.js';
import './mathe.js';
import * as THREE from 'three';
import { still, setView, setSperre, knochenVorab } from './scenegraph.js';
import { sichten, ZELLEN, zeichenfolge } from './cells.js';
import { Particles, FloatingTexts, Beams } from './fx.js';
import { nurEbene } from './auslagern.js';
import { grafikFrei, grafikHoch, werteWeg, loadKit, loadCreature, instantiate, GESETZT, lib } from './assets.js';
import { KERNE } from './kerne.js';
import { LEVEL_MODS } from './levels.js';
import { mountHerzblatt, remoteBook } from './herzblatt.js';
import { Rig } from './rig.js';
import { Erfahrung, SK } from './erfahrung.js';
import { ausNetz } from './faehigkeiten.js';
import { Casting } from './casting.js';
import { Caster } from './cast.js';
import { Sim } from './sim.js';
import { View } from './view.js';
import { SPELLS, RARITY, ELEMENT, UPGRADES, CHARACTERS, spellStats, wirkung, seltenheit } from './spells.js';
import { CanvasPanel, Menu3D, drawBracer, drawAnnouncement } from './ui.js';
import { makeHubLayout, buildHub, ladeSchloss } from './schloss.js';
import { verbindeSchloss } from './schlossspiel.js';
import { macheUebung } from './uebung.js';
import { ladeMondschloss } from './mondschloss.js';
import { ladeSchlossleben } from './lebenswelt.js';
import { ladeZauberbilder } from './zauberbilder.js';
import { ladeSternenwerk, werkTakt, werkDa } from './sternenwerk.js';
import { Schiene, Ansage, Zeiger } from './anzeigen.js';
import { setzeHD, kitHD } from './hd.js';
import { makeStations } from './hubui.js';
import { makeCharm } from './wizard.js';
import { GLOW, makeTextSprite } from './fx.js';
import { Net, MAX_PLAYERS } from './net.js';
import { MageFigure, magierLeicht } from './mages.js';
import { Verlauf } from './arme.js';
import { Prunk, ladePrunk, prunkMuster } from './prunk.js';
import { ladeHaendler } from './haendler.js';
import { Anhaenger, stabLeicht } from './staebe.js';
import { Fundstueck, beuteLeicht, ladeBeute } from './beute.js';
import { haendeLeicht, buchSitz, FLASCHE } from './haende.js';
import { Leib } from './leib.js';
import { spurLeicht } from './spur.js';
import { Mitstab } from './mitstab.js';
import { profile, saveProfile, resetProfile, SLOTS, activeSlot, slotInfo, useSlot, renameSlot, deleteSlot, playerName, setPlayerName, DIFFS, LEVELS, LOOKS, addStat, maxStat, merkeSieg, collectAchievements, recordRun, startSlots, rubinDazu, upOf, merkeMythos, lootPool, currentCostume, currentWand, currentCharm, currentTrail, charUnlocked, levelUnlocked, tierLabel, tierOf, ACHIEVEMENTS } from './progress.js';
import { initAudio, sfx, setAmbient, stumm, fahrtwind } from './audio.js';
import { setMusic, unlockMusic } from './music.js';
import { makeSettings, SET } from './settings.js';
import { Dashbild, DASH } from './dash.js';
import { makeTempo, NAEHER, ENGER } from './tempo.js';
import { macheBildpacker } from './packbild.js';
import { makeHoloMap, nachVorn } from './holomap.js';
import { ladeKarte, inhaltWeg, orte } from './karteninhalt.js';
import { ladeHimmel, bilderFuer } from './himmel.js';
import { VARIANTS } from './variant.js';
import { makePost, TONE } from './post.js';
import { FOLIAGE, FROST } from './assets.js';
import { LobbyDir, fetchLobbies } from './lobbydir.js';
import { voiceStart, voiceSync, voiceStop, voiceUpdate, voiceInfo, stimme } from './voice.js';
import { RUNES } from './runes.js';
import { wuchtVorlegen } from './wucht.js';
import { Warmer } from './warm.js';
import { BERGUNG, grafik, wacheGrafik, ohnePacker } from './bergung.js';
import { ladeBosswerk } from './bosswerk.js';
import './bossbild.js';
import { FASSUNG } from './umriss.js';
import { ladeZauberwerk } from './zauberwerk.js';
import { warmRuneFX } from './rune-bridge.js';
import { runeGroups } from './rune-player.js';
import { vorholen } from './vorladen.js';
import { Reise, ladestand, geduldig, atemzug } from './reise.js';
import { wasserVorbereiten } from './wasser.js';
import { Fliegen, Mitbesen, gesperrt, flugplan } from './fliegen.js';
import { besenAn } from './besen.js';
import { backeFlugkarte } from './flugkarte.js';

const $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const hex = (c) => '#' + new THREE.Color(c).getHexString();

// ================================================================ Grundgerüst
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', multiviewStereo: !!globalThis.RW_TURBO });
wacheGrafik(renderer.domElement, () => bergeStand()); knochenVorab(renderer);
if (globalThis.RW_TURBO) { const gl = renderer.getContext(), quelle = gl.shaderSource.bind(gl);   // beide Augen in einem Durchgang: cameraPosition wäre für beide gleich, viewMatrix kennt das Auge
  gl.shaderSource = (s, q) => quelle(s, q.includes('gl_ViewID_OVR') ? q.replace('uniform vec3 cameraPosition;', '#define cameraPosition (-(viewMatrix[3].xyz * mat3(viewMatrix)))') : q); }
renderer.debug.checkShaderErrors = /^(localhost|127\.|\[::1\])/.test(location.hostname);   // Fehlerprotokolle der Shader nur beim Entwickeln abfragen: jede Abfrage wartet auf den Grafiktreiber
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
renderer.info.autoReset = false;   // gezählt wird je Bild (mit Bildeffekten sind es mehrere Zeichendurchgänge)
$('stage').appendChild(renderer.domElement);
const scene = still(new THREE.Scene()); scene.onBeforeRender = (r, s, cam) => sichten(cam, s.fog);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 700);
const drawCv = $('draw');
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); drawCv.width = innerWidth * devicePixelRatio; drawCv.height = innerHeight * devicePixelRatio; }
addEventListener('resize', resize); resize();

// ---- Laden
const setLoad = (t) => { $('loadtext').textContent = t; const p = /(\d+) %/.exec(t); if (p) $('loading').style.setProperty('--p', p[1] / 100); };   // Text und Glasröhre der Ladeanzeige
setLoad('Lade Welt und Kreaturen …');
// Grafikstufe: bestimmt Sichtweiten und Grasdichte (Standard auf der Quest: Mittel)
const QUALITY = { hoch: 1, mittel: 0.75, niedrig: 0.55 };
let quality = 'hoch';   // Quest 3 und PC starten mit voller Qualität, ältere Quest-Geräte mit „mittel“
try { quality = localStorage.getItem('runenwaechter2.grafik') || (/OculusBrowser|Quest/i.test(navigator.userAgent) && !/Quest 3/i.test(navigator.userAgent) ? 'mittel' : 'hoch'); } catch (e) { /* egal */ }
if (!(quality in QUALITY)) quality = 'hoch';
let Q = QUALITY[quality];
// light: leichtere Bausätze (z. B. Frost-Kit „Nordlicht“ in der Mobil-Fassung) auf der Quest und bei mittlerer oder niedriger Qualität
const lightKits = () => quality !== 'hoch' || /OculusBrowser|Quest/i.test(navigator.userAgent) || new URLSearchParams(location.search).has('leicht');
const packer = macheBildpacker(renderer, lightKits() && !ohnePacker()); grafik.packt = () => packer.offen > 0;   // Bilder auf der Grafikkarte in ein Viertel des Speichers packen (nur Brille)
magierLeicht(lightKits()); stabLeicht(lightKits()); beuteLeicht(lightKits()); haendeLeicht(lightKits()); spurLeicht(lightKits());
let loaded = 0; const total = 4; const tick = () => setLoad(`Lade Welt und Kreaturen … ${Math.round(++loaded / total * 100)} %`);
await Promise.all([ladeSchloss(loadKit, lightKits()).then(tick), loadKit('assets/custom.glb').then(tick), loadKit('assets/items.glb').then(tick), ladeMondschloss(loadKit, lightKits()).then(() => ladeSchlossleben(loadKit, lightKits())).then(tick), ladeZauberbilder(lightKits()), ladeHimmel(lightKits(), bilderFuer(0)), ladeHaendler(), ladeSternenwerk(lightKits()), ...['700 30px Cinzel', '500 24px "Alegreya Sans"', '700 24px "Alegreya Sans"'].map(f => document.fonts?.load(f).catch(() => null))]);   // nur, was Schloss, Stab und Beute brauchen; die Ebenen laden ihr eigenes nach
setLoad('Baue die Welt …');
await new Promise(r => setTimeout(r, 30));

// Schärfe am Bildrand wirkt sofort, die Auflösung beim nächsten Start in VR (beides im Einstellungsmenü)
const post = makePost(renderer, scene, camera);
const tempo = makeTempo((k) => { ZELLEN.naeher = NAEHER[k]; ZELLEN.enger = ENGER[k]; });   // Bildrate der Brille (auto: 72 Hz; ruckelt es trotzdem, gröbere Ferne)
const applyGraphics = () => { post.set(SET.post); renderer.toneMapping = TONE[SET.ton] ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05 * SET.hell; globalThis.RW_FLASH = SET.blitz ? 1 : 0.35; renderer.xr.setFoveation(SET.rand); tempo.setze(SET.hz); if (!renderer.xr.isPresenting) renderer.xr.setFramebufferScaleFactor(SET.aufl * (Q < 0.7 ? 0.85 : Q < 1 ? 0.95 : 1)); };
applyGraphics();
// Ebenen: Nummer -> { layout, world }. Im Speicher liegt immer nur die Welt, in der gerade gespielt wird: Sie wird beim Betreten gebaut
// (jeder Run würfelt eine neue Karte) und beim Verlassen wieder freigegeben.
const WORLDS = {}, levelLoads = {}, levelMobs = {}, levelDa = new Set();   // levelDa: Ebenen, deren Bausätze vollständig geladen sind (auslagern.js)
function dropWorlds() { holoMap?.forget(); herzblatt?.vergiss?.(); for (const a of avatars.values()) a.map?.forget(); inhaltWeg(); for (const id of Object.keys(WORLDS)) { const w = WORLDS[id].world; delete WORLDS[id]; w.dispose(); scene.remove(w.group); } }
// Jeder Run würfelt eine neue Karte. Zum Testen lässt sich der Seed festlegen: ?seed=123 (oder zur Laufzeit __g.seed = 123)
const TEST = { seed: +new URLSearchParams(location.search).get('seed') || 0, skip: +new URLSearchParams(location.search).get('skip') || 0, n: 0 };   // skip=N: nur jedes N-te Bild zeichnen (automatische Tests ohne Grafikkarte)
const newSeed = () => TEST.seed || 1 + Math.floor(Math.random() * 2147483000);
// Ab vier Punktlichtern sind es immer acht: Die Stoffe hängen an der Zahl der Lichter. So übersetzt ein Wechsel der Stimmung oder Ebene nicht jedes Mal
// rund hundert gemeinsame Stoffe neu (Gegner, Zauber, Hände). Die leeren Lichter überspringt der Shader (threefix.js)
function lichterFuellen(g) { let n = 0; g.traverse(o => { if (o.isPointLight) n++; }); for (; n > 3 && n < 8; n++) { const l = new THREE.PointLight(0, 0, 0.01); l.name = 'leer'; g.add(l); } }
function buildLevel(id, seed) {
  const cur = WORLDS[id]; if (cur && (seed == null || cur.seed === seed)) return cur;
  dropWorlds(); setzeHD(id);
  GESETZT.an = true; GESETZT.liste = []; let w; try { w = LEVEL_MODS[id].build(scene, Q, seed ?? newSeed()); } finally { GESETZT.an = false; } werteWeg(); w.seed = seed; w.layout.gesetzt = GESETZT.liste; if (!FASSUNG.pc) scene.fog?.horizont?.bauten(GESETZT.liste, KERNE); flugplan(w.layout); GESETZT.liste = []; w.world.group.visible = false; lichterFuellen(w.world.group); WORLDS[id] = w; return w;
}
// levelMobs merkt sich die Gegnerarten je Ebene (zum Vorwärmen). Schlägt das Laden fehl, darf es später erneut versucht werden.
// Der alte Bausatz (stage1.glb) kommt nur noch, wenn das hochaufgelöste Kit einer Ebene nicht geladen werden konnte: die Kits füllen sonst alle Plätze selbst
let rest = null; const KIT = { 1: 'MH', 2: 'RK', 3: 'EH', 4: 'DG', 5: 'GT' };
const loadRest = () => rest ||= loadKit('assets/stage1.glb').catch(e => { rest = null; throw e; });
// Kleinteile aus dem ersten Bausatz (Flaschen, Käfige, Holz- und Steinstoffe), die Ebene 1 noch braucht
let klein = null; const ladeKlein = () => klein ||= Promise.all(['stage1_schloss', 'hub'].map(n => loadKit(`assets/${n}.glb`))).catch(e => { klein = null; throw e; });
const loadLevel = (id) => levelLoads[id] ||= (FASSUNG.pc = !lightKits(), 0) || Promise.all([ladeKlein(), ladeBeute(), ladeKarte(id, lightKits()), ladeBosswerk(loadKit, lightKits()), ladeZauberwerk(loadKit, lightKits()), LEVEL_MODS[id].load({ loadKit, loadCreature: (k, url) => { (levelMobs[id] ||= new Set()).add(k); return loadCreature(k, url); }, light: lightKits() })]).then(() => kitHD(KIT[id]).geladen ? null : loadRest()).then(() => { levelDa.add(id); }).catch(e => { levelLoads[id] = null; throw e; });
for (const l of LEVELS) l.built = LEVEL_MODS[l.id].ready !== false;
// Zum Testen: ?nebel=30 lässt den Nebel schon nach 30 Sekunden aufziehen
const FOG_START = +new URLSearchParams(location.search).get('nebel') || 900;
const hubLayout = makeHubLayout();
const hub = buildHub(hubLayout, scene); werteWeg(); hub.group.visible = false;
const fx = new Particles(scene, 2200), texts = new FloatingTexts(scene), beams = new Beams(scene);
// zwei weitere Partikelgrößen für die Zauber: weiche Schwaden (Feuer, Nebel, Staub) und feine Funken (Schnee, Tropfen)
fx.big = new Particles(scene, 600, 0.5); fx.big.points.material.opacity = 0.55; fx.fine = new Particles(scene, 1600, 0.065);
const flashLight = new THREE.PointLight(0xffffff, 0, 14, 1.2); scene.add(flashLight);
let flashT = 0, shakeT = 0;
const rig = new Rig(renderer, scene, camera), leib = rig.leib = new Leib(scene);
const herzblatt = mountHerzblatt(rig, () => G.equipped(), SPELLS, RUNES, { leicht: lightKits(), klang: (n) => sfx(n), info: () => buchInfo(), cd: (e) => G.cds[e.key] || 0, stats: () => ({ coins: G.state === 'hub' ? profile.coins : G.coins }),
  werte: (e) => { const up = upOf(e.id), w = wirkung(e.id, up, e.rarity || 0); return { element: ELEMENT[SPELLS[e.id].el]?.name, selten: seltenheit(e.rarity || 0).name, cd: spellStats(e.id, e.rarity || 0, up).cd.toFixed(1).replace('.', ','), wirkung: w[1] && w[1] !== '0' ? `${w[0]}: ${w[1]}` : '' }; } });

// ================================================================ Profil und Spielzustand
const LP = { hp: 100, maxHp: 100, mana: 100, maxMana: 100, stamina: 100, maxStamina: 100, potions: 1, manaPotions: 0, hpPause: 0, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0, castN: 0 };
const me = { id: 'p0', slot: 0, inGame: false, alive: true, head: { x: 0, y: 1.6, z: 0 }, ziel: [0, 0, -1], potions: 1 };
const ALLEIN = [me];   // Spielerliste ohne Mitspieler (nur lesen)
const G = {
  scene, rig, fx, texts, beams, layout: hubLayout, world: hub, camera,
  state: 'menu', paused: false, char: CHARACTERS[0], slots: [null, null, null, null], cds: {}, sim: null, view: null, key: false, coins: 0, diff: DIFFS[0], level: LEVELS[0],
};
// Mehrspieler: Der Host rechnet die Welt und verteilt Ereignisse und Schnappschüsse, alle anderen zeigen sie an.
const net = new Net();
const MP = { role: 'offline', remotes: new Map(), poses: [], roster: {}, h: null, seed: 0, runId: 0, myRun: null, carry: false, casts: 0, sendT: 0, log: new Map(), rejoin: null, known: new Set(), stash: null };
const online = () => MP.role !== 'offline';
// Stand der Welt für später Beitretende: je Ding nur das letzte Ereignis (Geysire und Tropfen melden sich den ganzen Run lang)
function merke(ev) { if (ev.t !== 'obj' && ev.t !== 'boss') return; const k = ev.t + '|' + (ev.k || '') + '|' + (ev.i ?? ev.id ?? ''); MP.log.delete(k); MP.log.set(k, ev); }
const io = {
  emit: (ev) => { handleEvent(ev); if (MP.role !== 'host') return; merke(ev); for (const r of MP.remotes.values()) if (r.inGame) net.sendTo(r.peer, { t: 'ev', e: ev }); },
  sendTo: (pid, ev) => { if (pid === me.id) handleEvent(ev); else if (MP.role === 'host') { for (const r of MP.remotes.values()) if (r.id === pid) net.sendTo(r.peer, { t: 'ev', e: ev }); } },
  players: () => MP.role === 'host' ? [me, ...MP.remotes.values()] : ALLEIN,
};
// Beim Mitspieler steht statt der Simulation ein Stellvertreter: Er schickt Zauber an den Host und reicht dessen Schnappschüsse weiter.
class RemoteSim {
  constructor() { this.time = 0; this.fogStart = 900; this.bossState = 'sleep'; this.kills = 0; this.coins = 0; this.next = null; }
  push(s, fogStart) { this.next = s; this.time = s.time; this.kills = s.kills; this.coins = s.coins; this.bossState = ['sleep', 'fight', 'dead'][s.bs || 0]; this.fogStart = fogStart; erf.gleich(s.xp || 0); }
  onCast(pid, slot, msg) { net.send({ t: 'cast', m: msg }); }
  onOffer(pid, msg) { net.send({ t: 'offer', m: msg }); }
  onDrop(pid, msg) { net.send({ t: 'drop', m: msg }); }
  onStoss(pid, msg) { net.send({ t: 'stoss', m: msg }); }
  start() {} update(dt) { this.time += dt; }
  snapshot() { const s = this.next; this.next = null; return s; }
}

G.equipped = () => [
  { id: G.char.base[0], rarity: 0, key: 'b0' }, { id: G.char.base[1], rarity: 0, key: 'b1' },
  ...G.slots.map((s, i) => s ? { ...s, key: 's' + i } : null),
];
G.canCast = () => G.state === 'play' && LP.alive && !G.paused && !menu.open && !settings.open && !erf.tree.hit && !held && fadeDir <= 0 && !caster.channeling?.();
G.trail = () => currentTrail();
G.blocked = (e) => caster.blocked(e);
G.floatText = (text, color = '#ffffff') => texts.add(text, rig.tip.clone().addScaledVector(rig.aimDir, 1.0).add(V(0, 0.22, 0)), color, 0.15, 0.9);
// Zielhilfe: Punkt eines Gegners nahe der Ziellinie (nur für die Anzeige)
G.aimAssist = function (o, d, maxT) {   // this: im Übungssaal der eigene Spielstand mit eigener Anzeige
  let best = null, bs = 0.12;
  for (const v of this.view.enemies.values()) { if (v.dead || v.def.ai === 'critter') continue; const c = v.root.position.clone(); c.y += v.def.hc; const to = c.clone().sub(o), dist = to.length(); if (dist > maxT + 2) continue; const ang = Math.acos(Math.min(1, to.normalize().dot(d))); if (ang < bs) { bs = ang; best = c; } }
  return best;
};

const caster = new Caster({ G, LP, me, rig, fx });
G.cast = (entry, origin, dir) => { if (caster.cast(entry, origin, dir)) { MP.casts++; rig.wurf(); addStat('casts'); if (entry.key[0] === 's') RUN.usedSlot = true; statsDirty = true; } };
// Sauber gezeichnete Rune (Wert der Erkennung 0..1)
G.onRune = (score) => { if (score >= 0.93) { addStat('clean'); statsDirty = true; } };
// Mitschrift des laufenden Runs für die Erfolge
let RUN = { damaged: false, potions: 0, usedSlot: false, cid: {} }, statsDirty = false, fogHintAt = -99;

// ================================================================ Ereignisse aus der Simulation
// Sog und Stoß: verschieben den Spieler langsam und mit weichem Anfang und Ende (in VR angenehm), Wände halten ihn auf; ein Dash reißt ihn los
const SOG = [];
function sogen(dt) {
  if (!SOG.length) return; const h = rig.headPos(); let x = 0, z = 0;
  for (let i = SOG.length - 1; i >= 0; i--) {
    const s = SOG[i], q = (s.t += dt) - s.vor; if (q > s.d || s.L !== G.layout) { SOG.splice(i, 1); continue; } if (q < 0 || !LP.alive || LP.dash > 0) continue;
    const dx = s.x - h.x, dz = s.z - h.z, l = Math.hypot(dx, dz) || 1; if (l > s.r) continue;
    const k = Math.min(1, q / 0.35, (s.d - q) / 0.3) * (s.v > 0 ? Math.max(0, Math.min(1, (l - s.kern) / 1.2)) : 1); x += dx / l * s.v * k; z += dz / l * s.v * k;
  }
  rig.dolly.position.x += x * dt; rig.dolly.position.z += z * dt;
}
function handleEvent(ev) {
  if (ev.t === 'fx' && (ev.k === 'boom' || ev.k === 'thud') && G.world?.fauna && ev.x != null) G.world.fauna.hit(ev.x, ev.z, (ev.r || 1.5) + 0.8);   // Kulissentiere in der Nähe fallen um
  if (caster.handle(ev)) return;
  switch (ev.t) {
    case 'hurt':
      if (LP.dash > 0 && LP.alive) { if (!LP.wich) { LP.wich = 1; sfx('lock'); erf.gewichen(); rig.pulse('right', 0.5, 60); texts.add('Ausgewichen!', rig.headForward(1.3).setY(rig.headPos().y - 0.15), '#9fe8ff', 0.13, 0.8); } return; }
      if (!LP.alive || LP.invuln > 0) return;
      { const a = erf.erlitten(ev); if (a <= 0) { LP.invuln = 0.4; texts.add('Abgewehrt!', rig.headForward(1.3).setY(rig.headPos().y - 0.15), '#d9c2ff', 0.13, 0.8); G.view?.fxEvent({ k: 'boom', x: me.head.x, y: me.head.y - 0.6, z: me.head.z, r: 0.9, el: 'arkan' }); rig.pulse('left', 0.6, 90); return; }
        if (SK.welle && !ev.fog && a >= 14 && erf.kampf.welle <= 0) { erf.kampf.welle = 8; G.sim?.onStoss?.(me.id, { a: 'welle' }); } ev = { ...ev, a: Math.round(a) }; }
      LP.hpPause = Math.max(0.5, G.diff.heilPause - SK.regenP);   // nach einem Treffer setzt die Regeneration kurz aus
      LP.hp -= ev.a; LP.invuln = 0.3 + SK.luft; LP.hurt = 1; RUN.damaged = true; if (ev.fog && time - fogHintAt > 7) { fogHintAt = time; announce([{ t: 'Du stehst im Nebel!', c: '#d8e0e8' }, { t: 'Lauf zum Boss – dort ist die Luft klar', c: '#ffe2a0' }], 2.6); } if (ev.slow) LP.slowT = Math.max(LP.slowT, ev.slow * (1 - Math.min(0.8, SK.zaeh)));
      sfx('hurt'); rig.pulse('right', 1, 150); rig.pulse('left', 1, 150);
      if (LP.hp <= 0 && caster.rette()) { sfx('portal'); rig.pulse('right', 1, 300); G.view?.fxEvent({ k: 'neu', s: 'zeitumkehr', p: 'rettung', ...me.head, pid: me.id }); announce([{ t: 'Die Zeit dreht sich zurück!', c: '#ffd98a' }], 2.2); break; }
      if (LP.hp <= 0 && erf.phoenix()) { sfx('sonnenwach'); rig.pulse('right', 1, 300); announce([{ t: 'Das Phönixherz schlägt!', c: '#ffb060' }], 2.2); break; }
      if (LP.hp <= 0) { LP.hp = 0; LP.alive = false; healLeft = manaLeft = 0; held = null; sfx('down'); announce(['Du bist gefallen …', { t: ev.src ? `besiegt von: ${ev.src}` : '', c: '#ffb0a0' }, { t: online() ? 'Ein Mitspieler kann dich wiederbeleben (3 Sekunden bei dir stehen)' : '', c: '#d8cce8' }], 4); }
      break;
    case 'sog': if (!(ev.haken && LP.dash > 0)) SOG.push({ ...ev, t: 0, L: G.layout }); break;   // Treibsand, Schrei, Kettenhaken: zieht oder schiebt sanft
    case 'revive': if (!LP.alive) { LP.alive = true; LP.hp = Math.round(LP.maxHp * (ev.hp || 0.4)); LP.invuln = 1.5; sfx('heal'); announce([{ t: 'Du lebst wieder!', c: '#9aff9a' }], 2); } break;
    case 'heal': { if (!LP.alive) break; const b = LP.hp; LP.hp = Math.min(LP.maxHp, LP.hp + ev.a); const g = Math.round(LP.hp - b); if (g >= 1 && !ev.quiet) texts.add('+' + g, rig.headForward(1.2).setY(rig.headPos().y - 0.25), '#7dff9a', 0.13); break; }
    case 'xp': erf.dazu(ev); break;
    case 'kh': {
      erf.sieg(); flug.sieg(); addStat('kills'); merkeSieg(ev.k); if (ev.k === 'phoenix') merkeSieg('azgor'); if (ev.boss) addStat('bossKills'); if (ev.el) addStat('el_' + ev.el);
      if (ev.cid) { const n = RUN.cid[ev.cid] = (RUN.cid[ev.cid] || 0) + 1; maxStat('chain', n); }
      statsDirty = true; break;
    }
    case 'st':
      if (ev.k === 'chest') addStat('chests'); else if (ev.k === 'far') addStat('sniper'); else if (ev.k === 'revive') addStat('revives');
      else if (ev.k === 'nebel') RUN.fogBoss = true;          // Boss im Nebel besiegt
      else if (ev.k === 'kartograf') maxStat('kartograf', 1); // alle Sackgassen der Mine gesehen
      statsDirty = true; break;
    case 'offer': offerSpell(ev); break;
    case 'pk':
      if (ev.k === 'muenzen') { G.coins = ev.total; sfx('coin'); texts.add('+' + ev.v + ' Münzen', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#ffc83a', 0.13, 0.9); }
      else if (ev.k === 'trank') { if (ev.by && ev.by !== me.id) break; LP.potions = Math.min(3, LP.potions + 1); sfx('potion'); texts.add('Heiltrank', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#ff8a9a', 0.13, 0.9); }
      else if (ev.k === 'mana') { if (ev.by && ev.by !== me.id) break; LP.manaPotions = Math.min(3, LP.manaPotions + 1); sfx('potion'); texts.add('Manatrank', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#7ab0ff', 0.13, 0.9); }
      else if (ev.k === 'schluessel') { G.key = true; sfx('rune'); }
      else if (ev.k === 'rubin') { rubinDazu(); sfx('mythos'); announce([{ t: 'Rubin erhalten!', c: '#ff4a66' }, { t: `Du hast jetzt ${profile.rubine}. Mirko tauscht ihn im Zauberladen gegen einen göttlichen Zauber.`, c: '#ffe2c8' }], 5); }
      else if (ev.k === 'rolle') { if (menu.open && menu.spec.offerId === ev.id && ev.by !== me.id) { menu.hide(); G.sim?.onOffer(me.id, { id: ev.id, take: false }); announce([{ t: 'Ein Mitspieler hat den Zauber genommen', c: '#d8cce8' }], 2.2); }
        if (ev.by && ev.by !== me.id) break; const sp = SPELLS[ev.s]; G.slots[ev.slot] = { id: ev.s, rarity: ev.q }; G.cds['s' + ev.slot] = 0; if (ev.q >= 3) { addStat('legendFound'); statsDirty = true; } if (sp.mythisch) { addStat('mythFound'); merkeMythos(ev.s); } sfx(sp.mythisch ? 'mythos' : 'rune'); announce([sp.name, { t: `${seltenheit(ev.q).name} · Rune: ${runeName(sp.rune)}`, c: hex(seltenheit(ev.q).color) }, { t: sp.desc, c: '#d8cce8' }], 3.5); }
      break;
    case 'tp': rig.teleport(ev.x, ev.z, ev.yaw ?? null, G.layout, ev.y); break; // die Ebene setzt den Spieler um (z. B. nach einem Sturz)
    case 'hint': announce([{ t: ev.m, c: '#ffe2a0' }], 3.2); break;
    case 'ann': announce(ev.l, ev.d); break;
    case 'done': endRun(ev); break;
    case 'boss': if (ev.st !== 'phase') setMusic(ev.st === 'fight' ? 'boss' + G.level.id : 'stage' + G.level.id, { restart: ev.st === 'fight' }); G.view?.handle(ev); break; // Boss-Musik erst, wenn der Boss angreift
    default: G.view?.handle(ev);
  }
}
const runeName = (id) => RUNES[id]?.name || id;

function offerSpell(ev) {
  if (G.paused || settings.open) { G.sim.onOffer(me.id, { id: ev.id, take: false }); return; }   // im Koop bei offenem Menü: später noch einmal anbieten
  const sp = SPELLS[ev.s], R = seltenheit(ev.q), up = upOf(ev.s), st = spellStats(ev.s, ev.q, up);
  const hat = G.slots.findIndex(s => s?.id === ev.s), alt = G.slots[hat];
  // Schon im Buch und mindestens so gut: nicht fragen (die Rolle wird zu Münzen oder bleibt für die Mitspieler liegen)
  if (alt && alt.rarity >= ev.q) { G.floatText(`${sp.name} hast du schon`, '#d8cce8'); G.sim.onOffer(me.id, { id: ev.id, take: false, alt: true }); return; }
  const lines = [{ t: `${R.name} · ${wirkung(ev.s, up, ev.q).slice(1).join(' ')}`, c: hex(R.color) }, { t: `${sp.mana} Mana · lädt ${st.cd.toFixed(1).replace('.', ',')} s`, c: '#b8acc8' }, { t: sp.desc + (st.legendary ? ` · ${sp.legend}` : '') }, { t: `Rune: ${runeName(sp.rune)}`, c: '#b8acc8' }];
  const answer = (take, slot) => G.sim.onOffer(me.id, { id: ev.id, take, slot });
  const free = G.slots.findIndex(s => !s);
  const options = [];
  if (alt) options.push({ key: '1', label: `Verbessern: ${seltenheit(alt.rarity).name} → ${R.name}`, c: '#9aff9a', fn: () => answer(true, hat) });
  else if (free >= 0) options.push({ key: '1', label: 'Aufnehmen', c: '#9aff9a', fn: () => answer(true, free) });
  else G.slots.forEach((s, i) => options.push({ key: String(i + 1), label: `Ersetzt: ${SPELLS[s.id].name}`, c: hex(seltenheit(s.rarity).color), fn: () => answer(true, i) }));
  options.push({ key: '0', label: 'Liegen lassen', fn: () => answer(false) });
  openMenu({ title: sp.name, color: R.color, rune: sp.rune, runeColor: sp.color, lines, options, offerId: ev.id });
  sfx('chest');
}

// ================================================================ Anzeigen
const bracerPanel = new CanvasPanel(192, 320, 0.058);
bracerPanel.mesh.rotation.x = -Math.PI / 2; bracerPanel.mesh.position.set(0, 0.0345, 0);
const schiene = werkDa() ? new Schiene(rig.bracer) : null; if (schiene) { rig.bracerModel.visible = false; rig.bracerDesk = [[-0.27, -0.16, -0.5], [1.15, 0, -0.4]]; if (rig.mode === 'desk') rig.setDesktop(); } else rig.bracer.add(bracerPanel.mesh);   // plastisch mit Glasröhren (anzeigen.js), sonst flache Balken
const announcer = new CanvasPanel(1024, 300, 1.7, { onTop: true }); announcer.mesh.visible = false; announcer.mesh.renderOrder = 2100; scene.add(announcer.mesh); const schwingen = werkDa() ? new Ansage(announcer) : null;
const menu = new Menu3D(1.0); scene.add(menu.mesh);
let annT = 0, annMax = 1, annYaw = 0, hudSig = '', hudT = 0;
const erf = new Erfahrung({ scene, rig, camera, LP, me, announce, state: () => G.state, cds: () => G.cds, hinweis: (t, c) => G.floatText(t, c), melde: (sk) => { if (MP.role === 'client') net.send({ t: 'sk', s: sk }); } }); G.erf = erf;

function announce(lines, dur = 3) {
  announcer.draw((g, W, H) => drawAnnouncement(g, W, H, lines.filter(l => (typeof l === 'string' ? l : l.t) !== '')));
  annT = annMax = dur; announcer.mesh.visible = true; schwingen?.zeige(lines.find(l => l && l.c)?.c); annYaw = rig.headYaw(); placeFront(announcer.mesh, 2.4, 0.25, 1);
}
function placeFront(mesh, dist, dy, k, yaw = rig.headYaw()) { const h = rig.headPos(); mesh.position.lerp(V(h.x + Math.sin(yaw) * dist, h.y + dy, h.z + Math.cos(yaw) * dist), k); mesh.lookAt(h); }
// Offene Fenster gehen mit, wenn der Boden den Spieler hebt oder senkt (Sturz in den Schacht, Leiter, Treppe); das Menü kommt nach, sobald es zu weit weg ist
let folgY = 0;
function fensterFolgen(dt) {
  const y = rig.dolly.position.y, dy = y - folgY; folgY = y;
  if (dy) for (const m of [menu.open && menu.mesh, settings.open && settings.mesh]) if (m) m.position.y += dy;
  if (menu.open) { const h = rig.headPos(), q = menu.mesh.position; if (Math.hypot(q.x - h.x, q.z - h.z) > 2.3 || Math.abs(q.y - h.y) > 1.1) placeFront(menu.mesh, 1.15, -0.05, Math.min(1, dt * 8)); }
}
function openMenu(spec) { casting.cancel(); menu.show(spec); placeFront(menu.mesh, 1.15, -0.05, 1); }
function toggleTree() { if ((G.state !== 'play' && G.state !== 'hub') || menu.open || settings.open || fadeDir > 0) return; erf.oeffne(); if (erf.offen) casting.cancel(); }

// Ziel der Ebene und Zeit bis zum Nebel
function goalText() {
  const s = G.sim, goal = G.layout.goal?.({ key: G.key, boss: s?.bossState }) || '';
  if (!s || !G.layout.fog || s.bossState === 'dead') return goal;
  const left = Math.max(0, Math.round(s.fogStart - s.time));
  return `${goal}   ·   ${left > 0 ? `Nebel in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Der Nebel zieht zum Boss!'}`;
}
// Kapitel „Abenteuer“ im Zauberbuch: in der Ebene Ziel, Zeit und Orte zur aufgeklappten Landschaft, im Schloss dein Fortschritt
let buchOrte = null, buchOrteL = null;
function buchInfo() {
  const mmss = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  if (G.state !== 'play' || !G.sim || !G.layout?.heightAt) { const c = G.char, st = profile.stats; return { titel: c.name, unter: c.title, ziel: 'Am Globus in der Bibliothek wählst du Ebene und Schwierigkeit.', links: [['Münzen', profile.coins.toLocaleString('de-DE')], ['Ausflüge', st.runs || 0], ['Ebenen geschafft', st.wins || 0], ['Gegner besiegt', (st.kills || 0).toLocaleString('de-DE')], ['Zauber freigeschaltet', st.shopSpells || 0], ['Erfolge', ACHIEVEMENTS.reduce((a, q) => a + tierOf(q), 0)]], titel2: 'Ebenen', unter2: '', rechts: LEVELS.map(l => [l.name, levelUnlocked(l) ? 'offen' : 'verschlossen']) }; }
  const s = G.sim, L = G.layout, h = rig.headPos(), F = holoFog(), boss = s.bossState; if (buchOrteL !== L) { buchOrteL = L; buchOrte = orte(L); } const W = wegmale(L);
  const nah = buchOrte.map(o => [o.n, Math.max(5, Math.round(Math.hypot(o.x - h.x, o.z - h.z) / 5) * 5)]).sort((a, b) => a[1] - b[1]).slice(0, 8).map(([n, d]) => [n, d + ' m']);
  return { L: lightKits() && holoMap?.open ? null : L, x: h.x, z: h.z, yaw: rig.headYaw(), titel: G.level.name, unter: [(VARIANTS[G.level.id] || []).find(v => v.id === L.variant)?.name, G.diff.name].filter(Boolean).join(' · '), ziel: (L.goal?.({ key: G.key, boss }) || '').replace(/^Ziel: /, ''),
    links: [['Zeit', mmss(s.time)], ...(F && !F.aus ? [['Nebel', F.left > 0 ? 'in ' + mmss(F.left) : 'zieht!']] : []), ['Boss', { sleep: 'schläft', fight: 'kämpft', dead: 'besiegt' }[boss] || '–'], ['Besiegt', s.kills || 0], ['Münzen', G.coins], ...(G.key ? [['Schlüssel', 'ja']] : []), ...(W ? [[W.name, `${W.liste.length - W.offen}/${W.liste.length}`]] : [])], titel2: 'In der Nähe', unter2: '', rechts: nah };
}
// Nebel-Timer für die Holokarte: jede Ebene beginnt mit 15 Minuten (eigene Simulation je Ebene; beim Mitspieler aus dem Schnappschuss)
function holoFog() {
  const s = G.sim, F = G.layout?.fog; if (!s || !F) return null;
  return { left: s.fogStart - s.time, total: s.fogStart || 900, r: MP.role === 'client' ? (G.view?.fogR || 0) : (s.fogR || 0), x: F.x, z: F.z, aus: s.bossState === 'dead' };
}
function updateHud(dt) {
  hudT -= dt;
  if (schiene) { if (rig.bracer.visible) schiene.update(dt, time, { hp: LP.hp, maxHp: LP.maxHp, mana: LP.mana, maxMana: LP.maxMana, stamina: LP.stamina, maxStamina: LP.maxStamina, low: LP.hp < LP.maxHp * 0.3 && LP.alive }); }
  else if (hudT <= 0 && !(rig.mode === 'vr' && herzblatt.loaded)) {
    hudT = 0.08;
    const s = { hp: LP.hp, maxHp: LP.maxHp, mana: LP.mana, maxMana: LP.maxMana, stamina: LP.stamina, maxStamina: LP.maxStamina, low: LP.hp < LP.maxHp * 0.3 && LP.alive };
    const sig = `${Math.round(s.hp)}|${Math.round(s.mana)}|${Math.round(s.stamina)}|${s.low}`;
    if (sig !== hudSig) { hudSig = sig; bracerPanel.draw((g, W, H) => drawBracer(g, W, H, s)); }
  }
  // Armschiene: nur noch Ersatz, falls das Buchmodell fehlt; in VR erscheint sie wie das Buch erst auf Knopfdruck
  if (rig.mode === 'vr') { bracerK += ((leftHeld ? 1 : 0) - bracerK) * Math.min(1, dt * 14); bracerPanel.mesh.material.opacity = bracerK; }
  else { bracerK = 1; bracerPanel.mesh.material.opacity = 1; }
}

const overlayMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide, fog: false,
  uniforms: { hurt: { value: 0 }, fade: { value: 0 }, ghost: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float hurt; uniform float fade; uniform float ghost; varying vec3 vP;
    void main(){ float c = dot(normalize(vP), vec3(0.,0.,-1.)); float v = (1.0-smoothstep(0.31,0.93,c))*hurt; vec3 col = fade > v ? vec3(0.012,0.031,0.063) : mix(vec3(0.46,0.016,0.10),vec3(0.92,0.16,0.09),v); float a = max(v, fade);
      if (ghost > 0.0) { col = mix(col, vec3(0.08,0.27,0.36), ghost); a = max(a, ghost * 0.5); } gl_FragColor = vec4(col, a); }`,
});
const overlay = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), overlayMat); overlay.renderOrder = 2000; overlay.frustumCulled = false; camera.add(overlay);

// ================================================================ Heiltränke: am Gürtel, greifen, entkorken, trinken
const belt = [];
for (const type of ['trank', 'mana']) for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const flask = instantiate('Trank'), cork = instantiate('Trank_Korken');
  if (type === 'mana') flask.traverse(o => { if (o.isMesh && /Inhalt/.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set(0x3a7cff); o.material.emissive?.set(0x10224a); } });
  const alt = new THREE.Group(); alt.add(flask, cork); const neu = new Fundstueck(type === 'mana' ? 'Manatrank' : 'Heiltrank', { alt }); g.add(neu); g.visible = false; scene.add(g); belt.push({ g, cork, i, type, neu, fall: 0, voll: 1 }); }
// Modell der Flasche führen: Lage des Korkens, Füllstand, Wirbel
const HALS = 0.126, FLASCHENTEIL = new THREE.Vector3();
function flasche(b, dt) {
  const n = b.neu, K = n.knochen; if (!n.fertig) return; n.update(dt); const k = K.Korken; if (k) { k.userData.ruhe ||= k.position.clone(); k.position.copy(k.userData.ruhe).addScaledVector(FLASCHENTEIL.copy(b.cork.position), 8); k.scale.setScalar(b.zu ? 1 : 0.001); }
  if (b.voll < 0.995) { if (K.Saft) K.Saft.scale.y *= b.voll; if (K.Wirbel) K.Wirbel.scale.y *= b.voll; for (const m in K) if (m.startsWith('Blase')) K[m].scale.multiplyScalar(b.voll > 0.8 ? 1 : 0.01); }
}
let held = null; // { p, opened, corkHeld, drink }
// Leib unter dem Kopf mitführen (Schloss und Ebenen, nicht im Hauptmenü)
function bewegeLeib(dt) { const an = G.state === 'play' || G.state === 'hub'; if (an) leib.lade(); leib.update(dt, camera, rig.baseY, an && rig.wand.visible, rig.dolly.rotation.y, rig.mode === 'vr' && rig.left.active && rig.right.active ? [rig.rightPos, rig.leftPos] : null); }
function drink(type = 'trank') {
  held = null; sfx('potion'); if (SK.haut) erf.kampf.haut = 6;
  if (type === 'mana') { LP.manaPotions--; manaLeft += 60 * (1 + SK.manaTrank); announce([{ t: 'Manatrank getrunken', c: '#7ab0ff' }], 1.6); }
  else { LP.potions--; RUN.potions++; healOver(40 * (1 + SK.trank), 2); announce([{ t: 'Heiltrank getrunken', c: '#9aff9a' }], 1.6); }
}
let manaLeft = 0;
// Trank ablegen, damit ihn ein Mitspieler aufheben kann (VR: mit ausgestrecktem Arm loslassen; Browser: G Heiltrank, B Manatrank)
function dropPotion(type, from) {
  if (type === 'mana' ? LP.manaPotions <= 0 : LP.potions <= 0) return;
  if (type === 'mana') LP.manaPotions--; else LP.potions--;
  const p = from || rig.headForward(0.7), yaw = rig.headYaw();
  G.sim?.onDrop?.(me.id, { k: type, x: r2n(p.x), y: r2n(p.y ?? 1), z: r2n(p.z), a: r2n(Math.atan2(Math.cos(yaw), Math.sin(yaw))) });
  sfx('draw'); texts.add(type === 'mana' ? 'Manatrank abgelegt' : 'Heiltrank abgelegt', rig.headForward(1.2).setY(rig.headPos().y - 0.3), '#d8cce8', 0.12, 1.0);
}
let healLeft = 0, healRate = 0;
function healOver(amount, time) { healLeft += amount; healRate = healLeft / time; }
function updatePotions(dt) {
  if (manaLeft > 0) { const a = Math.min(manaLeft, 30 * dt); manaLeft -= a; LP.mana = Math.min(LP.maxMana, LP.mana + a); }
  // Grundregeneration: 1,2 Leben pro Sekunde, sobald man 5 s lang nicht getroffen wurde
  LP.hpPause -= dt; if (LP.hpPause <= 0 && LP.alive && LP.hp < LP.maxHp) LP.hp = Math.min(LP.maxHp, LP.hp + G.diff.heil * dt);
  if (SK.regen && LP.alive) LP.hp = Math.min(LP.maxHp, LP.hp + SK.regen * dt);
  if (healLeft > 0) { const a = Math.min(healLeft, healRate * dt); healLeft -= a; LP.hp = Math.min(LP.maxHp, LP.hp + a); if (Math.random() < dt * 20) fx.emit(rig.headForward(0.4).setY(rig.headPos().y - 0.5 + Math.random() * 0.5), 1, 0x7dff9a, { speed: 0.5, life: 0.8, gravity: -1 }); }
  const vr = rig.mode === 'vr', h = rig.headPos();
  belt.forEach((b, i) => {
    b.da = vr && G.state === 'play' && b.i < (b.type === 'mana' ? LP.manaPotions : LP.potions); b.g.visible = b.da && (leib.sicht || held?.p === b);
    if (!b.da || held?.p === b) return;
    const seite = b.type === 'mana' ? -1 : 1; leib.halter(seite, b.i, b.g.position).y -= 0.104;   // Heiltränke links am Gürtel, Manatränke rechts, Hals im Ring des Halters
    // hängen am Gürtel und pendeln, wenn man sich bewegt
    b.pend ||= { x: 0, z: 0, vx: 0, vz: 0, alt: b.g.position.clone() }; const pe = b.pend, ax = (b.g.position.x - pe.alt.x) / Math.max(dt, 0.004), az = (b.g.position.z - pe.alt.z) / Math.max(dt, 0.004); pe.alt.copy(b.g.position); const d1 = Math.min(dt, 0.04);
    pe.vx += (-pe.x * 70 - pe.vx * 5 - THREE.MathUtils.clamp(ax, -4, 4) * 2.4) * d1; pe.vz += (-pe.z * 70 - pe.vz * 5 - THREE.MathUtils.clamp(az, -4, 4) * 2.4) * d1; pe.x += pe.vx * d1; pe.z += pe.vz * d1;
    b.g.rotation.set(THREE.MathUtils.clamp(pe.z, -0.5, 0.5), leib.halterWinkel(seite, b.i), THREE.MathUtils.clamp(-pe.x, -0.5, 0.5), 'XYZ'); b.cork.position.set(0, 0, 0); b.cork.visible = true; b.zu = true; b.voll = 1; flasche(b, dt);
  });
  if (!held) return;
  const b = held.p;
  // Flasche sitzt in der linken Hand; der Korken folgt der rechten, sobald sie ihn greift, und fällt danach herunter
  rig.left.grip.getWorldPosition(b.g.position); rig.left.grip.getWorldQuaternion(b.g.quaternion); b.g.translateX(FLASCHE.weg); b.g.rotateX(FLASCHE.neig); b.g.translateY(-0.034);
  const neck = b.g.localToWorld(V(0, HALS, 0));
  if (held.corkHeld) {
    const local = b.g.worldToLocal(rig.rightPos.clone()); b.cork.position.copy(local).sub(V(0, HALS + 0.01, 0)); b.fallV = null;
    if (!held.opened && rig.rightPos.distanceTo(neck) > 0.09) { held.opened = true; sfx('cork'); rig.pulse('right', 0.8, 60); rig.pulse('left', 0.5, 60); fx.emit(neck, 14, 0xff8a9a, { speed: 1, life: 0.5 }); }
  } else if (held.opened) { b.fallV ??= 0.6; b.fallV -= dt * 6; b.cork.position.y += b.fallV * dt; b.cork.visible = b.zu = b.fallV > -4; }
  b.voll += ((held.drink ? Math.max(0.06, 1 - held.drink / 0.9) : 1) - b.voll) * Math.min(1, dt * 12); flasche(b, dt);
  if (held.opened) {
    const mouth = V(h.x, h.y - 0.09, h.z).addScaledVector(camera.getWorldDirection(V()), 0.06);
    const upDot = V(0, 1, 0).applyQuaternion(b.g.quaternion).y;
    if (neck.distanceTo(mouth) < 0.24 && upDot < 0.62) { held.drink = (held.drink || 0) + dt; rig.pulse('left', 0.25, 30); if (Math.random() < dt * 10) sfx('gulp'); if (held.drink > 0.9) drink(b.type); }
    else held.drink = 0;
  }
}
// Flugbesen: linker Griff (Browser: V) steigt auf und am Boden wieder ab. Liegt eine Flasche am Gürtel in Reichweite, greift die Hand die Flasche
const flug = new Fliegen({ scene, rig, leicht: lightKits(), wahl: besenAn, werte: SK, sfx, wind: fahrtwind, sag: (a, b) => announce([{ t: a, c: '#bfe6ff' }, ...(b ? [{ t: b, c: '#d8cce8' }] : [])], b ? 2.4 : 1.6), gelandet: (zeit) => { if (zeit < 3 || G.state !== 'play' || !LP.alive) return; if (SK.luftA) erf.kampf.luft = 6; if (SK.flugL) { G.sim?.onStoss?.(me.id, { a: 'landung' }); rig.pulse('right', 0.7, 160); } } });
const besenUm = () => { if (G.state !== 'play' || !LP.alive || menu.open || settings.open || erf.tree?.open || fadeDir > 0 || (G.paused && !online())) return; if (!flug.an && imNebelkampf()) { sfx('locked'); announce([{ t: 'Der Boss lässt keinen Besen steigen', c: '#bfe6ff' }], 2.2); return; } if (flug.um(G.layout)) { rig.pulse('left', 0.6, 90); addStat('fluege'); } };
const imNebelkampf = () => G.sim?.bossState === 'fight' && !!G.layout.fog && G.sim.time > G.sim.fogStart;   // der Boss jagt im Nebel über die ganze Karte: dann wird zu Fuß gekämpft
let greifL = false;
rig.on.gripL = (down) => {
  greifL = down;
  if (G.state !== 'play' || rig.mode !== 'vr') return;
  if (down && !held && LP.alive) {
    let best = null, bd = flug.an ? 0.13 : 0.16;   // eng, sonst greift man beim Auf- und Absteigen an der Hüfte zum Trank
    belt.forEach(b => { if (!b.da) return; const d = Math.hypot(b.g.position.x - rig.leftPos.x, b.g.position.y + 0.06 - rig.leftPos.y, b.g.position.z - rig.leftPos.z); if (d < bd) { bd = d; best = b; } });
    if (best) { held = { p: best, opened: false, corkHeld: false, drink: 0 }; casting.cancel(); rig.pulse('left', 0.5, 40); sfx('draw'); } else besenUm();
  } else if (!down && held) {
    // mit ausgestrecktem Arm losgelassen: Trank fällt zu Boden und gehört dem, der ihn aufhebt
    const h = rig.headPos(), l = rig.leftPos;
    if (!held.opened && Math.hypot(l.x - h.x, l.z - h.z) > 0.42) dropPotion(held.p.type, l.clone());
    held = null;
  }
};
rig.on.gripR = (down) => {
  if (down && casting.state === 'locked') { casting.cancel(); return; }
  if (!held) return;
  if (down) { const neck = held.p.g.localToWorld(V(0, HALS + 0.01, 0)); if (rig.rightPos.distanceTo(neck) < 0.2) { held.corkHeld = true; rig.pulse('right', 0.4, 30); } }
  else held.corkHeld = false;
};

// ================================================================ Eingaben
const casting = new Casting(G);
G.casting = casting;
rig.on.trigger = (down) => {
  if (down) zeiger?.tupf();
  if (settings.open) { if (down && settings.click()) rig.pulse('right', 0.4, 30); return; }
  if (menu.open) { if (down) menu.choose(); return; }
  if (down && erf.tree.klick()) return;
  if (G.state === 'hub') { if (down && fadeDir <= 0 && burg.drueck()) rig.pulse('right', 0.4, 30); else if (uebung.an) uebung.abzug(down); return; }   // im Bannkreis des Übungssaals wird gezaubert wie im Abenteuer
  if (G.state !== 'play') return;
  if (down) casting.begin(); else casting.end();
};
// Linker Abzug (Browser: Taste F): einmal drücken klappt das Statusbuch auf, noch einmal zu. leftHeld = Buch soll offen sein.
// Leben, Ausdauer, Mana und Zauber stehen nur im offenen Buch; nach jedem Ebenenwechsel ist es wieder zu
// (ohne Buchmodell blendet es die Armschiene mit den Balken ein; bracerK = Einblendung 0..1). Im Menü wählt der Abzug aus.
let leftHeld = false, bracerK = 0;
const buchUm = () => { if (settings.open || held || G.state === 'menu') return; leftHeld = !leftHeld; sfx('draw'); };   // mit einer Flasche in der Hand bleibt es, wie es ist
rig.on.triggerL = (down) => { if (!down) return; if (menu.open) { menu.choose(); return; } buchUm(); };
rig.on.rad = (v) => { if (leftHeld && !menu.open && !settings.open) herzblatt.blaettern?.(v); };
rig.on.list = toggleTree;      // Y links (Browser: Tab): Skilltree
// Springen: A rechts (Browser: Leertaste). Kostet etwas Ausdauer; in der Luft lässt sich weiter zielen und zaubern
rig.on.jump = () => {
  if ((G.state !== 'play' && G.state !== 'hub') || burg.ritt || menu.open || settings.open || fadeDir > 0 || !LP.alive || (G.paused && !online())) return;
  const kraft = 8 * (1 - Math.min(0.9, SK.sprungK)); if (G.state === 'play' && LP.stamina < kraft) { sfx('locked'); return; }
  if (!rig.jump(5 * Math.sqrt(1 + SK.sprung), SK.doppelS > 0)) return;
  if (G.state === 'play') { LP.stamina = Math.max(0, LP.stamina - kraft); LP.stamPause = Math.max(LP.stamPause, 0.6); }
  sfx('jump'); rig.pulse('left', 0.3, 40); rig.pulse('right', 0.3, 40);
};
// Dash: B rechts (Browser: C). Kurzer Satz in Laufrichtung; solange er läuft (und einen Wimpernschlag danach) zählt kein Treffer. Die Treffer kommen bei jedem Spieler selbst an, deshalb gilt das auch im Koop
const dashbild = new Dashbild(scene, fx); let dashPause = 0, dashFrei = true;
rig.on.dash = () => {
  if ((G.state !== 'play' && G.state !== 'hub') || burg.ritt || menu.open || settings.open || fadeDir > 0 || !LP.alive || (G.paused && !online())) return;
  const kraft = DASH.kraft * (1 - SK.dashK); if (dashPause > 0) return; if (G.state === 'play' && LP.stamina < kraft) { sfx('locked'); return; }
  if (!rig.dash(DASH.weg * (LP.slowT > 0 ? 0.7 : 1) * (1 + SK.dashW), DASH.dauer)) return; if (SK.dashB && G.state === 'play') G.sim?.onStoss?.(me.id, { a: 'dash' });
  dashPause = DASH.pause * (1 - SK.dashP); dashFrei = false; LP.dash = DASH.dauer + DASH.schutz + SK.dashS; LP.wich = 0; if (G.state === 'play') { LP.stamina = Math.max(0, LP.stamina - kraft); LP.stamPause = Math.max(LP.stamPause, 0.6); }
  dashbild.los({ x: rig.lauf.x, z: rig.lauf.z }, rig.wandBase || 0x9fe8ff); sfx('dash'); rig.pulse('left', 0.7, 90); rig.pulse('right', 0.7, 90);
};
// Skilltree, Erfahrungsfunken und Aufstieg
const ERFORT = [];
function updateErf(dt) {
  if (erf.offen && (menu.open || settings.open || !LP.alive && G.state === 'play')) erf.zu();
  if (erf.offen) { const vr = rig.mode === 'vr', ray = vr ? null : rig.mouseRay(), o = vr ? rig.tip : ray.origin, d = vr ? rig.aimDir : ray.direction, hit = erf.tree.zeig(o, d); if (hit) { ptrDot.visible = true; ptrDot.position.copy(hit); if (vr && hit.clone().sub(o).dot(d) > 0.02) { const v = hit.clone().sub(o), len = v.length(); ptrBeam.visible = true; ptrBeam.position.copy(o); ptrBeam.scale.set(1, len, 1); ptrBeam.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); } } }
  ERFORT.length = 0; const h = rig.headPos(); ERFORT.push({ x: h.x, y: rig.baseY, z: h.z }); if (online()) for (const a of avatars.values()) if (a.fig.root.visible) ERFORT.push(a.fig.root.position); erf.update(dt, ERFORT);
  const vorn = !!(erf.tree.da && erf.tree.G.visible); if (vorn !== baumVorn) { baumVorn = vorn; if (!holoMap.group.visible) { nachVorn(rig.wand, vorn); if (rig.handR) nachVorn(rig.handR, vorn); } }
}
let baumVorn = false;
function updateDash(dt) { LP.dash = Math.max(0, (LP.dash || 0) - dt); if (dashPause > 0 && (dashPause -= dt) <= 0 && !dashFrei) { dashFrei = true; rig.pulse('right', 0.25, 25); } dashbild.update(dt, rig.headPos(), rig.baseY); }
rig.on.land = () => { sfx('land'); rig.pulse('left', 0.5, 50); rig.pulse('right', 0.5, 50); const h = rig.headPos(); fx.emit(V(h.x, rig.baseY + 0.05, h.z), 10, 0xb8a888, { speed: 1.1, life: 0.45 }); };
// Das eine Menü: X links (Browser: Esc oder O). Reiter „Spiel“ = Pause, dazu alle Einstellungen
let settingsPaused = false, menueMusik = false;
function applySettings() { applyGraphics(); rig.opt.turn = SET.drehen; rig.opt.vib = SET.vib; rig.sens = SET.maus; rig.invY = SET.invY; }
const STATS = { fps: 0, calls: 0, tris: 0, n: 0, t: 0 };
const settings = makeSettings({
  quality: () => quality,
  setQuality: (q) => { if (!(q in QUALITY)) return; quality = q; Q = QUALITY[q]; try { localStorage.setItem('runenwaechter2.grafik', q); } catch (e) { /* egal */ } for (const b of document.querySelectorAll('#quality [data-q]')) b.classList.toggle('sel', b.dataset.q === q); applySettings(); },
  apply: applySettings, hz: () => tempo.hz, stufe: () => tempo.stufe, stats: () => STATS, vr: () => rig.mode === 'vr', where: () => G.state, online: () => online(),
  voices: () => { const v = voiceInfo(); return { mics: v.mics, mikro: v.mikro, pegel: v.pegel, mic: v.mic, list: !online() ? [] : Object.keys(MP.roster).map(Number).filter(n => n !== me.slot).map(n => ({ slot: n, name: MP.roster[n]?.name || `Spieler ${n + 1}`, on: v.on.includes(n) })) }; },
  onClose: () => { if (settingsPaused) { settingsPaused = false; G.paused = false; } if (menueMusik) { menueMusik = false; resumeMusic(); } },
  // auf „Spiel“ klingt die Pausenmusik, bei den Einstellungen wieder die der Ebene (damit man die Lautstärke hört)
  reiter: (tab) => { if (tab === 5) { if (!menueMusik) { menueMusik = true; setMusic('pause'); } } else if (menueMusik) { menueMusik = false; resumeMusic(); } },
  spiel: () => {
    const play = G.state === 'play', q = play ? buchInfo() : null, frei = { id: 'frei', label: 'Ich stecke fest', fn: befreie }, liste = { id: 'liste', label: 'Skilltree', fn: () => setTimeout(() => { if (!erf.offen) toggleTree(); }, 60) };
    const lobby = { id: 'lobby', label: 'Lobby verlassen', frage: 'Wirklich verlassen?', farbe: '#ffb0a0', fn: () => leaveLobby('Du hast die Lobby verlassen.') };
    if (!play) return { titel: 'Das Magierschloss', unter: `${G.char.name} · ${G.char.title}`, ziel: MP.role === 'client' ? 'Der Host startet am Globus das Abenteuer.' : 'Am Globus in der Bibliothek startest du ein Abenteuer.', werte: [['Münzen', profile.coins.toLocaleString('de-DE')], ['Ebenen geschafft', profile.stats.wins || 0], ['Lobby', online() ? `${1 + Object.keys(MP.roster).filter(n => +n !== me.slot).length} Spieler` : 'allein']],
      knoepfe: [{ id: 'weiter', label: 'Weiter', farbe: '#9aff9a', fn: () => {} }, frei, liste, { id: 'karte', label: 'Schlosskarte', fn: () => { if (!hub.karte.offen) toggleMap(); } }, ...(online() ? [lobby] : []), { id: 'haupt', label: 'Zum Hauptmenü', frage: 'Wirklich zum Hauptmenü?', farbe: '#ffb0a0', fn: backToMenu }] };
    return { titel: q.titel, unter: `${q.unter} · ${online() ? 'im Mehrspieler läuft das Spiel weiter' : 'das Spiel ist angehalten'}`, ziel: q.ziel, werte: q.links.slice(0, 5),
      knoepfe: [{ id: 'weiter', label: 'Weiterspielen', farbe: '#9aff9a', fn: () => {} }, frei, liste, { id: 'karte', label: 'Weltenkarte', fn: () => { if (!holoMap.open) toggleMap(); } }, ...(MP.role === 'client' ? [lobby] : [{ id: 'schloss', label: online() ? 'Alle zurück ins Schloss' : 'Zurück ins Schloss', frage: 'Ausflug wirklich abbrechen?', farbe: '#ffb0a0', fn: () => abortRun() }, ...(online() ? [lobby] : [])])] };
  },
});
settings.mesh.material.depthTest = false; scene.add(settings.mesh); applySettings();
function toggleSettings(tab = 5) {
  if (settings.open) { settings.close(); return; }
  if ((G.state !== 'play' && G.state !== 'hub') || fadeDir !== 0 || menu.open) return;
  casting.cancel(); if (holoMap.open) holoMap.hide(true);
  if (G.state === 'play' && !online()) { G.paused = true; settingsPaused = true; }   // allein hält das Spiel an, im Koop läuft es weiter
  settings.show(typeof tab === 'number' ? tab : 5); placeFront(settings.mesh, 1.3, -0.02, 1);
}
// „Ich stecke fest“: erst der nächste freie Platz; wer es kurz darauf wieder drückt und kaum weggekommen ist, landet am Anfang der Ebene
let freiT = -99, freiP = null;
function befreie() {
  const h = rig.headPos(), L = G.layout, S0 = L.start || L.spawn, nochmal = time - freiT < 40 && freiP && Math.hypot(h.x - freiP.x, h.z - freiP.z) < 6; if (!nochmal && rig.unstuck(L)) announce([{ t: 'Befreit', c: '#9aff9a' }, { t: 'Hängst du immer noch fest? Drück es gleich noch einmal, dann kommst du an den Anfang', c: '#d8cce8' }], 3);
  else if (S0) { if (G.state === 'hub') burg.betreten(); else rig.teleport(S0.x, S0.z, null, L); sfx('portal'); announce([{ t: 'Zurück am Anfang', c: '#9aff9a' }], 2); } else announce([{ t: 'Kein freier Platz in der Nähe gefunden', c: '#ffb060' }], 2.5);
  const n = rig.headPos(); freiT = nochmal ? -99 : time; freiP = { x: n.x, z: n.z };
}
// Holo-Karte der Ebene: rechter Stick drücken (Browser: K). Zeigt Gelände, Wege, Bauten, dich, Mitspieler und goldene Punkte für ungeöffnete Truhen
const holoMap = makeHoloMap(lightKits); scene.add(holoMap.group); let holoFor = null, holoVorn = false;
function toggleMap() {
  if (holoMap.open) { holoMap.hide(); sfx('draw'); return; }
  if (G.state === 'hub' && !menu.open && !settings.open && fadeDir <= 0) { burg.karte(); return; }   // im Schloss: Pergament mit beiden Stockwerken
  if (G.state !== 'play' || !G.layout || menu.open || settings.open) return;
  if (holoFor !== G.layout) { holoMap.forget(); holoFor = G.layout; }
  const d = camera.getWorldDirection(V()); d.y = 0; d.normalize();
  if (holoMap.show(G.layout, rig.headPos(), d)) sfx('rune');
}
rig.on.map = toggleMap;
rig.on.freed = () => { sfx('portal'); if (G.state === 'play') announce([{ t: 'Du warst eingeklemmt – befreit', c: '#9aff9a' }], 2); };
// Browser: Maus fangen nur im Spiel und im Schloss, solange kein Menü offen ist; beim Zeichnen steht die Kamera still
rig.canLock = () => rig.mode === 'desk' && (G.state === 'play' || G.state === 'hub') && !menu.open && !settings.open && !erf.offen;
rig.lookBlocked = () => casting.state === 'draw';
rig.on.unlocked = () => { if ((G.state === 'play' || G.state === 'hub') && !menu.open && !settings.open && !erf.offen) rig.on.menu(); };   // Esc gibt die Maus frei -> Pause
rig.on.quick = () => { if (uebung.an) { uebung.taste(0); return; } if (!G.canCast() || casting.state !== 'idle') return; const e = G.equipped()[0]; if (e && !G.blocked(e)) G.cast(e, rig.tip.clone(), rig.aimDir.clone()); else if (e) sfx('locked'); };
rig.on.menu = () => { if (erf.offen) erf.zu(); if (!menu.open) toggleSettings(); };   // Schriftrollen und Truhen schließt man über ihre eigenen Knöpfe
rig.on.key = (code, key) => {
  if (code === 'KeyF' && !menu.open && rig.mode === 'desk') { buchUm(); return; }
  if (code === 'KeyK' && !menu.open) { toggleMap(); return; }
  if (code === 'KeyO' && !menu.open) { toggleSettings(); return; }
  if (code === 'KeyC' && !menu.open && rig.mode === 'desk') { rig.on.dash(); return; }
  if (menu.open) { const o = menu.spec.options.findIndex(o => o.key === key); if (o >= 0) menu.choose(o); return; }
  if (uebung.an && rig.mode === 'desk' && /^[123]$/.test(key)) { uebung.taste(+key - 1); return; }
  if (G.state !== 'play' || rig.mode !== 'desk') return;
  if (code === 'KeyH' && LP.potions > 0 && LP.alive && LP.hp < LP.maxHp) drink();
  if (code === 'KeyM' && LP.manaPotions > 0 && LP.alive && LP.mana < LP.maxMana) drink('mana');
  if (code === 'KeyV') { besenUm(); return; }
  if (code === 'KeyG' && LP.alive) dropPotion('trank');
  if (code === 'KeyB' && LP.alive) dropPotion('mana');
  const n = parseInt(key, 10);
  if (n >= 1 && n <= 6 && G.canCast()) { const e = G.equipped()[n - 1]; if (e) G.cast(e, rig.tip.clone(), rig.aimDir.clone()); }
};

// ================================================================ Welten, Ausrüstung, Schloss
const warmer = new Warmer(renderer, scene, camera), reise = new Reise(rig, lightKits()); let loadTok = 0;
// Gegnereffekte der anderen Ebenen (die eigenen Zauber gehören nie dazu)
const fremdeFx = (id) => { const s = new Set(); for (const l of LEVELS) if (l.id !== id) for (const f of LEVEL_MODS[l.id].fx || []) s.add(f); for (const f of LEVEL_MODS[id]?.fx || []) s.delete(f); return s; };
function setWorld(name) {
  const cur = name === 'hub' ? { layout: hubLayout, world: hub } : buildLevel(name); leftHeld = false; herzblatt.zu?.();
  if (G.worldName === 'hub' && name !== 'hub') { burg.verlassen(); uebung.weg(); } hub.group.visible = name === 'hub';
  for (const [id, w] of Object.entries(WORLDS)) w.world.group.visible = String(id) === String(name);
  scene.fog = cur.world.fog; scene.background = cur.world.background; G.layout = cur.layout; G.world = cur.world; G.worldName = name; setSperre(cur.world.sperre);
  if (/^[145]$/.test(name) && !cur.world.geordnet) { cur.world.geordnet = true; zeichenfolge(cur.world.group); }   // Frostlevel und Mine liegen mit der Reihenfolge von three schon am besten (gemessen)
  if (name === 'hub') { dropWorlds(); loadTok++; reise.ende(); }   // ein noch laufendes Betreten einer Ebene ist damit abgebrochen
  grafikFrei(scene, runeGroups(fremdeFx(name)), name === 'hub' ? null : hub.group);
  if (name === 'hub') grafikHoch(hub.group, renderer);
}
// Magier, Kostüm, Stab, Anhänger und Startzauber aus dem Profil anwenden
function applyEquip() {
  if (!CHARACTERS.some(c => c.id === profile.char) || !charUnlocked(profile.char)) profile.char = CHARACTERS[0].id;
  G.char = CHARACTERS.find(c => c.id === profile.char);
  const w = currentWand(), ch = currentCharm();
  const figur = () => ch ? new Anhaenger(ch, { alt: makeCharm(ch) }) : null;
  rig.setWand(w.model, w.glow, figur, w.kit, ch?.id);
  hub.setWand(w.model, figur, w.glow, w.kit, currentTrail().id, ch?.id);
  const kleid = currentCostume(G.char.id); rig.kleid(kleid.color, kleid.accent);
  sendLook();
  if (G.state !== 'play' && G.state !== 'end') G.slots = [...startSlots(), null, null];

}
const stations = makeStations(hub, { sfx, startRun: (li, di) => startRun(li, di), onEquip: () => { applyEquip(); statsDirty = true; } });
// Zeiger auf die Tafeln
const ptrBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 5, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x7afff1, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ptrBeam.visible = false; scene.add(ptrBeam);
const zeiger = werkDa() ? new Zeiger() : null, ptrDot = zeiger ? zeiger.mesh : new THREE.Sprite(new THREE.SpriteMaterial({ map: uiTexture('pointer'), color: 0x7afff1, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, fog: false })); if (!zeiger) ptrDot.scale.setScalar(0.047); ptrDot.visible = false; ptrDot.renderOrder = 2300; scene.add(ptrDot);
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

// ================================================================ Mehrspieler
const r2n = (v) => Math.round(v * 100) / 100;
const myPhase = () => G.state === 'play' || G.state === 'end' ? 1 : G.state === 'hub' ? 0 : -1;
// Eigene Lage: [Platz, Kopf x y z, Blickwinkel, Stabhand x y z, lebt, Phase, Ebene, Zauberzähler, Tränke, Run, Sprung, Manatränke, Neigung, linke Hand x y z, VR, …]
const r3n = (v) => Math.round(v * 1000) / 1000, DAUMEN = V(), ZIELR = V(), OBEN = V(), HQ = new THREE.Quaternion();
// Stabhand für die Mitspieler: in VR die echte Hand; im Browser dort, wo die Rune gerade entsteht (die Maus zeichnet vor der Brust)
function stabhand(h, yaw) {
  if (rig.mode === 'vr') return rig.rightPos; const mx = THREE.MathUtils.clamp(rig.mouse.x / innerWidth * 2 - 1, -1, 1), my = THREE.MathUtils.clamp(1 - rig.mouse.y / innerHeight * 2, -1, 1), a = 0.13 + 0.40 * mx, v = 0.47, s = Math.sin(yaw), c = Math.cos(yaw);
  if (!casting.stufe) { const S = rig.schwung, q = -0.24 - S.r.x * 2, w = 0.36 - S.r.z * 2.4; return V(h.x + c * q + s * w, h.y - 0.44 + S.r.y * 2.4, h.z - s * q + c * w); }   // Ruhe: Stab halbhoch vor der Hüfte, schwingt beim Laufen mit
  return V(h.x - c * a + s * v, h.y - 0.20 + 0.38 * my, h.z + s * a + c * v);
}
function myPose() {
  const h = rig.headPos(), yaw = rig.headYaw(), vr = rig.mode === 'vr', r = stabhand(h, yaw); camera.getWorldDirection(ZIELR); const neig = Math.asin(THREE.MathUtils.clamp(ZIELR.y, -1, 1)); rig.wand.getWorldQuaternion(HQ); OBEN.set(0, 1, 0).applyQuaternion(HQ); if (vr) ZIELR.copy(rig.aimDir); else if (!casting.stufe) ZIELR.y += 0.55, ZIELR.normalize();
  const links = vr && rig.left.active && rig.left.grip; if (links) DAUMEN.set(0, 0, -1).applyQuaternion(rig.left.grip.getWorldQuaternion(HQ)); else DAUMEN.set(0, 1, 0);
  return [me.slot, r3n(h.x), r3n(h.y), r3n(h.z), r3n(yaw), r3n(r.x), r3n(r.y), r3n(r.z), LP.alive ? 1 : 0, myPhase(), G.level?.id || 0, MP.casts, LP.potions, MP.role === 'host' ? MP.runId : MP.myRun, r2n(rig.jumpY), LP.manaPotions, r2n(neig), ...(vr ? [r3n(rig.leftPos.x), r3n(rig.leftPos.y), r3n(rig.leftPos.z), 1] : [0, 0, 0, 0]),
    ...poseExtra(), Math.round(performance.now()) % 1e8, r2n(ZIELR.x), r2n(ZIELR.y), r2n(ZIELR.z), r2n(DAUMEN.x), r2n(DAUMEN.y), r2n(DAUMEN.z), r2n(OBEN.x), r2n(OBEN.y), r2n(OBEN.z), casting.stufe, casting.locked ? SPELLS[casting.locked.entry.id].color : 0];
}
// Ab Stelle 21: Bits (1 = Statusbuch offen, 2 = Holokarte offen, 4 = Stabhand gilt, 8 = linke Hand gilt, 16 = zeichnet gerade, 32 = Dash), Leben, max. Leben, Mana, max. Mana, Ausdauer und bei offenem
// Buch die Zauberplätze (Kennungen mit Komma), damit die Mitspieler das Buch mit echten Werten sehen;
// danach die Uhr des Absenders (für runde Bewegungen, siehe Verlauf), Richtung des Stabs und des linken Daumens, Oberseite des Stabs,
// Zustand des Zauberns (0 Ruhe, 1 Zeichnen, 2 eingerastet) und Farbe des eingerasteten Zaubers
function poseExtra() { const book = rig.mode === 'vr' && herzblatt.loaded && leftHeld && !held && G.state !== 'menu', vr = rig.mode === 'vr', malt = casting.stufe > 0, bits = (book ? 1 : 0) | (holoMap.open ? 2 : 0) | ((vr ? rig.right.active : true) ? 4 : 0) | (vr && rig.left.active ? 8 : 0) | (malt ? 16 : 0) | (LP.dash > 0 ? 32 : 0) | (flug.an ? 64 : 0);
  return [bits, Math.round(LP.hp), Math.round(LP.maxHp), Math.round(LP.mana), Math.round(LP.maxMana), Math.round(LP.stamina / LP.maxStamina * 100), book ? G.equipped().map(e => e?.id || '').join(',') : 0]; }
const myLook = () => ({ file: currentCostume(G.char.id).file, name: playerName() || G.char.name, stab: currentWand().id, anh: currentCharm()?.id || '', spur: currentTrail().id, besen: Object.values(besenAn()) });
function sendLook() { if (MP.role === 'client') net.send({ t: 'hello', look: myLook(), f: window.FASSUNG, sp: lootPool() }); else if (MP.role === 'host') { MP.roster[0] = myLook(); net.broadcast({ t: 'roster', r: MP.roster }); } }
const lobbyDir = new LobbyDir();
// Fenster „Mehrspieler“: Knöpfe und Kurzstatus auf der Startseite passend zum Zustand
function mpUi() { const on = online(); $('mphostpub').disabled = $('mphost').disabled = $('mpjoin').disabled = on; $('mpleave').hidden = !on; $('mpgo').hidden = !on;
  if (MP.rejoin) { $('mpstate').textContent = 'Verbindung unterbrochen – verbinde neu …'; return; }
  $('mpstate').textContent = MP.role === 'host' ? `${MP.pub ? 'Öffentliche' : 'Private'} Lobby ${net.code} · ${1 + MP.remotes.size} von ${MAX_PLAYERS}` : MP.role === 'client' ? `Verbunden mit Lobby ${net.code}` : 'Öffentliche Lobbys · privater Code'; }
const lobbyMsg = (m, bad) => { const el = $('mpmsg'); el.textContent = m; el.style.color = bad ? '#ff9a7a' : ''; mpUi(); };
async function refreshLobbies() {
  const box = $('mplist'); box.textContent = 'Suche öffentliche Lobbys …';
  const list = (await fetchLobbies()).filter(l => !(MP.role === 'host' && l.code === net.code));
  box.textContent = ''; if (!list.length) { box.textContent = 'Gerade ist keine öffentliche Lobby offen. Erstelle unten selbst eine.'; return; }
  for (const l of list) { const row = document.createElement('div'); row.className = 'lob'; const b = document.createElement('b'); b.textContent = l.name; const sp = document.createElement('span'); sp.className = 'sp'; sp.textContent = `${l.n} von ${l.max} Spielern${l.wo ? ' · ' + l.wo : ''}`;
    const j = document.createElement('button'); j.className = 'quiet'; j.textContent = l.n >= l.max ? 'voll' : 'Beitreten'; j.disabled = l.n >= l.max || online(); j.addEventListener('click', () => joinLobby(l.code)); row.append(b, sp, j); box.append(row); }
}
function lobbyStatus() { if (MP.role === 'host') lobbyMsg(`${MP.pub ? 'Öffentliche Lobby' : 'Private Lobby'} · Code: ${net.code} · Spieler: ${1 + MP.remotes.size} von ${MAX_PLAYERS}. ${MP.pub ? 'Andere finden sie in der Liste.' : 'Gib den Code weiter.'} Starte dann mit VR oder Browser.`); }
const NIEMAND = []; let mitspieler = NIEMAND;   // Köpfe der anderen Magier in diesem Bild (Anzeige der Gegner, Speerfallen der Welt)
function otherPlayers() { const list = MP.role === 'host' ? [...MP.remotes.values()].map(r => r.pose).filter(Boolean) : MP.poses.filter(p => p[0] !== me.slot); return list.map(p => ({ id: 'p' + p[0], head: { x: p[1], y: p[2], z: p[3] } })); }

async function hostLobby(pub) {
  pub = pub === true; if (online()) return; lobbyMsg('Erstelle Lobby …');
  try { await net.host(); } catch (e) { lobbyMsg('Lobby konnte nicht erstellt werden: ' + (e?.message || e), true); return; }
  MP.role = 'host'; MP.pub = pub; MP.remotes.clear(); MP.roster = { 0: myLook() }; me.slot = 0; me.id = 'p0'; lobbyStatus();
  if (pub) lobbyDir.publish(net.peer, () => ({ code: net.code, name: 'Lobby von ' + (myLook().name || 'Magier'), n: 1 + MP.remotes.size, wo: G.state === 'play' || G.state === 'end' ? (G.level?.name || 'unterwegs') : G.state === 'hub' ? 'im Schloss' : 'wartet auf Mitspieler' })); voiceStart(net.peer); sendVoicePeers(); $('mphost').disabled = $('mpjoin').disabled = true;
}
// Abgerissene Verbindung (WLAN, Brille kurz abgesetzt): eine Weile von selbst neu verbinden. Der Mitspieler bleibt so lange in seiner Welt
// und spielt danach im selben Run weiter; der Host erkennt ihn an seiner Kennung und gibt ihm seinen Platz zurück.
const CID = BERGUNG?.cid || Math.random().toString(36).slice(2) + Date.now().toString(36);
async function hostLost() {
  if (MP.role !== 'client' || MP.rejoin) return;
  const code = net.code, tok = MP.rejoin = {}, ende = performance.now() + 50000;
  MP.poses = []; MP.h = null; voiceStop(); net.close(); mpUi(); if (G.state !== 'menu') announce([{ t: 'Verbindung unterbrochen', c: '#ffe2a0' }, { t: 'verbinde neu …', c: '#d8cce8' }], 50);
  while (performance.now() < ende) {
    try { await net.join(code, CID); } catch (e) { if (MP.rejoin !== tok) return; net.close(); await new Promise(r => setTimeout(r, 1500)); if (MP.rejoin !== tok) return; continue; }
    if (MP.rejoin !== tok) return;
    MP.rejoin = null; MP.lastRx = performance.now(); voiceStart(net.peer); lobbyMsg(`Wieder verbunden mit Lobby ${code}.`); if (G.state !== 'menu') announce([{ t: 'Wieder verbunden', c: '#9aff9a' }], 2); sendLook(); return;
  }
  if (MP.rejoin === tok) leaveLobby('Die Verbindung zum Host ist abgerissen.');
}
async function joinLobby(given) {
  if (online()) return; const code = (typeof given === 'string' ? given : $('mpcode').value).trim().toUpperCase(); if (code.length < 5) { lobbyMsg('Bitte den 5-stelligen Code eingeben.', true); return; }
  lobbyMsg('Verbinde …');
  try { await net.join(code, CID); } catch (e) { net.close(); lobbyMsg(String(e?.message || e), true); return; }
  MP.role = 'client'; MP.poses = []; MP.h = null; MP.lastRx = performance.now(); voiceStart(net.peer); lobbyMsg(`Verbunden mit Lobby ${code}. Starte jetzt mit VR oder Browser – du landest dort, wo der Host gerade ist.`); $('mphost').disabled = $('mpjoin').disabled = true;
  sendLook();
}
function leaveLobby(msg) {
  voiceStop(); lobbyDir.stop(); MP.pub = false; MP.rejoin = null; MP.stash = null; MP.known.clear();
  const was = MP.role; if (was === 'host') net.broadcast({ t: 'bye' }); net.close(was === 'host' ? 300 : 0); MP.role = 'offline'; MP.remotes.clear(); MP.poses = []; MP.h = null; MP.roster = {}; MP.myRun = null; me.slot = 0; me.id = 'p0';
  $('mphost').disabled = $('mpjoin').disabled = false; lobbyMsg(msg || '');
  if (was === 'client' && (G.state === 'play' || G.state === 'end')) transition(() => enterHub());
  if (msg && G.state !== 'menu') announce([{ t: msg, c: '#ffe2a0' }], 4);
}
net.on('connect', (peer, meta) => {
  const cid = String(meta?.cid || ''), alt = cid && [...MP.remotes.values()].find(r => r.cid === cid); if (alt) { net.kick(alt.peer); dropRemote(alt.peer, true); }   // seine alte Verbindung war noch nicht als abgerissen erkannt
  if (MP.remotes.size >= MAX_PLAYERS - 1) { net.sendTo(peer, { t: 'full' }); setTimeout(() => net.kick(peer), 300); return; }
  const belegt = (s) => [...MP.remotes.values()].some(r => r.slot === s); let slot = alt && !belegt(alt.slot) ? alt.slot : 1; while (belegt(slot)) slot++;
  const wieder = cid && MP.known.has(cid); if (cid) MP.known.add(cid);
  MP.remotes.set(peer, { peer, slot, cid, lastRx: performance.now(), id: 'p' + slot, inGame: false, alive: true, head: { x: 0, y: 1.6, z: 0 }, potions: 1, pose: null });
  net.sendTo(peer, { t: 'welcome', slot, f: window.FASSUNG }); net.sendTo(peer, { t: 'roster', r: MP.roster }); net.sendTo(peer, burg.stand()); lobbyStatus();
  if (G.state !== 'menu') announce([{ t: wieder ? 'Ein Mitspieler ist wieder da' : 'Ein Mitspieler ist beigetreten', c: '#9aff9a' }], 2.5);
});
// Sprachchat: der Host verteilt, wer unter welcher Kennung erreichbar ist; danach rufen sich alle gegenseitig an
function sendVoicePeers() { if (MP.role !== 'host' || !net.peer) return; const p = { 0: net.peer.id }; for (const r of MP.remotes.values()) p[r.slot] = r.peer; net.broadcast({ t: 'vp', p }); voiceSync(p, 0); }
function dropRemote(peer, still) { const r = MP.remotes.get(peer); if (!r) return; MP.remotes.delete(peer); if (G.sim?.offer) delete G.sim.offer[r.id]; delete MP.roster[r.slot]; net.broadcast({ t: 'roster', r: MP.roster }); sendVoicePeers(); lobbyStatus(); if (still !== true && G.state !== 'menu') announce([{ t: 'Ein Mitspieler hat die Lobby verlassen', c: '#ffe2a0' }], 2.5); }
net.on('disconnect', (peer) => dropRemote(peer));
net.on('hostlost', hostLost); net.on('anlauf', (n) => { if (MP.role === 'offline') lobbyMsg(`Verbinde … (${n}. Anlauf)`); });
addEventListener('pagehide', () => { if (MP.role === 'host') net.broadcast({ t: 'bye' }); });   // Seite geschlossen: Mitspieler müssen nicht auf ein Wiederverbinden warten
// Die Karten entstehen bei jedem selbst: Haben zwei Spieler verschiedene Fassungen des Spiels (Seite vor einem Update geöffnet), passen sie nicht zusammen
function andereFassung(name) { const t = name ? `${name} spielt mit einer anderen Fassung` : 'Der Host spielt mit einer anderen Fassung'; lobbyMsg(`${t}. Ladet beide die Seite neu, sonst passen eure Karten nicht zusammen.`, true); if (G.state !== 'menu') announce([{ t, c: '#ff9a7a' }, { t: 'Ladet beide die Seite neu', c: '#d8cce8' }], 7); }
net.on('message', (peer, msg) => {
  if (!msg || typeof msg !== 'object') return;
  if (MP.role === 'host') {
    const r = MP.remotes.get(peer); if (!r) return; r.lastRx = performance.now();
    if (msg.t === 'pose' && Array.isArray(msg.p)) {
      const p = msg.p; for (let i = 1; i < 8; i++) if (!Number.isFinite(p[i])) return;   // Kopf oder Hand ohne Ort: die letzte gute Haltung gilt weiter
      p[0] = r.slot; r.pose = p; r.head.x = p[1]; r.head.y = p[2]; r.head.z = p[3]; r.yaw = p[4]; r.ziel = p[20] ? [+p[29] || 0, +p[30] || 0, +p[31] || 0] : [Math.sin(p[4]) * Math.cos(+p[16] || 0), Math.sin(+p[16] || 0), Math.cos(p[4]) * Math.cos(+p[16] || 0)]; r.alive = !!p[8];
      const frisch = performance.now() < (r.trankT || 0);   // eben erst einen Trank aufgehoben: die Meldung davor kennt ihn noch nicht, sonst hebt er mit vollem Gürtel noch einen auf
      r.potions = Math.max(p[12] || 0, frisch ? r.potions || 0 : 0); r.manaPotions = Math.max(p[15] || 0, frisch ? r.manaPotions || 0 : 0); r.jy = +p[14] || 0; r.flug = !!((p[21] | 0) & 64);
      const inGame = (G.state === 'play' || G.state === 'end') && p[9] === 1 && p[13] === MP.runId;
      if (inGame && !r.inGame) { const l = [...MP.log.values()]; for (let i = 0; i < l.length; i += 60) net.sendTo(peer, { t: 'evs', l: l.slice(i, i + 60) }); } // Stand der Welt nachreichen (offene Truhen, Tor, Portal)
      r.inGame = inGame;
    } else if (msg.t === 'sk') { r.sk = ausNetz(msg.s);
    } else if (msg.t === 'stoss' && r.inGame && G.sim?.onStoss && msg.m) { G.sim.onStoss(r.id, { a: ['dash', 'landung'].includes(msg.m.a) ? msg.m.a : 'welle' });
    } else if (msg.t === 'drop' && r.inGame && G.sim?.onDrop && msg.m) { G.sim.onDrop(r.id, msg.m);
    } else if (msg.t === 'cast' && r.inGame && G.sim?.onCast && msg.m) { try { G.sim.onCast(r.id, r.slot, msg.m); } catch (e) { console.error(e); } }
    else if (msg.t === 'hub' && (msg.k === 'ding' || msg.k === 'schach' || msg.k === 'uebung')) { net.broadcast({ t: 'hub', k: msg.k, d: msg.d }, peer); burg.empfange(msg); }
    else if (msg.t === 'offer' && G.sim?.onOffer && msg.m) G.sim.onOffer(r.id, msg.m);
    else if (msg.t === 'hello' && msg.look) { r.sp = Object.fromEntries(Object.entries(msg.sp || {}).filter(([id]) => Object.hasOwn(SPELLS, id)).map(([id, n]) => [id, Math.max(0, Math.min(UPGRADES[0].max, n | 0))])); MP.roster[r.slot] = { file: String(msg.look.file || ''), name: String(msg.look.name || '').slice(0, 20), stab: String(msg.look.stab || '').slice(0, 20), anh: String(msg.look.anh || '').slice(0, 20), spur: String(msg.look.spur || '').slice(0, 20), besen: [0, 1].map(i => Math.max(0, Math.min(99, msg.look.besen?.[i] | 0))) }; net.broadcast({ t: 'roster', r: MP.roster }); sendVoicePeers(); if (msg.f !== window.FASSUNG && r.f !== msg.f) andereFassung(MP.roster[r.slot].name); r.f = msg.f; }
  } else if (MP.role === 'client') {
    MP.lastRx = performance.now();
    if (msg.t === 'welcome') { me.slot = msg.slot; me.id = 'p' + msg.slot; sendLook(); if (msg.f !== window.FASSUNG) andereFassung(); }
    else if (msg.t === 'vp' && msg.p && typeof msg.p === 'object') voiceSync(msg.p, me.slot);
    else if (msg.t === 'full') leaveLobby('Die Lobby ist voll (4 Spieler).');
    else if (msg.t === 'hub') burg.empfange(msg);
    else if (msg.t === 'bye') leaveLobby('Der Host hat die Lobby geschlossen.');
    else if (msg.t === 'roster') MP.roster = msg.r || {};
    else if (msg.t === 'ps' && Array.isArray(msg.pl)) MP.poses = msg.pl;
    else if (msg.t === 'snap') { MP.snapT = MP.lastRx; if (Number.isFinite(msg.u)) { const d = msg.u - Date.now(); MP.uhr = MP.uhr == null || Math.abs(d - MP.uhr) > 400 ? d : MP.uhr + (d - MP.uhr) * (d > MP.uhr ? 0.3 : 0.01); if (G.layout) G.layout.uhr = MP.uhr; } if (MP.hostWeg) { MP.hostWeg = false; if (G.state === 'play') announce([{ t: 'Es geht weiter', c: '#9aff9a' }], 2); } MP.poses = msg.pl || []; MP.h = msg.h; if (msg.s && G.sim instanceof RemoteSim && (G.state === 'play' || G.state === 'end')) G.sim.push(msg.s, msg.h[6]); }
    else if (msg.t === 'evs' && Array.isArray(msg.l) && (G.state === 'play' || G.state === 'end') && G.view) { stumm(true); try { for (const e of msg.l) handleEvent(e); } finally { stumm(false); } }
    else if (msg.t === 'ev' && msg.e && (G.state === 'play' || G.state === 'end') && G.view) handleEvent(msg.e);
  }
});

// Lebenszeichen: läuft auch, wenn gerade nichts gezeichnet wird. Wer zu lange schweigt (Browser geschlossen, Netz weg), fliegt aus der Lobby.
// War dieses Gerät selbst kurz eingefroren (Ebene laden, Shader übersetzen), liegen die Nachrichten der anderen noch unverarbeitet
// in der Warteschlange: dann beginnen die Fristen neu, statt jemanden zu Unrecht aus der Lobby zu werfen.
let hbLast = performance.now();
setInterval(() => {
  const now = performance.now(), stalled = now - hbLast > 6000; hbLast = now;
  if (stalled) { MP.lastRx = MP.snapT = now; for (const r of MP.remotes.values()) r.lastRx = now; }
  if (MP.role === 'client') { net.send({ t: 'ping' }); if (now - (MP.lastRx || now) > 22000) hostLost();
    // Lebenszeichen kommen, aber keine Bilder: beim Host liegt das Spiel im Hintergrund
    else if (G.state === 'play' && MP.h && !stalled && !MP.hostWeg && !MP.rejoin && now - MP.lastRx < 5000 && now - MP.snapT > 5000) { MP.hostWeg = true; announce([{ t: 'Der Host ist gerade abwesend', c: '#ffe2a0' }, { t: 'Die Gegner stehen still, bis es weitergeht.', c: '#d8cce8' }], 4); } }
  else if (MP.role === 'host') { net.broadcast({ t: 'ping' }); for (const r of [...MP.remotes.values()]) if (now - r.lastRx > 25000) { net.kick(r.peer); dropRemote(r.peer); } }
}, 2000);

// Figuren der Mitspieler
const avatars = new Map(), AUGE = V();
// Bodenhöhe unter (x, z), gesehen von Augenhöhe y aus
const bodenBei = (x, z, y) => G.layout.floorNear ? G.layout.floorNear(x, z, y) : G.layout.groundAt ? G.layout.groundAt(x, z, y - 1.4) : G.layout.heightAt(x, z);
// Eigener Prunk-Skin in der Ich-Sicht: Bodenkreis, Laufspur und ein paar Teilchen auf Kniehöhe (abschaltbar: Einstellungen, Effekte)
let pracht = null; const PO = V(), prachtBoden = (x, z) => bodenBei(x, z, PO.y + 1.6);
function updatePracht(dt) {
  const key = SET.aura && G.layout && (G.state === 'hub' || G.state === 'play' || G.state === 'end') ? currentCostume(G.char.id).prunk : null;
  if (pracht && pracht.key !== key) { pracht.dispose(); pracht = null; } if (!key) return;
  if (!pracht) { pracht = new Prunk(key, { selbst: true, mass: 1.0 }); scene.add(pracht.root); pracht.auftritt(); }
  const h = rig.headPos(); PO.set(h.x, rig.baseY, h.z); pracht.root.position.copy(PO); pracht.root.updateMatrixWorld(true); pracht.update(dt, { boden: prachtBoden, amBoden: rig.jumpY < 0.05, lebt: LP.alive || G.state !== 'play' });
}
const ANKER = new THREE.Vector3();
function updateAvatars(dt) {
  const list = !online() ? [] : MP.role === 'host' ? [...MP.remotes.values()].map(r => r.pose).filter(Boolean) : MP.poses.filter(p => p[0] !== me.slot);
  const seen = new Set(), ph = myPhase();
  for (const p of list) {
    const slot = p[0], alive = p[8], phase = p[9], lv = p[10], casts = p[11], vr = p[20], [bits = 0, php, pmhp, pmana, pmmana, pstam, pspells, uhr] = p.slice(21); seen.add(slot);
    let a = avatars.get(slot);
    if (!a) {
      a = { fig: new MageFigure(0.9), orb: new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xb48cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })), verlauf: new Verlauf(21, [3]), stab: new Mitstab(scene, lightKits()), roh: null, x: p[1], z: p[3], yaw: p[4], dreh: 0, v: 0, casts, label: null, name: '' };
      a.fig.echt = true; a.fig.root.rotation.order = 'YXZ'; a.augen = p[2]; a.fig.stab = a.stab; a.fig.boden = (bx, bz) => bodenBei(bx, bz, a.augen); a.orb.scale.setScalar(0.001); scene.add(a.fig.root, a.orb); avatars.set(slot, a);
    }
    const look = MP.roster[slot];
    if (look?.file) a.fig.set(look.file); if (look && look !== a.look) { a.look = look; a.stab.setze(look, makeCharm); }
    if (look?.name && look.name !== a.name) { a.name = look.name; if (a.label) a.fig.root.remove(a.label); a.label = makeTextSprite([look.name], { width: 360, font: 52, color: '#ffe2a0' }, 0.22); a.label.position.y = 2.45; a.fig.root.add(a.label); }
    const show = ph >= 0 && phase === ph && (ph === 0 || lv === G.level.id);
    a.fig.root.visible = a.orb.visible = show; if (!show) { a.besen?.update(dt, time, false, null, a, false); a.verlauf.leere(); a.stab.leere(); a.roh = null; if (a.book) a.book.root.visible = false; mateMap(a, dt, false); a.x = p[1]; a.z = p[3]; continue; }
    // Neue Lage aus dem Netz in den Verlauf legen; ungültige Hände bleiben, wo sie waren (die Figur nimmt sie dann weich herunter)
    if (p !== a.roh) { a.roh = p; const jetzt = performance.now(), alt = a.verlauf.L[a.verlauf.L.length - 1]?.W, W = [p[1], p[2], p[3], p[4], p[16] || 0, p[5], p[6], p[7], p[17], p[18], p[19], p[29] ?? 0, p[30] ?? 0, p[31] ?? 1, p[32] ?? 0, p[33] ?? 1, p[34] ?? 0, +p[14] || 0, p[35] ?? 0, p[36] ?? 1, p[37] ?? 0]; a.stab.dazu(uhr ?? jetzt, p[38] | 0, p[39] | 0, casts);
      if (!(bits & 4) && uhr != null) for (let i = 0; i < 3; i++) W[5 + i] = alt ? alt[5 + i] + W[i] - alt[i] : W[i]; if (!(bits & 8) && uhr != null) for (let i = 0; i < 3; i++) W[8 + i] = alt ? alt[8 + i] + W[i] - alt[i] : W[i]; a.verlauf.dazu(uhr ?? jetzt, jetzt, W); }
    const [x, y, z, yaw, pitch, rx, ry, rz, lx, ly, lz, zx, zy, zz, dx, dy, dz, jy, ox, oy, oz] = a.verlauf.lies(performance.now(), dt); dt = Math.max(dt, 1e-3);
    // Tempo und Laufrichtung (Teleports zählen nicht)
    const gx = x - a.x, gz = z - a.z, weg = Math.hypot(gx, gz), sprung = weg > 1.5; a.x = x; a.z = z; a.vx = (a.vx || 0) + ((sprung ? 0 : gx / dt) - (a.vx || 0)) * Math.min(1, dt * 9); a.vz = (a.vz || 0) + ((sprung ? 0 : gz / dt) - (a.vz || 0)) * Math.min(1, dt * 9); a.v = Math.hypot(a.vx, a.vz); a.lauf = a.v > (a.lauf ? 0.25 : 0.55);
    // Der Körper folgt dem Kopf erst, wenn der weit zur Seite schaut oder man läuft, und dreht sich beim Seitwärtslaufen etwas in die Laufrichtung
    const kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w)); let seit = 0, zurueck = false; if (a.lauf) { seit = kurz(Math.atan2(a.vx, a.vz) - yaw); zurueck = Math.abs(seit) > 1.75; if (zurueck) seit = kurz(seit + Math.PI); seit = THREE.MathUtils.clamp(seit * 0.5, -0.6, 0.6); }
    const dw = kurz(yaw + seit - a.yaw); if (sprung) { a.yaw = yaw; a.dreh = 0; } if (Math.abs(dw) > 0.75 || a.lauf) a.turning = true; else if (Math.abs(dw) < 0.06) a.turning = false;
    a.dreh += ((a.turning ? dw * 6.5 : 0) - a.dreh) * Math.min(1, dt * 10); if (!sprung) a.yaw += a.dreh * dt;
    if (dashbild.mit(slot, !!(bits & 32) && !!alive, dt, x, y, z, 0x9fe8ff) && Math.hypot(x - rig.dolly.position.x, z - rig.dolly.position.z) < 18) sfx('dash');
    // Gefallen: Der Körper bleibt liegen, wo er fiel (mit dem Rest seines Schwungs). Wer weitergeht, während er auf Hilfe wartet, ist als Seelenlicht zu sehen
    if (alive) a.fall = null; else { const F = a.fall ||= { x: a.x, z: a.z, y, yaw: a.yaw, vx: a.vx || 0, vz: a.vz || 0 }, b = Math.exp(-dt * 4), q = { x: F.x + F.vx * 0.6 * dt, z: F.z + F.vz * 0.6 * dt }; if (Math.hypot(F.vx, F.vz) > 0.05) { G.layout?.col?.resolve(q, 0.35); F.x = q.x; F.z = q.z; } F.vx *= b; F.vz *= b; a.yaw = F.yaw; a.dreh = 0; }
    a.augen = y; const kx = a.fall?.x ?? a.x, kz = a.fall?.z ?? a.z; const erde = bodenBei(kx, kz, a.fall?.y ?? y), flug = ph === 0 ? y - erde - 1.62 : 0, luft = flug * THREE.MathUtils.smoothstep(flug, 0.35, 0.9); a.fig.root.position.set(kx, erde + luft, kz); a.fig.root.rotation.set(a.fig.tot(!alive) || alive ? 0 : -1.45, a.yaw, 0);   // Runenmagier fallen selbst um
    // Auf dem Besen: Figur sitzt, legt sich mit ihm in die Kurve und bleibt mit den Augen dort, wo der Mitspieler sie hat
    const reitet = alive && ph !== 0 && !!(bits & 64), R = a.besen ||= new Mitbesen(scene); R.update(dt, time, reitet, look?.besen, { x: kx, y, z: kz, yaw: a.yaw, v: a.v }, show);
    a.reitK = R.k; if (R.k > 0) { const k = THREE.MathUtils.smoothstep(R.k, 0, 1), g = a.fig.root, zr = -R.kurve * 0.30 * k, xr = THREE.MathUtils.clamp(R.vy / 6, -1, 1) * -0.22 * k; g.position.y += (y - 1.62 - g.position.y) * k; ANKER.set(0, 0.60, 0); g.position.y += 0.60; g.rotation.set(xr, a.yaw, zr); g.position.sub(ANKER.applyEuler(g.rotation)); }
    if (a.stab.schalte(a.verlauf.jetzt, yaw)) { if (!vr) a.fig.wirf(); else a.fig.prunk?.stoss(a.fig.spitze()); a.blitz = 1; } a.blitz = Math.max(0, (a.blitz || 0) - dt * 2.5);
    a.fig.tempo = THREE.MathUtils.clamp(a.v / 2.7, 0.55, 1.9) * (zurueck ? -1 : 1); a.fig.update(dt, a.lauf && luft < 0.3 && !reitet); a.fig.air(alive && !reitet ? jy || 0 : 0, dt); if (luft > 0.3 && !reitet && a.fig.model) a.fig.model.rotation.x = 0.26;
    // Kopf und Arme zeigen die echte Haltung des Mitspielers: Hände gegenüber den Augen, in den Raum der Figur gedreht
    const buch = !!vr && !!alive && !!(bits & 1), malt = a.stab.st ? 1 : 0, s = Math.sin(a.yaw), c = Math.cos(a.yaw), raum = (o, px, py, pz) => o.set(px * c - pz * s, py, px * s + pz * c);
    if (alive) a.fig.limbs(dt, { yawRel: THREE.MathUtils.clamp(kurz(yaw - a.yaw), -1.3, 1.3), pitch, r: bits & 4 ? raum(a.hr ||= V(), rx - x, ry - y, rz - z) : null, l: bits & 8 ? raum(a.hl ||= V(), lx - x, ly - y, lz - z) : null, ziel: raum(a.hz ||= V(), zx, zy, zz), daumen: raum(a.hd ||= V(), dx, dy, dz), zeichnet: malt, haelt: buch, frei: a.stab.fertig, beuge: 0.26 * (a.reitK || 0) }); if (a.reitK > 0) a.fig.reite(a.reitK, Math.min(1, a.v / 11), time);
    a.stab.update(dt, time, a.fig.arme, alive ? (a.ho ||= V()).set(ox, oy, oz).normalize() : null, a.fig.root.position, Math.hypot(a.x - camera.matrixWorld.elements[12], a.z - camera.matrixWorld.elements[14]));
    // Schein an der Stabspitze: glimmt beim Zeichnen auf und blitzt beim Zaubern
    a.glut = (a.glut || 0) + (malt - (a.glut || 0)) * Math.min(1, dt * 8); const gl = a.glut * 0.13 + a.blitz * 0.35; const spitze = alive && gl > 0.02 && a.fig.model ? a.fig.spitze() : null; a.orb.visible = !!spitze; if (spitze) a.orb.position.copy(spitze); a.orb.scale.setScalar(Math.max(0.001, gl)); a.orb.material.color.setHex(a.fall ? 0x9fe8ff : 0xb48cff);
    if (a.fall && Math.hypot(x - kx, z - kz) > 0.9) { a.orb.visible = true; a.orb.position.set(x, y - 0.35 + Math.sin(time * 2.2 + slot) * 0.06, z); a.orb.scale.setScalar(0.42 + Math.sin(time * 3.1 + slot) * 0.05); }
    if (vr && alive && a.fig.arme?.gut) a.l = a.fig.arme.griff(1, a.l || V()); else a.l = vr ? (a.l || V()).set(lx, ly, lz) : null;
    mateBook(a, dt, buch, { hp: php ?? 100, maxHp: pmhp || 100, mana: pmana ?? 100, maxMana: pmmana || 100, stamina: pstam ?? 100 }, pspells, a.yaw);
    mateMap(a, dt, G.state === 'play' && (bits & 2), slot, y, yaw, list);
    if (a.fig.blick) a.fig.blick.laut = alive && show ? stimme(slot) : 0;   // Lippen bewegen sich zur Stimme
    a.fig.schau(dt, Math.hypot(a.x - camera.matrixWorld.elements[12], a.z - camera.matrixWorld.elements[14]) < 9 ? AUGE.setFromMatrixPosition(camera.matrixWorld) : null, true);   // schaut dich an, wenn du in der Nähe bist
  }
  for (const [slot, a] of avatars) if (!seen.has(slot)) { a.fig.dispose(); a.stab.dispose(); a.besen?.dispose(); scene.remove(a.orb); if (a.book) scene.remove(a.book.root); if (a.map) scene.remove(a.map.group); dashbild.weg(slot); avatars.delete(slot); }
}
// Statusbuch eines Mitspielers: an seiner linken Hand, die Seiten zu ihm gedreht; klappt mit derselben Animation auf und zu
function mateBook(a, dt, open, stats, spells, yaw) {
  if (!a.book) { if (!open) return; a.book = remoteBook(lightKits()); if (!a.book) return; scene.add(a.book.root); }
  const b = a.book; if (!open && !b.progress) { b.root.visible = false; return; }
  if (!a.l) { b.root.visible = false; return; }
  b.root.visible = true; b.update(dt, open, stats);
  if (open && typeof spells === 'string' && spells !== a.bookSpells) { a.bookSpells = spells; b.setSpells(spells.split(',').map(id => id ? { id } : null), SPELLS, RUNES); }
  const k = THREE.MathUtils.smoothstep(b.progress, 0.12, 0.91), fx = Math.sin(yaw), fz = Math.cos(yaw);
  b.root.position.set(a.l.x + fx * 0.03, a.l.y + 0.06 + 0.03 * k, a.l.z + fz * 0.03); b.root.rotation.set(-0.95, yaw + Math.PI, 0, 'YXZ'); b.root.scale.setScalar(0.9 + 0.35 * k);
}
// Holokarte eines Mitspielers: schwebt vor ihm wie die eigene (gleiche Karte, da alle dieselbe Ebene spielen)
function mateMap(a, dt, open, slot, y, yaw, list) {
  if (!open) { if (a.map?.group.visible) a.map.hide(); if (a.map?.group.visible && G.layout && G.view) a.map.update(dt, time, mapSelf(a, y, yaw), [], [], null); return; }
  if (!G.layout || !G.view) return;
  if (!a.map) { a.map = makeHoloMap(lightKits); scene.add(a.map.group); }
  if (a.mapFor !== G.layout) { a.map.forget(); a.mapFor = G.layout; }
  if (!a.map.open) a.map.show(G.layout, V(a.x, y, a.z), V(Math.sin(yaw), 0, Math.cos(yaw)));
  const h = rig.headPos(), others = [{ x: h.x, z: h.z }, ...list.filter(p => p[0] !== slot && p[8]).map(p => ({ x: p[1], z: p[3] }))];
  a.map.update(dt, time, mapSelf(a, y, yaw), others, Object.values(G.view.chests || {}).map(c => ({ x: c.g.position.x, z: c.g.position.z, opened: c.opened })), holoFog());
}
const mapSelf = (a, y, yaw) => ({ x: a.x, y, z: a.z, yaw, fx: Math.sin(yaw), fz: Math.cos(yaw) });

function mpUpdate(dt) {
  updateAvatars(dt); burg.nach(); updatePracht(dt);
  if (!online()) return;
  if (G.view?.wieder && (G.state === 'play' || G.state === 'end')) {   // Gefallene: Runenkreis, Seele und Lichtfäden beim Wiederbeleben (wiederkehr.js)
    const h = rig.headPos(), leute = [{ id: me.slot, x: h.x, y: h.y, z: h.z, lebt: LP.alive, selbst: true }];
    for (const [slot, a] of avatars) if (a.fig.root.visible) leute.push({ id: slot, x: a.x, y: a.augen, z: a.z, lebt: !a.fall, kx: a.fall?.x, kz: a.fall?.z, kw: a.fall?.yaw });
    G.view.wieder.update(dt, leute);
  }
  MP.sendT -= dt; MP.weltT = (MP.weltT || 0) - dt;
  if (MP.sendT <= 0) {
    MP.sendT = Math.max(0, MP.sendT + 1 / 30);   // gleichmäßiger Takt: der Rest des Bildes zählt mit
    if (MP.role === 'client') net.sendLive({ t: 'pose', p: myPose() });
    else if (MP.remotes.size) {   // Haltungen 30-mal je Sekunde (schnelle Handbewegungen), der Stand der Welt 15-mal
      const pl = [myPose(), ...[...MP.remotes.values()].map(r => r.pose).filter(Boolean)];
      if (MP.weltT > 0.012) for (const r of MP.remotes.values()) net.sendLiveTo(r.peer, { t: 'ps', pl });
      else { MP.weltT = Math.max(0, MP.weltT + 1 / 15); const h = [myPhase(), G.level?.id || 1, Math.max(0, DIFFS.indexOf(G.diff)), MP.runId, MP.carry ? 1 : 0, G.state === 'end' ? 1 : 0, FOG_START, MP.seed];
      const snap = G.sim && (G.state === 'play' || G.state === 'end') ? G.sim.snapshot() : null;
      for (const r of MP.remotes.values()) net.sendLiveTo(r.peer, { t: 'snap', u: Date.now(), pl, h, s: r.inGame ? snap : null }); }
    }
  }
  // Host: Wiederbeleben – ein lebender Mitspieler steht 3 Sekunden beim Gefallenen
  if (MP.role === 'host' && G.state === 'play' && G.sim) {
    const ps = io.players().filter(p => p.inGame);
    for (const p of ps) {
      if (p.alive) { p.revT = 0; p.liegt = null; continue; }
      const F = p.liegt ||= { x: p.head.x, z: p.head.z }, helper = ps.find(q => q !== p && q.alive && Math.min(Math.hypot(q.head.x - p.head.x, q.head.z - p.head.z), Math.hypot(q.head.x - F.x, q.head.z - F.z)) < 2.4);   // beim Körper oder bei der Seele
      if (!helper) { p.revT = 0; continue; }
      if (!p.revT) { io.sendTo(p.id, { t: 'hint', m: 'Ein Mitspieler belebt dich wieder …' }); io.sendTo(helper.id, { t: 'hint', m: 'Bleib 3 Sekunden hier, um wiederzubeleben' }); }
      p.revT = (p.revT || 0) + dt;
      if (p.revT > 3) { p.revT = 0; p.alive = true; io.sendTo(p.id, { t: 'revive', hp: 0.4 + (helper.sk?.hilfeHp || 0) }); io.sendTo(helper.id, { t: 'st', k: 'revive' }); }
    }
  }
  // Mitspieler: dem Host folgen (Schloss oder Ebene). Gleicht sich laufend ab, damit niemand zurückbleibt.
  if (MP.role === 'client' && MP.h && fadeDir <= 0 && (G.state === 'hub' || G.state === 'play' || G.state === 'end')) {
    const [ph, lv, di, run, carry] = MP.h;
    if (ph === 1 && MP.myRun !== run) { const lvl = LEVELS.find(l => l.id === lv), keep = !!carry && G.state !== 'hub'; MP.myRun = run; const seed = MP.h[7]; if (lvl) transition(() => beginLevel(lvl, DIFFS[di] || DIFFS[0], keep, seed)); }
    else if (ph === 0 && G.state !== 'hub') transition(() => enterHub());
  }
}

// ================================================================ Schloss: Zeiger, Abzug, Karte, Spiegel, geteilte Dinge
const burg = verbindeSchloss(hub, { layout: hubLayout, G, rig, camera, renderer, scene, sfx, me, MP, net, online, playerName, avatars, stations, startRun: (li, di) => startRun(li, di), applyEquip, announce, transition, erfolge: () => { statsDirty = true; }, myPose: () => myPose(), myLook: () => myLook() });
const HINWEIS = { hub: 'Im Schloss: WASD laufen · Maus umsehen · Klick benutzen · K Schlosskarte · F Zauberbuch · Tab Skilltree · C Dash · Esc Menü', uebung: 'Im Bannkreis: links halten und Rune zeichnen, loslassen zaubert · Rechts oder 1–3: Zauber ohne Rune · Kreis verlassen beendet das Üben' };
const uebung = hub.uebung = macheUebung({ hub, layout: hubLayout, G, rig, camera, scene, fx, texts, beams, me, stations, casting, burg, announce, leicht: lightKits(), wurf: () => rig.wurf(), erfolge: () => { statsDirty = true; }, andere: () => online() ? otherPlayers() : [], frei: () => G.state === 'hub' && !menu.open && !settings.open && fadeDir <= 0 && !(G.paused && !online()),
  shake: (a) => { shakeT = Math.max(shakeT, a * 0.5); rig.pulse('right', 0.5, 90); }, flash: (pos, color, dur) => { flashLight.position.copy(pos); flashLight.color.set(color); flashLight.intensity = 5; flashT = dur; }, hinweis: (an) => { if (G.state === 'hub') $('deskhint').textContent = an ? HINWEIS.uebung : HINWEIS.hub; }, vorwaermen: (more, mit) => warmer.run({ abseits: true, more, mit, ohne: fremdeFx('hub') }) });

// ================================================================ Hauptschleife
const clock = new THREE.Clock();
let time = 0, birdT = 4;
// Ein Fehler in einem Bild darf das Spiel nicht einfrieren: Ohne diesen Schutz hält three.js die Schleife für immer an, und in der Brille steht das Bild
let pannen = 0; const panne = (wo, e) => { if (pannen++ < 25) console.error(wo, e); };
let lockHint = false;   // Browser: Hinweis „Klicken, um mit der Maus zu steuern“
renderer.setAnimationLoop(() => {
  if (grafik.weg) return;   // das Gerät hat die Grafik weggenommen, gleich lädt die Seite neu (bergung.js)
  const raw = clock.getDelta(), dt = Math.min(0.05, raw); time += dt; tempo.bild(raw, !warmer.job && fadeDir === 0 && (G.state === 'play' || G.state === 'hub'));
  STATS.n++; STATS.t += raw; if (STATS.t >= 0.5) { STATS.fps = Math.round(STATS.n / STATS.t); STATS.n = 0; STATS.t = 0; STATS.calls = renderer.info.render.calls; STATS.tris = renderer.info.render.triangles; }
  if (packer.offen) packer.bild(warmer.job || fadeDir !== 0 || G.state === 'menu' ? 3e5 : 12e3);   // hinter der Schwarzblende in einem Zug, im Spiel in kleinen Happen
  try { update(dt); } catch (e) { panne('Spielablauf', e); }
  if (online()) { const inWorld = G.state === 'hub' || G.state === 'play' || G.state === 'end', h = inWorld ? rig.headPos() : null, ph = myPhase(), list = MP.role === 'host' ? [...MP.remotes.values()].map(r => r.pose).filter(Boolean) : MP.poses.filter(p => p[0] !== me.slot);
    voiceUpdate(h ? { x: h.x, z: h.z, yaw: rig.headYaw() } : null, list.filter(p => p[9] !== -1).map(p => ({ slot: p[0], x: p[1], z: p[3], near: p[9] === ph && (ph !== 1 || p[10] === (G.level?.id || 0)) }))); }
  { const cl = rig.mode === 'desk' && !rig.noLock && rig.canLock(); if (cl !== lockHint) { lockHint = cl; document.body.classList.toggle('canlock', cl); } }
  if (globalThis.RW_TURBO && renderer.xr.isPresenting) warmer.ziel = renderer.getRenderTarget();
  if (warmer.job) { renderer.info.reset(); if (!renderer.xr.isPresenting) renderer.setRenderTarget(null); warmer.frame(() => renderer.render(scene, camera)); }
  else if (!TEST.skip || TEST.n++ % TEST.skip === 0) { renderer.info.reset(); if (post.active) { const w = G.state === 'play' || G.state === 'end' ? G.world : null; post.render(dt, time, SET.sonne ? w?.sunDir || null : null, w?.sunOccluders); } else renderer.render(scene, camera); }
});

// Systemmenü der Brille offen, Brille abgesetzt oder anderer Browser-Tab: allein hält das Spiel von selbst an. Gemerkt statt sofort,
// weil im Hintergrund oft gar keine Bilder kommen und während einer Schwarzblende kein Menü aufgehen darf.
let warWeg = false; const istWeg = () => { const s = renderer.xr.getSession(); return document.hidden && !s || !!s && s.visibilityState !== 'visible'; };
const pruefeWeg = () => { if (istWeg()) warWeg = true; else if (G.state !== 'menu') initAudio(); };
document.addEventListener('visibilitychange', pruefeWeg);
function pauseWennWeg() {
  if (!warWeg || fadeDir !== 0 || warmer.job) return;
  if (G.state === 'play' && !online() && LP.alive && !G.paused && !menu.open && !settings.open) rig.on.menu();
  if (!istWeg()) warWeg = false;
}
function update(dt) {
  pauseWennWeg();
  const camQuat = camera.getWorldQuaternion(new THREE.Quaternion()); setView(rig.headPos(), camQuat);
  rig.wand.visible = G.state !== 'menu'; rig.bracer.visible = G.state !== 'menu' && !(G.state === 'hub' && rig.mode === 'desk') && (rig.mode !== 'vr' || bracerK > 0.03);
  if ((rig.mode === 'vr' && !rig.left.active) || menu.open || settings.open || G.state === 'menu') leftHeld = false;
  const bookVR = herzblatt.tick(dt, leftHeld, LP, G.state !== 'menu' && !held, menu.open || settings.open);
  if (bookVR) rig.bracer.visible = false;
  else if (rig.mode === 'vr') rig.bracer.scale.setScalar(schiene ? Math.max(0.02, bracerK * (1 + 0.22 * Math.sin(bracerK * Math.PI))) : 0.35 + 0.65 * bracerK);
  ptrBeam.visible = ptrDot.visible = false;
  if (G.state === 'menu') {
    FOLIAGE.value = 0; FROST.value = 0;
    // Hintergrund des Hauptmenüs: langsame Kamerafahrt durch das Schloss rund um den Weltenkompass
    const a = time * 0.04, rr = 6.7 + Math.sin(time * 0.13) * 0.4; rig.dolly.rotation.set(0, a + 0.4, 0);   // etwas nach links gedreht: der Kompass steht rechts neben den Knöpfen
    rig.dolly.position.set(Math.sin(a) * rr, 1.0 + Math.sin(time * 0.09) * 0.25, Math.cos(a) * rr); camera.rotation.x = 0.02 + Math.sin(time * 0.07) * 0.04;
    rig.dolly.updateMatrixWorld(true);
  } else if (G.state === 'hub') {
    burg.schritt(dt, rig.mode === 'vr' ? 2.9 : 4.2, (G.paused && !online()) || fadeDir > 0); fensterFolgen(dt); bewegeLeib(dt);
    FOLIAGE.value = 0; FROST.value = 0;   // Herbstlaub nur in der Herbst-Wiese, Schnee nur in der Eisebene
    for (const [k, m] of [['hp', 'maxHp'], ['mana', 'maxMana'], ['stamina', 'maxStamina']]) LP[k] = Math.min(LP[m], LP[k] + 40 * dt);
    const o = rig.mode === 'vr' ? rig.tip : rig.mouseRay().origin, d = rig.mode === 'vr' ? rig.aimDir : rig.mouseRay().direction;
    if (menu.open) menu.point(o, d);
    else if (!settings.open) {
      const hit = burg.zeige(o, casting.state === 'idle' ? d : V(0, 1, 0));   // beim Zeichnen und Zielen im Übungssaal zeigt der Stab auf nichts
      if (hit) { ptrDot.visible = true; ptrDot.position.copy(hit); if (rig.mode === 'vr') { const v = hit.clone().sub(o), len = v.length(); ptrBeam.visible = true; ptrBeam.position.copy(o); ptrBeam.scale.set(1, len, 1); ptrBeam.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); } }
    }
    uebung.update(dt, time, camQuat); stations.update();
    updateHud(dt);
  } else {
    const frozen = (G.paused && !online()) || G.state === 'end' || fadeDir > 0, simOn = !(G.paused && !online()) && fadeDir <= 0;
    const speed = (rig.mode === 'vr' ? 2.9 : 4.2) * (LP.slowT > 0 ? 0.55 : 1) * (LP.alive ? 1 : 0.6) * (1 + SK.lauf);
    if (!frozen) sogen(dt); const sprinting = erf.sprint = rig.update(dt, speed, 1.7 * (1 + SK.sprintV), LP.stamina > 1 && LP.alive, G.layout, frozen); fensterFolgen(dt); bewegeLeib(dt);
    if (simOn && G.sim) {
      // Ausdauer und Mana
      if (sprinting) { LP.stamina = Math.max(0, LP.stamina - 20 * (1 - SK.sprintK) * dt); LP.stamPause = 1.0; }
      else { LP.stamPause -= dt; if (LP.stamPause <= 0) LP.stamina = Math.min(LP.maxStamina, LP.stamina + 12 * (1 + SK.ausR) * dt); }
      LP.manaPause -= dt; if (LP.manaPause <= 0 && LP.alive) LP.mana = Math.min(LP.maxMana, LP.mana + G.diff.mana * (1 + SK.manaR + (LP.mana < LP.maxMana * 0.25 ? SK.reserve : 0)) * dt);
      LP.invuln -= dt; LP.slowT -= dt;
      caster.update(dt);
      const h = rig.headPos(); me.head.x = h.x; me.head.y = h.y; me.head.z = h.z; me.yaw = rig.headYaw(); { const z = rig.mode === 'vr' ? rig.aimDir : camera.getWorldDirection(ZIELR); me.ziel[0] = z.x; me.ziel[1] = z.y; me.ziel[2] = z.z; } me.alive = LP.alive; me.potions = LP.potions; me.manaPotions = LP.manaPotions; me.jy = flug.an ? Math.max(rig.jumpY, 0.5) : rig.jumpY; me.flug = flug.an; me.inGame = G.state === 'play';
      if (G.state === 'play') { casting.update(dt); updatePotions(dt); flug.takt(dt, G.layout); }
      G.sim.update(dt);
      if (G.sim) { const snap = G.sim.snapshot(); if (snap) G.view.applySnapshot(snap); }
    }
    LP.hurt = Math.max(0, LP.hurt - dt * 1.6);
    mitspieler = online() ? otherPlayers() : NIEMAND; if (G.view) G.view.update(dt, [me, ...mitspieler], camQuat);
    updateHud(dt);
    if (menu.open) { if (rig.mode === 'vr') menu.point(rig.tip, rig.aimDir); else { const ray = rig.mouseRay(); menu.point(ray.origin, ray.direction); } }
    birdT -= dt; if (birdT <= 0) { birdT = 5 + Math.random() * 9; sfx('bird'); }
  }
  if (flug.an && (G.state !== 'play' || !LP.alive || gesperrt(G.layout, rig.headPos().x, rig.headPos().z) && flug.hoehe(G.layout) < 1.1 || imNebelkampf())) flug.ab(G.state === 'play' ? G.layout : null); flug.zeig(dt, time, G.layout);
  updateDash(dt); updateErf(dt);
  // Stab, Anhänger und Leuchtspur (nach dem Umsetzen der Hände, damit nichts nachzieht)
  rig.belebe(dt, time, casting.stufe, casting.farbe); rig.belebeHaende(dt, casting.stufe, casting.farbe, held ? 'Flasche' : bookVR ? 'Buch' : greifL ? 'Faust' : 'Ruhe', bookVR && !held && herzblatt.buch ? buchSitz(herzblatt.buch.root) : null); leib.arme(rig.handR, rig.handL); casting.spur.update(dt, time, rig.tip, rig.aimDir);
  if (holoVorn !== holoMap.group.visible) { nachVorn(rig.wand, holoVorn = holoMap.group.visible); if (herzblatt.buch) nachVorn(herzblatt.buch.root, holoVorn); }   // Zauberstab verdeckt die Karte, solange sie offen ist
  if (holoMap.group.visible) {
    if (G.state !== 'play' || !G.view || holoFor !== G.layout) holoMap.hide(true);
    else { const h = rig.headPos(), ph = myPhase(), lv = G.level?.id || 0, list = !online() ? [] : (MP.role === 'host' ? [...MP.remotes.values()].map(r => r.pose).filter(Boolean) : MP.poses.filter(p => p[0] !== me.slot)).filter(p => p[9] === ph && p[10] === lv && p[8]);
      const fw = camera.getWorldDirection(V()); fw.y = 0; if (fw.lengthSq() < 1e-4) fw.set(0, 0, -1); fw.normalize();
      holoMap.update(dt, time, { x: h.x, y: h.y, z: h.z, yaw: rig.headYaw(), fx: fw.x, fz: fw.z, zeig: rig.mode === 'vr' ? { o: rig.tip, d: rig.aimDir } : { o: camera.getWorldPosition(V()), d: camera.getWorldDirection(V()) } }, list.map(p => ({ x: p[1], z: p[3] })), Object.values(G.view.chests || {}).map(c => ({ x: c.g.position.x, z: c.g.position.z, opened: c.opened })), holoFog()); }
  }
  if (settings.open) {
    const vr = rig.mode === 'vr', ray = vr ? null : rig.mouseRay(), o = vr ? rig.tip : ray.origin, d = vr ? rig.aimDir : ray.direction, hit = settings.point(o, d);
    if (hit) { ptrDot.visible = true; ptrDot.position.copy(hit); if (vr && hit.clone().sub(o).dot(d) > 0.02) { const v = hit.clone().sub(o), len = v.length(); ptrBeam.visible = true; ptrBeam.position.copy(o); ptrBeam.scale.set(1, len, 1); ptrBeam.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); } }
    settings.update(dt);
    if ((G.state !== 'play' && G.state !== 'hub') || settings.mesh.position.distanceTo(rig.headPos()) > 3.2) settings.close();   // weggelaufen oder Ebene vorbei
  }
  setzeKampf(G.state === 'play' && G.sim?.bossState === 'fight'); burg.vor(); if (G.state === 'play' && G.layout?.netz) { const h = rig.headPos(); G.layout.netz.vorab(h.x, h.z); } G.world.update(dt, time, rig.headPos(), fx, G.state === 'play' ? mitspieler : NIEMAND);
  mpUpdate(dt);
  if (flashT > 0) { flashT -= dt; flashLight.intensity = Math.max(0, Math.min(5, flashT * 25)); } else flashLight.intensity = 0;
  werkTakt(dt, time, rig.headPos()); reise.update(dt); fx.update(dt); fx.big.update(dt); fx.fine.update(dt); texts.update(dt); beams.update(dt);
  // Erfolge prüfen und ansagen
  achT -= dt;
  if (achT <= 0 && (G.state === 'hub' || G.state === 'play')) { achT = 1.5; if (statsDirty) checkAchievements(); }
  if (menu.open && menu.aimPoint) { ptrDot.visible=true;ptrDot.position.copy(menu.aimPoint); }
  zeiger?.update(dt, time, camera);
  if (achQueue.length && annT <= 0 && !menu.open && (G.state === 'hub' || G.state === 'play')) { const n = achQueue.shift(); sfx('levelUp'); announce([{ t: 'Erfolg', c: '#ffc83a' }, achLine(n), { t: n.reward, c: '#9aff9a' }], 3.6); }
  if (annT > 0) { annT -= dt; let dy = rig.headYaw() - annYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); annYaw += dy * Math.min(1, dt * 2.5); placeFront(announcer.mesh, 2.4, 0.25, Math.min(1, dt * 2.5), annYaw); if (schwingen) schwingen.update(dt, time, annT); else announcer.mesh.material.opacity = Math.min(1, annT / 0.5, (annMax - annT) / 0.25 + 0.2); if (annT <= 0) announcer.mesh.visible = false; }
  // Schwarzblende
  if (fadeDir !== 0) { fadeV = Math.max(0, Math.min(1, fadeV + fadeDir * dt * 3.2)); if (fadeDir === 1 && fadeV >= 1) { const f = fadeFn; fadeFn = null; fadeDir = 2; Promise.resolve().then(() => f?.()).catch(e => console.error(e)).finally(() => { fadeDir = -1; }); } else if (fadeDir === -1 && fadeV <= 0) fadeDir = 0; }
  const low = G.state === 'play' && LP.alive && LP.hp < LP.maxHp * 0.3 ? 0.35 + Math.sin(time * 5) * 0.1 : 0;
  overlayMat.uniforms.hurt.value = G.state === 'menu' ? 0 : Math.max(LP.hurt * 0.9, low); overlayMat.uniforms.ghost.value = (G.state === 'play' || G.state === 'end') && !LP.alive ? 1 : 0; overlayMat.uniforms.fade.value = fadeV;
  overlay.visible = overlayMat.uniforms.hurt.value > 0.01 || overlayMat.uniforms.ghost.value > 0 || fadeV > 0.005;
  if (shakeT > 0) { shakeT -= dt; if (rig.mode === 'desk') camera.position.set((Math.random() - 0.5) * shakeT * 0.3, 1.6 + (Math.random() - 0.5) * shakeT * 0.3, 0); } else if (rig.mode === 'desk' && G.state !== 'menu') camera.position.set(0, 1.6, 0);
}

// ================================================================ Schloss betreten, Run starten und beenden
function resetPlayer(diff = G.diff) { erf.neu(); Object.assign(LP, { dash: 0, hp: 100, mana: 100, stamina: 100, potions: diff.traenke, manaPotions: diff.manaTraenke, hpPause: 0, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0 }); hudSig = ''; held = null; healLeft = manaLeft = 0; }
const resumeMusic = () => setMusic(G.state === 'hub' ? 'hub' : G.state === 'end' ? 'ende' : G.sim?.bossState === 'fight' ? 'boss' + G.level.id : 'stage' + G.level.id);
function clearRun() { flug.aus(); if (settings.open) settings.close(); uebung.weg(); G.view?.clear(); G.view = null; G.sim = null; me.inGame = false; G.key = false; G.coins = 0; G.paused = false; erf.zu(true); menu.hide(); for (const b of belt) b.g.visible = b.da = false; caster.reset(); }

function enterHub(mode) {
  initAudio(); setAmbient('kristall'); unlockMusic(); setMusic('hub');
  clearRun(); resetPlayer(); setWorld('hub'); G.state = 'hub'; announcer.mesh.visible = false; annT = 0;
  if (mode === 'vr') rig.setVR(); else if (mode === 'desk') { rig.setDesktop(); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0); }
  MP.myRun = null;
  burg.betreten();   // jeder Spieler wacht in seinem eigenen Zimmer auf
  if (mode && fort) laufFortsetzen();
  setTimeout(() => { if (G.state === 'hub') reise.hole(profile.level); }, 5000);   // Bild der zuletzt gewählten Ebene für die Reise
  applyEquip(); stations.refresh(); checkAchievements();
  // Die ersten Besuche im Schloss: womit man etwas benutzt und wie man sich zurechtfindet
  if (mode && (profile.schlossHinweis || 0) < 3) { profile.schlossHinweis = (profile.schlossHinweis || 0) + 1; saveProfile(); const vr = mode === 'vr'; setTimeout(() => { if (G.state === 'hub' && annT <= 0) announce([{ t: 'Willkommen zu Hause', c: '#ffe2a0' }, { t: vr ? 'Zeigen und rechter Abzug: benutzen' : 'Zeigen und Klick: benutzen', c: '#ffffff' }, { t: vr ? 'Rechten Stick drücken: Schlosskarte' : 'Taste K: Schlosskarte', c: '#d8cce8' }], 7); }, 1600);
    if (!profile.stats.runs) setTimeout(() => { if (G.state === 'hub' && !hub.karte.fuehrt && fadeDir <= 0) hub.karte.fuehre('halle', 0, 'Folge dem Irrlicht zum Globus in der Bibliothek. Dort beginnt dein Abenteuer.', 600); }, 9500); }   // wer noch nie aufgebrochen ist, wird geführt
  $('menu').hidden = true; $('deskhud').hidden = rig.mode !== 'desk'; $('deskhint').textContent = HINWEIS.hub;
}

// Vom Globus aus: neuer Run auf der gewählten Ebene
let CHAIN = []; // in diesem Run nacheinander geschaffte Ebenen (für „Marathon“)
function startRun(li, di) {
  const lvl = LEVELS[li]; if (!lvl?.built || G.state !== 'hub') return;
  if (MP.role === 'client') { announce([{ t: 'Der Host startet das Abenteuer am Globus', c: '#ffe2a0' }], 3); return; }
  sfx('levelUp'); CHAIN = [];
  transition(() => beginLevel(lvl, DIFFS[di], false));
}
// Ebene laden (falls nötig), bauen und betreten. carry = true: Zauber, Tränke und Leben aus der vorigen Ebene mitnehmen
// seed: Karte der Ebene (nur Mitspieler bekommen ihn vom Host; der Host würfelt für jede Ebene neu)
async function beginLevel(lvl, diff, carry, seed) { tempo.neueWelt();
  const slots = carry ? G.slots : null, tok = ++loadTok;
  announcer.mesh.visible = false; annT = 0; reise.zeige(lvl, diff, online(), renderer.getDrawingBufferSize(new THREE.Vector2()).y);
  // Laden, solange Daten kommen: reißt das Netz ab, geht es zurück ins Schloss statt im Schwarzen zu hängen
  const zahl = (x) => x.toLocaleString('de-DE', { maximumFractionDigits: 0 }), schau = () => { const s = ladestand(lvl.id, lightKits()); reise.stand(s.k < 0.995 ? `Die Welt kommt herbei … ${zahl(s.da)} von ${zahl(s.alles)} MB` : 'Die Welt wird ausgepackt …', 0.70 * s.k); }, uhr = setInterval(schau, 200);
  try { await Promise.all([geduldig(loadLevel(lvl.id)), nurEbene(lvl.id, levelDa, scene)]); }   // nebenbei: Netze der anderen Ebenen aus dem Arbeitsspeicher (auslagern.js)
  catch (e) { if (tok !== loadTok) return; levelLoads[lvl.id] = null; MP.myRun = null; enterHub(); announce([{ t: 'Die Ebene konnte nicht geladen werden', c: '#ff9a7a' }, { t: 'Prüfe die Internetverbindung und versuche es erneut', c: '#d8cce8' }], 5); return; }
  finally { clearInterval(uhr); }
  if (tok !== loadTok) return;   // inzwischen zurück im Menü oder Schloss
  reise.stand('Berge, Bäume und Wege wachsen …', 0.76); await atemzug(); if (tok !== loadTok) return;
  if (MP.role !== 'client') seed = newSeed();
  if (MP.role === 'host') { MP.seed = seed; MP.runId++; MP.carry = !!carry; MP.log.clear(); }
  clearRun();
  if (carry) Object.assign(LP, { hp: Math.min(LP.maxHp, Math.max(LP.hp, 1) + 30), mana: LP.maxMana, stamina: LP.maxStamina, alive: true, invuln: 0, hurt: 0, slowT: 0, manaPause: 0, stamPause: 0 }); else resetPlayer(diff);
  hudSig = ''; held = null;
  buildLevel(lvl.id, seed);
  setWorld(lvl.id); setAmbient(LEVEL_MODS[lvl.id].meta.ambient); setMusic('stage' + lvl.id, { restart: true });
  const { layout: L, world: W } = WORLDS[lvl.id]; W.reset?.();
  G.level = lvl; G.diff = diff; applyEquip(); G.slots = slots || [...startSlots(), null, null];
  if (MP.role === 'client' && MP.stash?.run === MP.myRun) { G.slots = MP.stash.slots; erf.lade(MP.stash.erf); Object.assign(LP, MP.stash.lp); } MP.stash = null;
  erf.ebene(); flug.frisch(); RUN = { damaged: false, potions: 0, usedSlot: false, cid: {}, fogBoss: false };
  L.schnell?.();
  G.view = new View({ scene, fx, texts, beams, camera, ebene: lvl.id, ruhe: diff.ruhe, myId: () => me.id, mySlot: () => me.slot, shake: (a) => { shakeT = Math.max(shakeT, a); rig.pulse('right', 0.6, 120); rig.pulse('left', 0.6, 120); }, flash: (pos, color, dur) => { flashLight.position.copy(pos); flashLight.color.set(color); flashLight.intensity = 5; flashT = dur; }, hell: (k = 1) => { renderer.toneMappingExposure = 1.05 * SET.hell * k; } }, L, W);   // hell(k): Belichtung, z. B. für die Sonnenfinsternis
  await ladeKarte(lvl.id, lightKits()); if (tok !== loadTok) return; holoMap.forget(); holoMap.bereite(L); holoFor = L;   // Weltenkarte schon bauen, damit sie mit vorgewärmt wird
  // Bild ist noch schwarz: Shader, Texturen und Formen der ganzen Ebene vorbereiten, damit im Spiel nichts nachlädt
  if (!L.flugkarte && L.flugMass) { try { L.flugkarte = backeFlugkarte(renderer, scene, W.group, L.flugMass); L.flugkarte.kanten(L.flugCol || L.col, L.columns); } catch (e) { console.warn('Flugkarte', e); } }   // Höhen aller Dächer und Kronen für den Besen
  wasserVorbereiten(renderer);
  wuchtVorlegen(G.view);
  await warmer.run({ stand: (k) => reise.stand('Kreaturen erwachen, Zauber laden sich auf …', 0.84 + 0.15 * k), skip: [hub.group], keys: levelMobs[lvl.id] || [], more: [...G.view.samples(), prunkMuster(), await flug.muster(time)], ohne: fremdeFx(lvl.id), ready: G.view.runeFX.ready });
  if (tok !== loadTok) return;
  // Mehr Spieler: Gegner halten mehr aus
  const n = 1 + MP.remotes.size, dN = { ...diff, hp: diff.hp * (1 + 0.4 * (n - 1)) };
  G.sim = MP.role === 'client' ? new RemoteSim() : new Sim(io, L, { diff: dN, pool: lootPool(), poolOf: (pid) => [...MP.remotes.values()].find(r => r.id === pid)?.sp, fogStart: FOG_START, xp: erf.xp });
  G.sim.sicht = scene.fog?.far;   // so weit sieht man in dieser Ebene: Lager stehen auf, bevor sie zu sehen sind
  // Mitspieler starten leicht versetzt (seitlich und nach hinten), damit niemand ineinander steht
  { const k = me.slot, yaw = L.start.yaw, side = [0, 0.9, -0.9, 0][k] || 0, back = [0, 0.7, 0.7, 1.5][k] || 0;
    rig.teleport(L.start.x + Math.cos(yaw) * side + Math.sin(yaw) * back, L.start.z - Math.sin(yaw) * side + Math.cos(yaw) * back, yaw, L); }
  W.group?.userData.wetter?.vorab(renderer, rig.headPos());
  me.inGame = true; me.potions = LP.potions; G.state = 'play'; announcer.mesh.visible = false; annT = 0;
  $('deskhint').textContent = 'Links halten: Rune zeichnen, loslassen: zaubern · Rechts: Basiszauber · 1–6 · C Dash · F Buch · K Karte · H/M Trank · Tab Skilltree · V Besen · Esc';
  erf.anwenden(); G.sim.start(); reise.stand('Es geht los!', 1); reise.ende();
  // Ist die Ebene in Gang, kommen die Dateien der nächsten schon in den Zwischenspeicher
  const next = LEVELS.find(l => l.id === lvl.id + 1 && l.built); if (next) setTimeout(() => { if (tok === loadTok && G.state === 'play') vorholen(next.id, lightKits()); }, 15000);
}

function endRun(ev, silent = false) {
  G.state = 'end'; casting.cancel(); if (settings.open) settings.close(); if (!silent) setMusic('ende', { restart: true });
  if (ev.win) for (const a of avatars.values()) a.fig.zeige('Jubel');   // Sieg: die Mitspieler jubeln
  const gain = ev.win ? ev.reward + ev.coins : Math.floor(ev.coins / 2);
  recordRun({ level: G.level.id, diff: DIFFS.indexOf(G.diff), time: ev.time, win: ev.win, coins: gain, noDamage: !RUN.damaged, potions: RUN.potions, onlyBase: !RUN.usedSlot, hpFrac: LP.alive ? LP.hp / LP.maxHp : 1, epicSlots: G.slots.filter(s => s && s.rarity >= 2).length, players: 1 + (MP.role === 'host' ? MP.remotes.size : Math.max(0, MP.poses.length - 1)), fogBoss: !!RUN.fogBoss });
  // Marathon: alle drei Ebenen hintereinander in einem Run
  if (ev.win) { CHAIN.push(G.level.id); if (G.level.id === LEVELS.at(-1).id && LEVELS.every(l => CHAIN.includes(l.id))) maxStat('marathon', DIFFS.indexOf(G.diff) + 1); } else CHAIN = [];
  const news = checkAchievements(false); saveProfile();
  if (silent) { achQueue.push(...news); return; }
  achQueue.push(...news.slice(4));
  const mm = Math.floor(ev.time / 60), ss = String(ev.time % 60).padStart(2, '0');
  sfx(ev.win ? 'levelUp' : 'down');
  const lines = [{ t: `${G.level.name} · ${G.diff.name} · Zeit ${mm}:${ss} · ${ev.kills} besiegt` }, { t: `+${gain} Münzen (gesamt ${profile.coins})`, c: '#ffc83a' }];
  if (!ev.win) lines.push({ t: 'Münzen aus Truhen bleiben dir zur Hälfte.', c: '#b8acc8' });
  for (const n of news.slice(0, 4)) lines.push({ t: `Erfolg: ${achLine(n)} – ${n.reward}`, c: '#9aff9a' });
  // Nach einem Sieg geht es auf Wunsch gleich in die nächste Ebene (Zauber, Tränke und Leben bleiben); sie wird schon jetzt geladen
  const next = ev.win ? LEVELS.find(l => l.id === G.level.id + 1 && l.built) : null, diff = G.diff;
  if (next) { reise.hole(next.id); loadLevel(next.id).catch(() => { /* beim Betreten wird es erneut versucht */ }); }
  const options = [];
  if (MP.role === 'client') { lines.push({ t: 'Der Host entscheidet, wie es weitergeht …', c: '#d8cce8' }); openMenu({ title: !ev.win ? 'Run gescheitert' : G.level.id === LEVELS.at(-1).id ? 'Der Höllenschlund ist bezwungen!' : 'Ebene geschafft!', color: ev.win ? 0xffe2a0 : 0xff8a7a, lines, options: [{ key: '9', label: 'Lobby verlassen', fn: () => leaveLobby('Du hast die Lobby verlassen.') }] }); return; }
  if (next) options.push({ key: '1', label: `Weiter: ${next.name}`, c: '#9aff9a', fn: () => transition(() => beginLevel(next, diff, true)) });
  options.push({ key: next ? '0' : '1', label: 'Zurück ins Schloss', c: next ? '#ffffff' : '#9aff9a', fn: () => transition(() => enterHub()) });
  openMenu({ title: !ev.win ? 'Run gescheitert' : G.level.id === LEVELS.at(-1).id ? 'Der Höllenschlund ist bezwungen!' : 'Ebene geschafft!', color: ev.win ? 0xffe2a0 : 0xff8a7a, lines, options });
}
// Abbruch über das Pausenmenü: zählt als gescheitert
function abortRun() { if (G.state !== 'play') return; const s = G.sim; endRun({ win: false, time: Math.round(s.time), kills: s.kills, coins: s.coins, reward: 0 }, true); transition(() => enterHub()); }

// Geht die Grafik verloren (bergung.js): Spielstand, Lobby und der laufende Run überstehen das Neuladen. Die Ebene beginnt danach von vorn, Zauber, Tränke und Münzen bleiben.
let letzterStand = null, fort = BERGUNG && !BERGUNG.code ? BERGUNG.lauf : null;
function standJetzt() {
  const s = { slot: activeSlot(), code: MP.role === 'client' ? net.code : null, cid: CID, coins: G.state === 'play' ? G.coins | 0 : 0, lauf: null };
  if (G.state === 'play' && LP.alive && G.level) s.lauf = { level: G.level.id, diff: DIFFS.indexOf(G.diff), run: MP.myRun, kette: CHAIN, slots: G.slots, lp: { potions: LP.potions, manaPotions: LP.manaPotions, hp: Math.max(LP.hp, 1) }, erf: erf.sichern() };
  return s;
}
function bergeStand() {
  let s = standJetzt(); if (!s.lauf && letzterStand && performance.now() - letzterStand[0] < 5000) s = letzterStand[1];   // die Brille beendet VR kurz vorher
  if (s.coins) { profile.coins += s.coins; s.coins = 0; } saveProfile(); return s;
}
// Ein unterbrochener Run (Grafik verloren, VR vom System beendet) wird beim nächsten Betreten des Schlosses zum Weiterspielen angeboten
function laufFortsetzen() {
  const b = fort, lvl = LEVELS.find(l => l.id === b.level && l.built), diff = DIFFS[b.diff]; fort = null; $('bergtext').hidden = true; if (!lvl || !diff || MP.role === 'client') return;
  loadLevel(lvl.id).catch(() => { /* beim Betreten wird es erneut versucht */ });
  const los = () => transition(() => { resetPlayer(diff); G.slots = b.slots; erf.lade(b.erf); Object.assign(LP, b.lp); CHAIN = b.kette || []; return beginLevel(lvl, diff, true); });
  const frage = () => { if (G.state !== 'hub') return; if (menu.open || settings.open || fadeDir > 0) { setTimeout(frage, 1000); return; }
    openMenu({ title: 'Dein Abenteuer wartet', color: 0xffe2a0, lines: [{ t: `Du warst mitten in „${lvl.name}“ (${diff.name}).`, c: '#ffffff' }, { t: 'Die Ebene beginnt von vorn, Zauber und Tränke hast du noch.', c: '#b8acc8' }], options: [{ key: '1', label: 'Weiterspielen', c: '#9aff9a', fn: los }, { key: '0', label: 'Im Schloss bleiben', fn: () => {} }] }); };
  setTimeout(frage, 1500);
}

function backToMenu() {
  letzterStand = G.state === 'play' ? [performance.now(), standJetzt()] : null; fort = null;
  const s = renderer.xr.getSession(); if (s) s.end().catch(() => {});
  if (MP.role === 'client' && G.state === 'play') MP.stash = { run: MP.myRun, slots: G.slots, lp: { potions: LP.potions, manaPotions: LP.manaPotions, hp: Math.max(LP.hp, 1) }, erf: erf.sichern() };   // wer im selben Run wieder einsteigt (VR kurz verlassen), behält seine Zauber
  reise.ende(true); clearRun(); G.state = 'menu'; setWorld('hub'); setMusic('menu'); announcer.mesh.visible = false; annT = 0; achQueue.length = 0; fadeDir = 0; fadeV = 0;
  rig.setDesktop(); camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0);
  $('menu').hidden = false; $('deskhud').hidden = true; refreshMenu(); showPage('pgMain');
}

async function enterVR() {
  initAudio();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    await renderer.xr.setSession(session); tempo.start(session, SET.hz);
    session.addEventListener('visibilitychange', pruefeWeg);
    session.addEventListener('end', () => { if (G.state === 'menu') return; const s = MP.role === 'client' ? null : standJetzt(); backToMenu(); if (!s?.lauf || grafik.weg) return;   // nicht über das Menü verlassen: Der Lauf wartet
      fort = s.lauf; profile.coins += s.coins; letzterStand[1].coins = 0; saveProfile(); refreshMenu(); const b = $('bergtext'); b.hidden = false; b.textContent = `VR wurde mitten in „${LEVELS.find(l => l.id === s.lauf.level).name}“ beendet. Starte wieder, dann kannst du mit deinen Zaubern weiterspielen.`; });
    enterHub('vr');
  } catch (err) { $('vrmsg').textContent = 'VR konnte nicht gestartet werden: ' + (err?.message || err); }
}

// ================================================================ Startmenü: Name → Spielstand → Spielen
const showPage = (id) => { for (const p of ['pgName', 'pgSlot', 'pgMain']) $(p).hidden = p !== id; if (id === 'pgSlot') renderSlots(); if (id === 'pgName') { $('pname').value = playerName(); setTimeout(() => $('pname').focus(), 30); } };
const fmtDate = (t) => { if (!t) return ''; const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? 'heute, ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }); };
function renderSlots() {
  const box = $('slots'); box.textContent = '';
  $('slottitle').textContent = playerName() ? `Hallo ${playerName()} – welcher Spielstand?` : 'Spielstand wählen';
  for (const n of SLOTS) {
    const i = slotInfo(n), c = CHARACTERS.find(x => x.id === i.char) || CHARACTERS[0], el = document.createElement('div'); el.className = 'slot' + (n === activeSlot() ? ' cur' : '');
    const pick = document.createElement('button'); pick.className = 'slotpick'; pick.dataset.n = n; pick.id = 'slot' + n;
    const b = document.createElement('b'); b.textContent = i.label; pick.append(b);
    const sp = document.createElement('span'); sp.textContent = i.empty ? 'Leer – hier beginnt ein neues Abenteuer' : !i.runs && !i.coins ? 'Neu – noch nicht gespielt' : `${c.name} · ${i.coins.toLocaleString('de-DE')} Münzen · ${i.wins} ${i.wins === 1 ? 'Ebene' : 'Ebenen'} geschafft · ${i.kills.toLocaleString('de-DE')} Gegner`; pick.append(sp);
    if (!i.empty && i.saved && (i.runs || i.coins)) { const l = document.createElement('span'); l.className = 'last'; l.textContent = 'Zuletzt gespielt: ' + fmtDate(i.saved); pick.append(l); }
    pick.addEventListener('click', () => chooseSlot(n));
    const act = document.createElement('div'); act.className = 'slotact';
    const ren = document.createElement('button'); ren.className = 'quiet'; ren.textContent = 'Umbenennen'; ren.addEventListener('click', () => openRename(n));
    const del = document.createElement('button'); del.className = 'quiet del'; del.textContent = 'Löschen'; del.disabled = i.empty; del.addEventListener('click', () => askDelete(n));
    act.append(ren, del); el.append(pick, act); box.append(el);
  }
}
function chooseSlot(n) {
  if (n !== activeSlot()) { fort = null; useSlot(n); CHAIN = []; applyEquip(); stations.neuesProfil(); }
  if (slotInfo(n).empty) saveProfile();   // neuer Spielstand: gleich anlegen, damit er in der Liste nicht mehr „leer“ ist
  refreshMenu(); showPage('pgMain');
}
let renSlot = 1, delSlot = 1;
function openRename(n) { renSlot = n; $('renname').value = slotInfo(n).label.replace(/^Spielstand \d$/, ''); $('renwin').showModal(); setTimeout(() => $('renname').select(), 30); }
function saveRename() { if (!$('renwin').open) return; renameSlot(renSlot, $('renname').value); $('renwin').close(); renderSlots(); refreshMenu(); }
function askDelete(n) { delSlot = n; const i = slotInfo(n); $('forgetTitle').textContent = `„${i.label}“ löschen?`; $('forgetText').textContent = `Alle Münzen, Zauber, Skins und Erfolge in diesem Spielstand gehen dauerhaft verloren. Die anderen Spielstände bleiben unberührt.`; $('forget').showModal(); }
function refreshMenu() {
  const c = CHARACTERS.find(x => x.id === profile.char) || CHARACTERS[0], st = profile.stats;
  $('coins').textContent = `${c.name}, ${c.title}   ·   Münzen: ${profile.coins}   ·   Ebenen geschafft: ${st.wins || 0}   ·   Gegner besiegt: ${st.kills || 0}`;
  const w = $('whotext'); w.textContent = ''; const nb = document.createElement('b'); nb.textContent = playerName() || 'Magier'; const sb = document.createElement('b'); sb.textContent = '„' + slotInfo(activeSlot()).label + '“';
  w.append(nb, ' · Spielstand ', sb);
}
$('nameform').addEventListener('submit', (e) => { e.preventDefault(); const v = $('pname').value.trim(); if (!v) { $('pname').focus(); return; } setPlayerName(v); sendLook(); refreshMenu(); showPage('pgSlot'); });
$('slotname').addEventListener('click', () => showPage('pgName'));
$('whochange').addEventListener('click', () => { if (online()) { $('vrmsg').textContent = 'Den Spielstand wechselst du, wenn du nicht in einer Lobby bist.'; return; } showPage('pgSlot'); });
$('renok').addEventListener('click', saveRename);
$('renform').addEventListener('submit', (e) => { e.preventDefault(); saveRename(); });
$('rencancel').addEventListener('click', () => $('renwin').close());
for (const b of document.querySelectorAll('#quality [data-q]')) {
  b.classList.toggle('sel', b.dataset.q === quality);
  b.addEventListener('click', () => { try { localStorage.setItem('runenwaechter2.grafik', b.dataset.q); } catch (e) { /* egal */ } location.reload(); });
}
// VR-Turbo: eigene Seite (turbo.html, siehe tools/fassung.mjs), die in der Brille beide Augen in einem Durchgang zeichnet
$('turbo').classList.toggle('sel', !!globalThis.RW_TURBO); $('turbo').textContent = 'VR-Turbo (Versuch): ' + (globalThis.RW_TURBO ? 'an' : 'aus');
$('turbo').addEventListener('click', () => { const an = !globalThis.RW_TURBO; try { if (an) localStorage.setItem('runenwaechter2.turbo', '1'); else localStorage.removeItem('runenwaechter2.turbo'); } catch (e) { /* egal */ } location.href = (an ? 'turbo.html' : 'index.html') + location.search; });
setMusic('menu');
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { initAudio(); unlockMusic(); }, { once: true });
$('mphost').addEventListener('click', hostLobby);
$('mphostpub').addEventListener('click', () => hostLobby(true));
$('mpopen').addEventListener('click', () => { $('mpwin').hidden = false; mpUi(); refreshLobbies(); });
for (const id of ['mpclose', 'mpgo']) $(id).addEventListener('click', () => { $('mpwin').hidden = true; });
$('mpwin').addEventListener('click', (e) => { if (e.target === $('mpwin')) $('mpwin').hidden = true; });
$('mprefresh').addEventListener('click', refreshLobbies);
$('mpleave').addEventListener('click', () => leaveLobby('Du hast die Lobby verlassen.'));
for (const id of ['vr', 'desk']) $(id).addEventListener('click', () => { $('mpwin').hidden = true; });
$('mpjoin').addEventListener('click', joinLobby);
$('vr').addEventListener('click', enterVR);
$('desk').addEventListener('click', () => enterHub('desk'));
$('pausebtn').addEventListener('click', () => rig.on.menu());
$('reset').addEventListener('click', () => askDelete(activeSlot()));
$('keep').addEventListener('click', () => $('forget').close());
$('erase').addEventListener('click', () => {
  if (!$('forget').open) return;
  $('forget').close();
  if (delSlot === activeSlot()) { resetProfile(); CHAIN = []; applyEquip(); stations.neuesProfil(); } else deleteSlot(delSlot);
  refreshMenu(); if (!$('pgSlot').hidden) renderSlots();
});
(async () => {
  let ok = false; try { ok = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { ok = false; }
  $('vr').disabled = !ok;
  $('vrmsg').textContent = ok ? 'VR-Brille erkannt.' : 'Keine VR-Brille erkannt. Öffne die Seite im Browser deiner Meta Quest – oder teste hier mit Maus und Tastatur.';
})();
try { await document.fonts?.ready; } catch (e) { /* egal */ }
applyEquip(); refreshMenu(); leib.lade(); setWorld('hub');   // das Schloss ist der Hintergrund des Hauptmenüs
setLoad('Entzünde die Kerzen …');
{ // Alle Räume, die Händler und ein Spiegelbild einmal zeichnen, damit beim Herumlaufen nichts nachgeladen werden muss
  hub.alles = true; hub.spiegel.ich.setze(myLook()); stations.alleMalen(); const volk = await hub.personen.lade();
  await hub.spiegel.probe(() => warmer.run({ runes: false, ready: Promise.all([rig.stab?.bereit, rig.charm?.bereit, hub.auslage?.(), ladePrunk(lightKits())]), more: [prunkMuster(), ...(herzblatt.buch ? [herzblatt.buch.root] : [])] }), volk); hub.alles = false;
}
$('loading').hidden = true; $('menu').hidden = false; showPage(playerName() ? 'pgSlot' : 'pgName');
if (BERGUNG && playerName() && SLOTS.includes(BERGUNG.slot)) {   // nach einem Neustart der Grafik gleich weiter statt von vorn durchs Menü
  chooseSlot(BERGUNG.slot); const b = $('bergtext'), l = BERGUNG.lauf && LEVELS.find(q => q.id === BERGUNG.lauf.level); b.hidden = false;
  b.textContent = 'Das Gerät hatte die Grafik angehalten, dein Stand ist gesichert. ' + (BERGUNG.code ? 'Du trittst der Lobby gerade wieder bei …' : l ? `Starte einfach wieder, dann kannst du in „${l.name}“ weiterspielen.` : 'Starte einfach wieder.');
  if (BERGUNG.code) { const L = BERGUNG.lauf; joinLobby(BERGUNG.code).then(() => { if (MP.role !== 'client') { b.textContent = 'Das Gerät hatte die Grafik angehalten, dein Spielstand ist gesichert. Die Lobby ist nicht mehr erreichbar.'; return; } if (L) MP.stash = { run: L.run, slots: L.slots, lp: L.lp }; b.textContent = 'Das Gerät hatte die Grafik angehalten. Du bist wieder in der Lobby, starte einfach mit VR oder Browser.'; }); }
}
// Am Globus gewählte Ebene: ihre Dateien gleich vorholen (kurz warten, falls nur durchgeblättert wird)
{ const waehle = hub.setLevel; let uhr = 0; hub.setLevel = (i) => { waehle.call(hub, i); clearTimeout(uhr); if (LEVELS[i]?.built) uhr = setTimeout(() => vorholen(LEVELS[i].id, lightKits()), 900); }; }
// Ebene 1 und die Zaubereffekte laden im Hintergrund, während man im Menü oder Schloss ist
setTimeout(() => loadLevel(1).then(warmRuneFX).then(() => { uebung.geladen = true; if (G.state === 'menu') uebung.waermen(); }).catch(() => { /* beim Betreten wird es erneut versucht */ }), 1200);

// Für automatische Tests
window.__g = { uebung, flug, lib, burg, camera, applyEquip, dashbild, get pracht() { return pracht; }, leib, belt, buchInfo, schiene, schwingen, zeiger, ptrDot, texts, announce, announcer, erf, toggleTree, bracerPanel, openMenu, get layout() { return (WORLDS[1] || G).layout; }, warmer, enterHub, dropWorlds, herzblatt, holoMap, toggleMap, settings, STATS, toggleSettings, applySettings, SET, post, get seed() { return TEST.seed; }, set seed(v) { TEST.seed = v; }, scene, setMusic, MP, net, avatars, G, LP, me, rig, WORLDS, buildLevel, beginLevel, loadLevel, DIFFS, LEVELS, hubLayout, hub, stations, renderer, profile, casting, menu, V, SPELLS, handleEvent, startRun, backToMenu, quality, saveProfile, checkAchievements, get RUN() { return RUN; } };
