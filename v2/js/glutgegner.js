// Gegner des Höllenschlunds in der Glutthron-Fassung: Modelle, Bewegungen und Angriffseffekte (RuneFX gt_…). Werte und Verhalten stehen in level5.js.
// Das Bodenzeichen des Magmaschlägers zeigt genau die Trefferfläche: Radius range + 0,5 m um ihn herum.
//   Glutkobold: Glutdreizack · Höllenhund: Glutbiss · Magmaschläger: Glutmal und Magmafaust · Glutkobra: Glutnatter · Sonnenauge: Splittersonne
import { LAVA_Y } from './layout5.js';
import { augennah } from './rune-player.js';

export const GT_FX_IDS = ['gt_dreizack', 'gt_biss', 'gt_faust', 'gt_natter', 'gt_sonne', 'gt_mal'];
let leicht = false;
const yaw = (v) => v.root.rotation.y, vorn = (v, y = 0) => [Math.sin(yaw(v)), y, Math.cos(yaw(v))], am = (v, d, y, s = 0) => { const p = v.root.position, a = yaw(v); return [p.x + Math.sin(a) * d + Math.cos(a) * s, p.y + y, p.z + Math.cos(a) * d - Math.sin(a) * s]; };
const boden = (view, v, d = 0) => { const p = am(v, d, 0); p[1] = Math.max(LAVA_Y, view.L.heightAt(p[0], p[2])) + 0.03; return p; };
// spielt einen Effekt einmal; zu viele gleiche zur selben Zeit bleiben weg (Brille: 2, Rechner: 6)
function wirke(view, id, teil, opt, dauer) { let n = 0; for (const f of view.runeFX.live) if (f.id === id && f.part === teil) n++; return n >= (leicht ? 2 : 6) ? null : view.runeFX.play(id, teil, { loop: false, life: dauer, ...opt }); }
const halt = (v) => { for (const f of v.gtFx || []) f?.stop?.(); v.gtFx = []; };
// v.gtVor { t, fn }: fn startet t Sekunden vor dem Treffer. Der Rest der Ausholzeit kommt aus dem Fortschritt der Simulation (v.wind), stimmt also auf jeder Schwierigkeit und bei verlangsamten Gegnern
function tick(view, v) { const e = v.gtVor; if (!e) return; if (v.dead || v.st !== 2) { v.gtVor = null; return; } if ((1 - v.wind) * v.def.windup * view.ausholen(v) * (v.slow ? 2 : 1) <= e.t) { v.gtVor = null; e.fn(); } }
const klar = (v) => { halt(v); v.gtVor = null; };
// Nahkampf: Der Effekt startet etwas vor dem Treffer, damit sein Aufschlag mit der Bewegung zusammenfällt
const nah = (vorlauf, los, ansage, danach, aus = 0.36) => ({ wind(view, v) { klar(v); ansage?.(view, v); v.gtVor = { t: vorlauf, fn: () => los(view, v) }; }, end(view, v, prev) { const vor = v.gtVor; v.holdT = aus; if (v.dead || v.st !== 4) return klar(v); v.gtVor = null; vor?.fn(); danach?.(view, v, prev); } });
const schuss = (id, d, y, scale) => ({ wind(view, v) { klar(v); v.gtFx.push(wirke(view, id, 'charge', { at: am(v, d, y), dir: vorn(v), scale, follow: (f) => { f.root.position.fromArray(am(v, d, y)); f.aim?.(vorn(v)); } }, v.def.windup + 0.02)); }, end(view, v) { klar(v); v.holdT = 0.4; } });

const L = { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', hitPause: 0.7, tick };
// runSpeed: Der Schritt der Clips deckt 1,35 (Kobold), 1,15 (Hund) und 1,34 m/s (Golem); so gleiten die Füße beim Rennen kaum
export const GT_LOOKS = {
  imp: { ...L, death: 'Death', alt: ['Attack', 'Attack2'], bar: 1.6, runSpeed: 2.4, fx: nah(0.14, (view, v) => wirke(view, 'gt_dreizack', 'area', { at: am(v, 0.45, 0.85), dir: vorn(v, 0.05), scale: 1.25 }, 0.62), null, (view, v) => wirke(view, 'gt_dreizack', 'impact', { at: am(v, 1.55, 0.95), dir: vorn(v), scale: 0.8 }, 0.6)) },
  hound: { ...L, death: 'Death', alt: ['Attack', 'Attack2'], bar: 1.7, runSpeed: 2.8, fx: nah(0.17, (view, v) => wirke(view, 'gt_biss', 'area', { at: am(v, 0.75, 0.9), dir: vorn(v), scale: 1.15 }, 0.72), null, (view, v) => wirke(view, 'gt_biss', 'impact', { at: am(v, 1.6, 0.95), dir: vorn(v), scale: 0.8 }, 0.65)) },
  brute: { ...L, death: 'Death', alt: ['Attack', 'Attack2'], bar: 2.6, runSpeed: 1.8, fx: nah(0, (view, v) => { wirke(view, 'gt_faust', 'area', { at: boden(view, v), yaw: yaw(v), scale: [2.6, 1.6, 2.6] }, 1.7); view.ctx?.shake?.(0.12); },
    (view, v) => { v.gtFx.push(wirke(view, 'gt_mal', 'cast', { at: boden(view, v), yaw: yaw(v), scale: 2.6 }, v.def.windup + 0.1), wirke(view, 'gt_faust', 'cast', { at: boden(view, v), yaw: yaw(v), scale: 2.6 }, v.def.windup)); }, null, 0.5) },
  spitter: { ...L, s: 0.9, death: 'Death', alt: ['Attack', 'Attack2'], bar: 1.95, fx: schuss('gt_natter', 0.5, 0.95, 1.6) },
  watcher: { ...L, death: 'Death', alt: ['Attack', 'Attack2'], bar: 2.6, lift: 0.9, fx: schuss('gt_sonne', 0.62, 1.6, 1.4) },
};
export const GT_FILES = { imp: 'CinderImp', spitter: 'EmberCobra', hound: 'HellHound', brute: 'MagmaBrute', watcher: 'SolarWatcher' };
// Höchstzahl gleicher Effekte richtet sich nach dem Gerät
export async function ladeGegner({ loadCreature, light }, preloadRunes) {
  leicht = !!light;
  await Promise.all([preloadRunes(GT_FX_IDS).then(() => augennah(GT_FX_IDS)), ...Object.entries(GT_FILES).map(([k, f]) => loadCreature(k, `assets/glutthron/${f}${light ? '_mobil' : ''}.glb`).catch(() => loadCreature(k, `assets/creatures/${f}.glb`)))]);
}
export function gegnerAnmelden({ registerLooks, registerProj, registerProjLooks, registerRuneProj, registerFx }) {
  registerLooks(GT_LOOKS); registerProj({ gtgift: { r: 0.24, enemy: true }, gtsonne: { r: 0.24, enemy: true } });
  registerProjLooks({ gtgift: [0xc8e020, 0.9, 3], gtsonne: [0xffb428, 0.9, 2] });
  registerRuneProj('gtgift', 'gt_natter', 1.1, 1.6, 0xc8e020, 0.9); registerRuneProj('gtsonne', 'gt_sonne', 1.1, 1.4, 0xffb428);   // die Lache der Natter ist nur Zierde, sie schadet nicht
  // Diener steigen aus der Lava: Glutmal am Boden, dann bricht es auf
  registerFx('gtmal', (view, ev) => { const p = [ev.x, view.L.heightAt(ev.x, ev.z) + 0.03, ev.z]; wirke(view, 'gt_mal', 'impact', { at: p, scale: ev.r || 1.6 }, 0.85); });
}
