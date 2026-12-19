// Zauber, Seltenheiten und Charaktere als Daten.
// kind bestimmt die Wirkung (siehe sim.js): bolt, cone, chain, nova, strike, zone, buff.
export const RARITY = [
  { id: 0, name: 'Gewöhnlich', color: 0xb8b8c4, dmg: 1.0, cd: 1.0, price: 150 },
  { id: 1, name: 'Selten', color: 0x4a9aff, dmg: 1.25, cd: 0.9, price: 400 },
  { id: 2, name: 'Episch', color: 0xb060ff, dmg: 1.55, cd: 0.8, price: 900 },
  { id: 3, name: 'Legendär', color: 0xffc030, dmg: 1.9, cd: 0.7, price: 2000 },
];
export const ELEMENT = {
  feuer: { name: 'Feuer', color: 0xff7a20 }, eis: { name: 'Eis', color: 0x8fe4ff }, sturm: { name: 'Sturm', color: 0x7ab8ff },
  natur: { name: 'Natur', color: 0x7ae06a }, schatten: { name: 'Schatten', color: 0xa060e0 }, arkan: { name: 'Arkan', color: 0xd09aff },
};

export const SPELLS = {
  // ---- Basiszauber (je Charakter zwei, immer verfügbar)
  glutpfeil: { name: 'Glutpfeil', el: 'feuer', rune: 'strich_v', kind: 'bolt', mana: 5, cd: 0.45, dmg: 14, speed: 27, proj: 'glut', desc: 'Schneller Feuerschuss', base: true },
  flammenwoge: { name: 'Flammenwoge', el: 'feuer', rune: 'dach', kind: 'cone', mana: 14, cd: 4, dmg: 26, range: 7, angle: 0.7, desc: 'Kurzer Feuerkegel', base: true },
  eissplitter: { name: 'Eissplitter', el: 'eis', rune: 'strich_h', kind: 'bolt', mana: 6, cd: 0.6, dmg: 6.5, count: 3, spread: 0.13, speed: 24, slow: 1.5, proj: 'eis', desc: 'Drei Splitter, verlangsamen', base: true },
  frostschild: { name: 'Frostschild', el: 'eis', rune: 'schild', kind: 'buff', buff: 'schild', dur: 3.5, mana: 16, cd: 9, desc: 'Blockt Geschosse, halbiert Nahkampf', base: true },
  funkenschlag: { name: 'Funkenschlag', el: 'sturm', rune: 'strich_auf', kind: 'chain', mana: 6, cd: 0.55, dmg: 13, jumps: 2, range: 24, desc: 'Springt auf zwei Ziele', base: true },
  windstoss: { name: 'Windstoß', el: 'sturm', rune: 'winkel', kind: 'cone', mana: 12, cd: 5, dmg: 10, range: 8, angle: 0.75, knock: 7, desc: 'Stößt Gegner zurück', base: true },
  // ---- Findbare Zauber (Phase 1: zehn Stück)
  feuerball: { name: 'Feuerball', el: 'feuer', rune: 'kreis', kind: 'bolt', mana: 18, cd: 3.5, dmg: 34, speed: 16, radius: 2.6, homing: 1.5, proj: 'feuerball', desc: 'Explodiert und trifft Gruppen', legend: 'zerspringt in 3 Splitterbälle', L: { split: 3 } },
  meteor: { name: 'Meteor', el: 'feuer', rune: 'quadrat', kind: 'strike', mana: 38, cd: 11, dmg: 80, radius: 4, delay: 1.0, fx: 'meteor', desc: 'Großer Einschlag am Zielort', legend: '3 Nachmeteore', L: { extra: 3 } },
  eislanze: { name: 'Eislanze', el: 'eis', rune: 'pfeil', kind: 'bolt', mana: 14, cd: 3, dmg: 30, speed: 34, pierce: 3, slow: 2, proj: 'lanze', desc: 'Durchbohrt mehrere Gegner', legend: 'friert das erste Ziel 2 s ein', L: { stun: 2 } },
  frostnova: { name: 'Frostnova', el: 'eis', rune: 'raute', kind: 'nova', mana: 22, cd: 8, dmg: 24, radius: 6, slow: 3.5, desc: 'Eisring um dich', legend: 'Gegner zerspringen in Splitter', L: { shatter: 1 } },
  kettenblitz: { name: 'Kettenblitz', el: 'sturm', rune: 'zickzack', kind: 'chain', mana: 20, cd: 4.5, dmg: 28, jumps: 3, range: 30, desc: 'Springt auf 3 Gegner', legend: '+3 Sprünge', L: { jumps: 6 } },
  donnerschlag: { name: 'Donnerschlag', el: 'sturm', rune: 'nblitz', kind: 'strike', mana: 20, cd: 5, dmg: 48, radius: 2.6, delay: 0.4, fx: 'donner', desc: 'Blitz vom Himmel', legend: 'betäubt 1,5 s', L: { stun: 1.5 } },
  heilquell: { name: 'Heilquell', el: 'natur', rune: 'herz', kind: 'zone', zone: 'heil', mana: 30, cd: 16, heal: 9, radius: 3.2, dur: 5, self: true, desc: 'Heilzone für die Gruppe', legend: 'belebt Gefallene in der Zone', L: { revive: 1 } },
  steinhaut: { name: 'Steinhaut', el: 'natur', rune: 'haus', kind: 'buff', buff: 'stein', dur: 6, mana: 22, cd: 14, desc: '50 % weniger Schaden', legend: 'wirft Nahkampfschaden zurück', L: { thorns: 25 } },
  schattenpfeil: { name: 'Schattenpfeil', el: 'schatten', rune: 'v', kind: 'bolt', mana: 12, cd: 2.2, dmg: 24, speed: 28, leech: 0.25, proj: 'schatten', desc: 'Geschoss mit Lebensraub', legend: 'durchbohrt 2 Gegner', L: { pierce: 2 } },
  arkanesalve: { name: 'Arkane Salve', el: 'arkan', rune: 'stern', kind: 'bolt', mana: 18, cd: 4, dmg: 9, count: 5, spread: 0.11, speed: 22, homing: 4, proj: 'arkan', desc: 'Fünf zielsuchende Pfeile', legend: '9 Pfeile', L: { count: 9 } },
};
for (const [id, s] of Object.entries(SPELLS)) { s.id = id; s.color = ELEMENT[s.el].color; }
export const FINDABLE = Object.values(SPELLS).filter(s => !s.base).map(s => s.id);

export const CHARACTERS = [
  { id: 'aldric', name: 'Aldric', title: 'Feuermagier', el: 'feuer', base: ['glutpfeil', 'flammenwoge'], robe: 0xb03a20 },
  { id: 'yselda', name: 'Yselda', title: 'Frosthexe', el: 'eis', base: ['eissplitter', 'frostschild'], robe: 0x3a7ab8 },
  { id: 'mirela', name: 'Mirela', title: 'Sturmruferin', el: 'sturm', base: ['funkenschlag', 'windstoss'], robe: 0x5a4ab0 },
];

// Werte eines Zaubers in einer Seltenheit (Legendär überschreibt einzelne Parameter)
export function spellStats(id, rarity = 0) {
  const s = SPELLS[id], R = RARITY[rarity];
  const out = { ...s, rarity, dmg: (s.dmg || 0) * R.dmg, heal: (s.heal || 0) * R.dmg, cd: s.cd * R.cd };
  if (rarity === 3 && s.L) Object.assign(out, s.L, { legendary: true });
  return out;
}
export function rollRarity(rng = Math.random, bonus = 0) {
  const x = rng() - bonus;
  return x < 0.03 ? 3 : x < 0.13 ? 2 : x < 0.40 ? 1 : 0;
}
