// Angriffe der Kohlemine: Effekte (RuneFX eh…) für Morl, die Grubengegner, Fallen und Warnkreise. Ändert keine Spielwerte, nur das Bild.
// Zuordnung und Maße: stages/3-erzherz/Quelle/ANGRIFFE.md. Jeden Effekt gibt es zweimal: <id> für den PC, <id>q für die Quest.
// Fehlt eine Effektdatei, zeigt jedes Ereignis die bisherige schlichte Fassung (Ring, Staub, Funken).
import * as THREE from 'three';
import { preloadRunes, augennah } from './rune-player.js';
import { registerRuneProj } from './rune-bridge.js';
import { sfx } from './audio.js';

const IDS = ['ehhieb', 'ehsprung', 'ehwirbel', 'ehtotenruf', 'ehsteinschlag', 'ehraserei', 'ehschrei', 'ehbann', 'ehgruftschlag', 'ehirrlicht', 'ehstich', 'ehbiss', 'ehschnapp', 'ehdampf', 'ehbruch'];
let LEICHT = false, da = new Set();
const E = (id) => (LEICHT ? id + 'q' : id);
export async function ladeErzkampf(leicht) {
  LEICHT = leicht; const weg = new Set(await preloadRunes(IDS.map(E))); da = new Set(IDS.filter(i => !weg.has(E(i)))); augennah(IDS.map(E));
  if (da.has('ehirrlicht')) registerRuneProj('irrlicht', E('ehirrlicht'), 0.9, 1.2, 0x5affc8);
}

// ---- Hilfen. Auf der Brille höchstens so viele schwere Einschläge zugleich, darüber nur Staub
const DECKEL = { 'ehsteinschlag/impact': 3, 'ehsteinschlag/flight': 4, 'ehtotenruf/impact': 3, 'ehgruftschlag/area': 3, 'ehgruftschlag/impact': 2 };
const kann = (view, id, teil) => da.has(id) && view.runeFX?.has?.(E(id), teil);
function spiel(view, id, teil, o) {
  if (!kann(view, id, teil)) return null; const p = o.at, c = view.ctx.camera.getWorldPosition(new THREE.Vector3()); if (Math.hypot(p[0] - c.x, p[2] - c.z) > 34) return null;   // hinter mehreren Biegungen sieht es niemand
  const max = LEICHT && DECKEL[id + '/' + teil]; if (max) { let n = 0; for (const f of view.runeFX.live) if (f.id === E(id) && f.part === teil) n++; if (n >= max) return null; }
  return view.runeFX.play(E(id), teil, o);
}
const einmal = (view, id, teil, o) => spiel(view, id, teil, { loop: false, ...o }), dauernd = (view, id, teil, o) => spiel(view, id, teil, { loop: true, ...o });
const yaw = (v) => v.root.rotation.y, hinten = (v) => yaw(v) + Math.PI, vorn = (v, dy = 0) => [Math.sin(yaw(v)), dy, Math.cos(yaw(v))];
const bei = (v, d = 0, y = 0) => [v.root.position.x + Math.sin(yaw(v)) * d, v.root.position.y + y, v.root.position.z + Math.cos(yaw(v)) * d];
const grund = (view, x, z) => Math.max(-0.2, view.L.heightAt(x, z)) + 0.03;
const amBoden = (view, v, d = 0) => { const p = bei(v, d); p[1] = grund(view, p[0], p[2]); return p; };
function knochen(v, re) { const k = (v.ehK ||= new Map()), s = re.source; if (!k.has(s)) { let b = null; v.root.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); k.set(s, b); } return k.get(s); }
function ort(v, re, ersatz) { const b = knochen(v, re); if (!b) return ersatz; b.updateWorldMatrix(true, false); const e = b.matrixWorld.elements; return [e[12], e[13], e[14]]; }
const spaeter = (v, t, fn) => (v.ehQ ||= []).push({ t, fn });
export function tick(view, v, dt) { if (!v.ehQ?.length) return; const q = v.ehQ; v.ehQ = []; for (const e of q) { e.t -= dt; if (e.t <= 0) e.fn(); else v.ehQ.push(e); } }
const halten = (v) => { for (const f of v.ehFx || []) f?.stop?.(); v.ehFx = []; };
const sichtbar = (v) => v.root.visible;
const mitgehen = (fn, dir) => (f) => { f.root.position.fromArray(fn()); if (dir) f.aim?.(dir()); };

// ================================================================ Gegner: Ausholen, Zuschlagen, Ende
export const KAMPF = {
  kumpel: { tick, fx: { end(view, v, prev) { if (prev === 3 || v.atk || !sichtbar(v)) return; v.holdT = 0.28; einmal(view, 'ehgruftschlag', 'area', { at: bei(v, 0, 0.8), yaw: hinten(v), scale: 1.8 }); einmal(view, 'ehgruftschlag', 'impact', { at: bei(v, 1.1, 1), yaw: hinten(v) }); } } },
  geist: { tick, fx: {
    wind(view, v) { if (!sichtbar(v) || v.atk) return; halten(v); const wo = () => ort(v, /latern|lamp/i, bei(v, 0.5, 1.15)); v.ehFx = [einmal(view, 'ehirrlicht', 'cast', { at: wo(), follow: mitgehen(wo), scale: 0.8 })]; },
    end(view, v) { halten(v); v.holdT = 0.3; } } },
  skorpion: { tick, fx: {
    wind(view, v) { if (!sichtbar(v)) return; const wo = () => ort(v, /stachel|sting/i, bei(v, 0.1, 1.1)), hin = () => vorn(v, -0.55); v.ehFx = [einmal(view, 'ehstich', 'cast', { at: wo(), dir: hin(), follow: mitgehen(wo, hin), scale: 1.2 })]; },
    end(view, v) { if (!sichtbar(v)) return; v.holdT = 0.3; einmal(view, 'ehstich', 'impact', { at: bei(v, 1.15, 0.35), scale: 0.8 }); } } },
  fledermaus: { tick, fx: {
    wind(view, v) { if (sichtbar(v)) v.ehFx = [einmal(view, 'ehbiss', 'cast', { at: bei(v, 0.4, 1.5), dir: vorn(v), scale: 0.7 })]; },
    end(view, v) { if (sichtbar(v)) { v.holdT = 0.2; einmal(view, 'ehbiss', 'impact', { at: bei(v, 0.8, 1.4), yaw: hinten(v), scale: 0.7 }); } } } },
  mimic: { tick, fx: {
    wind(view, v) { if (sichtbar(v)) einmal(view, 'ehschnapp', 'cast', { at: bei(v, 0.5, 0.6), yaw: hinten(v), scale: 1 }); },
    end(view, v) { if (sichtbar(v)) { v.holdT = 0.35; einmal(view, 'ehschnapp', 'impact', { at: bei(v, 0.9, 0.6), yaw: hinten(v), scale: 1 }); } } } },
  // Morl: atk 0 Hieb, 1 Sprung, 2 Wirbel, 3 Totenruf, 4 Steinschlag, 5 Raserei, 6 Wirbel in Raserei
  waechter: { tick, tod: 3.3, fx: {
    wind(view, v) {
      const a = v.atk; halten(v); v.ehA = a;
      if (a === 2 || a === 6) spaeter(v, 0.45, () => { if (v.ehA === a) v.ehFx.push(dauernd(view, 'ehwirbel', 'area', { at: amBoden(view, v), follow: mitgehen(() => amBoden(view, v)), scale: [4.2, 3, 4.2], life: 0.65 })); });
      else if (a === 3) einmal(view, 'ehtotenruf', 'area', { at: amBoden(view, v), yaw: hinten(v), scale: 4 });
      else if (a === 5) v.ehFx = [einmal(view, 'ehraserei', 'cast', { at: amBoden(view, v), follow: mitgehen(() => amBoden(view, v)), scale: 3.1 })];
    },
    active(view, v) { if (v.atk === 1) einmal(view, 'ehsprung', 'cast', { at: amBoden(view, v), scale: 2 }); },
    end(view, v, prev) {
      const a = v.ehA ?? v.atk; halten(v); v.ehA = null; v.holdT = [0.42, 0.42, 0.6, 0.9, 0.7, 0.85, 1.4][a] ?? 0.3;   // Bewegung nach dem Treffer ausklingen lassen
      if (a === 5) { einmal(view, 'ehraserei', 'area', { at: amBoden(view, v), scale: 6 }); view.ctx?.shake?.(0.6); }
    } } },
};

// ================================================================ Ereignisse. a = Anlass (stein, sprung, wirbel, hieb, falle, tropf, grab, lore …)
const alt = (view, ev, k) => view.handle({ ...ev, t: 'fx', k });
const P = (view, ev) => [ev.x, grund(view, ev.x, ev.z), ev.z];
export const EREIGNISSE = {
  ehring(view, ev) { if (ev.a === 'stein' && kann(view, 'ehsteinschlag', 'area')) { sfx('slamWarn'); dauernd(view, 'ehsteinschlag', 'area', { at: P(view, ev), scale: ev.r, life: ev.d }); return; } if (!kann(view, 'ehbann', 'area')) return alt(view, ev, 'ring'); sfx('slamWarn'); dauernd(view, 'ehbann', 'area', { at: P(view, ev), scale: ev.r, life: ev.d }); },
  ehstein(view, ev) {   // Brocken von der Firste; ohne Effekt fallen die Steine der Welt
    if (!kann(view, 'ehsteinschlag', 'flight')) { view.world.rockfall?.(ev.x, ev.z, ev.d); return; }
    const y = grund(view, ev.x, ev.z), h = Math.min(8, view.L.ceilAt(ev.x, ev.z) - 0.4), fall = 0.45; let t = 0; const f = dauernd(view, 'ehsteinschlag', 'flight', { at: [ev.x, y + h, ev.z], dir: [0, -1, 0], scale: 1.5, life: ev.d, follow: (q, dt) => { t += dt; const k = Math.max(0, (t - ev.d + fall) / fall); q.root.visible = k > 0; q.root.position.set(ev.x, y + 0.4 + (h - 0.4) * (1 - Math.min(1, k) ** 2), ev.z); }, end: (q) => { q.root.visible = true; } }); if (f) f.root.visible = false;
  },
  ehthud(view, ev) {
    const p = P(view, ev), [id, teil, s] = { sprung: ['ehsprung', 'area', ev.r], wirbel: ['ehwirbel', 'impact', ev.r], grab: ['ehtotenruf', 'impact', 1], lore: ['ehbruch', 'impact', 1.5] }[ev.a] || ['ehsteinschlag', 'impact', ev.r];
    if (ev.a === 'klein' || !einmal(view, id, teil, { at: p, scale: s, yaw: ev.x * 3 })) return alt(view, ev, 'thud'); sfx('slam'); if (view.near(new THREE.Vector3(...p), ev.r + 4)) view.ctx.shake(ev.a === 'grab' ? 0.12 : 0.35);
  },
  ehroar(view, ev) { const v = view.enemies.get(view.bossId); if (!v || !einmal(view, 'ehschrei', 'cast', { at: ort(v, /kiefer|jaw|head|kopf/i, bei(v, 0.6, 2.5)), yaw: hinten(v), scale: 1.3 })) return alt(view, ev, 'roar'); einmal(view, 'ehschrei', 'area', { at: amBoden(view, v), scale: 5 }); sfx('ambush'); view.ctx.shake?.(0.3); },
  ehswing(view, ev) { const v = view.enemies.get(view.bossId); if (!v || !einmal(view, 'ehhieb', 'area', { at: bei(v, 0, 0.9), yaw: hinten(v), scale: 3.8 })) return alt(view, ev, 'swing'); einmal(view, 'ehhieb', 'impact', { at: amBoden(view, v, 2.6), yaw: hinten(v), scale: 1.4 }); sfx('fizzle'); view.ctx.shake?.(0.2); },
};
// ---- Fallen der Welt: world3.js ruft das mit dem laufenden View auf
let SICHT = null; export const erzsicht = (view) => { SICHT = view; };
export const dampfstrahl = (at, dir, laenge, vor, dauer) => {   // Zischen, dann der Strahl
  const view = SICHT; if (!view || !kann(view, 'ehdampf', 'area')) return false; const o = { at: at.toArray(), dir: dir.toArray(), scale: laenge }; dauernd(view, 'ehdampf', 'cast', { ...o, scale: Math.min(1.6, laenge), life: vor, end: () => { if (SICHT === view) dauernd(view, 'ehdampf', 'area', { ...o, life: dauer }); } }); return true;
};
export const bruchwolke = (x, z, r, lore = false) => (SICHT ? !!einmal(SICHT, 'ehbruch', lore ? 'impact' : 'area', { at: [x, 0.02, z], scale: r }) : false);
