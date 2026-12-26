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
import { drachenhaut, hautSetzen, haken, Rauch, Spuren } from './drachenhaut.js';

let LEICHT = false;   // Quest-Fassung (setzt loadAzgor)

export const AZGOR_FILES = { azgor: 'Azgoroth', phoenix: 'AzgorothPhoenix' };                   // volle Auflösung
export const AZGOR_FILES_LIGHT = { azgor: 'AzgorothQuest', phoenix: 'AzgorothPhoenixQuest' };   // Brille: gleiche Knochen und Clips
export const AZGOR_FX_IDS = ['drachenhieb', 'drachensturz', 'hoellenglut', 'hoellenatem', 'lavaeruption', 'hoellenmeteor', 'drachengebruell', 'atembann',
  'schwanzfeger', 'fluegelsturm', 'erdriss', 'glutspur', 'wiedergeburt', 'phoenixaura', 'glutfeder', 'sturzfeuer', 'feuerkranz', 'phoenixrad', 'feuertornado',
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

export function knochen(v, name) { const k = (v.azK ||= {}); if (!k[name]) v.root.traverse((o) => { if (o.name === name) k[name] = o; }); return k[name]; }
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
// ================================================================ Lebendige Haltung
// Haut (Hitze, Glut im Hals), Kopf und Hals folgen dem Spieler, Rauch und Lichtspuren. Läuft in tick(), nach der Bewegung dieses Bildes.
const HALS = ['Neck1', 'Neck2', 'Neck3', 'Neck4', 'Neck5', 'Head'], ANTEIL = [0.10, 0.14, 0.17, 0.19, 0.19, 0.21];
const FEUERATEM = { azgor: { 2: 0.8, 4: 1.05, 11: 0.9, 13: 0.8, 20: 1.0, 21: 0.8, 22: 0.9 }, phoenix: { 2: 0.55, 4: 1.25, 11: 1.1, 28: 4.6 } };   // Angriffe mit Feuer aus dem Maul: so lange steigt die Glut im Hals
const tQ = new THREE.Quaternion(), tQ2 = new THREE.Quaternion(), tV = new THREE.Vector3(), tV2 = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);
const naeher = (a, b, k) => a + (b - a) * Math.min(1, k), rund = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Dreht den Hals zusätzlich zur Bewegung: gier und neig in der Welt, verteilt auf sechs Gelenke. Hat die Bewegung einen Knochen in diesem Bild
// nicht neu gesetzt (stehende Spur), zählt die gemerkte Lage, sonst würde sich die Drehung aufschaukeln.
function halsDrehen(v, gier, neig) {
  const K = (v.azHals ||= HALS.map(n => { const b = knochen(v, n); return b && { b, roh: b.quaternion.clone(), ist: new THREE.Quaternion(9, 9, 9, 9) }; }).filter(Boolean)); if (!K.length) return;
  for (const k of K) { if (!k.b.quaternion.equals(k.ist)) k.roh.copy(k.b.quaternion); k.b.quaternion.copy(k.roh); }
  if (Math.abs(gier) + Math.abs(neig) > 0.004) { K[0].b.parent.updateWorldMatrix(true, false); const y = yaw(v); tV2.set(Math.cos(y), 0, -Math.sin(y));
    K.forEach((k, i) => { k.b.parent.getWorldQuaternion(tQ); tQ2.setFromAxisAngle(HOCH, gier * ANTEIL[i]).multiply(new THREE.Quaternion().setFromAxisAngle(tV2, neig * ANTEIL[i])); k.b.quaternion.premultiply(tQ.clone().invert().multiply(tQ2).multiply(tQ)); k.b.updateMatrix(); k.b.matrixWorld.multiplyMatrices(k.b.parent.matrixWorld, k.b.matrix); }); }
  for (const k of K) k.ist.copy(k.b.quaternion);
}
const SCHLOTE = [[0.403, 3.72, 0.602], [0.613, 3.55, 0.155], [0.414, 3.38, -0.001]].flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]);
const SPITZEN = { azgor: [['Finger1bL', [8.6, 3.46, -0.28]], ['Finger1bR', [-8.6, 3.46, -0.28]], ['Finger2bL', null], ['Finger2bR', null]], phoenix: [['Finger1bL', [7.85, 3.8, 0.05]], ['Finger1bR', [-7.85, 3.8, 0.05]], ['Finger3bL', null], ['Finger3bR', null], ['PlumeT0_5', null], ['PlumeT1_5L', null], ['PlumeT1_5R', null]] };
function punkte(v, liste) { const q = creatures[v.key].scene; return liste.map(([n, p]) => { if (p) return haken(q, v.root, n, p); const b = knochen(v, n); return b && { b, hole: (z) => z.setFromMatrixPosition(b.matrixWorld) }; }).filter(Boolean); }
// Rauch und Spuren leben in der Szene; bleibt tick() aus (besiegt, Ebene verlassen), räumen sie sich selbst weg
function beiwerk(view, v) {
  if (v.azWerk) return v.azWerk; const phx = v.key === 'phoenix', w = v.azWerk = { spitzen: punkte(v, SPITZEN[v.key]), P: [], puff: 0, nr: 0, zuletzt: performance.now() };
  if (!phx) { w.schlote = punkte(v, SCHLOTE.map(p => ['Chest', p])); w.rauch = new Rauch(view.scene, LEICHT ? 22 : 60); }
  w.spuren = new Spuren(view.scene, w.spitzen.length, phx ? { n: LEICHT ? 14 : 28, dauer: 0.6, breit: 0.34, innen: 0xffa83c, aussen: 0xe02800 } : { n: LEICHT ? 12 : 22, dauer: 0.45, breit: 0.24, innen: 0xff9030, aussen: 0xc01c00 }); w.P = w.spitzen.map(() => new THREE.Vector3());
  const uhr = setInterval(() => { if (performance.now() - w.zuletzt < 900) return; clearInterval(uhr); w.rauch?.weg(); w.spuren.weg(); if (v.azWerk === w) v.azWerk = null; }, 400); return w;
}
// zorn: 0..1 (Stufe des Kampfs), flug: 0..1 (Lichtspuren), versatz: um so viel ist der Rumpf aus der Blickrichtung gedreht
function lebe(view, v, dt, zorn, flug, versatz = 0) {
  const a = v.atk, spricht = v.st === 2 || v.st === 3, atem = FEUERATEM[v.key][a];
  // Glut im Hals: steigt beim Ausholen von der Brust ins Maul, bleibt dort beim Speien, verglimmt danach
  if (v.st === 2 && atem) { v.azLage = Math.min(1, (v.azLage ?? 0) + dt / atem); v.azKraft = naeher(v.azKraft || 0, 1.15, dt * 5); }
  else if (v.st === 3 && atem) { v.azLage = 1; v.azKraft = naeher(v.azKraft || 0, 1.5, dt * 6); }
  else { v.azKraft = naeher(v.azKraft || 0, 0, dt * 3.2); if (v.azKraft < 0.03) v.azLage = 0; }
  v.azHitze = naeher(v.azHitze ?? zorn, Math.min(1, zorn + (v.st === 2 ? 0.14 : v.st === 3 ? 0.22 : 0)), dt * 1.8); v.azTreff = v.flashT > 0 ? 1 : Math.max(0, (v.azTreff || 0) - dt * 3.2);   // Treffer: die Glut unter der Haut flackert auf
  hautSetzen(v, Math.min(1.15, v.azHitze + 0.35 * v.azTreff), v.azLage || 0, v.azKraft);
  // Blick: Kopf und Hals drehen zum Spieler vor dem Bildschirm bzw. in der Brille, sofern er halbwegs vorn steht
  let gier = -versatz, neig = 0; const cam = view.ctx?.camera, kopf = knochen(v, 'Head');
  if (cam && kopf && !v.dead && v.st !== 5) { cam.getWorldPosition(tV); tV2.setFromMatrixPosition(kopf.matrixWorld); const dx = tV.x - v.root.position.x, dz = tV.z - v.root.position.z, d = Math.hypot(dx, dz), w = rund(Math.atan2(dx, dz) - yaw(v)); if (d > 2.5 && d < 45 && Math.abs(w) < 1.35) { gier += Math.max(-0.75, Math.min(0.75, w)); neig = Math.max(-0.35, Math.min(0.75, Math.atan2(tV2.y - tV.y, Math.max(3, d - 3.4 * groesse(v))) * 0.8)); } }
  const frei = spricht ? 0.25 : v.holdT > 0 ? 0.45 : 1; v.azGier = naeher(v.azGier || 0, gier * frei, dt * 3.4); v.azNeig = naeher(v.azNeig || 0, neig * frei, dt * 3.4); halsDrehen(v, v.azGier, v.azNeig);
  // Rauch und Spuren
  const w = beiwerk(view, v); w.zuletzt = performance.now(); w.spitzen.forEach((p, i) => { p.b.updateWorldMatrix(true, false); p.hole(w.P[i]); }); w.spuren.update(dt, w.P, flug);
  if (w.rauch) { w.puff -= dt * (1 + 1.6 * zorn + (v.st === 2 ? 1.5 : 0)); if (w.puff <= 0 && v.root.visible && w.schlote.length) { w.puff = LEICHT ? 0.30 : 0.13; const h = w.schlote[w.nr++ % w.schlote.length]; h.b.updateWorldMatrix(true, false); h.hole(tV); const y = yaw(v); w.rauch.puste(tV, [(Math.random() - 0.5) * 0.5 - Math.sin(y) * 0.5, 1.3 + Math.random() * 0.9, (Math.random() - 0.5) * 0.5 - Math.cos(y) * 0.5], 0.34 + Math.random() * 0.28, 1.7 + Math.random() * 1.1); if (w.nr % 3 === 0) view.ctx?.fx?.emit(tV, LEICHT ? 1 : 3, 0xff7a24, { speed: 1.3, life: 1.3, gravity: -0.8, spread: 0.6, dir: new THREE.Vector3(0, 1.4, 0) }); } w.rauch.update(dt); }
}
// Schritt und Boden passen zusammen: Gehen 1,45 m/s, Laufen 3,5 m/s bei Größe 1
function schritt(v) { const c = v.cur, g = c && (c === v.actions.Walk ? 1.45 : c === v.actions.Move ? 3.5 : 0); if (g) c.timeScale = Math.max(0.55, Math.min(1.7, (v.gehT || 0) / groesse(v) / g)); }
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
// view.js beginnt die Bewegung bei jedem neuen Ausholen von vorn. Manche Angriffe holen aber mitten in ihrer Bewegung (wieder) aus: nach dem Anflug
// (ab = Stelle im Clip, an der der Anflug endet) oder zwischen den Hieben einer Folge (true = dort weiter, wo die Bewegung gerade steht)
const WEITER = { azgor: { 8: true }, phoenix: { 0: true, 4: 0.96, 5: 1.08, 6: 1.08, 12: true, 13: 1.2, 21: true, 23: true, 28: true } };
function weiter(v, a) { const w = WEITER[v.key][a], c = v.look.attacks[a], t = v.cur?.getClip().name === c ? v.cur.time : 0; if (!w || v.azAtk !== a || !t) return; const ab = w === true ? t : w; if (ab < v.cur.getClip().duration - 0.5) spiele(v, c, 1.2, true, ab); }
function fluss(view, v) {
  if ((v.st === 2 || v.st === 3) && v.azAtk != null && v.atk !== v.azAtk) { v.azAtk = v.atk; stoppen(v); const c = v.look.attacks[v.atk]; if (c && !v.azClip) spiele(v, c); }
  if (v.azClip) { const [c, sp, einmal, ab] = v.azClip; v.azClip = null; view.play?.(v, c, 0.12, einmal, sp); if (ab && v.cur) { v.cur.time = ab; v.mixer.update(0); } }
}

// ================================================================ Erste Form: Lavadrache
// atk wie in level5.js: 0 Hieb, 1 Sprung, 2 Glutbälle, 3 Ruf/Eruption/Meteore, 4 Feueratem, 5 Schwanzfeger, 6 Lavaspur
// 19 Schwanzspeer, 20 Lavastrom, 21 Einatmen (Sog, dann Biss), 22 Feuerring auf den Hinterbeinen, 23 Abtauchen in die Lava, 24 Auftauchen, 25 Kataklysmus
// (19 bis 25: Bewegungen für höhere Schwierigkeitsgrade, Ausholzeiten unten; Spiellogik und eigene Effekte setzt die Ebene)
// Zugaben mit fertiger Bewegung und fertigem Effekt, noch ohne Spiellogik: 7 Biss, 8 Krallenfolge, 9 Flügelsturm, 10 Sturmlauf, 11 Feuerwalze
// Ausholzeiten in Sekunden, bei denen Bewegung und Treffer zusammenfallen (Abspielrate 1,2):
export const AZGOR_ZEITEN = {
  azgor: { 0: 0.65, 1: 0.75, 2: 0.8, 3: 1.0, 4: 1.05, 5: 0.95, 6: 0.7, 7: 0.45, 8: 0.7, 9: 0.8, 10: 1.0, 11: 0.9, 12: 1.15, 13: 0.8, 14: 0.9, 19: 1.1, 20: 1.0, 21: 0.8, 22: 0.9, 23: 0.7, 24: 0.7, 25: 1.8 },
  // 19 bis 25 laufen mit Rate 1,0 (TEMPO). 20: strömt 1,2 s · 21: Sog 1,8 s, Biss 0,2 s danach · 22: speit 2,4 s · 25: Schläge bei 1,8 / 2,8 / 3,8 s
  // 12: weitere Schläge im Abstand von 1,0 s · 14: danach 3,6 s in der Schale, sie platzt mit 16 oder bricht vorher (15 benommen)
  // 8: im Takt von claw() (0,7 s, dann je 0,2 s nachsetzen + 0,45 s) · 9: zweiter Schlag 0,55 s später · 10: danach aktiv wie charge()
  // 11: danach 1,35 s aktiv, der Kopf schwenkt selbst von rechts nach links (±0,85 rad), e.rot bleibt stehen
  phoenix: { 0: 0.7, 1: 1.15, 2: 0.55, 3: 1.0, 4: 1.25, 5: 0.7, 6: 2.5, 8: 1.0, 9: 0.7, 10: 0.85, 11: 1.1, 12: 0.75, 13: 0.75, 14: 0.85, 16: 0.7, 17: 0.6, 18: 0.9, 19: 3.45, 20: 0.65, 21: 0.9, 22: 2.2, 23: 1.2, 25: 0.3, 26: 1.2, 28: 5.0 },
  // 21 bis 28 laufen mit Rate 1,0. 21: Krallen am Boden 1,1 s · 23: danach 24 in Schleife (Sonnenei), 25 sprengt es · 27: Kreisflug, Schleife
  // 18: Geister lösen sich im Abstand von 0,62 s · 19: vorher 0,9 s Anflug · 20: zweiter Hieb 0,6 s, beide Schwingen 1,3 s danach
  // Zugaben: 16 Federhagel (zweiter Schlag 0,6 s später, Projektil phfeder), 17 Feuerrad (danach 0,9 s aktiv)
};
// Abspielrate je Bewegung (sonst 1,2) und Bewegungen, die in Schleife laufen
const TEMPO = { TailSpear: 1, LavaVomit: 1, Inhale: 1, RingBreath: 1, DiveLava: 1, EmergeLava: 1, Cataclysm: 1, TalonRake: 1, HelixDive: 1, SunEgg: 1, SunEggLoop: 1, SunEggBurst: 1, MirrorFlight: 1, RimStorm: 1, Supernova: 1 }, SCHLEIFE = { SunEggLoop: 1, RimStorm: 1 };
// view.js startet Angriffsbewegungen mit 1,2: hier auf die eigene Rate gestellt
const takt = (v) => { const n = v.cur?.getClip().name, t = TEMPO[n]; if (!t || v.azTakt === v.cur) { if (!t) v.azTakt = null; return; } v.azTakt = v.cur; v.cur.timeScale = t; if (SCHLEIFE[n]) v.cur.setLoop(THREE.LoopRepeat, Infinity); };
// Nachlauf in Sekunden: so lange bleibt die Bewegung nach dem Treffer noch zu sehen. view.js würde sonst sofort auf Idle wechseln.
const wechsel = (v, a) => { if (v.azAtk != null && v.azAtk !== a && v.look.attacks[a]) spiele(v, v.look.attacks[a]); };
const nachlaufA = (v) => (v.atk === 2 && v.hp < 66 ? 0.85 : [0.5, 0.6, 0.4, 0.6, 0.4, 0.6, 0.6, 0.5, 0.45, 1.0, 0.2, 0.5, 0.35, 1.0, 0, 0.5, 0.4, 0.3, 0.6, 1.0, 0.4, 0.35, 0.3, 6, 1.0, 1.0][v.atk] ?? 0.3);   // 23: bleibt in der Lava, bis er mit 24 auftaucht

const hieb = (view, v, sx = 1) => (sfx('fizzle'), 0) || once(view, 'drachenhieb', 'area', { at: at(v, 0, 0.6), yaw: yaw(v) + Math.PI, scale: [4.5 * sx, 4.5, 4.5] });
const treffer = (view, v, d, y, s = 1.2) => once(view, 'drachenhieb', 'impact', { at: at(v, d, y), scale: s });
const feger = (view, v, t, r) => spaeter(v, t, () => once(view, 'schwanzfeger', 'area', { at: amBoden(view, v), yaw: yaw(v), scale: r }));
const sturm = (view, v) => (sfx('missile'), 0) || once(view, 'fluegelsturm', 'area', { at: amBoden(view, v, 1), yaw: yaw(v) + Math.PI, scale: 12 });
const bugwelle = (view, v) => loop(view, 'glutspur', 'cast', { at: at(v, 3, 0.4), dir: ahead(v), follow: (f) => { f.root.position.fromArray(at(v, 3, 0.4)); f.aim?.(ahead(v)); }, scale: 2.2, life: 4 });
// Der Feuerstrahl trifft gut sechs Meter vor dem Maul den Boden: So zieht er durch die angesagte Fläche und nicht über die Köpfe der Spieler hinweg
const neige = (w, weit) => Math.max(0.14, (azgorMaul(w)[1] - w.root.position.y - 0.8) / weit), geradeaus = (w) => ahead(w, -neige(w, 6.4));
const blick = (w) => { const [x, , z] = azgorBlick(w), l = Math.hypot(x, z) || 1; return [x / l, -neige(w, 7), z / l]; };
const speien = (view, v, dir, scale) => (sfx('fireball'), 0) || loop(view, 'hoellenatem', 'area', { at: azgorMaul(v), dir: dir(v), follow: folgen(v, 0.75, dir), scale, life: 3 });
// Glutstrom im Feueratem: dichte Flammen vom Maul bis auf den Boden, die dort nach oben weglecken. auf der Brille etwas dünner
const GLUTFARBEN = [0xffd070, 0xff9a30, 0xff6a18, 0xe03a0c], glutV = new THREE.Vector3(), glutD = new THREE.Vector3();
function glutstrom(view, v, dt, dir) {
  if (v.st !== 3) { v.azGlut = 0; return; } v.azGlut = (v.azGlut || 0) + dt; const fx = view.ctx?.fx; if (!fx?.big) return; const takt = LEICHT ? 0.045 : 0.03;
  while (v.azGlut > takt) { v.azGlut -= takt; const m = azgorMaul(v, 0.9), d = dir(v), l = Math.hypot(...d) || 1, w = (Math.random() - 0.5) * 0.36, c = Math.cos(w), s = Math.sin(w);
    glutV.fromArray(m); glutD.set((d[0] * c + d[2] * s) / l, d[1] / l, (d[2] * c - d[0] * s) / l);
    fx.big.emit(glutV, 2, GLUTFARBEN[Math.random() * 4 | 0], { speed: 11, dir: glutD, spread: 0.09, life: 0.95, gravity: -2.6, drag: 0.55, jitter: 0.3 });
    fx.emit(glutV, 3, GLUTFARBEN[Math.random() * 3 | 0], { speed: 12, dir: glutD, spread: 0.13, life: 1.0, gravity: -1.5, drag: 0.5, jitter: 0.3 });
    for (let i = 0; i < 5; i++) { const g = Math.atan2(d[0], d[2]) + (Math.random() - 0.5) * 0.72, r = 2.5 + Math.sqrt(Math.random()) * 10, x = v.root.position.x + Math.sin(g) * r, z = v.root.position.z + Math.cos(g) * r;
      glutV.set(x, boden(view, x, z) + 0.12, z); glutD.set(0, 1, 0); fx.big.emit(glutV, 2, GLUTFARBEN[Math.random() * 4 | 0], { speed: 1.6, dir: glutD, spread: 0.3, life: 0.9, gravity: -1.2, drag: 0.8, jitter: 0.4 }); } }
}
const stampfen = (view, v, r = 3) => { once(view, 'drachensturz', 'cast', { at: amBoden(view, v, 1.6), scale: r }); once(view, 'drachensturz', 'area', { at: amBoden(view, v, 0.6), scale: r * 1.1 }); };

export const AZGOR_LOOK = {
  s: 1, idle: 'Idle', walk: 'Walk', run: 'Move', attack: 'Attack', hit: 'Hit', hitPause: 3, treffer: [0.040, 0.010, 0.002], fall: [0, 0.35], death: 'Rebirth', bar: 0, bossBar: 6.4,
  attacks: ['Attack', 'Leap', 'Volley', 'Roar', 'Breath', 'TailSwipe', 'Stomp', 'Bite', 'Combo', 'WingGust', 'ChargeWind', 'BreathSweep', 'Cleave', 'SpearCast', 'Shell', 'Stagger', 'ShellBurst', 'Glide', 'SkyFall',   // 17 und 18: Auftritt
    'TailSpear', 'LavaVomit', 'Inhale', 'RingBreath', 'DiveLava', 'EmergeLava', 'Cataclysm'],
  tick(view, v, dt) {
    todAnpassen(view); fluss(view, v); takt(v); schritt(v); warteschlange(v, dt); lebe(view, v, dt, v.hp < 33 ? 1 : v.hp < 66 ? 0.55 : 0.12, (v.st === 3 && (v.atk === 1 || v.atk === 10 || v.atk === 17)) || (v.atk === 18 && v.st > 1 && v.st < 4) || (v.atk === 9 && v.st < 4 && v.st > 1) ? 1 : 0); const m = v.model?.rotation; if (!m) return;
    if (v.atk === 4 || v.atk === 11) glutstrom(view, v, dt, v.atk === 4 ? geradeaus : blick);
    const p = v.root.position, y = yaw(v); if (v.azP && v.atk === 17 && v.st === 3) { let dy = y - v.azP; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.azN = (v.azN || 0) + (Math.max(-0.7, Math.min(0.7, -dy / Math.max(dt, 1e-3) * 0.45)) - (v.azN || 0)) * Math.min(1, dt * 3); } else v.azN = (v.azN || 0) * Math.max(0, 1 - dt * 8);
    m.z = Math.abs(v.azN) > 0.002 ? v.azN : 0; v.azP = y;
  },
  fx: {
    wind(view, v) {
      const a = v.atk; weiter(v, a); wechsel(v, a); if (a !== 8 || v.azAtk !== 8) v.azHiebe = 0; v.azAtk = a; stoppen(v);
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
      else if (a === 4 || a === 11) { stoppen(v); v.azFx = [speien(view, v, a === 4 ? geradeaus : blick, a === 4 ? [11, 9, 9.6] : [7.5, 7, 10])]; }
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
// 8 Sturmlauf, 9 Flügelsturm, 10 Schwanzfeger, 11 Feueratem am Boden, 12 Stampfer, 13 Himmelssturz/Landung, 14 Abheben, 15 benommen, 21 Krallenzug, 22 Schraubensturz,
// 23 Sonnenei schließen, 24 Sonnenei (Schleife), 25 Sonnenei platzt, 26 Spiegelflug, 27 Kreissturm am Rand (Schleife), 28 Supernova
const stufe = (v) => (v.hp < 30 ? 2 : v.hp < 62 ? 1 : 0);
const nachlaufP = (v) => [0.45, 0.6, 0.45 + 0.45 * stufe(v), 0.7, 0.4, 0.4, 0.9, 0.1, 0.15, 0.4, 0.6, 0.4, 0.5, 0.6, 0.05, 0.5, 1.0, 0.35, 0.9, 0.9, 0.9, 0.4, 0.6, 0.4, 0.2, 1.0, 0.8, 0, 1.0][v.atk] ?? 0.3;
const nachUnten = (w) => ahead(w, -2.6);
const ANFLUG = new Set([4, 5, 6, 13, 19, 21, 23, 28]);   // diese Muster fliegen erst an (setActive), holen dann aus
let inDerLuft = true, FLUG = 'Hover';
// Flugstil nach der wirklichen Bewegung: steht er in der Luft oder weicht er seitlich aus, rüttelt er aufgerichtet; mit Fahrt nach vorn fliegt er
// gestreckt; in engen Kurven legt er sich hinein. Der Rumpf dreht sich dabei in die Flugrichtung, der Kopf bleibt beim Spieler (lebe).
function flugstil(v, dt) {
  const p = v.root.position, y = yaw(v), t = Math.max(dt, 1e-3), P = v.azP || [p.x, p.z, y]; let vx = (p.x - P[0]) / t, vz = (p.z - P[1]) / t; const dy = rund(y - P[2]) / t; v.azP = [p.x, p.z, y];
  v.azV ||= [0, 0, 0]; v.azV[0] = naeher(v.azV[0], vx, dt * 5); v.azV[1] = naeher(v.azV[1], vz, dt * 5); v.azV[2] = naeher(v.azV[2], dy, dt * 4); [vx, vz] = v.azV; const tempo = Math.hypot(vx, vz), los = !v.air || v.st === 2 || v.st === 3 || v.holdT > 0, w = tempo > 1.5 ? rund(Math.atan2(vx, vz) - y) : 0;
  // so weit dreht sich der Rumpf in die Flugrichtung; rückwärts bleibt er zum Spieler gewandt
  const soll = los ? 0 : Math.max(-1.15, Math.min(1.15, w * (Math.abs(w) > 2.2 ? 0 : 1))) * Math.min(1, tempo / 5); v.azVersatz = naeher(v.azVersatz || 0, soll, dt * 2.6);
  const vorn = tempo * Math.cos(w - v.azVersatz), dreht = v.azV[2] + (soll - v.azVersatz) * 1.2; v.azStilT = (v.azStilT || 0) - dt;
  if (v.azStilT <= 0) { const neu = vorn > 5.5 ? (dreht > 0.55 ? 'FlyTurnL' : dreht < -0.55 ? 'FlyTurnR' : 'Fly') : vorn < 3.6 ? 'Hover' : FLUG === 'Hover' ? 'Hover' : 'Fly'; if (neu !== FLUG) { FLUG = neu; v.azStilT = 0.7; } }
  const kurve = /^FlyTurn/.test(FLUG) ? 0.3 : 1; v.azN = naeher(v.azN || 0, los ? 0 : Math.max(-0.45, Math.min(0.45, -(tempo * Math.sin(w - v.azVersatz)) * 0.03 - dreht * 0.16)) * kurve, dt * 3); if (v.model?.rotation) { v.model.rotation.z = v.azN; v.model.rotation.y = v.azVersatz; } return tempo;
}

export const PHOENIX_LOOK = {
  s: 1.15, treffer: [0.045, 0.018, 0.003], idle: 'Idle', walk: 'Walk', run: 'Move', air: { get idle() { return FLUG; }, get walk() { return FLUG; }, get run() { return FLUG === 'Fly' ? 'Glide' : FLUG; } }, attack: 'Combo', get hit() { return inDerLuft ? 'FlyHit' : 'Hit'; }, hitPause: 3, fall: [0.85, 0.85], death: 'DeathFinal', spawn: 'Rise', bar: 0, bossBar: 8.6,
  attacks: ['Combo', 'Dive', 'FlyVolley', 'FlyRoar', 'FlyBreath', 'FireRing', 'Nova', 'Sow', 'ChargeWind', 'WingStorm', 'TailSwipe', 'Breath', 'Quake', 'SkyFall', 'TakeOff', 'Stagger', 'FeatherStorm', 'Spin', 'SpiritCall', 'Eclipse', 'WingBlades',
    'TalonRake', 'HelixDive', 'SunEgg', 'SunEggLoop', 'SunEggBurst', 'MirrorFlight', 'RimStorm', 'Supernova'],
  tick(view, v, dt) {
    todAnpassen(view); inDerLuft = !!v.air; fluss(view, v); takt(v); schritt(v); warteschlange(v, dt); const tempo = flugstil(v, dt);
    if (!v.azAura || !view.runeFX.live.has(v.azAura)) v.azAura = loop(view, 'phoenixaura', 'area', { at: ort(v, 'Spine'), follow: amRumpf(v), scale: 2.7 * groesse(v) });
    if (v.atk === 11) glutstrom(view, v, dt, geradeaus);
    lebe(view, v, dt, stufe(v) / 2 * 0.9 + 0.1, v.air ? Math.min(0.9, Math.max(0, tempo - 1.5) * 0.12) : v.st === 3 && v.atk === 8 ? 1 : 0, v.azVersatz);
  },
  fx: {
    wind(view, v) {
      const a = v.atk; weiter(v, a); wechsel(v, a); if (v.azAtk !== a) v.azHiebe = 0; v.azAtk = a; v.azHolt = true; if (a === 12 && v.azHiebe) return; stoppen(v);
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
      else if (a === 17) v.azFx = [loop(view, 'phoenixrad', 'area', { at: ort(v, 'Spine'), follow: amRumpf(v), scale: 6.5, life: 3 })];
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
// Sparsamer Glutfleck für die Brille: erstarrte Kruste mit glühenden Rissen, eine Scheibe mit einem gemalten Bild statt eines bewegten Modells
let GLUTBILD = null, GLUTNETZ = null;
const glutbild = () => {
  if (GLUTBILD) return GLUTBILD; const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), D = g.createImageData(n, n), P = []; let s = 7; const z = () => (s = s * 16807 % 2147483647) / 2147483647, w = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < 46; i++) P.push([z() * n, z() * n]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 1e9, b = 1e9; const X = x + 2.4 * Math.sin(y * 0.31), Y = y + 2.4 * Math.sin(x * 0.27); for (const [p, q] of P) { const d = Math.hypot(X - p, Y - q); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const u = x - 63.5, v = y - 63.5, r = Math.hypot(u, v) / 64, f = Math.atan2(v, u), rand = 0.9 + 0.05 * Math.sin(f * 5 + 1) + 0.035 * Math.sin(f * 11), h = Math.min(1, w(5, 0.4, b - a) * (1.05 - 0.55 * r) + w(0.55, 0, r) * 0.42), k = (y * n + x) * 4;
    D.data[k] = 46 + 209 * w(0, 0.45, h); D.data[k + 1] = 12 + 88 * w(0.15, 0.65, h) + 108 * w(0.6, 1.05, h); D.data[k + 2] = 8 + 12 * w(0.3, 0.7, h) + 60 * w(0.8, 1.05, h); D.data[k + 3] = 255 * w(rand, rand - 0.12, r);
  }
  g.putImageData(D, 0, 0); GLUTBILD = new THREE.CanvasTexture(c); GLUTBILD.colorSpace = THREE.SRGBColorSpace; return GLUTBILD;
};
function scheibe(view, x, y, z, r, d, farbe, deck) {
  const m = new THREE.Mesh(GLUTNETZ ||= new THREE.CircleGeometry(1.08, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glutbild(), transparent: true, opacity: 0, depthWrite: false, fog: false })); m.position.set(x, y + 0.02 + (x * 7.3 + z * 3.1 & 7) * 0.002, z); m.rotation.y = x * 5 + z * 3; m.scale.setScalar(r); m.renderOrder = 2;
  view.ctx.beams.mesh(m, d, (o, k) => { o.material.opacity = Math.min(1, k * 14, (1 - k) * 2.6); o.material.color.setScalar((0.98 + 0.12 * Math.sin(k * d * 5)) * (1 - 0.5 * k)); });   // pulst und kühlt aus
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
  LEICHT = light; if (light) glutbild(); boltCap.n = light ? 3 : 10; const files = light ? AZGOR_FILES_LIGHT : AZGOR_FILES;
  await Promise.all([...Object.entries(files).map(([k, f]) => loadCreature(k, `${base}/creatures/${f}.glb`)), preloadRunes ? preloadRunes(AZGOR_FX_IDS) : null]);
for (const k in files) if (creatures[k]) creatures[k].stoff = drachenhaut(k, light);   // fließende Lava und Flammen im Gefieder
  schuetzen();
}
