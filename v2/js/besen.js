// Flugbesen als Daten: Jeder hat von Anfang an einen Besen, alle fliegen gleich. Die Ränge (gewöhnlich bis göttlich) beschreiben nur die Skins, die es bei Windhild
// für Münzen gibt. Schneller, länger und öfter fliegt man über den Zweig „Flug“ im Skilltree (faehigkeiten.js). Stand des Spielers: profile.besen.
import { profile, saveProfile, addStat } from './progress.js';
import { seltenheit } from './spells.js';
import { RAENGE, SKINS } from './besenbild.js';

// tempo in m/s · zeit: Sekunden am Stück in der Luft · rast: Sekunden am Boden, bis ein leerer Besen wieder trägt · sink: m/s, wenn ihm der Wind ausgeht
export const FLUG = { tempo: 11, zeit: 30, rast: 30, sink: 1.9 };
// preis: erster Skin eines Rangs, jeder weitere kostet etwas mehr
export const BESEN = [80, 150, 300, 550, 900, 1500].map((preis, nr) => ({ preis, nr, rang: RAENGE[nr], name: SKINS[RAENGE[nr]][0].name, stufe: seltenheit(nr).name, farbe: seltenheit(nr).color }));
export const WUENSCHE = 10;   // Skins je Rang: Nummer 0 bis 10
export const skinName = (nr, skin) => SKINS[RAENGE[nr]][skin]?.name || BESEN[nr].name, skinFarbe = (nr, skin) => SKINS[RAENGE[nr]][skin]?.farbe ?? BESEN[nr].farbe;
export const skinPreis = (nr, skin) => nr || skin ? Math.round(BESEN[nr].preis * (1 + Math.max(0, skin - 1) * 0.12) / 10) * 10 : 0;

// Spielstand: { da: { 0: [Skins], 2: [..] }, an: Rang, skin: { 0: gewählter Skin } }. Der schlichte Besen (0, 0) gehört jedem, Unbekanntes fällt beim Lesen heraus
export function besenStand() {
  const b = profile.besen; if (b && b.gut) return b; const n = { da: {}, an: 0, skin: {} }; Object.defineProperty(n, 'gut', { value: true, enumerable: false });
  for (const { nr } of BESEN) { const s = [...new Set([...(nr ? [] : [0]), ...(Array.isArray(b?.da?.[nr]) ? b.da[nr] : []).filter(k => Number.isInteger(k) && k >= 0 && k <= WUENSCHE)])]; if (!s.length) continue; n.da[nr] = s; const k = b?.skin?.[nr]; n.skin[nr] = s.includes(k) ? k : s[0]; }
  n.an = n.da[b?.an] ? +b.an : 0; return profile.besen = n;
}
export const skinDa = (nr, skin) => !!besenStand().da[nr]?.includes(skin), rangDa = (nr) => !!besenStand().da[nr];
// Der Besen, der mitkommt: { nr, skin }
export const besenAn = () => { const b = besenStand(); return { nr: b.an, skin: b.skin[b.an] || 0 }; };
export function waehleBesen(nr, skin) { const b = besenStand(); if (!skinDa(nr, skin)) return false; b.an = nr; b.skin[nr] = skin; saveProfile(); return true; }
export function kaufeBesenskin(nr, skin) {
  const b = besenStand(), p = skinPreis(nr, skin); if (!BESEN[nr] || !(skin >= 0 && skin <= WUENSCHE) || skinDa(nr, skin) || profile.coins < p) return false;
  profile.coins -= p; delete profile.erstattet; (b.da[nr] ||= []).push(skin); b.skin[nr] = skin; b.an = nr; addStat('besenskins'); saveProfile(); return true;
}
