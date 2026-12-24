// Azgoroth · Endboss von Ebene 5 (Der Höllenschlund) in zwei Formen: Lavadrache (Schlüssel azgor) und Phönixdrache (Schlüssel phoenix).
// Enthält Dateien, Looks für registerLooks(), alle Effekte (RuneFX), die Anbindungen an Ausholen, Zuschlagen und Ende, die
// Wiedergeburt mit Formwechsel und den Absturz des Phönix. Ändert keine Spielwerte: Schaden, Reichweiten und Zeiten bleiben in level5.js.
// Beim Einbau angepasst: Klänge, breite Atemkeile, Bewegungswechsel zwischen Angriffen, Absturz über view.js (look.fall), sparsame
// Darstellung häufiger Effekte auf der Brille (LEICHT).
import * as THREE from 'three';
import { RunePlayer } from './rune-player.js';
import { creatures } from './assets.js';
import { sfx } from './audio.js';
import { boltCap } from './rune-bridge.js';

let LEICHT = false;   // Quest-Fassung (setzt loadAzgor)

export const AZGOR_FILES = { azgor: 'Azgoroth', phoenix: 'AzgorothPhoenix' };                   // volle Auflösung
export const AZGOR_FILES_LIGHT = { azgor: 'AzgorothQuest', phoenix: 'AzgorothPhoenixQuest' };   // Brille: gleiche Knochen und Clips
export const AZGOR_FX_IDS = ['drachenhieb', 'drachensturz', 'hoellenglut', 'hoellenatem', 'lavaeruption', 'hoellenmeteor', 'drachengebruell', 'atembann',
  'schwanzfeger', 'fluegelsturm', 'erdriss', 'glutspur', 'wiedergeburt', 'phoenixaura', 'glutfeder', 'sturzfeuer', 'feuerkranz', 'feuerrad', 'feuertornado',
  'sonnennova', 'aschetod', 'phoenixglut'];

// ================================================================ Augenschutz
// Glut blendet zwischen 4,5 m und 0,6 m vor der Kamera weich aus, Gestein löst sich unter 1,2 m auf. Sonst wäre das ganze Bild weiß,
// wenn man im Feueratem oder unter einem Meteor steht (in der Brille unangenehm).
const HUELLE = { 'sonnennova/impact': 1, 'wiedergeburt/impact': 3 };   // umhüllen den Spieler: innerhalb dieses Radius (mal Größe) nur mit 35 % Leuchtkraft
function augenschutz(m, innen) {
  if (m.userData.nah) return; m.userData.nah = true; const glut = m.name === 'Glow', vor = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    vor?.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNah;' + (innen ? '\nvarying float vInnen;' : '')).replace('#include <project_vertex>', '#include <project_vertex>\nvNah = length(mvPosition.xyz);'
      + (innen ? `\nvInnen = smoothstep(0.55, 1.1, length(modelViewMatrix[3].xyz) / max(${innen.toFixed(1)} * length(modelViewMatrix[0].xyz), 0.001));` : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNah;' + (innen ? '\nvarying float vInnen;' : '')).replace('#include <opaque_fragment>', glut ? '#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(0.6, 4.5, vNah)' + (innen ? ' * mix(0.35, 1.0, vInnen);' : ';')
      : 'if (vNah < 0.6 + 0.6 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'azgor-nah-' + (glut ? (innen ? 'huelle' + innen : 'glut') : 'stein'); m.needsUpdate = true;
}
function schuetzen() {   // einmal nach dem Laden, bevor die Effekte das erste Mal gezeichnet werden
  const p = new RunePlayer({ add() {} });
  for (const id of AZGOR_FX_IDS) for (const part of ['cast', 'flight', 'impact', 'area']) { if (!p.has(id, part)) continue; const f = p.play(id, part); f.root.traverse((o) => { if (o.isMesh) augenschutz(o.material, HUELLE[id + '/' + part]); }); p.live.delete(f); }
}

// ================================================================ Hilfen
const yaw = (v) => v.root.rotation.y;
const at = (v, d = 0, y = 0) => [v.root.position.x + Math.sin(yaw(v)) * d, v.root.position.y + y, v.root.position.z + Math.cos(yaw(v)) * d];
const boden = (view, x, z) => view.L.heightAt(x, z) + 0.04;
const amBoden = (view, v, d = 0) => { const p = at(v, d); p[1] = boden(view, p[0], p[2]); return p; };
const ahead = (v, dy = 0) => [Math.sin(yaw(v)), dy, Math.cos(yaw(v))];
// Auf der Brille höchstens so viele gleichzeitig (Einschläge mit 15–25 Tsd. Dreiecken); darüber nur Funken
const DECKEL = { 'hoellenmeteor/impact': 2, 'lavaeruption/impact': 2, 'drachensturz/area': 2, 'sturzfeuer/impact': 2, 'erdriss/area': 1, 'fluegelsturm/area': 2 };
function voll(view, id, part, o) {
  const max = LEICHT && DECKEL[id + '/' + part]; if (!max) return false; let n = 0; for (const f of view.runeFX.live) if (f.id === id && f.part === part) n++; if (n < max) return false;
  const s = Array.isArray(o.scale) ? o.scale[0] : o.scale ?? 1; view.ctx.fx.emit(new THREE.Vector3(...o.at).setY(o.at[1] + 0.3), 45, 0xff8a30, { speed: 2.4 * s, life: 0.9, gravity: 5, spread: 0.6, dir: new THREE.Vector3(0, 3 * s, 0) }); return true;
}
const play = (view, id, part, o) => (view.runeFX?.has?.(id, part) === false || voll(view, id, part, o) ? null : view.runeFX?.play(id, part, o) ?? null);
const once = (view, id, part, o) => play(view, id, part, { loop: false, ...o });
const loop = (view, id, part, o) => play(view, id, part, { loop: true, ...o });
const groesse = (v) => v.look?.s ?? 1;

function knochen(v, name) { const k = (v.azK ||= {}); if (!k[name]) v.root.traverse((o) => { if (o.name === name) k[name] = o; }); return k[name]; }
function ort(v, name, vor = 0, y = 0) {
  const b = knochen(v, name); if (!b) return at(v, 1, 2); b.updateWorldMatrix(true, false); const m = b.matrixWorld.elements, s = groesse(v);
  return [m[12] + Math.sin(yaw(v)) * vor * s, m[13] + y * s, m[14] + Math.cos(yaw(v)) * vor * s];
}
// Lage des Mauls und Blickrichtung des Kopfs in der Welt, in jeder Pose und Größe (vor = Meter vor dem Rachen)
export const azgorMaul = (v, vor = 0.75) => ort(v, 'Throat', vor, -0.12);
export function azgorBlick(v, dy = 0) { const b = knochen(v, 'Head'); if (!b) return ahead(v, dy); b.updateWorldMatrix(true, false); const m = b.matrixWorld.elements, l = Math.hypot(m[8], m[9], m[10]) || 1; return [m[8] / l, m[9] / l + dy, m[10] / l]; }

const folgen = (v, vor, dir) => (f) => { f.root.position.fromArray(azgorMaul(v, vor)); if (dir) f.aim?.(dir(v)); };
const amRumpf = (v, y = 0, vor = 0, dir) => (f) => { f.root.position.fromArray(ort(v, 'Spine', vor, y)); if (dir) f.aim?.(dir(v)); };
const stoppen = (v) => { for (const f of v.azFx || []) f?.stop?.(); v.azFx = []; };
const spaeter = (v, t, fn) => (v.azQ ||= []).push({ t, fn });   // läuft in tick() ab
function warteschlange(v, dt) { if (!v.azQ?.length) return; const q = v.azQ; v.azQ = []; for (const e of q) { e.t -= dt; if (e.t <= 0) e.fn(); else v.azQ.push(e); } }

// Tod: der Lavadrache rollt sich ein und verglüht erst in der Hülle, der Phönix stürzt aus der Luft auf den Boden
// (der Sturz selbst: look.fall = [Beginn, Dauer] in view.js)
function todAnpassen(view) {
  if (view.azTod) return; view.azTod = true; const sd = view.startDeath, ud = view.updateDeath;
  view.startDeath = function (v) {
    sd.call(this, v); if (!v.die) return;
    if (v.key === 'azgor') { stoppen(v); v.azQ = []; v.die.dis0 = 3.1; v.die.dis = 0.9; }
    if (v.key === 'phoenix') {
      stoppen(v); v.azQ = []; v.azAura?.stop?.(); v.azAura = null; v.die.dis0 = 3.7; v.die.dis = 1.2;
      const x = v.root.position.x, z = v.root.position.z, y = boden(this, x, z); v.die.azFall = 1;
      once(this, 'aschetod', 'impact', { at: [x, y, z], scale: 4 });
    }
  };
  view.updateDeath = function (v, dt) {
    const d = v.die, r = ud.call(this, v, dt);
    if (d?.azFall != null) {
      if (v.model.rotation) v.model.rotation.z *= 1 - Math.min(1, dt * 6);
      if (d.t >= 1.7 && !d.azAuf) { d.azAuf = true; const x = v.root.position.x, z = v.root.position.z; once(this, 'sturzfeuer', 'impact', { at: [x, boden(this, x, z), z], scale: 4 }); this.ctx?.shake?.(0.8); sfx('explode'); }
    }
    return r;
  };
}

// ================================================================ Bewegungen im Fluss
// view.js spielt eine Angriffsbewegung nur beim Wechsel aus der Ruhe. Geht ein Angriff ohne Pause in den nächsten über (Sturmlauf ->
// benommen) oder braucht derselbe Angriff zwei Bewegungen (Anlauf -> Lauf), startet tick() die passende hier.
const spiele = (v, clip, speed = 1.2, einmal = true, ab = 0) => { v.azClip = [clip, speed, einmal, ab]; };
function fluss(view, v) {
  if ((v.st === 2 || v.st === 3) && v.azAtk != null && v.atk !== v.azAtk) { v.azAtk = v.atk; stoppen(v); const c = v.look.attacks[v.atk]; if (c && !v.azClip) spiele(v, c); }
  if (v.azClip) { const [c, sp, einmal, ab] = v.azClip; v.azClip = null; view.play?.(v, c, 0.12, einmal, sp); if (ab && v.cur) v.cur.time = ab; }
}

// ================================================================ Erste Form: Lavadrache
// atk wie in level5.js: 0 Hieb, 1 Sprung, 2 Glutbälle, 3 Ruf/Eruption/Meteore, 4 Feueratem, 5 Schwanzfeger, 6 Lavaspur
// Zugaben mit fertiger Bewegung und fertigem Effekt, noch ohne Spiellogik: 7 Biss, 8 Krallenfolge, 9 Flügelsturm, 10 Sturmlauf, 11 Feuerwalze
// Ausholzeiten in Sekunden, bei denen Bewegung und Treffer zusammenfallen (Abspielrate 1,2):
export const AZGOR_ZEITEN = {
  azgor: { 0: 0.65, 1: 0.75, 2: 0.8, 3: 1.0, 4: 1.05, 5: 0.95, 6: 0.7, 7: 0.45, 8: 0.7, 9: 0.8, 10: 1.0, 11: 0.9, 12: 1.15, 13: 0.8, 14: 0.9 },
  // 12: weitere Schläge im Abstand von 1,0 s · 14: danach 3,6 s in der Schale, sie platzt mit 16 oder bricht vorher (15 benommen)
  // 8: im Takt von claw() (0,7 s, dann je 0,2 s nachsetzen + 0,45 s) · 9: zweiter Schlag 0,55 s später · 10: danach aktiv wie charge()
  // 11: danach 1,35 s aktiv, der Kopf schwenkt selbst von rechts nach links (±0,85 rad), e.rot bleibt stehen
  phoenix: { 0: 0.7, 1: 1.15, 2: 0.55, 3: 1.0, 4: 1.25, 5: 0.7, 6: 2.5, 8: 1.0, 9: 0.7, 10: 0.85, 11: 1.1, 12: 0.75, 13: 0.75, 14: 0.85, 16: 0.7, 17: 0.6, 18: 0.9, 19: 3.45, 20: 0.65 },
  // 18: Geister lösen sich im Abstand von 0,62 s · 19: vorher 0,9 s Anflug · 20: zweiter Hieb 0,6 s, beide Schwingen 1,3 s danach
  // Zugaben: 16 Federhagel (zweiter Schlag 0,6 s später, Projektil phfeder), 17 Feuerrad (danach 0,9 s aktiv)
};
// Nachlauf in Sekunden: so lange bleibt die Bewegung nach dem Treffer noch zu sehen. view.js würde sonst sofort auf Idle wechseln.
const wechsel = (v, a) => { if (v.azAtk != null && v.azAtk !== a && v.look.attacks[a]) spiele(v, v.look.attacks[a]); };
const nachlaufA = (v) => (v.atk === 2 && v.hp < 66 ? 0.85 : [0.5, 0.6, 0.4, 0.6, 0.4, 0.6, 0.6, 0.5, 0.45, 1.0, 0.2, 0.5, 0.35, 1.0, 0, 0.5, 0.4][v.atk] ?? 0.3);

const hieb = (view, v, sx = 1) => (sfx('fizzle'), 0) || once(view, 'drachenhieb', 'area', { at: at(v, 0, 0.6), yaw: yaw(v) + Math.PI, scale: [4.5 * sx, 4.5, 4.5] });
const treffer = (view, v, d, y, s = 1.2) => once(view, 'drachenhieb', 'impact', { at: at(v, d, y), scale: s });
const feger = (view, v, t, r) => spaeter(v, t, () => once(view, 'schwanzfeger', 'area', { at: amBoden(view, v), yaw: yaw(v), scale: r }));
const sturm = (view, v) => (sfx('missile'), 0) || once(view, 'fluegelsturm', 'area', { at: amBoden(view, v, 1), yaw: yaw(v) + Math.PI, scale: 12 });
const bugwelle = (view, v) => loop(view, 'glutspur', 'cast', { at: at(v, 3, 0.4), dir: ahead(v), follow: (f) => { f.root.position.fromArray(at(v, 3, 0.4)); f.aim?.(ahead(v)); }, scale: 2.2, life: 4 });
const geradeaus = (w) => ahead(w, -0.14), blick = (w) => azgorBlick(w, -0.12);
const speien = (view, v, dir, scale) => (sfx('fireball'), 0) || loop(view, 'hoellenatem', 'area', { at: azgorMaul(v), dir: dir(v), follow: folgen(v, 0.75, dir), scale, life: 3 });
const stampfen = (view, v, r = 3) => { once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 1.6), scale: r }); once(view, 'drachensturz', 'area', { at: amBoden(view, v, 0.6), scale: r * 1.1 }); };

export const AZGOR_LOOK = {
  s: 1, idle: 'Idle', walk: 'Walk', run: 'Move', attack: 'Attack', hit: 'Hit', hitPause: 3, fall: [0, 0.35], death: 'Rebirth', bar: 0, bossBar: 6.4,
  attacks: ['Attack', 'Leap', 'Volley', 'Roar', 'Breath', 'TailSwipe', 'Stomp', 'Bite', 'Combo', 'WingGust', 'ChargeWind', 'BreathSweep', 'Cleave', 'SpearCast', 'Shell', 'Stagger', 'ShellBurst', 'Glide', 'SkyFall'],   // 17 und 18: Auftritt (Bewegungen des Phönix, gleiches Skelett)
  tick(view, v, dt) {
    todAnpassen(view); fluss(view, v); warteschlange(v, dt); const m = v.model?.rotation; if (!m) return;
    const p = v.root.position, y = yaw(v); if (v.azP && v.atk === 17 && v.st === 3) { let dy = y - v.azP; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.azN = (v.azN || 0) + (Math.max(-0.7, Math.min(0.7, -dy / Math.max(dt, 1e-3) * 0.45)) - (v.azN || 0)) * Math.min(1, dt * 3); } else v.azN = (v.azN || 0) * Math.max(0, 1 - dt * 8);
    m.z = Math.abs(v.azN) > 0.002 ? v.azN : 0; v.azP = y;
  },
  fx: {
    wind(view, v) {
      const a = v.atk; wechsel(v, a); if (a !== 8 || v.azAtk !== 8) v.azHiebe = 0; v.azAtk = a; stoppen(v);
      if (a === 2) v.azFx = [once(view, 'hoellenglut', 'cast', { at: azgorMaul(v, 0.45), follow: folgen(v, 0.45), scale: 1.2 })];
      else if (a === 3) v.azFx = [once(view, 'drachengebruell', 'cast', { at: azgorMaul(v), follow: folgen(v, 0.75, (w) => ahead(w, 0.15)), dir: ahead(v, 0.15), scale: 1.5 })];
      else if (a === 4 || a === 11) v.azFx = [once(view, 'hoellenatem', 'cast', { at: azgorMaul(v, 0.55), follow: folgen(v, 0.55), scale: 1.4 })];
      else if (a === 5) feger(view, v, 0.66, 6.6);
      else if (a === 14) v.azFx = [once(view, 'drachengebruell', 'cast', { at: azgorMaul(v), follow: folgen(v, 0.75, (w) => ahead(w, 0.3)), dir: ahead(v, 0.3), scale: 1.5 })];
    },
    active(view, v) {
      const a = v.atk; wechsel(v, a); v.azAtk = a;
      if (a === 1) once(view, 'drachensturz', 'cast', { at: amBoden(view, v), scale: 3 });
      else if (a === 17) spiele(v, 'Glide', 1.1, false);
      else if (a === 4 || a === 11) { stoppen(v); v.azFx = [speien(view, v, a === 4 ? geradeaus : blick, a === 4 ? [11, 9, 8.4] : [7, 7, 9])]; }
      else if (a === 8) hieb(view, v, v.azHiebe++ % 2 ? -1 : 1);
      else if (a === 10) { spiele(v, 'Charge', 2.2, false); stoppen(v); v.azFx = [bugwelle(view, v)]; }
      else if (a === 12) { stoppen(v); const w = (r) => () => v.atk === 12 && v.st === 3 && stampfen(view, v, r); w(3)(); spaeter(v, 1.0, w(3)); spaeter(v, 2.0, w(4)); }
    },
    end(view, v, prev) {
      stoppen(v); v.azAtk = null; v.holdT = nachlaufA(v); const a = v.atk;
      if (a === 0) { hieb(view, v); treffer(view, v, 3.4, 1.1); }
      else if (a === 1 && prev === 3) once(view, 'drachensturz', 'area', { at: amBoden(view, v), scale: 4.4 });
      else if (a === 4 && prev === 3) once(view, 'hoellenatem', 'impact', { at: amBoden(view, v, 9), scale: 2.6 });
      else if (a === 5) once(view, 'schwanzfeger', 'impact', { at: at(v, -3, 0.8), scale: 1.4 });
      else if (a === 6) { once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 1.6), scale: 2.4 }); once(view, 'erdriss', 'area', { at: amBoden(view, v, 1.4), yaw: yaw(v) + Math.PI, scale: [13, 12, 18] }); }
      else if (a === 7) treffer(view, v, 4.4, 1.6, 1.3);
      else if (a === 8) { treffer(view, v, 4.2, 1.0, 1.6); once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 3.6), scale: 2 }); }
      else if (a === 9) { sturm(view, v); spaeter(v, 0.55, () => sturm(view, v)); }
      else if (a === 10) { treffer(view, v, 3.6, 1.4, 2); once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 2), scale: 3 }); }
    },
  },
};

// ================================================================ Zweite Form: Phönixdrache
// atk wie in feuerkampf.js: 0 Krallen, 1 Sturzflug, 2 Feuerspucke/Salve, 3 Ruf, 4 Flammenbahn, 5 Feuerkranz, 6 Sonnennova, 7 Glutsaat,
// 8 Sturmlauf, 9 Flügelsturm, 10 Schwanzfeger, 11 Feueratem am Boden, 12 Stampfer, 13 Himmelssturz/Landung, 14 Abheben, 15 benommen
const stufe = (v) => (v.hp < 30 ? 2 : v.hp < 62 ? 1 : 0);
const nachlaufP = (v) => [0.45, 0.6, 0.45 + 0.45 * stufe(v), 0.7, 0.4, 0.4, 0.9, 0.1, 0.15, 0.4, 0.6, 0.4, 0.5, 0.6, 0.05, 0.5, 1.0, 0.35, 0.9, 0.9, 0.9][v.atk] ?? 0.3;
const nachUnten = (w) => ahead(w, -2.6);
const ANFLUG = new Set([4, 5, 6, 13, 19]);   // diese Muster fliegen erst an (setActive), holen dann aus
let inDerLuft = true;

export const PHOENIX_LOOK = {
  s: 1.15, idle: 'Idle', walk: 'Walk', run: 'Move', air: { idle: 'Fly', walk: 'Fly', run: 'Glide' }, attack: 'Combo', get hit() { return inDerLuft ? 'FlyHit' : 'Hit'; }, hitPause: 3, fall: [0.85, 0.85], death: 'DeathFinal', spawn: 'Rise', bar: 0, bossBar: 8.6,
  attacks: ['Combo', 'Dive', 'FlyVolley', 'FlyRoar', 'FlyBreath', 'FireRing', 'Nova', 'Sow', 'ChargeWind', 'WingStorm', 'TailSwipe', 'Breath', 'Quake', 'SkyFall', 'TakeOff', 'Stagger', 'FeatherStorm', 'Spin', 'SpiritCall', 'Eclipse', 'WingBlades'],
  tick(view, v, dt) {
    todAnpassen(view); inDerLuft = !!v.air; fluss(view, v); warteschlange(v, dt);
    if (!v.azAura || !view.runeFX.live.has(v.azAura)) v.azAura = loop(view, 'phoenixaura', 'area', { at: ort(v, 'Spine'), follow: amRumpf(v), scale: 2.7 * groesse(v) });
    // legt sich im Flug in die Kurve: Neigung aus Drehung und Seitwärtsflug
    const p = v.root.position, y = yaw(v);
    if (v.azP) { let dy = y - v.azP[2]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const t = Math.max(dt, 1e-3), seit = ((p.x - v.azP[0]) * Math.cos(y) - (p.z - v.azP[1]) * Math.sin(y)) / t, soll = v.air && v.st !== 2 ? Math.max(-0.5, Math.min(0.5, -seit * 0.03 - (dy / t) * 0.12)) : 0; v.azN = (v.azN || 0) + (soll - (v.azN || 0)) * Math.min(1, dt * 3); if (v.model?.rotation) v.model.rotation.z = v.azN; }
    v.azP = [p.x, p.z, y];
  },
  fx: {
    wind(view, v) {
      const a = v.atk; wechsel(v, a); if (v.azAtk !== a) v.azHiebe = 0; v.azAtk = a; v.azHolt = true; if (a === 12 && v.azHiebe) return; stoppen(v);
      if (a === 1 || a === 13 || a === 14 || a === 16 || a === 18) v.azFx = [once(view, 'glutfeder', 'cast', { at: ort(v, 'Spine', -1.2, 0.6), dir: ahead(v), follow: amRumpf(v, 0.6, -1.2, ahead), scale: 4.2 })];
      else if (a === 2) v.azFx = [once(view, 'hoellenglut', 'cast', { at: azgorMaul(v, 0.45), follow: folgen(v, 0.45), scale: 1.3 })];
      else if (a === 3) v.azFx = [once(view, 'drachengebruell', 'cast', { at: azgorMaul(v), follow: folgen(v, 0.75, (w) => ahead(w)), dir: ahead(v), scale: 1.8 })];
      else if (a === 4 || a === 11) v.azFx = [once(view, 'hoellenatem', 'cast', { at: azgorMaul(v, 0.55), follow: folgen(v, 0.55), scale: 1.7 })];
      else if (a === 6) spaeter(v, 0.9, () => { if (v.azHolt && v.atk === 6) v.azFx.push(once(view, 'sonnennova', 'cast', { at: ort(v, 'Spine'), follow: amRumpf(v, 0.2, 0.6), scale: 3 })); });   // Laden dauert 1,6 s, Explosion nach 2,5 s
      else if (a === 10) feger(view, v, 0.56, 6.6);
    },
    active(view, v) {
      const a = v.atk; wechsel(v, a); v.azAtk = a; if (ANFLUG.has(a) && !v.azHolt) { if (a === 19) spiele(v, 'Glide', 1.2, false); return; }   // nur der Anflug
      stoppen(v);
      if (a === 0) hieb(view, v, v.azHiebe++ % 2 ? -1 : 1);
      else if (a === 1 || a === 13) v.azFx = [loop(view, 'sturzfeuer', 'flight', { at: ort(v, 'Chest', 0.6), dir: ahead(v, a === 13 ? -3 : -0.15), follow: (f) => { f.root.position.fromArray(ort(v, 'Chest', a === 13 ? 0 : 0.6, a === 13 ? -0.8 : 0)); f.aim?.(ahead(v, a === 13 ? -3 : -0.15)); }, scale: 2.7, life: 3 })];
      else if (a === 2 && !v.azHolt) spiele(v, 'Salvo');   // Salve im Bogenflug
      else if (a === 4) v.azFx = [speien(view, v, nachUnten, [6, 6, 7.5])];
      else if (a === 5 || a === 9) { const n = a === 5 ? (stufe(v) > 1 ? 4 : 3) : 2 + stufe(v), w = a === 5 ? () => once(view, 'drachenhieb', 'impact', { at: ort(v, 'Spine', 0.4), scale: 3 }) : () => sturm(view, v); w(); for (let i = 1; i < n; i++) spaeter(v, i * (a === 5 ? 0.6 : 0.55), w); }
      else if (a === 8) { spiele(v, 'Charge', 2.2, false); v.azFx = [bugwelle(view, v)]; }
      else if (a === 11) v.azFx = [speien(view, v, geradeaus, [9, 8, 9])];
      else if (a === 12) { stampfen(view, v); v.azHiebe++; }
      else if (a === 14) { once(view, 'sturzfeuer', 'impact', { at: amBoden(view, v), scale: 5 }); once(view, 'drachensturz', 'cast', { at: amBoden(view, v), scale: 4 }); }
      else if (a === 18) { v.azFx = [once(view, 'drachengebruell', 'cast', { at: azgorMaul(v), follow: folgen(v, 0.75, (w) => ahead(w, 0.4)), dir: ahead(v, 0.4), scale: 1.8 })]; view.ctx?.shake?.(0.25); }
      else if (a === 20) { const w = (sx) => () => { if (v.atk === 20 && v.st === 3) hieb(view, v, sx); }; w(-1)(); spaeter(v, 0.6, w(1)); spaeter(v, 1.3, () => { w(1)(); w(-1)(); }); }
      else if (a === 17) v.azFx = [loop(view, 'feuerrad', 'area', { at: ort(v, 'Spine'), follow: amRumpf(v), scale: 6.5, life: 3 })];
    },
    end(view, v, prev) {
      const a = v.atk, vorher = v.azAtk; stoppen(v); v.azHolt = false; v.azAtk = null; v.holdT = nachlaufP(v);
      if (a === 0) { treffer(view, v, 4.2, 1.0, 1.6); once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 3.4), scale: 2.4 }); }
      else if (a === 1 && prev === 3) once(view, 'sturzfeuer', 'impact', { at: amBoden(view, v), scale: 3.4 });
      else if (a === 13 && prev === 3) {   // Aufprall; nach dem Sturzflug fängt er sich mit der Landung ab
        once(view, 'sturzfeuer', 'impact', { at: amBoden(view, v), scale: 5 }); once(view, 'drachensturz', 'area', { at: amBoden(view, v), scale: vorher === 1 ? 4 : 5 }); if (vorher === 1) spiele(v, 'Land', 1.2, true, 0.95);
      }
      else if (a === 8) { treffer(view, v, 3.6, 1.4, 2); once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 2), scale: 3 }); }
      else if (a === 10) once(view, 'schwanzfeger', 'impact', { at: at(v, -3, 0.8), scale: 1.4 });
      else if (a === 12) stampfen(view, v);
      else if (a === 16) { const w = () => once(view, 'fluegelsturm', 'area', { at: ort(v, 'Chest', 1), dir: ahead(v, -0.35), scale: 11 }); w(); spaeter(v, 0.6, w); }
    },
  },
};

// ================================================================ Ereignisse
// Sparsamer Glutfleck für die Brille: eine leuchtende Scheibe statt eines bewegten Modells
function scheibe(view, x, y, z, r, d, farbe, deck) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: deck, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.position.set(x, y + 0.02, z); m.renderOrder = 2;
  view.ctx.beams.mesh(m, d, (o, k) => { o.material.opacity = deck * Math.min(1, (1 - k) * 1.8); });
}
// Schatten des herabstürzenden Drachen: weicher dunkler Fleck, der erst mit ihm über den Boden zieht und dann in der Mitte wächst
let SCHATTEN = null;
const schattenNetz = () => {
  if (!SCHATTEN) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 2, 32, 32, 32); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.55, 'rgba(0,0,0,0.75)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); SCHATTEN = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SCHATTEN, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.renderOrder = 1; return m;
};
function schatten(view, ev) {
  const m = schattenNetz(), t0 = view.time; view.scene.add(m);
  const y = boden(view, ev.x, ev.z) + 0.03; m.position.set(ev.x, y, ev.z); m.frustumCulled = false;
  m.onBeforeRender = () => { const k = Math.min(1, (view.time - t0) / ev.d); m.material.opacity = 0.15 + 0.6 * k * k; const s = ev.r * (0.35 + 0.65 * k); m.scale.set(s, 1, s); m.updateMatrixWorld(); };
  setTimeout(() => { view.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }, ev.d * 1000 + 120);
}
export const AZGOR_EVENTS = {
  // Glutfleck nach einer Eruption: Fontäne, dann bleibt der Glutsee ev.d Sekunden stehen (ev.r = Radius)
  l3erupt(view, ev) {
    const y = boden(view, ev.x, ev.z), p = [ev.x, y, ev.z]; once(view, 'lavaeruption', 'impact', { at: p, scale: ev.r }); sfx('fireball');
    if (LEICHT) scheibe(view, ev.x, y, ev.z, ev.r * 0.95, ev.d, 0xff5a14, 0.85); else loop(view, 'lavaeruption', 'area', { at: p, scale: [ev.r, 1, ev.r], life: ev.d });
  },
  // Ansage des Feueratems: Keil am Boden. ev.half = halber Winkel (breite Schwenks aus mehreren Keilen), ev.n = Dauer nach der Ansage
  l3wedge(view, ev) {
    const n = Math.max(1, Math.ceil(ev.half / 0.42 - 0.02)), rand = Math.max(0, ev.half - 0.42); sfx('slamWarn');
    for (let i = 0; i < n; i++) loop(view, 'atembann', 'area', { at: [ev.x, boden(view, ev.x, ev.z) + i * 0.004, ev.z], yaw: ev.a + Math.PI + (n > 1 ? -rand + 2 * rand * i / (n - 1) : 0), scale: [ev.range, 1, ev.range], life: ev.d + (ev.n ?? 1.7) });
  },
  // Ansage einer Eruption. In eruption() statt 'ring' senden: { t: 'fx', k: 'l5riss', x, z, r, d: delay }
  l5riss(view, ev) { if (LEICHT) { view.handle({ ...ev, t: 'fx', k: 'ring' }); return; } once(view, 'lavaeruption', 'cast', { at: [ev.x, boden(view, ev.x, ev.z), ev.z], scale: [ev.r, 1, ev.r], life: ev.d }); },
  // Meteor mit Ansage. In meteors() statt 'meteor' senden: { t: 'fx', k: 'l5meteor', x, z, r, d: delay }
  l5meteor(view, ev) {
    const y = boden(view, ev.x, ev.z), hoch = 16, dauer = Math.min(ev.d, 0.9), ab = ev.d - dauer; let t = 0;
    sfx('meteorCall'); if (LEICHT) view.handle({ ...ev, t: 'fx', k: 'ring' }); else loop(view, 'hoellenmeteor', 'area', { at: [ev.x, y, ev.z], scale: [ev.r, 1, ev.r], life: ev.d });
    loop(view, 'hoellenmeteor', 'flight', { at: [ev.x, y + hoch + 40, ev.z], dir: [0.12, -1, 0.06], scale: ev.r * 0.42, life: ev.d,
      follow: (f, dt) => { t += dt; const k = Math.min(1, Math.max(0, (t - ab) / dauer)); f.root.visible = t >= ab; f.root.position.set(ev.x - (1 - k) * hoch * 0.12, y + (1 - k) * hoch, ev.z - (1 - k) * hoch * 0.06); },
      end: (f) => { f.root.visible = true; sfx('explode'); once(view, 'hoellenmeteor', 'impact', { at: [ev.x, y, ev.z], scale: ev.r }); } });
  },
  // Stufenwechsel beider Formen. Zusätzlich senden: { t: 'fx', k: 'l5phase', x: e.x, z: e.z }
  l5phase(view, ev) { once(view, 'drachengebruell', 'area', { at: [ev.x, boden(view, ev.x, ev.z), ev.z], scale: ev.r || 6 }); },
  // Auftritt des Drachen: sein Schatten wächst auf dem Boden, dann schlägt er ein
  l5schatten(view, ev) { schatten(view, ev); sfx('meteorCall'); },
  l5aufprall(view, ev) { const p = [ev.x, boden(view, ev.x, ev.z), ev.z]; once(view, 'drachensturz', 'cast', { at: p, scale: 5 }); once(view, 'drachensturz', 'area', { at: p, scale: 7 }); once(view, 'sturzfeuer', 'impact', { at: p, scale: 4.5 }); view.ctx?.shake?.(1); sfx('explode'); },
  // Wiedergeburt (ev.d = REBIRTH, 5,4 s): der Drache rollt sich ein und verglüht, die Hülle schließt sich um ihn und platzt
  l5rebirth(view, ev) {
    todAnpassen(view); const y = boden(view, ev.x, ev.z), p = [ev.x, y, ev.z], D = ev.d, S = 3.5; let t = 0, ei = null;
    once(view, 'wiedergeburt', 'cast', { at: p, scale: 3.2, life: D,
      follow: (f, dt) => { t += dt; if (!ei && t > D - 2.7) ei = loop(view, 'wiedergeburt', 'area', { at: p, scale: 0.01, life: 2.7, follow: (g) => { const k = Math.min(1, (t - (D - 2.7)) / 1.1), e = 1 - (1 - k) ** 3; g.root.scale.set(S * (0.75 + 0.25 * e), S * e + 0.01, S * (0.75 + 0.25 * e)); g.root.rotation.y = Math.sin(t * 38) * 0.02 * Math.max(0, t - D + 1.6); } }); },
      end: () => { ei?.stop?.(); once(view, 'wiedergeburt', 'impact', { at: p, scale: 2.6 }); view.ctx?.shake?.(1); sfx('explode'); sfx('portal'); } });
    view.ctx?.shake?.(0.4); sfx('portal');
  },
  // brennender Boden hinter dem Phönix
  l5trail(view, ev) { if (LEICHT) { scheibe(view, ev.x, boden(view, ev.x, ev.z), ev.z, 1.5, ev.d, 0xff6a18, 0.8); return; } loop(view, 'glutspur', 'area', { at: [ev.x, boden(view, ev.x, ev.z), ev.z], scale: [1.6, 1.3, 1.6], life: ev.d }); },
  // Sonnennova: Sonnenrad mit grüner sicherer Mitte (r0 / r1 = 4,6 / 14), dann die Explosion
  l5nova(view, ev) { sfx('slamWarn'); const p = [ev.x, boden(view, ev.x, ev.z), ev.z]; loop(view, 'sonnennova', 'area', { at: p, scale: [ev.r1, ev.r1, ev.r1], life: ev.d, end: () => { once(view, 'sonnennova', 'impact', { at: p, scale: ev.r1 }); view.ctx?.shake?.(0.8); sfx('explode'); } }); },
  // Feuerwelle zum Überspringen: Flammenring, der in ev.d Sekunden bis ev.r läuft
  l5wave(view, ev) { sfx('wave'); const f = once(view, 'feuerkranz', 'area', { at: [ev.x, boden(view, ev.x, ev.z), ev.z], scale: [ev.r, 7, ev.r], life: ev.d }); if (f?.action) f.action.timeScale = 1.6 / ev.d; if (f) { const e = f.end; f.end = (g) => { g.action.timeScale = 1; e?.(g); }; } },
  // Feuertornado als Zugabe: wandert mit ev.vx, ev.vz (m/s), Ansage 1 s. { t: 'fx', k: 'l5tornado', x, z, r, d, vx, vz }
  l5tornado(view, ev) { sfx('slamWarn'); const p = [ev.x, boden(view, ev.x, ev.z), ev.z]; once(view, 'feuertornado', 'cast', { at: p, scale: [ev.r, 1, ev.r], end: () => loop(view, 'feuertornado', 'area', { at: p, scale: ev.r, life: ev.d, follow: (f, dt) => { p[0] += (ev.vx || 0) * dt; p[2] += (ev.vz || 0) * dt; p[1] = boden(view, p[0], p[2]); f.root.position.fromArray(p); }, end: () => once(view, 'feuertornado', 'impact', { at: p, scale: ev.r }) }) }); },
};

// Aufruf in register(), nach registerBossFx(): azgorRegister({ registerLooks, registerFx, registerRuneProj, registerMuster });
export function azgorRegister({ registerLooks, registerFx, registerRuneProj, registerMuster }) {
  registerMuster?.(5, 'sturzschatten', schattenNetz);
  registerLooks?.({ azgor: AZGOR_LOOK, phoenix: PHOENIX_LOOK });
  if (registerFx) for (const [k, f] of Object.entries(AZGOR_EVENTS)) registerFx(k, f);
  registerRuneProj?.('hglut', 'hoellenglut', 1.35, 1.6, 0xff6a20);
  registerRuneProj?.('phglut', 'phoenixglut', 1.3, 1.3, 0xffb040);
  registerRuneProj?.('phkranz', 'phoenixglut', 1.2, 1.2, 0xff9a30);
  registerRuneProj?.('phfeder', 'glutfeder', 1.2, 1.4, 0xffb040);   // für den Federhagel (atk 16), Projektil phfeder dann mit registerProj anlegen
}
// Aufruf in load(): await loadAzgor({ loadCreature }, preloadRunes, { light: istBrille });   (istBrille z. B. lightKits() aus main.js)
export async function loadAzgor({ loadCreature }, preloadRunes, { light = false, base = 'assets' } = {}) {
  LEICHT = light; boltCap.n = light ? 3 : 10; const files = light ? AZGOR_FILES_LIGHT : AZGOR_FILES;
  await Promise.all([...Object.entries(files).map(([k, f]) => loadCreature(k, `${base}/creatures/${f}.glb`)), preloadRunes ? preloadRunes(AZGOR_FX_IDS) : null]);
  // Beide Formen haben dasselbe Skelett (der Phönix trägt nur zusätzlich Federn): Gleitflug und Himmelssturz leiht sich der Lavadrache für seinen Auftritt
  const A = creatures.azgor?.clips, P = creatures.phoenix?.clips; if (A && P) for (const n of ['Glide', 'SkyFall', 'Land']) if (P[n] && !A[n]) A[n] = new THREE.AnimationClip(n, P[n].duration, P[n].tracks.filter(t => !/^Plume/.test(t.name)));
  schuetzen();
}
