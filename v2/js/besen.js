// Flugbesen als Daten: Ränge, Fundchance je Truhe, Tempo, Preise der Skins und was der Spieler davon hat (profile.besen).
// Ein Besen gehört einem für immer, sobald man ihn einmal aufgehoben hat; im Besenzimmer des Schlosses wählt man, welcher mitkommt, und kauft Skins dazu.
import { profile, saveProfile, addStat } from './progress.js';
import { seltenheit } from './spells.js';
import { RAENGE, SKINS } from './besenbild.js';

// chance: je Truhe · tempo in m/s · preis: erster Skin, jeder weitere kostet etwas mehr · doppelt: Münzen, wenn man ihn schon hat
export const BESEN = [
  { chance: 0.10, tempo: 8.0, preis: 80, doppelt: 15 }, { chance: 0.07, tempo: 9.5, preis: 140, doppelt: 30 }, { chance: 0.04, tempo: 11.5, preis: 260, doppelt: 70 },
  { chance: 0.01, tempo: 14.0, preis: 480, doppelt: 200 }, { chance: 0.005, tempo: 17.0, preis: 800, doppelt: 400 }, { chance: 0.001, tempo: 21.0, preis: 1300, doppelt: 1500 },
].map((b, nr) => ({ ...b, nr, rang: RAENGE[nr], name: SKINS[RAENGE[nr]][0].name, stufe: seltenheit(nr).name, farbe: seltenheit(nr).color }));
export const WUENSCHE = 10;   // Skins je Besen (Nummer 1 bis 10, 0 = wie gefunden)
export const skinName = (nr, skin) => SKINS[RAENGE[nr]][skin]?.name || BESEN[nr].name, skinFarbe = (nr, skin) => SKINS[RAENGE[nr]][skin]?.farbe ?? BESEN[nr].farbe;
export const skinPreis = (nr, skin) => skin ? Math.round(BESEN[nr].preis * (1 + (skin - 1) * 0.12) / 10) * 10 : 0;

// Würfeln beim Öffnen einer Truhe: höchster Rang zuerst, zusammen gut 22 %. Gibt die Nummer oder −1
export function wuerfleBesen(rng) { let w = rng(); for (let i = BESEN.length - 1; i >= 0; i--) { if (w < BESEN[i].chance) return i; w -= BESEN[i].chance; } return -1; }

// Spielstand: { da: { 0: [Skins], 2: [..] }, an: Nummer oder null, skin: { 0: gewählter Skin } }. Unbekanntes fällt beim Lesen heraus
export function besenStand() {
  const b = profile.besen; if (b && b.gut) return b; const n = { da: {}, an: null, skin: {} }; Object.defineProperty(n, 'gut', { value: true, enumerable: false });
  for (const { nr } of BESEN) { const s = b?.da?.[nr]; if (!Array.isArray(s)) continue; n.da[nr] = [...new Set([0, ...s.filter(k => Number.isInteger(k) && k > 0 && k <= WUENSCHE)])]; const k = b.skin?.[nr]; n.skin[nr] = n.da[nr].includes(k) ? k : 0; }
  n.an = n.da[b?.an] ? b.an : Object.keys(n.da).map(Number).sort((x, y) => y - x)[0] ?? null; return profile.besen = n;
}
export const besenDa = (nr) => !!besenStand().da[nr], skinDa = (nr, skin) => !!besenStand().da[nr]?.includes(skin);
// Der Besen, der mitkommt: { nr, skin } oder null
export const besenAn = () => { const b = besenStand(); return b.an == null ? null : { nr: b.an, skin: b.skin[b.an] || 0 }; };
// Aufgehoben: neu → freigeschaltet (und angelegt, wenn er schneller ist als der bisherige). Gibt true zurück, wenn er neu ist
export function hebeBesen(nr) { const b = besenStand(); if (!BESEN[nr] || b.da[nr]) return false; b.da[nr] = [0]; b.skin[nr] = 0; if (b.an == null || nr > b.an) b.an = nr; addStat('besen'); saveProfile(); return true; }
export function waehleBesen(nr, skin = null) { const b = besenStand(); if (!b.da[nr] || skin != null && !b.da[nr].includes(skin)) return false; b.an = nr; if (skin != null) b.skin[nr] = skin; saveProfile(); return true; }
export function kaufeBesenskin(nr, skin) {
  const b = besenStand(), p = skinPreis(nr, skin); if (!b.da[nr] || !skin || skin > WUENSCHE || b.da[nr].includes(skin) || profile.coins < p) return false;
  profile.coins -= p; delete profile.erstattet; b.da[nr].push(skin); b.skin[nr] = skin; b.an = nr; addStat('besenskins'); saveProfile(); return true;
}
