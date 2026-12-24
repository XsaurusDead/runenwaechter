// Zauber, Seltenheiten und Charaktere als Daten.
// kind bestimmt die Wirkung (siehe sim.js): bolt, cone, chain, nova, strike, zone, buff, pulse, wall, field,
// barrier, channel, teleport, curse, trap, turret.
// chance: Grundchance, dass ein Zauber in dieser Seltenheit aus einer Truhe fällt (der Rest ist gewöhnlich)
export const RARITY = [
  { id: 0, name: 'Gewöhnlich', color: 0xb8b8c4, dmg: 1.0, cd: 1.0 },
  { id: 1, name: 'Selten', color: 0x4a9aff, dmg: 1.25, cd: 0.9, chance: 0.08 },
  { id: 2, name: 'Episch', color: 0xb060ff, dmg: 1.55, cd: 0.8, chance: 0.03 },
  { id: 3, name: 'Legendär', color: 0xffc030, dmg: 1.9, cd: 0.7, chance: 0.01 },
];
// Verbesserungen im Zauberladen, je Zauber einzeln. Reihenfolge = Platz im Spielstand (profile.up[id] = [Fundchance, Schaden, Zauberzeit]).
// step je Stufe: +20 % der Grundchance, +5 % Schaden, -6 % Zauberzeit. Preis der nächsten Stufe: p0 + Stufe * p1
export const UPGRADES = [
  { id: 'chance', name: 'Fundchance', max: 10, step: 0.2, p0: 50, p1: 25 },
  { id: 'schaden', name: 'Schaden', max: 10, step: 0.05, p0: 50, p1: 25 },
  { id: 'zeit', name: 'Zauberzeit', max: 5, step: 0.06, p0: 100, p1: 50 },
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
  frostschild: { name: 'Frostschild', el: 'eis', rune: 'sieben', kind: 'buff', buff: 'schild', dur: 3.5, mana: 16, cd: 9, desc: 'Blockt Geschosse, halbiert Nahkampf', base: true },
  funkenschlag: { name: 'Funkenschlag', el: 'sturm', rune: 'strich_auf', kind: 'chain', mana: 6, cd: 0.55, dmg: 13, jumps: 2, range: 24, desc: 'Springt auf zwei Ziele', base: true },
  windstoss: { name: 'Windstoß', el: 'sturm', rune: 'winkel', kind: 'cone', mana: 12, cd: 5, dmg: 10, range: 8, angle: 0.75, knock: 7, desc: 'Stößt Gegner zurück', base: true },
  dornenwurf: { name: 'Dornenwurf', el: 'natur', rune: 'strich_ab', kind: 'bolt', mana: 5, cd: 0.5, dmg: 9, speed: 26, proj: 'dorn', dot: { dps: 4, t: 4 }, desc: 'Dorn, vergiftet über Zeit', base: true },
  heilendebluete: { name: 'Heilende Blüte', el: 'natur', rune: 'gamma', kind: 'pulse', mana: 24, cd: 14, heal: 22, radius: 7, self: true, desc: 'Heilt alle im Umkreis', base: true },
  schattenklinge: { name: 'Schattenklinge', el: 'schatten', rune: 'keil', kind: 'cone', mana: 5, cd: 0.55, dmg: 16, range: 4.5, angle: 0.65, leech: 0.25, leechMax: 5, desc: 'Naher Hieb mit Lebensraub', base: true },
  nachtschleier: { name: 'Nachtschleier', el: 'schatten', rune: 'sieben', kind: 'buff', buff: 'schleier', dur: 4, mana: 18, cd: 15, desc: 'Kurz unsichtbar: Gegner verlieren dich', base: true },
  sternschnuppe: { name: 'Sternschnuppe', el: 'arkan', rune: 'strich_auf', kind: 'bolt', mana: 5, cd: 0.5, dmg: 12, speed: 24, homing: 2.5, proj: 'stern', desc: 'Zielsuchender Sternfunke', base: true },
  sternenregen: { name: 'Sternenregen', el: 'arkan', rune: 'dach', kind: 'strike', mana: 16, cd: 6, dmg: 30, radius: 2.4, delay: 0.5, extra: 2, fx: 'donner', desc: 'Sterne stürzen auf den Zielort', base: true },
  hammerwurf: { name: 'Hammerwurf', el: 'feuer', rune: 'strich_v', kind: 'bolt', mana: 7, cd: 0.85, dmg: 17, speed: 19, radius: 1.4, proj: 'hammer', desc: 'Glühender Hammer mit kleiner Explosion', base: true },
  runenturm: { name: 'Runenturm', el: 'feuer', rune: 'gamma', kind: 'turret', mana: 22, cd: 16, dmg: 8, dur: 7, iv: 0.6, range: 16, desc: 'Kleiner Turm, schießt 7 s', base: true },
  wasserstrahl: { name: 'Wasserstrahl', el: 'eis', rune: 'strich_h', kind: 'bolt', mana: 5, cd: 0.5, dmg: 10, speed: 27, pierce: 1, slow: 0.8, proj: 'wasser', desc: 'Durchdringt einen Gegner und bremst kurz', base: true },
  flutring: { name: 'Flutring', el: 'eis', rune: 'keil', kind: 'nova', mana: 15, cd: 7, dmg: 14, radius: 5, slow: 2.5, desc: 'Welle um dich, verlangsamt', base: true },
  sonnenstrahl: { name: 'Sonnenstrahl', el: 'feuer', rune: 'strich_ab', kind: 'chain', mana: 6, cd: 0.6, dmg: 15, jumps: 1, range: 30, desc: 'Lichtstrahl, trifft sofort', base: true },
  lichtblitz: { name: 'Lichtblitz', el: 'feuer', rune: 'winkel', kind: 'nova', mana: 16, cd: 10, dmg: 8, radius: 5.5, stun: 1.2, desc: 'Blendet und betäubt Gegner um dich', base: true },
  mondsichel: { name: 'Mondsichel', el: 'schatten', rune: 'strich_v', kind: 'bolt', mana: 6, cd: 0.7, dmg: 11, speed: 21, life: 0.7, pierce: 2, hover: 0.7, proj: 'mond', desc: 'Sichel, schneidet durch zwei Gegner', base: true },
  mondfluch: { name: 'Mondfluch', el: 'schatten', rune: 'sieben', kind: 'curse', mana: 12, cd: 8, dmg: 6, amp: 1.3, dur: 6, range: 28, desc: 'Ziel nimmt 30 % mehr Schaden, 6 s', base: true },
  // ---- Findbare Zauber (30 Stück, im Laden freizuschalten)
  feuerball: { name: 'Feuerball', el: 'feuer', rune: 'kreis', kind: 'bolt', mana: 18, cd: 3.5, dmg: 34, speed: 16, radius: 2.6, homing: 1.5, proj: 'feuerball', desc: 'Explodiert und trifft Gruppen', legend: 'zerspringt in 3 Splitterbälle', L: { split: 3 } },
  meteor: { name: 'Meteor', el: 'feuer', rune: 'quadrat', kind: 'strike', mana: 38, cd: 11, dmg: 80, radius: 4, delay: 1.0, fx: 'meteor', desc: 'Großer Einschlag am Zielort', legend: '3 Nachmeteore', L: { extra: 3 } },
  eislanze: { name: 'Eislanze', el: 'eis', rune: 'pfeil', kind: 'bolt', mana: 14, cd: 3, dmg: 30, speed: 34, pierce: 3, slow: 2, proj: 'lanze', desc: 'Durchbohrt mehrere Gegner', legend: 'friert das erste Ziel 2 s ein', L: { stun: 2 } },
  frostnova: { name: 'Frostnova', el: 'eis', rune: 'raute', kind: 'nova', mana: 22, cd: 8, dmg: 24, radius: 6, slow: 3.5, desc: 'Eisring um dich', legend: 'Gegner zerspringen in Splitter', L: { shatter: 1 } },
  kettenblitz: { name: 'Kettenblitz', el: 'sturm', rune: 'zickzack', kind: 'chain', mana: 20, cd: 4.5, dmg: 28, jumps: 3, range: 30, desc: 'Springt auf 3 Gegner', legend: '+3 Sprünge', L: { jumps: 6 } },
  donnerschlag: { name: 'Donnerschlag', el: 'sturm', rune: 'nblitz', kind: 'strike', mana: 20, cd: 5, dmg: 48, radius: 2.6, delay: 0.4, fx: 'donner', desc: 'Blitz vom Himmel', legend: 'betäubt 1,5 s', L: { stun: 1.5 } },
  heilquell: { name: 'Heilquell', el: 'natur', rune: 'herz', kind: 'zone', zone: 'heil', mana: 30, cd: 16, heal: 10, radius: 3.2, dur: 5, self: true, desc: 'Heilzone für die Gruppe', legend: 'belebt Gefallene in der Zone', L: { revive: 1 } },
  steinhaut: { name: 'Steinhaut', el: 'natur', rune: 'haus', kind: 'buff', buff: 'stein', dur: 6, mana: 22, cd: 14, schutz: 0.5, desc: '50 % weniger Schaden', legend: 'wirft Nahkampfschaden zurück', L: { thorns: 25 } },
  schattenpfeil: { name: 'Schattenpfeil', el: 'schatten', rune: 'v', kind: 'bolt', mana: 12, cd: 2.2, dmg: 24, speed: 28, leech: 0.25, proj: 'schatten', desc: 'Geschoss mit Lebensraub', legend: 'durchbohrt und heilt pro Treffer', L: { pierce: 2 } },
  arkanesalve: { name: 'Arkane Salve', el: 'arkan', rune: 'stern', kind: 'bolt', mana: 18, cd: 4, dmg: 9, count: 5, spread: 0.11, speed: 22, homing: 4, proj: 'arkan', desc: 'Fünf zielsuchende Pfeile', legend: '9 Pfeile', L: { count: 9 } },
  // Feuer
  flammenwand: { name: 'Flammenwand', el: 'feuer', rune: 'welle', kind: 'wall', mana: 24, cd: 12, dmg: 18, hl: 4, dur: 6, range: 14, desc: 'Brennende Linie, 6 s', legend: 'die Wand wandert langsam vorwärts und brennt 8 s', L: { drift: 0.4, dur: 8 } },
  glutregen: { name: 'Glutregen', el: 'feuer', rune: 'krone', kind: 'bolt', mana: 22, cd: 7, dmg: 15, count: 5, spread: 0.14, speed: 13, lift: 5, radius: 1.8, proj: 'funke', desc: 'Fünf Brandgeschosse im Bogen', legend: 'hinterlässt Brandflächen', L: { burn: 1 } },
  phoenixfunke: { name: 'Phönixfunke', el: 'feuer', rune: 'haken', kind: 'bolt', mana: 14, cd: 3.2, dmg: 32, speed: 17, homing: 9, proj: 'phoenix', desc: 'Zielsuchender Funke', legend: 'springt bei Kill auf ein neues Ziel', L: { rebound: 3 } },
  drachenatem: { name: 'Drachenatem', el: 'feuer', rune: 'spirale', kind: 'channel', mode: 'cone', mana: 30, cd: 12, dmg: 7, iv: 0.2, dur: 2, range: 8, angle: 0.5, dot: { dps: 4, t: 3 }, desc: 'Gehaltener Feuerkegel, 2 s', legend: 'der Brand greift auf Nachbarn über', L: { dotSpread: 1 } },
  // Eis
  blizzard: { name: 'Blizzard', el: 'eis', rune: 'sechseck', kind: 'field', zone: 'blizzard', mana: 30, cd: 14, dmg: 12, radius: 4.5, dur: 5, slow: 1.2, range: 30, desc: 'Sturmzone am Zielort, 5 s', legend: 'doppelte Fläche', L: { radius: 6.4 } },
  eiswall: { name: 'Eiswall', el: 'eis', rune: 'torbogen', kind: 'barrier', mana: 20, cd: 14, dmg: 12, hl: 3.2, dur: 6, range: 12, slow: 2, desc: 'Barriere, 6 s', legend: 'explodiert am Ende', L: { burst: 1 } },
  gletscherspeer: { name: 'Gletscherspeer', el: 'eis', rune: 'dreieck', kind: 'bolt', mana: 26, cd: 7, dmg: 70, speed: 30, slow: 2.5, proj: 'speer', desc: 'Schwerer Einzeltreffer', legend: 'doppelter Schaden an Verlangsamten', L: { vsSlow: 2 } },
  // Sturm
  kugelblitz: { name: 'Kugelblitz', el: 'sturm', rune: 'acht', kind: 'bolt', mana: 26, cd: 12, dmg: 9, speed: 4.5, life: 6, proj: 'kugel', zap: { r: 5.5, iv: 0.5, n: 3 }, ghost: true, hover: 1.2, desc: 'Langsame Kugel, zappt die Umgebung', legend: 'zwei Kugeln', L: { count: 2, spread: 0.5 } },
  windklinge: { name: 'Windklinge', el: 'sturm', rune: 'halbmond', kind: 'bolt', mana: 14, cd: 3.5, dmg: 26, speed: 22, life: 0.85, pierce: 99, hover: 0.7, proj: 'klinge', desc: 'Breite, durchschneidende Sichel', legend: 'kehrt wie ein Bumerang zurück', L: { boom: 1 } },
  sturmfront: { name: 'Sturmfront', el: 'sturm', rune: 'w', kind: 'cone', mana: 22, cd: 8, dmg: 30, range: 10, angle: 0.8, knock: 9, desc: 'Druckwelle im Kegel', legend: 'zieht Gegner danach zusammen', L: { pull: 1 } },
  // Natur
  dornenranken: { name: 'Dornenranken', el: 'natur', rune: 'skurve', kind: 'field', zone: 'ranken', mana: 20, cd: 11, dmg: 8, radius: 3, dur: 3, root: 1, range: 26, desc: 'Fesselt am Zielort, 3 s', legend: 'greift auf Nachbarn über', L: { creep: 3 } },
  giftwolke: { name: 'Giftwolke', el: 'natur', rune: 'tropfen', kind: 'field', zone: 'wolke', mana: 20, cd: 10, dmg: 10, radius: 3.5, dur: 6, range: 26, desc: 'Giftzone, 6 s', legend: 'Tote hinterlassen eine neue Wolke', L: { respawn: 1 } },
  schwarmruf: { name: 'Schwarmruf', el: 'natur', rune: 'blatt', kind: 'bolt', mana: 18, cd: 6, dmg: 11, count: 4, spread: 0.22, speed: 13, homing: 7, proj: 'kaefer', desc: 'Vier zielsuchende Glühkäfer', legend: '8 Käfer, markieren ihre Ziele', L: { count: 8, spread: 0.14, mark: 5 } },
  // Schatten
  seelenernte: { name: 'Seelenernte', el: 'schatten', rune: 'sanduhr', kind: 'strike', mana: 22, cd: 7, dmg: 42, radius: 3.5, delay: 0.35, fx: 'seele', reap: 12, desc: 'Explosion, Kills geben Mana', legend: 'Kills lassen Heilseelen fallen', L: { soul: 1 } },
  schattenschritt: { name: 'Schattenschritt', el: 'schatten', rune: 'ecke', kind: 'teleport', mana: 14, cd: 6, dmg: 45, radius: 4, range: 12, desc: 'Teleport bis 12 m', legend: 'hinterlässt ein explodierendes Abbild', L: { decoy: 1 } },
  fluch: { name: 'Fluch der Schwäche', el: 'schatten', rune: 'auge', kind: 'curse', mana: 14, cd: 9, dmg: 8, amp: 1.4, dur: 8, range: 30, desc: 'Ziel nimmt 40 % mehr Schaden, 8 s', legend: 'springt bei Tod auf den Nächsten', L: { jump: 1 } },
  // Arkan
  arkanerstrahl: { name: 'Arkaner Strahl', el: 'arkan', rune: 'angelhaken', kind: 'channel', mode: 'ray', mana: 26, cd: 10, dmg: 8, iv: 0.2, dur: 2.5, range: 30, desc: 'Gehaltener Strahl, 2,5 s', legend: 'teilt sich auf 2 Ziele', L: { fork: 1 } },
  zeitblase: { name: 'Zeitblase', el: 'arkan', rune: 'kelch', kind: 'field', zone: 'zeit', mana: 28, cd: 22, radius: 6.5, dur: 6, tslow: 0.3, self: true, desc: 'Gegner und Geschosse 70 % langsamer', legend: 'eigene Abklingzeiten laufen doppelt so schnell', L: { fast: 1 } },
  runenfalle: { name: 'Runenfalle', el: 'arkan', rune: 'schleife', kind: 'trap', mana: 18, cd: 9, dmg: 55, radius: 3.2, range: 16, desc: 'Falle, explodiert bei Kontakt', legend: '3 Fallen', L: { count: 3 } },
  arkanesgeschuetz: { name: 'Arkanes Geschütz', el: 'arkan', rune: 'omega', kind: 'turret', mana: 30, cd: 20, dmg: 11, dur: 10, iv: 0.55, range: 20, desc: 'Kristallturm, schießt 10 s', legend: 'zwei Türme', L: { count: 2 } },
};
for (const [id, s] of Object.entries(SPELLS)) { s.id = id; s.color = ELEMENT[s.el].color; }
export const FINDABLE = Object.values(SPELLS).filter(s => !s.base).map(s => s.id);

// Die zehn Magier: je zwei eigene Basiszauber. model = Ordner und Dateipräfix der Figur (assets/mages/<model>/<model>_<Skin>.glb)
export const CHARACTERS = [
  { id: 'aldren', name: 'Aldren', title: 'Sternenmagier', el: 'arkan', base: ['sternschnuppe', 'sternenregen'], robe: 0x3159b0 },
  { id: 'kael', name: 'Kael', title: 'Feuerbeschwörer', el: 'feuer', base: ['glutpfeil', 'flammenwoge'], robe: 0xb03a20 },
  { id: 'niva', name: 'Niva', title: 'Frostkönigin', el: 'eis', base: ['eissplitter', 'frostschild'], robe: 0x51b5d7 },
  { id: 'sylva', name: 'Sylva', title: 'Waldhüterin', el: 'natur', base: ['dornenwurf', 'heilendebluete'], robe: 0x24714b },
  { id: 'tiko', name: 'Tiko', title: 'Fuchszauberer', el: 'sturm', base: ['funkenschlag', 'windstoss'], robe: 0xb62448 },
  { id: 'brann', name: 'Brann', title: 'Runenschmied', el: 'feuer', base: ['hammerwurf', 'runenturm'], robe: 0xd87728 },
  { id: 'corvin', name: 'Corvin', title: 'Rabenseher', el: 'schatten', base: ['schattenklinge', 'nachtschleier'], robe: 0x2a2440 },
  { id: 'naia', name: 'Naia', title: 'Gezeitenruferin', el: 'eis', base: ['wasserstrahl', 'flutring'], robe: 0x1f8a78 },
  { id: 'orin', name: 'Orin', title: 'Sonnenpriester', el: 'feuer', base: ['sonnenstrahl', 'lichtblitz'], robe: 0xe8d8a8 },
  { id: 'vesper', name: 'Vesper', title: 'Mondhexe', el: 'schatten', base: ['mondsichel', 'mondfluch'], robe: 0x713dab },
];
for (const c of CHARACTERS) c.model = c.name;

// Werte eines Zaubers in einer Seltenheit (Legendär überschreibt einzelne Parameter) mit den Verbesserungen up = [Fundchance, Schaden, Zauberzeit]
// aus dem Laden. Zauber ohne Schaden bekommen für „Schaden“ ihre eigene Wirkung stärker: Heilung, Schutz (Steinhaut), Bremsen (Zeitblase).
export function spellStats(id, rarity = 0, up = null) {
  const s = SPELLS[id], R = RARITY[rarity], n = up?.[1] || 0, k = 1 + UPGRADES[1].step * n;
  const out = { ...s, rarity, dmg: (s.dmg || 0) * R.dmg * k, heal: (s.heal || 0) * R.dmg * k, cd: s.cd * R.cd * zeitK(up) };
  if (rarity === 3 && s.L) Object.assign(out, s.L, { legendary: true });
  if (n) { if (s.dot) out.dot = { ...s.dot, dps: s.dot.dps * k }; if (s.schutz) out.schutz = s.schutz + 0.015 * n; if (s.tslow) out.tslow = s.tslow - 0.01 * n; if (out.thorns) out.thorns *= k; }
  return out;
}
// Zauberzeit: Anteil an Abklingzeit und Haltezeit beim Einrasten, der nach den Verbesserungen übrig bleibt
export const zeitK = (up) => 1 - UPGRADES[2].step * (up?.[2] || 0);
// Was die Verbesserung „Schaden“ bei diesem Zauber stärkt: [Name, Wert, Einheit]
const zahl = (v) => (v < 20 ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString('de-DE');
export function wirkung(id, up = null, rarity = 0) {
  const S = spellStats(id, rarity, up);
  if (S.heal) return ['Heilung', zahl(S.heal), 'Leben je Sekunde'];
  if (S.schutz) return ['Schutz', (S.schutz * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %', 'weniger Schaden'];
  if (S.tslow) return ['Bremsen', zahl(100 - S.tslow * 100) + ' %', 'langsamer'];
  return ['Schaden', (S.count ? S.count + ' × ' : '') + zahl(S.dmg), 'Schaden'];
}
// Chancen [gewöhnlich, selten, episch, legendär] bei lvl Stufen „Fundchance“; k = Faktor aus Schwierigkeit und Boss-Truhe
export function rarityChances(lvl = 0, k = 1) {
  const f = (1 + UPGRADES[0].step * lvl) * k, l = Math.min(1, RARITY[3].chance * f), e = Math.min(1 - l, RARITY[2].chance * f), s = Math.min(1 - l - e, RARITY[1].chance * f);
  return [1 - l - e - s, s, e, l];
}
export function rollRarity(rng = Math.random, lvl = 0, k = 1) {
  const [, s, e, l] = rarityChances(lvl, k), x = rng();
  return x < l ? 3 : x < l + e ? 2 : x < l + e + s ? 1 : 0;
}

// Startgeschwindigkeiten der Geschosse eines Zaubers (Fächer um die Hochachse, optional mit Bogen).
// Wird von der Simulation und von der Vorhersage beim Zaubernden gleich benutzt.
export function boltVels(S, dx, dy, dz) {
  const n = S.count || 1, out = [];
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (S.spread || 0), ca = Math.cos(a), sa = Math.sin(a); out.push([(dx * ca - dz * sa) * S.speed, dy * S.speed + (S.lift || 0), (dx * sa + dz * ca) * S.speed]); }
  return out;
}
